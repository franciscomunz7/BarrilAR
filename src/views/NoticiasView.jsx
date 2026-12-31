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
import {
  ArrowUpDown,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  Globe2,
  Newspaper,
  Search,
  X,
} from 'lucide-react';
import ArgentinaView from './ArgentinaView';
import CountryFlag from '../components/CountryFlag';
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
  const [sortBy, setSortBy] = useState('mbblD');
  const [sortDir, setSortDir] = useState('desc');
  const [showAllCountries, setShowAllCountries] = useState(false);
  const [chartMetric, setChartMetric] = useState('mbblD'); // mbblD | reservesGbbl | exportMbblD
  const [selectedQuarter, setSelectedQuarter] = useState(null);
  const [expandedEventIdx, setExpandedEventIdx] = useState(null);

  const safeGlobal = globalData && typeof globalData === 'object' ? globalData : {};
  const allNews = Array.isArray(safeGlobal.news) ? safeGlobal.news : [];
  const argNews = useMemo(
    () => allNews.filter((n) => String(n?.origin || n?.region || '').toLowerCase() === 'argentina'),
    [allNews]
  );
  const globalNews = useMemo(
    () => allNews.filter((n) => String(n?.origin || n?.region || 'global').toLowerCase() !== 'argentina'),
    [allNews]
  );

  const rawProducers = Array.isArray(safeGlobal.topProducers) ? safeGlobal.topProducers : [];
  const quarterlySD = Array.isArray(safeGlobal.quarterlySupplyDemand) ? safeGlobal.quarterlySupplyDemand : [];
  const calendarList = Array.isArray(safeGlobal.calendar) ? safeGlobal.calendar : [];
  const sd = safeGlobal.supplyDemand && typeof safeGlobal.supplyDemand === 'object' ? safeGlobal.supplyDemand : {};

  const activeQuarterObj =
    quarterlySD.find((q) => q.quarter === selectedQuarter) ||
    (quarterlySD.length ? quarterlySD[quarterlySD.length - 1] : null);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const sortedProducers = useMemo(() => {
    const arr = [...rawProducers];
    arr.sort((a, b) => {
      const av = Number(a?.[sortBy] ?? 0);
      const bv = Number(b?.[sortBy] ?? 0);
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [rawProducers, sortBy, sortDir]);

  const visibleProducers = showAllCountries ? sortedProducers : sortedProducers.slice(0, 12);

  const chartProducers = useMemo(() => {
    const arr = [...rawProducers];
    arr.sort((a, b) => Number(b?.[chartMetric] ?? 0) - Number(a?.[chartMetric] ?? 0));
    return arr.slice(0, 12);
  }, [rawProducers, chartMetric]);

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

          {/* Enriched Quarterly Supply vs Demand Chart + Quarter Detail Panel */}
          {quarterlySD.length > 0 && (
            <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold">Balance Mundial Oferta vs. Demanda</h2>
                  <p className="text-xs text-lightMuted dark:text-darkMuted">
                    Oferta OPEP+, No-OPEP y Demanda Global (MMbbl/d) · Seleccioná un trimestre para ver el detalle
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {quarterlySD.map((q) => (
                    <button
                      key={q.quarter}
                      type="button"
                      onClick={() => setSelectedQuarter(q.quarter)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                        activeQuarterObj?.quarter === q.quarter
                          ? 'bg-amberOil text-darkBg border-amberOil'
                          : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                      }`}
                    >
                      {q.quarter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <div className="min-w-[640px]">
                  <div className="w-full h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={quarterlySD}
                        barGap={4}
                        margin={{ top: 12, right: 20, left: 4, bottom: 8 }}
                        onClick={(state) => {
                          if (state?.activeLabel) setSelectedQuarter(state.activeLabel);
                        }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="quarter" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} tickMargin={8} />
                        <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                        <Tooltip {...barTooltipProps} formatter={(val, name) => [`${formatNumber(val, 1)} MMbbl/d`, name]} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="opecPlus" name="Oferta OPEP+" stackId="sup" fill="#D4A14E" maxBarSize={30} />
                        <Bar dataKey="nonOpec" name="Oferta No-OPEP" stackId="sup" fill="#60A5FA" maxBarSize={30} radius={[4, 4, 0, 0]} />
                        <Bar dataKey="demand" name="Demanda Global" fill="#10B981" maxBarSize={30} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {activeQuarterObj && (
                <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs flex-1">
                    <div>
                      <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Trimestre</span>
                      <span className="font-bold text-amberOil">{activeQuarterObj.quarter}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Oferta Total</span>
                      <span className="font-semibold tabular-nums">{formatNumber(activeQuarterObj.supply, 1)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-lightMuted dark:text-darkMuted">OPEP+ / No-OPEP</span>
                      <span className="font-semibold tabular-nums">
                        {formatNumber(activeQuarterObj.opecPlus, 1)} / {formatNumber(activeQuarterObj.nonOpec, 1)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Demanda</span>
                      <span className="font-semibold tabular-nums">{formatNumber(activeQuarterObj.demand, 1)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Balance impl.</span>
                      <span className={`font-bold tabular-nums ${Number(activeQuarterObj.balance) >= 0 ? 'text-up' : 'text-down'}`}>
                        {Number(activeQuarterObj.balance) >= 0 ? '+' : ''}
                        {formatNumber(activeQuarterObj.balance, 1)} Mb/d
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Brent prom.</span>
                      <span className="font-semibold tabular-nums">USD {formatNumber(activeQuarterObj.brentAvg, 1)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <a href="https://www.eia.gov/outlooks/steo/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-lightBorder dark:border-darkBorder px-2.5 py-1 text-[11px] font-medium hover:border-amberOil hover:text-amberOil">
                      EIA STEO <ExternalLink className="h-3 w-3" />
                    </a>
                    <a href="https://www.iea.org/reports/oil-market-report" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-lightBorder dark:border-darkBorder px-2.5 py-1 text-[11px] font-medium hover:border-amberOil hover:text-amberOil">
                      IEA OMR <ExternalLink className="h-3 w-3" />
                    </a>
                    <a href="https://www.opec.org/opec_web/en/publications/338.htm" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-lightBorder dark:border-darkBorder px-2.5 py-1 text-[11px] font-medium hover:border-amberOil hover:text-amberOil">
                      OPEC MOMR <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Top 25 Producers with Flags, Dynamic Ranking & Sortable Table + Calendar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold">
                    Ranking Mundial: Producción y Reservas ({rawProducers.length} países)
                  </h2>
                  <p className="text-xs text-lightMuted dark:text-darkMuted">
                    Hacé clic en los encabezados para ordenar · Argentina destacada en ámbar
                  </p>
                </div>
                <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
                  {[
                    { id: 'mbblD', label: 'Producción' },
                    { id: 'reservesGbbl', label: 'Reservas' },
                    { id: 'exportMbblD', label: 'Exp / Imp' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setChartMetric(opt.id)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        chartMetric === opt.id
                          ? 'bg-amberOil text-darkBg'
                          : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartProducers} layout="vertical" margin={{ top: 5, right: 20, left: 16, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis type="number" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis type="category" dataKey="country" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={110} />
                    <Tooltip
                      {...barTooltipProps}
                      formatter={(val, _n, props) => {
                        const unit = chartMetric === 'reservesGbbl' ? 'Gbbl' : 'MMbbl/d';
                        const extra = ` · Part.: ${formatNumber(props.payload?.sharePct, 1)}%`;
                        return [`${formatNumber(val, 2)} ${unit}${extra}`, props.payload?.country];
                      }}
                    />
                    <Bar dataKey={chartMetric} maxBarSize={18} radius={[0, 4, 4, 0]}>
                      {chartProducers.map((entry, idx) => (
                        <Cell
                          key={entry?.country ?? idx}
                          fill={
                            entry?.highlight
                              ? '#D4A14E'
                              : Number(entry?.[chartMetric] ?? 0) < 0
                                ? '#EF4444'
                                : isDark
                                  ? '#475569'
                                  : '#64748B'
                          }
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
                      <th className="py-2 px-1.5 text-left font-medium w-8">#</th>
                      <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">País</th>
                      {[
                        { id: 'mbblD', label: 'Prod.' },
                        { id: 'consumptionMbblD', label: 'Cons.' },
                        { id: 'exportMbblD', label: 'Bal. Neto' },
                        { id: 'sharePct', label: '%' },
                        { id: 'reservesGbbl', label: 'Res. (Gbbl)' },
                        { id: 'rpYears', label: 'R/P' },
                      ].map((col) => (
                        <th key={col.id} className="text-right py-2 px-2 font-medium whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleSort(col.id)}
                            className={`inline-flex items-center gap-0.5 hover:text-amberOil ${sortBy === col.id ? 'text-amberOil font-semibold' : ''}`}
                          >
                            {col.label}
                            <ArrowUpDown className="h-3 w-3" />
                          </button>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {visibleProducers.map((p, idx) => {
                      const bal = Number(p?.exportMbblD ?? 0);
                      return (
                        <tr
                          key={p?.country ?? idx}
                          className={`border-b border-lightBorder/60 dark:border-darkBorder/60 ${
                            p?.highlight ? 'bg-amberOil/10' : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                          }`}
                        >
                          <td className="py-2 px-1.5 tabular-nums text-lightMuted dark:text-darkMuted">
                            #{idx + 1}
                          </td>
                          <td
                            className={`sticky left-0 py-2 px-2 whitespace-nowrap ${
                              p?.highlight ? 'bg-amberOil/10 text-amberOil font-bold' : 'bg-lightCard dark:bg-darkCard font-semibold'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <CountryFlag iso2={p?.iso2} country={p?.country} />
                              <span>{p?.country ?? '—'}</span>
                            </div>
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums font-medium">{formatNumber(p?.mbblD, 2)}</td>
                          <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.consumptionMbblD, 2)}</td>
                          <td className={`py-2 px-2 text-right tabular-nums font-medium ${bal >= 0 ? 'text-up' : 'text-down'}`}>
                            {bal > 0 ? '+' : ''}
                            {formatNumber(bal, 2)}
                          </td>
                          <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.sharePct, 1)}%</td>
                          <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.reservesGbbl, 1)}</td>
                          <td className="py-2 px-2 text-right tabular-nums">{formatNumber(p?.rpYears, 1)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {sortedProducers.length > 12 && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllCountries((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder px-4 py-1.5 text-xs font-medium hover:border-amberOil hover:text-amberOil transition-colors"
                  >
                    {showAllCountries ? (
                      <>
                        Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Mostrar más países (ver todos: {sortedProducers.length}) <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            {/* Expandable Energy Calendar with descriptions & official links */}
            <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="h-4 w-4 text-amberOil" />
                <h2 className="text-base font-semibold">Calendario energético</h2>
              </div>
              <div className="space-y-2.5">
                {calendarList.map((ev, idx) => {
                  const isOpen = expandedEventIdx === idx;
                  const impactColor =
                    ev?.impact === 'Alto'
                      ? 'bg-down/15 text-down'
                      : ev?.impact === 'Medio'
                        ? 'bg-amberOil/15 text-amberOil'
                        : 'bg-slate-500/20 text-lightMuted dark:text-darkMuted';
                  return (
                    <div
                      key={`${ev?.date ?? idx}-${ev?.event ?? idx}`}
                      className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedEventIdx(isOpen ? null : idx)}
                        className="w-full text-left p-3 hover:bg-lightBg dark:hover:bg-darkBg/70 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[11px] font-semibold text-amberOil">
                            {formatDateAr(ev?.date)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {ev?.impact && (
                              <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded-full ${impactColor}`}>
                                {ev.impact}
                              </span>
                            )}
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full border border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                              {ev?.category ?? 'General'}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs font-medium leading-snug">{ev?.event ?? '—'}</p>
                      </button>

                      {isOpen && (
                        <div className="px-3 pb-3 pt-1.5 border-t border-lightBorder/60 dark:border-darkBorder/60 bg-lightCard dark:bg-darkCard space-y-2">
                          {ev?.description && (
                            <p className="text-[11px] text-lightMuted dark:text-darkMuted leading-relaxed">
                              {ev.description}
                            </p>
                          )}
                          {isSafeUrl(ev?.url) && (
                            <a
                              href={ev.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amberOil hover:text-amberOil-hover"
                            >
                              Ver detalle / Fuente oficial <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
