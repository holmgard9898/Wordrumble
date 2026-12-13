import { useState, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDictionary } from '@/hooks/useDictionary';
import { useGameState } from '@/hooks/useGameState';
import { useHighScores } from '@/hooks/useHighScores';
import { useCoins } from '@/hooks/useCoins';
import { useUnlocks } from '@/hooks/useUnlocks';
import { isForestSecretWord } from '@/data/secretUnlocks';
import { useSfx } from '@/hooks/useSfx';
import { useBackgroundMusic } from '@/hooks/useBackgroundMusic';
import { useGameProgress } from '@/hooks/useGameProgress';
import { useSettings } from '@/contexts/SettingsContext';
import { useGameBackground } from '@/hooks/useGameBackground';
import { useTranslation } from '@/hooks/useTranslation';
import { GameBoard, type GameBoardHandle } from '@/components/game/GameBoard';
import { GameInfo } from '@/components/game/GameInfo';
import { WordHistory } from '@/components/game/WordHistory';
import { InGameMenu } from '@/components/game/InGameMenu';
import { GameOverOverlay } from '@/components/game/GameOverOverlay';
import { calculateCoinReward } from '@/utils/coinRewards';
import { useSavedGame } from '@/hooks/useSavedGame';
import { Menu, Volume2, VolumeX, Music, Zap, Bomb, Hash, Target } from 'lucide-react';
import { TutorialModal } from '@/components/TutorialModal';
import { getTutorialSteps } from '@/data/tutorials';
import { useTutorialSeen } from '@/hooks/useTutorialSeen';
import { useGameEffects } from '@/hooks/useGameEffects';
import { LightningOverlay } from '@/components/game/LightningOverlay';

export type GameMode = 'classic' | 'surge' | 'fiveplus' | 'bomb' | 'oneword';

const MODE_BADGE_CONFIG: Record<GameMode, { icon: string; color: string; border: string } | null> = {
  classic: null,
  surge: { icon: 'zap', color: 'rgba(234,179,8,0.2)', border: 'rgba(234,179,8,0.3)' },
  fiveplus: { icon: 'hash', color: 'rgba(34,211,238,0.2)', border: 'rgba(34,211,238,0.3)' },
  bomb: { icon: 'bomb', color: 'rgba(239,68,68,0.2)', border: 'rgba(239,68,68,0.3)' },
  oneword: { icon: 'target', color: 'rgba(16,185,129,0.2)', border: 'rgba(16,185,129,0.3)' },
};

const BADGE_ICONS: Record<string, React.ReactNode> = {
  zap: <Zap className="w-4 h-4 text-yellow-400" />,
  hash: <Hash className="w-4 h-4 text-cyan-400" />,
  bomb: <Bomb className="w-4 h-4 text-red-400" />,
  target: <Target className="w-4 h-4 text-emerald-400" />,
};

