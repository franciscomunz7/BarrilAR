import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, DollarSign, Flame, RotateCcw, TrendingUp } from 'lucide-react';
import { formatMoney, formatNumber, getCurrencyMultiplier } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';

const PRESETS = {
  shale: {
    id: 'shale',
    label: 'Shale Vaca Muerta',
    desc: 'Pozo horizontal no convencional (~2.800 m rama lateral, ~45 etapas de fractura). Alta producción inicial y declinación pronunciada.',
    capexM: 14.5,
    ip30: 1100,
    declinePct: 60,
    liftingCost: 6.0,
    royaltiesPct: 20,
  },
  convencional: {
    id: 'convencional',
    label: 'Convencional',
    desc: 'Pozo vertical tradicional en cuenca madura (ej. Golfo San Jorge). Menor CAPEX inicial, producción más baja y declinación suave.',
    capexM: 3.5,
    ip30: 120,
    declinePct: 15,
    liftingCost: 15.0,
    royaltiesPct: 20,
  },
};

function SliderField({ label, value, min, max, step, unit, onChange, hint }) {
  return (
    <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <label className="text-xs font-medium text-lightMuted dark:text-darkMuted">
          {label}
        </label>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={value}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (Number.isFinite(v)) {
                onChange(Math.max(min, Math.min(max, v)));
              }
            }}
            className="w-20 rounded-md border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2 py-0.5 text-right text-xs font-bold tabular-nums focus:outline-none focus:border-amberOil"
          />
          <span className="text-[11px] text-lightMuted dark:text-darkMuted whitespace-nowrap">
            {unit}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-amberOil cursor-pointer"
      />
      {hint && (
        <div className="mt-1 text-[10px] text-lightMuted dark:text-darkMuted">
          {hint}
        </div>
      )}
    </div>
  );
}

