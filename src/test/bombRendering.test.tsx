import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Bubble } from '@/components/game/Bubble';

const settings = vi.hoisted(() => ({ tileStyle: 'default' }));
vi.mock('@/contexts/SettingsContext', () => ({
  useSettings: () => ({ settings }),
}));

describe('bomb countdown rendering', () => {
  for (const style of ['default', 'soapbubble', 'sports', 'rubik', 'shapes']) {
    for (const timer of [10, 5, 4, 3, 2, 1, 0, -1]) {
      it(`renders timer ${timer} without crashing with ${style} tiles`, () => {
        settings.tileStyle = style;
        const markup = renderToStaticMarkup(<Bubble bubble={{ id: 'bomb', letter: 'A', color: 'red', value: 1, bomb: timer }} isSelected={false} isPopping={false} />);
        expect(markup).toContain(`>${timer}</span>`);
      });
    }
  }
});