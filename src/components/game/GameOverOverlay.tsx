import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { Home, RotateCcw, Coins } from 'lucide-react';
import { useSettings } from '@/contexts/SettingsContext';
import { useTranslation } from '@/hooks/useTranslation';
import type { GameMode } from '@/pages/GamePage';
import type { CoinBreakdown } from '@/utils/coinRewards';

interface GameOverOverlayProps {
  score: number;
  wordsFound: number;
  mode: GameMode;
  onRestart: () => void;
  bestWord?: string | null;
  bestWordScore?: number;
  coinReward?: CoinBreakdown | null;
    explosionPxList?: { x: number; y: number }[] | null;
  isNewHighscore?: boolean;
  previousBest?: number;
}
  explosionPxList?: { x: number; y: number }[] | null;
}

type Fragment = {
  id: string;
  dx: number;
  dy: number;
  size: number;
  rot: number;
  delay: number;
  duration: number;
  shape: string;
  color: string;
};

type Smoke = {
  id: string;
  dx: number;
  dy: number;
  size: number;
  delay: number;
  duration: number;
};

// Deterministic pseudo-random so every render gives the same fragments
// for the same bomb index - no flicker, no hydration jump.
function seeded(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
export function GameOverOverlay({ score, wordsFound, mode, onRestart, bestWord, bestWordScore, coinReward, explosionPx, explosionPxList, isNewHighscore = false, previousBest = 0 }: GameOverOverlayProps) {
export function GameOverOverlay({ score, wordsFound, mode, onRestart, bestWord, bestWordScore, coinReward, explosionPx, explosionPxList }: GameOverOverlayProps) {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { t } = useTranslation();
  const isBomb = mode === 'bomb';
  const isOneWord = mode === 'oneword';
  const [showContent, setShowContent] = useState(false);
  const [explosionPhase, setExplosionPhase] = useState(0);
  const [showCoins, setShowCoins] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);

  const explosionPositions: { x: number; y: number }[] =
    explosionPxList && explosionPxList.length > 0
      ? explosionPxList
      : explosionPx
        ? [explosionPx]
        : [];
  const hasExplosionPos = explosionPositions.length > 0;

  // --- STEP 1: explosion pieces, built per bomb ---
  // 12 fragments per bomb, flying out from that bomb's own center.
  const fragmentsByBomb = useMemo<Fragment[][]>(() => {
    return explosionPositions.map((_, bombIdx) => {
      const out: Fragment[] = [];
      const COUNT = 12;
      for (let i = 0; i < COUNT; i++) {
        const seedBase = bombIdx * 100 + i * 17 + 3;
        const angle = (i / COUNT) * Math.PI * 2 + seeded(seedBase) * 0.7;
        const dist = 70 + seeded(seedBase + 1) * 130; // px out from center
        const colors = ['#ff5a00', '#ff8c00', '#ffb800', '#ff2d00', '#ffd23e'];
        out.push({
          id: `frag-${bombIdx}-${i}`,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 12,
          size: 8 + seeded(seedBase + 2) * 14,
          rot: (seeded(seedBase + 3) - 0.5) * 320,
          delay: seeded(seedBase + 4) * 60,
          duration: 320 + seeded(seedBase + 5) * 160,
          shape: i % 3 === 0 ? 'polygon(50% 0%, 100% 100%, 0% 100%)' : i % 3 === 1 ? 'polygon(20% 0%, 100% 20%, 80% 100%, 0% 80%)' : 'polygon(50% 0%, 100% 60%, 60% 100%, 0% 70%)',
          color: colors[i % colors.length],
        });
      }
      return out;
    });
  }, [explosionPositions]);

  const smokeByBomb = useMemo<Smoke[][]>(() => {
    return explosionPositions.map((_, bombIdx) => {
      const out: Smoke[] = [];
      for (let i = 0; i < 6; i++) {
        const seedBase = bombIdx * 50 + i * 29 + 7;
        const angle = (i / 6) * Math.PI * 2 + seeded(seedBase) * 0.9;
        const dist = 55 + seeded(seedBase + 1) * 75;
        out.push({
          id: `smoke-${bombIdx}-${i}`,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 18,
          size: 34 + seeded(seedBase + 2) * 38,
          delay: 140 + i * 45 + seeded(seedBase + 3) * 50,
          duration: 500 + seeded(seedBase + 4) * 220,
        });
      }
      return out;
    });
  }, [explosionPositions]);

  const [waitExpired, setWaitExpired] = useState(false);
  useEffect(() => {
    if (!isBomb) return;
    if (hasExplosionPos) return;
    const t = setTimeout(() => setWaitExpired(true), 500);
    return () => clearTimeout(t);
  }, [isBomb, hasExplosionPos]);

  useEffect(() => {
    if (isBomb) {
      if (!hasExplosionPos && !waitExpired) return;
      setExplosionPhase(1);
      const t1 = setTimeout(() => setExplosionPhase(2), 400);
      const t2 = setTimeout(() => setExplosionPhase(3), 800);
      // Game Over only after the animation is done - board is empty first.
      const t3 = setTimeout(() => setShowContent(true), 1300);
      return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
    } else {
      const t0 = setTimeout(() => setShowContent(true), 300);
      return () => clearTimeout(t0);
    }
  }, [isBomb, hasExplosionPos, waitExpired]);

  useEffect(() => {
    if (showContent && coinReward && coinReward.total > 0) {
      const t0 = setTimeout(() => setShowCoins(true), 600);
      return () => clearTimeout(t0);
    }
  }, [showContent, coinReward]);

  useEffect(() => {
    if (!showContent || !settings.sfxEnabled) return;
    const ctx = new AudioContext();
    ctxRef.current = ctx;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(settings.sfxVolume * 0.12, ctx.currentTime);
    masterGain.connect(ctx.destination);
    if (isBomb) {
      const notes = [392, 349, 330, 294, 262];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.connect(g); g.connect(masterGain); osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.25);
        g.gain.setValueAtTime(0.3, ctx.currentTime + i * 0.25);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.25 + 0.4);
        osc.start(ctx.currentTime + i * 0.25); osc.stop(ctx.currentTime + i * 0.25 + 0.4);
      });
    } else {
      const notes = [523, 659, 784, 1047, 784, 1047, 1319];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator(); const g = ctx.createGain();
        osc.connect(g); g.connect(masterGain); osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
        g.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.15);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.35);
        osc.start(ctx.currentTime + i * 0.15); osc.stop(ctx.currentTime + i * 0.15 + 0.35);
      });
    }
    return () => { ctx.close(); };
  }, [showContent, isBomb, settings.sfxEnabled, settings.sfxVolume]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <style>{`
        @keyframes wr-frag-fly {
          0% { transform: translate(-50%,-50%) scale(1) rotate(0deg); opacity: 1; filter: brightness(1.6); }
          100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.25) rotate(var(--rot)); opacity: 0; filter: brightness(0.6); }
        }
        @keyframes wr-smoke {
          0% { transform: translate(-50%,-50%) scale(0.4); opacity: 0; }
          25% { opacity: 0.55; }
          100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.35); opacity: 0; }
        }
        @keyframes wr-blast {
          0% { transform: translate(-50%,-50%) scale(0.15); opacity: 1; }
          100% { transform: translate(-50%,-50%) scale(1); opacity: 0; }
        }
        @keyframes wr-ring {
          0% { transform: translate(-50%,-50%) scale(0.1); opacity: 0.95; }
          100% { transform: translate(-50%,-50%) scale(1); opacity: 0; }
        }
      `}</style>

      <div className={`absolute inset-0 transition-opacity duration-500 ${showContent ? 'opacity-100' : 'opacity-0'}`} style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} />

      {isBomb && hasExplosionPos && explosionPhase >= 1 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {explosionPositions.map((pos, bombIdx) => (
            <div key={`${pos.x}-${pos.y}-${bombIdx}`} className="absolute" style={{ left: `${pos.x}px`, top: `${pos.y}px`, width: 0, height: 0 }}>
              {/* BLAST - gradient, strongest in center, uneven edge, grows then fades */}
              <div className="absolute rounded-full" style={{
                left: 0, top: 0, width: 340, height: 340, transform: 'translate(-50%,-50%)',
                background: 'radial-gradient(circle, rgba(255,255,220,1) 0%, rgba(255,210,60,0.95) 18%, rgba(255,120,0,0.85) 42%, rgba(200,40,0,0.45) 68%, transparent 82%)',
                animation: `wr-blast 520ms cubic-bezier(0.2,0.7,0.3,1) ${bombIdx * 60}ms both`,
                willChange: 'transform, opacity',
              }} />
              {/* RING - thin glowing ring growing from the blast point. */}
              <div className="absolute rounded-full" style={{
                left: 0, top: 0, width: 520, height: 520, transform: 'translate(-50%,-50%)',
                border: '3px solid rgba(255,200,80,0.9)',
                boxShadow: '0 0 22px rgba(255,160,0,0.8), inset 0 0 18px rgba(255,180,40,0.5)',
                animation: `wr-ring 650ms ease-out ${bombIdx * 60}ms both`,
                willChange: 'transform, opacity',
              }} />
              {/* SMOKE - small puffs at the edge, appear fast, disappear fast */}
              {smokeByBomb[bombIdx]?.map((s) => (
                <div key={s.id} className="absolute rounded-full" style={{
                  left: 0, top: 0, width: s.size, height: s.size,
                  background: 'radial-gradient(circle, rgba(120,120,120,0.55) 0%, rgba(90,90,90,0.28) 55%, transparent 75%)',
                  filter: 'blur(3px)',
                  ['--dx' as any]: `${s.dx}px`,
                  ['--dy' as any]: `${s.dy}px`,
                  animation: `wr-smoke ${s.duration}ms ease-out ${s.delay + bombIdx * 60}ms both`,
                  willChange: 'transform, opacity',
                }} />
              ))}
              {/* FRAGMENTS - the exploded bubble itself, flying out from center. */}
              {fragmentsByBomb[bombIdx]?.map((f) => (
                <div key={f.id} className="absolute" style={{
                  left: 0, top: 0, width: f.size, height: f.size,
                  background: f.color,
                  clipPath: f.shape,
                  filter: 'drop-shadow(0 0 3px rgba(255,170,0,0.95)) drop-shadow(0 0 6px rgba(255,110,0,0.6))',
                  boxShadow: '0 0 8px rgba(255,170,0,0.8)',
                  ['--dx' as any]: `${f.dx}px`,
                  ['--dy' as any]: `${f.dy}px`,
                  ['--rot' as any]: `${f.rot}deg`,
                  animation: `wr-frag-fly ${f.duration}ms cubic-bezier(0.15,0.6,0.35,1) ${f.delay + bombIdx * 60}ms both`,
                  willChange: 'transform, opacity',
                }} />
              ))}
            </div>
          ))}
        </div>
      )}

      {showContent && (
        <div role="dialog" aria-modal="true" aria-label={isBomb ? t.gameOver : t.finalResult} className="parchment-popup relative z-10 flex flex-col items-center gap-4 p-5 md:p-8 animate-scale-in max-w-sm w-full mx-4">
          <div className="text-5xl mb-2">{isBomb ? '💥' : '🏆'}</div>
              <h2 className="text-2xl md:text-3xl font-bold text-center">
            {isBomb ? t.gameOver : isNewHighscore ? t.newHighscore : isOneWord ? t.bestWordTitle : t.finalResult}
          </h2>
          {isBomb && isNewHighscore && (
            <div className="text-base md:text-lg font-semibold -mt-3 text-center" style={{ color: '#a16207' }}>
              {t.newHighscore}
            </div>
          )}
          <div className="flex flex-col items-center gap-1">
            <div className="text-5xl md:text-6xl font-bold">{score}</div>
            <div className="text-sm opacity-70">
              {!isNewHighscore && previousBest > 0 ? `${t.currentHighscore} ${previousBest}` : t.points}
            </div>
          </div>

          {isOneWord && bestWord && (
            <div className="parchment-inset rounded-xl px-4 py-2 text-center">
              <div className="text-xs uppercase tracking-wider opacity-70">{t.theBestWord}</div>
              <div className="text-xl font-bold tracking-widest">{bestWord}</div>
            </div>
          )}
          <div className="text-sm opacity-70">{wordsFound} {t.wordsFound}</div>
          {coinReward && coinReward.total > 0 && (
            <div className={`parchment-inset w-full rounded-xl px-4 py-3 transition-all duration-500 ${showCoins ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
              <div className="flex items-center justify-center gap-2 mb-2">
                <Coins className="w-5 h-5 text-amber-600" />
                <span className="text-xl font-bold text-amber-700">+{coinReward.total.toFixed(2)} coins</span>
              </div>
              <div className="space-y-0.5 opacity-80">
                {coinReward.base > 0 && (<div className="flex justify-between text-xs"><span>{t.scoreBonus}</span><span>+{coinReward.base.toFixed(2)}</span></div>)}
                {coinReward.lengthBonus > 0 && (<div className="flex justify-between text-xs"><span>{t.longWords}</span><span>+{coinReward.lengthBonus}</span></div>)}
                {coinReward.superWordBonus > 0 && (<div className="flex justify-between text-xs"><span>{t.superWord}</span><span>+{coinReward.superWordBonus.toFixed(2)}</span></div>)}
                {coinReward.enduranceBonus > 0 && (<div className="flex justify-between text-xs"><span>{t.endurance}</span><span>+{coinReward.enduranceBonus.toFixed(2)}</span></div>)}
              </div>
            </div>
          )}
          <div className="flex gap-3 mt-4 w-full">
            <Button onClick={onRestart} className="flex-1 gap-2" variant="ghost">
              <RotateCcw className="w-4 h-4" /> {t.newGame}
            </Button>
            <Button onClick={() => navigate('/')} className="flex-1 gap-2" variant="ghost">
              <Home className="w-4 h-4" /> {t.mainMenu}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
