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
import { Calculator, Droplets, Fuel, TrendingUp } from 'lucide-react';
import {
  formatMoney,
  formatNumber,
  getCurrencyMultiplier,
} from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import CompanyLogo from '../components/CompanyLogo';
import CommodityIcon from '../components/CommodityIcon';
import CrackSpreadCalculator from '../components/CrackSpreadCalculator';
import MiningToolsPanel from '../components/MiningToolsPanel';
import WellEconomicSimulator from '../components/WellEconomicSimulator';
import MoneyToEnergyCalculator from '../components/MoneyToEnergyCalculator';
import { useLanguage } from '../i18n/LanguageContext';

// Conversion factors relative to 1 barrel of oil equivalent (BOE ~ 158.987 L, ~ 5.8 MMBtu, ~ 1.7 MWh, ~ 0.1364 t)
const UNIT_FACTORS = {
  bbl: { label: 'Barril (bbl)', toBbl: 1, group: 'vol' },
  L: { label: 'Litro (L)', toBbl: 1 / 158.987, group: 'vol' },
  gal: { label: 'Galón EE.UU. (gal)', toBbl: 1 / 42, group: 'vol' },
  m3: { label: 'Metro cúbico (m³)', toBbl: 1000 / 158.987, group: 'vol' },
  t: { label: 'Tonelada métrica (t)', toBbl: 7.33, group: 'vol' },
  BOE: { label: 'Barril eq. (BOE)', toBbl: 1, group: 'energy' },
  MMBtu: { label: 'MMBtu', toBbl: 1 / 5.8, group: 'energy' },
  BTU: { label: 'BTU', toBbl: 1 / 5_800_000, group: 'energy' },
  MWh: { label: 'Megavatio-hora (MWh)', toBbl: 1 / 1.7, group: 'energy' },
};

