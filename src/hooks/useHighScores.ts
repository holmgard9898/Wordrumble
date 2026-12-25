import { useState, useCallback } from 'react';

export interface HighScoreEntry {
  score: number;
  wordsFound: number;
  mode: string;
  date: string;
}

const STORAGE_KEY = 'wr-highscores';
const MAX_PER_MODE = 10;

function loadScores(): HighScoreEntry[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

export function useHighScores() {
  const [scores, setScores] = useState<HighScoreEntry[]>(loadScores);

  const addScore = useCallback((entry: HighScoreEntry) => {
    setScores((prev) => {
      const sameMode = [...prev.filter((s) => s.mode === entry.mode), entry]
        .sort((a, b) => b.score - a.score)
        .slice(0, MAX_PER_MODE);
      const otherModes = prev.filter((s) => s.mode !== entry.mode);
      const updated = [...otherModes, ...sameMode].sort((a, b) => b.score - a.score);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  }, []);

  const getBestScore = useCallback(
    (mode: string) => {
      const modeScores = scores.filter((s) => s.mode === mode);
      if (modeScores.length === 0) return 0;
      return Math.max(...modeScores.map((s) => s.score));
    },
    [scores],
  );

  return { scores, addScore, getBestScore };
}
