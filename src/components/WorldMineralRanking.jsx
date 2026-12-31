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
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BatteryCharging,
  ChevronDown,
  ChevronUp,
  Coins,
  ExternalLink,
  Hexagon,
  Info,
  Search,
  X,
} from 'lucide-react';
import CountryFlag from './CountryFlag';
import { formatInteger, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import { useLanguage } from '../i18n/LanguageContext';

const INITIAL_VISIBLE = 12;
const BRAND_BAR_COLOR = '#D4A14E';

function getMineralIcon(id) {
  if (id === 'lithium') return BatteryCharging;
  if (id === 'gold') return Coins;
  if (id === 'copper') return Hexagon;
  return Hexagon;
}

export default function WorldMineralRanking({ data, isDark = true }) {
  const { t } = useLanguage();
  const [sortBy, setSortBy] = useState('production'); // 'production' | 'reserves' | 'rpYears' | 'prodShare' | 'resShare'
  const [sortDir, setSortDir] = useState('desc');
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [selectedName, setSelectedName] = useState(null);

  const safeData = data && typeof data === 'object' ? data : {};
  const rawCountries = Array.isArray(safeData.countries) ? safeData.countries : [];
  const unit = safeData.unit || 't';
  const worldProd = Number(safeData.worldProduction || 0);
  const worldRes = Number(safeData.worldReserves || 0);

  const enriched = useMemo(
    () =>
      rawCountries.map((c) => {
        const prod = c?.production === null || c?.production === undefined ? null : Number(c.production);
        const res = c?.reserves === null || c?.reserves === undefined ? null : Number(c.reserves);
        const safeProd = Number.isFinite(prod) ? prod : null;
        const safeRes = Number.isFinite(res) ? res : null;
        return {
          ...c,
          production: safeProd,
          reserves: safeRes,
          prodShare: safeProd !== null && worldProd > 0 ? (safeProd / worldProd) * 100 : null,
          resShare: safeRes !== null && worldRes > 0 ? (safeRes / worldRes) * 100 : null,
          rpYears: safeProd !== null && safeProd > 0 && safeRes !== null ? safeRes / safeProd : null,
        };
      }),
    [rawCountries, worldProd, worldRes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return enriched;
    return enriched.filter(
      (c) =>
        String(c?.country || '').toLowerCase().includes(q) ||
        String(c?.region || '').toLowerCase().includes(q)
    );
  }, [enriched, query]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      const av = a?.[sortBy];
      const bv = b?.[sortBy];
      const aNull = av === null || av === undefined;
      const bNull = bv === null || bv === undefined;
      if (aNull && bNull) return 0;
      if (aNull) return 1;
      if (bNull) return -1;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [filtered, sortBy, sortDir]);

  const isResView = sortBy === 'reserves' || sortBy === 'resShare';
  const isRpView = sortBy === 'rpYears';
  const activeLabel = isRpView ? t.rankings.rpRatio : isResView ? t.rankings.reserves : t.rankings.production;
  const activeUnit = isRpView ? t.rankings.years : sortBy === 'prodShare' || sortBy === 'resShare' ? '%' : unit;

  const visibleRows = showAll ? sorted : sorted.slice(0, INITIAL_VISIBLE);
  const chartData = useMemo(
    () => sorted.filter((c) => c?.[sortBy] !== null && c?.[sortBy] !== undefined).slice(0, 12),
    [sorted, sortBy]
  );

  const maxMetricValue = useMemo(() => {
    const key = isRpView ? 'rpYears' : isResView ? 'reserves' : 'production';
    return Math.max(1, ...enriched.map((c) => Number(c?.[key] || 0)));
  }, [enriched, isResView, isRpView]);

  const selectedCountry = useMemo(
    () => sorted.find((c) => c?.country === selectedName) || null,
    [sorted, selectedName]
  );

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const handleMode = (field) => {
    setSortBy(field);
    setSortDir('desc');
  };

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const barTooltipProps = getTooltipProps(isDark, true);
  const other = safeData.otherCountries || null;
  const otherProdShare =
    other?.production !== null && other?.production !== undefined && worldProd > 0
      ? (Number(other.production) / worldProd) * 100
      : null;
  const otherResShare =
    other?.reserves !== null && other?.reserves !== undefined && worldRes > 0
      ? (Number(other.reserves) / worldRes) * 100
      : null;
  const otherRp =
    other?.production !== null &&
    other?.production !== undefined &&
    Number(other.production) > 0 &&
    other?.reserves !== null &&
    other?.reserves !== undefined
      ? Number(other.reserves) / Number(other.production)
      : null;

  if (!data || typeof data !== 'object') return null;

  const MineralIcon = getMineralIcon(data.id);

  return (
    <section
      id={`ranking-${data.id}`}
      className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4"
    >
      {/* Header + metric toggle */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <MineralIcon className="h-4 w-4 text-amberOil" />
              <h2 className="text-base font-semibold">
                {data.title} ({rawCountries.length} {t.rankings.countries})
              </h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {data.countriesReportedNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-lightMuted dark:text-darkMuted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.common.searchCountry}
                className="w-36 sm:w-44 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-7 pr-6 py-1.5 text-[11px] focus:outline-none focus:border-amberOil"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-lightMuted dark:text-darkMuted"
                  aria-label={t.common.clear}
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex gap-1 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              {[
                { id: 'production', label: t.rankings.production },
                { id: 'reserves', label: t.rankings.reserves },
                { id: 'rpYears', label: t.rankings.rpRatio },
              ].map((opt) => {
                const active =
                  (opt.id === 'production' && !isResView && !isRpView) ||
                  (opt.id === 'reserves' && isResView) ||
                  (opt.id === 'rpYears' && isRpView);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleMode(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-amberOil text-darkBg'
                        : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Units & technical note */}
        <div className="flex items-start gap-2 rounded-xl border border-lightBorder/70 dark:border-darkBorder/70 bg-lightBg/50 dark:bg-darkBg/50 px-3 py-2 text-[11px] text-lightMuted dark:text-darkMuted">
          <Info className="h-3.5 w-3.5 text-amberOil shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="block">
              <strong className="text-lightText dark:text-darkText">{unit}</strong> = {data.unitFull}.{' '}
              <strong className="text-lightText dark:text-darkText">R/P (años)</strong> = reservas ÷ producción anual estimada.{' '}
              Total mundial: <strong className="text-lightText dark:text-darkText tabular-nums">{formatInteger(worldProd)} {unit}</strong> (prod.) ·{' '}
              <strong className="text-lightText dark:text-darkText tabular-nums">{formatInteger(worldRes)} {unit}</strong> (res.).
            </span>
            {data.note && <span className="block opacity-90">{data.note}</span>}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-lightMuted dark:text-darkMuted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-amberOil" />
          {activeLabel} ({activeUnit}) · Top {chartData.length} {sortDir === 'desc' ? 'mayor a menor' : 'menor a mayor'}
        </span>
        <span className="text-[10px] opacity-75">Tocá una barra o fila para ver la ficha rápida</span>
      </div>

      {/* Synchronized Horizontal Bar Chart */}
      <div className="w-full h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 5, right: 28, left: 16, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
            <XAxis
              type="number"
              tick={{ fill: tickColor, fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => {
                if (sortBy === 'prodShare' || sortBy === 'resShare') return `${formatNumber(v, 0)}%`;
                if (isRpView) return `${formatInteger(v)} años`;
                if (Math.abs(v) >= 1_000_000) return `${formatNumber(v / 1_000_000, 1)}M`;
                if (Math.abs(v) >= 1_000) return `${formatNumber(v / 1_000, 0)}k`;
                return formatInteger(v);
              }}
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
                const rankIdx = sorted.findIndex((p) => p?.country === d.country);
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
                        <span className="opacity-75">Producción:</span>
                        <span className="font-bold">
                          {d.production !== null ? `${formatInteger(d.production)} ${unit}` : 'Confidencial (W)'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">% Prod. mundial:</span>
                        <span>{d.prodShare !== null ? `${formatNumber(d.prodShare, 1)}%` : '—'}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Reservas:</span>
                        <span className="font-bold">
                          {d.reserves !== null ? `${formatInteger(d.reserves)} ${unit}` : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">% Res. mundial:</span>
                        <span>{d.resShare !== null ? `${formatNumber(d.resShare, 1)}%` : '—'}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="opacity-75">Ratio R/P:</span>
                        <span>{d.rpYears !== null ? `${formatNumber(d.rpYears, 1)} años` : '—'}</span>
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
              onClick={(entry) => {
                if (entry?.country) {
                  setSelectedName((prev) => (prev === entry.country ? null : entry.country));
                }
              }}
            >
              {chartData.map((entry, idx) => {
                const isSelected = selectedName === entry?.country;
                return (
                  <Cell
                    key={entry?.country ?? idx}
                    fill={BRAND_BAR_COLOR}
                    fillOpacity={selectedName && !isSelected ? 0.45 : 1}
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
        <div className="rounded-xl border border-amberOil/50 bg-amberOil/5 dark:bg-amberOil/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CountryFlag iso2={selectedCountry.iso2} country={selectedCountry.country} />
              <div>
                <div className="text-sm font-bold">{selectedCountry.country}</div>
                <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                  {selectedCountry.region} · Posición #{sorted.findIndex((p) => p?.country === selectedCountry.country) + 1} por {activeLabel}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedName(null)}
              className="h-7 w-7 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil"
              aria-label="Cerrar ficha de país"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Producción</span>
              <span className="font-bold tabular-nums">
                {selectedCountry.production !== null ? `${formatInteger(selectedCountry.production)} ${unit}` : 'Conf. (W)'}
              </span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">% Prod. mundial</span>
              <span className="font-bold tabular-nums">
                {selectedCountry.prodShare !== null ? `${formatNumber(selectedCountry.prodShare, 1)}%` : '—'}
              </span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Reservas</span>
              <span className="font-bold tabular-nums">
                {selectedCountry.reserves !== null ? `${formatInteger(selectedCountry.reserves)} ${unit}` : '—'}
              </span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">% Res. mundial</span>
              <span className="font-bold tabular-nums">
                {selectedCountry.resShare !== null ? `${formatNumber(selectedCountry.resShare, 1)}%` : '—'}
              </span>
            </div>
            <div className="rounded-lg bg-lightCard dark:bg-darkCard border border-lightBorder/70 dark:border-darkBorder/70 p-2">
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Ratio R/P</span>
              <span className="font-bold tabular-nums">
                {selectedCountry.rpYears !== null ? `${formatNumber(selectedCountry.rpYears, 1)} años` : '—'}
              </span>
            </div>
          </div>
          {selectedCountry.note && (
            <p className="text-[11px] text-lightMuted dark:text-darkMuted">{selectedCountry.note}</p>
          )}
        </div>
      )}

      {/* Responsive Table — identical typography to WorldOilRanking */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
              <th className="py-2 px-1.5 text-left font-medium w-8">#</th>
              <th className="sticky left-0 z-10 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">
                País
              </th>
              <th className="py-2 px-2 text-left font-medium hidden sm:table-cell w-32">
                Proporción
              </th>
              {[
                { id: 'production', label: `Prod. (${unit})` },
                { id: 'prodShare', label: '% Prod.' },
                { id: 'reserves', label: `Res. (${unit})` },
                { id: 'resShare', label: '% Res.' },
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
            {visibleRows.map((c, idx) => {
              const isSelected = selectedName === c?.country;
              const barVal = isRpView
                ? Number(c?.rpYears || 0)
                : isResView
                  ? Number(c?.reserves || 0)
                  : Number(c?.production || 0);
              const barPct = Math.min(100, Math.max(0, (barVal / maxMetricValue) * 100));
              return (
                <tr
                  key={c?.country ?? idx}
                  onClick={() => setSelectedName(isSelected ? null : c?.country)}
                  className={`border-b border-lightBorder/60 dark:border-darkBorder/60 cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-amberOil/10'
                      : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                  }`}
                >
                  <td className="py-2 px-1.5 tabular-nums text-lightMuted dark:text-darkMuted">
                    #{idx + 1}
                  </td>
                  <td className="sticky left-0 z-10 bg-lightCard dark:bg-darkCard py-2 px-2 whitespace-nowrap font-semibold">
                    <div className="flex items-center gap-2">
                      <CountryFlag iso2={c?.iso2} country={c?.country} />
                      <span>{c?.country ?? '—'}</span>
                    </div>
                  </td>
                  <td className="py-2 px-2 hidden sm:table-cell">
                    <div className="h-1.5 w-full rounded-full bg-lightBorder dark:bg-darkBorder overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amberOil transition-all duration-300"
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-medium whitespace-nowrap">
                    {c?.production !== null ? (
                      <>
                        {formatInteger(c.production)}{' '}
                        <span className="text-[10px] text-lightMuted dark:text-darkMuted">{unit}</span>
                      </>
                    ) : (
                      <span className="text-[11px] text-lightMuted dark:text-darkMuted">
                        Conf. ({c?.productionFlag || 'W'})
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {c?.prodShare !== null ? `${formatNumber(c.prodShare, 1)}%` : '—'}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums font-medium whitespace-nowrap">
                    {c?.reserves !== null ? (
                      <>
                        {formatInteger(c.reserves)}{' '}
                        <span className="text-[10px] text-lightMuted dark:text-darkMuted">{unit}</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {c?.resShare !== null ? `${formatNumber(c.resShare, 1)}%` : '—'}
                  </td>
                  <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                    {c?.rpYears !== null ? (
                      <>
                        {formatNumber(c.rpYears, 1)}{' '}
                        <span className="text-[10px] text-lightMuted dark:text-darkMuted">años</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}

            {/* Closing summary row for non-individually-reported countries */}
            {other && !query.trim() && (
              <tr className="border-t border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 text-lightMuted dark:text-darkMuted">
                <td className="py-2 px-1.5">—</td>
                <td className="sticky left-0 z-10 bg-lightBg/80 dark:bg-darkBg/80 py-2 px-2 font-medium whitespace-nowrap">
                  {other.label}
                </td>
                <td className="py-2 px-2 hidden sm:table-cell text-[10px] italic">
                  Agrupado USGS
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {other.production !== null && other.production !== undefined ? (
                    <>
                      {formatInteger(other.production)} <span className="text-[10px]">{unit}</span>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {otherProdShare !== null ? `${formatNumber(otherProdShare, 1)}%` : '—'}
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {other.reserves !== null && other.reserves !== undefined ? (
                    <>
                      {formatInteger(other.reserves)} <span className="text-[10px]">{unit}</span>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {otherResShare !== null ? `${formatNumber(otherResShare, 1)}%` : '—'}
                </td>
                <td className="py-2 px-2 text-right tabular-nums whitespace-nowrap">
                  {otherRp !== null ? (
                    <>
                      {formatNumber(otherRp, 1)} <span className="text-[10px]">años</span>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {sorted.length > INITIAL_VISIBLE && (
        <div className="text-center pt-1">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder px-4 py-1.5 text-xs font-medium hover:border-amberOil hover:text-amberOil transition-colors"
          >
            {showAll ? (
              <>
                Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                Mostrar más países (ver todos: {sorted.length}){' '}
                <ChevronDown className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      )}

      {/* Official source citation */}
      <div className="pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-lightMuted dark:text-darkMuted">
        <span>Fuente oficial: {data.sourceLabel}</span>
        {data.sourceUrl && (
          <a
            href={data.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-amberOil hover:text-amberOil-hover font-medium whitespace-nowrap"
          >
            Ver informe USGS <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    </section>
  );
}
