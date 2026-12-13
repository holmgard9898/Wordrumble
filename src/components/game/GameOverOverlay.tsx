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
  explosionPx?: { x: number; y: number } | null;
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
        const dist = 80 + seeded(seedBase + 1) * 170; // px out from center
        const colors = ['#ff5a00', '#ff8c00', '#ffb800', '#ff2d00', '#ffd23e'];
        out.push({
          id: `frag-${bombIdx}-${i}`,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 12,
          size: 8 + seeded(seedBase + 2) * 14,
          rot: (seeded(seedBase + 3) - 0.5) * 320,
          delay: seeded(seedBase + 4) * 200,
          duration: 1150 + seeded(seedBase + 5) * 350,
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
          delay: 300 + i * 90 + seeded(seedBase + 3) * 120,
          duration: 1400 + seeded(seedBase + 4) * 500,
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
      const t1 = setTimeout(() => setExplosionPhase(2), 950);
      const t2 = setTimeout(() => setExplosionPhase(3), 1700);
      // ONE clock for both animations: Game Over only after BOTH are done.
      // Explosion core ends ~1700ms, farthest bubble lands ~1870ms (see GameBoard).
      // 2600ms leaves a short beat of empty board before the panel.
      const t3 = setTimeout(() => setShowContent(true), 2600);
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
          0% { transform: translate(-50%,-50%) scale(1) rotate(0deg); opacity: 1; filter: brightness(1.8); }
          25% { transform: translate(calc(-50% + var(--dx) * 0.45), calc(-50% + var(--dy) * 0.45 - 28px)) scale(1.15) rotate(calc(var(--rot) * 0.4)); opacity: 1; filter: brightness(1.4); }
          60% { transform: translate(calc(-50% + var(--dx) * 0.85), calc(-50% + var(--dy) * 0.85 + 10px)) scale(0.7) rotate(calc(var(--rot) * 0.8)); opacity: 0.9; }
          100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) + 42px)) scale(0.2) rotate(var(--rot)); opacity: 0; filter: brightness(0.6); }
        }
        @keyframes wr-smoke {
          0% { transform: translate(-50%,-50%) scale(0.35); opacity: 0; }
          20% { opacity: 0.55; }
          100% { transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy) - 46px)) scale(1.6); opacity: 0; }
        }
        /* Cartoon blast: squash in, OVERSHOOT, wobble, settle, then fade.
           The overshoot (1.28x) + wobble is what makes it feel cartoony,
           not the old straight 0.15 -> 1 fade. */
        @keyframes wr-blast {
          0% { transform: translate(-50%,-50%) scale(0.12); opacity: 1; }
          18% { transform: translate(-50%,-50%) scale(1.28); opacity: 1; }
          32% { transform: translate(-50%,-50%) scale(0.92); opacity: 1; }
          48% { transform: translate(-50%,-50%) scale(1.12); opacity: 0.95; }
          65% { transform: translate(-50%,-50%) scale(1.0); opacity: 0.85; }
          100% { transform: translate(-50%,-50%) scale(1.12); opacity: 0; }
        }
        /* The shockwave front. 950ms out to full radius.
           GameBoard uses the SAME speed: 110ms per ring, so a bubble
           pops exactly when this ring passes it. */
        @keyframes wr-ring {
          0% { transform: translate(-50%,-50%) scale(0.05); opacity: 0.95; }
          70% { opacity: 0.7; }
          100% { transform: translate(-50%,-50%) scale(1); opacity: 0; }
        }
        /* Cartoon puff: soft cloud that squashes, stretches, wobbles out. */
        @keyframes wr-puff {
          0% { transform: translate(-50%,-50%) scale(0.2, 0.35) rotate(-8deg); opacity: 0; }
          22% { transform: translate(-50%,-50%) scale(1.25, 0.9) rotate(4deg); opacity: 0.95; }
          42% { transform: translate(-50%,-50%) scale(0.9, 1.15) rotate(-3deg); opacity: 0.85; }
          65% { transform: translate(-50%,-50%) scale(1.08, 1.0) rotate(2deg); opacity: 0.6; }
          100% { transform: translate(-50%,-50%) scale(1.25, 1.25) rotate(0deg); opacity: 0; }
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
                animation: `wr-blast 1700ms cubic-bezier(0.34,1.56,0.64,1) ${bombIdx * 60}ms both`,
                willChange: 'transform, opacity',
              }} />
              {/* CARTOON PUFFS - 3 soft squash-and-stretch clouds, the
                  cartoony part the old flat gradient was missing. */}
              {[0, 1, 2].map((pi) => (
                <div key={`puff-${pi}`} className="absolute rounded-full" style={{
                  left: `${(pi - 1) * 52}px`, top: `${pi === 1 ? -42 : -8}px`,
                  width: 110 - pi * 12, height: 90 - pi * 10, transform: 'translate(-50%,-50%)',
                  background: 'radial-gradient(circle at 38% 32%, rgba(255,255,240,0.95), rgba(255,190,60,0.9) 55%, rgba(255,120,0,0.55) 85%, transparent 100%)',
                  animation: `wr-puff 1500ms cubic-bezier(0.34,1.56,0.64,1) ${pi * 110 + bombIdx * 60}ms both`,
                  willChange: 'transform, opacity',
                }} />
              ))}
              {/* RING - thin glowing ring growing from the blast point.
                  This is the visual that in Step 2 will push the bubbles. */}
              <div className="absolute rounded-full" style={{
                left: 0, top: 0, width: 520, height: 520, transform: 'translate(-50%,-50%)',
                border: '3px solid rgba(255,200,80,0.9)',
                boxShadow: '0 0 22px rgba(255,160,0,0.8), inset 0 0 18px rgba(255,180,40,0.5)',
                animation: `wr-ring 950ms cubic-bezier(0.25,0.6,0.35,1) ${bombIdx * 60}ms both`,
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
              {/* FRAGMENTS - the exploded bubble itself, flying out from center.
                  Thin glowing outline + glow inward until gone. */}
              {fragmentsByBomb[bombIdx]?.map((f) => (
                <div key={f.id} className="absolute" style={{
                  left: 0, top: 0, width: f.size, height: f.size,
                  background: f.color,
                  clipPath: f.shape,
                  // Thin glowing outline around each fragment
                  filter: 'drop-shadow(0 0 3px rgba(255,170,0,0.95)) drop-shadow(0 0 6px rgba(255,110,0,0.6))',
                  boxShadow: '0 0 8px rgba(255,170,0,0.8)',
                  ['--dx' as any]: `${f.dx}px`,
                  ['--dy' as any]: `${f.dy}px`,
                  ['--rot' as any]: `${f.rot}deg`,
                  animation: `wr-frag-fly ${f.duration}ms cubic-bezier(0.2,0.7,0.3,1) ${f.delay + bombIdx * 60}ms both`,
                  willChange: 'transform, opacity',
                }} />
              ))}
            </div>
          ))}
        </div>
      )}

      {showContent && (
        <div className="relative z-10 flex flex-col items-center gap-4 p-8 md:p-12 rounded-3xl animate-scale-in max-w-sm w-full mx-4" style={{
          background: isBomb ? 'linear-gradient(135deg, rgba(120,20,20,0.95), rgba(60,10,10,0.95))' : 'linear-gradient(135deg, rgba(30,60,120,0.95), rgba(20,30,80,0.95))',
          border: `2px solid ${isBomb ? 'rgba(255,100,50,0.4)' : 'rgba(100,180,255,0.3)'}`,
          boxShadow: isBomb ? '0 0 60px rgba(255,80,0,0.3), 0 20px 40px rgba(0,0,0,0.5)' : '0 0 60px rgba(100,150,255,0.2), 0 20px 40px rgba(0,0,0,0.5)',
        }}>
          <div className="text-5xl mb-2">{isBomb ? '💥' : '🏆'}</div>
          <h2 className="text-2xl md:text-3xl font-bold text-white text-center">
            {isBomb ? t.gameOver : isOneWord ? t.bestWordTitle : t.finalResult}
          </h2>
          <div className="flex flex-col items-center gap-1">
            <div className="text-5xl md:text-6xl font-bold text-white">{score}</div>
            <div className="text-white/60 text-sm">{t.points}</div>
          </div>
          {isOneWord && bestWord && (
            <div className="rounded-xl px-4 py-2 text-center" style={{ background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.4)' }}>
              <div className="text-xs text-emerald-300/70 uppercase tracking-wider">{t.theBestWord}</div>
              <div className="text-xl font-bold text-emerald-300 tracking-widest">{bestWord}</div>
            </div>
          )}
          <div className="text-white/70 text-sm">{wordsFound} {t.wordsFound}</div>
          {coinReward && coinReward.total > 0 && (
            <div className={`w-full rounded-xl px-4 py-3 transition-all duration-500 ${showCoins ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`} style={{
              background: 'linear-gradient(135deg, rgba(234,179,8,0.2), rgba(234,179,8,0.05))',
              border: '1px solid rgba(234,179,8,0.3)',
            }}>
              <div className="flex items-center justify-center gap-2 mb-2">
                <Coins className="w-5 h-5 text-yellow-400" />
                <span className="text-xl font-bold text-yellow-400">+{coinReward.total.toFixed(2)} coins</span>
              </div>
              <div className="space-y-0.5">
                {coinReward.base > 0 && (<div className="flex justify-between text-xs text-white/50"><span>{t.scoreBonus}</span><span>+{coinReward.base.toFixed(2)}</span></div>)}
                {coinReward.lengthBonus > 0 && (<div className="flex justify-between text-xs text-white/50"><span>{t.longWords}</span><span>+{coinReward.lengthBonus}</span></div>)}
                {coinReward.superWordBonus > 0 && (<div className="flex justify-between text-xs text-white/50"><span>{t.superWord}</span><span>+{coinReward.superWordBonus.toFixed(2)}</span></div>)}
                {coinReward.enduranceBonus > 0 && (<div className="flex justify-between text-xs text-white/50"><span>{t.endurance}</span><span>+{coinReward.enduranceBonus.toFixed(2)}</span></div>)}
              </div>
            </div>
          )}
          <div className="flex gap-3 mt-4 w-full">
            <Button onClick={onRestart} className="flex-1 gap-2" variant="outline" style={{ borderColor: 'rgba(255,255,255,0.2)', color: '#fff', background: 'rgba(255,255,255,0.1)' }}>
              <RotateCcw className="w-4 h-4" /> {t.newGame}
            </Button>
            <Button onClick={() => navigate('/')} className="flex-1 gap-2" style={{
              background: isBomb ? 'linear-gradient(135deg, hsl(0, 70%, 45%), hsl(0, 60%, 35%))' : 'linear-gradient(135deg, hsl(210, 70%, 50%), hsl(210, 60%, 40%))',
              color: '#fff',
            }}>
              <Home className="w-4 h-4" /> {t.mainMenu}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
