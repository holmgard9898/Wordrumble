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
import { useBombSounds } from '@/hooks/useBombSounds';
import { GameBoard, type GameBoardHandle } from '@/components/game/GameBoard';
import { GameInfo } from '@/components/game/GameInfo';
import { WordHistory } from '@/components/game/WordHistory';
import { InGameMenu } from '@/components/game/InGameMenu';
import { GameOverOverlay } from '@/components/game/GameOverOverlay';
import { calculateCoinReward } from '@/utils/coinRewards';
import { useSavedGame } from '@/hooks/useSavedGame';
import { Menu, Volume2, VolumeX, Music } from 'lucide-react';
import { useGameEffects } from '@/hooks/useGameEffects';
import { LightningOverlay } from '@/components/game/LightningOverlay';
import { ScoreStarsOverlay } from '@/components/ScoreStarsOverlay';
import { createSurgeTutorialGrid, createTutorialGrid } from '@/data/tutorialGrid';
import { hasSeenModeTutorial, markModeTutorialSeen, type ModeTutorialTopic } from '@/data/tutorialProgress';
import { TutorialOverlay, type TutorialStep } from '@/components/tutorial/TutorialOverlay';
import { AnimatedHand } from '@/components/tutorial/AnimatedHand';
import type { Position } from '@/data/gameConstants';

export type GameMode = 'classic' | 'surge' | 'fiveplus' | 'bomb' | 'oneword';

// Ikon per spelläge — classic = ingen ikon
const MODE_TITLE_ICONS: Partial<Record<GameMode, { src: string; alt: string }>> = {
  surge: { src: './surgeicon.png', alt: 'Surge mode' },
  fiveplus: { src: './5+icon.png', alt: '5+ mode' },
  bomb: { src: './bombicon.png', alt: 'Bomb mode' },
  oneword: { src: './onewordicon.png', alt: 'One Word mode' },
};

