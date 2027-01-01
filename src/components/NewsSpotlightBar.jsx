import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Newspaper } from 'lucide-react';
import { formatNewsDateAr, sortNewsDesc } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

const AUTO_INTERVAL_MS = 5500;
const SWIPE_THRESHOLD_PX = 40;

function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function getNewsSector(item) {
  const s = String(item?.sector || '').toLowerCase();
  const t = String(item?.topic || '').toLowerCase();
  if (s.includes('miner') || t.includes('litio') || t.includes('cobre') || t.includes('oro')) {
    return { label: 'Minería', cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' };
  }
  if (
    s.includes('macro') ||
    s.includes('geo') ||
    t.includes('geopol') ||
    t.includes('macro') ||
    t.includes('sancion') ||
    t.includes('opep')
  ) {
    return { label: 'Macro', cls: 'bg-amberOil/15 text-amberOil' };
  }
  return { label: 'Energía', cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' };
}

export default function NewsSpotlightBar({ news = [], onOpenNewsTab }) {
  const { t } = useLanguage();
  const items = useMemo(() => sortNewsDesc(Array.isArray(news) ? news : []).slice(0, 12), [news]);
  const total = items.length;

  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState('next'); // 'next' slides in from right (moving left)
  const [paused, setPaused] = useState(false);

  const pointerStartXRef = useRef(null);
  const didDragRef = useRef(false);

  const goTo = useCallback(
    (delta) => {
      if (total <= 1) return;
      setDirection(delta >= 0 ? 'next' : 'prev');
      setIndex((prev) => (prev + delta + total) % total);
    },
    [total]
  );

  // Keep index valid if items length changes
  useEffect(() => {
    if (index >= total && total > 0) setIndex(0);
  }, [index, total]);

  // Auto-advance every 5.5s when not paused
  useEffect(() => {
    if (paused || total <= 1) return;
    const id = window.setInterval(() => {
      goTo(1);
    }, AUTO_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, total, goTo]);

  if (total === 0) return null;

  const current = items[index];
  const sector = getNewsSector(current);
  const safeUrl = isSafeUrl(current?.url) ? current.url : null;
  const dateLabel = formatNewsDateAr(current?.publishedAt || current?.date);

  const handlePointerDown = (e) => {
    // Do not start swipe gesture on arrow buttons
    if (e.target.closest('button[data-nav-arrow="true"]')) return;
    pointerStartXRef.current = e.clientX;
    didDragRef.current = false;
    setPaused(true);
  };

  const handlePointerMove = (e) => {
    if (pointerStartXRef.current === null) return;
    if (Math.abs(e.clientX - pointerStartXRef.current) > 10) {
      didDragRef.current = true;
    }
  };

  const handlePointerEnd = (e) => {
    if (pointerStartXRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    pointerStartXRef.current = null;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      didDragRef.current = true;
      goTo(dx < 0 ? 1 : -1);
    }
    setPaused(false);
  };

  const handleContentClick = (e) => {
    if (didDragRef.current) {
      e.preventDefault();
      didDragRef.current = false;
      return;
    }
    if (!safeUrl && onOpenNewsTab) {
      e.preventDefault();
      onOpenNewsTab();
    }
  };

  const slideAnimClass = direction === 'next' ? 'news-slide-from-right' : 'news-slide-from-left';

  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 w-full">
      <button
        type="button"
        onClick={() => goTo(-1)}
        aria-label={t.home.prevNews}
        className="w-8 h-8 rounded-full shrink-0 border border-lightBorder dark:border-amber-500/25 bg-lightCard dark:bg-zinc-900/80 text-amberOil hover:bg-amberOil/15 hover:border-amberOil/50 transition-colors flex items-center justify-center"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <section
        className="flex-1 min-w-0 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-3 sm:px-4 py-2.5 select-none"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          pointerStartXRef.current = null;
          setPaused(false);
        }}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{ touchAction: 'pan-y' }}
        aria-label="Actualidad y últimas noticias"
      >
        <div className="flex items-center justify-between gap-2 sm:gap-3">
          {/* Left label */}
          <div className="hidden md:inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amberOil shrink-0 pr-2 border-r border-lightBorder dark:border-darkBorder">
            <Newspaper className="h-3.5 w-3.5 shrink-0" />
            <span>{t.home.latest}</span>
          </div>

          {/* Sliding headline viewport */}
          <div className="flex-1 min-w-0 overflow-hidden">
            <div
              key={`${current?.id ?? index}-${index}`}
              className={`${slideAnimClass} flex items-center gap-2 sm:gap-2.5 min-w-0`}
            >
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${sector.cls}`}>
                {sector.label}
              </span>

              {safeUrl ? (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleContentClick}
                  className="flex-1 min-w-0 group flex items-center gap-2 cursor-pointer"
                  draggable={false}
                >
                  <span className="text-xs sm:text-[13px] font-semibold text-lightText dark:text-darkText group-hover:text-amberOil transition-colors line-clamp-2 sm:line-clamp-1">
                    {current?.title_es || current?.title || 'Sin título'}
                  </span>
                  <ExternalLink className="hidden sm:inline-block h-3 w-3 text-lightMuted dark:text-darkMuted group-hover:text-amberOil shrink-0" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={handleContentClick}
                  className="flex-1 min-w-0 text-left text-xs sm:text-[13px] font-semibold text-lightText dark:text-darkText hover:text-amberOil transition-colors line-clamp-2 sm:line-clamp-1"
                >
                  {current?.title_es || current?.title || 'Sin título'}
                </button>
              )}

              <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-lightMuted dark:text-darkMuted whitespace-nowrap shrink-0 tabular-nums">
                <span className="font-medium">{current?.source || 'BarrilAR'}</span>
                {dateLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{dateLabel}</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={() => goTo(1)}
        aria-label={t.home.nextNews}
        className="w-8 h-8 rounded-full shrink-0 border border-lightBorder dark:border-amber-500/25 bg-lightCard dark:bg-zinc-900/80 text-amberOil hover:bg-amberOil/15 hover:border-amberOil/50 transition-colors flex items-center justify-center"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
