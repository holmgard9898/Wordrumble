import { useEffect, useRef, useState } from 'react';

interface AdventureStarsProps {
  /** Kallas med stjärnans index när den blir helt fylld */
  onStarEarned?: (index: number) => void;
  /** Aktuell poäng (inkl. ev. inräknad dragbonus) */
  score: number;
  /** Tröskelvärden för [1★, 2★, 3★] */
  thresholds: [number, number, number];
  size?: number;
  className?: string;
  dataTarget?: boolean;
}

const STAR_PATH =
  'M12 2.2l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.09l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.2z';

function getStarFill(score: number, start: number, end: number): number {
  if (score >= end) return 1;
  if (score <= start) return 0;
  const span = Math.max(1, end - start);
  return Math.max(0, Math.min(1, (score - start) / span));
}

export function AdventureStars({
  score,
  thresholds,
  size = 18,
  className = '',
  dataTarget = false,
  onStarEarned,
}: AdventureStarsProps) {
  const [t1, t2, t3] = thresholds;
  const fills = [
    getStarFill(score, 0, t1),
    getStarFill(score, t1, t2),
    getStarFill(score, t2, t3),
  ];

  // Blänk + ljud när en stjärna blir helt fylld (inte vid första renderingen,
  // så återupptagna spel och vinstpopupen inte triggar)
  const [sparkling, setSparkling] = useState<boolean[]>([false, false, false]);
  const prevFillsRef = useRef<number[] | null>(null);
  const onStarEarnedRef = useRef(onStarEarned);
  onStarEarnedRef.current = onStarEarned;

  useEffect(() => {
    const prev = prevFillsRef.current;
    prevFillsRef.current = fills;
    if (!prev) return;
    fills.forEach((fill, i) => {
      if (fill >= 1 && prev[i] < 1) {
        onStarEarnedRef.current?.(i);
        setSparkling((cur) => cur.map((v, j) => (j === i ? true : v)));
        window.setTimeout(() => {
          setSparkling((cur) => cur.map((v, j) => (j === i ? false : v)));
        }, 600);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fills[0], fills[1], fills[2]]);

  return (
    <div
      className={`inline-flex items-center gap-0.5 ${className}`}
      {...(dataTarget ? { 'data-adventure-stars': '' } : {})}
      aria-label={`${fills.filter((f) => f >= 1).length} av 3 stjärnor`}
    >
      <style>{`
        @keyframes advStarSparkle {
          0% { transform: scale(1) rotate(0deg); }
          35% { transform: scale(1.5) rotate(-10deg); }
          65% { transform: scale(1.25) rotate(6deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
      `}</style>
      {fills.map((fill, i) => (
        <span
          key={i}
          className="relative inline-block shrink-0"
          style={{
            width: size,
            height: size,
            animation: sparkling[i] ? 'advStarSparkle 550ms ease-out' : undefined,
            filter: sparkling[i] ? 'drop-shadow(0 0 6px rgba(255,215,0,0.95))' : undefined,
            zIndex: sparkling[i] ? 2 : undefined,
          }}
        >
          {sparkling[i] && (
            <span
              className="absolute -top-1.5 -right-1.5 text-yellow-300 animate-ping pointer-events-none"
              style={{ fontSize: size * 0.7, lineHeight: 1 }}
            >
              ✦
            </span>
          )}
          {/* Tom konturstjärna — pergamentet syns igenom */}
          <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            className="absolute inset-0"
            fill="none"
            stroke="#3b2410"
            strokeWidth="1.9"
            strokeLinejoin="round"
          >
            <path d={STAR_PATH} />
          </svg>

          {/* Guld/guldig fyllning vänster → höger */}
          <svg
            viewBox="0 0 24 24"
            width={size}
            height={size}
            className="absolute inset-0 transition-[clip-path] duration-200 ease-out"
            style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }}
            fill="#d99a1a"
            stroke="#3b2410"
            strokeWidth="1.9"
            strokeLinejoin="round"
          >
            <path d={STAR_PATH} />
          </svg>
        </span>
      ))}
    </div>
  );
}
