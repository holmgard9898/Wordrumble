import type { AdventureLevel } from '@/data/adventureLevels';
import type { GameLanguage } from '@/data/languages';
import { getLanguageConfig } from '@/data/languages';

/** Poängbonus per kvarvarande drag när nivån klaras */
export const MOVE_BONUS_POINTS = 6;

function estimateMinWordsScore(
  words: string[],
  language: GameLanguage,
  useLengthBonus: boolean
): number {
  const values = getLanguageConfig(language).letterValues;
  return words.reduce((sum, raw) => {
    const word = raw.toLowerCase();
    let pts = 0;
    for (const ch of word) pts += values[ch] ?? 1;
    if (useLengthBonus) {
      const len = word.length;
      if (len === 4) pts += 3;
      else if (len === 5) pts += 6;
      else if (len === 6) pts += 9;
      else if (len === 7) pts += 12;
      else if (len === 8) pts = (pts + 12) * 2;
      else if (len === 9) pts = (pts + 12) * 3;
      else if (len >= 10) pts = (pts + 12) * 4;
    }
    return sum + pts;
  }, 0);
}

/** Returnerar [1★, 2★, 3★] trösklar för nivån på valt språk */
export function getStarThresholds(
  level: AdventureLevel,
  language: GameLanguage
): [number, number, number] {
  const g = level.goal;
  const mode = level.mode ?? 'classic';
  const useLengthBonus = mode === 'classic' || mode === 'fiveplus' || mode === 'oneword';

  // Ljusnivån (single-word): alltid 3 stjärnor när man klarar den
  if (g.type === 'single-word') return [1, 1, 1];

  let s1 = 40;
  if (g.type === 'reach-score') {
    s1 = g.target;
  } else if (g.type === 'best-word-score') {
    s1 = g.target;
  } else if (g.type === 'find-words') {
    const words = g.words[language] ?? g.words.en ?? [];
    s1 = Math.max(estimateMinWordsScore(words, language, useLengthBonus), g.minScore ?? 0);
  } else if (g.type === 'hidden-word') {
    const words = g.thematicWords[language] ?? g.thematicWords.en ?? [];
    s1 = Math.max(10, estimateMinWordsScore(words, language, useLengthBonus));
  } else if (g.type === 'two-hidden-words') {
    const words = g.thematicWords[language] ?? g.thematicWords.en ?? [];
    s1 = Math.max(20, estimateMinWordsScore(words, language, useLengthBonus));
  } else if (g.type === 'survive-moves') {
    s1 = Math.max(40, g.moves);
  } else if (g.type === 'destroy-asteroids') {
    s1 = Math.max(30, g.count * 15);
  }

  s1 = Math.max(1, Math.round(s1));

  if (g.type === 'survive-moves') {
    return [s1, Math.round(s1 * 1.45), Math.round(s1 * 2.0)];
  }

  return [s1, Math.round(s1 * 1.6), Math.round(s1 * 2.4)];
}

/**
 * Bonuspoäng vid vinst:
 * - Bombläge (utom survive-moves): dold bonus som skalas efter 1★-gränsen och tickar ned varje drag
 * - Övriga nivåer med drag kvar: poäng per kvarvarande drag
 */
export function getWinBonus(
  level: AdventureLevel,
  movesLeft: number,
  movesUsed: number,
  thresholds: [number, number, number]
): number {
  if (level.goal.type === 'survive-moves' || level.goal.type === 'single-word') {
    return 0;
  }

  if (level.mode === 'bomb') {
    const startBonus = Math.max(100, Math.round(thresholds[0] * 1.2));
    const dropPerMove = 2;
    return Math.max(0, startBonus - movesUsed * dropPerMove);
  }

  return Math.max(0, movesLeft) * MOVE_BONUS_POINTS;
}

export function countStars(
  score: number,
  thresholds: [number, number, number],
  completed = false
): number {
  const [t1, t2, t3] = thresholds;
  if (score >= t3) return 3;
  if (score >= t2) return 2;
  if (score >= t1 || completed) return 1;
  return 0;
}

/** 1★ = 20 coins, 2★ = 30 coins, 3★ = 40 coins */
export function getCoinRewardForStars(stars: number): number {
  if (stars >= 3) return 40;
  if (stars === 2) return 30;
  return 20;
}
