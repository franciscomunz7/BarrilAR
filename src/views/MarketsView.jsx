import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChangePill, DataStatusBadge, ViewToggle } from '../components/UI';
import { formatDateAr, formatMoney, formatNumber } from '../utils/format';

const CATEGORIES = ['Todos', 'Crudos', 'Gas', 'Refinados'];

export default function MarketsView({ markets, currency, isDark }) {
  const [category, setCategory] = useState('Todos');
  const [mode, setMode] = useState('cards');
  const [selectedId, setSelectedId] = useState('brent');

  const rate = markets.usdArsRate || 1;
  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#13161C' : '#FFFFFF';
  const tooltipBorder = isDark ? '#232833' : '#E3E6EC';

  const filtered = useMemo(() => {
    if (category === 'Todos') return markets.benchmarks;
    return markets.benchmarks.filter((b) => b.category === category);
  }, [markets.benchmarks, category]);

  const activeBenchmark =
    markets.benchmarks.find((b) => b.id === selectedId) || markets.benchmarks[0];

  const historyData = useMemo(() => {
    return (activeBenchmark?.history || []).map((pt) => ({
      date: formatDateAr(pt.date),
      price: currency === 'ARS' ? Number((pt.price * rate).toFixed(0)) : pt.price,
    }));
  }, [activeBenchmark, currency, rate]);

  const spreadData = useMemo(() => {
    return (markets.spreadHistory || []).map((pt) => ({
      date: formatDateAr(pt.date),
      spread: currency === 'ARS' ? Number((pt.spread * rate).toFixed(0)) : pt.spread,
    }));
  }, [markets.spreadHistory, currency, rate]);

  const latestSpread = markets.spreadHistory?.[markets.spreadHistory.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Mercados & Energía</h1>
          <p className="text-sm text-lightMuted dark:text-darkMuted">
            Cotizaciones de referencia en {currency} · TC: ARS {formatNumber(rate, 2)} (
            {markets.usdArsSource})
          </p>
        </div>
        <DataStatusBadge isSample={markets.isSample} lastUpdated={markets.lastUpdated} />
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
          {filtered.map((item) => (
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
              <div className="text-xl font-bold tabular-nums my-2">
                {formatMoney(item.priceUsd, currency, rate)}
              </div>
              <div className="grid grid-cols-3 gap-1 text-[11px] text-lightMuted dark:text-darkMuted border-t border-lightBorder/60 dark:border-darkBorder/60 pt-2">
                <div>
                  <span className="block">1S</span>
                  <span className={item.change1w >= 0 ? 'text-up' : 'text-down'}>
                    {formatNumber(item.change1w, 1)}%
                  </span>
                </div>
                <div>
                  <span className="block">1M</span>
                  <span className={item.change1m >= 0 ? 'text-up' : 'text-down'}>
                    {formatNumber(item.change1m, 1)}%
                  </span>
                </div>
                <div>
                  <span className="block">1A</span>
                  <span className={item.change1y >= 0 ? 'text-up' : 'text-down'}>
                    {formatNumber(item.change1y, 1)}%
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                <th className="text-left py-2.5 px-2 font-medium">Referencia</th>
                <th className="text-left py-2.5 px-2 font-medium">Categoría</th>
                <th className="text-right py-2.5 px-2 font-medium">Precio ({currency})</th>
                <th className="text-right py-2.5 px-2 font-medium">Día</th>
                <th className="text-right py-2.5 px-2 font-medium">1S</th>
                <th className="text-right py-2.5 px-2 font-medium">1M</th>
                <th className="text-right py-2.5 px-2 font-medium">1A</th>
                <th className="text-right py-2.5 px-2 font-medium">Rango 52S (USD)</th>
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
                  <td className="py-2.5 px-2 text-xs text-lightMuted dark:text-darkMuted">
                    {item.category}
                  </td>
                  <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                    {formatMoney(item.priceUsd, currency, rate)}
                  </td>
                  <td className="py-2.5 px-2 text-right">
                    <ChangePill value={item.change1d} compact />
                  </td>
                  <td className="py-2.5 px-2 text-right text-xs tabular-nums">
                    <span className={item.change1w >= 0 ? 'text-up' : 'text-down'}>
                      {formatNumber(item.change1w, 2)}%
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right text-xs tabular-nums">
                    <span className={item.change1m >= 0 ? 'text-up' : 'text-down'}>
                      {formatNumber(item.change1m, 2)}%
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right text-xs tabular-nums">
                    <span className={item.change1y >= 0 ? 'text-up' : 'text-down'}>
                      {formatNumber(item.change1y, 2)}%
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-right text-xs text-lightMuted dark:text-darkMuted tabular-nums">
                    {formatNumber(item.low52w, 2)} – {formatNumber(item.high52w, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Historical chart + Spread panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold">
              Evolución histórica: {activeBenchmark?.name}
            </h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {activeBenchmark?.description} · Fuente: {activeBenchmark?.source}
            </p>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      width={currency === 'ARS' ? 68 : 48}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      formatter={(val) => [
                        `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                        activeBenchmark?.name,
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#D4A14E"
                      strokeWidth={2.2}
                      dot={false}
                      activeDot={{ r: 4, fill: '#D4A14E' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col">
          <h2 className="text-base font-semibold">Spread Brent–WTI</h2>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-3">
            Diferencial entre el crudo internacional y el estadounidense
          </p>
          <div className="text-3xl font-bold text-amberOil tabular-nums mb-1">
            {formatMoney(latestSpread?.spread, currency, rate)}
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
            por barril al {formatDateAr(latestSpread?.date)}
          </p>

          <div className="w-full h-72 mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spreadData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="spreadGrad" x1="0" y1="0" x2="0" y2="1">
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
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={currency === 'ARS' ? 56 : 36}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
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
                  fill="url(#spreadGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