export default function CalculatorsView({ markets, companies, currency, rates, isDark }) {
  const { t } = useLanguage();
  const brent = markets.benchmarks.find((b) => b.id === 'brent');
  const wti = markets.benchmarks.find((b) => b.id === 'wti');
  const brentPriceUsd = brent?.priceUsd || 75;
  const wtiPriceUsd = wti?.priceUsd || 71;

  // 1. Converter state
  const [convValue, setConvValue] = useState('');
  const [convUnit, setConvUnit] = useState(null);

  const safeUnit = convUnit && UNIT_FACTORS[convUnit] ? convUnit : null;
  const parsedConv = parseFloat(convValue);
  const safeVal = safeUnit && Number.isFinite(parsedConv) ? Math.max(0, parsedConv) : 0;

  const convResults = useMemo(() => {
    const bbls = safeUnit ? safeVal * UNIT_FACTORS[safeUnit].toBbl : 0;
    return Object.entries(UNIT_FACTORS).map(([key, meta]) => ({
      key,
      label: meta.label,
      value: safeUnit && Number.isFinite(bbls / meta.toBbl) ? bbls / meta.toBbl : 0,
    }));
  }, [safeVal, safeUnit]);

  const bblEquivPriceUsd = safeUnit ? safeVal * UNIT_FACTORS[safeUnit].toBbl * brentPriceUsd : 0;

  // 2. Barrel-to-Pump simulator
  const [simOilUsd, setSimOilUsd] = useState(Math.round(brentPriceUsd));
  const [simFxArs, setSimFxArs] = useState(Math.round(rates.usdArsRate || 1185));

  const pumpData = useMemo(() => {
    const crudePerLUsd = simOilUsd / 159;
    const refiningPerLUsd = 0.24;
    const taxMarginGasolineUsd = 0.42;
    const taxMarginDieselUsd = 0.34;
    const gasTotalUsd = crudePerLUsd + refiningPerLUsd + taxMarginGasolineUsd;
    const dieselTotalUsd = crudePerLUsd + refiningPerLUsd + taxMarginDieselUsd;
    return {
      crudePerLArs: crudePerLUsd * simFxArs,
      refiningPerLArs: refiningPerLUsd * simFxArs,
      gasTotalArs: gasTotalUsd * simFxArs,
      dieselTotalArs: dieselTotalUsd * simFxArs,
      gasTotalUsd,
      dieselTotalUsd,
    };
  }, [simOilUsd, simFxArs]);

  // 3. Investment & Dividend calculator
  const [invTicker, setInvTicker] = useState('PBR');
  const [invAmountCur, setInvAmountCur] = useState(1000);
  const [invYears, setInvYears] = useState(3);

  const selectedComp = companies.companies.find((c) => c.ticker === invTicker) || companies.companies[0];
  const invMultiplier = getCurrencyMultiplier(currency, rates);
  const invAmountUsd = (Number(invAmountCur) || 0) / (invMultiplier || 1);
  const sharesApprox = selectedComp?.priceUsd ? invAmountUsd / selectedComp.priceUsd : 0;
  const annualDivUsd = invAmountUsd * ((selectedComp?.dividendYield || 0) / 100);
  const totalDivUsd = annualDivUsd * invYears;
  const hist1yGainUsd = invAmountUsd * ((selectedComp?.change1y || 0) / 100);

  // 4. 1Y Return Comparator
  const [compAmountCur, setCompAmountCur] = useState(1000);
  const [showAllComp, setShowAllComp] = useState(false);
  const compData = useMemo(() => {
    const base = Number(compAmountCur) || 1000;
    const rows = companies.companies.map((c) => ({
      name: c.ticker,
      finalVal: Number((base * (1 + (c.change1y || 0) / 100)).toFixed(0)),
      pct: c.change1y || 0,
      isBench: false,
    }));
    rows.push({
      name: 'Brent',
      finalVal: Number((base * (1 + (brent?.change1y || 0) / 100)).toFixed(0)),
      pct: brent?.change1y || 0,
      isBench: true,
    });
    rows.push({
      name: 'WTI',
      finalVal: Number((base * (1 + (wti?.change1y || 0) / 100)).toFixed(0)),
      pct: wti?.change1y || 0,
      isBench: true,
    });
    return rows.sort((a, b) => b.pct - a.pct);
  }, [compAmountCur, companies.companies, brent, wti]);

  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#13161C' : '#FFFFFF';
  const tooltipBorder = isDark ? '#232833' : '#E3E6EC';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.calculators.title}</h1>
        <p className="text-sm text-lightMuted dark:text-darkMuted">
          {t.calculators.subtitle} ({currency})
        </p>
      </div>

      {/* 1. Energy Converter */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
            <Droplets className="h-4 w-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-semibold">Conversor Energético Completo</h2>
            <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
              Equivalencias rápidas entre barriles, litros, energía y volumen
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-4">
          <input
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={convValue}
            onChange={(e) => setConvValue(e.target.value)}
            className="w-full sm:w-44 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
          />
          <select
            value={convUnit || ''}
            onChange={(e) => setConvUnit(e.target.value || null)}
            className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-medium focus:outline-none focus:border-amberOil"
          >
            <option value="">Elegir unidad...</option>
            {Object.entries(UNIT_FACTORS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
          <div className="inline-flex items-center gap-3 self-start sm:self-auto rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 px-3.5 py-2 text-xs">
            <span className="text-lightMuted dark:text-darkMuted whitespace-nowrap">
              Valor Brent actual:
            </span>
            <span className="font-bold text-amberOil tabular-nums whitespace-nowrap">
              {formatMoney(bblEquivPriceUsd, currency, rates)}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {convResults.map((r) => {
            const isSelected = Boolean(safeUnit && r.key === safeUnit);
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => setConvUnit(r.key)}
                aria-pressed={isSelected}
                className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-amberOil bg-amberOil/10 text-lightText dark:text-darkText shadow-sm'
                    : 'border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 hover:border-amberOil/50'
                }`}
              >
                <div className={`text-[11px] ${isSelected ? 'text-amberOil font-semibold' : 'text-lightMuted dark:text-darkMuted'}`}>
                  {r.label}
                </div>
                <div className="text-sm font-bold tabular-nums mt-0.5">
                  {r.value >= 10000
                    ? r.value.toLocaleString('es-AR', { maximumFractionDigits: 0 })
                    : formatNumber(r.value, r.value < 1 ? 4 : 2)}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <MoneyToEnergyCalculator brentPriceUsd={brentPriceUsd} rates={rates} />

      {/* 2. Barrel to Pump Simulator */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
            <Fuel className="h-4 w-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-semibold">Simulador “De Barril a Surtidor”</h2>
            <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
              Cálculo didáctico orientativo de cómo inciden el precio internacional del crudo y el tipo de cambio en un litro de combustible
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">Precio del barril (Brent / WTI)</span>
                <span className="font-bold text-amberOil tabular-nums">USD {simOilUsd} / bbl</span>
              </div>
              <input
                type="range"
                min="40"
                max="130"
                value={simOilUsd}
                onChange={(e) => setSimOilUsd(Number(e.target.value))}
                className="w-full accent-amberOil"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium">Tipo de cambio de referencia</span>
                <span className="font-bold text-amberOil tabular-nums">ARS {simFxArs} / USD</span>
              </div>
              <input
                type="range"
                min="800"
                max="2000"
                step="10"
                value={simFxArs}
                onChange={(e) => setSimFxArs(Number(e.target.value))}
                className="w-full accent-amberOil"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3.5">
              <div className="text-[11px] text-lightMuted dark:text-darkMuted">Nafta ref. / litro</div>
              <div className="text-xl font-bold tabular-nums text-amberOil mt-1">
                ARS {formatNumber(pumpData.gasTotalArs, 0)}
              </div>
              <div className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums mt-0.5">
                ≈ USD {formatNumber(pumpData.gasTotalUsd, 2)} / L
              </div>
            </div>
            <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3.5">
              <div className="text-[11px] text-lightMuted dark:text-darkMuted">Diésel ref. / litro</div>
              <div className="text-xl font-bold tabular-nums text-up mt-1">
                ARS {formatNumber(pumpData.dieselTotalArs, 0)}
              </div>
              <div className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums mt-0.5">
                ≈ USD {formatNumber(pumpData.dieselTotalUsd, 2)} / L
              </div>
            </div>
            <div className="col-span-2 text-[11px] text-lightMuted dark:text-darkMuted rounded-lg bg-lightBg/40 dark:bg-darkBg/40 px-3 py-2 border border-lightBorder/60 dark:border-darkBorder/60">
              Desglose aprox. por litro: crudo{' '}
              <strong className="tabular-nums">ARS {formatNumber(pumpData.crudePerLArs, 0)}</strong>{' '}
              + refinación y logística{' '}
              <strong className="tabular-nums">ARS {formatNumber(pumpData.refiningPerLArs, 0)}</strong>{' '}
              + impuestos/márgenes de referencia.
            </div>
          </div>
        </div>
      </section>

      {/* 3. Investment & Dividend Calculator */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
            <Calculator className="h-4 w-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <h2 className="text-base font-semibold">Calculadora de Inversión & Dividendos Petroleros</h2>
            <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
              Proyección orientativa de acciones, dividendos anuales y variación 1A
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-4">
          <div>
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">Empresa</label>
            <select
              value={invTicker}
              onChange={(e) => setInvTicker(e.target.value)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold focus:outline-none focus:border-amberOil"
            >
              {companies.companies.map((c) => (
                <option key={c.ticker} value={c.ticker}>
                  {c.ticker} · {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Monto a invertir ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={invAmountCur}
              onChange={(e) => setInvAmountCur(e.target.value)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>
          <div>
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Plazo estimado (años)
            </label>
            <input
              type="number"
              min="1"
              max="20"
              value={invYears}
              onChange={(e) => setInvYears(Math.max(1, Number(e.target.value) || 1))}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>
          <div className="rounded-xl bg-lightBg/60 dark:bg-darkBg/60 border border-lightBorder/80 dark:border-darkBorder/80 px-3 py-2 flex items-center gap-2.5">
            <CompanyLogo ticker={selectedComp?.ticker} name={selectedComp?.name} size="md" />
            <div>
              <span className="block text-[10px] text-lightMuted dark:text-darkMuted">Dividend Yield actual</span>
              <span className="text-base font-bold text-amberOil tabular-nums">
                {formatNumber(selectedComp?.dividendYield, 2)}% anual
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3">
            <div className="text-[11px] text-lightMuted dark:text-darkMuted">Acciones aprox.</div>
            <div className="text-lg font-bold tabular-nums">{formatNumber(sharesApprox, 2)}</div>
          </div>
          <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3">
            <div className="text-[11px] text-lightMuted dark:text-darkMuted">Dividendo anual est.</div>
            <div className="text-lg font-bold tabular-nums text-up">
              {formatMoney(annualDivUsd, currency, rates)}
            </div>
          </div>
          <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3">
            <div className="text-[11px] text-lightMuted dark:text-darkMuted">
              Dividendos en {invYears} {invYears === 1 ? 'año' : 'años'}
            </div>
            <div className="text-lg font-bold tabular-nums text-amberOil">
              {formatMoney(totalDivUsd, currency, rates)}
            </div>
          </div>
          <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-3">
            <div className="text-[11px] text-lightMuted dark:text-darkMuted">Ref. variación 1A</div>
            <div
              className={`text-lg font-bold tabular-nums ${
                hist1yGainUsd >= 0 ? 'text-up' : 'text-down'
              }`}
            >
              {hist1yGainUsd >= 0 ? '+' : ''}
              {formatMoney(hist1yGainUsd, currency, rates)}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Quick 1Y Return Comparator */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div className="flex flex-col min-w-0">
              <h2 className="text-base font-semibold">Comparador de Rendimiento Rápido (1 año)</h2>
              <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
                Cuánto tendrías hoy si hubieras invertido {currency} {formatNumber(compAmountCur, 0)} hace 1 año
              </p>
            </div>
          </div>
          <input
            type="number"
            min="100"
            step="100"
            value={compAmountCur}
            onChange={(e) => setCompAmountCur(Number(e.target.value) || 0)}
            className="w-40 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-1.5 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
          />
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={compData}
                  barGap={6}
                  margin={{ top: 16, right: 24, left: 10, bottom: 12 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={getChartColors(isDark).grid}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: getChartColors(isDark).tick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: getChartColors(isDark).tick, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    {...getTooltipProps(isDark, true)}
                    formatter={(val, _n, props) => [
                      `${currency} ${formatNumber(val, 0)} (${props.payload.pct >= 0 ? '+' : ''}${formatNumber(props.payload.pct, 1)}%)`,
                      'Valor final',
                    ]}
                  />
                  <Bar dataKey="finalVal" maxBarSize={36} radius={[6, 6, 0, 0]}>
                    {compData.map((entry) => (
                      <Cell
                        key={entry.name}
                        fill={
                          entry.isBench
                            ? '#64748B'
                            : entry.pct >= 0
                              ? '#10B981'
                              : '#EF4444'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">Activo</th>
                <th className="text-right py-2 px-2 font-medium">Inicial ({currency})</th>
                <th className="text-right py-2 px-2 font-medium">Final est. ({currency})</th>
                <th className="text-right py-2 px-2 font-medium">Ganancia / Pérdida</th>
                <th className="text-right py-2 px-2 font-medium">Var. 1A</th>
                <th className="text-right py-2 px-2 font-medium">Alpha vs Brent</th>
                <th className="text-right py-2 px-2 font-medium">Alpha vs WTI</th>
              </tr>
            </thead>
            <tbody>
              {(showAllComp ? compData : compData.slice(0, 8)).map((row) => {
                const netMoney = row.finalVal - compAmountCur;
                const alphaBrent = row.pct - (brent?.change1y || 0);
                const alphaWti = row.pct - (wti?.change1y || 0);
                return (
                  <tr
                    key={row.name}
                    className="border-b border-lightBorder/60 dark:border-darkBorder/60 hover:bg-lightBg/50 dark:hover:bg-darkBg/50 transition-colors"
                  >
                    <td className="sticky left-0 bg-lightCard dark:bg-darkCard py-2 px-2 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {row.isBench ? (
                          <CommodityIcon id={row.name.toLowerCase()} name={row.name} category="Crudos" size="sm" />
                        ) : (
                          <CompanyLogo ticker={row.name} name={row.name} size="sm" />
                        )}
                        <span className="font-bold text-lightText dark:text-darkText">{row.name}</span>
                      </div>
                    </td>
                    <td className="py-2 px-2 text-right tabular-nums text-lightMuted dark:text-darkMuted">
                      {formatNumber(compAmountCur, 0)}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold tabular-nums">
                      {formatNumber(row.finalVal, 0)}
                    </td>
                    <td className={`py-2 px-2 text-right font-semibold tabular-nums ${netMoney >= 0 ? 'text-up' : 'text-down'}`}>
                      {netMoney >= 0 ? '+' : ''}
                      {formatNumber(netMoney, 0)}
                    </td>
                    <td className={`py-2 px-2 text-right font-semibold tabular-nums ${row.pct >= 0 ? 'text-up' : 'text-down'}`}>
                      {row.pct >= 0 ? '+' : ''}
                      {formatNumber(row.pct, 1)}%
                    </td>
                    <td className={`py-2 px-2 text-right tabular-nums ${alphaBrent >= 0 ? 'text-up' : 'text-down'}`}>
                      {alphaBrent >= 0 ? '+' : ''}
                      {formatNumber(alphaBrent, 1)} pp
                    </td>
                    <td className={`py-2 px-2 text-right tabular-nums ${alphaWti >= 0 ? 'text-up' : 'text-down'}`}>
                      {alphaWti >= 0 ? '+' : ''}
                      {formatNumber(alphaWti, 1)} pp
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {compData.length > 8 && (
          <div className="text-center mt-3">
            <button
              type="button"
              onClick={() => setShowAllComp((v) => !v)}
              className="rounded-lg border border-lightBorder dark:border-darkBorder px-4 py-1.5 text-xs font-medium hover:border-amberOil hover:text-amberOil transition-colors"
            >
              {showAllComp
                ? 'Mostrar menos'
                : `Ver más (${compData.length - 8} restantes)`}
            </button>
          </div>
        )}
      </section>

      <CrackSpreadCalculator
        markets={markets}
        currency={currency}
        rates={rates}
      />

      <WellEconomicSimulator
        currency={currency}
        rates={rates}
        isDark={isDark}
        defaultOilPrice={brentPriceUsd}
      />

      <MiningToolsPanel
        markets={markets}
        currency={currency}
        rates={rates}
      />
    </div>
  );
}
