import { Button } from '@/components/ui/button';
import { RotateCcw, List, Zap, Bomb, Hash, Target, Shield } from 'lucide-react';
import type { GameMode } from '@/pages/GamePage';
import { useTranslation } from '@/hooks/useTranslation';

interface GameInfoProps {
  movesLeft: number;
  score: number;
  lastFoundWord: string | null;
  onResetGame: () => void;
  onShowWords: () => void;
  usedWordsCount: number;
  blockedWordsCount?: number;
  mode: GameMode;
  bestWordScore?: number;
  bestWord?: string | null;
  hideBadge?: boolean;
  freeMovesRemaining?: number;
}

// Samma bild, men anpassad ram så att ytterstorleken linjerar perfekt.
const PANEL_STATS: React.CSSProperties = {
  borderStyle: 'solid',
  borderWidth: '14px',
  borderColor: 'transparent',
  borderImageSource: 'url(./nine_slice_knot_square.png)',
  borderImageSlice: '110 fill',
  borderImageWidth: '14px',
  borderImageRepeat: 'stretch',
  borderImageOutset: '0px',
  boxSizing: 'border-box',
  background: 'transparent',
  padding: '0px',
  margin: '0px',
};

const PANEL_BUTTON: React.CSSProperties = {
  borderStyle: 'solid',
  borderWidth: '10px',
  borderColor: 'transparent',
  borderImageSource: 'url(./nine_slice_knot_square.png)',
  borderImageSlice: '110 fill',
  borderImageWidth: '10px',
  borderImageRepeat: 'stretch',
  borderImageOutset: '0px',
  boxSizing: 'border-box',
  background: 'transparent',
  padding: '0px',
  margin: '0px',
};

const PARCHMENT_TEXT = '#3b2410';

function PanelBox({ children, className = '', variant = 'stats', tutorialTarget }: { children: React.ReactNode; className?: string; variant?: 'stats' | 'button'; tutorialTarget?: 'score' | 'moves' }) {
  return (
    <div data-tutorial-target={tutorialTarget} className={className} style={{ ...(variant === 'button' ? PANEL_BUTTON : PANEL_STATS), position: 'relative', zIndex: 1 }}>
      {children}
    </div>
  );
}

export function GameInfo({
  movesLeft, score, lastFoundWord,
  onResetGame, onShowWords, usedWordsCount, blockedWordsCount = 0, mode,
  bestWordScore = 0, bestWord, hideBadge = false, freeMovesRemaining = 0,
}: GameInfoProps) {
  const { t } = useTranslation();
  const isBomb = mode === 'bomb';
  const isOneWord = mode === 'oneword';

  const MODE_BADGE: Record<GameMode, { icon: React.ReactNode; label: string } | null> = {
    classic: null,
    surge: { icon: <Zap className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400" />, label: t.modeSurge },
    fiveplus: { icon: <Hash className="w-3.5 h-3.5 md:w-4 md:h-4 text-cyan-400" />, label: t.modeFiveplus },
    bomb: { icon: <Bomb className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-400" />, label: t.modeBomb },
    oneword: { icon: <Target className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400" />, label: t.modeOneword },
  };

  const badge = MODE_BADGE[mode];
  const statsBoxClass = "flex-1 text-center";
  const statsInnerClass = "py-1 px-2 md:py-1 md:px-4 text-center";

  return (
    <div className="flex flex-col w-full px-0 md:px-0 gap-1.5 md:gap-2">
      {!hideBadge && badge && (
        <div className="flex items-center justify-center gap-1.5 rounded-lg py-0.5 px-2.5 self-center border-2" style={{ background: 'transparent', borderColor: 'rgba(168, 85, 247, 0.6)', margin: '0 0 8px 0' }}>
          {badge.icon}
          <span className="text-xs font-semibold uppercase tracking-wider text-white">{badge.label}</span>
        </div>
      )}

      <div className="flex gap-1.5 md:gap-3">
        {isOneWord ? (
          <>
            <PanelBox className={statsBoxClass} tutorialTarget="score">
              <div className={statsInnerClass}>
                <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.bestWord}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: '#1a6b3a' }}>{bestWordScore}</div>
                {bestWord && <div className="text-xs" style={{ color: 'rgba(59,36,16,0.6)' }}>{bestWord}</div>}
              </div>
            </PanelBox>
            <PanelBox className={statsBoxClass}>
              <div className={statsInnerClass}>
                <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.movesLeft}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : PARCHMENT_TEXT }}>{movesLeft}</div>
              </div>
            </PanelBox>
          </>
        ) : (
          <>
            <PanelBox className={statsBoxClass} tutorialTarget="score">
              <div className={`${statsInnerClass} ${isBomb && freeMovesRemaining > 0 ? 'relative' : ''}`}>
                {isBomb && freeMovesRemaining > 0 && (
                  <div
                    className="absolute left-2 md:left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text-[10px] sm:text-xs font-semibold whitespace-nowrap"
                    style={{
                      color: PARCHMENT_TEXT,
                      textShadow: '0 1px 0 rgba(255,248,225,0.65), 0 -1px 1px rgba(91,48,20,0.18)',
                    }}
                    aria-label={`${freeMovesRemaining} ${freeMovesRemaining === 1 ? t.freeMove : t.freeMoves}`}
                  >
                    <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    <span>{freeMovesRemaining} {freeMovesRemaining === 1 ? t.freeMove : t.freeMoves}</span>
                  </div>
                )}
                <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.score}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: PARCHMENT_TEXT }}>{score}</div>
              </div>
            </PanelBox>
            {!isBomb && (
              <PanelBox className={statsBoxClass} tutorialTarget="moves">
                <div className={statsInnerClass}>
                  <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.movesLeft}</div>
                  <div className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : PARCHMENT_TEXT }}>{movesLeft}</div>
                </div>
              </PanelBox>
            )}
          </>
        )}
      </div>

      {lastFoundWord && (
        <div className="rounded-lg md:rounded-xl p-2 md:p-3 text-center border-2" style={{ background: 'transparent', borderColor: 'rgba(168, 85, 247, 0.6)', margin: '8px 0' }}>
          <div className="text-xs uppercase tracking-wider opacity-70 text-green-300">{t.wordFound}</div>
          <div className="text-lg md:text-2xl font-bold tracking-widest text-green-300">{lastFoundWord}</div>
        </div>
      )}

      <div className="flex gap-1.5 md:gap-2">
        <PanelBox className="flex-1" variant="button">
          <Button
            data-tutorial-target="words"
            onClick={onShowWords}
            variant="ghost"
            size="sm"
            className="w-full gap-1.5 h-8 md:h-8 text-sm bg-transparent hover:bg-black/5"
            style={{ color: PARCHMENT_TEXT, border: 'none', boxShadow: 'none' }}
          >
            <List className="w-4 h-4" /> {t.words} ({usedWordsCount}{blockedWordsCount > 0 ? `+${blockedWordsCount}` : ''})
          </Button>
        </PanelBox>
        <PanelBox className="shrink-0" variant="button">
          <Button
            onClick={onResetGame}
            variant="ghost"
            size="sm"
            className="gap-1.5 h-8 w-12 md:h-8 md:w-12 p-0 bg-transparent hover:bg-black/5"
            style={{ color: PARCHMENT_TEXT, border: 'none', boxShadow: 'none' }}
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </PanelBox>
      </div>
    </div>
  );
}
