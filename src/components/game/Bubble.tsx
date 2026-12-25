import { useEffect, useRef, useState } from 'react';
import { BubbleData, BUBBLE_COLOR_STYLES, BubbleColor, SPORTS_BALLS } from '@/data/gameConstants';
import { useSettings, type TileStyle } from '@/contexts/SettingsContext';

interface BubbleProps {
  bubble: BubbleData;
  isSelected: boolean;
  isPopping: boolean;
  onClick?: () => void;
  onTouchStart?: (e: React.TouchEvent) => void;
  onTouchEnd?: (e: React.TouchEvent) => void;
}

const SHAPE_MAP: Record<BubbleColor, { shape: string; label: string }> = {
  red:    { shape: '★', label: 'star' },
  green:  { shape: '■', label: 'square' },
  blue:   { shape: '●', label: 'circle' },
  yellow: { shape: '▲', label: 'triangle' },
  pink:   { shape: '◆', label: 'diamond' },
};

/** CSS clip-path for each color's unique shape */
const CLIP_PATHS: Record<BubbleColor, string> = {
  red: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
  green: 'none',
  blue: 'circle(50% at 50% 50%)',
  yellow: 'polygon(50% 10%, 90% 85%, 10% 85%)',
  pink: 'polygon(50% 5%, 90% 50%, 50% 95%, 10% 50%)',
};

/** Cover-art style bubble images. Put the PNG files in public/ with these exact names. */
const BUBBLE_IMAGES: Record<BubbleColor, string> = {
  red: './bubble_red.png',
  yellow: './bubble_yellow.png',
  blue: './bubble_blue.png',
  green: './bubble_green.png',
  pink: './bubble_pink.png',
};

