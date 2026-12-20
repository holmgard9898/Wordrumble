import React from 'react';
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
  onNext: () => void;
  onSkip?: () => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  step,
  onNext,
  onSkip,
}) => {
  const { t } = useTranslation();

  if (step === 'complete') return null;

  const getStepText = () => {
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

  return (
    <>
      {/* Mörk bakgrund vid förklarande steg – stängs av under själva svepet */}
      {!isInteractiveSwipe && (
        <div className="fixed inset-0 bg-black/40 z-40 pointer-events-auto" onClick={onNext} />
      )}

      {/* Pratbubblan står vid sidan av skatan och pekar mot dess öppna näbb. */}
      <div className="absolute bottom-1 right-1 z-50 pointer-events-auto flex items-start gap-1 select-none">
        <div className="relative z-10 mt-3 max-w-[240px] sm:max-w-[280px]">
          <div
            aria-hidden="true"
            className="absolute top-0 right-[-25px] z-0 h-5 w-[26px]"
            style={{
              background: '#6b3518',
              clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute top-[2px] right-[-21px] z-[1] h-4 w-[22px]"
            style={{
              background: "url('/texture_parchment.png') center / cover",
              clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
            }}
          />
          <div className="parchment-popup relative z-10 p-3 shadow-2xl animate-scale-in text-stone-900">
            <p className="text-xs sm:text-sm font-semibold leading-relaxed mb-2">
              {getStepText()}
            </p>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-900/20">
              {onSkip && (
                <button
                  onClick={onSkip}
                  className="text-[11px] text-amber-900/70 hover:text-amber-950 font-medium underline px-1 py-0.5"
                >
                  {t.tutSkip}
                </button>
              )}
              <Button
                onClick={onNext}
                size="sm"
                className="ml-auto bg-amber-800 hover:bg-amber-900 text-amber-50 text-xs px-3 h-6 rounded-lg font-bold shadow-sm"
              >
                {step === 'words_btn' ? t.tutGotIt : t.tutNext}
              </Button>
            </div>
          </div>
        </div>

        <div className="relative z-20 mt-3 w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 animate-bounce-gentle">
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