export default function WellEconomicSimulator({ currency, rates, isDark, defaultOilPrice = 72 }) {
  const [wellType, setWellType] = useState('shale');
  const [capexM, setCapexM] = useState(PRESETS.shale.capexM);
  const [ip30, setIp30] = useState(PRESETS.shale.ip30);
  const [declinePct, setDeclinePct] = useState(PRESETS.shale.declinePct);
  const [oilPrice, setOilPrice] = useState(Math.round(defaultOilPrice || 72));
  const [liftingCost, setLiftingCost] = useState(PRESETS.shale.liftingCost);
  const [royaltiesPct, setRoyaltiesPct] = useState(PRESETS.shale.royaltiesPct);

  const applyPreset = (type) => {
    const p = PRESETS[type];
    if (!p) return;
    setWellType(type);
    setCapexM(p.capexM);
    setIp30(p.ip30);
    setDeclinePct(p.declinePct);
    setLiftingCost(p.liftingCost);
    setRoyaltiesPct(p.royaltiesPct);
  };

  const resetAll = () => {
    applyPreset(wellType);
    setOilPrice(Math.round(defaultOilPrice || 72));
  };

  const sim = useMemo(() => {
    const safeCapexUsd = Math.max(0.1, Number(capexM) || 0) * 1_000_000;
    const safeIp30 = Math.max(1, Number(ip30) || 1);
    const safeDecline = Math.max(0, Math.min(90, Number(declinePct) || 0)) / 100;
    const safeOil = Math.max(1, Number(oilPrice) || 1);
    const safeLifting = Math.max(0, Number(liftingCost) || 0);
    const safeRoy = Math.max(0, Math.min(75, Number(royaltiesPct) || 0)) / 100;

    const daysPerMonth = 30.4375;
    let cumBbls = 0;
    let cumNetRevUsd = 0;
    let cumCashFlowUsd = -safeCapexUsd;
    let paybackMonths = null;

    let cumBbls1y = 0;
    let cumBbls3y = 0;
    let cumBbls5y = 0;

    const annualData = [
      {
        label: 'Año 0',
        annualFlowM: -safeCapexUsd / 1_000_000,
        cumFlowM: -safeCapexUsd / 1_000_000,
        prodKbbl: 0,
      },
    ];

    for (let year = 1; year <= 5; year += 1) {
      let yearBbls = 0;
      let yearFlowUsd = 0;
      for (let mInYear = 1; mInYear <= 12; mInYear += 1) {
        const m = (year - 1) * 12 + mInYear;
        const dailyRate = safeIp30 * Math.pow(1 - safeDecline, (m - 1) / 12);
        const monthBbls = dailyRate * daysPerMonth;
        const monthNetRev = monthBbls * safeOil * (1 - safeRoy);
        const monthOpex = monthBbls * safeLifting;
        const monthFlow = monthNetRev - monthOpex;

        const prevCumCash = cumCashFlowUsd;
        cumBbls += monthBbls;
        cumNetRevUsd += monthNetRev;
        cumCashFlowUsd += monthFlow;
        yearBbls += monthBbls;
        yearFlowUsd += monthFlow;

        if (paybackMonths === null && cumCashFlowUsd >= 0) {
          const frac = monthFlow > 0 ? Math.abs(prevCumCash) / monthFlow : 0;
          paybackMonths = Math.max(1, Number((m - 1 + frac).toFixed(1)));
        }
      }

      if (year === 1) cumBbls1y = cumBbls;
      if (year === 3) cumBbls3y = cumBbls;
      if (year === 5) cumBbls5y = cumBbls;

      annualData.push({
        label: `Año ${year}`,
        annualFlowM: Number((yearFlowUsd / 1_000_000).toFixed(2)),
        cumFlowM: Number((cumCashFlowUsd / 1_000_000).toFixed(2)),
        prodKbbl: Number((yearBbls / 1000).toFixed(1)),
      });
    }

    const totalUnitCost = safeLifting + safeCapexUsd / Math.max(1, cumBbls5y);
    const breakevenUsd = (1 - safeRoy) > 0 ? totalUnitCost / (1 - safeRoy) : 0;

    return {
      cumKbbl1y: cumBbls1y / 1000,
      cumKbbl3y: cumBbls3y / 1000,
      cumKbbl5y: cumBbls5y / 1000,
      cumNetRevUsd,
      finalCashFlowUsd: cumCashFlowUsd,
      paybackMonths,
      breakevenUsd,
      annualData,
    };
  }, [capexM, ip30, declinePct, oilPrice, liftingCost, royaltiesPct]);

  const mult = getCurrencyMultiplier(currency, rates) || 1;
  const chartColors = getChartColors(isDark);
  const tooltipProps = getTooltipProps(isDark);

  const chartSeries = useMemo(
    () =>
      sim.annualData.map((d) => ({
        ...d,
        annualFlowCurM: Number((d.annualFlowM * mult).toFixed(2)),
        cumFlowCurM: Number((d.cumFlowM * mult).toFixed(2)),
      })),
    [sim.annualData, mult]
  );

  const formatCompactCurM = (valM) => {
    const num = Number(valM);
    if (!Number.isFinite(num)) return '-';
    const abs = Math.abs(num);
    const sign = num < 0 ? '-' : '';
    if (currency === 'ARS' || abs >= 1000) {
      return `${sign}${formatNumber(abs, abs >= 100 ? 0 : 1)}M`;
    }
    return `${sign}${formatNumber(abs, 1)}M`;
  };

  const presetInfo = PRESETS[wellType];

  return (
    <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
            <Activity className="h-4 w-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-semibold">
              Simulador Económico de Pozo / Producción Petrolera
            </h2>
            <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
              Modelo simplificado a 5 años para evaluar rentabilidad de un pozo Shale (Vaca Muerta) vs. Convencional en {currency}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {Object.values(PRESETS).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
                wellType === p.id
                  ? 'bg-amberOil text-darkBg border-amberOil'
                  : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            onClick={resetAll}
            title="Restablecer valores del preset"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs border border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-amberOil transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <p className="mb-4 rounded-lg bg-lightBg/70 dark:bg-darkBg/60 border border-lightBorder/70 dark:border-darkBorder/70 px-3 py-2 text-[11px] text-lightMuted dark:text-darkMuted">
        <span className="font-semibold text-lightText dark:text-darkText">{presetInfo.label}:</span>{' '}
        {presetInfo.desc}
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Controls */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <SliderField
            label="Inversión inicial (CAPEX)"
            value={capexM}
            min={1}
            max={30}
            step={0.5}
            unit="US$ M"
            onChange={setCapexM}
            hint="Perforación, terminación y tie-in del pozo"
          />
          <SliderField
            label="Producción inicial (IP30)"
            value={ip30}
            min={30}
            max={2500}
            step={10}
            unit="bbl/d"
            onChange={setIp30}
            hint="Caudal promedio diario de los primeros 30 días"
          />
          <SliderField
            label="Declinación anual"
            value={declinePct}
            min={5}
            max={85}
            step={1}
            unit="%"
            onChange={setDeclinePct}
            hint="Ritmo exponencial de caída anual del caudal"
          />
          <SliderField
            label="Precio del barril realizado"
            value={oilPrice}
            min={25}
            max={140}
            step={1}
            unit="US$/bbl"
            onChange={setOilPrice}
            hint="Precio neto percibido por el productor"
          />
          <SliderField
            label="Lifting Cost (OPEX)"
            value={liftingCost}
            min={2}
            max={40}
            step={0.5}
            unit="US$/bbl"
            onChange={setLiftingCost}
            hint="Costo operativo directo de extracción por barril"
          />
          <SliderField
            label="Regalías + Retenciones"
            value={royaltiesPct}
            min={0}
            max={45}
            step={1}
            unit="%"
            onChange={setRoyaltiesPct}
            hint="Porcentaje descontado sobre ingresos brutos"
          />
        </div>

        {/* Outputs + Chart */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted mb-1">
                <Flame className="h-3 w-3 text-amberOil" />
                Payback
              </div>
              <div
                className={`text-lg font-bold tabular-nums ${
                  sim.paybackMonths !== null && sim.paybackMonths <= 36
                    ? 'text-up'
                    : sim.paybackMonths !== null
                      ? 'text-amberOil'
                      : 'text-down'
                }`}
              >
                {sim.paybackMonths !== null
                  ? `${formatNumber(sim.paybackMonths, 1)} m`
                  : '> 60 m'}
              </div>
              <div className="text-[10px] text-lightMuted dark:text-darkMuted">
                Recupero de inversión
              </div>
            </div>

            <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted mb-1">
                <TrendingUp className="h-3 w-3 text-amberOil" />
                Breakeven
              </div>
              <div
                className={`text-lg font-bold tabular-nums ${
                  sim.breakevenUsd <= oilPrice ? 'text-up' : 'text-down'
                }`}
              >
                {formatMoney(sim.breakevenUsd, currency, rates, 1)}
              </div>
              <div className="text-[10px] text-lightMuted dark:text-darkMuted">
                Por barril ({currency}/bbl)
              </div>
            </div>

            <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
              <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted mb-1">
                <DollarSign className="h-3 w-3 text-amberOil" />
                Ingresos netos 5A
              </div>
              <div className="text-lg font-bold tabular-nums">
                {formatCompactCurM((sim.cumNetRevUsd / 1_000_000) * mult)}
              </div>
              <div className="text-[10px] text-lightMuted dark:text-darkMuted">
                En {currency} (millones)
              </div>
            </div>

            <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
              <div className="text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted mb-1">
                Flujo neto 5A
              </div>
              <div
                className={`text-lg font-bold tabular-nums ${
                  sim.finalCashFlowUsd >= 0 ? 'text-up' : 'text-down'
                }`}
              >
                {sim.finalCashFlowUsd >= 0 ? '+' : ''}
                {formatCompactCurM((sim.finalCashFlowUsd / 1_000_000) * mult)}
              </div>
              <div className="text-[10px] text-lightMuted dark:text-darkMuted">
                Acumulado ({currency} M)
              </div>
            </div>
          </div>

          {/* Cumulative Production Strip */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Prod. acumulada 1 año', val: sim.cumKbbl1y },
              { label: 'Prod. acumulada 3 años', val: sim.cumKbbl3y },
              { label: 'Prod. acumulada 5 años', val: sim.cumKbbl5y },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 px-3 py-2 text-center"
              >
                <div className="text-[10px] text-lightMuted dark:text-darkMuted">
                  {item.label}
                </div>
                <div className="text-sm font-bold tabular-nums mt-0.5">
                  {formatNumber(item.val, 1)}{' '}
                  <span className="text-[11px] font-medium text-lightMuted dark:text-darkMuted">
                    kbbl
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Cash flow chart */}
          <div className="rounded-xl border border-lightBorder dark:border-darkBorder p-4 flex-1 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-xs font-semibold">
                  Flujo de caja anual y acumulado (en millones de {currency})
                </h3>
                <p className="text-[11px] text-lightMuted dark:text-darkMuted">
                  Barras: flujo anual neto · Línea: flujo acumulado descontando CAPEX inicial
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-lightMuted dark:text-darkMuted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amberOil" /> Flujo anual
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-0.5 w-4 bg-emerald-500" /> Acumulado
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[520px] w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartSeries}
                    margin={{ top: 12, right: 20, left: 10, bottom: 8 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fill: chartColors.tick, fontSize: 11 }}
                      axisLine={{ stroke: chartColors.grid }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: chartColors.tick, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${formatNumber(v, 0)}M`}
                    />
                    <ReferenceLine y={0} stroke={chartColors.muted} strokeDasharray="4 4" />
                    <Tooltip
                      {...tooltipProps}
                      formatter={(value, name, item) => {
                        const suffix = `M ${currency}`;
                        if (name === 'annualFlowCurM') {
                          return [
                            `${formatNumber(value, 2)} ${suffix} (${formatNumber(item?.payload?.prodKbbl || 0, 1)} kbbl)`,
                            'Flujo anual',
                          ];
                        }
                        return [`${formatNumber(value, 2)} ${suffix}`, 'Flujo acumulado'];
                      }}
                    />
                    <Bar
                      dataKey="annualFlowCurM"
                      fill="#D4A14E"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={42}
                    />
                    <Line
                      type="monotone"
                      dataKey="cumFlowCurM"
                      stroke="#10B981"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#10B981', strokeWidth: 0 }}
                      activeDot={{ r: 6 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <p className="mt-2 text-[10px] text-lightMuted dark:text-darkMuted">
              * Simulación orientativa sin descuento financiero (NPV) ni impuesto a las ganancias; valores expresados en {currency} al tipo de cambio de referencia actual.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
