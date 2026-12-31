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
import { BookOpen, Calendar, ChevronDown, ChevronUp, Globe2, Newspaper } from 'lucide-react';
import { DataStatusBadge } from '../components/UI';
import { formatDateAr, formatNumber } from '../utils/format';

export default function GlobalView({ globalData, glossary, isDark }) {
  const [topicFilter, setTopicFilter] = useState('Todos');
  const [openTerm, setOpenTerm] = useState(glossary.terms?.[0]?.term || null);

  const topics = useMemo(() => {
    const unique = new Set((globalData.news || []).map((n) => n.topic));
    return ['Todos', ...Array.from(unique)];
  }, [globalData.news]);

  const filteredNews = useMemo(() => {
    if (topicFilter === 'Todos') return globalData.news || [];
    return (globalData.news || []).filter((n) => n.topic === topicFilter);
  }, [globalData.news, topicFilter]);

  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#13161C' : '#FFFFFF';
  const tooltipBorder = isDark ? '#232833' : '#E3E6EC';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Global, Noticias & Glosario</h1>
          <p className="text-sm text-lightMuted dark:text-darkMuted">
            Producción mundial de petróleo, noticias con impacto de mercado, agenda energética y conceptos clave
          </p>
        </div>
        <DataStatusBadge isSample={globalData.isSample} lastUpdated={globalData.lastUpdated} />
      </div>

      {/* Top Producers + Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex items-center gap-2 mb-1">
            <Globe2 className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Principales productores mundiales</h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
            Millones de barriles diarios (MMbbl/d) · Argentina destacada en ámbar
          </p>

          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={globalData.topProducers}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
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
                  width={105}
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
        </section>

        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Calendario energético</h2>
          </div>

          <div className="space-y-3">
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
        </section>
      </div>

      {/* News feed */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Feed de noticias</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {topics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTopicFilter(t)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                  topicFilter === t
                    ? 'bg-amberOil text-darkBg border-amberOil'
                    : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNews.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-4"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                    item.type === 'Hecho confirmado'
                      ? 'bg-up/15 text-up'
                      : 'bg-amberOil/15 text-amberOil'
                  }`}
                >
                  {item.type}
                </span>
                <span className="text-[11px] text-lightMuted dark:text-darkMuted">
                  {formatDateAr(item.date)} · {item.topic}
                </span>
              </div>
              <h3 className="text-sm font-semibold mb-1.5 leading-snug">{item.title}</h3>
              <p className="text-xs text-lightMuted dark:text-darkMuted mb-3">{item.summary}</p>
              <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/60 dark:border-darkBorder/60 p-2.5 text-[11px]">
                <span className="font-semibold text-amberOil">Impacto potencial: </span>
                <span className="text-lightMuted dark:text-darkMuted">{item.marketImpact}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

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
