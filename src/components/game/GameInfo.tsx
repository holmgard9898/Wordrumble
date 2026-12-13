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

// ── TRÄ = BARA RAMEN, PERGAMENT = HELA INSIDAN ──
// Ytterdiv: trä-textur, 5px padding = ramen. Inget annat.
// Innerdiv: pergament-textur, fyller allt innanför ramen.
// Som den lila utlinjen runt spelplanen, fast i trä.
const WOOD_FRAME: React.CSSProperties = {
  backgroundImage: 'url(/texture_wood.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  borderColor: '#4a2c12',
  boxShadow: '0 3px 0 rgba(60,35,10,0.55), 0 6px 14px rgba(0,0,0,0.35)',
  padding: 5,
};

const PARCHMENT_INNER: React.CSSProperties = {
  backgroundImage: 'url(/texture_parchment.png)',
  backgroundSize: 'cover',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  color: '#3b2410',
};

const TEXTURE_TEXT = '#3b2410';

// Liten hjälpare: träram utanpå + pergament inuti
function Frame({ children, outerClass = '' }: { children: React.ReactNode; outerClass?: string }) {
  return (
    <div className={`rounded-lg md:rounded-xl border-2 ${outerClass}`} style={WOOD_FRAME}>
      <div className="rounded- md:rounded- w-full h-full flex flex-col items-center justify-center text-center py-4 px-2 md:p-4" style={PARCHMENT_INNER}>
        {children}
      </div>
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
    surge: { icon: <Zap className="w-3.5 h-3.5 md:w-4 md:h-4 text-yellow-400" />, label: t.modeSurge, color: 'rgba(234,179,8,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
    fiveplus: { icon: <Hash className="w-3.5 h-3.5 md:w-4 md:h-4 text-cyan-400" />, label: t.modeFiveplus, color: 'rgba(34,211,238,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
    bomb: { icon: <Bomb className="w-3.5 h-3.5 md:w-4 md:h-4 text-red-400" />, label: t.modeBomb, color: 'rgba(239,68,68,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
    oneword: { icon: <Target className="w-3.5 h-3.5 md:w-4 md:h-4 text-emerald-400" />, label: t.modeOneword, color: 'rgba(16,185,129,0.2)', border: 'rgba(168, 85, 247, 0.6)' },
  };

  const badge = MODE_BADGE[mode];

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
            <Frame outerClass="flex-1">
              <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: TEXTURE_TEXT }}>{t.bestWord}</div>
              <div className="text-3xl md:text-3xl font-bold" style={{ color: '#1a6b3a' }}>{bestWordScore}</div>
              {bestWord && <div className="text-xs md:text-xs" style={{ color: 'rgba(59,36,16,0.6)' }}>{bestWord}</div>}
            </Frame>
            <Frame outerClass="flex-1">
              <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: TEXTURE_TEXT }}>{t.movesLeft}</div>
              <div className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : TEXTURE_TEXT }}>{movesLeft}</div>
            </Frame>
          </>
        ) : (
          <>
            <Frame outerClass="flex-1">
              <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: TEXTURE_TEXT }}>{t.score}</div>
              <div className="text-3xl md:text-3xl font-bold" style={{ color: TEXTURE_TEXT }}>{score}</div>
            </Frame>
            {!isBomb && (
              <Frame outerClass="flex-1">
                <div className="text- md:text-xs uppercase tracking-wider opacity-70" style={{ color: TEXTURE_TEXT }}>{t.movesLeft}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : TEXTURE_TEXT }}>{movesLeft}</div>
              </Frame>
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
        <div className="flex-1 rounded-lg md:rounded-xl border-2" style={WOOD_FRAME}>
          <Button
            onClick={onShowWords}
            variant="outline"
            size="sm"
            className="w-full gap-1.5 border-0 h-12 md:h-10 text-sm rounded- md:rounded-"
            style={PARCHMENT_INNER}
          >
            <List className="w-4 h-4" /> {t.words} ({usedWordsCount}{blockedWordsCount > 0 ? `+${blockedWordsCount}` : ''})
          </Button>
        </div>
        <div className="rounded-lg md:rounded-xl border-2" style={WOOD_FRAME}>
          <Button
            onClick={onResetGame}
            variant="outline"
            size="sm"
            className="gap-1.5 border-0 h-12 w-12 md:h-10 p-0 rounded- md:rounded-"
            style={PARCHMENT_INNER}
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
