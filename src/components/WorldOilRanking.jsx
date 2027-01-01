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
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronUp, Droplet, X } from 'lucide-react';
import CountryFlag from './CountryFlag';
import { formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import { useLanguage } from '../i18n/LanguageContext';

const METRIC_META = {
  mbblD:            { label: 'Producción',      short: 'Prod.',    unit: 'Mb/d', color: '#D4A14E' },
  consumptionMbblD: { label: 'Consumo',         short: 'Cons.',    unit: 'Mb/d', color: '#D4A14E' },
  exportMbblD:      { label: 'Balance Exp–Imp', short: 'Bal. Neto',unit: 'Mb/d', color: '#10B981' },
  sharePct:         { label: '% Mundial',       short: '% Mund.',  unit: '%',    color: '#D4A14E' },
  reservesGbbl:     { label: 'Reservas',        short: 'Reservas', unit: 'Gbbl', color: '#D4A14E' },
  rpYears:          { label: 'Ratio R/P',       short: 'R/P',      unit: 'años', color: '#D4A14E' },
};

const CHART_BUTTONS = [
  { id: 'mbblD', label: 'Producción' },
  { id: 'consumptionMbblD', label: 'Consumo' },
  { id: 'exportMbblD', label: 'Balance Exp–Imp' },
  { id: 'reservesGbbl', label: 'Reservas' },
  { id: 'rpYears', label: 'Ratio R/P' },
];

function getBarColor(entry, metric) {
  if (metric === 'exportMbblD') {
    return Number(entry?.exportMbblD ?? 0) >= 0 ? '#10B981' : '#EF4444';
  }
  return '#D4A14E';
}

export default function WorldOilRanking({
  producers = [],
  isDark = true,
  initialShowAll = false,
  id = 'ranking-mundial',
}) {
  const { t } = useLanguage();
  const [sortBy, setSortBy] = useState('mbblD');
  const [sortDir, setSortDir] = useState('desc');
  const [showAllCountries, setShowAllCountries] = useState(initialShowAll);
  const [selectedCountryName, setSelectedCountryName] = useState(null);

  const rawProducers = Array.isArray(producers) ? producers : [];
  const activeMeta = METRIC_META[sortBy] || METRIC_META.mbblD;
  const localizedButtons = [
    { id: 'mbblD', label: t.rankings.production },
    { id: 'consumptionMbblD', label: t.rankings.consumption },
    { id: 'exportMbblD', label: t.rankings.balance },
    { id: 'reservesGbbl', label: t.rankings.reserves },
    { id: 'rpYears', label: t.rankings.rpRatio },
  ];

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleMetricButton = (field) => {
    setSortBy(field);
    setSortDir('desc');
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
  // Chart stays 100% synchronized with table metric and exact sort order
  const chartProducers = useMemo(() => sortedProducers.slice(0, 12), [sortedProducers]);

  const selectedCountry = useMemo(
    () => sortedProducers.find((p) => p?.country === selectedCountryName) || null,
    [sortedProducers, selectedCountryName]
  );

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const barTooltipProps = getTooltipProps(isDark, true);

  return (
    <section
      id={id}
      className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <Droplet className="h-4 w-4 text-amberOil" />
              <h2 className="text-base font-semibold">
                {t.rankings.oilTitle} ({rawProducers.length} {t.rankings.countries})
              </h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Tabla y gráfico sincronizados · Hacé clic en una columna, botón o barra para explorar
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
            {localizedButtons.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleMetricButton(opt.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  sortBy === opt.id
                    ? 'bg-amberOil text-darkBg'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Explanatory units bar */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-lightBorder/70 dark:border-darkBorder/70 bg-lightBg/50 dark:bg-darkBg/50 px-3 py-2 text-[11px] text-lightMuted dark:text-darkMuted">
          <span>
            <strong className="text-lightText dark:text-darkText">Mb/d</strong> = Millones de barriles por día
          </span>
          <span>
            <strong className="text-lightText dark:text-darkText">Gbbl</strong> = Miles de millones de barriles (reservas probadas)
          </span>
          <span>
            <strong className="text-lightText dark:text-darkText">años</strong> = Años de reservas al ritmo actual (Ratio R/P)
          </span>
        </div>
      </div>

      {/* Color legend for active metric */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-lightMuted dark:text-darkMuted">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {sortBy === 'exportMbblD' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" />
                Exportador neto (+ Mb/d)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#EF4444]" />
                Importador neto (− Mb/d)
              </span>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: activeMeta.color }}
              />
              {activeMeta.label} ({activeMeta.unit}) · Top 12 {sortDir === 'desc' ? 'mayor a menor' : 'menor a mayor'}
            </span>
          )}
        </div>
        <span className="text-[10px] opacity-75">Tocá una barra para ver la ficha rápida</span>
      </div>

      {/* Synchronized Bar Chart */}
      <div className="w-full h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartProducers}
            layout="vertical"
            margin={{ top: 5, right: 28, left: 16, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: tickColor, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${formatNumber(v, sortBy === 'sharePct' ? 0 : Math.abs(v) < 10 ? 1 : 0)} ${activeMeta.unit}`}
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
                const val = Number(d?.[sortBy] ?? 0);
                const rankIdx = sortedProducers.findIndex((p) => p?.country === d.country);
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
                      <span className="text-amberOil tabular-nums">#{rankIdx + 1}</span>
                      <CountryFlag iso2={d.iso2} country={d.country} />
                      <span>{d.country}</span>
                    </div>
                    <div className="space-y-0.5 tabular-nums text-[11px]">
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">{activeMeta.label}:</span>
                        <span className="font-bold">
                          {sortBy === 'exportMbblD' && val > 0 ? '+' : ''}
                          {formatNumber(val, sortBy === 'reservesGbbl' || sortBy === 'rpYears' || sortBy === 'sharePct' ? 1 : 2)} {activeMeta.unit}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Producción:</span>
                        <span>{formatNumber(d.mbblD, 2)} Mb/d</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Consumo:</span>
                        <span>{formatNumber(d.consumptionMbblD, 2)} Mb/d</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Reservas:</span>
                        <span>{formatNumber(d.reservesGbbl, 1)} Gbbl ({formatNumber(d.rpYears, 1)} años)</span>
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
            <Bar
              dataKey={sortBy}
              maxBarSize={18}
              radius={[0, 4, 4, 0]}
              className="cursor-pointer"
              onClick={(data) => {
                if (data?.country) {
                  setSelectedCountryName((prev) => (prev === data.country ? null : data.country));
                }
              }}
            >
              {chartProducers.map((entry, idx) => {
                const isSelected = selectedCountryName === entry?.country;
                return (
                  <Cell
                    key={entry?.country ?? idx}
                    fill={getBarColor(entry, sortBy)}
                    fillOpacity={selectedCountryName && !isSelected ? 0.45 : 1}
                    stroke={isSelected ? (isDark ? '#F4F5F7' : '#111318') : 'none'}
                    strokeWidth={isSelected ? 1.5 : 0}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Selected Country Quick Card */}
      {selectedCountry && (
        <div className="rounded-xl border border-amberOil/50 bg-amberOil/5 dark:bg-amberOil/10 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CountryFlag iso2={selectedCountry.iso2} country={selectedCountry.country} />
              <div>
                <div className="text-sm font-bold">{selectedCountry.country}</div>
                <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                  {selectedCountry.region} · Posición #{sortedProducers.findIndex((p) => p?.country === selectedCountry.country) + 1} por {activeMeta.label}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedCountryName(null)}
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil"
              aria-label="Cerrar ficha de país"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Producción</span>
              <span className="font-bold tabular-nums">{formatNumber(selectedCountry.mbblD, 2)} Mb/d</span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Consumo</span>
              <span className="font-bold tabular-nums">{formatNumber(selectedCountry.consumptionMbblD, 2)} Mb/d</span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Balance Neto</span>
              <span className={`font-bold tabular-nums ${Number(selectedCountry.exportMbblD) >= 0 ? 'text-up' : 'text-down'}`}>
                {Number(selectedCountry.exportMbblD) > 0 ? '+' : ''}
                {formatNumber(selectedCountry.exportMbblD, 2)} Mb/d
              </span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">% Mundial</span>
              <span className="font-bold tabular-nums">{formatNumber(selectedCountry.sharePct, 1)}%</span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Reservas 1P</span>
              <span className="font-bold tabular-nums">{formatNumber(selectedCountry.reservesGbbl, 1)} Gbbl</span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Ratio R/P</span>
              <span className="font-bold tabular-nums">{formatNumber(selectedCountry.rpYears, 1)} años</span>
            </div>
          </div>
        </div>
      )}

      {/* Sortable Table with explicit units */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
              <th className="py-2 px-1.5 text-left font-medium w-8">#</th>
              <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">
                País
              </th>
              {[
                { id: 'mbblD', label: 'Prod. (Mb/d)' },
                { id: 'consumptionMbblD', label: 'Cons. (Mb/d)' },
                { id: 'exportMbblD', label: 'Bal. Neto (Mb/d)' },
                { id: 'sharePct', label: '% Mund.' },
                { id: 'reservesGbbl', label: 'Res. (Gbbl)' },
                { id: 'rpYears', label: 'R/P (años)' },
              ].map((col) => {
                const isActive = sortBy === col.id;
                return (
                  <th key={col.id} className="text-right py-2 px-2 font-medium whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort(col.id)}
                      className={`inline-flex items-center gap-1 hover:text-amberOil ${
                        isActive ? 'text-amberOil font-semibold' : ''
                      }`}
                    >
                      {col.label}
                      {isActive ? (
                        sortDir === 'desc' ? (
                          <ArrowDown className="h-3 w-3" />
                        ) : (
                          <ArrowUp className="h-3 w-3" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-50" />
                      )}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {visibleProducers.map((p, idx) => {
              const bal = Number(p?.exportMbblD ?? 0);
              const isSelected = selectedCountryName === p?.country;
              return (
                <tr
                  key={p?.country ?? idx}
                  onClick={() => setSelectedCountryName(isSelected ? null : p?.country)}
                  className={`border-b border-lightBorder/60 dark:border-darkBorder/60 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-amberOil/10'
                      : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                  }`}
                >
                  <td className="py-2 px-1.5 tabular-nums text-lightMuted dark:text-darkMuted">
                    #{idx + 1}
                  </td>
                  <td className="sticky left-0 bg-lightCard dark:bg-darkCard py-2 px-2 whitespace-nowrap font-semibold">
                    <div className="flex items-center gap-2">
                      <CountryFlag iso2={p?.iso2} country={p?.country} />
                      <span>{p?.country ?? '—'}</span>
                    </div>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-medium whitespace-nowrap">
                    {formatNumber(p?.mbblD, 2)} <span className="text-[10px] text-lightMuted dark:text-darkMuted">Mb/d</span>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {formatNumber(p?.consumptionMbblD, 2)} <span className="text-[10px] text-lightMuted dark:text-darkMuted">Mb/d</span>
                  </td>
                  <td
                    className={`py-2 px-2 text-right tabular-nums font-medium whitespace-nowrap ${
                      bal >= 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {bal > 0 ? '+' : ''}
                    {formatNumber(bal, 2)} <span className="text-[10px] opacity-75">Mb/d</span>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {formatNumber(p?.sharePct, 1)}%
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {formatNumber(p?.reservesGbbl, 1)} <span className="text-[10px] text-lightMuted dark:text-darkMuted">Gbbl</span>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {formatNumber(p?.rpYears, 1)} <span className="text-[10px] text-lightMuted dark:text-darkMuted">años</span>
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

      <p className="text-[11px] text-lightMuted dark:text-darkMuted pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60">
        Fuente: Energy Institute Statistical Review of World Energy · U.S. EIA · OPEP.
      </p>
    </section>
  );
}
