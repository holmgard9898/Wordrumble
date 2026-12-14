import { useEffect, useRef, useCallback } from 'react';

interface BombState {
  movesLeft: number;
}

// Syntar alla bomb-ljud med Web Audio, inga filer behövs
// v3: frekvenser som faktiskt hörs på telefon — stubin = högt knaster,
// hjärta = 90Hz + överton + klick, inte 55Hz som telefoner inte kan spela
export const useBombSounds = (bombs: BombState[], isActive: boolean, onExplosion?: boolean) => {
  const ctxRef = useRef<AudioContext | null>(null);
  const prevMinMovesRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const userGesturedRef = useRef(false);

  useEffect(() => {
    const mark = () => { userGesturedRef.current = true; };
    window.addEventListener('pointerdown', mark, { once: true });
    window.addEventListener('keydown', mark, { once: true });
    // Touch också, för mobil
    window.addEventListener('touchstart', mark, { once: true });
    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
      window.removeEventListener('touchstart', mark);
    };
  }, []);

  const getCtx = useCallback((): AudioContext | null => {
    try {
      if (!userGesturedRef.current) return null;
      if (ctxRef.current) {
        if (ctxRef.current.state === 'suspended') {
          ctxRef.current.resume().catch(() => {});
        }
        if (ctxRef.current.state === 'closed') ctxRef.current = null;
        else return ctxRef.current;
      }
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      if (!AC) return null;
      ctxRef.current = new AC();
      return ctxRef.current;
    } catch {
      return null;
    }
  }, []);

  // 1. STUBIN — högt knaster + fräs, ska höras tydligt
  const playFuse = useCallback(() => {
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Bas-fräs: brus genom bandpass, mycket högre volym än förut
      const duration = 1.2;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.9;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0.6;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);

      // Knaster: 12 små knäpp utspridda över fräset — det är det man hör som "stubin"
      for (let i = 0; i < 12; i++) {
        const t = now + Math.random() * 1.0;
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2200 + Math.random() * 2000, t);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.04);
      }
    } catch { /* tyst */ }
  }, [getCtx]);

  // 2. HJÄRTA — två dunk: dum-dum, på frekvenser telefoner kan spela
  const playHeartbeat = useCallback(() => {
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      // Varje dunk = låg ton (90Hz, inte 55Hz) + överton (180Hz) + klick
      // så det hörs även utan bas-högtalare
      [0, 0.22].forEach((offset, idx) => {
        const t = now + offset;
        const vol = idx === 0 ? 1.0 : 0.7;

        // Grundton 90Hz
        const osc1 = ctx.createOscillator();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(110, t);
        osc1.frequency.exponentialRampToValueAtTime(70, t + 0.14);
        const g1 = ctx.createGain();
        g1.gain.setValueAtTime(0, t);
        g1.gain.linearRampToValueAtTime(vol, t + 0.015);
        g1.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
        osc1.connect(g1);
        g1.connect(ctx.destination);
        osc1.start(t);
        osc1.stop(t + 0.2);

        // Överton 180Hz — den här gör att man hör dunket på telefon
        const osc2 = ctx.createOscillator();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(190, t);
        osc2.frequency.exponentialRampToValueAtTime(120, t + 0.1);
        const g2 = ctx.createGain();
        g2.gain.setValueAtTime(0, t);
        g2.gain.linearRampToValueAtTime(vol * 0.6, t + 0.015);
        g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        osc2.connect(g2);
        g2.connect(ctx.destination);
        osc2.start(t);
        osc2.stop(t + 0.14);

        // Klick i början — gör dunket skarpt
        const osc3 = ctx.createOscillator();
        osc3.type = 'square';
        osc3.frequency.setValueAtTime(900, t);
        const g3 = ctx.createGain();
        g3.gain.setValueAtTime(0.15, t);
        g3.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
        osc3.connect(g3);
        g3.connect(ctx.destination);
        osc3.start(t);
        osc3.stop(t + 0.03);
      });
    } catch { /* tyst */ }
  }, [getCtx]);

  // 3. EXPLOSION — oförändrad, den hördes ju bra
  const playExplosion = useCallback(() => {
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.5);
      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.9, now);
      oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);

      const duration = 0.5;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2);
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 800;
      const gain = ctx.createGain();
      gain.gain.value = 0.8;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    } catch { /* tyst */ }
  }, [getCtx]);

  // Kolla när en bomb går ner till 5 drag -> spela stubin EN gång
  useEffect(() => {
    if (!isActive || bombs.length === 0) {
      prevMinMovesRef.current = null;
      return;
    }
    const minMoves = Math.min(...bombs.map(b => b.movesLeft));
    const prev = prevMinMovesRef.current;
    if (prev !== null && prev > 5 && minMoves <= 5) {
      playFuse();
    }
    if (prev === null && minMoves <= 5) {
      playFuse();
    }
    prevMinMovesRef.current = minMoves;
  }, [bombs, isActive, playFuse]);

  // Hjärta-loop, hastighet beror på minsta drag kvar
  useEffect(() => {
    if (heartbeatTimerRef.current) {
      window.clearInterval(heartbeatTimerRef.current);
      heartbeatTimerRef.current = null;
    }
    if (!isActive || bombs.length === 0) return;

    const minMoves = Math.min(...bombs.map(b => b.movesLeft));
    if (minMoves >= 5) return;

    const interval = minMoves <= 1 ? 400 : minMoves === 2 ? 500 : minMoves === 3 ? 650 : 900;

    playHeartbeat();
    heartbeatTimerRef.current = window.setInterval(playHeartbeat, interval);
    return () => {
      if (heartbeatTimerRef.current) window.clearInterval(heartbeatTimerRef.current);
    };
  }, [bombs, isActive, playHeartbeat]);

  // Explosion
  useEffect(() => {
    if (onExplosion) playExplosion();
  }, [onExplosion, playExplosion]);

  useEffect(() => {
    return () => {
      if (heartbeatTimerRef.current) window.clearInterval(heartbeatTimerRef.current);
    };
  }, []);

  return { playFuse, playHeartbeat, playExplosion };
};
