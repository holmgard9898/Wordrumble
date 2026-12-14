import { useEffect, useRef, useCallback } from 'react';

interface BombState {
  movesLeft: number;
}

// Syntar alla bomb-ljud med Web Audio, inga filer behövs
// EXTRA FÖRSIKTIG VERSION: kastar aldrig fel, skapar aldrig AudioContext
// förrän användaren klickat, visar aldrig Lovable-felruta
export const useBombSounds = (bombs: BombState[], isActive: boolean, onExplosion?: boolean) => {
  const ctxRef = useRef<AudioContext | null>(null);
  const prevMinMovesRef = useRef<number | null>(null);
  const heartbeatTimerRef = useRef<number | null>(null);
  const userGesturedRef = useRef(false);

  // Markera att användaren interagerat — först då får vi skapa ljud
  useEffect(() => {
    const mark = () => { userGesturedRef.current = true; };
    window.addEventListener('pointerdown', mark, { once: true });
    window.addEventListener('keydown', mark, { once: true });
    return () => {
      window.removeEventListener('pointerdown', mark);
      window.removeEventListener('keydown', mark);
    };
  }, []);

  const getCtx = useCallback((): AudioContext | null => {
    try {
      // Inget ljud innan användaren klickat — annars blockar webbläsaren och Lovable visar felruta
      if (!userGesturedRef.current) return null;
      if (ctxRef.current) {
        if (ctxRef.current.state === 'suspended') {
          ctxRef.current.resume().catch(() => {});
        }
        // Stängd context kan inte återanvändas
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

  // 1. STUBIN — knaster / fräs när bomben tänds vid 5 drag
  const playFuse = useCallback(() => {
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const duration = 0.9;
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * 0.5;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 3000;
      const gain = ctx.createGain();
      gain.gain.value = 0.25;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    } catch { /* tyst — aldrig krascha spelet / visa felruta */ }
  }, [getCtx]);

  // 2. HJÄRTA — två dunk: dum-dum
  const playHeartbeat = useCallback(() => {
    try {
      const ctx = getCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      [0, 0.18].forEach((offset, idx) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(55, now + offset);
        osc.frequency.exponentialRampToValueAtTime(35, now + offset + 0.12);
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, now + offset);
        gain.gain.linearRampToValueAtTime(idx === 0 ? 0.7 : 0.5, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
    } catch { /* tyst */ }
  }, [getCtx]);

  // 3. EXPLOSION — djup boom + brus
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

  // Städa bara timern, stäng ALDRIG AudioContext (det gav "cant load")
  useEffect(() => {
    return () => {
      if (heartbeatTimerRef.current) window.clearInterval(heartbeatTimerRef.current);
    };
  }, []);

  return { playFuse, playHeartbeat, playExplosion };
};
