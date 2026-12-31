import { useState } from 'react';
import { Flame } from 'lucide-react';
import { formatMoney } from '../utils/format';
import InfoTip from './InfoTip';

export default function CrackSpreadCalculator({ markets, currency, rates }) {
  const benchmarks = Array.isArray(markets?.benchmarks) ? markets.benchmarks : [];
  const wtiDefault = benchmarks.find((b) => b?.id === 'wti')?.priceUsd || 71;
  const rbobDefault = benchmarks.find((b) => b?.id === 'rbob')?.priceUsd || 2.04;
  const ulsdDefault = benchmarks.find((b) => b?.id === 'ulsd')?.priceUsd || 2.28;

  const [crudeUsd, setCrudeUsd] = useState(wtiDefault);
  const [gasolineGal, setGasolineGal] = useState(rbobDefault);
  const [dieselGal, setDieselGal] = useState(ulsdDefault);

  const crackSpreadUsd = (2 * gasolineGal * 42 + dieselGal * 42 - 3 * crudeUsd) / 3;

  return (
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
  );
}
