import { useEffect, useRef } from 'react';

export default function LiquidGoldCanvas({ isDark = true }) {
  const containerRef = useRef(null);

  useEffect(() => {
    const el = containerRef.current;
    const parent = el?.parentElement;
    if (!el || !parent) return undefined;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !window.matchMedia('(pointer: fine)').matches) {
      return undefined;
    }

    const onPointerMove = (e) => {
      const rect = parent.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      el.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      el.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      el.style.setProperty('--spotlight-opacity', '1');
    };

    const onPointerLeave = () => {
      el.style.setProperty('--spotlight-opacity', '0');
    };

    parent.addEventListener('pointermove', onPointerMove, { passive: true });
    parent.addEventListener('pointerleave', onPointerLeave, { passive: true });

    return () => {
      parent.removeEventListener('pointermove', onPointerMove);
      parent.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        '--mouse-x': '50%',
        '--mouse-y': '50%',
        '--spotlight-opacity': '0',
      }}
      className={`pointer-events-none absolute inset-0 overflow-hidden z-0 ${
        isDark
          ? 'bg-[#060709] bg-[radial-gradient(ellipse_at_top,rgba(217,155,38,0.14)_0%,transparent_68%)]'
          : 'bg-gradient-to-b from-lightCard via-lightCard/95 to-lightBg/85 bg-[radial-gradient(ellipse_at_top,rgba(212,161,78,0.10)_0%,transparent_68%)]'
      }`}
    >
      {/* Slow ambient golden halos */}
      <div
        className={`hero-ambient-gold absolute -top-24 left-1/4 h-56 w-80 rounded-full blur-3xl ${
          isDark ? 'bg-amberOil/10' : 'bg-amberOil/10'
        }`}
      />
      <div
        className={`hero-ambient-gold-slow absolute -bottom-24 right-1/4 h-56 w-80 rounded-full blur-3xl ${
          isDark ? 'bg-[#B8862E]/10' : 'bg-amberOil/8'
        }`}
      />

      {/* Interactive cursor spotlight */}
      <div
        style={{
          opacity: 'var(--spotlight-opacity)',
          background: isDark
            ? 'radial-gradient(380px circle at var(--mouse-x) var(--mouse-y), rgba(245, 180, 60, 0.18), rgba(217, 155, 38, 0.08) 45%, transparent 75%)'
            : 'radial-gradient(360px circle at var(--mouse-x) var(--mouse-y), rgba(212, 161, 78, 0.16), rgba(184, 134, 46, 0.06) 45%, transparent 75%)',
        }}
        className="absolute inset-0 transition-opacity duration-300"
      />
    </div>
  );
}
