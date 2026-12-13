import { describe, expect, it } from 'vitest';
import { adventureLevels } from '@/data/adventureLevels';
import {
  isAdventureLevelUnlocked,
  UNLOCK_ALL_ADVENTURE_LEVELS_FOR_TESTING,
} from '@/hooks/useAdventureProgress';

describe('adventure level unlocking', () => {
  it('unlocks every adventure level without completed progression while testing', () => {
    expect(UNLOCK_ALL_ADVENTURE_LEVELS_FOR_TESTING).toBe(true);
    for (const level of adventureLevels) {
      expect(isAdventureLevelUnlocked(level.id, [])).toBe(true);
    }
  });

  it('keeps the normal previous-level progression rule available', () => {
    expect(isAdventureLevelUnlocked('adv-1', [], false)).toBe(true);
    expect(isAdventureLevelUnlocked('adv-2', [], false)).toBe(false);
    expect(isAdventureLevelUnlocked('adv-2', ['adv-1'], false)).toBe(true);
    expect(isAdventureLevelUnlocked('adv-2-1', [], false)).toBe(false);
    expect(isAdventureLevelUnlocked('adv-2-1', ['adv-8'], false)).toBe(true);
  });
});
