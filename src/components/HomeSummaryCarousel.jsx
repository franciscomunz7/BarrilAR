import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Briefcase, Building2, ChevronLeft, ChevronRight, ExternalLink, GraduationCap, MapPin, Newspaper } from 'lucide-react';
import { FORMACION_DATA } from '../data/formacion';
import { formatNewsDateAr, sortNewsDesc } from '../utils/format';

const SLIDE_INTERVAL_MS = 6500;
const SWIPE_THRESHOLD_PX = 40;

function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export default function HomeSummaryCarousel({ news = [], onNavigate }) {
  const [jobs, setJobs] = useState([]);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState('next');
  const [paused, setPaused] = useState(false);

  const pointerStartXRef = useRef(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    let active = true;
    fetch('./data/jobs.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && Array.isArray(data?.jobs)) {
          const sorted = [...data.jobs].sort(
            (a, b) => (new Date(b?.publishedAt || 0).getTime() || 0) - (new Date(a?.publishedAt || 0).getTime() || 0)
          );
          setJobs(sorted);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const slides = useMemo(() => {
    const out = [];

    // Slide 1: Noticias
    const topNews = sortNewsDesc(Array.isArray(news) ? news : []).slice(0, 3);
    if (topNews.length > 0) {
      out.push({
        id: 'noticias',
        title: 'Noticias',
        icon: Newspaper,
        onSeeAll: () => onNavigate('global'),
        cards: topNews.map((n, idx) => ({
          key: n?.id ?? `n-${idx}`,
          title: n?.title_es || n?.title || 'Sin título',
          meta: n?.source || 'Fuente',
          sub: formatNewsDateAr(n?.publishedAt || n?.date),
          badge: n?.origin || 'Global',
          href: isSafeUrl(n?.url) ? n.url : null,
          onClick: !isSafeUrl(n?.url) ? () => onNavigate('global') : null,
        })),
      });
    }

    // Slide 2: Vacantes en Argentina
    const arJobs = jobs.filter((j) => j?.region === 'Argentina').slice(0, 3);
    if (arJobs.length > 0) {
      out.push({
        id: 'vacantes-ar',
        title: 'Vacantes en Argentina',
        icon: Briefcase,
        onSeeAll: () => onNavigate('jobs'),
        cards: arJobs.map((j, idx) => ({
          key: j?.id ?? `ar-${idx}`,
          title: j?.title || 'Sin título',
          meta: j?.company || 'Empresa',
          sub: j?.location || 'Argentina',
          badge: j?.sector || 'Energía',
          href: null,
          onClick: () => onNavigate('jobs'),
        })),
      });
    }

    // Slide 3: Vacantes en el mundo
    const globalJobs = jobs.filter((j) => j?.region && j.region !== 'Argentina').slice(0, 3);
    if (globalJobs.length > 0) {
      out.push({
        id: 'vacantes-global',
        title: 'Vacantes en el mundo',
        icon: Briefcase,
        onSeeAll: () => onNavigate('jobs'),
        cards: globalJobs.map((j, idx) => ({
          key: j?.id ?? `gl-${idx}`,
          title: j?.title || 'Sin título',
          meta: j?.company || 'Empresa',
          sub: j?.location || j?.country || 'Global',
          badge: j?.region || 'Global',
          href: null,
          onClick: () => onNavigate('jobs'),
        })),
      });
    }

    // Slide 4: Formación y carreras
    const eduItems = (Array.isArray(FORMACION_DATA) ? FORMACION_DATA : []).slice(0, 3);
    if (eduItems.length > 0) {
      out.push({
        id: 'formacion',
        title: 'Formación y carreras',
        icon: GraduationCap,
        onSeeAll: () => onNavigate('jobs', 'formacion'),
        cards: eduItems.map((e) => ({
          key: e.id,
          title: `${e.institucion} · ${e.nombre}`,
          meta: e.tipo,
          sub: e.pais,
          badge: e.modalidad,
          href: null,
          onClick: () => onNavigate('jobs', 'formacion'),
        })),
      });
    }

    return out;
  }, [news, jobs, onNavigate]);

  const total = slides.length;

  const goTo = useCallback(
    (delta) => {
      if (total <= 1) return;
      setDirection(delta >= 0 ? 'next' : 'prev');
      setIndex((prev) => (prev + delta + total) % total);
    },
    [total]
  );

  useEffect(() => {
    if (index >= total && total > 0) setIndex(0);
  }, [index, total]);

  useEffect(() => {
    if (paused || total <= 1) return undefined;
    const id = window.setInterval(() => {
      goTo(1);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, total, goTo]);

  if (total === 0) return null;

  const current = slides[index] || slides[0];
  const Icon = current.icon;
  const slideAnimClass = direction === 'next' ? 'news-slide-from-right' : 'news-slide-from-left';

  const handlePointerDown = (e) => {
    if (e.target.closest('button, a')) return;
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

  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 w-full">
      <button
        type="button"
        onClick={() => goTo(-1)}
        aria-label="Bloque anterior"
        className="w-8 h-8 rounded-full shrink-0 border border-lightBorder dark:border-amber-500/25 bg-lightCard dark:bg-zinc-900/80 text-amberOil hover:bg-amberOil/15 hover:border-amberOil/50 transition-colors flex items-center justify-center"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <section
        className="flex-1 min-w-0 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-3.5 sm:p-4 select-none"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          pointerStartXRef.current = null;
          setPaused(false);
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{ touchAction: 'pan-y' }}
      >
        {/* Minimalist header */}
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-amberOil shrink-0" />
            <h2 className="text-sm sm:text-base font-semibold">{current.title}</h2>
          </div>
          <button
            type="button"
            onClick={current.onSeeAll}
            className="text-xs font-semibold text-amberOil hover:text-amberOil-hover whitespace-nowrap"
          >
            Ver todo →
          </button>
        </div>

        {/* 3 compact cards */}
        <div className="overflow-hidden">
          <div
            key={current.id}
            className={`${slideAnimClass} grid grid-cols-1 md:grid-cols-3 gap-2.5`}
          >
            {current.cards.map((card) => {
              const inner = (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-semibold px-1.5 py-0.5 rounded-full bg-amberOil/15 text-amberOil truncate">
                        {card.badge}
                      </span>
                      <span className="text-lightMuted dark:text-darkMuted tabular-nums truncate">
                        {card.sub}
                      </span>
                    </div>
                    <h3 className="text-xs font-semibold leading-snug line-clamp-2 text-lightText dark:text-darkText group-hover:text-amberOil transition-colors">
                      {card.title}
                    </h3>
                  </div>
                  <div className="mt-auto pt-1.5 border-t border-lightBorder/60 dark:border-darkBorder/60 flex items-center justify-between gap-2 text-[11px] text-lightMuted dark:text-darkMuted">
                    <span className="inline-flex items-center gap-1 truncate">
                      {current.id.startsWith('vacantes') ? (
                        <Building2 className="h-3 w-3 text-amberOil shrink-0" />
                      ) : current.id === 'formacion' ? (
                        <MapPin className="h-3 w-3 text-amberOil shrink-0" />
                      ) : null}
                      <span className="truncate">{card.meta}</span>
                    </span>
                    {card.href && <ExternalLink className="h-3 w-3 text-amberOil shrink-0" />}
                  </div>
                </>
              );

              if (card.href) {
                return (
                  <a
                    key={card.key}
                    href={card.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    className="group rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 hover:border-amberOil/60 p-3 flex flex-col h-full gap-1.5 transition-colors"
                  >
                    {inner}
                  </a>
                );
              }

              return (
                <button
                  key={card.key}
                  type="button"
                  onClick={card.onClick}
                  className="group text-left rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 hover:border-amberOil/60 p-3 flex flex-col h-full gap-1.5 transition-colors"
                >
                  {inner}
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimalist indicator dots */}
        {total > 1 && (
          <div className="flex items-center justify-center gap-1.5 mt-2.5">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setDirection(i >= index ? 'next' : 'prev');
                  setIndex(i);
                }}
                aria-label={`Ver ${s.title}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === index
                    ? 'w-5 bg-amberOil'
                    : 'w-1.5 bg-lightBorder dark:bg-darkBorder hover:bg-amberOil/50'
                }`}
              />
            ))}
          </div>
        )}
      </section>

      <button
        type="button"
        onClick={() => goTo(1)}
        aria-label="Siguiente bloque"
        className="w-8 h-8 rounded-full shrink-0 border border-lightBorder dark:border-amber-500/25 bg-lightCard dark:bg-zinc-900/80 text-amberOil hover:bg-amberOil/15 hover:border-amberOil/50 transition-colors flex items-center justify-center"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
