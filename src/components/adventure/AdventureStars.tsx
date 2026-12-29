interface AdventureStarsProps {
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
}: AdventureStarsProps) {
  const [t1, t2, t3] = thresholds;
  const fills = [
    getStarFill(score, 0, t1),
    getStarFill(score, t1, t2),
    getStarFill(score, t2, t3),
  ];

  return (
    <div
      className={`inline-flex items-center gap-0.5 ${className}`}
      {...(dataTarget ? { 'data-adventure-stars': '' } : {})}
      aria-label={`${fills.filter((f) => f >= 1).length} av 3 stjärnor`}
    >
      {fills.map((fill, i) => (
        <span
          key={i}
          className="relative inline-block shrink-0"
          style={{ width: size, height: size }}
        >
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
