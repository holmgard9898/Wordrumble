import { useEffect, useRef, useState } from 'react';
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
  /** Pixel center of the bomb cell that exploded, in viewport coords. */
  explosionPx?: { x: number; y: number } | null;
  /** FIXED multi-bomb: one pixel center per exploded bomb, in viewport coords.
   *  When set, one explosion circle is drawn per entry. Falls back to
   *  explosionPx when only a single bomb exploded (or an older caller
   *  only passes the singular prop). */
  explosionPxList?: { x: number; y: number }[] | null;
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

  // Resolve the full list of explosion origins: prefer the list, fall back
  // to the single position for backwards compat.
  const explosionPositions: { x: number; y: number }[] =
    explosionPxList && explosionPxList.length > 0
      ? explosionPxList
      : explosionPx
        ? [explosionPx]
        : [];
  const hasExplosionPos = explosionPositions.length > 0;

  // Safety: if no explosion position ever arrives (e.g. a page that forgot
  // to pass it), don't hang the game forever. After 500ms we let the result
  // show anyway, but WITHOUT drawing an explosion circle at a guessed position.
  const [waitExpired, setWaitExpired] = useState(false);
  useEffect(() => {
    if (!isBomb) return;
    if (hasExplosionPos) return;
    const t = setTimeout(() => setWaitExpired(true), 500);
    return () => clearTimeout(t);
  }, [isBomb, hasExplosionPos]);

  useEffect(() => {
    if (isBomb) {
      // FIX: never start the explosion until we actually know where the bomb(s) were.
      // Old code started phase 1 immediately on mount, while explosionPx was
      // still null, so the circle rendered at the 50%/50% fallback (screen
      // centre) and then jumped when the real coords arrived. That is the
      // "random position" bug.
      // With the GamePage fix, positions are already set before first paint,
      // so this normally starts immediately with the correct coords.
      if (!hasExplosionPos && !waitExpired) return;
      setExplosionPhase(1);
      const t1 = setTimeout(() => setExplosionPhase(2), 400);
      const t2 = setTimeout(() => setExplosionPhase(3), 800);
      const t3 = setTimeout(() => setShowContent(true), 1200);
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

  // FIX: no 50%/50% fallback any more. The overlay is `fixed inset-0`, so
  // explosion positions (viewport/client coords from getBoundingClientRect)
  // are the correct coordinate system. If we have no coords, we render NO
  // circle instead of a circle in the middle of the screen.

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className={`absolute inset-0 transition-opacity duration-500 ${showContent ? 'opacity-100' : 'opacity-0'}`} style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} />

      {isBomb && hasExplosionPos && explosionPhase >= 1 && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {/* FIXED multi-bomb: one explosion circle per exploded bomb,
              each starting from its own bomb's position. A tiny stagger
              (60ms per bomb) keeps simultaneous explosions readable
              instead of one perfectly synced flash. */}
          {explosionPositions.map((pos, i) => (
            <div key={`${pos.x}-${pos.y}-${i}`} className="absolute rounded-full" style={{
              left: `${pos.x}px`,
              top: `${pos.y}px`,
              transform: 'translate(-50%, -50%)',
              width: explosionPhase >= 3 ? '300vmax' : explosionPhase >= 2 ? '80vw' : '20vw',
              height: explosionPhase >= 3 ? '300vmax' : explosionPhase >= 2 ? '80vw' : '20vw',
              background: `radial-gradient(circle, rgba(255,200,50,${explosionPhase >= 3 ? 0 : 0.9}) 0%, rgba(255,100,0,${explosionPhase >= 3 ? 0 : 0.7}) 30%, rgba(200,30,0,${explosionPhase >= 3 ? 0 : 0.5}) 60%, transparent 100%)`,
              transition: 'all 0.4s ease-out',
              transitionDelay: `${i * 60}ms`,
            }} />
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
                {coinReward.base > 0 && (
                  <div className="flex justify-between text-xs text-white/50"><span>{t.scoreBonus}</span><span>+{coinReward.base.toFixed(2)}</span></div>
                )}
                {coinReward.lengthBonus > 0 && (
                  <div className="flex justify-between text-xs text-white/50"><span>{t.longWords}</span><span>+{coinReward.lengthBonus}</span></div>
                )}
                {coinReward.superWordBonus > 0 && (
                  <div className="flex justify-between text-xs text-white/50"><span>{t.superWord}</span><span>+{coinReward.superWordBonus.toFixed(2)}</span></div>
                )}
                {coinReward.enduranceBonus > 0 && (
                  <div className="flex justify-between text-xs text-white/50"><span>{t.endurance}</span><span>+{coinReward.enduranceBonus.toFixed(2)}</span></div>
                )}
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
