import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe2,
  Newspaper,
  Search,
  X,
} from 'lucide-react';
import { formatDateAr, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';

const ORIGIN_FILTERS = ['Todas', 'Argentina', 'Global'];

function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export default function GlobalView({ globalData, isDark }) {
  const [topicFilter, setTopicFilter] = useState('Todos');
  const [originFilter, setOriginFilter] = useState('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [newsViewMode, setNewsViewMode] = useState('cards'); // cards | list
  const [expandedNewsId, setExpandedNewsId] = useState(null);

  const safeData = globalData && typeof globalData === 'object' ? globalData : {};
  const newsList = Array.isArray(safeData.news) ? safeData.news : [];
  const topProducers = Array.isArray(safeData.topProducers) ? safeData.topProducers : [];
  const calendarList = Array.isArray(safeData.calendar) ? safeData.calendar : [];
  const sd = safeData.supplyDemand && typeof safeData.supplyDemand === 'object' ? safeData.supplyDemand : {};
  const tradeFlows = safeData.tradeFlows && typeof safeData.tradeFlows === 'object' ? safeData.tradeFlows : null;
  const exporters = Array.isArray(tradeFlows?.exporters) ? tradeFlows.exporters : [];
  const importers = Array.isArray(tradeFlows?.importers) ? tradeFlows.importers : [];

  const topics = useMemo(() => {
    const unique = new Set(newsList.map((n) => n?.topic).filter(Boolean));
    return ['Todos', ...Array.from(unique)];
  }, [newsList]);

  const filteredNews = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return newsList.filter((n) => {
      if (!n || typeof n !== 'object') return false;
      const okTopic = topicFilter === 'Todos' || n.topic === topicFilter;
      const okOrigin = originFilter === 'Todas' || (n.origin || 'Global') === originFilter;
      const okSearch =
        !q ||
        String(n.title ?? '').toLowerCase().includes(q) ||
        String(n.summary ?? '').toLowerCase().includes(q) ||
        String(n.source ?? '').toLowerCase().includes(q);
      return okTopic && okOrigin && okSearch;
    });
  }, [newsList, topicFilter, originFilter, searchQuery]);

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const barTooltipProps = getTooltipProps(isDark, true);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Global, Noticias & Balance</h1>
        <p className="text-sm text-lightMuted dark:text-darkMuted">
          Balance mundial de petróleo, principales productores y noticias con enlaces directos al medio original
        </p>
      </div>

      {/* Supply vs Demand strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Oferta mundial', val: `${formatNumber(sd.globalSupplyMbblD, 1)} MMbbl/d` },
          { label: 'Demanda mundial', val: `${formatNumber(sd.globalDemandMbblD, 1)} MMbbl/d` },
          {
            label: 'Balance estimado',
            val: `${Number(sd.balanceMbblD ?? 0) >= 0 ? '+' : ''}${formatNumber(sd.balanceMbblD, 1)} MMbbl/d`,
          },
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

      {/* Expandable News Feed */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-amberOil" />
              <h2 className="text-base font-semibold">Noticias y análisis</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
                {ORIGIN_FILTERS.map((orig) => (
                  <button
                    key={orig}
                    type="button"
                    onClick={() => setOriginFilter(orig)}
                    className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                      originFilter === orig
                        ? 'bg-amberOil text-darkBg'
                        : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                    }`}
                  >
                    {orig}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
                <button
                  type="button"
                  onClick={() => setNewsViewMode('cards')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    newsViewMode === 'cards'
                      ? 'bg-lightCard dark:bg-darkCard text-lightText dark:text-darkText shadow-sm'
                      : 'text-lightMuted dark:text-darkMuted'
                  }`}
                >
                  Tarjetas
                </button>
                <button
                  type="button"
                  onClick={() => setNewsViewMode('list')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                    newsViewMode === 'list'
                      ? 'bg-lightCard dark:bg-darkCard text-lightText dark:text-darkText shadow-sm'
                      : 'text-lightMuted dark:text-darkMuted'
                  }`}
                >
                  Lista
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 max-w-xs">
              <Search className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por palabra clave..."
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-8 pr-7 py-1.5 text-xs focus:outline-none focus:border-amberOil"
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
                  onClick={() => setTopicFilter(t)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                    topicFilter === t
                      ? 'bg-amberOil/15 text-amberOil border-amberOil/50'
                      : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {filteredNews.length === 0 ? (
            <p className="text-xs text-lightMuted dark:text-darkMuted py-4 text-center">
              No hay noticias que coincidan con los filtros seleccionados.
            </p>
          ) : (
            filteredNews.map((item, idx) => {
              const id = item.id ?? `news-${idx}`;
              const isOpen = expandedNewsId === id;
              const safeUrl = isSafeUrl(item.url) ? item.url : null;
              return (
                <article
                  key={id}
                  className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedNewsId(isOpen ? null : id)}
                    className={`w-full text-left flex items-start justify-between gap-3 hover:bg-lightBg dark:hover:bg-darkBg/70 transition-colors ${
                      newsViewMode === 'list' ? 'px-3.5 py-2.5' : 'p-4'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            item.type === 'Noticia' || item.type === 'Hecho confirmado'
                              ? 'bg-up/15 text-up'
                              : 'bg-amberOil/15 text-amberOil'
                          }`}
                        >
                          {item.type || 'Noticia'}
                        </span>
                        <span className="text-[11px] text-lightMuted dark:text-darkMuted">
                          {item.origin || 'Global'} · {item.topic || 'Mercados'} ·{' '}
                          {formatDateAr(item.date)} · {item.source || 'Fuente externa'}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold leading-snug">
                        {item.title || 'Sin título'}
                      </h3>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0 mt-1" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0 mt-1" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60 bg-lightCard dark:bg-darkCard space-y-3">
                      <p className="text-xs text-lightMuted dark:text-darkMuted leading-relaxed">
                        {item.summary || item.title || ''}
                      </p>
                      {item.marketImpact && (
                        <div className="rounded-lg bg-lightBg/60 dark:bg-darkBg/60 border border-lightBorder/60 dark:border-darkBorder/60 p-2.5 text-xs">
                          <span className="font-semibold text-amberOil">Impacto potencial: </span>
                          <span className="text-lightMuted dark:text-darkMuted">
                            {item.marketImpact}
                          </span>
                        </div>
                      )}
                      {safeUrl && (
                        <a
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amberOil hover:bg-amberOil-hover px-3 py-1.5 text-xs font-semibold text-darkBg transition-colors"
                        >
                          Leer en {item.source || 'fuente original'}
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* Top 10 Producers + Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Globe2 className="h-4 w-4 text-amberOil" />
              <h2 className="text-base font-semibold">Top 10 productores mundiales</h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Millones de barriles diarios (MMbbl/d) · Argentina destacada en ámbar
            </p>
          </div>

          <div className="w-full h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topProducers}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 16, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="country"
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={108}
                />
                <Tooltip
                  {...barTooltipProps}
                  formatter={(val) => [`${formatNumber(val, 2)} MMbbl/d`, 'Producción']}
                />
                <Bar dataKey="mbblD" maxBarSize={22} radius={[0, 4, 4, 0]}>
                  {topProducers.map((entry, idx) => (
                    <Cell
                      key={entry?.country ?? idx}
                      fill={entry?.highlight ? '#D4A14E' : isDark ? '#475569' : '#64748B'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                  <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">
                    País
                  </th>
                  <th className="text-right py-2 px-2 font-medium">Prod. (MMbbl/d)</th>
                  <th className="text-right py-2 px-2 font-medium">Consumo</th>
                  <th className="text-right py-2 px-2 font-medium">Export.</th>
                  <th className="text-right py-2 px-2 font-medium">Reservas (Gbbl)</th>
                  <th className="text-right py-2 px-2 font-medium">R/P (años)</th>
                </tr>
              </thead>
              <tbody>
                {topProducers.map((p, idx) => (
                  <tr
                    key={p?.country ?? idx}
                    className={`border-b border-lightBorder/60 dark:border-darkBorder/60 ${
                      p?.highlight ? 'bg-amberOil/10' : ''
                    }`}
                  >
                    <td
                      className={`sticky left-0 py-2 px-2 font-semibold whitespace-nowrap ${
                        p?.highlight
                          ? 'bg-amberOil/10 text-amberOil'
                          : 'bg-lightCard dark:bg-darkCard'
                      }`}
                    >
                      {p?.country ?? '—'}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p?.mbblD, 2)}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p?.consumptionMbblD, 2)}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p?.exportMbblD, 2)}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p?.reservesGbbl, 1)}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p?.rpYears, 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col gap-5">
          <div>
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
          </div>

          {(exporters.length > 0 || importers.length > 0) && (
            <div className="grid grid-cols-1 gap-4 pt-3 border-t border-lightBorder/60 dark:border-darkBorder/60">
              {exporters.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-up mb-2">
                    Mayores exportadores (MMbbl/d)
                  </h3>
                  <div className="space-y-1 text-xs">
                    {exporters.map((e, idx) => (
                      <div key={e?.country ?? idx} className="flex justify-between">
                        <span className="text-lightMuted dark:text-darkMuted">{e?.country}</span>
                        <span className="font-semibold tabular-nums">
                          {formatNumber(e?.mbblD, 1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {importers.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-amberOil mb-2">
                    Mayores importadores (MMbbl/d)
                  </h3>
                  <div className="space-y-1 text-xs">
                    {importers.map((e, idx) => (
                      <div key={e?.country ?? idx} className="flex justify-between">
                        <span className="text-lightMuted dark:text-darkMuted">{e?.country}</span>
                        <span className="font-semibold tabular-nums">
                          {formatNumber(e?.mbblD, 1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
