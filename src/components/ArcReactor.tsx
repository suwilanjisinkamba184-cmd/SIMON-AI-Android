import { useEffect, useRef } from 'react';
import { AssistantPhase } from '../lib/types';

interface ArcReactorProps {
  phase: AssistantPhase;
  size?: number;
  onClick?: () => void;
}

/**
 * Status orb faithfully ported from ArcReactorView.kt:
 * - OFF: quiet muted disc
 * - IDLE: warm ivory breathing disc
 * - LISTENING: expanding concentric rings
 * - WORKING / SPEAKING: antique-gold disc with spinning arc
 */
export function ArcReactor({ phase, size = 188, onClick }: ArcReactorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const start = performance.now();
    let raf = 0;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const draw = (now: number) => {
      const t = reducedMotion ? 0.35 : (now - start) / 1000;
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;
      const r = size / 2;
      const core = r * 0.44;

      const rgb =
        phase === 'OFF'
          ? '58, 58, 62'
          : phase === 'WORKING'
            ? '217, 164, 74'
            : phase === 'SPEAKING'
              ? '197, 164, 90'
              : '242, 242, 242';

      // Subtle outer halo when active
      if (phase !== 'OFF') {
        const grad = ctx.createRadialGradient(cx, cy, core * 0.7, cx, cy, r * 0.92);
        grad.addColorStop(0, `rgba(${rgb}, 0.14)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
        ctx.fill();
      }

      if (phase === 'LISTENING' || phase === 'SPEAKING') {
        ctx.lineWidth = Math.max(1.5, r * 0.02);
        ctx.lineCap = 'round';
        const speed = phase === 'SPEAKING' ? 1.1 : 0.8;
        for (let i = 0; i < 2; i++) {
          const p = (t * speed + i * 0.5) % 1;
          const alpha = 0.48 * (1 - p);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(cx, cy, core + (r * 0.92 - core) * p, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (phase === 'WORKING') {
        const ar = core + r * 0.19;
        ctx.lineWidth = Math.max(2, r * 0.028);
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${rgb}, 0.18)`;
        ctx.beginPath();
        ctx.arc(cx, cy, ar, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${rgb}, 0.95)`;
        const startAngle = t * 4.2;
        ctx.beginPath();
        ctx.arc(cx, cy, ar, startAngle, startAngle + Math.PI * 0.46);
        ctx.stroke();
      }

      // Subtle hairline calibration ring matching icon.png silhouette
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = phase === 'OFF' ? 'rgba(52, 56, 61, 0.9)' : `rgba(${rgb}, 0.24)`;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
      ctx.stroke();

      const breathe = phase === 'IDLE' ? 1 + 0.03 * Math.sin(t * 1.6) : 1;
      ctx.fillStyle = `rgb(${rgb})`;
      ctx.beginPath();
      ctx.arc(cx, cy, core * breathe, 0, Math.PI * 2);
      ctx.fill();

      if (!reducedMotion && phase !== 'OFF') {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [phase, size]);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`SIMON orb, currently ${phase.toLowerCase()}`}
      className="group relative flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-4 focus-visible:ring-offset-obsidian cursor-pointer transition-transform duration-150 active:scale-95"
      style={{ width: size, height: size }}
    >
      <canvas ref={canvasRef} style={{ width: size, height: size }} />
    </button>
  );
}
