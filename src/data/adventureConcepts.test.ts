import { describe, expect, it } from 'vitest';
import { adventureLevels } from './adventureLevels';
import { getConceptSteps, getLevelConcepts } from './adventureConcepts';

const level = (id: string) => {
  const found = adventureLevels.find((entry) => entry.id === id);
  if (!found) throw new Error(`Missing adventure test level: ${id}`);
  return found;
};

describe('adventure tutorial concepts', () => {
  it('does not repeat Classic controls or the level goal as mode tutorials', () => {
    expect(getLevelConcepts(level('adv-1'))).toEqual([]);
    expect(getLevelConcepts(level('adv-2-1'))).toEqual([]);
    expect(getLevelConcepts(level('adv-2-2'))).toEqual([]);
  });

  it('keeps only distinct mechanics that need explanation', () => {
    expect(getLevelConcepts(level('adv-4'))).toEqual(['mode-bomb']);
    expect(getLevelConcepts(level('adv-3-3'))).toEqual(['infection', 'start-powerups']);
    expect(getLevelConcepts(level('adv-3-2'))).toEqual(['collapsing-cave']);
  });

  it('uses a single, non-interactive card for Bomb and Surge rules', () => {
    for (const id of ['mode-bomb', 'mode-surge']) {
      const steps = getConceptSteps(id, 'en');
      expect(steps).toHaveLength(1);
      expect(steps[0].interactive).not.toBe(true);
    }
  });
});
