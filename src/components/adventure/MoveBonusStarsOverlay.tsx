import { useEffect, useState } from 'react';

interface MoveBonusParticle {
  id: string;
  startX: number;
  startY: number;
  midX: number;
  midY: number;
  endX: number;
  endY: number;
  size: number;
}

interface MoveBonusStarsOverlayProps {
  /** Sätts till true när dragräknaren ska ticka ner och skicka stjärnor */
  active: boolean;
  /** Antal drag kvar att räkna ner */
  movesLeft: number;
  /** Kallas för varje nedräknat steg (antal avverkade drag hittills) */
  onTick: (movesDrained: number) => void;
  /** Kallas när animationen är klar */
  onComplete: () => void;
  sourceSelector?: string;
  targetSelector?: string;
}

export function MoveBonusStarsOverlay({
  active,
  movesLeft,
  onTick,
  onComplete,
  sourceSelector = '[data-moves-value]',
  targetSelector = '[data-adventure-stars]',
}: MoveBonusStarsOverlayProps) {
  const [particles, setParticles] = useState<MoveBonusParticle[]>([]);

  useEffect(() => {
    if (!active) {
      setParticles([]);
      return;
    }

    const totalMoves = Math.max(0, Math.round(movesLeft));
    if (totalMoves === 0) {
      onComplete();
      return;
    }

    // Håll totaltiden snabb (ca 550–900 ms) oavsett hur många drag som är kvar
    const tickMs = Math.max(22, Math.min(65, Math.round(700 / totalMoves)));
    const stepSize = totalMoves > 28 ? 2 : 1;
    let drained = 0;
    const timeouts: number[] = [];

    const spawnStar = (index: number) => {
      const srcEl = document.querySelector(sourceSelector);
      const tgtEl = document.querySelector(targetSelector);
      const srcRect = srcEl?.getBoundingClientRect();
      const tgtRect = tgtEl?.getBoundingClientRect();
      if (!srcRect || !tgtRect) return;

      const startX = srcRect.left + srcRect.width / 2 + (Math.random() - 0.5) * 14;
      const startY = srcRect.top + srcRect.height / 2 + (Math.random() - 0.5) * 8;
      const endX = tgtRect.left + tgtRect.width / 2 + (Math.random() - 0.5) * 18;
      const endY = tgtRect.top + tgtRect.height / 2;
      const curve = (Math.random() - 0.5) * 70;

      const id = `mb-${index}-${Math.random().toString(36).slice(2, 6)}`;
      setParticles((prev) => [
        ...prev,
        {
          id,
          startX,
          startY,
          midX: (startX + endX) / 2 + curve,
          midY: Math.min(startY, endY) - 40 - Math.random() * 25,
          endX,
          endY,
          size: 13 + Math.random() * 5,
        },
      ]);

      const rm = window.setTimeout(() => {
        setParticles((prev) => prev.filter((p) => p.id !== id));
      }, 420);
      timeouts.push(rm);
    };

    const interval = window.setInterval(() => {
      drained = Math.min(totalMoves, drained + stepSize);
      onTick(drained);
      spawnStar(drained);

      if (drained >= totalMoves) {
        window.clearInterval(interval);
        const done = window.setTimeout(() => {
          onComplete();
        }, 430);
        timeouts.push(done);
      }
    }, tickMs);

    return () => {
      window.clearInterval(interval);
      timeouts.forEach((t) => window.clearTimeout(t));
    };
  }, [active]);

  if (particles.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute will-change-transform"
          style={{
            left: 0,
            top: 0,
            animation: 'advMoveStar 400ms cubic-bezier(0.22, 0.61, 0.36, 1) forwards',
            ['--mb-sx' as any]: `${p.startX}px`,
            ['--mb-sy' as any]: `${p.startY}px`,
            ['--mb-mx' as any]: `${p.midX}px`,
            ['--mb-my' as any]: `${p.midY}px`,
            ['--mb-ex' as any]: `${p.endX}px`,
            ['--mb-ey' as any]: `${p.endY}px`,
            opacity: 0,
          }}
        >
          <svg
            width={p.size}
            height={p.size}
            viewBox="0 0 24 24"
            fill="#ffd24c"
            stroke="#3b2410"
            strokeWidth="1.8"
            className="drop-shadow-[0_0_5px_rgba(255,215,0,0.85)]"
          >
            <path d="M12 2.2l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.09l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.2z" />
          </svg>
        </div>
      ))}

      <style>{`
        @keyframes advMoveStar {
          0% {
            opacity: 0;
            transform: translate(var(--mb-sx), var(--mb-sy)) scale(0.5);
          }
          20% {
            opacity: 1;
            transform: translate(var(--mb-sx), var(--mb-sy)) scale(1.1);
          }
          55% {
            opacity: 1;
            transform: translate(var(--mb-mx), var(--mb-my)) scale(1);
          }
          100% {
            opacity: 0;
            transform: translate(var(--mb-ex), var(--mb-ey)) scale(0.45);
          }
        }
      `}</style>
    </div>
  );
}
