import React from 'react';
import { Button } from '@/components/ui/button';
import { useTranslation } from '@/hooks/useTranslation';

interface MascotBubbleProps {
  message: string;
  nextLabel: string;
  onNext: () => void;
  onSkip?: () => void;
}

export const MascotBubble: React.FC<MascotBubbleProps> = ({
  message,
  nextLabel,
  onNext,
  onSkip,
}) => {
  const { t } = useTranslation();

  return (
    <div className="fixed bottom-2 right-1 z-50 pointer-events-auto flex items-end gap-1 select-none">
      <div className="relative z-10 mb-10 translate-x-8 aspect-[2/1] w-[min(300px,calc(100vw-96px))] sm:mb-12 sm:w-[340px]">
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
            <p className="w-full text-[11px] sm:text-xs font-semibold leading-snug">
              {message}
            </p>
          </div>

          <div className="flex shrink-0 -translate-y-1 items-center justify-between gap-2 border-t border-amber-900/20 px-2 pt-1 sm:px-3">
            {onSkip && (
              <button
                onClick={onSkip}
                className="px-1 py-0.5 text-[10px] sm:text-[11px] text-[#70421f]/80 hover:text-[#4f2c14] font-medium underline"
              >
                {t.tutSkip}
              </button>
            )}
            <Button
              onClick={onNext}
              size="sm"
              className="ml-auto h-6 rounded-lg bg-transparent px-3 text-[10px] sm:text-xs font-bold text-[#70421f] shadow-none hover:bg-transparent hover:text-[#4f2c14] hover:shadow-none"
              style={{ backgroundColor: 'transparent', color: '#70421f', boxShadow: 'none' }}
            >
              {nextLabel}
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
  );
};
