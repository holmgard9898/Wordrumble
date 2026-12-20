import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLanguageConfig } from './languages';
import { createTutorialGrid } from './tutorialGrid';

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
});
