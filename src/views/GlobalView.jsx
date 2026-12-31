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
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe2,
  Newspaper,
} from 'lucide-react';
import { formatDateAr, formatNumber } from '../utils/format';

const ORIGIN_FILTERS = ['Todas', 'Argentina', 'Global'];

export default function GlobalView({ globalData, glossary, isDark }) {
  const [topicFilter, setTopicFilter] = useState('Todos');
  const [originFilter, setOriginFilter] = useState('Todas');
  const [expandedNewsId, setExpandedNewsId] = useState(null);
  const [openTerm, setOpenTerm] = useState(glossary.terms?.[0]?.term || null);

  const topics = useMemo(() => {
    const unique = new Set((globalData.news || []).map((n) => n.topic));
    return ['Todos', ...Array.from(unique)];
  }, [globalData.news]);

  const filteredNews = useMemo(() => {
    return (globalData.news || []).filter((n) => {
      const okTopic = topicFilter === 'Todos' || n.topic === topicFilter;
      const okOrigin = originFilter === 'Todas' || (n.origin || 'Global') === originFilter;
      return okTopic && okOrigin;
    });
  }, [globalData.news, topicFilter, originFilter]);

  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#13161C' : '#FFFFFF';
  const tooltipBorder = isDark ? '#232833' : '#E3E6EC';
  const sd = globalData.supplyDemand || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Global, Noticias & Glosario</h1>
        <p className="text-sm text-lightMuted dark:text-darkMuted">
          Balance mundial de petróleo, principales productores, noticias con enlaces originales y glosario
        </p>
      </div>

      {/* Supply vs Demand strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Oferta mundial', val: `${formatNumber(sd.globalSupplyMbblD, 1)} MMbbl/d` },
          { label: 'Demanda mundial', val: `${formatNumber(sd.globalDemandMbblD, 1)} MMbbl/d` },
          {
            label: 'Balance estimado',
            val: `${sd.balanceMbblD >= 0 ? '+' : ''}${formatNumber(sd.balanceMbblD, 1)} MMbbl/d`,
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

      {/* Expandable News Feed with Origin + Topic filters and Real Links */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2">
              <Newspaper className="h-4 w-4 text-amberOil" />
              <h2 className="text-base font-semibold">Noticias y análisis</h2>
            </div>
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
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

        <div className="space-y-2.5">
          {filteredNews.length === 0 ? (
            <p className="text-xs text-lightMuted dark:text-darkMuted py-4 text-center">
              No hay noticias que coincidan con los filtros seleccionados.
            </p>
          ) : (
            filteredNews.map((item) => {
              const isOpen = expandedNewsId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedNewsId(isOpen ? null : item.id)}
                    className="w-full text-left p-4 flex items-start justify-between gap-3 hover:bg-lightBg dark:hover:bg-darkBg/70 transition-colors"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            item.type === 'Noticia' || item.type === 'Hecho confirmado'
                              ? 'bg-up/15 text-up'
                              : 'bg-amberOil/15 text-amberOil'
                          }`}
                        >
                          {item.type}
                        </span>
                        <span className="text-[11px] text-lightMuted dark:text-darkMuted">
                          {item.origin || 'Global'} · {item.topic} · {formatDateAr(item.date)} ·{' '}
                          {item.source}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold leading-snug">{item.title}</h3>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0 mt-1" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0 mt-1" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 border-t border-lightBorder/60 dark:border-darkBorder/60 bg-lightCard dark:bg-darkCard space-y-3">
                      <p className="text-xs text-lightMuted dark:text-darkMuted leading-relaxed pt-2">
                        {item.summary}
                      </p>
                      {item.marketImpact && (
                        <div className="rounded-lg bg-lightBg/60 dark:bg-darkBg/60 border border-lightBorder/60 dark:border-darkBorder/60 p-2.5 text-xs">
                          <span className="font-semibold text-amberOil">Impacto potencial: </span>
                          <span className="text-lightMuted dark:text-darkMuted">
                            {item.marketImpact}
                          </span>
                        </div>
                      )}
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amberOil hover:bg-amberOil-hover px-3 py-1.5 text-xs font-semibold text-darkBg transition-colors"
                        >
                          Leer en {item.source}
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
                data={globalData.topProducers}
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
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  formatter={(val) => [`${formatNumber(val, 2)} MMbbl/d`, 'Producción']}
                />
                <Bar dataKey="mbblD" radius={[0, 4, 4, 0]}>
                  {globalData.topProducers.map((entry) => (
                    <Cell
                      key={entry.country}
                      fill={entry.highlight ? '#D4A14E' : isDark ? '#475569' : '#64748B'}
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
                  <th className="text-left py-2 px-2 font-medium">País</th>
                  <th className="text-right py-2 px-2 font-medium">Producción</th>
                  <th className="text-right py-2 px-2 font-medium">Consumo est.</th>
                  <th className="text-right py-2 px-2 font-medium">Exportación est.</th>
                </tr>
              </thead>
              <tbody>
                {globalData.topProducers.map((p) => (
                  <tr
                    key={p.country}
                    className={`border-b border-lightBorder/60 dark:border-darkBorder/60 ${
                      p.highlight ? 'bg-amberOil/10' : ''
                    }`}
                  >
                    <td className={`py-2 px-2 font-semibold ${p.highlight ? 'text-amberOil' : ''}`}>
                      {p.country}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p.mbblD, 2)}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p.consumptionMbblD, 2)}
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums">
                      {formatNumber(p.exportMbblD, 2)}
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
              {globalData.calendar.map((ev) => (
                <div
                  key={`${ev.date}-${ev.event}`}
                  className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold text-amberOil">
                      {formatDateAr(ev.date)}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                      {ev.category}
                    </span>
                  </div>
                  <p className="text-xs font-medium leading-snug">{ev.event}</p>
                </div>
              ))}
            </div>
          </div>

          {globalData.tradeFlows && (
            <div className="grid grid-cols-1 gap-4 pt-3 border-t border-lightBorder/60 dark:border-darkBorder/60">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-up mb-2">
                  Mayores exportadores (MMbbl/d)
                </h3>
                <div className="space-y-1 text-xs">
                  {globalData.tradeFlows.exporters.map((e) => (
                    <div key={e.country} className="flex justify-between">
                      <span className="text-lightMuted dark:text-darkMuted">{e.country}</span>
                      <span className="font-semibold tabular-nums">{formatNumber(e.mbblD, 1)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-amberOil mb-2">
                  Mayores importadores (MMbbl/d)
                </h3>
                <div className="space-y-1 text-xs">
                  {globalData.tradeFlows.importers.map((e) => (
                    <div key={e.country} className="flex justify-between">
                      <span className="text-lightMuted dark:text-darkMuted">{e.country}</span>
                      <span className="font-semibold tabular-nums">{formatNumber(e.mbblD, 1)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Glossary accordion */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="h-4 w-4 text-amberOil" />
          <h2 className="text-base font-semibold">Glosario energético</h2>
        </div>

        <div className="space-y-2">
          {glossary.terms.map((item) => {
            const isOpen = openTerm === item.term;
            return (
              <div
                key={item.term}
                className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenTerm(isOpen ? null : item.term)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left bg-lightBg/40 dark:bg-darkBg/40 hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold">{item.term}</span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amberOil/15 text-amberOil">
                      {item.category}
                    </span>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-lightMuted dark:text-darkMuted shrink-0" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-4 py-3 text-xs text-lightMuted dark:text-darkMuted leading-relaxed bg-lightCard dark:bg-darkCard border-t border-lightBorder/60 dark:border-darkBorder/60">
                    {item.definition}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
