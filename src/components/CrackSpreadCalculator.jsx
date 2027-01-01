import { useState } from 'react';
import { Flame } from 'lucide-react';
import { formatMoney } from '../utils/format';
import InfoTip from './InfoTip';

export default function CrackSpreadCalculator({ markets, currency, rates }) {
  const benchmarks = Array.isArray(markets?.benchmarks) ? markets.benchmarks : [];
  const wtiDefault = benchmarks.find((b) => b?.id === 'wti')?.priceUsd || 71;
  const rbobDefault = benchmarks.find((b) => b?.id === 'rbob')?.priceUsd || 2.04;
  const ulsdDefault = benchmarks.find((b) => b?.id === 'ulsd')?.priceUsd || 2.28;

  const [crudeUsd, setCrudeUsd] = useState(String(wtiDefault));
  const [gasolineGal, setGasolineGal] = useState(String(rbobDefault));
  const [dieselGal, setDieselGal] = useState(String(ulsdDefault));

  const safeCrude = parseFloat(crudeUsd) || 0;
  const safeGasoline = parseFloat(gasolineGal) || 0;
  const safeDiesel = parseFloat(dieselGal) || 0;
  const crackSpreadUsd = (2 * safeGasoline * 42 + safeDiesel * 42 - 3 * safeCrude) / 3;

  return (
    <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
          <Flame className="h-4 w-4" />
        </div>
        <div className="flex flex-col min-w-0">
          <h2 className="text-base font-semibold">
            Calculadora de Crack Spread 3-2-1
            <InfoTip text="Margen bruto teórico de una refinería: el valor de 2 barriles de gasolina + 1 barril de diésel menos 3 barriles de crudo." />
          </h2>
          <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
            Fórmula estándar NYMEX: (2 × Gasolina×42 + 1 × Diésel×42 − 3 × Crudo) / 3
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        <div>
          <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
            Crudo (USD/bbl)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={crudeUsd}
            onChange={(e) => setCrudeUsd(e.target.value)}
            className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
          />
        </div>
        <div>
          <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
            Gasolina RBOB (USD/gal)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={gasolineGal}
            onChange={(e) => setGasolineGal(e.target.value)}
            className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
          />
        </div>
        <div>
          <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
            Diésel ULSD (USD/gal)
          </label>
          <input
            type="text"
            inputMode="decimal"
            value={dieselGal}
            onChange={(e) => setDieselGal(e.target.value)}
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
  );
}
