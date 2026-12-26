import { useEffect, useMemo, useRef, useState } from 'react';
import type { BubbleData, Position } from '@/data/gameConstants';

interface UseAdventureHintsOptions {
  enabled: boolean;
  grid: BubbleData[][];
  wordList: string[];
  usedWords: string[];
  active: boolean;
  /** Visa första ordets ledtråd direkt utan att vänta på timern */
  immediateFirst?: boolean;
  /** Tid i millisekunder utan nytt mål-ord innan nästa ledtråd visas */
  delayMs?: number;
}

interface LockedHint {
  word: string;
  ids: string[];
}

const COLORS = ['red', 'green', 'blue', 'yellow', 'pink'] as const;

function pickBestCluster(candidates: Position[][]): Position[] {
  const chosen: Position[] = [];
  const used = new Set<string>();

  for (const list of candidates) {
    let best: Position | null = null;
    let bestDist = Infinity;

    for (const pos of list) {
      const key = `${pos.row}-${pos.col}`;
      if (used.has(key)) continue;

      if (chosen.length === 0) {
        best = pos;
        break;
      }

      const avgDist =
        chosen.reduce(
          (sum, c) => sum + Math.abs(c.row - pos.row) + Math.abs(c.col - pos.col),
          0
        ) / chosen.length;

      if (avgDist < bestDist) {
        bestDist = avgDist;
        best = pos;
      }
    }

    if (!best) return [];
    used.add(`${best.row}-${best.col}`);
    chosen.push(best);
  }

  return chosen;
}

function findWordPositions(grid: BubbleData[][], word: string): Position[] {
  const letters = word.toLowerCase().split('');
  if (letters.length === 0 || grid.length === 0) return [];

  // 1) Försök hitta alla bokstäver i SAMMA färg, så nära varandra som möjligt
  let bestSameColor: Position[] = [];
  let bestSpread = Infinity;

  for (const color of COLORS) {
    const pools: Position[][] = letters.map(() => []);
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const b = grid[r][c];
        if (!b || b.color !== color || b.satellite || b.asteroid) continue;
        const ch = b.letter.toLowerCase();
        for (let i = 0; i < letters.length; i++) {
          if (letters[i] === ch) pools[i].push({ row: r, col: c });
        }
      }
    }

    if (pools.some((p) => p.length === 0)) continue;
    const cluster = pickBestCluster(pools);
    if (cluster.length !== letters.length) continue;

    let spread = 0;
    for (let i = 0; i < cluster.length; i++) {
      for (let j = i + 1; j < cluster.length; j++) {
        spread +=
          Math.abs(cluster[i].row - cluster[j].row) +
          Math.abs(cluster[i].col - cluster[j].col);
      }
    }

    if (spread < bestSpread) {
      bestSpread = spread;
      bestSameColor = cluster;
    }
  }

  if (bestSameColor.length === letters.length) return bestSameColor;

  // 2) Reserv: om ingen enskild färg har alla bokstäver, välj oavsett färg
  const anyPools: Position[][] = letters.map(() => []);
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const b = grid[r][c];
      if (!b || b.satellite || b.asteroid) continue;
      const ch = b.letter.toLowerCase();
      for (let i = 0; i < letters.length; i++) {
        if (letters[i] === ch) anyPools[i].push({ row: r, col: c });
      }
    }
  }

  if (anyPools.some((p) => p.length === 0)) return [];
  return pickBestCluster(anyPools);
}

function indexGrid(
  grid: BubbleData[][]
): Map<string, { pos: Position; bubble: BubbleData }> {
  const map = new Map<string, { pos: Position; bubble: BubbleData }>();
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const b = grid[r][c];
      if (!b || b.satellite || b.asteroid) continue;
      map.set(b.id, { pos: { row: r, col: c }, bubble: b });
    }
  }
  return map;
}

