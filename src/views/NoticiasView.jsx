import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, ChevronDown, ChevronUp, ExternalLink, Flame, Globe2, Newspaper, Search, X } from 'lucide-react';
import ArgentinaView from './ArgentinaView';
import { formatDateAr, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';

function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

function EditorialNewsGrid({ news = [], emptyLabel }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('Todos');
  const [showAll, setShowAll] = useState(false);

  const safeList = Array.isArray(news) ? news : [];

  const topics = useMemo(() => {
    const set = new Set(safeList.map((n) => n?.topic).filter(Boolean));
    return ['Todos', ...Array.from(set)];
  }, [safeList]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return safeList.filter((n) => {
      if (!n || typeof n !== 'object') return false;
      const okTopic = topicFilter === 'Todos' || n.topic === topicFilter;
      const okQ =
        !q ||
        String(n.title ?? '').toLowerCase().includes(q) ||
        String(n.summary ?? '').toLowerCase().includes(q) ||
        String(n.source ?? '').toLowerCase().includes(q);
      return okTopic && okQ;
    });
  }, [safeList, topicFilter, searchQuery]);

  const visible = showAll ? filtered : filtered.slice(0, 9);

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar noticias..."
            className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard pl-8 pr-7 py-1.5 text-xs focus:outline-none focus:border-amberOil"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-lightMuted dark:text-darkMuted"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {topics.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTopicFilter(t);
                setShowAll(false);
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium border transition-colors ${
                topicFilter === t
                  ? 'bg-amberOil/15 text-amberOil border-amberOil/50'
                  : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-8 text-center text-xs text-lightMuted dark:text-darkMuted">
          {emptyLabel}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((item, idx) => {
            const safeUrl = isSafeUrl(item?.url) ? item.url : null;
            return (
              <article
                key={item?.id ?? `news-${idx}`}
                className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col justify-between gap-4 hover:border-amberOil/50 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold px-2 py-0.5 rounded-full bg-amberOil/15 text-amberOil">
                      {item?.topic || 'Energía'}
                    </span>
                    <span className="text-lightMuted dark:text-darkMuted">
                      {formatDateAr(item?.date)}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-[15px] font-bold leading-snug">
                    {item?.title || 'Sin título'}
                  </h3>

                  <p className="text-xs text-lightMuted dark:text-darkMuted leading-relaxed line-clamp-3">
                    {item?.summary || item?.title || ''}
                  </p>

                  {item?.marketImpact && (
                    <div className="text-[11px] rounded-lg bg-lightBg/70 dark:bg-darkBg/70 border border-lightBorder/60 dark:border-darkBorder/60 px-2.5 py-2">
                      <span className="font-semibold text-amberOil">Impacto: </span>
                      <span className="text-lightMuted dark:text-darkMuted">{item.marketImpact}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-lightBorder/60 dark:border-darkBorder/60">
                  <span className="text-[11px] font-medium text-lightMuted dark:text-darkMuted truncate">
                    {item?.source || 'Fuente externa'}
                  </span>
                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-amberOil hover:text-amberOil-hover"
                    >
                      Leer en {item?.source || 'fuente'}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {filtered.length > 9 && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-medium hover:border-amberOil hover:text-amberOil transition-colors"
          >
            {showAll ? (
              <>
                Ver menos <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Ver más noticias ({filtered.length - 9} restantes) <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}

export default function NoticiasView({
  globalData,
  argentina,
  isDark,
  initialSection = 'argentina',
}) {
  const [section, setSection] = useState(initialSection);

  const safeGlobal = globalData && typeof globalData === 'object' ? globalData : {};
  const allNews = Array.isArray(safeGlobal.news) ? safeGlobal.news : [];
  const argNews = useMemo(
    () => allNews.filter((n) => String(n?.origin || '').toLowerCase() === 'argentina'),
    [allNews]
  );
  const globalNews = useMemo(
    () => allNews.filter((n) => String(n?.origin || 'global').toLowerCase() !== 'argentina'),
    [allNews]
  );

  const topProducers = Array.isArray(safeGlobal.topProducers) ? safeGlobal.topProducers : [];
  const quarterlySD = Array.isArray(safeGlobal.quarterlySupplyDemand) ? safeGlobal.quarterlySupplyDemand : [];
  const calendarList = Array.isArray(safeGlobal.calendar) ? safeGlobal.calendar : [];
  const sd = safeGlobal.supplyDemand && typeof safeGlobal.supplyDemand === 'object' ? safeGlobal.supplyDemand : {};

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const barTooltipProps = getTooltipProps(isDark, true);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amberOil mb-1">
            <Newspaper className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">Centro Editorial & Datos</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Noticias & Análisis</h1>
        </div>

        {/* Sub-tabs */}
        <div className="inline-flex rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-1 self-start">
          <button
            type="button"
            onClick={() => setSection('argentina')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              section === 'argentina'
                ? 'bg-amberOil text-darkBg shadow-sm'
                : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Argentina & Vaca Muerta
          </button>
          <button
            type="button"
            onClick={() => setSection('global')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              section === 'global'
                ? 'bg-amberOil text-darkBg shadow-sm'
                : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            Internacional & Global
          </button>
        </div>
      </div>

      {section === 'argentina' ? (
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-base font-semibold">Noticias de Argentina & Vaca Muerta ({argNews.length})</h2>
            <EditorialNewsGrid
              news={argNews}
              emptyLabel="No hay noticias locales que coincidan con el filtro."
            />
          </div>
          <div className="border-t border-lightBorder dark:border-darkBorder pt-8">
            <ArgentinaView argentina={argentina} isDark={isDark} />
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-base font-semibold">Noticias Internacionales ({globalNews.length})</h2>
            <EditorialNewsGrid
              news={globalNews}
              emptyLabel="No hay noticias internacionales que coincidan con el filtro."
            />
          </div>

          {/* Global Balance KPIs */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Oferta mundial', val: `${formatNumber(sd.globalSupplyMbblD, 1)} MMbbl/d` },
              { label: 'Demanda mundial', val: `${formatNumber(sd.globalDemandMbblD, 1)} MMbbl/d` },
              { label: 'Balance estimado', val: `${Number(sd.balanceMbblD ?? 0) >= 0 ? '+' : ''}${formatNumber(sd.balanceMbblD, 1)} MMbbl/d` },
              { label: 'Participación OPEP', val: `${formatNumber(sd.opecSharePct, 1)}%` },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4"
              >
                <div className="text-[11px] font-medium uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  {kpi.label}
                </div>
                <div className="text-xl font-bold tabular-nums mt-1">{kpi.val}</div>
              </div>
            ))}
          </section>

          {/* Supply vs Demand Quarterly Chart */}
          {quarterlySD.length > 0 && (
            <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
              <h2 className="text-base font-semibold mb-1">Balance Mundial Oferta vs. Demanda</h2>
              <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
                Millones de barriles diarios (MMbbl/d) · Trimestral
              </p>
              <div className="overflow-x-auto">
                <div className="min-w-[600px]">
                  <div className="w-full h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={quarterlySD} barGap={6} margin={{ top: 12, right: 20, left: 4, bottom: 8 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="quarter" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[100, 'auto']} tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                        <Tooltip {...barTooltipProps} formatter={(val, name) => [`${formatNumber(val, 1)} MMbbl/d`, name]} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="supply" name="Oferta" fill="#D4A14E" maxBarSize={28} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="demand" name="Demanda" fill="#10B981" maxBarSize={28} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Top 12 Producers + Calendar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
              <div>
                <h2 className="text-base font-semibold">Top 12 productores mundiales & reservas</h2>
                <p className="text-xs text-lightMuted dark:text-darkMuted">
                  Millones de barriles diarios (MMbbl/d) · Argentina destacada en ámbar
                </p>
              </div>
              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topProducers} layout="vertical" margin={{ top: 5, right: 20, left: 16, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis type="number" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="country" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={108} />
                    <Tooltip {...barTooltipProps} formatter={(val) => [`${formatNumber(val, 2)} MMbbl/d`, 'Producción']} />
                    <Bar dataKey="mbblD" maxBarSize={20} radius={[0, 4, 4, 0]}>
                      {topProducers.map((entry, idx) => (
                        <Cell key={entry?.country ?? idx} fill={entry?.highlight ? '#D4A14E' : isDark ? '#475569' : '#64748B'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                      <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">País</th>
                      <th className="text-right py-2 px-2 font-medium">Prod.</th>
                      <th className="text-right py-2 px-2 font-medium">Consumo</th>
                      <th className="text-right py-2 px-2 font-medium">Export.</th>
                      <th className="text-right py-2 px-2 font-medium">Reservas (Gbbl)</th>
                      <th className="text-right py-2 px-2 font-medium">R/P (años)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topProducers.map((p, idx) => (
                      <tr key={p?.country ?? idx} className={`border-b border-lightBorder/60 dark:border-darkBorder/60 ${p?.highlight ? 'bg-amberOil/10' : ''}`}>
                        <td className={`sticky left-0 py-2 px-2 font-semibold whitespace-nowrap ${p?.highlight ? 'bg-amberOil/10 text-amberOil' : 'bg-lightCard dark:bg-darkCard'}`}>
                          {p?.country ?? '—'}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.mbblD, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.consumptionMbblD, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.exportMbblD, 2)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.reservesGbbl, 1)}</td>
                        <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.rpYears, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="h-4 w-4 text-amberOil" />
                <h2 className="text-base font-semibold">Calendario energético</h2>
              </div>
              <div className="space-y-2.5">
                {calendarList.map((ev, idx) => (
                  <div
                    key={`${ev?.date ?? idx}-${ev?.event ?? idx}`}
                    className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold text-amberOil">
                        {formatDateAr(ev?.date)}
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                        {ev?.category ?? 'General'}
                      </span>
                    </div>
                    <p className="text-xs font-medium leading-snug">{ev?.event ?? '—'}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
