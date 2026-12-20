import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLanguageConfig } from './languages';
import { createSurgeTutorialGrid, createTutorialGrid } from './tutorialGrid';

describe('createTutorialGrid', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the selected language Classic letter pool for tutorial filler', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const grid = createTutorialGrid('sv');
    const swedish = getLanguageConfig('sv');

    expect(grid[0][0]).toMatchObject({
      letter: swedish.letterPool[0],
      value: swedish.letterValues[swedish.letterPool[0]],
    });
    expect(grid[5][1].letter).toBe('B');
    expect(grid[5][2].letter).toBe('I');
    expect(grid[5][3].letter).toBe('L');
    expect(grid[3][2].letter).toBe('I');
  });

  it('creates a one-swap Surge word worth 10–14 points in every supported language', () => {
    const expectedWords = {
      en: 'AXE',
      sv: 'KEX',
      de: 'AXT',
      es: 'LUZ',
      fr: 'JEU',
      it: 'QUI',
      pt: 'PAZ',
      nl: 'TAX',
      no: 'SYV',
      da: 'KÆK',
      fi: 'YHÄ',
    } as const;

    for (const [language, expectedWord] of Object.entries(expectedWords) as [keyof typeof expectedWords, string][]) {
      const config = getLanguageConfig(language);
      const grid = createSurgeTutorialGrid(language, () => true);
      const before = grid[5].slice(1, 4).map((bubble) => bubble.letter).join('');
      const score = [...expectedWord].reduce((sum, letter) => sum + config.letterValues[letter], 0);

      expect(before).toBe(expectedWord);
      expect(grid[5].slice(1, 4).map((bubble) => bubble.color)).toEqual(['red', 'green', 'red']);
      expect(grid[4][2].letter).toBe(expectedWord[1]);
      expect(grid[4][2].color).toBe('red');
      expect(grid[5][2].color).toBe('green');
      expect(score).toBeGreaterThanOrEqual(10);
      expect(score).toBeLessThan(15);

      [grid[4][2], grid[5][2]] = [grid[5][2], grid[4][2]];
      expect(grid[5].slice(1, 4).map((bubble) => bubble.letter).join('')).toBe(expectedWord);
      expect(grid[5].slice(1, 4).every((bubble) => bubble.color === 'red')).toBe(true);
    }
  });

  it('uses another valid Surge example when the preferred word is unavailable', () => {
    const grid = createSurgeTutorialGrid('en', (word) => word === 'jet');

    expect(grid[5].slice(1, 4).map((bubble) => bubble.letter).join('')).toBe('JET');
  });
});
