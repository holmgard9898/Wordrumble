import React from 'react';
import { useTranslation } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';

export type TutorialStep =
  | 'welcome'        // Skatan förklarar att bokstäver måste ha samma färg
  | 'swipe_hint'     // Animerad handske och spökbokstav visar nedåtsvep
  | 'word_formed'    // Ordet bildades, poäng & använda ord förklaras
  | 'moves_explain'  // Peka på återstående drag
  | 'score_explain'  // Peka på poängen
  | 'words_btn'      // Peka på ordknappen
  | 'complete';      // Avslutning och spela vidare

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
    <div className="fixed inset-0 z-50 pointer-events-none flex flex-col justify-end p-4 md:p-6 select-none">
      {/* Mörk bakgrund vid introduktion och förklaringar så spelaren fokuserar */}
      {!isInteractiveSwipe && (
        <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={onNext} />
      )}

      {/* Skatan och pratbubblan i nedre högra hörnet */}
      <div className="relative z-10 flex items-end justify-end gap-3 max-w-md w-full ml-auto mr-1 mb-2 pointer-events-auto">
        {/* Pratbubbla till vänster om skatan */}
        <div className="parchment-popup flex-1 p-3.5 md:p-4 rounded-2xl shadow-2xl animate-scale-in text-stone-900 border-2 border-amber-900/40 relative">
          {/* Liten pil som pekar mot skatan till höger */}
          <div className="absolute -right-2 bottom-6 w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-l-[10px] border-l-[#f3e5c8]" />
          
          <p className="text-xs md:text-sm font-semibold leading-relaxed mb-2.5">
            {getStepText()}
          </p>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-900/20">
            {onSkip && (
              <button
                onClick={onSkip}
                className="text-xs text-amber-900/70 hover:text-amber-950 font-medium underline px-1 py-0.5"
              >
                {t.tutSkip}
              </button>
            )}
            <Button
              onClick={onNext}
              size="sm"
              className="ml-auto bg-amber-800 hover:bg-amber-900 text-amber-50 text-xs px-3.5 h-7 rounded-lg font-bold shadow-sm"
            >
              {step === 'words_btn' ? t.tutGotIt : t.tutNext}
            </Button>
          </div>
        </div>

        {/* Skatmaskoten riktad åt vänster in mot spelplanen */}
        <div className="w-20 h-20 md:w-28 md:h-28 flex-shrink-0 animate-bounce-gentle">
          <img
            src="./mascot_magpie_left.png"
            alt="Word Rumble Maskot"
            className="w-full h-full object-contain drop-shadow-xl"
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
};
