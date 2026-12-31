import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpDown, Flame, TrendingDown } from 'lucide-react';
import { convertFromUsd, formatMoney, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import InfoTip from './InfoTip';

export default function MarketsProPanels({ markets, currency, rates, isDark }) {
  const [sortBy, setSortBy] = useState('api');
  const [sortDir, setSortDir] = useState('desc');

  const wtiDefault = markets.benchmarks.find((b) => b.id === 'wti')?.priceUsd || 71;
  const rbobDefault = markets.benchmarks.find((b) => b.id === 'rbob')?.priceUsd || 2.04;
  const ulsdDefault = markets.benchmarks.find((b) => b.id === 'ulsd')?.priceUsd || 2.28;

  const [crudeUsd, setCrudeUsd] = useState(wtiDefault);
  const [gasolineGal, setGasolineGal] = useState(rbobDefault);
  const [dieselGal, setDieselGal] = useState(ulsdDefault);

  const crackSpreadUsd = (2 * gasolineGal * 42 + dieselGal * 42 - 3 * crudeUsd) / 3;

  const handleSort = (field) => {
    if (sortBy === field) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(field);
      setSortDir('desc');
    }
  };

  const qualities = useMemo(() => {
    const arr = [...(markets.crudeQualities || [])];
    arr.sort((a, b) => {
      const av = Number(a[sortBy] ?? 0);
      const bv = Number(b[sortBy] ?? 0);
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [markets.crudeQualities, sortBy, sortDir]);

  const futuresData = useMemo(() => {
    const raw = Array.isArray(markets.futuresCurve) ? markets.futuresCurve : [];
    return raw.map((pt) => ({
      tenor: pt.tenor,
      brent: Number((convertFromUsd(pt.brent, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
      wti: Number((convertFromUsd(pt.wti, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
    }));
  }, [markets.futuresCurve, currency, rates]);

  const curveIsBackwardation = useMemo(() => {
    const raw = markets.futuresCurve || [];
    if (raw.length < 2) return false;
    return Number(raw[raw.length - 1].brent) < Number(raw[0].brent);
  }, [markets.futuresCurve]);

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const lineTooltipProps = getTooltipProps(isDark, false);

  return (
    <div className="space-y-6">
      {/* Crack Spread 3-2-1 Calculator */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-center gap-2 mb-1">
          <Flame className="h-4 w-4 text-amberOil" />
          <h2 className="text-base font-semibold">
            Calculadora de Crack Spread 3-2-1
            <InfoTip text="Margen bruto teórico de una refinería: el valor de 2 barriles de gasolina + 1 barril de diésel menos 3 barriles de crudo." />
          </h2>
        </div>
        <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
          Fórmula estándar NYMEX: (2 × Gasolina×42 + 1 × Diésel×42 − 3 × Crudo) / 3
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div>
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Crudo (USD/bbl)
            </label>
            <input
              type="number"
              step="0.5"
              value={crudeUsd}
              onChange={(e) => setCrudeUsd(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>
          <div>
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Gasolina RBOB (USD/gal)
            </label>
            <input
              type="number"
              step="0.05"
              value={gasolineGal}
              onChange={(e) => setGasolineGal(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>
          <div>
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Diésel ULSD (USD/gal)
            </label>
            <input
              type="number"
              step="0.05"
              value={dieselGal}
              onChange={(e) => setDieselGal(Number(e.target.value) || 0)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>
          <div className="rounded-xl border border-amberOil/40 bg-amberOil/10 p-3 text-center">
            <div className="text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
              Margen bruto / bbl
            </div>
            <div
              className={`text-xl font-bold tabular-nums mt-0.5 ${
                crackSpreadUsd >= 18 ? 'text-up' : crackSpreadUsd >= 10 ? 'text-amberOil' : 'text-down'
              }`}
            >
              {formatMoney(crackSpreadUsd, currency, rates)}
            </div>
            <div className="text-[10px] text-lightMuted dark:text-darkMuted mt-0.5">
              {crackSpreadUsd >= 18
                ? 'Favorable para refinadoras'
                : crackSpreadUsd >= 10
                  ? 'Margen normal / estable'
                  : 'Presión sobre refinadoras'}
            </div>
          </div>
        </div>
      </section>

      {/* Futures Curve (Contango vs Backwardation) */}
      {futuresData.length > 0 && (
        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-amberOil" />
                <h2 className="text-base font-semibold">
                  Curva de Futuros estimada ({currency})
                  <InfoTip text="Backwardation: contratos futuros más baratos que el spot (suele indicar oferta física ajustada). Contango: futuros más caros que el spot." />
                </h2>
              </div>
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Estructura Spot a M+12 para Brent y WTI
              </p>
            </div>
            <span
              className={`self-start rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
                curveIsBackwardation
                  ? 'bg-up/15 text-up border-up/30'
                  : 'bg-amberOil/15 text-amberOil border-amberOil/30'
              }`}
            >
              {curveIsBackwardation ? 'Backwardation (mercado ajustado)' : 'Contango'}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
            <div className="lg:col-span-2 overflow-x-auto">
              <div className="min-w-[540px]">
                <div className="w-full h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={futuresData} margin={{ top: 12, right: 20, left: 6, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis
                        dataKey="tenor"
                        tick={{ fill: tickColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: tickColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        domain={['auto', 'auto']}
                        width={currency === 'ARS' ? 72 : 52}
                      />
                      <Tooltip
                        {...lineTooltipProps}
                        formatter={(val, name) => [
                          `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                          name === 'brent' ? 'Brent' : 'WTI',
                        ]}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Line type="monotone" dataKey="brent" name="Brent" stroke="#D4A14E" strokeWidth={2.4} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="wti" name="WTI" stroke="#10B981" strokeWidth={2.4} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                    <th className="text-left py-2 px-2 font-medium">Venc.</th>
                    <th className="text-right py-2 px-2 font-medium">Brent</th>
                    <th className="text-right py-2 px-2 font-medium">WTI</th>
                  </tr>
                </thead>
                <tbody>
                  {futuresData.map((row) => (
                    <tr key={row.tenor} className="border-b border-lightBorder/60 dark:border-darkBorder/60">
                      <td className="py-2 px-2 font-semibold">{row.tenor}</td>
                      <td className="py-2 px-2 text-right tabular-nums text-amberOil">
                        {formatNumber(row.brent, currency === 'ARS' ? 0 : 2)}
                      </td>
                      <td className="py-2 px-2 text-right tabular-nums text-up">
                        {formatNumber(row.wti, currency === 'ARS' ? 0 : 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Crude Qualities Table */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold">
            Calidades de Crudo Internacional y Local
            <InfoTip text="A mayor gravedad °API el crudo es más liviano; a menor % de azufre es más dulce y fácil de refinar." />
          </h2>
          <p className="text-xs text-lightMuted dark:text-darkMuted">
            Comparativa técnica incluyendo los crudos argentinos Medanito (Vaca Muerta) y Escalante (Golfo San Jorge)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2.5 px-2 font-medium">
                  Crudo
                </th>
                <th className="text-left py-2.5 px-2 font-medium">Origen</th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('api')}
                    className="inline-flex items-center gap-1 hover:text-amberOil"
                  >
                    °API <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('sulfurPct')}
                    className="inline-flex items-center gap-1 hover:text-amberOil"
                  >
                    % Azufre <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-left py-2.5 px-2 font-medium">Tipo</th>
                <th className="text-right py-2.5 px-2 font-medium">Dif. vs Brent</th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('priceUsd')}
                    className="inline-flex items-center gap-1 hover:text-amberOil"
                  >
                    Precio ref. <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-left py-2.5 px-2 font-medium">Refinería típica</th>
              </tr>
            </thead>
            <tbody>
              {qualities.map((q) => {
                const isArg = q.origin.includes('Argentina');
                return (
                  <tr
                    key={q.name}
                    className={`border-b border-lightBorder/60 dark:border-darkBorder/60 ${
                      isArg ? 'bg-amberOil/10' : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                    }`}
                  >
                    <td
                      className={`sticky left-0 ${
                        isArg ? 'bg-amberOil/10 text-amberOil' : 'bg-lightCard dark:bg-darkCard'
                      } py-2.5 px-2 font-bold whitespace-nowrap`}
                    >
                      {q.name}
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap text-lightMuted dark:text-darkMuted">
                      {q.origin}
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                      {formatNumber(q.api, 1)}°
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {formatNumber(q.sulfurPct, 2)}%
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="rounded-full px-2 py-0.5 text-[10px] font-medium border border-lightBorder dark:border-darkBorder">
                        {q.classification}
                      </span>
                    </td>
                    <td
                      className={`py-2.5 px-2 text-right tabular-nums whitespace-nowrap ${
                        q.differentialUsd < 0 ? 'text-down' : 'text-lightMuted dark:text-darkMuted'
                      }`}
                    >
                      {q.differentialUsd > 0 ? '+' : ''}
                      {formatMoney(q.differentialUsd, currency, rates)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatMoney(q.priceUsd, currency, rates)}
                    </td>
                    <td className="py-2.5 px-2 text-xs text-lightMuted dark:text-darkMuted min-w-[200px]">
                      {q.use}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