function BombBadge({ bomb, color }: { bomb: number; color: string }) {
  // Classic cartoon bomb + billiard-ball band, built in code (no image asset).
  // - Band colour comes from the bubble the bomb sits on.
  // - The number is live text on the clock dial, so it counts down each move.
  //
  // Sizing / scaling: the badge sets its own font-size (22px mobile, 26px desktop)
  // and EVERYTHING inside uses em, so fuse, spark, clock and number all scale
  // together on phones, tablets and desktop. Nothing inside uses fixed px.
  // Marginally bigger than before: 20/24px -> 22/26px (+10% / +8%).
  //
  // Danger: number turns red already at 5 moves left, and breathes.
  // 5 = slow, small breath. Fewer moves = faster breath.
  // Size growth is CAPPED at 3's size (1.65x) for 2 and 1 too: a narrow "1"
  // scaled to 3.2x became a thin red bar covering the whole bomb.
  // 1 keeps the fastest pulse + red blink, just without growing any bigger.
  //
  // Crash fix: bomb hits 0 the moment it explodes. The old code did
  // breatheTable[0], which is undefined, then read .dur off it -> crash.
  // 0 (and any negative value) now renders as a static "0", no animation,
  // no table lookup. The badge never crashes, whatever value it gets.
  const safeBomb = Number.isFinite(bomb) ? Math.max(0, Math.floor(bomb)) : 0;
  const exploded = safeBomb <= 0;
  const danger = !exploded && safeBomb <= 5;
  const critical = safeBomb === 1;
  const breatheTable = {
    5: { dur: '2.4s', max: 1.18, color: '#c81e00' },
    4: { dur: '1.8s', max: 1.35, color: '#cf1f00' },
    3: { dur: '1.2s', max: 1.65, color: '#e02400' },
    2: { dur: '0.7s', max: 1.65, color: '#f22d00' },
    1: { dur: '0.35s', max: 1.65, color: '#c81e00' },
  } as Record<number, { dur: string; max: number; color: string }>;
  // Fallback so an unexpected value can never crash the render.
  const breathe = breatheTable[safeBomb] ?? { dur: '0.35s', max: 1.65, color: '#c81e00' };
  return (
    <span className="absolute -top-1 -right-1 w-[22px] h-[22px] md:w-[26px] md:h-[26px] z-20 pointer-events-none text-[22px] md:text-[26px] leading-none">
      {/* Fuse */}
      <span
        className="absolute left-1/2 -translate-x-1/2 bg-[#3a3a3a] rounded-full"
        style={{ top: '-0.1em', width: '0.1em', height: '0.22em' }}
      />
      {/* Spark */}
      <span
        className="absolute left-1/2 -translate-x-1/2 rounded-full"
        style={{
          top: '-0.3em',
          width: critical ? '0.36em' : '0.28em',
          height: critical ? '0.36em' : '0.28em',
          background: 'radial-gradient(circle, #fff7ad 0%, #ffd93b 45%, #ff7a00 100%)',
          boxShadow: '0 0 0.25em 0.05em rgba(255, 180, 0, 0.9)',
          animation: critical ? 'bomb-spark 0.5s ease-in-out infinite alternate' : undefined,
        }}
      />
      {/* Bomb body */}
      <span
        className="absolute inset-0 rounded-full overflow-hidden flex items-center justify-center"
        style={{
          background: 'radial-gradient(circle at 32% 28%, #5a5a5a 0%, #262626 45%, #0a0a0a 100%)',
          border: '1px solid rgba(0,0,0,0.7)',
          boxShadow: critical
            ? '0 0 8px rgba(255, 60, 0, 0.8)'
            : '0 1px 3px rgba(0,0,0,0.5)',
        }}
      >
        {/* Billiard-ball band in the bubble's colour */}
        <span
          className="absolute left-0 right-0"
          style={{ top: '32%', height: '36%', background: color, opacity: 0.95 }}
        />
        {/* Clock: gold bezel + white dial + live number */}
        <span
          className="relative rounded-full flex items-center justify-center"
          style={{
            width: '72%',
            height: '72%',
            background: 'radial-gradient(circle at 32% 28%, #ffe9a8 0%, #f5b301 45%, #b97d00 100%)',
            boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.7), 0 1px 2px rgba(0,0,0,0.5)',
          }}
        >
          <span
            className="rounded-full flex items-center justify-center font-black leading-none overflow-visible"
            style={{ width: '78%', height: '78%', background: danger || exploded ? '#ffd9d2' : '#ffffff' }}
          >
            {/* Bubbly number: rounded font stack (same family as the bubble
               letters), deliberately oversized so it fills the dial and spills
               a little onto the gold. Thin outline in the bubble colour only,
               no heavy shadow stack, so it stays crisp at this tiny size. */}
            <span
              className="relative z-10 inline-block"
              style={{
                color: exploded ? '#c81e00' : danger ? breathe.color : '#171717',
                fontSize: safeBomb >= 10 ? '0.58em' : '0.72em',
                lineHeight: 1,
                letterSpacing: '-0.03em',
                fontFamily: '"Arial Rounded MT Bold", "Baloo 2", "Fredoka", "Nunito", sans-serif',
                fontWeight: 900,
                WebkitTextStroke: `0.045em ${color}`,
                paintOrder: 'stroke fill',
                textShadow: '0 0.04em 0 rgba(255,255,255,0.6), 0 0.05em 0.05em rgba(0,0,0,0.3)',
                // @ts-ignore custom property for the breathe keyframe
                '--breathe-max': danger ? breathe.max : 1,
                animation: exploded
                  ? undefined
                  : danger
                    ? critical
                      ? `bomb-breathe ${breathe.dur} ease-in-out infinite, bomb-blink ${breathe.dur} steps(1) infinite`
                      : `bomb-breathe ${breathe.dur} ease-in-out infinite`
                    : undefined,
              }}
            >
              {safeBomb}
            </span>
          </span>
        </span>
      </span>
      {/* Gloss */}
      <span
        className="absolute rounded-full pointer-events-none"
        style={{
          top: '8%', left: '8%', width: '28%', height: '18%',
          background: 'radial-gradient(ellipse, rgba(255,255,255,0.55), transparent)',
          transform: 'rotate(-20deg)',
        }}
      />
      <style>{`@keyframes bomb-spark { from { transform: translateX(-50%) scale(1); } to { transform: translateX(-50%) scale(1.35); } }
@keyframes bomb-breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(var(--breathe-max)); } }
@keyframes bomb-blink { 0%, 49% { color: #c81e00; } 50%, 100% { color: #ff3b00; } }`}</style>
    </span>
  );
}

