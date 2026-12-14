import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Swords, ChevronDown, Check } from 'lucide-react';
import { useHighScores } from '@/hooks/useHighScores';
import { useSfx } from '@/hooks/useSfx';
import { useGameBackground } from '@/hooks/useGameBackground';
import { useMenuMusic } from '@/hooks/useMenuMusic';
import { useAuth } from '@/hooks/useAuth';
import { useTranslation } from '@/hooks/useTranslation';
import { useUnlocks } from '@/hooks/useUnlocks';
import { supabase } from '@/integrations/supabase/client';
import { BubbleTitle } from '@/components/BubbleTitle';
import { BackButton } from '@/components/MenuButton';

interface OnlineStats {
  wins: number; losses: number; draws: number; totalMatches: number;
  totalScore: number; bestScore: number; bestWord: string | null; bestWordScore: number;
}

// EXAKT den gamla koden som såg bra ut
const parchmentCard = {
  backgroundImage: 'url(/nine_slice_knot_square.png)',
  backgroundSize: '112% 112%',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  border: 'none',
  boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
} as const;

const parchmentButton = {
  backgroundImage: 'url(/nine_slice_knot_square.png)',
  backgroundSize: '112% 112%',
  backgroundPosition: 'center',
  backgroundRepeat: 'no-repeat',
  backgroundColor: 'transparent',
  color: '#4a2f1a',
  border: 'none',
  boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
} as const;

// BARA dropdown-listan: den fixade ramen från bilden där listan såg bra ut
const parchmentDropdownList = {
  border: '18px solid transparent',
  borderImageSource: 'url(/nine_slice_knot_square.png)',
  borderImageSlice: '30 fill',
  borderImageWidth: '18px',
  borderImageOutset: '0px',
  borderImageRepeat: 'round',
  backgroundColor: 'transparent',
  boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
  boxSizing: 'border-box',
} as const;

