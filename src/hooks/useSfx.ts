import { useCallback, useRef, useEffect } from 'react';
import { useSettings } from '@/contexts/SettingsContext';

// Module-level shared context so unlock works across all hook instances
let sharedCtx: AudioContext | null = null;
let unlockBound = false;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedCtx) {
    const AC = (window.AudioContext || (window as any).webkitAudioContext);
    if (!AC) return null;
    sharedCtx = new AC();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function bindUnlock() {
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;
  const unlock = () => {
    const ctx = ensureCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  ['touchstart', 'touchend', 'mousedown', 'click', 'keydown'].forEach((ev) =>
    window.addEventListener(ev, unlock, { passive: true })
  );
}

// Simple synthesized sound effects using Web Audio API
export function useSfx() {
  const { settings } = useSettings();

  useEffect(() => { bindUnlock(); }, []);

  const getCtx = useCallback(() => ensureCtx(), []);

  const playPop = useCallback(() => {
    if (!settings.sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(settings.sfxVolume * 0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.15);
  }, [settings.sfxEnabled, settings.sfxVolume, getCtx]);

    const playSwap = useCallback(() => {
    if (!settings.sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.065; // längd i sekunder (t.ex. 0.055–0.08)
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Bandpassfilter som ger "luftigt svisch" i stället för hårt brus
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const jitter = 0.92 + Math.random() * 0.16; // ±8 % slump så det inte låter mekaniskt
    filter.frequency.setValueAtTime(900 * jitter, now);
    filter.frequency.exponentialRampToValueAtTime(1700 * jitter, now + duration);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    const peak = Math.max(0.001, settings.sfxVolume * 0.14); // volym (testa 0.08–0.18)
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  }, [settings.sfxEnabled, settings.sfxVolume, getCtx]);


  const playWordFound = useCallback(() => {
    if (!settings.sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const notes = [523, 659, 784]; // C5, E5, G5
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
      gain.gain.setValueAtTime(settings.sfxVolume * 0.2, ctx.currentTime + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.2);
      osc.start(ctx.currentTime + i * 0.1);
      osc.stop(ctx.currentTime + i * 0.1 + 0.2);
    });
  }, [settings.sfxEnabled, settings.sfxVolume, getCtx]);

  const playClick = useCallback(() => {
    if (!settings.sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    gain.gain.setValueAtTime(settings.sfxVolume * 0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.05);
  }, [settings.sfxEnabled, settings.sfxVolume, getCtx]);

  const playGameOver = useCallback(() => {
    if (!settings.sfxEnabled) return;
    const ctx = getCtx();
    if (!ctx) return;
    const notes = [523, 440, 349, 262];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.2);
      gain.gain.setValueAtTime(settings.sfxVolume * 0.15, ctx.currentTime + i * 0.2);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.2 + 0.3);
      osc.start(ctx.currentTime + i * 0.2);
      osc.stop(ctx.currentTime + i * 0.2 + 0.3);
    });
  }, [settings.sfxEnabled, settings.sfxVolume, getCtx]);

  return { playPop, playSwap, playWordFound, playClick, playGameOver };
}