const GamePage = () => {
  const { mode = 'classic' } = useParams<{ mode: string }>();
  const navigate = useNavigate();
  const { settings, updateSettings } = useSettings();
  const bg = useGameBackground();
  const { t } = useTranslation();
  const gameMode = (['classic', 'surge', 'fiveplus', 'bomb', 'oneword'].includes(mode) ? mode : 'classic') as GameMode;

  const MODE_LABELS: Record<GameMode, string> = {
    classic: t.modeClassic, surge: t.modeSurge, fiveplus: t.modeFiveplus, bomb: t.modeBomb, oneword: t.modeOneword,
  };

  const { isValidWord, loading } = useDictionary(settings.language);
  const game = useGameState(isValidWord, gameMode, settings.language);
  const { addScore } = useHighScores();
  const { addCoins } = useCoins();
  const { unlock } = useUnlocks();
  const { recordClassicPlayed, recordSurgeMoves, recordBestSingleWord, recordBombScore } = useGameProgress();
  const { playSwap, playWordFound, playGameOver } = useSfx();
  const [showWords, setShowWords] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  // FIXED multi-bomb: one pixel position per exploded bomb.
  // Kept as a list — GameOverOverlay renders one explosion per entry.
  // explosionPx (singular) is kept only as backwards-compat = first bomb.
  const [explosionPxList, setExplosionPxList] = useState<{ x: number; y: number }[]>([]);
  const explosionPx = explosionPxList[0] ?? null;
  const boardRef = useRef<GameBoardHandle | null>(null);
  const boardWrapperRef = useRef<HTMLDivElement | null>(null);
  // Last good bomb positions, keyed by "row-col". If a bomb cell is already
  // gone when we measure (grid changed in the same commit as gameOver),
  // GameBoard's own cache usually saves us — this is the second safety net,
  // one per bomb instead of one shared position for all bombs.
  const lastExplosionPxByKeyRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const getCellRect = useCallback((row: number, col: number) => boardRef.current?.getCellRect(row, col) ?? null, []);
  const { lightning } = useGameEffects({
    lastWordEvent: game.lastWordEvent,
    movesUsed: game.movesUsed,
    getCellRect,
    containerEl: boardWrapperRef.current,
  });
  const { seen: tutorialSeen, markSeen: markTutorialSeen } = useTutorialSeen(`mode-${gameMode}`);
  const { seen: genericSwipeSeen, markSeen: markGenericSwipeSeen } = useTutorialSeen('generic-swipe');
  const [showTutorial, setShowTutorial] = useState(!tutorialSeen);
  useEffect(() => { setShowTutorial(!tutorialSeen); }, [tutorialSeen, gameMode]);

  useBackgroundMusic(!game.gameOver && !showMenu);

  // Capture pixel coords of EVERY exploded bomb cell.
  // useLayoutEffect (not useEffect) so this runs BEFORE paint — the overlay
  // never gets a chance to paint once with no positions and fall back to
  // 50%/50% (screen centre). Never throw away a good position: if
  // getCellRect() returns null because the cell is already removed, keep
  // that bomb's last good position instead of leaving it out.
  // game.explodedAtList comes from useGameState (multi-bomb). If an older
  // caller only sets explodedAt, fall back to that single position.
  useLayoutEffect(() => {
    if (game.gameOver && boardRef.current) {
      const list: { row: number; col: number }[] =
        (game as any).explodedAtList?.length > 0
          ? (game as any).explodedAtList
          : game.explodedAt
            ? [game.explodedAt]
            : [];
      if (list.length > 0) {
        const pxList: { x: number; y: number }[] = [];
        for (const pos of list) {
          const key = `${pos.row}-${pos.col}`;
          const rect = boardRef.current.getCellRect(pos.row, pos.col);
          if (rect) {
            const px = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
            lastExplosionPxByKeyRef.current.set(key, px);
            pxList.push(px);
          } else if (lastExplosionPxByKeyRef.current.get(key)) {
            pxList.push(lastExplosionPxByKeyRef.current.get(key)!);
          }
        }
        if (pxList.length > 0) setExplosionPxList(pxList);
      }
    }
    if (!game.gameOver) {
      setExplosionPxList([]);
    }
  }, [game.gameOver, game.explodedAt, (game as any).explodedAtList]);

  const savedGame = useSavedGame(`mode-${gameMode}`);

  // On load: restore saved in-progress game if any, else fresh reset
  useEffect(() => {
    if (loading) return;
    setScoreSaved(false);
    const saved = savedGame.load();
    if (saved && saved.movesLeft > 0 && saved.usedWords) {
      game.restoreSavedGame({
        grid: saved.grid,
        movesLeft: saved.movesLeft,
        score: saved.score,
        usedWords: saved.usedWords,
        movesUsed: saved.movesUsed,
        freeMovesRemaining: saved.freeMovesRemaining,
      });
    } else {
      game.resetGame();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, gameMode, settings.language]);

  // Persist in-progress game on every meaningful change
  useEffect(() => {
    if (loading || game.gameOver) return;
    // Skip saving the pristine starting state (no progress yet)
    if (game.movesUsed === 0 && game.usedWords.length === 0) return;
    savedGame.save({
      grid: game.grid,
      movesLeft: game.movesLeft,
      score: game.score,
      usedWords: game.usedWords,
      movesUsed: game.movesUsed,
      freeMovesRemaining: game.freeMovesRemaining,
    });
  }, [loading, game.gameOver, game.grid, game.movesLeft, game.score, game.usedWords, game.movesUsed, game.freeMovesRemaining, savedGame]);

  // Clear saved game on game over
  useEffect(() => {
    if (game.gameOver) savedGame.clear();
  }, [game.gameOver, savedGame]);


  const finalScore = gameMode === 'oneword' ? game.bestWordScore : game.score;

  const coinReward = useMemo(() => {
    if (!game.gameOver) return null;
    return calculateCoinReward(gameMode, game.score, game.usedWords, game.movesUsed, game.bestWordScore);
  }, [game.gameOver, gameMode, game.score, game.usedWords, game.movesUsed, game.bestWordScore]);

  useEffect(() => {
    if (game.gameOver && !scoreSaved) {
      addScore({ score: finalScore, wordsFound: game.usedWords.length, mode: gameMode, date: new Date().toISOString() });
      if (coinReward && coinReward.total > 0) addCoins(coinReward.total);
      setScoreSaved(true);
      if (gameMode === 'classic') recordClassicPlayed();
      if (gameMode === 'surge') recordSurgeMoves(game.movesUsed);
      if (gameMode === 'bomb') {
        recordBombScore(game.score);
        playGameOver();
        // Achievement: unlock Volcano background at 200+ points in Bomb Mode
        if (game.score >= 200) unlock('bg-volcano');
      }
      if (game.bestWordScore > 0) recordBestSingleWord(game.bestWordScore);
    }
  }, [game.gameOver, scoreSaved, finalScore, game.usedWords.length, gameMode, addScore, playGameOver, game.movesUsed, game.score, game.bestWordScore, recordClassicPlayed, recordSurgeMoves, recordBestSingleWord, recordBombScore, coinReward, addCoins]);

  useEffect(() => { if (game.lastFoundWord) playWordFound(); }, [game.lastFoundWord, playWordFound]);
  useEffect(() => { if (game.lastFoundWord && isForestSecretWord(game.lastFoundWord)) unlock('bg-forest'); }, [game.lastFoundWord, unlock]);

  const handleBubbleClick = useCallback((row: number, col: number) => {
    const hadSelection = game.selectedBubble !== null;
    game.handleBubbleClick(row, col);
    if (hadSelection) playSwap();
  }, [game, playSwap]);

  const handleReset = useCallback(() => { setScoreSaved(false); savedGame.clear(); game.resetGame(); }, [game, savedGame]);

  const badgeConfig = MODE_BADGE_CONFIG[gameMode];

  if (loading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center gap-4 ${bg.className}`} style={bg.style}>
        <div className="text-white text-2xl font-bold">Word Rumble</div>
        <div className="text-white/60">{t.loadingDict}</div>
        <div className="w-48 h-2 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full animate-pulse w-2/3" />
        </div>
      </div>
    );
  }

  return (
    <div className={`h-[100dvh] flex flex-col items-center ${bg.className}`} style={bg.style}>
      {/* ── Top bar: quick toggles left, menu right ── */}
      <div className="w-full flex items-center justify-between px-3 pt-2 pb-0 md:py-3 md:px-4 max-w-4xl shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            {settings.musicEnabled
              ? <Music className="w-5 h-5 text-white/70" />
              : <VolumeX className="w-5 h-5 text-white/40" />}
          </button>
          <button
            onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            {settings.sfxEnabled
              ? <Volume2 className="w-5 h-5 text-white/70" />
              : <VolumeX className="w-5 h-5 text-white/40" />}
          </button>
        </div>
        <button onClick={() => setShowMenu(true)} className="p-2 rounded-lg hover:bg-white/10 transition-colors">
          <Menu className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* ── Unified layout (mobile-style on all sizes) ── */}
      <div className="flex flex-col flex-1 w-full items-center min-h-0 px-1 max-w-md md:max-w-lg lg:max-w-2xl">
        <>
          {/* Title + mode badge */}
          <div className="w-full flex flex-col items-center pt-1 pb-2">
            <h1 className="text-3xl tracking-wide" style={{ fontFamily: '"Fredoka One", cursive' }}>
              <span className="text-yellow-400">Word</span>
              <span className="text-white/90"> </span>
              <span className="text-pink-400">Rumble</span>
            </h1>
            {badgeConfig && (
              <div className="flex items-center justify-center gap-1.5 rounded-lg py-0.5 px-3 mt-1" style={{ background: badgeConfig.color, border: `1px solid ${badgeConfig.border}` }}>
                {BADGE_ICONS[badgeConfig.icon]}
                <span className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: badgeConfig.border.replace('0.3', '1') }}>{MODE_LABELS[gameMode]}</span>
              </div>
            )}
          </div>

          {/* Game board */}
          <div ref={boardWrapperRef} className="relative flex items-start justify-center w-full">
            <GameBoard
              ref={boardRef}
              grid={game.grid}
              selectedBubble={game.selectedBubble}
              poppingCells={game.poppingCells}
              onBubbleClick={handleBubbleClick}
              onSwipe={game.handleSwipe}
              bonusPopups={game.bonusPopups}
              onBonusPopupDone={game.removeBonusPopup}
            />
            <LightningOverlay event={lightning} getCellRect={getCellRect} containerEl={boardWrapperRef.current} />
          </div>

          {/* Info panel */}
          <div className="w-full pt-1.5 pb-4">
            <GameInfo
              movesLeft={game.movesLeft}
              score={game.score}
              lastFoundWord={game.lastFoundWord}
              onResetGame={handleReset}
              onShowWords={() => setShowWords(true)}
              usedWordsCount={game.usedWords.length}
              mode={gameMode}
              bestWordScore={game.bestWordScore}
              bestWord={game.bestWord}
              freeMovesRemaining={game.freeMovesRemaining}
              hideBadge
            />
          </div>
        </>
      </div>

      <WordHistory open={showWords} onOpenChange={setShowWords} words={game.usedWords} />
      <InGameMenu open={showMenu} onClose={() => setShowMenu(false)} />
      <TutorialModal
        open={showTutorial}
        steps={getTutorialSteps(gameMode, settings.language, {
          includeGenericSwipe: gameMode === 'classic' && !genericSwipeSeen,
        })}
        onClose={() => {
          markTutorialSeen();
          if (gameMode === 'classic') markGenericSwipeSeen();
          setShowTutorial(false);
        }}
      />
      {game.gameOver && (
        <GameOverOverlay score={finalScore} wordsFound={game.usedWords.length} mode={gameMode} onRestart={handleReset} bestWord={game.bestWord} bestWordScore={game.bestWordScore} coinReward={coinReward} explosionPx={explosionPx} explosionPxList={explosionPxList} />
      )}
    </div>
  );
};

export default GamePage;