const GamePage = () => {
  const { mode = 'classic' } = useParams<{ mode: string }>();
  const navigate = useNavigate();
  const { settings, updateSettings } = useSettings();
  const bg = useGameBackground();
  const { t } = useTranslation();
  const gameMode = (['classic', 'surge', 'fiveplus', 'bomb', 'oneword'].includes(mode) ? mode : 'classic') as GameMode;

  const { isValidWord, loading } = useDictionary(settings.language);
  const game = useGameState(isValidWord, gameMode, settings.language);
  const { addScore, getBestScore } = useHighScores();
  const { addCoins } = useCoins();
  const { unlock } = useUnlocks();
  const { recordClassicPlayed, recordSurgeMoves, recordBestSingleWord, recordBombScore } = useGameProgress();
  const { playSwap, playWordFound, playGameOver } = useSfx();
  const [showWords, setShowWords] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [scoreSaved, setScoreSaved] = useState(false);
  const [previousBest, setPreviousBest] = useState(0);
  const [isNewHighscore, setIsNewHighscore] = useState(false);
  const [explosionPxList, setExplosionPxList] = useState<{ x: number; y: number }[]>([]);
  const explosionPx = explosionPxList[0] ?? null;
  const boardRef = useRef<GameBoardHandle | null>(null);
  const boardWrapperRef = useRef<HTMLDivElement | null>(null);
  const [tutorialTargetHand, setTutorialTargetHand] = useState<{ x: number; y: number } | null>(null);
  const [tutorialAvoidRect, setTutorialAvoidRect] = useState<{ top: number; left: number; right: number; bottom: number } | null>(null);
  const [tutorialTargetDragged, setTutorialTargetDragged] = useState(false);
  const [awaitingSurgeDemo, setAwaitingSurgeDemo] = useState(false);
  const lastExplosionPxByKeyRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const getCellRect = useCallback((row: number, col: number) => boardRef.current?.getCellRect(row, col) ?? null, []);
  const { lightning } = useGameEffects({
    lastWordEvent: game.lastWordEvent,
    movesUsed: game.movesUsed,
    getCellRect,
    containerEl: boardWrapperRef.current,
  });
  const isFirstTimeClassic = useMemo(() => {
    return gameMode === 'classic' && !localStorage.getItem('wr_tutorial_completed');
  }, [gameMode]);
  const [isTutorial, setIsTutorial] = useState(isFirstTimeClassic);
  const [tutStep, setTutStep] = useState<TutorialStep>('welcome');
  const [modeTutorial, setModeTutorial] = useState<ModeTutorialTopic | null>(() =>
    gameMode !== 'classic' && !hasSeenModeTutorial(gameMode, 'intro') ? 'intro' : null,
  );
  const lastTutorialModeRef = useRef(gameMode);
  useEffect(() => {
    if (lastTutorialModeRef.current === gameMode) return;
    lastTutorialModeRef.current = gameMode;
    setIsTutorial(gameMode === 'classic' && !localStorage.getItem('wr_tutorial_completed'));
    setTutStep('welcome');
    setTutorialTargetDragged(false);
    setAwaitingSurgeDemo(false);
    setModeTutorial(
      gameMode !== 'classic' && !hasSeenModeTutorial(gameMode, 'intro') ? 'intro' : null,
    );
  }, [gameMode]);

  const tutorialSwipeRow = game.grid[3]?.[2]?.color === 'red' ? 3 : 4;
  const handleGameSwipe = game.handleSwipe;

  // Beräkna handsvepets start och slut (följer det röda A:et nedåt)
  const handCoords = useMemo(() => {
    if (!isTutorial || tutStep !== 'swipe_hint') return null;
    const container = boardWrapperRef.current?.getBoundingClientRect();
    if (!container) return null;
    const row = tutorialSwipeRow;
    const rFrom = getCellRect(row, 2);
    const rTo = getCellRect(row + 1, 2);
    if (!rFrom || !rTo) return null;
    return {
      from: {
        x: rFrom.left - container.left + rFrom.width / 2,
        y: rFrom.top - container.top + rFrom.height / 2,
      },
      to: {
        x: rTo.left - container.left + rTo.width / 2,
        y: rTo.top - container.top + rTo.height / 2,
      },
    };
  }, [isTutorial, tutStep, getCellRect, tutorialSwipeRow]);

  const handleTutorialSwipe = useCallback((row: number, col: number, direction: 'up' | 'down' | 'left' | 'right') => {
    if (isTutorial && tutStep === 'swipe_hint' && row === tutorialSwipeRow && col === 2) {
      setTutorialTargetDragged(true);
    }
    handleGameSwipe(row, col, direction);
  }, [handleGameSwipe, isTutorial, tutStep, tutorialSwipeRow]);

  const modeTutorialCell = useMemo<Position | null>(() => {
    if (gameMode === 'surge' && (modeTutorial || awaitingSurgeDemo)) {
      return { row: 4, col: 2 };
    }

    if (!modeTutorial || modeTutorial === 'surgeLength' || modeTutorial === 'surgeScore') return null;

    if ((modeTutorial === 'intro' || modeTutorial === 'bomb') && gameMode === 'bomb') {
      for (let row = 0; row < game.grid.length; row++) {
        const col = game.grid[row].findIndex((bubble) => bubble.bomb !== undefined);
        if (col >= 0) return { row, col };
      }
      return null;
    }

    const matchesTopic = (powerup: string | undefined) => {
      if (modeTutorial === 'multipliers') return powerup === 'x2' || powerup === 'x3';
      if (modeTutorial === 'freeMoves') return powerup === 'free5';
      return false;
    };
    for (let row = 0; row < game.grid.length; row++) {
      const col = game.grid[row].findIndex((bubble) => matchesTopic(bubble.powerup));
      if (col >= 0) return { row, col };
    }
    return null;
  }, [modeTutorial, gameMode, game.grid, awaitingSurgeDemo]);

  const classicSwipeTarget = useMemo(
    () => isTutorial && tutStep === 'swipe_hint' && !tutorialTargetDragged
      ? { row: tutorialSwipeRow, col: 2 }
      : null,
    [isTutorial, tutStep, tutorialSwipeRow, tutorialTargetDragged],
  );
  const modeTutorialUiTarget =
    modeTutorial === 'intro'
      ? gameMode === 'surge' ? 'moves'
        : gameMode === 'oneword' ? 'score'
          : gameMode === 'fiveplus' ? 'board'
            : null
      : null;
  const classicTutorialUiTarget: Partial<Record<TutorialStep, string>> = {
    moves_explain: 'moves',
    score_explain: 'score',
    words_btn: 'words',
  };
  const tutorialUiTarget = modeTutorial
    ? modeTutorialUiTarget
    : isTutorial ? classicTutorialUiTarget[tutStep] : null;

  useLayoutEffect(() => {
    const container = boardWrapperRef.current;
    const target = tutorialUiTarget && tutorialUiTarget !== 'board'
      ? document.querySelector<HTMLElement>(`[data-tutorial-target="${tutorialUiTarget}"]`)
      : null;

    if ((!isTutorial && !modeTutorial && !awaitingSurgeDemo) || !container) {
      setTutorialTargetHand(null);
      setTutorialAvoidRect(null);
      return;
    }

    const updateTargetPosition = () => {
      const containerRect = container.getBoundingClientRect();
      const cellTarget = modeTutorialCell ?? classicSwipeTarget;
      const targetRect = cellTarget
        ? getCellRect(cellTarget.row, cellTarget.col)
        : target && target !== container
          ? target.getBoundingClientRect()
          : tutorialUiTarget === 'board' ? containerRect : null;
      if (!targetRect) {
        setTutorialTargetHand(null);
        setTutorialAvoidRect(null);
        return;
      }
      setTutorialTargetHand(modeTutorialCell || !classicSwipeTarget ? {
        x: targetRect.left - containerRect.left + targetRect.width / 2,
        y: targetRect.top - containerRect.top + targetRect.height / 2,
      } : null);
      setTutorialAvoidRect(cellTarget ? {
        top: targetRect.top - containerRect.top,
        left: targetRect.left - containerRect.left,
        right: targetRect.right - containerRect.left,
        bottom: targetRect.bottom - containerRect.top,
      } : null);
    };

    updateTargetPosition();
    const observer = new ResizeObserver(updateTargetPosition);
    observer.observe(container);
    if (target && target !== container) observer.observe(target);
    window.addEventListener('resize', updateTargetPosition);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateTargetPosition);
    };
  }, [isTutorial, modeTutorial, awaitingSurgeDemo, tutorialUiTarget, modeTutorialCell, classicSwipeTarget, getCellRect]);

  useEffect(() => {
    if (gameMode !== 'surge' || !awaitingSurgeDemo || game.usedWords.length === 0 || game.isProcessing) return;
    setAwaitingSurgeDemo(false);
    markModeTutorialSeen('surge', 'intro');
    markModeTutorialSeen('surge', 'surgeLength');
    markModeTutorialSeen('surge', 'surgeScore');
  }, [gameMode, awaitingSurgeDemo, game.usedWords.length, game.isProcessing]);

  useEffect(() => {
    if (loading || gameMode !== 'bomb' || isTutorial || modeTutorial || game.gameOver) return;
    const grid = game.grid;
    const hasBomb = grid.some((row) => row.some((bubble) => bubble.bomb !== undefined));
    const hasMultiplier = grid.some((row) => row.some((bubble) => bubble.powerup === 'x2' || bubble.powerup === 'x3'));
    const hasFreeMoves = grid.some((row) => row.some((bubble) => bubble.powerup === 'free5'));

    if (!hasSeenModeTutorial('bomb', 'bomb') && hasBomb) setModeTutorial('bomb');
    else if (!hasSeenModeTutorial('bomb', 'multipliers') && hasMultiplier) setModeTutorial('multipliers');
    else if (!hasSeenModeTutorial('bomb', 'freeMoves') && hasFreeMoves) setModeTutorial('freeMoves');
  }, [loading, gameMode, isTutorial, modeTutorial, game.gameOver, game.grid]);

  // Byt steg så fort spelaren har bildat ordet
  useEffect(() => {
    if (isTutorial && tutStep === 'swipe_hint' && game.usedWords.length > 0) {
      setTutStep('word_formed');
    }
  }, [isTutorial, tutStep, game.usedWords.length]);

  const handleTutNext = useCallback(() => {
    if (tutStep === 'welcome') setTutStep('swipe_hint');
    else if (tutStep === 'swipe_hint') setTutStep('word_formed');
    else if (tutStep === 'word_formed') setTutStep('moves_explain');
    else if (tutStep === 'moves_explain') setTutStep('score_explain');
    else if (tutStep === 'score_explain') setTutStep('words_btn');
    else if (tutStep === 'words_btn') {
      setTutStep('complete');
      localStorage.setItem('wr_tutorial_completed', 'true');
      setIsTutorial(false);
    }
  }, [tutStep]);

  const handleTutSkip = useCallback(() => {
    setTutStep('complete');
    localStorage.setItem('wr_tutorial_completed', 'true');
    setIsTutorial(false);
  }, []);

  const handleModeTutorialDismiss = useCallback(() => {
    if (!modeTutorial) return;
    if (gameMode === 'surge' && modeTutorial === 'intro') {
      setModeTutorial('surgeLength');
      return;
    }
    if (gameMode === 'surge' && modeTutorial === 'surgeLength') {
      setModeTutorial('surgeScore');
      return;
    }
    if (gameMode === 'surge' && modeTutorial === 'surgeScore') {
      setModeTutorial(null);
      setAwaitingSurgeDemo(true);
      return;
    }
    markModeTutorialSeen(gameMode, modeTutorial);
    if (gameMode === 'bomb' && modeTutorial === 'intro') {
      markModeTutorialSeen(gameMode, 'bomb');
    }
    setModeTutorial(null);
  }, [gameMode, modeTutorial]);

  const modeTutorialMessage = modeTutorial === 'intro'
    ? gameMode === 'surge' ? t.tutSurgeIntro
      : gameMode === 'fiveplus' ? t.tutFiveplusIntro
        : gameMode === 'oneword' ? t.tutOnewordIntro
          : gameMode === 'bomb' ? t.tutBombIntro : undefined
    : modeTutorial === 'bomb' ? t.tutBombIntro
      : modeTutorial === 'multipliers' ? t.tutMultipliersIntro
        : modeTutorial === 'freeMoves' ? t.tutFreeMovesIntro
          : modeTutorial === 'surgeLength' ? t.tutSurgeLengthBonus
            : modeTutorial === 'surgeScore' ? t.tutSurgeScoreBonus : undefined;

  useBackgroundMusic(!game.gameOver && !showMenu);

  const explodedBombCells: Position[] = useMemo(() => {
    const list: { row: number; col: number }[] =
      (game as any).explodedAtList?.length > 0
        ? (game as any).explodedAtList
        : game.explodedAt
          ? [game.explodedAt]
          : [];
    return list.map((p) => ({ row: p.row, col: p.col }));
  }, [game.gameOver, game.explodedAt, (game as any).explodedAtList]);
  const blastActive = game.gameOver && gameMode === 'bomb' && explodedBombCells.length > 0;

  // --- BOMBLJUD: RÄTT FÄLTNAMN ÄR `bomb` ---
  // I useGameState heter timern bara `bomb` (ett nummer, drag kvar)
  const bombs = useMemo(() => {
    if (gameMode !== 'bomb') return [];
    const found: { movesLeft: number }[] = [];
    const grid: any = (game as any).grid;
    if (!Array.isArray(grid)) return found;
    for (const row of grid) {
      if (!Array.isArray(row)) continue;
      for (const cell of row) {
        if (!cell || typeof cell !== 'object') continue;
        if (typeof cell.bomb === 'number') {
          found.push({ movesLeft: cell.bomb });
        }
      }
    }
    return found;
  }, [gameMode, (game as any).grid]);

  // Stubin vid 5, hjärta vid <5 (snabbare vid 3 och 1), explosion vid smäll
  useBombSounds(
    bombs,
    gameMode === 'bomb' && !game.gameOver && settings.sfxEnabled,
    blastActive && settings.sfxEnabled,
  );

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

  useEffect(() => {
    if (loading) return;
    setScoreSaved(false);
     const saved = savedGame.load();
    if (gameMode === 'classic' && !localStorage.getItem('wr_tutorial_completed')) {
      game.startFromState(createTutorialGrid(settings.language), 50);
    } else if (gameMode === 'surge' && !hasSeenModeTutorial('surge', 'intro')) {
      game.startFromState(createSurgeTutorialGrid(settings.language, isValidWord), 50);
    } else if (saved && saved.movesLeft > 0 && saved.usedWords) {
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

  useEffect(() => {
    if (loading || game.gameOver) return;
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
      const prevBest = getBestScore(gameMode);
      const isNew = finalScore > prevBest;
      setPreviousBest(prevBest);
      setIsNewHighscore(isNew);
      addScore({ score: finalScore, wordsFound: game.usedWords.length, mode: gameMode, date: new Date().toISOString() });
      if (coinReward && coinReward.total > 0) addCoins(coinReward.total);
      setScoreSaved(true);
      if (gameMode === 'classic') recordClassicPlayed();
      if (gameMode === 'surge') recordSurgeMoves(game.movesUsed);
      if (gameMode === 'bomb') {
        recordBombScore(game.score);
        playGameOver();
        if (game.score >= 200) unlock('bg-volcano');
      }
      if (game.bestWordScore > 0) recordBestSingleWord(game.bestWordScore);
    }
  }, [game.gameOver, scoreSaved, finalScore, game.usedWords.length, gameMode, addScore, getBestScore, playGameOver, game.movesUsed, game.score, game.bestWordScore, recordClassicPlayed, recordSurgeMoves, recordBestSingleWord, recordBombScore, coinReward, addCoins]);

  useEffect(() => { if (game.lastFoundWord) playWordFound(); }, [game.lastFoundWord, playWordFound]);
  useEffect(() => { if (game.lastFoundWord && isForestSecretWord(game.lastFoundWord)) unlock('bg-forest'); }, [game.lastFoundWord, unlock]);

  const handleBubbleClick = useCallback((row: number, col: number) => {
    const hadSelection = game.selectedBubble !== null;
    game.handleBubbleClick(row, col);
    if (hadSelection) playSwap();
  }, [game, playSwap]);

     const handleReset = useCallback(() => {
    setScoreSaved(false);
    setPreviousBest(0);
    setIsNewHighscore(false);
    savedGame.clear();
    if (gameMode === 'surge' && !hasSeenModeTutorial('surge', 'intro')) {
      game.startFromState(createSurgeTutorialGrid(settings.language, isValidWord), 50);
      setModeTutorial('intro');
      setAwaitingSurgeDemo(false);
    } else {
      game.resetGame();
    }
  }, [gameMode, game, savedGame, settings.language, isValidWord]);



  const titleIcon = MODE_TITLE_ICONS[gameMode];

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
    <div className={`h- flex flex-col items-center ${bg.className}`} style={bg.style}>
      {/* Inget <style>-hack här längre. Inga negativa marginaler. Gapet styrs bara av vanliga gap/margin. */}

         <div className="relative z-50 w-full flex items-center justify-between px-3 pt-2 pb-0 md:py-3 md:px-4 max-w-4xl shrink-0">
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
            data-muted={!settings.musicEnabled}
            aria-label={settings.musicEnabled ? 'Stäng av musik' : 'Slå på musik'}
            className="parchment-icon-btn"
          >
            {settings.musicEnabled ? <Music className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
            data-muted={!settings.sfxEnabled}
            aria-label={settings.sfxEnabled ? 'Stäng av ljudeffekter' : 'Slå på ljudeffekter'}
            className="parchment-icon-btn"
          >
            {settings.sfxEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
        </div>
        <button
          onClick={() => setShowMenu(true)}
          aria-label="Meny"
          className="parchment-icon-btn"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      <div className="flex flex-col flex-none w-full items-center justify-start min-h-0 px-1 max-w-md md:max-w-lg lg:max-w-2xl" style={{ gap: '0px' }}>
        <>
          <div className="w-full flex flex-col items-center pt-1 pb-0">
            {/* TITEL + LÄGES-IKON — titeln är orörd, ikonen tar ingen plats */}
            <div className="relative inline-flex items-center justify-center">
              <h1 className="text-3xl tracking-wide" style={{ fontFamily: '"Fredoka One", cursive' }}>
                <span className="text-yellow-400">Word</span>
                <span className="text-white/90"> </span>
                <span className="text-pink-400">Rumble</span>
              </h1>
              {titleIcon && (
                <img
                  src={titleIcon.src}
                  alt={titleIcon.alt}
                  draggable={false}
                  className="absolute left-full ml-1 top-1/2 -translate-y-[62%] w-8 h-8 md:w-10 md:h-10 pointer-events-none select-none"
                />
              )}
            </div>
            {/* Bannern ovanför spelplanen är borttagen — ingen MODE_BADGE här längre */}
          </div>

          <div ref={boardWrapperRef} data-tutorial-target="board" className="relative flex-none flex items-start justify-center w-full">
            <GameBoard
              ref={boardRef}
              grid={game.grid}
              selectedBubble={game.selectedBubble}
              poppingCells={game.poppingCells}
              tutorialTarget={
                modeTutorialCell
                ?? (isTutorial && tutStep === 'swipe_hint' && !tutorialTargetDragged
                  ? { row: tutorialSwipeRow, col: 2 }
                  : null)
              }
              onBubbleClick={handleBubbleClick}
              onSwipe={handleTutorialSwipe}
              bonusPopups={game.bonusPopups}
              onBonusPopupDone={game.removeBonusPopup}
              blastOrigins={blastActive ? explodedBombCells : null}
              blastActive={blastActive}
            />
            <LightningOverlay event={lightning} getCellRect={getCellRect} containerEl={boardWrapperRef.current} />
            {/* ─── JUICE: Flygande stjärnor (kommentera bort raden nedan för att stänga av) ─── */}
            <ScoreStarsOverlay event={game.lastWordEvent} getCellRect={getCellRect} />
            {handCoords && (
              <AnimatedHand from={handCoords.from} to={handCoords.to} duration={1200} />
            )}

            {tutorialTargetHand && (
              <AnimatedHand from={tutorialTargetHand} to={tutorialTargetHand} pointing />
            )}
            {((isTutorial && tutStep !== 'complete') || modeTutorial) && (
              <TutorialOverlay
                step={isTutorial ? tutStep : 'welcome'}
                message={modeTutorialMessage}
                avoidRect={tutorialAvoidRect}
                onNext={modeTutorial ? handleModeTutorialDismiss : handleTutNext}
                onSkip={modeTutorial ? undefined : handleTutSkip}
              />
            )}
          </div>

          {/* Bräde → POÄNG: vanligt positivt gap. 8px = 8px, kan inte överlappa. */}
          <div className="w-full pt-0 pb-0" style={{ marginTop: '8px' }}>
            <GameInfo
              movesLeft={game.movesLeft}
              score={game.score}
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

      {game.gameOver && (
         <GameOverOverlay score={finalScore} wordsFound={game.usedWords.length} mode={gameMode} onRestart={handleReset} bestWord={game.bestWord} bestWordScore={game.bestWordScore} coinReward={coinReward} explosionPx={explosionPx} explosionPxList={explosionPxList} isNewHighscore={isNewHighscore} previousBest={previousBest} />
      )}
    </div>
  );
};

export default GamePage;
