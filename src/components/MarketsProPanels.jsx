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
import { ArrowDown, ArrowUp, ArrowUpDown, Droplets, TrendingDown } from 'lucide-react';
import { convertFromUsd, formatMoney, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import InfoTip from './InfoTip';

export default function MarketsProPanels({ markets, currency, rates, isDark }) {
  const [sortBy, setSortBy] = useState('api');
  const [sortDir, setSortDir] = useState('desc');

  const safeMarkets = markets && typeof markets === 'object' ? markets : {};

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'origin' ? 'asc' : 'desc');
    }
  };

  const qualities = useMemo(() => {
    const arr = Array.isArray(safeMarkets.crudeQualities) ? [...safeMarkets.crudeQualities] : [];
    arr.sort((a, b) => {
      if (sortBy === 'origin') {
        const cmp = String(a?.origin ?? '').localeCompare(String(b?.origin ?? ''), 'es', {
          sensitivity: 'base',
        });
        return sortDir === 'asc' ? cmp : -cmp;
      }
      const av = Number(a?.[sortBy] ?? 0);
      const bv = Number(b?.[sortBy] ?? 0);
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [safeMarkets.crudeQualities, sortBy, sortDir]);

  const futuresData = useMemo(() => {
    const raw = Array.isArray(safeMarkets.futuresCurve) ? safeMarkets.futuresCurve : [];
    return raw.map((pt) => ({
      tenor: pt.tenor,
      brent: Number((convertFromUsd(pt.brent, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
      wti: Number((convertFromUsd(pt.wti, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
    }));
  }, [safeMarkets.futuresCurve, currency, rates]);

  const curveIsBackwardation = useMemo(() => {
    const raw = Array.isArray(safeMarkets.futuresCurve) ? safeMarkets.futuresCurve : [];
    if (raw.length < 2) return false;
    return Number(raw[raw.length - 1]?.brent) < Number(raw[0]?.brent);
  }, [safeMarkets.futuresCurve]);

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const lineTooltipProps = getTooltipProps(isDark, false);

  const renderSortIcon = (field) => {
    if (sortBy !== field) return <ArrowUpDown className="h-3 w-3 opacity-60" />;
    return sortDir === 'desc' ? (
      <ArrowDown className="h-3 w-3 text-amberOil" />
    ) : (
      <ArrowUp className="h-3 w-3 text-amberOil" />
    );
  };

  return (
    <div className="space-y-6">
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
          <div className="flex items-center gap-2 mb-1">
            <Droplets className="h-4 w-4 text-amberOil shrink-0" />
            <h2 className="text-base font-semibold flex items-center gap-1.5">
              Calidades de Crudo Internacional y Local
              <InfoTip text="A mayor gravedad °API el crudo es más liviano; a menor % de azufre es más dulce y fácil de refinar." />
            </h2>
          </div>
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
                <th className="text-left py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('origin')}
                    className={`inline-flex items-center gap-1 hover:text-amberOil ${
                      sortBy === 'origin' ? 'text-amberOil font-semibold' : ''
                    }`}
                  >
                    Origen {renderSortIcon('origin')}
                  </button>
                </th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('api')}
                    className={`inline-flex items-center gap-1 hover:text-amberOil ${
                      sortBy === 'api' ? 'text-amberOil font-semibold' : ''
                    }`}
                  >
                    °API {renderSortIcon('api')}
                  </button>
                </th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('sulfurPct')}
                    className={`inline-flex items-center gap-1 hover:text-amberOil ${
                      sortBy === 'sulfurPct' ? 'text-amberOil font-semibold' : ''
                    }`}
                  >
                    % Azufre {renderSortIcon('sulfurPct')}
                  </button>
                </th>
                <th className="text-left py-2.5 px-2 font-medium">Tipo</th>
                <th className="text-right py-2.5 px-2 font-medium">Dif. vs Brent</th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('priceUsd')}
                    className={`inline-flex items-center gap-1 hover:text-amberOil ${
                      sortBy === 'priceUsd' ? 'text-amberOil font-semibold' : ''
                    }`}
                  >
                    Precio ref. {renderSortIcon('priceUsd')}
                  </button>
                </th>
                <th className="text-left py-2.5 px-2 font-medium">Refinería típica</th>
              </tr>
            </thead>
            <tbody>
              {qualities.map((q) => {
                const isArg = String(q?.origin ?? '').includes('Argentina');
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
                        Number(q.differentialUsd) < 0 ? 'text-down' : 'text-lightMuted dark:text-darkMuted'
                      }`}
                    >
                      {Number(q.differentialUsd) > 0 ? '+' : ''}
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
