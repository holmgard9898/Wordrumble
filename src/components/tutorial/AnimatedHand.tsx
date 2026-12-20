import React, { useEffect, useState } from 'react';

interface Props {
  /** Start position relative to parent (px). */
  from: { x: number; y: number };
  /** End position relative to parent (px). */
  to: { x: number; y: number };
  /** Pause when user interacts. */
  paused?: boolean;
  /** Keep the hand fixed with its fingertip aimed at the target. */
  pointing?: boolean;
  /** Loop duration ms (out + back). */
  duration?: number;
}

/**
 * Hand image that glides from `from` → `to` with a soft white trail behind it,
 * looping until paused. Pure CSS transitions; no deps.
 */
export const AnimatedHand: React.FC<Props> = ({ from, to, paused, pointing = false, duration = 1200 }) => {
  const [at, setAt] = useState<'from' | 'to'>('from');

  useEffect(() => {
    if (paused || pointing) return;
    setAt('from');
    const id = setInterval(() => {
      setAt((cur) => (cur === 'from' ? 'to' : 'from'));
    }, duration);
    return () => clearInterval(id);
  }, [paused, pointing, duration, from.x, from.y, to.x, to.y]);

  if (paused) return null;

  const pos = at === 'from' ? from : to;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) * (180 / Math.PI);

  return (
    <>
      {/* Trail */}
      {!pointing && (
        <div
          className="pointer-events-none absolute z-30"
          style={{
            left: from.x,
            top: from.y,
            width: length,
            height: 4,
            transform: `rotate(${angle}deg)`,
            transformOrigin: '0 50%',
            background: 'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.85) 100%)',
            borderRadius: 2,
            opacity: at === 'to' ? 0.8 : 0,
            transition: `opacity ${duration * 0.4}ms ease-out`,
            filter: 'blur(0.5px) drop-shadow(0 0 4px rgba(255,255,255,0.6))',
          }}
        />
      )}
      {/* Hand */}
      <div
        className="pointer-events-none absolute z-50"
        style={{
          left: pos.x,
          top: pos.y,
          transform: pointing ? 'translate(-50%, 0)' : 'translate(-30%, -10%)',
          transition: `left ${duration}ms cubic-bezier(0.45,0,0.25,1), top ${duration}ms cubic-bezier(0.45,0,0.25,1)`,
          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.4))',
        }}
      >
        <img
          src="./tutorialhand.webp"
          alt=""
          className="block w-[38px] h-auto select-none"
          draggable={false}
        />
      </div>
    </>
  );
};
