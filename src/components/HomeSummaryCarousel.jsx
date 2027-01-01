import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Briefcase, Building2, ExternalLink, Flame, GraduationCap, MapPin, Route } from 'lucide-react';
import { FORMACION_DATA } from '../data/formacion';
import CompanyLogo from './CompanyLogo';

const SLIDE_INTERVAL_MS = 6500;
const SWIPE_THRESHOLD_PX = 40;

const OPERATOR_TICKERS = {
  YPF: 'YPF',
  'Vista Energy': 'VIST',
  'Pan American Energy': 'PAE',
  'Pampa Energía': 'PAMP',
  Tecpetrol: 'TECP',
  Pluspetrol: 'PLUS',
  Shell: 'SHEL',
  TotalEnergies: 'TTE',
  Chevron: 'CVX',
};

export default function HomeSummaryCarousel({ argentina, onNavigate }) {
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
            (a, b) =>
              (new Date(b?.publishedAt || 0).getTime() || 0) -
              (new Date(a?.publishedAt || 0).getTime() || 0)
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

    // 1. Vacantes en Argentina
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
          externalUrl: j?.url || null,
          onClick: () => onNavigate('jobs', { region: 'Argentina', query: j?.title || '' }),
        })),
      });
    }

    // 2. Vacantes en el mundo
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
          externalUrl: j?.url || null,
          onClick: () => onNavigate('jobs', { region: j?.region || 'Todas', query: j?.title || '' }),
        })),
      });
    }

    // 3. Formación y carreras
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
          onClick: () => onNavigate('jobs', 'formacion'),
        })),
      });
    }

    // 4. Operadoras de Vaca Muerta (Top 3)
    const ops = Array.isArray(argentina?.operators)
      ? [...argentina.operators].sort((a, b) => (b?.oilKbblD || 0) - (a?.oilKbblD || 0)).slice(0, 3)
      : [];
    if (ops.length > 0) {
      out.push({
        id: 'operadoras-vm',
        title: 'Operadoras de Vaca Muerta (Top 3)',
        icon: Flame,
        onSeeAll: () => onNavigate('vaca-muerta', 'ranking-operadoras'),
        cards: ops.map((op, idx) => ({
          key: op.name,
          title: op.name,
          logoTicker: OPERATOR_TICKERS[op.name] || op.name.slice(0, 4).toUpperCase(),
          meta: `${op.oilKbblD} kbbl/d`,
          sub: `${op.sharePct}% share`,
          badge: `#${idx + 1}`,
          onClick: () => onNavigate('vaca-muerta', 'ranking-operadoras'),
        })),
      });
    }

    // 5. Infraestructura y oleoductos
    const infra = Array.isArray(argentina?.infrastructure)
      ? argentina.infrastructure.slice(0, 3)
      : [];
    if (infra.length > 0) {
      out.push({
        id: 'infraestructura',
        title: 'Infraestructura y oleoductos',
        icon: Route,
        onSeeAll: () => onNavigate('vaca-muerta'),
        cards: infra.map((item) => ({
          key: item.name,
          title: item.name,
          meta: item.capacityProjected ? `${item.capacityCurrent} → ${item.capacityProjected}` : item.capacityCurrent,
          sub: item.type || 'Obra',
          badge: item.status || 'En curso',
          onClick: () => onNavigate('vaca-muerta'),
        })),
      });
    }

    return out;
  }, [jobs, argentina, onNavigate]);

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

  const handleCardClick = (e, onClick) => {
    if (didDragRef.current) {
      e.preventDefault();
      didDragRef.current = false;
      return;
    }
    if (onClick) onClick();
  };

  return (
    <section
      className="w-full rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-3.5 sm:p-4 select-none cursor-grab active:cursor-grabbing"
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
          {current.cards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={(e) => handleCardClick(e, card.onClick)}
              className="group text-left rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 hover:border-amberOil/60 p-3 flex flex-col h-full gap-1.5 transition-colors"
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-semibold px-1.5 py-0.5 rounded-full bg-amberOil/15 text-amberOil truncate">
                    {card.badge}
                  </span>
                  <span className="text-lightMuted dark:text-darkMuted tabular-nums truncate">
                    {card.sub}
                  </span>
                </div>
                <div className="flex items-center gap-2 min-w-0">
                  {card.logoTicker && (
                    <CompanyLogo ticker={card.logoTicker} name={card.title} size="sm" />
                  )}
                  <h3 className="text-xs font-semibold leading-snug line-clamp-2 text-lightText dark:text-darkText group-hover:text-amberOil transition-colors">
                    {card.title}
                  </h3>
                </div>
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
                {card.externalUrl && (
                  <a
                    href={card.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => {
                      if (didDragRef.current) {
                        e.preventDefault();
                        return;
                      }
                      e.stopPropagation();
                    }}
                    aria-label={`Abrir ${card.title} en pestaña nueva`}
                    className="shrink-0 text-lightMuted dark:text-darkMuted hover:text-amberOil transition-colors p-0.5"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </button>
          ))}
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
  );
}
