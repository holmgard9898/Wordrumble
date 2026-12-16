import { useState, useCallback, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useDictionary } from '@/hooks/useDictionary';
import { useGameState } from '@/hooks/useGameState';
import { useSfx } from '@/hooks/useSfx';
import { useBackgroundMusic } from '@/hooks/useBackgroundMusic';
import { useSettings } from '@/contexts/SettingsContext';
import { useGameBackground } from '@/hooks/useGameBackground';
import { GameBoard, type GameBoardHandle } from '@/components/game/GameBoard';
import { GameInfo } from '@/components/game/GameInfo';
import { WordHistory } from '@/components/game/WordHistory';
import { InGameMenu } from '@/components/game/InGameMenu';
import { useGameEffects } from '@/hooks/useGameEffects';
import { LightningOverlay } from '@/components/game/LightningOverlay';
import { VersusHeader } from '@/components/multiplayer/VersusHeader';
import { Button } from '@/components/ui/button';
import { Menu, ArrowLeft, Trophy, Swords, Clock, Loader2, Volume2, VolumeX, Music, Flag } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { BubbleData, BUBBLE_COLORS, REDUCED_COLORS } from '@/data/gameConstants';
import { getLanguageConfig } from '@/data/languages';
import { createWordlessGrid } from '@/utils/gridGeneration';
import type { GameMode } from '@/pages/GamePage';
import { toast } from 'sonner';

interface MatchData {
  id: string;
  mode: 'classic' | 'surge' | 'fiveplus' | 'oneword';
  language: string;
  status: string;
  current_turn: string | null;
  current_round: number;
  current_phase: number;
  total_rounds: number;
  player1_id: string;
  player2_id: string | null;
  player1_score: number;
  player2_score: number;
  player1_rounds_data: any[];
  player2_rounds_data: any[];
  round_grids: Record<string, any>;
  shared_used_words: string[];
  winner_id: string | null;
}

const MODE_LABELS: Record<string, string> = {
  classic: 'Classic',
  surge: 'Word Surge',
  fiveplus: '5+ Bokstäver',
  oneword: 'Längsta Ordet',
};

function getMovesForPhase(mode: string, phase: number): number {
  if (mode === 'classic' || mode === 'fiveplus') {
    if (phase === 1) return 25;
    if (phase === 2) return 50;
    return 25;
  }
  if (mode === 'oneword') return 60;
  return 50; // surge
}

