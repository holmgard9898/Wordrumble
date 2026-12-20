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
      <div className="absolute bottom-1 right-1 z-50 pointer-events-auto flex items-end gap-1 select-none">
        <div className="relative z-10 max-w-[240px] sm:max-w-[280px]">
          <div
            aria-hidden="true"
            className="absolute bottom-8 sm:bottom-10 right-[-25px] z-0 h-5 w-[26px]"
            style={{
              background: '#cfdeec',
              clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute bottom-[34px] sm:bottom-[44px] right-[-21px] z-[1] h-4 w-[22px]"
            style={{
              background: 'linear-gradient(145deg, #fff 0%, #f8fbff 100%)',
              clipPath: 'polygon(0 0, 100% 50%, 0 100%)',
            }}
          />
          <div
            className="relative z-10 rounded-[18px] border px-4 py-3 text-slate-800 animate-scale-in"
            style={{
              background: 'linear-gradient(145deg, #fff 0%, #f8fbff 100%)',
              borderColor: '#cfdeec',
              boxShadow: '0 12px 30px rgba(20, 45, 70, 0.2)',
            }}
          >
            <p className="text-xs sm:text-sm font-semibold leading-relaxed mb-2">
              {getStepText()}
            </p>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-300/70">
              {onSkip && (
                <button
                  onClick={onSkip}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-medium underline px-1 py-0.5"
                >
                  {t.tutSkip}
                </button>
              )}
              <Button
                onClick={onNext}
                size="sm"
                className="ml-auto bg-sky-700 hover:bg-sky-800 text-white text-xs px-3 h-6 rounded-lg font-bold shadow-sm"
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
