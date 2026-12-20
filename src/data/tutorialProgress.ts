type TutorialMode = 'classic' | 'surge' | 'fiveplus' | 'bomb' | 'oneword';

export type ModeTutorialTopic = 'intro' | 'bomb' | 'multipliers' | 'freeMoves' | 'surgeLength' | 'surgeScore';

const STORAGE_KEY = 'wr-mode-tutorials-seen';
type TutorialProgress = Partial<Record<TutorialMode, Partial<Record<ModeTutorialTopic, boolean>>>>;

function readProgress(): TutorialProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as TutorialProgress
      : {};
  } catch {
    return {};
  }
}

export function hasSeenModeTutorial(mode: TutorialMode, topic: ModeTutorialTopic): boolean {
  return readProgress()[mode]?.[topic] === true;
}

export function markModeTutorialSeen(mode: TutorialMode, topic: ModeTutorialTopic): void {
  const progress = readProgress();
  progress[mode] = { ...progress[mode], [topic]: true };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Tutorial progress remains usable for the current session if storage is unavailable.
  }
}
