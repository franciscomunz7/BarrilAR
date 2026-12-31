import { useEffect, useRef } from 'react';

export default function AutoScrollTicker({ children, speed = 0.5, className = '' }) {
  const containerRef = useRef(null);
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
        el.scrollLeft += speed;
        const half = el.scrollWidth / 2;
        if (half > 0 && el.scrollLeft >= half) {
          el.scrollLeft -= half;
        }
      }
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [speed]);

  const handleMouseDown = (e) => {
    const el = containerRef.current;
    if (!el) return;
    draggingRef.current = true;
    movedRef.current = false;
    startXRef.current = e.pageX - el.offsetLeft;
    startScrollRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e) => {
    if (!draggingRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    const walk = x - startXRef.current;
    if (Math.abs(walk) > 5) movedRef.current = true;
    el.scrollLeft = startScrollRef.current - walk;
    const half = el.scrollWidth / 2;
    if (half > 0) {
      if (el.scrollLeft < 0) el.scrollLeft += half;
      else if (el.scrollLeft >= half) el.scrollLeft -= half;
    }
  };

  const handleMouseUp = () => {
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
        pausedRef.current = false;
        draggingRef.current = false;
      }}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
      onTouchEnd={() => {
        pausedRef.current = false;
      }}
      onClickCapture={handleClickCapture}
      className={`overflow-x-auto select-none cursor-grab active:cursor-grabbing no-scrollbar ${className}`}
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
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
