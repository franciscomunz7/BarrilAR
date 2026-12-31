import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, ChevronDown, ChevronUp, Flame, Newspaper } from 'lucide-react';
import { ChangePill, DataStatusBadge, ViewToggle } from '../components/UI';
import { formatDateAr, formatMoney, formatNumber } from '../utils/format';

const RANGE_OPTIONS = [
  { id: '3M', label: '3M', slice: 4 },
  { id: '6M', label: '6M', slice: 6 },
  { id: '1A', label: '1A', slice: 12 },
];

export default function HomeView({
  markets,
  companies,
  argentina,
  globalData,
  currency,
  onCurrencyChange,
  onNavigate,
  onSelectCompany,
  isDark,
}) {
  const [range, setRange] = useState('1A');
  const [stocksMode, setStocksMode] = useState('cards');
  const [showAllNews, setShowAllNews] = useState(false);

  const brent = markets.benchmarks.find((b) => b.id === 'brent');
  const wti = markets.benchmarks.find((b) => b.id === 'wti');
  const henryHub = markets.benchmarks.find((b) => b.id === 'henry-hub');
  const rate = markets.usdArsRate || 1;

  const chartData = useMemo(() => {
    const opt = RANGE_OPTIONS.find((o) => o.id === range) || RANGE_OPTIONS[2];
    const base = markets.spreadHistory || [];
    const sliced = base.slice(-opt.slice);
    return sliced.map((pt) => ({
      date: formatDateAr(pt.date),
      brent: currency === 'ARS' ? Number((pt.brent * rate).toFixed(0)) : pt.brent,
      wti: currency === 'ARS' ? Number((pt.wti * rate).toFixed(0)) : pt.wti,
    }));
  }, [markets.spreadHistory, range, currency, rate]);

  const visibleNews = showAllNews ? globalData.news : globalData.news.slice(0, 3);
  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#13161C' : '#FFFFFF';
  const tooltipBorder = isDark ? '#232833' : '#E3E6EC';

  return (
    <div className="space-y-6">
      {/* Banner */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <DataStatusBadge isSample={markets.isSample} lastUpdated={markets.lastUpdated} />
              <span className="text-xs text-lightMuted dark:text-darkMuted">
                TC ref.: ARS {formatNumber(rate, 2)} ({markets.usdArsSource})
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Inteligencia energética global y{' '}
              <span className="text-amberOil">Vaca Muerta</span>
            </h1>
            <p className="text-sm text-lightMuted dark:text-darkMuted max-w-2xl">
              Seguimiento unificado de crudos de referencia, gas natural, acciones petroleras y
              producción argentina en tiempo real de referencia.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start md:self-center">
            <span className="text-xs font-medium text-lightMuted dark:text-darkMuted">Moneda:</span>
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              {['USD', 'ARS'].map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => onCurrencyChange(cur)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                    currency === cur
                      ? 'bg-amberOil text-darkBg shadow-sm'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4 KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Brent Spot',
            value: formatMoney(brent?.priceUsd, currency, rate),
            sub: 'USD / bbl · Ref. global',
            change: brent?.change1d,
            onClick: () => onNavigate('markets'),
          },
          {
            label: 'WTI Spot',
            value: formatMoney(wti?.priceUsd, currency, rate),
            sub: 'USD / bbl · Ref. EE.UU.',
            change: wti?.change1d,
            onClick: () => onNavigate('markets'),
          },
          {
            label: 'Henry Hub',
            value: formatMoney(henryHub?.priceUsd, currency, rate),
            sub: 'Gas natural · MMBtu',
            change: henryHub?.change1d,
            onClick: () => onNavigate('markets'),
          },
          {
            label: 'Vaca Muerta',
            value: `${formatNumber(argentina.summary.vacaMuertaSharePct, 1)}%`,
            sub: `${formatNumber(argentina.summary.oilKbblD, 1)} kbbl/d totales`,
            change: argentina.summary.oilChangeYoY,
            onClick: () => onNavigate('argentina'),
          },
        ].map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={kpi.onClick}
            className="text-left rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 hover:border-amberOil/60 transition-colors"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-lightMuted dark:text-darkMuted uppercase tracking-wider">
                {kpi.label}
              </span>
              <ChangePill value={kpi.change} compact />
            </div>
            <div className="text-2xl font-bold tabular-nums tracking-tight">{kpi.value}</div>
            <div className="text-xs text-lightMuted dark:text-darkMuted mt-1">{kpi.sub}</div>
          </button>
        ))}
      </section>

      {/* Chart + Vaca Muerta summary */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold">Brent vs WTI ({currency})</h2>
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Evolución comparada de los dos principales crudos de referencia
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    range === opt.id
                      ? 'bg-lightCard dark:bg-darkCard text-amberOil shadow-sm'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="brentGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D4A14E" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#D4A14E" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="wtiGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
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
                      formatter={(val, name) => [
                        `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                        name === 'brent' ? 'Brent' : 'WTI',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="brent"
                      stroke="#D4A14E"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#brentGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="wti"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#wtiGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-amberOil mb-2">
              <Flame className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Foco Argentina
              </span>
            </div>
            <h2 className="text-lg font-semibold mb-1">Pulso de Vaca Muerta</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
              {argentina.source}
            </p>

            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-lightBorder dark:border-darkBorder pb-2">
                <span className="text-xs text-lightMuted dark:text-darkMuted">Petróleo total</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatNumber(argentina.summary.oilKbblD, 1)} kbbl/d
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-lightBorder dark:border-darkBorder pb-2">
                <span className="text-xs text-lightMuted dark:text-darkMuted">Gas natural</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatNumber(argentina.summary.gasMMm3D, 1)} MMm³/d
                </span>
              </div>
              <div className="flex items-center justify-between border-b border-lightBorder dark:border-darkBorder pb-2">
                <span className="text-xs text-lightMuted dark:text-darkMuted">Exportaciones</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatNumber(argentina.summary.exportsKbblD, 1)} kbbl/d
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-lightMuted dark:text-darkMuted">Pozos activos</span>
                <span className="text-sm font-semibold tabular-nums">
                  {argentina.summary.activeWells.toLocaleString('es-AR')}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('argentina')}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amberOil hover:bg-amberOil-hover px-4 py-2.5 text-sm font-semibold text-darkBg transition-colors"
          >
            Explorar Argentina & Vaca Muerta
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Featured Stocks */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold">Empresas destacadas</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Hacé clic en una compañía para ver su ficha financiera y operativa
            </p>
          </div>
          <ViewToggle mode={stocksMode} onChange={setStocksMode} />
        </div>

        {stocksMode === 'cards' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {companies.companies.map((c) => (
              <button
                key={c.ticker}
                type="button"
                onClick={() => {
                  onSelectCompany(c.ticker);
                  onNavigate('stocks');
                }}
                className="text-left rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-4 hover:border-amberOil/60 transition-colors"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="text-sm font-bold">{c.ticker}</div>
                    <div className="text-xs text-lightMuted dark:text-darkMuted">{c.name}</div>
                  </div>
                  <ChangePill value={c.change1d} compact />
                </div>
                <div className="flex items-baseline justify-between mt-3">
                  <span className="text-lg font-bold tabular-nums">
                    {formatMoney(c.priceUsd, currency, rate)}
                  </span>
                  <span className="text-[11px] text-lightMuted dark:text-darkMuted">
                    {c.country}
                  </span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                  <th className="text-left py-2.5 px-2 font-medium">Ticker</th>
                  <th className="text-left py-2.5 px-2 font-medium">Empresa</th>
                  <th className="text-right py-2.5 px-2 font-medium">Precio ({currency})</th>
                  <th className="text-right py-2.5 px-2 font-medium">Día</th>
                  <th className="text-right py-2.5 px-2 font-medium">1A</th>
                  <th className="text-right py-2.5 px-2 font-medium">Cap. (B USD)</th>
                </tr>
              </thead>
              <tbody>
                {companies.companies.map((c) => (
                  <tr
                    key={c.ticker}
                    onClick={() => {
                      onSelectCompany(c.ticker);
                      onNavigate('stocks');
                    }}
                    className="border-b border-lightBorder/60 dark:border-darkBorder/60 hover:bg-lightBg dark:hover:bg-darkBg/60 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-2 font-bold text-amberOil">{c.ticker}</td>
                    <td className="py-2.5 px-2">{c.name}</td>
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                      {formatMoney(c.priceUsd, currency, rate)}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChangePill value={c.change1d} compact />
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChangePill value={c.change1y} compact />
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {formatNumber(c.marketCapB, 1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Latest news */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-amberOil" />
            <h2 className="text-base font-semibold">Últimas noticias</h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('global')}
            className="text-xs font-medium text-amberOil hover:text-amberOil-hover"
          >
            Ver feed completo
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {visibleNews.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/40 dark:bg-darkBg/40 p-4 flex flex-col justify-between"
            >
              <div>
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
                    {formatDateAr(item.date)}
                  </span>
                </div>
                <h3 className="text-sm font-semibold leading-snug mb-2">{item.title}</h3>
                <p className="text-xs text-lightMuted dark:text-darkMuted">{item.summary}</p>
              </div>
              <div className="mt-3 pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60 text-[11px] text-lightMuted dark:text-darkMuted">
                {item.topic} · {item.source}
              </div>
            </article>
          ))}
        </div>

        {globalData.news.length > 3 && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setShowAllNews((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder px-4 py-1.5 text-xs font-medium hover:border-amberOil/60 transition-colors"
            >
              {showAllNews ? (
                <>
                  Ver menos <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Ver más noticias <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