function PowerupBadge({ type }: { type: 'x2' | 'x3' | 'free5' | 'swapletter' | 'swapcolor' }) {
  const cfg = type === 'x2'
    ? { bg: 'linear-gradient(135deg, hsl(280, 80%, 55%), hsl(260, 75%, 40%))', label: '×2' }
    : type === 'x3'
    ? { bg: 'linear-gradient(135deg, hsl(45, 100%, 55%), hsl(30, 95%, 45%))', label: '×3' }
    : type === 'free5'
    ? { bg: 'linear-gradient(135deg, hsl(140, 75%, 50%), hsl(150, 70%, 35%))', label: '+5' }
    : type === 'swapletter'
    ? { bg: 'linear-gradient(135deg, hsl(200, 90%, 55%), hsl(220, 80%, 40%))', label: '🔤' }
    : { bg: 'linear-gradient(135deg, hsl(320, 85%, 60%), hsl(280, 80%, 45%))', label: '🎨' };
  return (
    <span
      className="absolute -top-1 -right-1 px-1.5 h-5 md:h-6 rounded-full flex items-center justify-center text-[9px] md:text-[10px] font-extrabold animate-pulse z-20"
      style={{
        background: cfg.bg,
        color: '#fff',
        border: '1.5px solid rgba(0,0,0,0.45)',
        textShadow: '0 1px 1px rgba(0,0,0,0.5)',
        minWidth: '1.25rem',
      }}
    >
      {cfg.label}
    </span>
  );
}

function ValueBadge({ value, color }: { value: number; color: string }) {
  return (
    <span
      className="absolute bottom-0 right-1 text-[8px] md:text-[9px] font-semibold opacity-80 z-20"
      style={{ textShadow: '0 1px 1px rgba(0,0,0,0.4)', color }}
    >
      {value}
    </span>
  );
}

