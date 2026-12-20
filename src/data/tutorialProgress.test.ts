import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hasSeenModeTutorial, markModeTutorialSeen } from './tutorialProgress';

describe('mode tutorial progress', () => {
  const storage = new Map<string, string>();

  beforeEach(() => {
    storage.clear();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('remembers tutorial topics independently for each mode', () => {
    markModeTutorialSeen('bomb', 'intro');
    markModeTutorialSeen('bomb', 'multipliers');

    expect(hasSeenModeTutorial('bomb', 'intro')).toBe(true);
    expect(hasSeenModeTutorial('bomb', 'multipliers')).toBe(true);
    expect(hasSeenModeTutorial('bomb', 'freeMoves')).toBe(false);
    expect(hasSeenModeTutorial('surge', 'intro')).toBe(false);
  });

  it('starts fresh when stored progress is invalid', () => {
    localStorage.setItem('wr-mode-tutorials-seen', 'null');

    expect(hasSeenModeTutorial('fiveplus', 'intro')).toBe(false);
    markModeTutorialSeen('fiveplus', 'intro');
    expect(hasSeenModeTutorial('fiveplus', 'intro')).toBe(true);
  });
});
