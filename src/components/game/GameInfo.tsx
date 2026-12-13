import { Button } from '@/components/ui/button';
import { RotateCcw, List, Zap, Bomb, Hash, Target } from 'lucide-react';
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

// ── FIX: EN ram per element, aldrig två ──
// YTTRE = bara träram, ingen border-radius, ingen Tailwind-border
// INRE = bara pergament, ingen border alls
const FRAME_OUTER: React.CSSProperties = {
  borderStyle: 'solid',
  borderWidth: '18px',
  borderColor: 'transparent',
  borderImageSource: 'url(/wood-frame-9slice.png)',
  borderImageSlice: '240 fill',
  borderImageWidth: '18px',
  borderImageRepeat: 'stretch',
  borderImageOutset: '0px',
  boxShadow: '0 6px 14px rgba(0,0,0,0.35)',
  padding: '0px',
  background: 'transparent',
};

const PARCHMENT_INNER: React.CSSProperties = {
  backgroundImage: 'url(/texture_parchment.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  backgroundColor: '#e8d5a8',
  color: '#3b2410',
  width: '100%',
  height: '100%',
};

const PARCHMENT_TEXT = '#3b2410';

// En liten hjälpare så vi slipper upprepa outer+inner överallt
function FramedBox({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={className} style={FRAME_OUTER}>
      <div style={PARCHMENT_INNER}>{children}</div>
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

  const MODE_BADGE: Record<GameMode, { icon: React.ReactNode; label: string; color: string; border: string } | null> = {
    classic: null,
    surge: { icon: <Zap className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400" />, label: t.modeSurge, color: 'transparent', border: 'rgba(168, 85, 247, 0.6)' },
    fiveplus: { icon: <Hash className="w-3.5 h-3.5 md:w-4 md:h-4 text-cyan-400" />, label: t.modeFiveplus, color: 'transparent', border: 'rgba(168, 85, 247, 0.6)' },
    bomb: { icon: <Bomb className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-400" />, label: t.modeBomb, color: 'transparent', border: 'rgba(168, 85, 247, 0.6)' },
    oneword: { icon: <Target className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400" />, label: t.modeOneword, color: 'transparent', border: 'rgba(168, 85, 247, 0.6)' },
  };

  const badge = MODE_BADGE[mode];
  // OBS: ingen rounded-lg / border här längre — ramen sköts av FRAME_OUTER
  const statsBoxClass = "flex-1 text-center";
  const statsInnerClass = "py-4 px-2 md:p-4 text-center";

  return (
    <div className="flex flex-col gap-1.5 md:gap-3 w-full px-0 md:px-0">
      {!hideBadge && badge && (
        <div className="flex items-center justify-center gap-1.5 rounded-lg py-0.5 px-2.5 self-center border-2" style={{ background: 'transparent', borderColor: 'rgba(168, 85, 247, 0.6)' }}>
          {badge.icon}
          <span className="text- md:text-xs font-semibold uppercase tracking-wider text-white">{badge.label}</span>
        </div>
      )}

      <div className="flex gap-1.5 md:gap-3">
        {isOneWord ? (
          <>
            <FramedBox className={statsBoxClass}>
              <div className={statsInnerClass}>
                <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.bestWord}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: '#1a6b3a' }}>{bestWordScore}</div>
                {bestWord && <div className="text-xs md:text-xs" style={{ color: 'rgba(59,36,16,0.6)' }}>{bestWord}</div>}
              </div>
            </FramedBox>
            <FramedBox className={statsBoxClass}>
              <div className={statsInnerClass}>
                <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.movesLeft}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : PARCHMENT_TEXT }}>{movesLeft}</div>
              </div>
            </FramedBox>
          </>
        ) : (
          <>
            <FramedBox className={statsBoxClass}>
              <div className={statsInnerClass}>
                <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.score}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: PARCHMENT_TEXT }}>{score}</div>
              </div>
            </FramedBox>
            {!isBomb && (
              <FramedBox className={statsBoxClass}>
                <div className={statsInnerClass}>
                  <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.movesLeft}</div>
                  <div className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : PARCHMENT_TEXT }}>{movesLeft}</div>
                </div>
              </FramedBox>
            )}
          </>
        )}
      </div>

      {isBomb && freeMovesRemaining > 0 && (
        <div className="rounded-lg md:rounded-xl py-1.5 px-3 text-center self-center flex items-center gap-2 border-2"
          style={{ background: 'transparent', borderColor: 'rgba(34,197,94,0.45)' }}>
          <span className="text-base">🛡</span>
          <span className="text-sm md:text-base font-bold text-green-300">
            {freeMovesRemaining} fri{freeMovesRemaining === 1 ? 'tt' : 'a'} drag
          </span>
        </div>
      )}

      {lastFoundWord && (
        <div className="rounded-lg md:rounded-xl p-2 md:p-3 text-center border-2" style={{ background: 'transparent', borderColor: 'rgba(168, 85, 247, 0.6)' }}>
          <div className="text- md:text-xs uppercase tracking-wider opacity-70 text-green-300">{t.wordFound}</div>
          <div className="text-lg md:text-2xl font-bold tracking-widest text-green-300">{lastFoundWord}</div>
        </div>
      )}

      <div className="flex gap-1.5 md:gap-2">
        <FramedBox className="flex-1">
          <Button
            onClick={onShowWords}
            variant="ghost"
            size="sm"
            className="w-full gap-1.5 h-12 md:h-10 text-sm bg-transparent hover:bg-black/5"
            style={{ color: PARCHMENT_TEXT, border: 'none', boxShadow: 'none' }}
          >
            <List className="w-4 h-4" /> {t.words} ({usedWordsCount}{blockedWordsCount > 0 ? `+${blockedWordsCount}` : ''})
          </Button>
        </FramedBox>
        <FramedBox className="shrink-0">
          <Button
            onClick={onResetGame}
            variant="ghost"
            size="sm"
            className="gap-1.5 h-12 w-12 md:h-10 p-0 bg-transparent hover:bg-black/5"
            style={{ color: PARCHMENT_TEXT, border: 'none', boxShadow: 'none' }}
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </FramedBox>
      </div>
    </div>
  );
}
