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
  // ── NY: bara för äventyrsnivån ──
  // Sätt variant="parchment" på äventyrsnivån, lämna tom på alla andra.
  variant?: 'glass' | 'parchment';
}

// Lila genomskinlig — för alla vanliga nivåer
const GLASS_BOX: React.CSSProperties = {
  background: 'rgba(255,255,255,0.08)',
  border: '2px solid rgba(168,85,247,0.6)',
  backdropFilter: 'blur(8px)',
  boxShadow: '0 4px 16px rgba(0,0,0,0.25), inset 0 1px 0 rgba(255,255,255,0.15)',
};

// Pergament — BARA för äventyrsnivån
const PARCHMENT_BOX: React.CSSProperties = {
  backgroundImage: 'url(/texture_parchment.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  border: '2px solid rgba(120,85,35,0.7)',
  boxShadow: '0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,248,220,0.6)',
  color: '#3b2410',
};

export function GameInfo({
  movesLeft, score, lastFoundWord,
  onResetGame, onShowWords, usedWordsCount, blockedWordsCount = 0, mode,
  bestWordScore = 0, bestWord, hideBadge = false, freeMovesRemaining = 0,
  variant = 'glass',
}: GameInfoProps) {
  const { t } = useTranslation();
  const isBomb = mode === 'bomb';
  const isOneWord = mode === 'oneword';
  const isParchment = variant === 'parchment';

  // Välj stil efter variant
  const BOX = isParchment ? PARCHMENT_BOX : GLASS_BOX;
  const TITLE_COLOR = isParchment ? '#3b2410' : '#ffffff';
  const TEXT_COLOR = isParchment ? '#3b2410' : '#ffffff';
  const SUB_COLOR = isParchment ? 'rgba(59,36,16,0.7)' : 'rgba(255,255,255,0.7)';

  const MODE_BADGE: Record<GameMode, { icon: React.ReactNode; label: string; color: string; border: string } | null> = {
    classic: null,
    surge: { icon: <Zap className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400" />, label: t.modeSurge, color: 'rgba(234,179,8,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
    fiveplus: { icon: <Hash className="w-3.5 h-3.5 md:w-4 md:h-4 text-cyan-400" />, label: t.modeFiveplus, color: 'rgba(34,211,238,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
    bomb: { icon: <Bomb className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-400" />, label: t.modeBomb, color: 'rgba(239,68,68,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
    oneword: { icon: <Target className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400" />, label: t.modeOneword, color: 'rgba(16,185,129,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
  };

  const badge = MODE_BADGE[mode];
  const statsBoxClass = "flex-1 rounded-lg md:rounded-xl py-4 px-2 md:p-4 text-center";

  return (
    <div className="flex flex-col gap-1.5 md:gap-3 w-full px-0 md:px-0">
      {!hideBadge && badge && (
        <div className="flex items-center justify-center gap-1.5 rounded-lg py-0.5 px-2.5 self-center border-2" style={{ background: badge.color, borderColor: 'rgba(168, 85, 247, 0.6)' }}>
          {badge.icon}
          <span className="text- md:text-xs font-semibold uppercase tracking-wider text-white">{badge.label}</span>
        </div>
      )}

      <div className="flex gap-1.5 md:gap-3">
        {isOneWord ? (
          <>
            <div className={statsBoxClass} style={BOX}>
              <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: SUB_COLOR }}>{t.bestWord}</div>
              <div className="text-3xl md:text-3xl font-bold" style={{ color: isParchment ? '#1a6b3a' : TEXT_COLOR }}>{bestWordScore}</div>
              {bestWord && <div className="text-xs md:text-xs" style={{ color: SUB_COLOR }}>{bestWord}</div>}
            </div>
            <div className={statsBoxClass} style={BOX}>
              <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: SUB_COLOR }}>{t.movesLeft}</div>
              <div className="text-3xl md:text-3xl font-bold" style={{ color: TEXT_COLOR }}>{movesLeft}</div>
            </div>
          </>
        ) : (
          <>
            <div className={statsBoxClass} style={BOX}>
              <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: SUB_COLOR }}>{t.score}</div>
              <div className="text-3xl md:text-3xl font-bold" style={{ color: TEXT_COLOR }}>{score}</div>
            </div>
            {!isBomb && (
              <div className={statsBoxClass} style={BOX}>
                <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: SUB_COLOR }}>{t.movesLeft}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: TEXT_COLOR }}>{movesLeft}</div>
              </div>
            )}
          </>
        )}
      </div>

      {isBomb && freeMovesRemaining > 0 && (
        <div className="rounded-lg md:rounded-xl py-1.5 px-3 text-center self-center flex items-center gap-2 border-2"
          style={{ background: 'rgba(34,197,94,0.2)', borderColor: 'rgba(34,197,94,0.45)' }}>
          <span className="text-base">🛡</span>
          <span className="text-sm md:text-base font-bold text-green-300">
            {freeMovesRemaining} fri{freeMovesRemaining === 1 ? 'tt' : 'a'} drag
          </span>
        </div>
      )}

      {lastFoundWord && (
        <div className="rounded-lg md:rounded-xl p-2 md:p-3 text-center animate-pulse border-2" style={{ background: 'rgba(34,197,94,0.2)', borderColor: 'rgba(168, 85, 247, 0.6)' }}>
          <div className="text- md:text-xs uppercase tracking-wider opacity-70 text-green-300">{t.wordFound}</div>
          <div className="text-lg md:text-2xl font-bold tracking-widest text-green-300">{lastFoundWord}</div>
        </div>
      )}

      <div className="flex gap-1.5 md:gap-2">
        <Button
          onClick={onShowWords}
          variant="outline"
          size="sm"
          className="flex-1 gap-1.5 h-12 md:h-10 text-sm"
          style={{ ...BOX, color: TEXT_COLOR }}
        >
          <List className="w-4 h-4" /> {t.words} ({usedWordsCount}{blockedWordsCount > 0 ? `+${blockedWordsCount}` : ''})
        </Button>
        <Button
          onClick={onResetGame}
          variant="outline"
          size="sm"
          className="gap-1.5 h-12 w-12 md:h-10 p-0"
          style={{ ...BOX, color: TEXT_COLOR }}
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
