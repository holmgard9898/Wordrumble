import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { RotateCcw, List, Zap, Bomb, Hash, Target, Shield, X } from 'lucide-react';
import type { GameMode } from '@/pages/GamePage';
import { useTranslation } from '@/hooks/useTranslation';

export interface AdventurePowerup {
  id: string;
  icon: string;
  count: number;
  onUse: () => void;
}

interface GameInfoProps {
  movesLeft: number;
  score: number;
  onResetGame: () => void;
  onShowWords: () => void;
  usedWordsCount: number;
  blockedWordsCount?: number;
  mode: GameMode;
  bestWordScore?: number;
  bestWord?: string | null;
  hideBadge?: boolean;
  freeMovesRemaining?: number;
  adventurePowerups?: AdventurePowerup[];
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

const PANEL_DIALOG: React.CSSProperties = {
  borderStyle: 'solid',
  borderWidth: '18px',
  borderColor: 'transparent',
  borderImageSource: 'url(./nine_slice_knot_square.png)',
  borderImageSlice: '110 fill',
  borderImageWidth: '18px',
  borderImageRepeat: 'stretch',
  borderImageOutset: '0px',
  boxSizing: 'border-box',
  background: 'transparent',
  padding: '16px',
  color: '#3b2410',
};

const PARCHMENT_TEXT = '#3b2410';

function PanelBox({
  children,
  className = '',
  variant = 'stats',
  tutorialTarget,
  onClick,
  ariaLabel,
}: {
  children: React.ReactNode;
  className?: string;
  variant?: 'stats' | 'button';
  tutorialTarget?: 'score' | 'moves';
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const style: React.CSSProperties = {
    ...(variant === 'button' ? PANEL_BUTTON : PANEL_STATS),
    position: 'relative',
    zIndex: 1,
  };

  if (onClick) {
    return (
      <button
        type="button"
        data-tutorial-target={tutorialTarget}
        onClick={onClick}
        onPointerDown={(e) => e.stopPropagation()}
        aria-label={ariaLabel}
        className={`${className} cursor-pointer appearance-none text-center transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600/60`}
        style={style}
      >
        {children}
      </button>
    );
  }

  return (
    <div
      data-tutorial-target={tutorialTarget}
      className={className}
      style={style}
    >
      {children}
    </div>
  );
}

function getBonusRows(mode: GameMode, isSv: boolean): string[] {
  if (mode === 'surge') {
    return isSv
      ? [
          '5–6 bokstäver: +10 drag',
          '7–9 bokstäver: +25 drag',
          '10+ bokstäver: +50 drag',
          '10–14 poäng: +10 drag',
          '15+ poäng: +25 drag',
        ]
      : [
          '5–6 letters: +10 moves',
          '7–9 letters: +25 moves',
          '10+ letters: +50 moves',
          '10–14 points: +10 moves',
          '15+ points: +25 moves',
        ];
  }

  if (mode === 'bomb') {
    return isSv
      ? [
          'X2-bubbla: bokstavspoäng ×2',
          'X3-bubbla: bokstavspoäng ×3',
          '+5-bubbla: 5 fria drag',
          'Ingen bombtick under fria drag',
        ]
      : [
          'X2 bubble: letter points ×2',
          'X3 bubble: letter points ×3',
          '+5 bubble: 5 free moves',
          'Bomb timers pause during free moves',
        ];
  }

  return isSv
    ? [
        '4 bokstäver: +3 poäng',
        '5 bokstäver: +6 poäng',
        '6 bokstäver: +9 poäng',
        '7 bokstäver: +12 poäng',
        '8 bokstäver: 2x bokstavspoäng',
        '9 bokstäver: 3x bokstavspoäng',
        '10+ bokstäver: 4x bokstavspoäng',
      ]
    : [
        '4 letters: +3 points',
        '5 letters: +6 points',
        '6 letters: +9 points',
        '7 letters: +12 points',
        '8 letters: 2x letter points',
        '9 letters: 3x letter points',
        '10+ letters: 4x letter points',
      ];
}

export function GameInfo({
  movesLeft, score,
  onResetGame, onShowWords, usedWordsCount, blockedWordsCount = 0, mode,
  bestWordScore = 0, bestWord, hideBadge = false, freeMovesRemaining = 0, adventurePowerups,
}: GameInfoProps) {
  const { t, lang } = useTranslation();
  const [showBonusInfo, setShowBonusInfo] = useState(false);
  const [showPowerups, setShowPowerups] = useState(false);
  const powerups = (adventurePowerups ?? []).filter(p => p.count > 0);
  useEffect(() => { if (powerups.length === 0) setShowPowerups(false); }, [powerups.length]);

  const isBomb = mode === 'bomb';
  const bombPowerups = isBomb && powerups.length > 0;
  const isOneWord = mode === 'oneword';
  const isSv = lang === 'sv';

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
  const bonusRows = getBonusRows(mode, isSv);

  const bonusTitle = isSv
    ? mode === 'surge'
      ? 'Surge-bonusar'
      : mode === 'bomb'
        ? 'Bomb-bonusar'
        : 'Poängbonusar'
    : mode === 'surge'
      ? 'Surge bonuses'
      : mode === 'bomb'
        ? 'Bomb bonuses'
        : 'Score bonuses';

  const bonusDescription = isSv
    ? 'Poäng- och dragbonusar för det aktiva spelläget.'
    : 'Score and move bonuses for the active game mode.';

  const bonusCloseLabel = isSv ? 'Stäng' : 'Close';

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
            <PanelBox
              className={statsBoxClass}
              tutorialTarget="score"
              onClick={() => setShowBonusInfo(true)}
              ariaLabel={bonusTitle}
            >
              <div className={statsInnerClass}>
                <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.bestWord}</div>
                <div className="text-3xl md:text-3xl font-bold" style={{ color: '#1a6b3a' }}>{bestWordScore}</div>
                {bestWord && <div className="text-xs" style={{ color: 'rgba(59,36,16,0.6)' }}>{bestWord}</div>}
              </div>
            </PanelBox>
            <PanelBox className={statsBoxClass} tutorialTarget="moves">
              <div className={`${statsInnerClass} relative`}>
                <div className={showPowerups ? 'invisible' : ''}>
                  <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.movesLeft}</div>
                  <div data-moves-value="" className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : PARCHMENT_TEXT }}>{movesLeft}</div>
                </div>
                {!showPowerups && powerups.length > 0 && (
                  <>
                    <div className="absolute right-1 top-0 flex flex-col items-center gap-0.5 text- leading-none pointer-events-none" aria-hidden="true">
                      {powerups.map(p => <span key={p.id}>{p.icon}</span>)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPowerups(true)}
                      aria-label={isSv ? 'Visa powerups' : 'Show powerups'}
                      className="absolute inset-0 cursor-pointer appearance-none bg-transparent"
                    />
                  </>
                )}
                {showPowerups && (
                  <div className="absolute inset-0 flex">
                    {powerups.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => { p.onUse(); setShowPowerups(false); }}
                        className="flex-1 flex items-center justify-center gap-1 cursor-pointer appearance-none bg-transparent text-xl"
                        style={{ color: PARCHMENT_TEXT }}
                      >
                        <span>{p.icon}</span>
                        <span className="text-sm font-bold">×{p.count}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowPowerups(false)}
                      aria-label={isSv ? 'Stäng' : 'Close'}
                      className="absolute right-0 top-0 p-0.5 cursor-pointer appearance-none bg-transparent"
                      style={{ color: PARCHMENT_TEXT }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </PanelBox>
          </>
        ) : (
          <>
            <PanelBox
              className={statsBoxClass}
              tutorialTarget="score"
              onClick={bombPowerups ? undefined : () => setShowBonusInfo(true)}
              ariaLabel={bombPowerups ? undefined : bonusTitle}
            >
              <div className={`${statsInnerClass} relative`}>
                <div className={showPowerups && bombPowerups ? 'invisible' : ''}>
                  {isBomb && freeMovesRemaining > 0 && (
                    <div
                      className="absolute left-2 md:left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 text- sm:text-xs font-semibold whitespace-nowrap"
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
                {bombPowerups && !showPowerups && (
                  <>
                    <div className="absolute right-1 top-0 flex flex-col items-center gap-0.5 text- leading-none pointer-events-none" aria-hidden="true">
                      {powerups.map(p => <span key={p.id}>{p.icon}</span>)}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowBonusInfo(true)}
                      aria-label={bonusTitle}
                      className="absolute left-0 top-0 h-full w-2/3 cursor-pointer appearance-none bg-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPowerups(true)}
                      aria-label={isSv ? 'Visa powerups' : 'Show powerups'}
                      className="absolute right-0 top-0 h-full w-1/3 cursor-pointer appearance-none bg-transparent"
                    />
                  </>
                )}
                {bombPowerups && showPowerups && (
                  <div className="absolute inset-0 flex">
                    {powerups.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => { p.onUse(); setShowPowerups(false); }}
                        className="flex-1 flex items-center justify-center gap-1 cursor-pointer appearance-none bg-transparent text-xl"
                        style={{ color: PARCHMENT_TEXT }}
                      >
                        <span>{p.icon}</span>
                        <span className="text-sm font-bold">×{p.count}</span>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setShowPowerups(false)}
                      aria-label={isSv ? 'Stäng' : 'Close'}
                      className="absolute right-0 top-0 p-0.5 cursor-pointer appearance-none bg-transparent"
                      style={{ color: PARCHMENT_TEXT }}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </PanelBox>
            {!isBomb && (
              <PanelBox className={statsBoxClass} tutorialTarget="moves">
                <div className={`${statsInnerClass} relative`}>
                  <div className={showPowerups ? 'invisible' : ''}>
                    <div className="text-xs uppercase tracking-wider opacity-70" style={{ color: PARCHMENT_TEXT }}>{t.movesLeft}</div>
                    <div data-moves-value="" className="text-3xl md:text-3xl font-bold" style={{ color: movesLeft <= 10 ? '#8a1a1a' : PARCHMENT_TEXT }}>{movesLeft}</div>
                  </div>
                  {!showPowerups && powerups.length > 0 && (
                    <>
                      <div className="absolute right-1 top-0 flex flex-col items-center gap-0.5 text- leading-none pointer-events-none" aria-hidden="true">
                        {powerups.map(p => <span key={p.id}>{p.icon}</span>)}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowPowerups(true)}
                        aria-label={isSv ? 'Visa powerups' : 'Show powerups'}
                        className="absolute inset-0 cursor-pointer appearance-none bg-transparent"
                      />
                    </>
                  )}
                  {showPowerups && (
                    <div className="absolute inset-0 flex">
                      {powerups.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => { p.onUse(); setShowPowerups(false); }}
                          className="flex-1 flex items-center justify-center gap-1 cursor-pointer appearance-none bg-transparent text-xl"
                          style={{ color: PARCHMENT_TEXT }}
                        >
                          <span>{p.icon}</span>
                          <span className="text-sm font-bold">×{p.count}</span>
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setShowPowerups(false)}
                        aria-label={isSv ? 'Stäng' : 'Close'}
                        className="absolute right-0 top-0 p-0.5 cursor-pointer appearance-none bg-transparent"
                        style={{ color: PARCHMENT_TEXT }}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </PanelBox>
            )}
          </>
        )}
      </div>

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

      <Dialog open={showBonusInfo} onOpenChange={setShowBonusInfo}>
        <DialogContent
          style={PANEL_DIALOG}
          className="max-w-sm p-5 bg-transparent border-0 shadow-none text-[#3b2410] [&>button]:text-[#3b2410]"
          aria-describedby={undefined}
        >
          <DialogHeader>
            <DialogTitle className="text-center text-lg" style={{ color: PARCHMENT_TEXT }}>
              {bonusTitle}
            </DialogTitle>
            <DialogDescription className="sr-only">{bonusDescription}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5 py-1">
            {bonusRows.map((row) => (
              <div
                key={row}
                className="text-sm font-semibold text-center"
                style={{ color: PARCHMENT_TEXT }}
              >
                {row}
              </div>
            ))}
          </div>
          <Button
            type="button"
            onClick={() => setShowBonusInfo(false)}
            variant="ghost"
            className="w-full hover:bg-black/5"
            style={{ color: PARCHMENT_TEXT }}
          >
            {bonusCloseLabel}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
