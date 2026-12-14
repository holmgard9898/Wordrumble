import { useCallback, useEffect, useState } from 'react';
import { adventureLevels } from '@/data/adventureLevels';

// ============================================================
// TEST-UPPLÅSNING — AVSTÄNGD
// Den här var bara för dig när du utvecklar, så du slapp
// klara alla nivåer för att testa kartan.
// Nu är den avstängd. Sätt den till true igen bara när du
// utvecklar och vill hoppa fritt mellan nivåer.
// ============================================================
// export const UNLOCK_ALL_ADVENTURE_LEVELS_FOR_TESTING = true;
export const UNLOCK_ALL_ADVENTURE_LEVELS_FOR_TESTING = false;

const STORAGE_KEY = 'wr-adventure-progress';

interface AdventureProgress {
  completed: string[];
}

function loadProgress(): AdventureProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { completed: [] };
    const parsed = JSON.parse(raw) as AdventureProgress;
    if (!parsed || !Array.isArray(parsed.completed)) return { completed: [] };
    return { completed: parsed.completed };
  } catch {
    return { completed: [] };
  }
}

function saveProgress(progress: AdventureProgress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // ignore — localStorage kan vara full / avstängt
  }
}

export function useAdventureProgress() {
  const [completed, setCompleted] = useState<string[]>(() => loadProgress().completed);

  // Håll koll om progress ändras i en annan flik / annan komponent
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setCompleted(loadProgress().completed);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const isCompleted = useCallback(
    (levelId: string) => {
      return completed.includes(levelId);
    },
    [completed]
  );

  const isUnlocked = useCallback(
    (levelId: string) => {
      // TEST-UPPLÅSNING — AVSTÄNGD
      // Tidigare: returnerade true för ALLA nivåer när den var på.
      // Nu kommenterad, så den påverkar ingenting längre.
      // if (UNLOCK_ALL_ADVENTURE_LEVELS_FOR_TESTING) return true;

      // Vanlig upplåsning — den här rör vi INTE:
      // Första nivån på första kartan är alltid upplåst
      const index = adventureLevels.findIndex((l) => l.id === levelId);
      if (index === -1) return false;
      if (index === 0) return true;

      // Annars: upplåst bara om föregående nivå är klarad
      const prevLevel = adventureLevels[index - 1];
      return completed.includes(prevLevel.id);
    },
    [completed]
  );

  const completeLevel = useCallback((levelId: string) => {
    setCompleted((prev) => {
      if (prev.includes(levelId)) return prev;
      const next = [...prev, levelId];
      saveProgress({ completed: next });
      return next;
    });
  }, []);

  const resetProgress = useCallback(() => {
    setCompleted([]);
    saveProgress({ completed: [] });
  }, []);

  return {
    completed,
    isCompleted,
    isUnlocked,
    completeLevel,
    resetProgress,
  };
}
