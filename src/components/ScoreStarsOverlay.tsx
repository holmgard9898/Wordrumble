import React, { useEffect, useState } from 'react';
import type { Position } from '@/data/gameConstants';

// ─── JUICE EFFEKT: Flygande guldstjärnor mot poängmätaren ───
// Skapar en svärm stjärnor från ordets mittbricka som flyger i en mjuk båge
// mot poängpanelen. Påverkar inte spelkoden och blockerar inga klick.

interface WordEvent {
  id: number;
  word: string;
  length: number;
  score: number;
  positions: Position[];
}

interface StarParticle {
  id: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  controlX: number;
  controlY: number;
  delayMs: number;
  size: number;
}

interface ScoreStarsOverlayProps {
  event: WordEvent | null;
  getCellRect: (row: number, col: number) => DOMRect | null;
  targetSelector?: string;
}

export function ScoreStarsOverlay({
  event,
  getCellRect,
  targetSelector = '[data-tutorial-target="score"]',
}: ScoreStarsOverlayProps) {
  const [particles, setParticles] = useState<StarParticle[]>([]);
  const [floatingScore, setFloatingScore] = useState<{ x: number; y: number; text: string } | null>(null);

  useEffect(() => {
    if (!event || event.score <= 0 || !event.positions || event.positions.length === 0) return;

    // 1. Hitta startposition (ordets mittbricka)
    const midIndex = Math.floor(event.positions.length / 2);
    const midPos = event.positions[midIndex];
    const startRect = getCellRect(midPos.row, midPos.col);
    if (!startRect) return;

    const startX = startRect.left + startRect.width / 2;
    const startY = startRect.top + startRect.height / 2;

        // 2. Hitta målposition (poängrutan eller äventyrets stjärnor)
    const scoreTargetEl = document.querySelector(targetSelector);
    const targetRect = scoreTargetEl ? scoreTargetEl.getBoundingClientRect() : null;
    const targetX = targetRect ? targetRect.left + targetRect.width / 2 : window.innerWidth * 0.25;
    const targetY = targetRect ? targetRect.top + targetRect.height / 2 : window.innerHeight - 80;

    // 3. Skala antalet stjärnor: 3 st vid små ord, max 9 st vid superord
    const starCount = Math.min(9, Math.max(3, Math.round(event.score / 3)));
    const newParticles: StarParticle[] = [];

    for (let i = 0; i < starCount; i++) {
      // Skapa en naturlig bågkurva i flykten med slumpvis avvikelse
      const curveDir = (Math.random() - 0.5) * 80;
      newParticles.push({
        id: `${event.id}-star-${i}`,
        startX,
        startY,
        targetX,
        targetY,
        controlX: (startX + targetX) / 2 + curveDir,
        controlY: Math.min(startY, targetY) - 50 - Math.random() * 40,
        delayMs: i * 45,
        size: 14 + Math.random() * 8,
      });
    }

    setParticles(newParticles);
    setFloatingScore({ x: startX, y: startY - 10, text: `+${event.score}` });

    // Rensa automatiskt när animationen är klar (ca 900ms)
    const timer = setTimeout(() => {
      setParticles([]);
      setFloatingScore(null);
    }, 1000);

    return () => clearTimeout(timer);
    }, [event?.id, getCellRect, targetSelector]);

  if (particles.length === 0 && !floatingScore) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {/* Svävande poängtext som lyfter från ordet */}
      {floatingScore && (
        <div
          className="absolute font-black text-xl md:text-2xl text-amber-300 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] animate-fade-out"
          style={{
            left: floatingScore.x,
            top: floatingScore.y,
            transform: 'translate(-50%, -50%)',
            animation: 'floatUpScore 850ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        >
          {floatingScore.text}
        </div>
      )}

      {/* Flygande stjärnor */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute will-change-transform"
          style={{
            left: 0,
            top: 0,
            animation: `flyStar 650ms cubic-bezier(0.25, 0.1, 0.25, 1) ${p.delayMs}ms forwards`,
            ['--start-x' as any]: `${p.startX}px`,
            ['--start-y' as any]: `${p.startY}px`,
            ['--mid-x' as any]: `${p.controlX}px`,
            ['--mid-y' as any]: `${p.controlY}px`,
            ['--end-x' as any]: `${p.targetX}px`,
            ['--end-y' as any]: `${p.targetY}px`,
            opacity: 0,
          }}
        >
          <svg
            width={p.size}
            height={p.size}
            viewBox="0 0 24 24"
            fill="#ffd700"
            stroke="#ff9800"
            strokeWidth="1.5"
            className="drop-shadow-[0_0_6px_rgba(255,215,0,0.8)] animate-spin-slow"
          >
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
        </div>
      ))}

      <style>{`
        @keyframes floatUpScore {
          0% { opacity: 0; transform: translate(-50%, -20%) scale(0.6); }
          25% { opacity: 1; transform: translate(-50%, -80%) scale(1.15); }
          75% { opacity: 1; transform: translate(-50%, -130%) scale(1); }
          100% { opacity: 0; transform: translate(-50%, -180%) scale(0.9); }
        }
        @keyframes flyStar {
          0% {
            opacity: 0;
            transform: translate(var(--start-x), var(--start-y)) scale(0.3) rotate(0deg);
          }
          15% {
            opacity: 1;
            transform: translate(var(--start-x), var(--start-y)) scale(1.1) rotate(45deg);
          }
          50% {
            opacity: 1;
            transform: translate(var(--mid-x), var(--mid-y)) scale(1) rotate(180deg);
          }
          85% {
            opacity: 1;
            transform: translate(var(--end-x), var(--end-y)) scale(0.85) rotate(320deg);
          }
          100% {
            opacity: 0;
            transform: translate(var(--end-x), var(--end-y)) scale(0.2) rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
}
