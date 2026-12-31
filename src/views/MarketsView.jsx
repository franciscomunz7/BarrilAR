import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChangePill, ViewToggle } from '../components/UI';
import MarketsProPanels from '../components/MarketsProPanels';
import {
  calcStats,
  convertFromUsd,
  formatDateShort,
  formatMoney,
  formatNumber,
} from '../utils/format';

const CATEGORIES = ['Todos', 'Crudos', 'Gas', 'Refinados'];
const COMPARE_COLORS = ['#D4A14E', '#10B981', '#60A5FA'];

export default function MarketsView({ markets, currency, rates, isDark, isSimple }) {
  const [category, setCategory] = useState('Todos');
  const [mode, setMode] = useState('cards');
  const [selectedId, setSelectedId] = useState('brent');
  const [compareIds, setCompareIds] = useState(['brent', 'wti', 'henry-hub']);

  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#161A22' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2D3545' : '#D8DEE8';

  const filtered = useMemo(() => {
    if (category === 'Todos') return markets.benchmarks;
    return markets.benchmarks.filter((b) => b.category === category);
  }, [markets.benchmarks, category]);

  const activeBenchmark =
    markets.benchmarks.find((b) => b.id === selectedId) || markets.benchmarks[0];

  const activeStats = useMemo(
    () => calcStats(activeBenchmark?.history || []),
    [activeBenchmark]
  );

  const historyData = useMemo(() => {
    return (activeBenchmark?.history || []).map((pt) => ({
      date: formatDateShort(pt.date),
      price: Number((convertFromUsd(pt.price, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
    }));
  }, [activeBenchmark, currency, rates]);

  const toggleCompareId = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const comparedItems = useMemo(
    () => compareIds.map((id) => markets.benchmarks.find((b) => b.id === id)).filter(Boolean),
    [compareIds, markets.benchmarks]
  );

  const compareChartData = useMemo(() => {
    if (!comparedItems.length) return [];
    const baseDates = comparedItems[0].history.map((h) => h.date);
    return baseDates.map((d, idx) => {
      const row = { date: formatDateShort(d) };
      comparedItems.forEach((b) => {
        const first = b.history[0]?.price || 1;
        const curr = b.history[idx]?.price || first;
        row[b.id] = Number(((curr / first) * 100).toFixed(1));
      });
      return row;
    });
  }, [comparedItems]);

  const spreadData = useMemo(() => {
    return (markets.spreadHistory || []).map((pt) => ({
      date: formatDateShort(pt.date),
      spread: Number((convertFromUsd(pt.spread, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
    }));
  }, [markets.spreadHistory, currency, rates]);

  const spreadAvgUsd = useMemo(() => {
    const arr = markets.spreadHistory || [];
    if (!arr.length) return 0;
    return arr.reduce((a, b) => a + Number(b.spread || 0), 0) / arr.length;
  }, [markets.spreadHistory]);

  const latestSpread = markets.spreadHistory?.[markets.spreadHistory.length - 1];

  const getRangePct = (item) => {
    const min = Number(item.low52w || 0);
    const max = Number(item.high52w || 1);
    if (max <= min) return 50;
    return Math.max(0, Math.min(100, ((Number(item.priceUsd) - min) / (max - min)) * 100));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Mercados & Energía</h1>
        <p className="text-sm text-lightMuted dark:text-darkMuted">
          Referencias internacionales convertidas a {currency} · Seleccioná una referencia para ver su evolución
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                category === cat
                  ? 'bg-amberOil text-darkBg border-amberOil'
                  : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <ViewToggle mode={mode} onChange={setMode} />
      </div>

      {/* Cards or Table */}
      {mode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((item) => {
            const pct52 = getRangePct(item);
            const prevCloseUsd = item.priceUsd / (1 + (item.change1d || 0) / 100);
            const diffUsd = item.priceUsd - prevCloseUsd;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`text-left rounded-2xl border p-4 transition-colors ${
                  selectedId === item.id
                    ? 'border-amberOil bg-amberOil/5 dark:bg-amberOil/10'
                    : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-amberOil/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <div className="text-sm font-bold">{item.name}</div>
                    <div className="text-[11px] text-lightMuted dark:text-darkMuted">
                      {item.category} · {item.unit}
                    </div>
                  </div>
                  <ChangePill value={item.change1d} compact />
                </div>

                <div className="flex items-baseline justify-between gap-2 my-2">
                  <span className="text-xl font-bold tabular-nums">
                    {formatMoney(item.priceUsd, currency, rates)}
                  </span>
                  <span className={`text-[11px] tabular-nums ${diffUsd >= 0 ? 'text-up' : 'text-down'}`}>
                    {diffUsd >= 0 ? '+' : ''}
                    {formatMoney(diffUsd, currency, rates)}
                  </span>
                </div>

                {/* 52-week range bar */}
                <div className="my-2.5" title={`Posición actual en el rango de 52 semanas: ${formatNumber(pct52, 0)}%`}>
                  <div className="flex justify-between text-[10px] text-lightMuted dark:text-darkMuted mb-1 tabular-nums">
                    <span>Mín {formatMoney(item.low52w, currency, rates, 1)}</span>
                    <span className="text-amberOil font-medium">{formatNumber(pct52, 0)}%</span>
                    <span>Máx {formatMoney(item.high52w, currency, rates, 1)}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-lightBorder dark:bg-darkBorder overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amberOil transition-all duration-300"
                      style={{ width: `${pct52}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1 text-[10px] text-lightMuted dark:text-darkMuted border-t border-lightBorder/60 dark:border-darkBorder/60 pt-2">
                  {[
                    { l: '1S', v: item.change1w },
                    { l: '1M', v: item.change1m },
                    { l: '3M', v: item.change3m },
                    { l: 'YTD', v: item.changeYtd },
                    { l: '1A', v: item.change1y },
                  ].map((x) => (
                    <div key={x.l}>
                      <span className="block">{x.l}</span>
                      <span className={x.v >= 0 ? 'text-up' : 'text-down'}>
                        {formatNumber(x.v, 1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                <th className="text-left py-2.5 px-2 font-medium">Referencia</th>
                <th className="text-right py-2.5 px-2 font-medium">Precio ({currency})</th>
                <th className="text-right py-2.5 px-2 font-medium">1D</th>
                <th className="text-right py-2.5 px-2 font-medium">1S</th>
                <th className="text-right py-2.5 px-2 font-medium">1M</th>
                <th className="text-right py-2.5 px-2 font-medium">3M</th>
                <th className="text-right py-2.5 px-2 font-medium">YTD</th>
                <th className="text-right py-2.5 px-2 font-medium">1A</th>
                <th className="text-right py-2.5 px-2 font-medium">Rango 52S ({currency})</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => setSelectedId(item.id)}
                  className={`border-b border-lightBorder/60 dark:border-darkBorder/60 cursor-pointer transition-colors ${
                    selectedId === item.id
                      ? 'bg-amberOil/10'
                      : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                  }`}
                >
                  <td className="py-2.5 px-2 font-semibold">{item.name}</td>
                  <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                    {formatMoney(item.priceUsd, currency, rates)}
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <ChangePill value={item.change1d} compact />
                  </td>
                  {[item.change1w, item.change1m, item.change3m, item.changeYtd, item.change1y].map(
                    (val, idx) => (
                      <td key={idx} className="py-2.5 px-2 text-right text-xs tabular-nums">
                        <span className={val >= 0 ? 'text-up' : 'text-down'}>
                          {formatNumber(val, 1)}%
                        </span>
                      </td>
                    )
                  )}
                  <td className="py-2.5 px-2 text-right text-xs text-lightMuted dark:text-darkMuted tabular-nums">
                    {formatMoney(item.low52w, currency, rates, 1)} –{' '}
                    {formatMoney(item.high52w, currency, rates, 1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detailed historical chart (well-spaced) */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold">
              Evolución histórica: {activeBenchmark?.name}
            </h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {activeBenchmark?.description} · Fuente: {activeBenchmark?.source}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              {RANGE_OPTS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHistoryRange(opt.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    historyRange === opt.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {opt.id}
                </button>
              ))}
            </div>
            <div className="rounded-lg bg-lightBg dark:bg-darkBg border border-lightBorder/80 dark:border-darkBorder/80 px-3 py-1.5">
              <span className="text-lightMuted dark:text-darkMuted">Prom.: </span>
              <span className="font-semibold tabular-nums">
                {formatMoney(activeStats.avg, currency, rates)}
              </span>
            </div>
            <div className="rounded-lg bg-lightBg dark:bg-darkBg border border-lightBorder/80 dark:border-darkBorder/80 px-3 py-1.5">
              <span className="text-lightMuted dark:text-darkMuted">Volat.: </span>
              <span className="font-semibold tabular-nums text-amberOil">
                {formatNumber(activeStats.volatility, 1)}%
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="w-full h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyData} margin={{ top: 16, right: 24, left: 8, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={40}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    domain={['auto', 'auto']}
                    width={currency === 'ARS' ? 76 : 56}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#111318', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#374151' }}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                    formatter={(val) => [
                      `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                      activeBenchmark?.name,
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#D4A14E"
                    strokeWidth={2.4}
                    dot={false}
                    activeDot={{ r: 5, fill: '#D4A14E' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-line comparative chart + Expanded Spread panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="mb-3">
            <h2 className="text-base font-semibold">Comparador multi-línea (Base 100)</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Elegí hasta 3 commodities para comparar su rendimiento porcentual
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {markets.benchmarks.map((b) => {
              const active = compareIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleCompareId(b.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-amberOil/15 text-amberOil border-amberOil/50'
                      : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {b.name}
                </button>
              );
            })}
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="w-full h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={compareChartData} margin={{ top: 16, right: 24, left: 8, bottom: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={40}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#111318', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#374151' }}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {comparedItems.map((b, idx) => (
                      <Line
                        key={b.id}
                        type="monotone"
                        dataKey={b.id}
                        name={b.name}
                        stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                        strokeWidth={2.2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col">
          <h2 className="text-base font-semibold">Spread Brent–WTI</h2>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-3">
            Diferencial por barril entre crudo internacional y estadounidense
          </p>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <div className="text-3xl font-bold text-amberOil tabular-nums">
              {formatMoney(latestSpread?.spread, currency, rates)}
            </div>
            <div className="text-xs text-lightMuted dark:text-darkMuted tabular-nums">
              Prom.: {formatMoney(spreadAvgUsd, currency, rates)}
            </div>
          </div>
          <p className="text-[11px] text-lightMuted dark:text-darkMuted leading-relaxed mb-4">
            Un spread más amplio favorece la competitividad de exportación del crudo americano y
            mejora el margen de refinerías con acceso a WTI.
          </p>

          <div className="w-full h-72 mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spreadData} margin={{ top: 12, right: 12, left: 4, bottom: 8 }}>
                <defs>
                  <linearGradient id="spreadGradExpanded" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4A14E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D4A14E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={40}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={currency === 'ARS' ? 60 : 40}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#111318', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#374151' }}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                  formatter={(val) => [
                    `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                    'Spread',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="spread"
                  stroke="#D4A14E"
                  strokeWidth={2}
                  fill="url(#spreadGradExpanded)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <MarketsProPanels
        markets={markets}
        currency={currency}
        rates={rates}
        isDark={isDark}
      />
    </div>
  );
}