const MultiplayerGamePage = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { settings, updateSettings } = useSettings();
  const bg = useGameBackground();
  const { t } = useTranslation();
  

  const [match, setMatch] = useState<MatchData | null>(null);
  const matchLanguage = (match?.language as any) || settings.language;
  const langConfig = getLanguageConfig(matchLanguage);

  const [opponentName, setOpponentName] = useState('Motståndare');
  const [opponentAvatarUrl, setOpponentAvatarUrl] = useState<string | null>(null);
  const [myName, setMyName] = useState('Du');
  const [myAvatarUrl, setMyAvatarUrl] = useState<string | null>(null);
  const [loadingMatch, setLoadingMatch] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { isValidWord, loading: dictLoading } = useDictionary(matchLanguage);
  const { playSwap, playWordFound, playGameOver } = useSfx();

  const gameMode: GameMode = (match?.mode || 'classic') as GameMode;
  const colors = gameMode === 'fiveplus' ? REDUCED_COLORS : BUBBLE_COLORS;

  const game = useGameState(isValidWord, gameMode, matchLanguage);
  const boardRef = useRef<GameBoardHandle | null>(null);
  const boardWrapperRef = useRef<HTMLDivElement | null>(null);
  const getCellRect = useCallback((row: number, col: number) => boardRef.current?.getCellRect(row, col) ?? null, []);
  
  const { lightning } = useGameEffects({
    lastWordEvent: game.lastWordEvent,
    movesUsed: game.movesUsed,
    getCellRect,
    containerEl: boardWrapperRef.current,
  });

  const [showWords, setShowWords] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
   const getProgressKey = (m: MatchData) =>
    `wr-turn-${m.id}-r${m.current_round}-p${m.current_phase || 1}`;

  useBackgroundMusic(gameStarted && !showMenu);

  useEffect(() => {
    if (!matchId || !user) return;
    loadMatch();

    const channel = supabase
      .channel(`match-${matchId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'matches',
        filter: `id=eq.${matchId}`,
      }, (payload) => {
        setMatch(payload.new as unknown as MatchData);
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [matchId, user]);

  const loadMatch = async () => {
    if (!matchId) return;
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .eq('id', matchId)
      .single();

    if (error || !data) {
      toast.error('Matchen hittades inte');
      navigate('/challenge');
      return;
    }

    setMatch(data as unknown as MatchData);

    const opponentId = data.player1_id === user?.id ? data.player2_id : data.player1_id;
    const profileIds = [user?.id, opponentId].filter(Boolean) as string[];
    if (profileIds.length) {
      const { data: profiles } = (await supabase
        .from('public_profiles' as any)
        .select('user_id, display_name, avatar_url')
        .in('user_id', profileIds)) as any;
      profiles?.forEach((p: any) => {
        if (p.user_id === opponentId) {
          setOpponentName(p.display_name || 'Motståndare');
          setOpponentAvatarUrl(p.avatar_url);
        } else if (p.user_id === user?.id) {
          setMyName(p.display_name || 'Du');
          setMyAvatarUrl(p.avatar_url);
        }
      });
    }

    setLoadingMatch(false);
  };

  useEffect(() => {
    if (!match || !user || dictLoading || gameStarted) return;
    if (match.current_turn !== user.id) return;
    if (match.status !== 'active') return;

    let grid: BubbleData[][];
    const roundGrids = (match.round_grids || {}) as Record<string, any>;
    const currentPhase = match.current_phase || 1;
    const isClassicLike = match.mode === 'classic' || match.mode === 'fiveplus';

    if (isClassicLike && currentPhase > 1) {
      const prevPhaseKey = `r${match.current_round}_p${currentPhase - 1}`;
      if (roundGrids[prevPhaseKey]) {
        grid = roundGrids[prevPhaseKey] as BubbleData[][];
      } else {
        grid = createWordlessGrid({
          isValidWord,
          minWordLength: gameMode === 'fiveplus' ? 5 : 3,
          colors,
          pool: langConfig.letterPool,
          values: langConfig.letterValues,
        });
      }
    } else {
      const startKey = `r${match.current_round}_start`;
      if (roundGrids[startKey]) {
        grid = roundGrids[startKey] as BubbleData[][];
      } else {
        grid = createWordlessGrid({
          isValidWord,
          minWordLength: gameMode === 'fiveplus' ? 5 : 3,
          colors,
          pool: langConfig.letterPool,
          values: langConfig.letterValues,
        });
        const newGrids = { ...roundGrids, [startKey]: grid };
        supabase.from('matches').update({ round_grids: newGrids }).eq('id', match.id);
      }
    }

    const blockedWords = match.shared_used_words || [];
    const maxMoves = getMovesForPhase(match.mode, currentPhase);

        try {
      const raw = localStorage.getItem(getProgressKey(match));
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && Array.isArray(saved.grid) && saved.grid.length > 0) {
          game.startFromState(saved.grid, saved.movesLeft, blockedWords);
          game.restoreSavedGame(saved);
          setGameStarted(true);
          return;
        }
      }
    } catch {}
    game.startFromState(grid, maxMoves, blockedWords);
    setGameStarted(true);
  }, [match, user, dictLoading, gameStarted]);

  useEffect(() => {
    if (!match || !user || !gameStarted) return;
    if (match.current_turn !== user.id) return;
    if (game.gameOver) return;
    try {
      localStorage.setItem(getProgressKey(match), JSON.stringify({
        grid: game.grid,
        movesLeft: game.movesLeft,
        score: game.score,
        usedWords: game.usedWords,
        movesUsed: game.movesUsed,
        freeMovesRemaining: game.freeMovesRemaining,
      }));
    } catch {}
  }, [game.grid, game.movesLeft, game.score, game.usedWords, game.movesUsed, game.freeMovesRemaining, gameStarted, match, user]);
  useEffect(() => {
    if (game.lastFoundWord) playWordFound();
  }, [game.lastFoundWord, playWordFound]);

  const handleBubbleClick = useCallback((row: number, col: number) => {
    const hadSelection = game.selectedBubble !== null;
    game.handleBubbleClick(row, col);
    if (hadSelection) playSwap();
  }, [game, playSwap]);

  useEffect(() => {
    if (game.gameOver && gameStarted && match && !submitting) {
      submitTurn();
    }
  }, [game.gameOver, gameStarted]);

  const submitTurn = async () => {
    if (!match || !user || submitting) return;
    setSubmitting(true);

    const score = gameMode === 'oneword' ? game.bestWordScore : game.score;

    try {
      const { data, error } = await supabase.functions.invoke('submit-turn', {
        body: {
          match_id: match.id,
          score,
          words: game.usedWords.map(w => ({ word: w.word, score: w.score })),
          best_word: game.bestWord,
          best_word_score: game.bestWordScore,
          final_grid: game.grid,
        },
      });

      if (error) throw error;

      setMatch(data.match as MatchData);
      try { localStorage.removeItem(getProgressKey(match)); } catch {}
      setGameStarted(false);
      playGameOver();
    } catch (err: any) {
      toast.error('Kunde inte skicka tur');
      setSubmitting(false);
    }
  };

  if (loadingMatch || dictLoading) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center gap-4 ${bg.className}`} style={bg.style}>
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
        <div className="text-white/60">Laddar match...</div>
      </div>
    );
  }

  if (!match) return null;

  const isMyTurn = match.current_turn === user?.id;
  const isPlayer1 = match.player1_id === user?.id;
  const myScore = isPlayer1 ? match.player1_score : match.player2_score;
  const opponentScore = isPlayer1 ? match.player2_score : match.player1_score;

  const opponentRoundsData = (isPlayer1 ? match.player2_rounds_data : match.player1_rounds_data) || [];
  const opponentWordsThisRound = opponentRoundsData
    .filter((rd: any) => rd.round === match.current_round)
    .flatMap((rd: any) => (rd.words || []).map((w: any) => ({
      word: typeof w === 'string' ? w : w.word,
      score: typeof w === 'string' ? 0 : (w.score || 0),
    })));

  if (match.status === 'completed') {
    const iWon = match.winner_id === user?.id;
    const draw = !match.winner_id;

    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 gap-6 ${bg.className}`} style={bg.style}>
        <Trophy className={`w-16 h-16 ${iWon ? 'text-yellow-400' : draw ? 'text-white/50' : 'text-red-400'}`} />
        <h2 className="text-4xl font-bold text-white">
          {iWon ? 'Du vann!' : draw ? 'Oavgjort!' : `${opponentName} vann!`}
        </h2>

        <div className="flex gap-8 w-full max-w-md">
          <div className="flex-1 rounded-xl p-4 text-center" style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)' }}>
            <p className="text-blue-400 text-sm font-semibold mb-1">Du</p>
            <p className="text-white text-4xl font-bold">{myScore}</p>
          </div>
          <div className="flex-1 rounded-xl p-4 text-center" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <p className="text-red-400 text-sm font-semibold mb-1">{opponentName}</p>
            <p className="text-white text-4xl font-bold">{opponentScore}</p>
          </div>
        </div>

        <div className="rounded-xl p-4 w-full max-w-md" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <p className="text-white/70 text-sm mb-2">Omgångar</p>
          {(isPlayer1 ? match.player1_rounds_data : match.player2_rounds_data).map((rd: any, i: number) => {
            const opRd = (isPlayer1 ? match.player2_rounds_data : match.player1_rounds_data)[i];
            return (
              <div key={i} className="flex justify-between py-1 border-b border-white/5">
                <span className="text-white/50 text-sm">Omgång {i + 1}</span>
                <span className="text-blue-400 text-sm">{rd?.score ?? 0}</span>
                <span className="text-white/30 text-sm">vs</span>
                <span className="text-red-400 text-sm">{opRd?.score ?? 0}</span>
              </div>
            );
          })}
        </div>

        <Button
          onClick={() => navigate('/challenge')}
          variant="ghost"
          className="text-white/60 hover:text-white hover:bg-white/10 gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Tillbaka
        </Button>
      </div>
    );
  }

  if (!isMyTurn && !gameStarted) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 gap-6 ${bg.className}`} style={bg.style}>
        <Clock className="w-12 h-12 text-purple-400 animate-pulse" />
        <h2 className="text-2xl font-bold text-white">Inväntar {opponentName}</h2>
        <p className="text-white/50 text-sm">
          {MODE_LABELS[match.mode]} • Omgång {match.current_round}/{match.total_rounds} • Fas {match.current_phase || 1}/3
        </p>

        <div className="flex gap-8 w-full max-w-sm">
          <div className="flex-1 rounded-xl p-4 text-center" style={{ background: 'rgba(59,130,246,0.15)', border: '1px solid rgba(59,130,246,0.3)' }}>
            <p className="text-blue-400 text-sm font-semibold mb-1">Du</p>
            <p className="text-white text-3xl font-bold">{myScore}</p>
          </div>
          <div className="flex-1 rounded-xl p-4 text-center" style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <p className="text-red-400 text-sm font-semibold mb-1">{opponentName}</p>
            <p className="text-white text-3xl font-bold">{opponentScore}</p>
          </div>
        </div>

        <Button
          onClick={() => navigate('/challenge')}
          variant="ghost"
          className="text-white/60 hover:text-white hover:bg-white/10 gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Tillbaka till matcher
        </Button>
      </div>
    );
  }

  if (submitting || (game.gameOver && !isMyTurn)) {
    return (
      <div className={`min-h-screen flex flex-col items-center justify-center p-4 gap-6 ${bg.className}`} style={bg.style}>
        <Swords className="w-12 h-12 text-purple-400" />
        <h2 className="text-2xl font-bold text-white">Tur skickad!</h2>
        <p className="text-white/50 text-sm">
          Du fick {gameMode === 'oneword' ? game.bestWordScore : game.score} poäng denna omgång
        </p>
        <p className="text-white/40 text-xs">Inväntar {opponentName}...</p>

        <Button
          onClick={() => navigate('/challenge')}
          className="bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-500 hover:to-pink-400 text-white gap-2"
        >
          <ArrowLeft className="w-4 h-4" /> Tillbaka till matcher
        </Button>
      </div>
    );
  }

  const myRoundsData: any[] = (isPlayer1 ? match.player1_rounds_data : match.player2_rounds_data) || [];
  const opRoundsData: any[] = (isPlayer1 ? match.player2_rounds_data : match.player1_rounds_data) || [];
  const totalRounds = match.total_rounds || 2;
  const isOneWordMode = match.mode === 'oneword';
  const roundResults = Array.from({ length: totalRounds }, (_, i) => {
    const roundNum = i + 1;
    const myRd = myRoundsData.find((r: any) => r.round === roundNum);
    const opRd = opRoundsData.find((r: any) => r.round === roundNum);
    const myVal = isOneWordMode ? (myRd?.best_word_score ?? 0) : (myRd?.score ?? 0);
    const opVal = isOneWordMode ? (opRd?.best_word_score ?? 0) : (opRd?.score ?? 0);
    return {
      myScore: myVal,
      opponentScore: opVal,
      bothPlayed: !!myRd && !!opRd,
    };
  });
  const opponentPlayedCurrent = opRoundsData.some((r: any) => r.round === match.current_round);

  return (
    <div className={`min-h-screen flex flex-col items-center p-2 md:p-4 ${bg.className}`} style={bg.style}>
      <div className="w-full max-w-4xl flex items-center justify-between mb-2 px-1 gap-2">
        <div className="flex items-center gap-1 flex-1">
          <button
            onClick={() => updateSettings({ sfxEnabled: !settings.sfxEnabled })}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            {settings.sfxEnabled ? <Volume2 className="w-5 h-5 text-white/80" /> : <VolumeX className="w-5 h-5 text-white/40" />}
          </button>
          <button
            onClick={() => updateSettings({ musicEnabled: !settings.musicEnabled })}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Music className={`w-5 h-5 ${settings.musicEnabled ? 'text-white/80' : 'text-white/40'}`} />
          </button>
        </div>

        <h1 className="text-2xl md:text-3xl tracking-wide text-center" style={{ fontFamily: '"Fredoka One", cursive' }}>
          <span className="text-yellow-400">Word</span>
          <span className="text-white/90"> </span>
          <span className="text-pink-400">Rumble</span>
        </h1>

        <div className="flex items-center justify-end flex-1 gap-1">
          <button
            onClick={async () => {
              if (!match || !user) return;
              if (!confirm(t.forfeitConfirm)) return;
              const winnerId = match.player1_id === user.id ? match.player2_id : match.player1_id;
              await supabase.from('matches').update({ status: 'forfeit', winner_id: winnerId }).eq('id', match.id);
              toast.success(t.forfeitMatch);
              navigate('/challenge');
            }}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Flag className="w-5 h-5 text-white/80" />
          </button>
          <button onClick={() => setShowMenu(true)} className="p-2 rounded-lg hover:bg-white/10 transition-colors">
            <Menu className="w-5 h-5 md:w-6 md:h-6 text-white" />
          </button>
        </div>
      </div>

      <div className="w-full max-w-4xl text-center mb-2 px-1">
        <span className="text-white/50 text-xs md:text-sm">{MODE_LABELS[match.mode]} • Omg {match.current_round}/{match.total_rounds}</span>
      </div>

      <div className="w-full max-w-4xl mb-4 md:mb-6">
        <VersusHeader
          opponentName={opponentName}
          opponentAvatarUrl={opponentAvatarUrl}
          myName={myName}
          myAvatarUrl={myAvatarUrl}
          myScore={myScore}
          opponentScore={opponentScore}
          opponentHasPlayedCurrentRound={opponentPlayedCurrent}
          totalRounds={totalRounds}
          currentRound={match.current_round}
          rounds={roundResults}
        />
      </div>

      <div className="flex flex-col lg:flex-row gap-4 md:gap-8 items-center lg:items-start w-full max-w-4xl justify-center flex-1">
        <div ref={boardWrapperRef} className="relative w-full max-w-[min(100%,450px)] md:max-w-[500px]">
          <GameBoard
            ref={boardRef}
            grid={game.grid}
            selectedBubble={game.selectedBubble}
            poppingCells={game.poppingCells}
            onBubbleClick={handleBubbleClick}
            onSwipe={game.handleSwipe}
          />
          <LightningOverlay 
            key={game.lastWordEvent?.id}
            event={lightning} 
            getCellRect={getCellRect} 
            containerEl={boardWrapperRef.current} 
          />
        </div>
        
        <div className="w-full max-w-[min(100%,450px)] lg:w-72">
          <GameInfo
            movesLeft={game.movesLeft}
            score={game.score}
            lastFoundWord={game.lastFoundWord}
            onResetGame={() => {}}
            onShowWords={() => setShowWords(true)}
            usedWordsCount={game.usedWords.length}
            blockedWordsCount={opponentWordsThisRound.length}
            mode={gameMode}
            bestWordScore={game.bestWordScore}
            bestWord={game.bestWord}
          />
        </div>
      </div>

      <WordHistory open={showWords} onOpenChange={setShowWords} words={game.usedWords} blockedWords={opponentWordsThisRound} />
      <InGameMenu open={showMenu} onClose={() => setShowMenu(false)} />
    </div>
  );
};

export default MultiplayerGamePage;
