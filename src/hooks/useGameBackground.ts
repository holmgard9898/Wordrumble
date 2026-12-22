import { useSettings, type GameBackground } from '@/contexts/SettingsContext';
import { isChristmasSeason } from '@/utils/christmasSeason';
import cloudsBg from '@/assets/bg-clouds.jpg';
import woodBg from '@/assets/bg-wood.jpg';
import spaceBg from '@/assets/bg-space.jpg';
import volcanoBg from '@/assets/bg-volcano.jpg';
import beachBg from '@/assets/bg-beach.jpg';
import underwaterBg from '@/assets/bg-underwater.jpg';
import shipwreckBg from '@/assets/bg-shipwreck.jpg';
import caveBg from '@/assets/bg-cave.jpg';
import cityBg from '@/assets/bg-city.jpg';
import storybookBg from '@/assets/bg-storybook.jpg';
import moonBg from '@/assets/bg-moon.jpg';
import forestBg from '@/assets/bg-forest.jpg';
import spookyCastleBg from '@/assets/bg-spookycastle.jpg';
import christmasBg from '@/assets/bg-christmas.jpg';




const BG_IMAGES: Partial<Record<GameBackground, string>> = {
  storybook: storybookBg,
  clouds: cloudsBg,
  wood: woodBg,
  space: spaceBg,
  volcano: volcanoBg,
  beach: beachBg,
  underwater: underwaterBg,
  shipwreck: shipwreckBg,
  cave: caveBg,
  city: cityBg,
  moon: moonBg,
  forest: forestBg,
  spookycastle: spookyCastleBg,
  christmas: christmasBg,
};

/**
 * @param override Optional GameBackground that overrides the user's setting.
 *                 Used by Adventure Mode so each level uses a fixed background
 *                 without unlocking it for the rest of the game.
 */
export function useGameBackground(override?: GameBackground): { className: string; style?: React.CSSProperties } {
  const { settings } = useSettings();
  // Under julsäsongen är julbilden förvald för spelare som aldrig
  // själva valt bakgrund. Inget sparas, så efter nyår gäller
  // deras vanliga bakgrund igen.
  const seasonalDefault: GameBackground =
    !settings.backgroundChosen && isChristmasSeason() ? 'christmas' : settings.background;
  const active = override ?? seasonalDefault;

  const img = BG_IMAGES[active];
  if (img) {
    return {
      className: 'game-bg-clouds',
      style: { backgroundImage: `url(${img})` },
    };
  }
  return { className: 'game-bg' };
}
