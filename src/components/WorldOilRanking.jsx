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
import { ArrowUpDown, ChevronDown, ChevronUp, Globe2 } from 'lucide-react';
import CountryFlag from './CountryFlag';
import { formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';

const METRIC_LABELS = {
  mbblD: 'Producción',
  reservesGbbl: 'Reservas Probadas',
  exportMbblD: 'Balance Exp/Imp',
};

function getBarColor(entry, chartMetric) {
  const isArgentina = Boolean(entry?.highlight || String(entry?.country || '').toLowerCase() === 'argentina');
  if (chartMetric === 'mbblD') {
    return isArgentina ? '#38BDF8' : '#D4A14E';
  }
  if (chartMetric === 'reservesGbbl') {
    return isArgentina ? '#FACC15' : '#38BDF8';
  }
  // Balance (exportMbblD)
  const val = Number(entry?.exportMbblD ?? 0);
  if (isArgentina) return '#38BDF8';
  return val >= 0 ? '#10B981' : '#EF4444';
}

export default function WorldOilRanking({
  producers = [],
  isDark = true,
  initialShowAll = false,
  id = 'ranking-mundial',
}) {
  const [sortBy, setSortBy] = useState('mbblD');
  const [sortDir, setSortDir] = useState('desc');
  const [showAllCountries, setShowAllCountries] = useState(initialShowAll);
  const [chartMetric, setChartMetric] = useState('mbblD'); // mbblD | reservesGbbl | exportMbblD

  const rawProducers = Array.isArray(producers) ? producers : [];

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
    const top = arr.slice(0, 12);
    // Ensure Argentina is always visible in the chart for immediate reference
    const hasArg = top.some((p) => p?.highlight || String(p?.country || '').toLowerCase() === 'argentina');
    if (!hasArg) {
      const arg = arr.find((p) => p?.highlight || String(p?.country || '').toLowerCase() === 'argentina');
      if (arg) top.push(arg);
    }
    return top;
  }, [rawProducers, chartMetric]);

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const barTooltipProps = getTooltipProps(isDark, true);

  return (
    <section
      id={id}
      className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <Globe2 className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">
              Ranking Mundial: Producción y Reservas ({rawProducers.length} países)
            </h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted">
            Hacé clic en los encabezados para ordenar · Argentina destacada en el gráfico y la tabla
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
          {[
            { id: 'mbblD', label: 'Producción' },
            { id: 'reservesGbbl', label: 'Reservas' },
            { id: 'exportMbblD', label: 'Balance' },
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

      {/* Color legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-lightMuted dark:text-darkMuted">
        {chartMetric === 'mbblD' && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#D4A14E]" />
              Producción (MMbbl/d)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
              Argentina destacada
            </span>
          </>
        )}
        {chartMetric === 'reservesGbbl' && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
              Reservas probadas (Gbbl)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#FACC15]" />
              Argentina destacada
            </span>
          </>
        )}
        {chartMetric === 'exportMbblD' && (
          <>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />
              Exportador neto (+)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
              Importador neto (−)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#38BDF8]" />
              Argentina destacada
            </span>
          </>
        )}
      </div>

      {/* Bar chart */}
      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartProducers}
            layout="vertical"
            margin={{ top: 5, right: 24, left: 16, bottom: 5 }}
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
              width={112}
            />
            <Tooltip
              {...barTooltipProps}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0]?.payload;
                if (!d) return null;
                const unit = chartMetric === 'reservesGbbl' ? 'Gbbl' : 'MMbbl/d';
                const val = Number(d?.[chartMetric] ?? 0);
                return (
                  <div
                    className="rounded-xl border px-3 py-2.5 text-xs shadow-xl"
                    style={{
                      backgroundColor: isDark ? '#161A22' : '#FFFFFF',
                      borderColor: isDark ? '#2D3545' : '#D8DEE8',
                      color: isDark ? '#F4F5F7' : '#111318',
                    }}
                  >
                    <div className="flex items-center gap-2 font-semibold mb-1.5">
                      <CountryFlag iso2={d.iso2} country={d.country} />
                      <span>{d.country}</span>
                    </div>
                    <div className="space-y-0.5 tabular-nums text-[11px]">
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">{METRIC_LABELS[chartMetric]}:</span>
                        <span className="font-bold">
                          {chartMetric === 'exportMbblD' && val > 0 ? '+' : ''}
                          {formatNumber(val, 2)} {unit}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Consumo:</span>
                        <span>{formatNumber(d.consumptionMbblD, 2)} MMbbl/d</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Part. mundial:</span>
                        <span>{formatNumber(d.sharePct, 1)}%</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey={chartMetric} maxBarSize={18} radius={[0, 4, 4, 0]}>
              {chartProducers.map((entry, idx) => {
                const isArg = Boolean(
                  entry?.highlight || String(entry?.country || '').toLowerCase() === 'argentina'
                );
                return (
                  <Cell
                    key={entry?.country ?? idx}
                    fill={getBarColor(entry, chartMetric)}
                    stroke={isArg ? (isDark ? '#E0F2FE' : '#0284C7') : 'none'}
                    strokeWidth={isArg ? 1.5 : 0}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Sortable Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
              <th className="py-2 px-1.5 text-left font-medium w-8">#</th>
              <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">
                País
              </th>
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
                    className={`inline-flex items-center gap-0.5 hover:text-amberOil ${
                      sortBy === col.id ? 'text-amberOil font-semibold' : ''
                    }`}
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
              const isArg = Boolean(
                p?.highlight || String(p?.country || '').toLowerCase() === 'argentina'
              );
              return (
                <tr
                  key={p?.country ?? idx}
                  className={`border-b border-lightBorder/60 dark:border-darkBorder/60 ${
                    isArg
                      ? 'bg-sky-400/10'
                      : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                  }`}
                >
                  <td className="py-2 px-1.5 tabular-nums text-lightMuted dark:text-darkMuted">
                    #{idx + 1}
                  </td>
                  <td
                    className={`sticky left-0 py-2 px-2 whitespace-nowrap ${
                      isArg
                        ? 'bg-sky-400/10 text-sky-600 dark:text-sky-300 font-bold'
                        : 'bg-lightCard dark:bg-darkCard font-semibold'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <CountryFlag iso2={p?.iso2} country={p?.country} />
                      <span>{p?.country ?? '—'}</span>
                    </div>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-medium">
                    {formatNumber(p?.mbblD, 2)}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {formatNumber(p?.consumptionMbblD, 2)}
                  </td>
                  <td
                    className={`py-2 px-2 text-right tabular-nums font-medium ${
                      bal >= 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {bal > 0 ? '+' : ''}
                    {formatNumber(bal, 2)}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {formatNumber(p?.sharePct, 1)}%
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {formatNumber(p?.reservesGbbl, 1)}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums">
                    {formatNumber(p?.rpYears, 1)}
                  </td>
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
                Mostrar más países (ver todos: {sortedProducers.length}){' '}
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      )}
    </section>
  );
}