const Statistics = () => {
  useMenuMusic();
  const navigate = useNavigate();
  const { scores } = useHighScores();
  const { playClick } = useSfx();
  const bg = useGameBackground();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { unlock } = useUnlocks();
  const [activeTab, setActiveTab] = useState<'highscore' | 'online'>('highscore');
  const [selectedMode, setSelectedMode] = useState('all');
  const [onlineMode, setOnlineMode] = useState('all');
  const [modeOpen, setModeOpen] = useState(false);
  const [onlineModeOpen, setOnlineModeOpen] = useState(false);
  const [onlineStats, setOnlineStats] = useState<OnlineStats>({ wins: 0, losses: 0, draws: 0, totalMatches: 0, totalScore: 0, bestScore: 0, bestWord: null, bestWordScore: 0 });
  const [loadingOnline, setLoadingOnline] = useState(true);

  const MODE_OPTIONS = [
    { value: 'all', label: t.allModes },
    { value: 'classic', label: t.modeClassic },
    { value: 'surge', label: t.modeSurge },
    { value: 'fiveplus', label: t.modeFiveplus },
    { value: 'oneword', label: t.modeOneword },
    { value: 'bomb', label: t.modeBomb },
  ];

  const ONLINE_MODE_OPTIONS = [
    { value: 'all', label: t.allModes },
    { value: 'classic', label: t.modeClassic },
    { value: 'surge', label: t.modeSurge },
    { value: 'fiveplus', label: t.modeFiveplus },
    { value: 'oneword', label: t.modeOneword },
  ];

  const normaliseMode = (m: string): string => {
    const lower = m.toLowerCase();
    if (['classic', 'klassisk', 'clásico', 'classique', 'classico', 'clássico', 'klassiek', 'klassinen'].includes(lower)) return 'classic';
    if (lower === 'word surge' || lower === 'surge') return 'surge';
    if (lower === 'bomb mode' || lower === 'bomb' || lower.includes('bomb') || lower.includes('bomba') || lower.includes('bombe') || lower.includes('pommi')) return 'bomb';
    if (lower === 'fiveplus' || lower.includes('5+')) return 'fiveplus';
    if (lower === 'oneword' || ['ett ord', 'one word', 'ein wort', 'una palabra', 'un mot', 'una parola', 'uma palavra', 'eén woord', 'et ord', 'yksi sana'].includes(lower)) return 'oneword';
    return lower;
  };

  useEffect(() => { if (user) loadOnlineStats(); }, [user, onlineMode]);

  const loadOnlineStats = async () => {
    if (!user) return;
    setLoadingOnline(true);
    let query = supabase.from('matches').select('*').eq('status', 'completed' as any).or(`player1_id.eq.${user.id},player2_id.eq.${user.id}`);
    if (onlineMode !== 'all') query = query.eq('mode', onlineMode as any);
    const { data: matches } = await query;
    if (!matches) { setLoadingOnline(false); return; }

    let wins = 0, losses = 0, draws = 0, totalScore = 0, bestScore = 0;
    let bestWord: string | null = null, bestWordScore = 0;
    for (const m of matches) {
      const isP1 = m.player1_id === user.id;
      const myScore = isP1 ? m.player1_score : m.player2_score;
      totalScore += myScore;
      if (myScore > bestScore) bestScore = myScore;
      if (!m.winner_id) draws++; else if (m.winner_id === user.id) wins++; else losses++;
      const myRounds = (isP1 ? m.player1_rounds_data : m.player2_rounds_data) as any[];
      if (Array.isArray(myRounds)) {
        for (const rd of myRounds) {
          if (rd.best_word_score && rd.best_word_score > bestWordScore) { bestWordScore = rd.best_word_score; bestWord = rd.best_word || null; }
        }
      }
    }
    setOnlineStats({ wins, losses, draws, totalMatches: matches.length, totalScore, bestScore, bestWord, bestWordScore });
    setLoadingOnline(false);
  };

  const filtered = selectedMode === 'all' ? scores : scores.filter(s => normaliseMode(s.mode) === selectedMode);
  const winRate = onlineStats.totalMatches > 0 ? Math.round((onlineStats.wins / onlineStats.totalMatches) * 100) : 0;

  const modeLabel = (m: string): string => {
    const key = normaliseMode(m);
    switch (key) {
      case 'classic': return t.modeClassic;
      case 'surge': return t.modeSurge;
      case 'fiveplus': return t.modeFiveplus;
      case 'oneword': return t.modeOneword;
      case 'bomb': return t.modeBomb;
      default: return m;
    }
  };

  useEffect(() => {
    if (onlineStats.wins >= 30) unlock('tile-sports');
  }, [onlineStats.wins, unlock]);

  // ENDA ändringen på flikarna: filtret flyttat från vald → ovald
  const tabBtn = (tab: 'highscore' | 'online') => ({
    className: 'flex-1 h-full flex items-center justify-center gap-2 font-semibold transition-colors',
    style: {
      background: activeTab === tab ? 'transparent' : 'rgba(74,47,26,0.16)',
      boxShadow: activeTab === tab ? 'none' : 'inset 0 0 0 1px rgba(74,47,26,0.35)',
      color: activeTab === tab ? '#4a2f1a' : '#6b4a2a',
      border: 'none',
      outline: 'none',
      cursor: 'pointer',
    } as const,
    onClick: () => { playClick(); setActiveTab(tab); },
  });

  // Egen dropdown — ingen shadcn Select, så ingen vit ruta kan komma tillbaka
  const renderDropdown = (
    options: { value: string; label: string }[],
    value: string,
    onChange: (v: string) => void,
    open: boolean,
    setOpen: (v: boolean) => void,
  ) => {
    const current = options.find(o => o.value === value);
    return (
      <div className="relative">
        <button
          type="button"
          onClick={() => { playClick(); setOpen(!open); }}
          className="w-full h-10 px-3 flex items-center justify-between text-left"
          style={parchmentButton}
        >
          <span>{current?.label}</span>
          <ChevronDown className="w-4 h-4 shrink-0" style={{ color: '#6b4a2a' }} />
        </button>
        {open && (
          <>
            <button type="button" aria-label="Stäng" onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default" style={{ background: 'transparent', border: 'none' }} />
            <div className="absolute left-0 right-0 top-full mt-1 z-50" style={{ ...parchmentDropdownList, padding: '4px' }}>
              {options.map(o => (
                <button
                  key={o.value}
                  type="button"
                  onClick={() => { playClick(); onChange(o.value); setOpen(false); }}
                  className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left"
                  style={{
                    background: o.value === value ? 'rgba(74,47,26,0.12)' : 'transparent',
                    color: '#4a2f1a',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  <span className="w-5 flex justify-center">{o.value === value ? <Check className="w-4 h-4" /> : null}</span>
                  <span>{o.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 ${bg.className}`} style={bg.style}>
      <div className="mb-6"><BubbleTitle text={t.statistics} size="md" /></div>

      <div className="w-full max-w-sm">
        <div className="rounded-2xl overflow-hidden flex h-12" style={parchmentCard}>
          <button {...tabBtn('highscore')}><Trophy className="w-4 h-4" /> {t.highscore}</button>
          <button {...tabBtn('online')}><Swords className="w-4 h-4" /> {t.online}</button>
        </div>

        {activeTab === 'highscore' && (
          <div className="mt-4">
            <div className="mb-3">
              {renderDropdown(MODE_OPTIONS, selectedMode, setSelectedMode, modeOpen, setModeOpen)}
            </div>
            <div className="rounded-2xl p-4 space-y-2" style={parchmentCard}>
              {filtered.length === 0 ? (
                <p className="text-center py-4" style={{ color: '#6b4a2a' }}>{t.noHighscores}{selectedMode !== 'all' ? ` (${selectedMode})` : ''}. {t.playARound}</p>
              ) : (
                filtered.slice(0, 10).map((s, i) => (
                  <div key={i} className="flex items-center justify-between py-2 last:border-0" style={{ borderBottom: '1px solid rgba(74,47,26,0.2)' }}>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-lg w-8" style={{ color: i === 0 ? '#a16207' : i === 1 ? '#57534e' : i === 2 ? '#92400e' : '#6b4a2a' }}>#{i + 1}</span>
                      <div>
                        <span className="font-semibold" style={{ color: '#4a2f1a' }}>{s.score} {t.points}</span>
                        <span className="text-xs ml-2" style={{ color: '#6b4a2a' }}>{s.wordsFound} {t.words.toLowerCase()} · {modeLabel(s.mode)}</span>
                      </div>
                    </div>
                    <span className="text-xs" style={{ color: '#8a6a4a' }}>{new Date(s.date).toLocaleDateString('sv')}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'online' && (
          <div className="mt-4">
            <div className="mb-3">
              {renderDropdown(ONLINE_MODE_OPTIONS, onlineMode, setOnlineMode, onlineModeOpen, setOnlineModeOpen)}
            </div>

            {!user ? (
              <div className="rounded-2xl p-8 text-center" style={parchmentCard}><p style={{ color: '#6b4a2a' }}>{t.loginForOnline}</p></div>
            ) : loadingOnline ? (
              <div className="rounded-2xl p-8 text-center" style={parchmentCard}><p style={{ color: '#6b4a2a' }}>{t.loading}</p></div>
            ) : onlineStats.totalMatches === 0 ? (
              <div className="rounded-2xl p-8 text-center" style={parchmentCard}>
                <Swords className="w-12 h-12 mx-auto mb-3" style={{ color: '#8b5a2b' }} />
                <p style={{ color: '#6b4a2a' }}>{t.noFinishedMatches}{onlineMode !== 'all' ? ` ${t.inThisMode}` : ''}!</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="flex-1 rounded-xl p-3 text-center backdrop-blur-2xl shadow-lg" style={{ background: 'rgba(15,55,30,0.88)', border: '1px solid rgba(34,197,94,0.5)' }}>
                    <p className="text-green-300 text-xs font-semibold">{t.wins}</p>
                    <p className="text-white text-2xl font-bold">{onlineStats.wins}</p>
                  </div>
                  <div className="flex-1 rounded-xl p-3 text-center backdrop-blur-2xl shadow-lg" style={{ background: 'rgba(60,15,15,0.88)', border: '1px solid rgba(239,68,68,0.5)' }}>
                    <p className="text-red-300 text-xs font-semibold">{t.losses}</p>
                    <p className="text-white text-2xl font-bold">{onlineStats.losses}</p>
                  </div>
                  <div className="flex-1 rounded-xl p-3 text-center backdrop-blur-2xl shadow-lg" style={{ background: 'rgba(20,18,40,0.9)', border: '1px solid rgba(255,255,255,0.25)' }}>
                    <p className="text-white/80 text-xs font-semibold">{t.draws}</p>
                    <p className="text-white text-2xl font-bold">{onlineStats.draws}</p>
                  </div>
                </div>
                <div className="rounded-2xl p-4 space-y-3" style={parchmentCard}>
                  <div className="flex justify-between items-center"><span className="text-sm" style={{ color: '#6b4a2a' }}>{t.matchesPlayed}</span><span className="font-semibold" style={{ color: '#4a2f1a' }}>{onlineStats.totalMatches}</span></div>
                  <div className="flex justify-between items-center"><span className="text-sm" style={{ color: '#6b4a2a' }}>{t.winRate}</span><span className="font-semibold" style={{ color: '#4a2f1a' }}>{winRate}%</span></div>
                  <div className="flex justify-between items-center"><span className="text-sm" style={{ color: '#6b4a2a' }}>{t.totalPoints}</span><span className="font-semibold" style={{ color: '#4a2f1a' }}>{onlineStats.totalScore}</span></div>
                  <div className="flex justify-between items-center"><span className="text-sm" style={{ color: '#6b4a2a' }}>{t.bestMatchScore}</span><span className="font-semibold" style={{ color: '#a16207' }}>{onlineStats.bestScore}</span></div>
                  {onlineStats.bestWord && (
                    <div className="flex justify-between items-center"><span className="text-sm" style={{ color: '#6b4a2a' }}>{t.bestWord}</span><span className="font-semibold" style={{ color: '#15803d' }}>{onlineStats.bestWord} (+{onlineStats.bestWordScore})</span></div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <BackButton onClick={() => { playClick(); navigate('/'); }} icon={<ArrowLeft className="w-4 h-4" />} label={t.mainMenu} className="mt-8" />
    </div>
  );
};

export default Statistics;
