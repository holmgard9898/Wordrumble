import React, { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Button } from '@/components/ui/button';

export type TutorialStep =
  | 'welcome'
  | 'swipe_hint'
  | 'word_formed'
  | 'moves_explain'
  | 'score_explain'
  | 'words_btn'
  | 'complete';

interface TutorialOverlayProps {
  step: TutorialStep;
  message?: string;
  avoidRect?: { top: number; left: number; right: number; bottom: number } | null;
  onNext: () => void;
  onSkip?: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  message,
  avoidRect,
  onNext,
  onSkip,
}) => {
  const { t } = useTranslation();
  const groupRef = useRef<HTMLDivElement>(null);
  const [topOffset, setTopOffset] = useState<number | null>(null);

  const getStepText = () => {
    if (message) return message;
    switch (step) {
      case 'welcome':
        return t.tutWelcome;
      case 'swipe_hint':
        return t.tutSwipeHint;
      case 'word_formed':
        return t.tutWordFormed;
      case 'moves_explain':
        return t.tutMovesExplain;
      case 'score_explain':
        return t.tutScoreExplain;
      case 'words_btn':
        return t.tutWordsBtnExplain;
      default:
        return '';
    }
  };

  const isInteractiveSwipe = step === 'swipe_hint';

  useLayoutEffect(() => {
    const group = groupRef.current;
    const container = group?.parentElement;
    if (!group || !container || !avoidRect) {
      setTopOffset(null);
      return;
    }

    const updatePosition = () => {
      const containerRect = container.getBoundingClientRect();
      const groupRect = group.getBoundingClientRect();
      const left = groupRect.left - containerRect.left;
      const right = groupRect.right - containerRect.left;
      const defaultTop = container.clientHeight - groupRect.height - 4;
      const overlapsHorizontally = left < avoidRect.right && right > avoidRect.left;
      const overlapsVertically = defaultTop < avoidRect.bottom && defaultTop + groupRect.height > avoidRect.top;

      if (!overlapsHorizontally || !overlapsVertically) {
        setTopOffset((current) => current === null ? current : null);
        return;
      }

      const above = avoidRect.top - groupRect.height - 8;
      const below = avoidRect.bottom + 8;
      const nextTop = above >= 0
        ? above
        : below + groupRect.height <= container.clientHeight
          ? below
          : above;
      setTopOffset((current) => current === nextTop ? current : nextTop);
    };

    updatePosition();
    const observer = new ResizeObserver(updatePosition);
    observer.observe(container);
    window.addEventListener('resize', updatePosition);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updatePosition);
    };
  }, [avoidRect, message, step]);

  if (step === 'complete') return null;

  return (
    <>
      {/* Mörk bakgrund vid förklarande steg – stängs av under själva svepet */}
      {!isInteractiveSwipe && (
        <div className="fixed inset-0 bg-black/40 z-40 pointer-events-auto" />
      )}

      {/* Pratbubblan står vid sidan av skatan och pekar mot dess öppna näbb. */}
      <div
        ref={groupRef}
        className={`absolute right-1 z-50 pointer-events-auto flex items-end gap-1 select-none ${topOffset === null ? 'bottom-1' : ''}`}
        style={topOffset === null ? undefined : { top: topOffset }}
      >
        <div className="relative z-10 mb-10 translate-x-8 aspect-[2/1] w-[min(320px,calc(100vw-100px))] sm:mb-12 sm:w-[360px]">
          <img
            src="./speakbubble-9-slice.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full select-none drop-shadow-[0_8px_16px_rgba(20,45,70,0.22)]"
            draggable={false}
          />
          <div
            className="absolute inset-[13%_25%_27%_12%] z-10 flex flex-col text-[#70421f] animate-scale-in"
            style={{ textShadow: '0 1px 0 rgba(255,248,225,0.65), 0 -1px 1px rgba(91,48,20,0.28)' }}
          >
                <div className="min-h-0 flex-1 overflow-y-auto flex items-center">
              <p className="w-full text-[13px] sm:text-sm font-semibold leading-snug">
                {getStepText()}
              </p>
            </div>

            <div className="flex shrink-0 -translate-y-1 items-center justify-between gap-2 border-t border-amber-900/20 px-2 pt-1 sm:px-3">
              {onSkip && (
                <button
                  onClick={onSkip}
                  className="px-1 py-0.5 text-[11px] sm:text-xs text-[#70421f]/80 hover:text-[#4f2c14] font-medium underline"
                >
                  {t.tutSkip}
                </button>
              )}
              <Button
                onClick={onNext}
                size="sm"
                className="ml-auto h-7 rounded-lg bg-transparent px-3 text-[11px] sm:text-xs font-bold text-[#70421f] shadow-none hover:bg-transparent hover:text-[#4f2c14] hover:shadow-none"
                style={{ backgroundColor: 'transparent', color: '#70421f', boxShadow: 'none' }}
              >
                {step === 'words_btn' ? t.tutGotIt : t.tutNext}
              </Button>
            </div>

          </div>
        </div>

        <div className="relative z-20 w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 animate-bounce-gentle">
          <img
            src="./mascot_magpie_left.png"
            alt="Word Rumble Maskot"
            className="w-full h-full object-contain drop-shadow-xl"
            draggable={false}
          />
        </div>
      </div>
    </>
  );
};
