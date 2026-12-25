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
  const timerRef = useRef<number | null>(null);
  const prevFoundCountRef = useRef(0);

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

  return useMemo(() => {
    if (!enabled || !active || !hintWord) return [];
    return findWordPositions(grid, hintWord);
  }, [enabled, active, hintWord, grid]);
}
