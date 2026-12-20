import React, { useState, useCallback } from 'react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export interface TutorialStep {
  title: string;
  body: string;
  visual?: React.ReactNode;
  /** If true, "Next" is disabled until `interactiveDone` is true. */
  interactive?: boolean;
  /**
   * Render-prop variant: receives a `done()` callback so the visual can mark
   * the step as complete from inside.
   */
  renderVisual?: (ctx: { done: () => void }) => React.ReactNode;
}

interface Props {
  open: boolean;
  steps: TutorialStep[];
  onClose: () => void;
}

export const TutorialModal: React.FC<Props> = ({ open, steps, onClose }) => {
  const { t, lang } = useTranslation();
  const [i, setI] = useState(0);
  const [doneSteps, setDoneSteps] = useState<Record<number, boolean>>({});
  const last = i === steps.length - 1;
  const first = i === 0;
  const step = steps[i];

  const close = useCallback(() => {
    setI(0);
    setDoneSteps({});
    onClose();
  }, [onClose]);

  const markDone = useCallback((idx: number) => {
    setDoneSteps((d) => ({ ...d, [idx]: true }));
  }, []);

  if (!step) return null;

  const stepDone = !!doneSteps[i];
  const interactiveLocked = step.interactive && !stepDone;
  const skipLabel = lang === 'sv' ? 'Hoppa över' : 'Skip';

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent
        aria-describedby={undefined}
        className="border-none bg-transparent p-0 shadow-none max-w-[620px] w-[calc(100vw-24px)]"
        style={{ background: 'transparent' }}
      >
        <div className="relative flex w-full items-end justify-center">
          <div className="relative aspect-[2/1] w-[min(500px,calc(100vw-100px))] shrink-0">
            <img
              src="./speakbubble-9-slice.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none drop-shadow-[0_10px_22px_rgba(20,45,70,0.28)]"
            />
            <div className="absolute inset-[13%_25%_27%_12%] z-10 flex flex-col text-[#70421f]">
        <div className="px-1 pt-1 pb-0 flex-1 min-h-0 overflow-hidden">
          <DialogTitle className="text-[13px] sm:text-base font-bold text-center mb-1">{step.title}</DialogTitle>
          {(step.visual || step.renderVisual) && (
            <div className="my-1 flex items-center justify-center min-h-[54px] max-h-[100px] overflow-hidden">
              {step.renderVisual
                ? step.renderVisual({ done: () => markDone(i) })
                : step.visual}
            </div>
          )}
          {step.body && (
            <p className="text-[11px] sm:text-xs leading-snug text-center whitespace-pre-line">{step.body}</p>
          )}
        </div>

        {/* Dots */}
        <div className="flex items-center justify-center gap-1 pb-1">
          {steps.map((_, idx) => (
            <span key={idx} className={`h-1.5 rounded-full transition-all ${idx === i ? 'w-6 bg-parchment-ink' : 'w-1.5 bg-parchment-ink/30'}`} />
          ))}
        </div>

        {/* Nav */}
        <div className="flex shrink-0 h-7 items-center justify-between gap-1 border-t border-amber-900/20 px-1 pt-1">
          <button
            onClick={() => setI((n) => Math.max(0, n - 1))}
            disabled={first}
            className="flex items-center gap-0.5 px-1 py-0.5 text-[10px] sm:text-xs font-bold text-[#70421f] disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" /> {t.back}
          </button>

          {interactiveLocked ? (
            <button
              onClick={() => markDone(i)}
              className="text-[10px] sm:text-xs underline px-1"
            >
              {skipLabel}
            </button>
          ) : last ? (
            <button onClick={close} className="ml-auto px-2 py-0.5 text-[10px] sm:text-xs font-bold text-[#70421f]">
              {t.play}
            </button>
          ) : (
            <button
              onClick={() => setI((n) => Math.min(steps.length - 1, n + 1))}
              className="ml-auto px-1 py-0.5 text-[#70421f]"
              aria-label={lang === 'sv' ? 'Nästa' : 'Next'}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
            </div>
          </div>
          </div>

          <div className="relative z-20 -ml-8 mb-2 w-20 h-20 sm:w-24 sm:h-24 shrink-0 animate-bounce-gentle">
            <img
              src="./mascot_magpie_left.png"
              alt="Word Rumble Maskot"
              draggable={false}
              className="w-full h-full object-contain drop-shadow-xl"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TutorialModal;
