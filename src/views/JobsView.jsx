import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Building2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Globe,
  Handshake,
  Info,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import CompanyLogo from '../components/CompanyLogo';
import FormacionSection from '../components/FormacionSection';
import { useLanguage } from '../i18n/LanguageContext';

const JOBS_BATCH = 6;
const PORTALS_BATCH = 4;

const REGIONS = ['Todas', 'Argentina', 'Brasil', 'EE. UU.', 'Europa', 'Global / Otros'];
const SECTORS = ['Todos', 'Petróleo y Gas', 'Litio', 'Cobre', 'Oro / Minería', 'Energía / Otros'];
const MODALITIES = ['Todas', 'Remoto', 'Híbrido', 'Presencial'];

const TENDER_PORTALS = [
  { key: 'ypf', url: 'https://proveedores.ypf.com/' },
  { key: 'enarsa', url: 'https://www.energia-argentina.com.ar/concursos-licitaciones-publicas/' },
  { key: 'comprar', url: 'https://comprar.gob.ar/' },
  { key: 'pampa', url: 'https://pampa.com/proveedores/' },
  { key: 'neuquen', url: 'https://hidrocarburos.energianeuquen.gob.ar/' },
  { key: 'gyp', url: 'https://www.gypnqn.com.ar/' },
];

const OFFICIAL_PORTALS_AR = [
  {
    ticker: 'YPF',
    name: 'YPF · Oportunidades activas',
    badge: 'Argentina',
    focus: 'Upstream, Gas, Infraestructura / Vaca Muerta, AESA y Áreas Corporativas',
    url: 'https://oportunidades.ypf.com/',
  },
  {
    ticker: 'YPF',
    name: 'YPF · Programas y Jóvenes Talentos',
    badge: 'Argentina',
    focus: 'Jóvenes Profesionales, Pasantías, Ingenierías y Tecnología',
    url: 'https://trabajar.ypf.com/',
  },
  {
    ticker: 'VIST',
    name: 'Vista Energy',
    badge: 'Argentina',
    focus: 'Vaca Muerta · Shale Oil',
    url: 'https://www.vistaenergy.com/nuestra-gente',
  },
  {
    ticker: 'PAE',
    name: 'Pan American Energy',
    badge: 'Argentina',
    focus: 'Vaca Muerta · Petróleo y Gas',
    url: 'https://app.jobconvo.com/es/careers/pan-american-energy/363186bd-6b5e-4ef5-ac8b-0918e37eb43f/',
  },
  {
    ticker: 'PAMP',
    name: 'Pampa Energía',
    badge: 'Argentina',
    focus: 'Gas, Petróleo y Energía Eléctrica',
    url: 'https://pampa.com/personas/',
  },
  {
    ticker: 'TECP',
    name: 'Tecpetrol',
    badge: 'Argentina',
    focus: 'Vaca Muerta · Fortín de Piedra',
    url: 'https://www.tecpetrol.com/es/carreras',
  },
  {
    ticker: 'PLUS',
    name: 'Pluspetrol',
    badge: 'Argentina',
    focus: 'Vaca Muerta y Lítica Resources',
    url: 'https://www.careers.pluspetrol.net/',
  },
  {
    ticker: 'SHEL',
    name: 'Shell Argentina',
    badge: 'Argentina',
    focus: 'Estaciones de servicio, Upstream y Downstream',
    url: 'https://www.shell.com.ar/oportunidades-laborales-shell-argentina.html',
  },
  {
    ticker: 'PAE',
    name: 'AXION energy',
    badge: 'Argentina',
    focus: 'Entrar en "Quiénes somos" → "Trabajá con nosotros" (portal oficial junto a Pan American Energy)',
    url: 'https://www.axionenergy.com/',
  },
  {
    ticker: 'CVX',
    name: 'Chevron Argentina',
    badge: 'Argentina',
    focus: 'Upstream en Neuquén y Servicios Compartidos en Buenos Aires',
    url: 'https://careers.chevron.com/argentina',
  },
  {
    ticker: 'RIO',
    name: 'Rio Tinto (Litio)',
    badge: 'Argentina',
    focus: 'Litio · Rincón, Fénix, Olaroz, Sal de Vida',
    url: 'https://jobs.riotinto.com/campaign/argentina-te-damos-la-bienvenida-a-un-mundo-de-oportunidades/',
  },
  {
    ticker: 'GOLD',
    name: 'Barrick / Veladero',
    badge: 'Argentina',
    focus: 'Oro · San Juan',
    url: 'https://www.barrick.com/Spanish/unete/default.aspx',
  },
];

