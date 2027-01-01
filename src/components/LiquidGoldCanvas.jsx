import { useEffect, useRef } from 'react';

export default function LiquidGoldCanvas({ isDark = true }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const mouse = { x: -9999, y: -9999, active: false };

    const createDrop = (idx, total, initialProgress = null) => {
      const baseX = (idx + 0.5) / total;
      return {
        baseX,
        x: baseX,
        y: initialProgress !== null ? initialProgress : -0.15 - (idx % 3) * 0.12,
        vx: 0,
        vy: 0.0011 + (idx % 4) * 0.00028,
        driftFreq: 1.4 + (idx % 3) * 0.45,
        driftAmp: 0.018 + (idx % 4) * 0.006,
        diagSlope: (idx % 2 === 0 ? 1 : -1) * (0.04 + (idx % 3) * 0.02),
        phase: idx * 1.37,
        radius: 5.5 + (idx % 4) * 1.8,
        trail: [],
      };
    };

    const TOTAL_DROPS = 10;
    const drops = Array.from({ length: TOTAL_DROPS }, (_, i) =>
      createDrop(i, TOTAL_DROPS, prefersReduced ? 0.25 + (i % 4) * 0.16 : (i * 0.13) % 1.05 - 0.15)
    );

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
      if (!rect.width || !rect.height) return;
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

      for (let i = 0; i < drops.length; i += 1) {
        const d = drops[i];

        if (!prefersReduced) {
          d.y += d.vy;
          const targetX =
            d.baseX +
            d.y * d.diagSlope +
            Math.sin(d.y * Math.PI * d.driftFreq + time * 0.0005 + d.phase) * d.driftAmp;

          d.vx += (targetX - d.x) * 0.05;

          if (mouse.active) {
            const px = d.x * width;
            const py = d.y * height;
            const dx = mouse.x - px;
            const dy = mouse.y - py;
            const dist = Math.hypot(dx, dy);
            if (dist < 130 && dist > 1) {
              const pull = ((130 - dist) / 130) * 0.0014;
              d.vx += (dx / dist) * pull;
            }
          }

          d.vx *= 0.86;
          d.x += d.vx;

          d.trail.push({ x: d.x * width, y: d.y * height });
          if (d.trail.length > 26) d.trail.shift();

          if (d.y > 1.18) {
            const reset = createDrop(i, TOTAL_DROPS, -0.14);
            d.x = reset.x;
            d.y = reset.y;
            d.vx = 0;
            d.trail = [];
          }
        } else if (d.trail.length === 0) {
          for (let s = 14; s >= 0; s -= 1) {
            const sy = d.y - s * 0.018;
            const sx =
              d.baseX +
              sy * d.diagSlope +
              Math.sin(sy * Math.PI * d.driftFreq + d.phase) * d.driftAmp;
            d.trail.push({ x: sx * width, y: sy * height });
          }
        }

        if (d.trail.length < 3) continue;

        const head = d.trail[d.trail.length - 1];
        const tail = d.trail[0];
        const alphaFade = d.y > 0.85 ? Math.max(0, 1 - (d.y - 0.85) / 0.33) : 1;
        const opacity = (isDark ? 0.88 : 0.42) * alphaFade;
        if (opacity <= 0.02) continue;

        // Draw viscous tapered trail + heavy teardrop head
        ctx.save();
        ctx.globalAlpha = opacity;

        // Tapered wet oil trail
        for (let k = 1; k < d.trail.length; k += 1) {
          const p0 = d.trail[k - 1];
          const p1 = d.trail[k];
          const ratio = k / d.trail.length;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = Math.max(0.8, ratio * d.radius * 1.15);
          ctx.lineCap = 'round';
          ctx.strokeStyle = isDark ? '#0b0d11' : '#1e2430';
          ctx.stroke();

          // Thin amber rim along trail
          if (k > d.trail.length * 0.35) {
            ctx.beginPath();
            ctx.moveTo(p0.x + ratio * 1.2, p0.y);
            ctx.lineTo(p1.x + ratio * 1.2, p1.y);
            ctx.lineWidth = 0.8;
            ctx.strokeStyle = isDark
              ? 'rgba(217, 155, 38, 0.38)'
              : 'rgba(184, 134, 46, 0.30)';
            ctx.stroke();
          }
        }

        // Heavy rounded oil head
        const angle = Math.atan2(head.y - tail.y, head.x - tail.x) - Math.PI / 2;
        ctx.translate(head.x, head.y);
        ctx.rotate(angle * 0.35);

        const r = d.radius;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.65);
        ctx.bezierCurveTo(r * 0.55, -r * 0.6, r * 1.05, r * 0.1, r * 0.95, r * 0.65);
        ctx.bezierCurveTo(r * 0.82, r * 1.25, -r * 0.82, r * 1.25, -r * 0.95, r * 0.65);
        ctx.bezierCurveTo(-r * 1.05, r * 0.1, -r * 0.55, -r * 0.6, 0, -r * 1.65);
        ctx.closePath();

        const bodyGrad = ctx.createLinearGradient(0, -r * 1.5, 0, r * 1.2);
        if (isDark) {
          bodyGrad.addColorStop(0, '#0f0d0a');
          bodyGrad.addColorStop(0.65, '#050608');
          bodyGrad.addColorStop(1, '#000000');
        } else {
          bodyGrad.addColorStop(0, 'rgba(30, 36, 48, 0.85)');
          bodyGrad.addColorStop(1, 'rgba(11, 13, 17, 0.95)');
        }
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        const rimGrad = ctx.createLinearGradient(-r, 0, r, r);
        rimGrad.addColorStop(0, 'rgba(217, 155, 38, 0.2)');
        rimGrad.addColorStop(0.6, 'rgba(217, 155, 38, 0.5)');
        rimGrad.addColorStop(1, 'rgba(255, 210, 110, 0.6)');
        ctx.lineWidth = 1.1;
        ctx.strokeStyle = rimGrad;
        ctx.stroke();

        // Specular curved highlight
        ctx.beginPath();
        ctx.moveTo(-r * 0.42, -r * 0.05);
        ctx.quadraticCurveTo(-r * 0.58, r * 0.45, -r * 0.28, r * 0.78);
        ctx.lineWidth = 1.2;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 225, 160, 0.5)';
        ctx.stroke();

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
