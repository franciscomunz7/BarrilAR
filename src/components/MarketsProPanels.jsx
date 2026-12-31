import { useMemo, useState } from 'react';
import { ArrowUpDown, Flame } from 'lucide-react';
import { formatMoney, formatNumber } from '../utils/format';
import InfoTip from './InfoTip';

export default function MarketsProPanels({ markets, currency, rates, isSimple }) {
  const [sortBy, setSortBy] = useState('api');
  const [sortDir, setSortDir] = useState('desc');

  const wtiDefault = markets.benchmarks.find((b) => b.id === 'wti')?.priceUsd || 71;
  const rbobDefault = markets.benchmarks.find((b) => b.id === 'rbob')?.priceUsd || 2.04;
  const ulsdDefault = markets.benchmarks.find((b) => b.id === 'ulsd')?.priceUsd || 2.28;

  const [crudeUsd, setCrudeUsd] = useState(wtiDefault);
  const [gasolineGal, setGasolineGal] = useState(rbobDefault);
  const [dieselGal, setDieselGal] = useState(ulsdDefault);

  // Crack Spread 3-2-1: (2 * gasoline*42 + 1 * diesel*42 - 3 * crude) / 3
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
          {isSimple
            ? 'Estima cuánto gana una refinería al transformar petróleo crudo en nafta y gasoil.'
            : 'Fórmula estándar NYMEX: (2 × Gasolina×42 + 1 × Diésel×42 − 3 × Crudo) / 3'}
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
                <th className="text-left py-2.5 px-2 font-medium">Clasificación</th>
                <th className="text-right py-2.5 px-2 font-medium">
                  <button
                    type="button"
                    onClick={() => handleSort('priceUsd')}
                    className="inline-flex items-center gap-1 hover:text-amberOil"
                  >
                    Precio ref. <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="text-left py-2.5 px-2 font-medium">Uso típico en refinería</th>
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