const OFFICIAL_PORTALS_GLOBAL = [
  {
    ticker: 'PUMA',
    name: 'Puma Energy',
    badge: 'Global / LatAm',
    focus: 'Red global de combustibles, terminales y retail',
    url: 'https://pumaenergy.com/es/careers/',
  },
  {
    ticker: 'PBR',
    name: 'Petrobras (Brasil)',
    badge: 'Brasil',
    focus: 'Concursos, pasantías y programas oficiales',
    url: 'https://petrobras.com.br/quem-somos/carreiras',
  },
  {
    ticker: 'CVX',
    name: 'Chevron Global',
    badge: 'Global',
    focus: 'Oportunidades globales en Upstream, Downstream y Tecnología',
    url: 'https://careers.chevron.com/find-a-job',
  },
  {
    ticker: 'XOM',
    name: 'ExxonMobil',
    badge: 'Global',
    focus: 'Energía, Petroquímica, Ingeniería y Áreas Corporativas',
    url: 'https://jobs.exxonmobil.com/',
  },
  {
    ticker: 'VALE',
    name: 'Vale (Minería / Metales)',
    badge: 'Brasil / Global',
    focus: 'Hierro, Cobre, Níquel y operaciones mineras globales',
    url: 'https://vale.com/pt/oportunidades-de-carreiras',
  },
];

function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function formatArtDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatJobDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return d.toLocaleDateString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

function getSectorBadgeClass(sector) {
  if (sector === 'Litio') return 'bg-violet-500/15 text-violet-700 dark:text-violet-300';
  if (sector === 'Cobre') return 'bg-orange-500/15 text-orange-700 dark:text-orange-300';
  if (sector === 'Oro / Minería') return 'bg-amberOil/15 text-amberOil';
  if (sector === 'Petróleo y Gas') return 'bg-sky-500/15 text-sky-700 dark:text-sky-300';
  return 'bg-slate-500/15 text-lightMuted dark:text-darkMuted';
}

