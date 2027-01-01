import { useMemo, useState } from 'react';
import { Gem, Scale } from 'lucide-react';
import { formatMoney, formatNumber } from '../utils/format';

// All factors expressed in grams
const METAL_UNITS = {
  ozt: { label: 'Onza troy (oz t)', toGrams: 31.1034768 },
  g: { label: 'Gramo (g)', toGrams: 1 },
  kg: { label: 'Kilogramo (kg)', toGrams: 1000 },
  lb: { label: 'Libra (lb)', toGrams: 453.59237 },
  t: { label: 'Tonelada métrica (t)', toGrams: 1_000_000 },
};

export default function MiningToolsPanel({ markets, currency, rates }) {
  const benchmarks = Array.isArray(markets?.benchmarks) ? markets.benchmarks : [];
  const goldUsdOz = benchmarks.find((b) => b?.id === 'gold')?.priceUsd || 2648.5;
  const silverUsdOz = benchmarks.find((b) => b?.id === 'silver')?.priceUsd || 30.84;
  const copperUsdLb = benchmarks.find((b) => b?.id === 'copper')?.priceUsd || 4.18;

  // 1. Metal unit converter
  const [amount, setAmount] = useState(1);
  const [unit, setUnit] = useState('ozt');
  const [refMetal, setRefMetal] = useState('gold');

  const safeAmt = Number.isFinite(Number(amount)) ? Math.max(0, Number(amount)) : 0;
  const safeUnit = METAL_UNITS[unit] ? unit : 'ozt';
  const totalGrams = safeAmt * METAL_UNITS[safeUnit].toGrams;

  const usdPerGram = useMemo(() => {
    if (refMetal === 'gold') return goldUsdOz / 31.1034768;
    if (refMetal === 'silver') return silverUsdOz / 31.1034768;
    return copperUsdLb / 453.59237;
  }, [refMetal, goldUsdOz, silverUsdOz, copperUsdLb]);

  const refValueUsd = totalGrams * usdPerGram;

  // 2. Basic extraction gross value simulator
  const [mineralType, setMineralType] = useState('copper'); // copper | gold | lithium
  const [tonnage, setTonnage] = useState('10000');
  const [grade, setGrade] = useState('0.8'); // % for copper/lithium, g/t for gold
  const [priceRefUsd, setPriceRefUsd] = useState('9215'); // USD/t copper default

  const applyMineralPreset = (m) => {
    setMineralType(m);
    if (m === 'copper') {
      setGrade('0.8');
      setPriceRefUsd(String(Math.round(copperUsdLb * 2204.62)));
    } else if (m === 'gold') {
      setGrade('1.5');
      setPriceRefUsd(String(Math.round(goldUsdOz)));
    } else {
      setGrade('1.0');
      setPriceRefUsd('12500');
    }
  };

  const simResult = useMemo(() => {
    const safeTons = Math.max(0, parseFloat(tonnage) || 0);
    const safeGrade = Math.max(0, parseFloat(grade) || 0);
    const safePrice = Math.max(0, parseFloat(priceRefUsd) || 0);

    if (mineralType === 'gold') {
      const totalOz = (safeTons * safeGrade) / 31.1034768;
      return {
        qtyLabel: `${formatNumber(totalOz, 1)} oz t estimadas`,
        grossUsd: totalOz * safePrice,
      };
    }
    const containedTons = safeTons * (safeGrade / 100);
    return {
      qtyLabel: `${formatNumber(containedTons, 1)} t contenidas`,
      grossUsd: containedTons * safePrice,
    };
  }, [mineralType, tonnage, grade, priceRefUsd]);

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 pt-2">
        <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
          <Gem className="h-4 w-4" />
        </div>
        <div className="flex flex-col min-w-0">
          <h2 className="text-lg font-bold tracking-tight">Herramientas Mineras</h2>
          <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
            Conversor de unidades de metales y estimador orientativo de valor bruto de extracción en {currency}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Metal Unit Converter */}
        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
                <Scale className="h-4 w-4" />
              </div>
              <div className="flex flex-col min-w-0">
                <h3 className="text-base font-semibold">Conversor de Unidades de Metales</h3>
                <p className="text-xs text-lightMuted dark:text-darkMuted">
                  Equivalencias entre onza troy, gramo, kilogramo, libra y tonelada
                </p>
              </div>
            </div>
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 text-[11px]">
              {[
                { id: 'gold', label: 'Oro' },
                { id: 'silver', label: 'Plata' },
                { id: 'copper', label: 'Cobre' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRefMetal(m.id)}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                    refMetal === m.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-32 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-bold tabular-nums focus:outline-none focus:border-amberOil"
            />
            <span className="text-xs text-lightMuted dark:text-darkMuted">
              Valor ref.:{' '}
              <strong className="text-amberOil tabular-nums">
                {formatMoney(refValueUsd, currency, rates)}
              </strong>
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Object.entries(METAL_UNITS).map(([key, meta]) => {
              const converted = totalGrams / meta.toGrams;
              const active = safeUnit === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setUnit(key)}
                  className={`text-left rounded-xl border px-3 py-2.5 transition-colors ${
                    active
                      ? 'border-amberOil bg-amberOil/10'
                      : 'border-lightBorder dark:border-darkBorder bg-lightBg/40 dark:bg-darkBg/40 hover:border-amberOil/50'
                  }`}
                >
                  <div className="text-[11px] text-lightMuted dark:text-darkMuted">{meta.label}</div>
                  <div className="text-sm font-bold tabular-nums mt-0.5">
                    {formatNumber(converted, converted < 1 ? 4 : converted < 100 ? 3 : 2)}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 2. Basic Extraction Value Simulator */}
        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold">Simulador de Valor de Extracción</h3>
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Estimación bruta ilustrativa (no descuenta recuperación metalúrgica ni costos)
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 text-[11px] self-start">
              {[
                { id: 'copper', label: 'Cobre' },
                { id: 'gold', label: 'Oro' },
                { id: 'lithium', label: 'Litio LCE' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => applyMineralPreset(m.id)}
                  className={`rounded-md px-2 py-1 font-semibold transition-colors ${
                    mineralType === m.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
                Tonelaje / volumen (t)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={tonnage}
                onChange={(e) => setTonnage(e.target.value)}
                className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
                Ley / pureza ({mineralType === 'gold' ? 'g/t' : '%'})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
                Precio ref. (USD/{mineralType === 'gold' ? 'oz t' : 't'})
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={priceRefUsd}
                onChange={(e) => setPriceRefUsd(e.target.value)}
                className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
          </div>

          <div className="rounded-xl border border-amberOil/40 bg-amberOil/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                Valor bruto estimado ({currency})
              </div>
              <div className="text-xl font-bold text-amberOil tabular-nums mt-0.5">
                {formatMoney(simResult.grossUsd, currency, rates, 0)}
              </div>
            </div>
            <div className="text-xs font-medium text-lightMuted dark:text-darkMuted tabular-nums sm:text-right">
              {simResult.qtyLabel}
            </div>
          </div>
          <p className="text-[10px] text-lightMuted dark:text-darkMuted">
            * Cálculo puramente orientativo e ilustrativo; no contempla factor de recuperación, CAPEX, OPEX, regalías ni impuestos.
          </p>
        </section>
      </div>
    </div>
  );
}