/* ─── Soap Bubble style ─── */
function SoapBubbleInner({ bubble, isSelected, isPopping, onClick, onTouchStart, onTouchEnd }: BubbleProps) {
  const colors = BUBBLE_COLOR_STYLES[bubble.color];
  const hasBomb = bubble.bomb !== undefined;
  const powerup = bubble.powerup;

  return (
    <button
      onClick={onClick}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className={`
        relative w-full aspect-square rounded-full flex items-center justify-center
        cursor-pointer select-none transition-all duration-200 touch-none
        ${isPopping ? 'animate-pop' : ''}
        ${isSelected ? 'ring-4 ring-white/60 scale-110 z-10' : ''}
      `}
      style={{
        background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0.12) 35%, rgba(200,220,255,0.08) 60%, rgba(180,200,255,0.15) 100%)`,
        border: '1.5px solid rgba(255,255,255,0.3)',
        boxShadow: isSelected
          ? `0 0 20px rgba(255,255,255,0.3), inset 0 0 15px rgba(255,255,255,0.1)`
          : `inset 0 -4px 8px rgba(255,255,255,0.08), 0 2px 8px rgba(0,0,0,0.15)`,
      }}
    >
      {/* Soap bubble shine */}
      <div
        className="absolute top-1 left-2 w-3 h-2 md:w-4 md:h-2.5 rounded-full opacity-70"
        style={{ background: 'radial-gradient(ellipse, rgba(255,255,255,0.9), transparent)' }}
      />
      {/* Rainbow iridescence arc */}
      <div
        className="absolute inset-0 rounded-full opacity-20"
        style={{
          background: 'conic-gradient(from 180deg, hsl(0,80%,70%), hsl(60,80%,70%), hsl(120,80%,70%), hsl(200,80%,70%), hsl(280,80%,70%), hsl(340,80%,70%))',
          mask: 'radial-gradient(circle, transparent 55%, black 65%, transparent 80%)',
          WebkitMask: 'radial-gradient(circle, transparent 55%, black 65%, transparent 80%)',
        }}
      />
      {/* Fridge magnet letter */}
      <span
        className="text-base md:text-lg lg:text-xl font-black leading-none z-10"
        style={{
          color: colors.bg,
          textShadow: `0 1px 0 ${colors.highlight}, 0 0 4px rgba(0,0,0,0.2)`,
          fontFamily: '"Arial Rounded MT Bold", "Nunito", sans-serif',
          WebkitTextStroke: '0.5px rgba(0,0,0,0.15)',
        }}
      >
        {bubble.letter}
      </span>
      {hasBomb ? (
        <BombBadge bomb={bubble.bomb!} color={BUBBLE_COLOR_STYLES[bubble.color].bg} />
      ) : powerup ? (
        <PowerupBadge type={powerup} />
      ) : (
        <span
          className="absolute bottom-0.5 right-1.5 text-[7px] md:text-[8px] font-bold z-20"
          style={{ color: colors.bg, textShadow: '0 0 3px rgba(255,255,255,0.8)' }}
        >
          {bubble.value}
        </span>
      )}
    </button>
  );
}

/* ─── Sports Balls style ─── */
function SportsBallInner({ bubble, isSelected, isPopping, onClick, onTouchStart, onTouchEnd }: BubbleProps) {
  const ball = SPORTS_BALLS[bubble.color];
  const hasBomb = bubble.bomb !== undefined;
  const powerup = bubble.powerup;

  return (
    <button
      onClick={onClick}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className={`
        relative w-full aspect-square rounded-full flex items-center justify-center
        cursor-pointer select-none transition-all duration-200 touch-none
        ${isPopping ? 'animate-pop' : ''}
        ${isSelected ? 'ring-4 ring-white scale-110 z-10' : ''}
      `}
      style={{
        background: 'radial-gradient(circle at 40% 35%, rgba(255,255,255,0.15), rgba(0,0,0,0.1) 70%)',
        boxShadow: isSelected
          ? '0 0 16px rgba(255,255,255,0.4)'
          : '0 2px 6px rgba(0,0,0,0.3)',
      }}
    >
      {/* Ball emoji background */}
      <span className="absolute inset-0 flex items-center justify-center text-2xl md:text-3xl lg:text-[2.2rem] opacity-90 select-none">
        {ball.emoji}
      </span>
      {/* Letter overlay */}
      <span
        className="relative text-sm md:text-base lg:text-lg font-black leading-none z-10"
        style={{
          color: '#fff',
          textShadow: '0 1px 3px rgba(0,0,0,0.9), 0 0 6px rgba(0,0,0,0.7)',
        }}
      >
        {bubble.letter}
      </span>
      {hasBomb ? (
        <BombBadge bomb={bubble.bomb!} color={BUBBLE_COLOR_STYLES[bubble.color].bg} />
      ) : powerup ? (
        <PowerupBadge type={powerup} />
      ) : (
        <span
          className="absolute bottom-0 right-1 text-[8px] md:text-[9px] font-bold z-20"
          style={{ color: '#fff', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}
        >
          {bubble.value}
        </span>
      )}
    </button>
  );
}

function AsteroidInner({ onClick }: BubbleProps) {
  return (
    <button
      onClick={onClick}
      className="relative w-full aspect-square rounded-full flex items-center justify-center select-none cursor-not-allowed touch-none"
      style={{
        background: 'radial-gradient(circle at 35% 30%, hsl(30, 8%, 55%), hsl(25, 10%, 32%) 65%, hsl(20, 12%, 18%))',
        border: '2px solid hsl(20, 15%, 12%)',
        boxShadow: 'inset 0 -3px 6px hsl(20, 15%, 12%), 0 2px 6px rgba(0,0,0,0.55), inset 0 0 8px rgba(0,0,0,0.4)',
      }}
      aria-label="asteroid"
    >
      <span className="text-xl md:text-2xl lg:text-3xl leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.6)]">
        ☄
      </span>
      <span
        className="absolute top-1.5 left-2 w-1.5 h-1.5 rounded-full opacity-40"
        style={{ background: 'hsl(0,0%,15%)' }}
      />
      <span
        className="absolute bottom-2 right-2.5 w-1 h-1 rounded-full opacity-50"
        style={{ background: 'hsl(0,0%,10%)' }}
      />
    </button>
  );
}

function SatelliteInner(_: BubbleProps) {
  // Transparent placeholder; the actual satellite art is overlaid by GameBoard.
  return <div className="w-full aspect-square" style={{ pointerEvents: 'none' }} />;
}

function RockInner({ onClick }: BubbleProps) {
  return (
    <button
      onClick={onClick}
      className="relative w-full aspect-square flex items-center justify-center select-none cursor-not-allowed touch-none"
      style={{
        background: 'radial-gradient(circle at 32% 28%, hsl(25, 12%, 48%), hsl(22, 14%, 26%) 60%, hsl(20, 16%, 14%))',
        border: '2px solid hsl(20, 18%, 10%)',
        borderRadius: '22% 28% 24% 30% / 26% 22% 30% 24%',
        boxShadow: 'inset 0 -4px 8px rgba(0,0,0,0.55), inset 0 2px 4px rgba(255,255,255,0.08), 0 3px 7px rgba(0,0,0,0.6)',
      }}
      aria-label="rock"
    >
      <span className="text-xl md:text-2xl lg:text-3xl leading-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]">🪨</span>
      <span className="absolute top-1.5 left-2 w-1.5 h-1.5 rounded-full opacity-50" style={{ background: 'hsl(0,0%,12%)' }} />
      <span className="absolute bottom-2 right-2 w-1 h-1 rounded-full opacity-60" style={{ background: 'hsl(0,0%,8%)' }} />
    </button>
  );
}

function UfoInner({ onClick }: BubbleProps) {
  return (
    <button
      onClick={onClick}
      className="relative w-full aspect-square rounded-full flex items-center justify-center select-none cursor-not-allowed touch-none"
      style={{ background: 'transparent', overflow: 'visible' }}
      aria-label="ufo"
    >
      {/* Green tractor beam shooting downward, overflows into the cell below */}
      <span
        className="pointer-events-none absolute left-1/2 -translate-x-1/2"
        style={{
          top: '70%',
          width: '70%',
          height: '110%',
          background: 'linear-gradient(180deg, hsla(140,100%,55%,0.55) 0%, hsla(140,100%,50%,0.30) 60%, hsla(140,100%,45%,0) 100%)',
          clipPath: 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)',
          filter: 'blur(1px)',
          zIndex: 0,
        }}
      />
      <span
        className="pointer-events-none absolute left-1/2 -translate-x-1/2"
        style={{
          top: '78%',
          width: '40%',
          height: '90%',
          background: 'radial-gradient(ellipse at top, hsla(140,100%,75%,0.5), transparent 70%)',
          zIndex: 0,
        }}
      />
      <span
        className="relative text-2xl md:text-3xl lg:text-4xl leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]"
        style={{ zIndex: 1, filter: 'drop-shadow(0 0 6px hsl(140,90%,55%))' }}
      >
        🛸
      </span>
    </button>
  );
}

function GhostInner({ bubble, onClick }: BubbleProps) {
  const colors = BUBBLE_COLOR_STYLES[bubble.color];
  return (
    <div
      onClick={onClick}
      className="relative w-full aspect-square rounded-full flex items-center justify-center select-none cursor-not-allowed touch-none"
      style={{
        background: `radial-gradient(circle at 35% 30%, ${colors.bg.replace('hsl', 'hsla').replace(')', ', 0.22)')}, rgba(120,120,160,0.12) 60%, rgba(60,60,100,0.14))`,
        border: `1.5px dashed ${colors.bg.replace('hsl', 'hsla').replace(')', ', 0.55)')}`,
        opacity: 0.45,
        filter: 'blur(0.3px)',
      }}
      aria-label="ghost"
    >
      <span className="text-base md:text-lg lg:text-xl font-bold leading-none text-white" style={{ textShadow: `0 1px 2px rgba(0,0,0,0.6), 0 0 8px ${colors.bg}` }}>
        {bubble.letter}
      </span>
      <span className="absolute -top-1 -left-1 text-base md:text-lg z-30 pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">👻</span>
    </div>
  );
}

function BubbleVisual(props: BubbleProps) {
  const { bubble, isSelected, isPopping, onClick, onTouchStart, onTouchEnd } = props;
  const colors = BUBBLE_COLOR_STYLES[bubble.color];
  const hasBomb = bubble.bomb !== undefined;
  const powerup = bubble.powerup;
  const { settings } = useSettings();
  const style = settings.tileStyle;

  if (bubble.satellite) return <SatelliteInner {...props} />;
  if (bubble.ufo) return <UfoInner {...props} />;
  if (bubble.asteroid) return <AsteroidInner {...props} />;
  if (bubble.rock) return <RockInner {...props} />;
  if (style === 'soapbubble') return <SoapBubbleInner {...props} />;
  if (style === 'sports') return <SportsBallInner {...props} />;

  if (style === 'rubik') {
    return (
      <button
        onClick={onClick}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      className={`
        relative w-full aspect-square flex items-center justify-center
        cursor-pointer select-none transition-all duration-200 touch-none
        ${isPopping ? 'animate-pop' : ''}
        ${isSelected ? 'z-10 brightness-125' : ''}
      `}
        style={{
          background: colors.bg,
          border: '2px solid rgba(0,0,0,0.7)',
          boxShadow: isSelected
            ? `0 0 16px ${colors.bg}, inset 0 2px 6px rgba(255,255,255,0.25)`
            : 'inset 0 2px 4px rgba(255,255,255,0.15), inset 0 -2px 4px rgba(0,0,0,0.2)',
          color: '#fff',
          borderRadius: '3px',
        }}
      >
        <span className="text-base md:text-lg lg:text-xl font-bold leading-none" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}>
          {bubble.letter}
        </span>
        {hasBomb ? <BombBadge bomb={bubble.bomb!} color={BUBBLE_COLOR_STYLES[bubble.color].bg} /> : powerup ? <PowerupBadge type={powerup} /> : <ValueBadge value={bubble.value} color="#fff" />}
      </button>
    );
  }

  if (style === 'shapes') {
    const clipPath = CLIP_PATHS[bubble.color];
    const isSquare = bubble.color === 'green';

    return (
      <button
        onClick={onClick}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      className={`
        relative w-full aspect-square flex items-center justify-center
        cursor-pointer select-none transition-all duration-200 touch-none
        ${isPopping ? 'animate-pop' : ''}
        ${isSelected ? 'z-10 scale-110' : ''}
      `}
        style={{ background: 'transparent' }}
      >
        <div
          className="absolute inset-0.5 md:inset-0"
          style={{
            background: `radial-gradient(circle at 35% 30%, ${colors.highlight}, ${colors.bg} 60%, ${colors.border})`,
            clipPath: isSquare ? 'none' : clipPath,
            borderRadius: isSquare ? '3px' : '0',
            boxShadow: isSelected
              ? `0 0 20px ${colors.bg}`
              : `0 2px 4px rgba(0,0,0,0.4)`,
          }}
        />
        {isSelected && (
          <div
            className="absolute inset-0 rounded-lg"
            style={{ boxShadow: `0 0 0 3px white, 0 0 16px ${colors.bg}` }}
          />
        )}
        <span
          className="relative text-base md:text-lg lg:text-xl font-bold leading-none z-10"
          style={{ color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.6)' }}
        >
          {bubble.letter}
        </span>
        {hasBomb ? <BombBadge bomb={bubble.bomb!} color={BUBBLE_COLOR_STYLES[bubble.color].bg} /> : powerup ? <PowerupBadge type={powerup} /> : <ValueBadge value={bubble.value} color="#fff" />}
      </button>
    );
  }

  // Default bubble style - cover-art image instead of CSS gradients.
  // The PNG already has its own shine and glow, so no extra CSS shine layers here.
  //
  // Move animation (kept very short on purpose):
  // Wordrumble swaps in several drags in a row, so nothing here blocks input.
  // - Picking a bubble up: quick squash-and-stretch while it is selected.
  // - After a swap: the bubble that just landed plays a 140ms settle bounce.
  // The settle triggers when this grid cell gets a new letter/color, i.e. a swap.
  const identity = `${bubble.letter}-${bubble.color}-${bubble.value}`;
  const prevIdentity = useRef(identity);
  const [justLanded, setJustLanded] = useState(false);
  useEffect(() => {
    if (prevIdentity.current !== identity) {
      prevIdentity.current = identity;
      setJustLanded(true);
      const t = setTimeout(() => setJustLanded(false), 180);
      return () => clearTimeout(t);
    }
  }, [identity]);
  // Selected = being dragged: stretch + lift a little. Landed = quick 2-step settle:
  // overshoot out, squash in slightly, then rest. Still only 180ms so it never
  // feels slow across several drags in a row.
  const moveTransform = isSelected
    ? 'scale(1.18, 1.05) translateY(-2px)'
    : 'scale(1)';
  return (
    <>
      <style>{`@keyframes bubble-land { 0% { transform: scale(1.22, 1.10); } 45% { transform: scale(0.93, 1.03); } 100% { transform: scale(1, 1); } }`}</style>
    <button
      onClick={onClick}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      className={`
        relative w-full aspect-square rounded-full flex items-center justify-center
        cursor-pointer select-none touch-none will-change-transform
        ${isPopping ? 'animate-pop' : ''}
        ${isSelected ? 'ring-4 ring-white z-10' : ''}
      `}
      style={{
        background: 'transparent',
        border: 'none',
        transform: moveTransform,
        animation: justLanded ? 'bubble-land 180ms cubic-bezier(0.34, 1.56, 0.64, 1)' : undefined,
        transition: isSelected
          ? 'transform 100ms ease-out, box-shadow 100ms ease-out'
          : 'transform 140ms cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 140ms ease-out',
        boxShadow: isSelected
          ? `0 0 22px ${colors.bg}`
          : hasBomb
            ? `0 0 14px rgba(255,80,0,0.45)`
            : `0 6px 14px rgba(0,0,0,0.45), 0 0 10px ${colors.bg}55`,
        color: '#fff',
      }}
    >
      {/* Cover-art bubble image */}
      <img
        src={BUBBLE_IMAGES[bubble.color]}
        alt=""
        draggable={false}
        className="absolute -inset-[7%] w-[114%] h-[114%] max-w-none object-contain pointer-events-none select-none"
      />
      <span
        className="relative text-xl md:text-2xl lg:text-3xl font-black leading-none z-10"
        style={{ textShadow: '0 2px 3px rgba(0,0,0,0.55), 0 0 6px rgba(0,0,0,0.35)' }}
      >
        {bubble.letter}
      </span>
      {hasBomb ? <BombBadge bomb={bubble.bomb!} color={BUBBLE_COLOR_STYLES[bubble.color].bg} /> : powerup ? <PowerupBadge type={powerup} /> : <ValueBadge value={bubble.value} color={colors.text} />}
    </button>
    </>
  );
}

export function Bubble(props: BubbleProps) {
  const { bubble } = props;
  if (bubble.dead) return <GhostInner {...props} />;
  const inner = <BubbleVisual {...props} />;
  if (bubble.infected !== undefined && !bubble.satellite && !bubble.asteroid && !bubble.ufo && !bubble.rock) {
    const urgent = bubble.infected <= 1;
    return (
      <div className="relative w-full aspect-square">
        {inner}
        <span
          className={`absolute -top-1 -left-1 text-[11px] md:text-xs z-30 pointer-events-none ${urgent ? 'animate-pulse' : ''}`}
          style={{ filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.6))' }}
        >
          🦠
        </span>
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: urgent
              ? '0 0 12px hsla(110,90%,55%,0.95), inset 0 0 8px hsla(110,90%,45%,0.6)'
              : '0 0 8px hsla(110,90%,50%,0.7), inset 0 0 6px hsla(110,90%,40%,0.4)',
          }}
        />
      </div>
    );
  }
  return inner;
}