export default function JobsView({ initialFilter = null, onConsumeInitialFilter }) {
  const { t } = useLanguage();
  const [payload, setPayload] = useState({ lastUpdated: null, sources: [], hasAdzuna: false, jobs: [] });
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState('Todas');
  const [sectorFilter, setSectorFilter] = useState('Todos');
  const [modalityFilter, setModalityFilter] = useState('Todas');
  const [sortOrder, setSortOrder] = useState('desc');
  const [visibleCount, setVisibleCount] = useState(JOBS_BATCH);
  const [visiblePortalsCount, setVisiblePortalsCount] = useState(PORTALS_BATCH);

  useEffect(() => {
    if (!initialFilter) return;
    if (initialFilter.region) setRegionFilter(initialFilter.region);
    if (typeof initialFilter.query === 'string') setQuery(initialFilter.query);
    setSectorFilter('Todos');
    setModalityFilter('Todas');
    onConsumeInitialFilter?.();
  }, [initialFilter, onConsumeInitialFilter]);

  useEffect(() => {
    let cancelled = false;
    const url = `./data/jobs.json?t=${Date.now()}`;
    fetch(url, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data || typeof data !== 'object') return;
        setPayload({
          lastUpdated: data.lastUpdated || null,
          sources: Array.isArray(data.sources) ? data.sources : [],
          hasAdzuna: Boolean(data.hasAdzuna),
          jobs: Array.isArray(data.jobs) ? data.jobs : [],
        });
      })
      .catch(() => {
        // Keep clean empty payload on network error
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const arr = (payload.jobs || []).filter((j) => {
      if (!j || typeof j !== 'object') return false;
      if (regionFilter !== 'Todas' && j.region !== regionFilter) return false;
      if (sectorFilter !== 'Todos' && j.sector !== sectorFilter) return false;
      if (modalityFilter !== 'Todas' && j.modality !== modalityFilter) return false;
      if (q) {
        const hay = `${j.title ?? ''} ${j.company ?? ''} ${j.location ?? ''} ${j.country ?? ''} ${j.sector ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    arr.sort((a, b) => {
      const ta = new Date(a?.publishedAt || 0).getTime() || 0;
      const tb = new Date(b?.publishedAt || 0).getTime() || 0;
      return sortOrder === 'desc' ? tb - ta : ta - tb;
    });
    return arr;
  }, [payload.jobs, query, regionFilter, sectorFilter, modalityFilter, sortOrder]);

  const visibleJobs = filtered.slice(0, visibleCount);
  const remaining = Math.max(0, filtered.length - visibleCount);

  const resetPagination = () => setVisibleCount(JOBS_BATCH);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.jobs.title}</h1>
          <p className="text-sm text-lightMuted dark:text-darkMuted mt-1">{t.jobs.subtitle}</p>
        </div>
        {payload.lastUpdated && (
          <p className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums shrink-0">
            {t.jobs.lastUpdated}: {formatArtDateTime(payload.lastUpdated)} (ART)
          </p>
        )}
      </div>

      {/* Filters bar */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {/* Search */}
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                resetPagination();
              }}
              placeholder={t.jobs.searchPlaceholder}
              className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-8 pr-7 py-2 text-xs focus:outline-none focus:border-amberOil"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  resetPagination();
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-lightMuted dark:text-darkMuted"
                aria-label={t.common.clear}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Region */}
          <select
            value={regionFilter}
            onChange={(e) => {
              setRegionFilter(e.target.value);
              resetPagination();
            }}
            aria-label={t.jobs.regionLabel}
            className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r === 'Todas' ? `${t.jobs.regionLabel}: ${t.common.allFem}` : r}
              </option>
            ))}
          </select>

          {/* Sector */}
          <select
            value={sectorFilter}
            onChange={(e) => {
              setSectorFilter(e.target.value);
              resetPagination();
            }}
            aria-label={t.jobs.sectorLabel}
            className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
          >
            {SECTORS.map((s) => (
              <option key={s} value={s}>
                {s === 'Todos' ? `${t.jobs.sectorLabel}: ${t.common.all}` : s}
              </option>
            ))}
          </select>

          {/* Modality */}
          <select
            value={modalityFilter}
            onChange={(e) => {
              setModalityFilter(e.target.value);
              resetPagination();
            }}
            aria-label={t.jobs.modalityLabel}
            className="rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-medium focus:outline-none focus:border-amberOil cursor-pointer"
          >
            {MODALITIES.map((m) => (
              <option key={m} value={m}>
                {m === 'Todas' ? `${t.jobs.modalityLabel}: ${t.common.allFem}` : m}
              </option>
            ))}
          </select>

          {/* Sort order */}
          <button
            type="button"
            onClick={() => {
              setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'));
              resetPagination();
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors whitespace-nowrap"
          >
            <ArrowUpDown className="h-3.5 w-3.5 text-amberOil shrink-0" />
            {sortOrder === 'desc' ? t.noticias.newestFirst : t.noticias.oldestFirst}
          </button>
        </div>
      </section>

      {/* Jobs feed */}
      {loading ? (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-8 text-center text-xs text-lightMuted dark:text-darkMuted">
          {t.jobs.loading}
        </div>
      ) : visibleJobs.length === 0 ? (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-8 text-center space-y-2">
          <p className="text-sm font-semibold">{t.jobs.emptyTitle}</p>
          <p className="text-xs text-lightMuted dark:text-darkMuted max-w-xl mx-auto">
            {t.jobs.emptySub}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-xs text-lightMuted dark:text-darkMuted">
            {filtered.length} {t.jobs.resultsCount}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {visibleJobs.map((job, idx) => {
              const safeUrl = isSafeUrl(job?.url) ? job.url : null;
              return (
                <article
                  key={job?.id ?? `job-${idx}`}
                  className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-3.5 sm:p-4 flex flex-col h-full gap-2 hover:border-amberOil/50 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                      <span className={`rounded-full px-2 py-0.5 ${getSectorBadgeClass(job?.sector)}`}>
                        {job?.sector || 'Energía / Otros'}
                      </span>
                      {job?.modality &&
                        !/^no especificad[ao]$/i.test(String(job.modality).trim()) && (
                          <span className="rounded-full px-2 py-0.5 bg-slate-500/15 text-lightMuted dark:text-darkMuted">
                            {job.modality}
                          </span>
                        )}
                      <span className="rounded-full px-2 py-0.5 border border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                        {job?.source || 'Fuente externa'}
                      </span>
                    </div>

                    <h2 className="text-sm font-bold leading-snug">
                      {job?.title || 'Sin título'}
                    </h2>

                    <div className="space-y-1 text-xs text-lightMuted dark:text-darkMuted">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-amberOil" />
                        <span className="truncate font-medium text-lightText dark:text-darkText">
                          {job?.company || 'Empresa'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">
                          {job?.location || job?.country || 'Global'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 border-t border-lightBorder/60 dark:border-darkBorder/60">
                    <span className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums">
                      {formatJobDate(job?.publishedAt)}
                    </span>
                    {safeUrl && (
                      <a
                        href={safeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amberOil hover:bg-amberOil-hover text-darkBg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        {t.jobs.applyBtn}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {filtered.length > JOBS_BATCH && (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
              {remaining > 0 && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => Math.min(filtered.length, prev + JOBS_BATCH))}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors"
                >
                  {t.common.showMore} (+{Math.min(JOBS_BATCH, remaining)} · {remaining} {t.common.remaining}) <ChevronDown className="h-3.5 w-3.5" />
                </button>
              )}
              {visibleCount > JOBS_BATCH && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(JOBS_BATCH)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-medium text-lightMuted dark:text-darkMuted hover:border-amberOil hover:text-amberOil transition-colors"
                >
                  {t.common.showLess} <ChevronUp className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Official Career Portals */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 sm:p-5 space-y-4">
        <div className="flex items-start gap-2.5">
          <Globe className="h-4 w-4 text-amberOil shrink-0 mt-1" />
          <div>
            <h2 className="text-base font-semibold">{t.jobs.portalsTitle}</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">{t.jobs.portalsSub}</p>
          </div>
        </div>

        {(() => {
          const allPortals = [...OFFICIAL_PORTALS_AR, ...OFFICIAL_PORTALS_GLOBAL];
          const visiblePortals = allPortals.slice(0, visiblePortalsCount);
          const remainingPortals = Math.max(0, allPortals.length - visiblePortalsCount);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {visiblePortals.map((portal) => (
                  <a
                    key={portal.name}
                    href={portal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 hover:border-amberOil/60 p-3.5 sm:p-4 flex flex-col h-full gap-2 transition-colors group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <CompanyLogo ticker={portal.ticker} name={portal.name} size="sm" />
                        <div className="min-w-0 space-y-1">
                          <div className="text-sm font-bold leading-snug group-hover:text-amberOil transition-colors">
                            {portal.name}
                          </div>
                          <span className="inline-block rounded-full border border-lightBorder dark:border-darkBorder px-2 py-0.5 text-[10px] font-medium text-lightMuted dark:text-darkMuted">
                            {portal.badge}
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted group-hover:text-amberOil shrink-0 mt-0.5" />
                    </div>
                    <p className="text-xs text-lightMuted dark:text-darkMuted leading-snug mt-auto">
                      {portal.focus}
                    </p>
                  </a>
                ))}
              </div>

              {allPortals.length > PORTALS_BATCH && (
                <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
                  {remainingPortals > 0 && (
                    <button
                      type="button"
                      onClick={() => setVisiblePortalsCount(allPortals.length)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-4 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors no-underline"
                    >
                      {t.common.showMore} ({remainingPortals} {t.common.remaining}) <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {visiblePortalsCount > PORTALS_BATCH && (
                    <button
                      type="button"
                      onClick={() => setVisiblePortalsCount(PORTALS_BATCH)}
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-4 py-2 text-xs font-medium text-lightMuted dark:text-darkMuted hover:border-amberOil hover:text-amberOil transition-colors no-underline"
                    >
                      {t.common.showLess} <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Formacion & Capacitacion */}
      <FormacionSection />

      {/* Tenders & Suppliers */}
      <section id="licitaciones-proveedores" className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 sm:p-5 space-y-4 scroll-mt-24">
        <div className="flex items-start gap-2.5">
          <Handshake className="h-4 w-4 text-amberOil shrink-0 mt-1" />
          <div>
            <h2 className="text-base font-semibold">{t.jobs.tendersTitle}</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">{t.jobs.tendersSub}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TENDER_PORTALS.map((portal) => {
            const item = t.jobs.tendersItems[portal.key];
            return (
              <a
                key={portal.key}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 hover:border-amberOil/60 p-3.5 sm:p-4 flex flex-col h-full gap-2 transition-colors group"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 text-amberOil shrink-0 mt-0.5" />
                    <div className="min-w-0 space-y-1">
                      <div className="text-sm font-bold leading-snug group-hover:text-amberOil transition-colors">
                        {item.title}
                      </div>
                      <span className="inline-block rounded-full border border-lightBorder dark:border-darkBorder px-2 py-0.5 text-[10px] font-medium text-lightMuted dark:text-darkMuted">
                        {item.badge}
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted group-hover:text-amberOil shrink-0 mt-0.5" />
                </div>
                <p className="text-xs text-lightMuted dark:text-darkMuted leading-snug mt-auto">
                  {item.description}
                </p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Independent Disclosure Notice */}
      <div className="rounded-xl border border-lightBorder/70 dark:border-darkBorder/70 bg-lightBg/50 dark:bg-darkBg/50 px-4 py-3 flex items-start gap-2.5 text-[11px] text-lightMuted dark:text-darkMuted">
        <Info className="h-3.5 w-3.5 text-amberOil shrink-0 mt-0.5" />
        <p>
          {t.jobs.disclaimer}{' '}
          <a
            href="https://www.adzuna.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amberOil hover:underline font-medium"
          >
            Adzuna
          </a>
          .
        </p>
      </div>
    </div>
  );
}
