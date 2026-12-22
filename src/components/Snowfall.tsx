import { useEffect, useRef } from 'react';
import { isChristmasSeason } from '@/utils/christmasSeason';

/**
 * Stora snöflingor som faller långsamt. Visas bara under julsäsongen
 * (1 dec till 1 jan) och blockerar aldrig klick.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = isChristmasSeason();

  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let raf = 0;

    interface Flake {
      x: number;
      y: number;
      radius: number;
      speed: number;
      swayPhase: number;
      swayAmount: number;
      opacity: number;
    }

    let flakes: Flake[] = [];

    const resize = () => {
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width;
      canvas.height = height;
      const count = Math.min(90, Math.floor(width / 14));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: 2 + Math.random() * 4.5,
        speed: 0.25 + Math.random() * 0.7,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmount: 0.3 + Math.random() * 0.8,
        opacity: 0.35 + Math.random() * 0.55,
      }));
    };

    const tick = () => {
      ctx.clearRect(0, 0, width, height);
      for (const f of flakes) {
        f.y += f.speed;
        f.swayPhase += 0.008;
        f.x += Math.sin(f.swayPhase) * f.swayAmount * 0.4;
        if (f.y - f.radius > height) {
          f.y = -f.radius;
          f.x = Math.random() * width;
        }
        if (f.x < -10) f.x = width + 10;
        if (f.x > width + 10) f.x = -10;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };

    resize();
    tick();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] h-full w-full"
    />
  );
}
