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

    const mouse = { x: 0.5, y: 0.5, targetX: 0.5, targetY: 0.5, active: false };

    const layers = [
      {
        baseY: 0.24,
        amp1: 0.08,
        amp2: 0.04,
        freq1: 1.6,
        freq2: 3.1,
        speed: 0.00028,
        phase: 0.4,
        tilt: 0.06,
        specularAlpha: 0.36,
      },
      {
        baseY: 0.40,
        amp1: 0.09,
        amp2: 0.045,
        freq1: 1.3,
        freq2: 2.7,
        speed: -0.00022,
        phase: 1.9,
        tilt: -0.05,
        specularAlpha: 0.48,
      },
      {
        baseY: 0.56,
        amp1: 0.075,
        amp2: 0.035,
        freq1: 1.9,
        freq2: 3.5,
        speed: 0.0002,
        phase: 3.2,
        tilt: 0.04,
        specularAlpha: 0.55,
      },
      {
        baseY: 0.72,
        amp1: 0.085,
        amp2: 0.04,
        freq1: 1.4,
        freq2: 2.9,
        speed: -0.00018,
        phase: 4.7,
        tilt: -0.04,
        specularAlpha: 0.42,
      },
      {
        baseY: 0.86,
        amp1: 0.06,
        amp2: 0.03,
        freq1: 2.1,
        freq2: 3.8,
        speed: 0.00024,
        phase: 5.8,
        tilt: 0.03,
        specularAlpha: 0.34,
      },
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
      if (!rect.width || !rect.height) return;
      mouse.targetX = (e.clientX - rect.left) / rect.width;
      mouse.targetY = (e.clientY - rect.top) / rect.height;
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

      if (!prefersReduced) {
        mouse.x += (mouse.targetX - mouse.x) * 0.04;
        mouse.y += (mouse.targetY - mouse.y) * 0.04;
      }

      const step = Math.max(18, Math.round(width / 36));

      for (let i = 0; i < layers.length; i += 1) {
        const layer = layers[i];
        const t = prefersReduced ? 0 : time * layer.speed;
        const points = [];

        for (let x = -step; x <= width + step; x += step) {
          const nx = x / width;
          const diag = (nx - 0.5) * layer.tilt;
          const w1 = Math.sin(nx * Math.PI * layer.freq1 + t + layer.phase) * layer.amp1;
          const w2 = Math.cos(nx * Math.PI * layer.freq2 - t * 1.35 + layer.phase * 0.7) * layer.amp2;

          let cursorRipple = 0;
          if (mouse.active && !prefersReduced) {
            const dx = nx - mouse.x;
            const dist = Math.abs(dx);
            if (dist < 0.28) {
              const influence = 1 - dist / 0.28;
              cursorRipple = Math.sin(influence * Math.PI) * (mouse.y - 0.5) * 0.07;
            }
          }

          const y = (layer.baseY + diag + w1 + w2 + cursorRipple) * height;
          points.push({ x, y });
        }

        // Fill viscous oil body
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let p = 1; p < points.length - 1; p += 1) {
          const xc = (points[p].x + points[p + 1].x) * 0.5;
          const yc = (points[p].y + points[p + 1].y) * 0.5;
          ctx.quadraticCurveTo(points[p].x, points[p].y, xc, yc);
        }
        ctx.lineTo(width + step, height + 10);
        ctx.lineTo(-step, height + 10);
        ctx.closePath();

        const bodyGrad = ctx.createLinearGradient(0, layer.baseY * height - 40, 0, height);
        if (isDark) {
          bodyGrad.addColorStop(0, i % 2 === 0 ? 'rgba(18, 16, 11, 0.86)' : 'rgba(10, 11, 14, 0.88)');
          bodyGrad.addColorStop(0.28, 'rgba(38, 28, 14, 0.55)');
          bodyGrad.addColorStop(1, 'rgba(5, 6, 8, 0.92)');
        } else {
          bodyGrad.addColorStop(0, i % 2 === 0 ? 'rgba(212, 161, 78, 0.14)' : 'rgba(184, 134, 46, 0.10)');
          bodyGrad.addColorStop(0.45, 'rgba(247, 248, 250, 0.25)');
          bodyGrad.addColorStop(1, 'rgba(247, 248, 250, 0.45)');
        }
        ctx.fillStyle = bodyGrad;
        ctx.fill();

        // Specular golden oil crest highlight
        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let p = 1; p < points.length - 1; p += 1) {
          const xc = (points[p].x + points[p + 1].x) * 0.5;
          const yc = (points[p].y + points[p + 1].y) * 0.5;
          ctx.quadraticCurveTo(points[p].x, points[p].y, xc, yc);
        }

        const crestGrad = ctx.createLinearGradient(0, 0, width, 0);
        if (isDark) {
          const highlightX = mouse.active ? Math.max(0.15, Math.min(0.85, mouse.x)) : 0.5;
          crestGrad.addColorStop(0, 'rgba(212, 161, 78, 0.08)');
          crestGrad.addColorStop(highlightX, `rgba(255, 215, 120, ${layer.specularAlpha})`);
          crestGrad.addColorStop(1, 'rgba(245, 180, 60, 0.10)');
        } else {
          crestGrad.addColorStop(0, 'rgba(184, 134, 46, 0.08)');
          crestGrad.addColorStop(0.5, 'rgba(212, 161, 78, 0.28)');
          crestGrad.addColorStop(1, 'rgba(184, 134, 46, 0.08)');
        }

        ctx.strokeStyle = crestGrad;
        ctx.lineWidth = isDark ? 1.5 : 1.2;
        ctx.stroke();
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
