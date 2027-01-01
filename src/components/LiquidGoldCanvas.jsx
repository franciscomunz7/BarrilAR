import { useEffect, useRef } from 'react';

export default function LiquidGoldCanvas({ isDark = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const mouse = { x: -9999, y: -9999, active: false };

    const blobs = [
      { x: 0.14, y: 0.28, vx: 0.00035, vy: 0.00022, r: 0.16, phase: 0.0, gold: true },
      { x: 0.34, y: 0.72, vx: -0.00028, vy: -0.00018, r: 0.19, phase: 1.4, gold: false },
      { x: 0.54, y: 0.36, vx: 0.00024, vy: -0.00026, r: 0.15, phase: 2.7, gold: true },
      { x: 0.74, y: 0.68, vx: -0.00032, vy: 0.00021, r: 0.18, phase: 4.1, gold: false },
      { x: 0.88, y: 0.32, vx: -0.00022, vy: 0.00028, r: 0.14, phase: 5.2, gold: true },
      { x: 0.24, y: 0.52, vx: 0.00026, vy: 0.00016, r: 0.13, phase: 3.3, gold: true },
      { x: 0.64, y: 0.18, vx: -0.0002, vy: 0.00025, r: 0.14, phase: 0.9, gold: false },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const onPointerMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };
    const onPointerLeave = () => {
      mouse.active = false;
    };

    const parent = canvas.parentElement;
    if (parent && window.matchMedia('(pointer: fine)').matches) {
      parent.addEventListener('pointermove', onPointerMove, { passive: true });
      parent.addEventListener('pointerleave', onPointerLeave, { passive: true });
    }

    const drawFrame = (time) => {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);

      const minDim = Math.min(width, height);

      for (let i = 0; i < blobs.length; i += 1) {
        const b = blobs[i];
        if (!prefersReduced) {
          b.x += b.vx + Math.sin(time * 0.0004 + b.phase) * 0.00018;
          b.y += b.vy + Math.cos(time * 0.00035 + b.phase) * 0.00016;

          if (b.x < -0.12) b.x = 1.12;
          if (b.x > 1.12) b.x = -0.12;
          if (b.y < -0.15) b.y = 1.15;
          if (b.y > 1.15) b.y = -0.15;
        }

        let cx = b.x * width;
        let cy = b.y * height;

        if (!prefersReduced && mouse.active) {
          const dx = mouse.x - cx;
          const dy = mouse.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < 180 && dist > 1) {
            const pull = ((180 - dist) / 180) * 14;
            cx += (dx / dist) * pull;
            cy += (dy / dist) * pull;
          }
        }

        const radius = Math.max(42, b.r * minDim * 1.45);
        const stretchX = 1 + Math.sin(time * 0.0007 + b.phase) * 0.14;
        const stretchY = 1 + Math.cos(time * 0.0006 + b.phase) * 0.14;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(stretchX, stretchY);

        const grad = ctx.createRadialGradient(-radius * 0.22, -radius * 0.22, radius * 0.08, 0, 0, radius);
        if (isDark) {
          if (b.gold) {
            grad.addColorStop(0, 'rgba(243, 211, 153, 0.34)');
            grad.addColorStop(0.42, 'rgba(212, 161, 78, 0.24)');
            grad.addColorStop(0.78, 'rgba(138, 94, 24, 0.10)');
            grad.addColorStop(1, 'rgba(11, 13, 16, 0)');
          } else {
            grad.addColorStop(0, 'rgba(212, 161, 78, 0.22)');
            grad.addColorStop(0.45, 'rgba(120, 82, 22, 0.15)');
            grad.addColorStop(0.82, 'rgba(24, 28, 36, 0.08)');
            grad.addColorStop(1, 'rgba(11, 13, 16, 0)');
          }
        } else if (b.gold) {
          grad.addColorStop(0, 'rgba(212, 161, 78, 0.26)');
          grad.addColorStop(0.45, 'rgba(184, 134, 46, 0.14)');
          grad.addColorStop(1, 'rgba(247, 248, 250, 0)');
        } else {
          grad.addColorStop(0, 'rgba(184, 134, 46, 0.18)');
          grad.addColorStop(0.5, 'rgba(148, 163, 184, 0.10)');
          grad.addColorStop(1, 'rgba(247, 248, 250, 0)');
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    };

    if (prefersReduced) {
      drawFrame(0);
    } else {
      const loop = (t) => {
        drawFrame(t);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      if (parent) {
        parent.removeEventListener('pointermove', onPointerMove);
        parent.removeEventListener('pointerleave', onPointerLeave);
      }
    };
  }, [isDark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full z-0"
    />
  );
}