function resolveHintPositions(
  grid: BubbleData[][],
  word: string,
  locked: LockedHint | null
): { positions: Position[]; ids: string[] } {
  const letters = word.toLowerCase().split('');
  if (letters.length === 0 || grid.length === 0) {
    return { positions: [], ids: [] };
  }

  // Nytt hint-ord: välj en ny uppsättning bubblor och lås deras ID:n
  if (!locked || locked.word !== word || locked.ids.length !== letters.length) {
    const positions = findWordPositions(grid, word);
    const ids = positions.map((p) => grid[p.row]?.[p.col]?.id ?? '');
    return positions.length === letters.length && ids.every(Boolean)
      ? { positions, ids }
      : { positions: [], ids: [] };
  }

  // Samma hint-ord: behåll alla tidigare valda bubblor som fortfarande finns kvar
  const byId = indexGrid(grid);
  const resolved: ({ pos: Position; bubble: BubbleData } | null)[] = letters.map(
    (ch, i) => {
      const entry = byId.get(locked.ids[i]);
      if (!entry) return null;
      if (entry.bubble.letter.toLowerCase() !== ch) return null;
      return entry;
    }
  );

  // Om alla markerade bubblor finns kvar: returnera bara deras nuvarande positioner
  if (resolved.every((e) => e !== null)) {
    return {
      positions: resolved.map((e) => e!.pos),
      ids: locked.ids,
    };
  }

  // Annars: byt bara ut de bubblor som faktiskt försvunnit
  const surviving = resolved.filter(
    (e): e is { pos: Position; bubble: BubbleData } => e !== null
  );
  const usedIds = new Set(surviving.map((e) => e.bubble.id));
  const preferredColor =
    surviving.length > 0 &&
    surviving.every((e) => e.bubble.color === surviving[0].bubble.color)
      ? surviving[0].bubble.color
      : null;

  const pickReplacement = (letter: string): { pos: Position; bubble: BubbleData } | null => {
    const refs = resolved
      .filter((e): e is { pos: Position; bubble: BubbleData } => e !== null)
      .map((e) => e.pos);

    const search = (colorFilter: string | null) => {
      let best: { pos: Position; bubble: BubbleData } | null = null;
      let bestDist = Infinity;

      for (const entry of byId.values()) {
        if (usedIds.has(entry.bubble.id)) continue;
        if (entry.bubble.letter.toLowerCase() !== letter) continue;
        if (colorFilter && entry.bubble.color !== colorFilter) continue;

        const dist =
          refs.length === 0
            ? 0
            : refs.reduce(
                (sum, p) =>
                  sum + Math.abs(p.row - entry.pos.row) + Math.abs(p.col - entry.pos.col),
                0
              ) / refs.length;

        if (dist < bestDist) {
          bestDist = dist;
          best = entry;
        }
      }
      return best;
    };

    return (preferredColor ? search(preferredColor) : null) ?? search(null);
  };

  for (let i = 0; i < letters.length; i++) {
    if (resolved[i]) continue;
    const replacement = pickReplacement(letters[i]);
    if (!replacement) {
      // Reserv: hitta en helt ny uppsättning om ersättare saknas
      const fresh = findWordPositions(grid, word);
      const ids = fresh.map((p) => grid[p.row]?.[p.col]?.id ?? '');
      return fresh.length === letters.length && ids.every(Boolean)
        ? { positions: fresh, ids }
        : { positions: [], ids: [] };
    }
    usedIds.add(replacement.bubble.id);
    resolved[i] = replacement;
  }

  return {
    positions: resolved.map((e) => e!.pos),
    ids: resolved.map((e) => e!.bubble.id),
  };
}

function samePositions(a: Position[], b: Position[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].row !== b[i].row || a[i].col !== b[i].col) return false;
  }
  return true;
}

export function useAdventureHints({
  enabled,
  grid,
  wordList,
  usedWords,
  active,
  immediateFirst = false,
  delayMs = 30000,
}: UseAdventureHintsOptions): Position[] {
  const [hintWord, setHintWord] = useState<string | null>(null);
  const [hintPositions, setHintPositions] = useState<Position[]>([]);
  const timerRef = useRef<number | null>(null);
  const prevFoundCountRef = useRef(0);
  const lockedRef = useRef<LockedHint | null>(null);

  const remainingWords = useMemo(() => {
    const usedSet = new Set(usedWords.map((w) => w.toLowerCase()));
    return wordList.filter((w) => !usedSet.has(w.toLowerCase()));
  }, [wordList, usedWords]);

  const foundCount = wordList.length - remainingWords.length;

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    if (!enabled || !active || remainingWords.length === 0) {
      setHintWord(null);
      prevFoundCountRef.current = foundCount;
      return;
    }

    // Spelaren hittade just ett nytt mål-ord -> släck ledtråden och starta om timern
    const foundNewWord = foundCount > prevFoundCountRef.current;
    prevFoundCountRef.current = foundCount;

    if (foundNewWord) {
      setHintWord(null);
      timerRef.current = window.setTimeout(() => {
        setHintWord(remainingWords[0]);
      }, delayMs);
      return;
    }

    // Visa första ordet direkt om immediateFirst är på och inget mål-ord hittats ännu
    if (immediateFirst && foundCount === 0) {
      setHintWord(remainingWords[0]);
      return;
    }

    // Om en ledtråd redan visas för ett ord som fortfarande är kvar, behåll den
    if (hintWord && remainingWords.includes(hintWord)) return;

    // Annars: vänta delayMs och visa nästa återstående ord
    setHintWord(null);
    timerRef.current = window.setTimeout(() => {
      setHintWord(remainingWords[0]);
    }, delayMs);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [enabled, active, remainingWords, foundCount, immediateFirst, delayMs, hintWord]);

  useEffect(() => {
    if (!enabled || !active || !hintWord) {
      lockedRef.current = null;
      setHintPositions((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const next = resolveHintPositions(grid, hintWord, lockedRef.current);
    lockedRef.current = next.ids.length > 0 ? { word: hintWord, ids: next.ids } : null;
    setHintPositions((prev) => (samePositions(prev, next.positions) ? prev : next.positions));
  }, [enabled, active, hintWord, grid]);

  return hintPositions;
}
