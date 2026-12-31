import { useEffect, useRef } from 'react';

export default function AutoScrollTicker({ children, speed = 0.65, className = '' }) {
  const containerRef = useRef(null);
  const posRef = useRef(0);
  const pausedRef = useRef(false);
  const draggingRef = useRef(false);
  const movedRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollRef = useRef(0);

  useEffect(() => {
    let rafId = null;
    const step = () => {
      const el = containerRef.current;
      if (el && !pausedRef.current && !draggingRef.current) {
        const half = el.scrollWidth / 2;
        if (half > 0) {
          posRef.current += speed;
          if (posRef.current >= half) {
            posRef.current -= half;
          }
          el.scrollLeft = posRef.current;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [speed]);

  const syncWrap = (el) => {
    const half = el.scrollWidth / 2;
    if (half > 0) {
      if (el.scrollLeft < 0) el.scrollLeft += half;
      else if (el.scrollLeft >= half) el.scrollLeft -= half;
    }
    posRef.current = el.scrollLeft;
  };

  const handlePointerDown = (e) => {
    const el = containerRef.current;
    if (!el) return;
    draggingRef.current = true;
    movedRef.current = false;
    startXRef.current = e.clientX;
    startScrollRef.current = el.scrollLeft;
  };

  const handlePointerMove = (e) => {
    if (!draggingRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    const walk = e.clientX - startXRef.current;
    if (Math.abs(walk) > 5) movedRef.current = true;
    el.scrollLeft = startScrollRef.current - walk;
    syncWrap(el);
  };

  const handlePointerUp = () => {
    const el = containerRef.current;
    if (el) posRef.current = el.scrollLeft;
    draggingRef.current = false;
  };

  const handleClickCapture = (e) => {
    if (movedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      movedRef.current = false;
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        const el = containerRef.current;
        if (el) posRef.current = el.scrollLeft;
        pausedRef.current = false;
        draggingRef.current = false;
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
      onTouchEnd={() => {
        const el = containerRef.current;
        if (el) posRef.current = el.scrollLeft;
        pausedRef.current = false;
      }}
      onScroll={() => {
        const el = containerRef.current;
        if (el && (pausedRef.current || draggingRef.current)) {
          posRef.current = el.scrollLeft;
        }
      }}
      onClickCapture={handleClickCapture}
      className={`overflow-x-auto select-none cursor-grab active:cursor-grabbing ${className}`}
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', touchAction: 'pan-y' }}
    >
      <div className="flex w-max items-stretch">
        <div className="flex items-stretch gap-2.5 pr-2.5">{children}</div>
        <div className="flex items-stretch gap-2.5 pr-2.5" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
