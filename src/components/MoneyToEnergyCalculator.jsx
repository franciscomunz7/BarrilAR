import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, DollarSign } from 'lucide-react';
import { formatNumber } from '../utils/format';

const CURRENCIES = [
  { id: 'ARS', label: 'ARS ($)' },
  { id: 'USD', label: 'USD (US$)' },
  { id: 'EUR', label: 'EUR (€)' },
];

export default function MoneyToEnergyCalculator({ brentPriceUsd = 75, rates }) {
  const [inputCurrency, setInputCurrency] = useState('ARS');
  const [amountStr, setAmountStr] = useState('');
  const [showRefs, setShowRefs] = useState(false);

  const [arsPerUsdStr, setArsPerUsdStr] = useState(
    String(Math.round(rates?.usdArsRate || 1185))
  );
  const [usdPerEurStr, setUsdPerEurStr] = useState(
    String(Number((rates?.usdEurRate ? 1 / rates.usdEurRate : 1.08).toFixed(2)))
  );
  const [naftaUsdStr, setNaftaUsdStr] = useState('1.15');
  const [gasoilUsdStr, setGasoilUsdStr] = useState('1.10');
  const [kmPerLStr, setKmPerLStr] = useState('12');

  const parsed = useMemo(() => {
    const raw = parseFloat(String(amountStr).replace(',', '.'));
    const hasValue = amountStr.trim() !== '' && Number.isFinite(raw) && raw > 0;
    if (!hasValue) return null;

    const arsPerUsd = Math.max(1, parseFloat(String(arsPerUsdStr).replace(',', '.')) || 1185);
    const usdPerEur = Math.max(0.1, parseFloat(String(usdPerEurStr).replace(',', '.')) || 1.08);
    const naftaUsd = Math.max(0.05, parseFloat(String(naftaUsdStr).replace(',', '.')) || 1.15);
    const gasoilUsd = Math.max(0.05, parseFloat(String(gasoilUsdStr).replace(',', '.')) || 1.10);
    const kmPerL = Math.max(1, parseFloat(String(kmPerLStr).replace(',', '.')) || 12);

    let usd = raw;
    if (inputCurrency === 'ARS') usd = raw / arsPerUsd;
    else if (inputCurrency === 'EUR') usd = raw * usdPerEur;

    const bbls = brentPriceUsd > 0 ? usd / brentPriceUsd : 0;
    const crudeLiters = bbls * 158.987;
    const naftaLiters = usd / naftaUsd;
    const gasoilLiters = usd / gasoilUsd;

    return {
      usd,
      bbls,
      crudeLiters,
      naftaLiters,
      naftaTanks: naftaLiters / 50,
      naftaKm: naftaLiters * kmPerL,
      gasoilLiters,
      gasoilTanks: gasoilLiters / 50,
      gasoilKm: gasoilLiters * kmPerL,
    };
  }, [amountStr, inputCurrency, arsPerUsdStr, usdPerEurStr, naftaUsdStr, gasoilUsdStr, kmPerLStr, brentPriceUsd]);

  return (
    <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2">
          <DollarSign className="h-4 w-4 text-amberOil" />
          <div>
            <h2 className="text-base font-semibold">De dinero a energía</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Convertí un monto en ARS, USD o EUR a barriles Brent, litros de combustible, tanques (50 L) y km estimados
            </p>
          </div>
        </div>
      </div>

      {/* Currency selector + amount input */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="inline-flex rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-1 self-start">
          {CURRENCIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setInputCurrency(c.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                inputCurrency === c.id
                  ? 'bg-amberOil text-darkBg'
                  : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          inputMode="decimal"
          value={amountStr}
          onChange={(e) => setAmountStr(e.target.value)}
          placeholder="Ingresá un monto (ej. 100000)"
          aria-label="Monto a convertir"
          className="w-full sm:w-56 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
        />

        {parsed && (
          <span className="text-xs text-lightMuted dark:text-darkMuted tabular-nums">
            ≈ <strong className="text-lightText dark:text-darkText">USD {formatNumber(parsed.usd, 2)}</strong>
          </span>
        )}
      </div>

      {/* Results grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3.5">
          <div className="text-[11px] text-lightMuted dark:text-darkMuted">
            Barriles Brent (USD {formatNumber(brentPriceUsd, 2)}/bbl)
          </div>
          <div className="text-xl font-bold tabular-nums text-amberOil mt-1">
            {parsed ? `${formatNumber(parsed.bbls, parsed.bbls < 1 ? 3 : 2)} bbl` : '—'}
          </div>
          <div className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums mt-0.5">
            {parsed ? `${formatNumber(parsed.crudeLiters, 1)} L de crudo` : 'Litros de crudo: —'}
          </div>
        </div>

        <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3.5">
          <div className="text-[11px] text-lightMuted dark:text-darkMuted">Nafta estimada</div>
          <div className="text-xl font-bold tabular-nums text-up mt-1">
            {parsed ? `${formatNumber(parsed.naftaLiters, 1)} L` : '—'}
          </div>
          <div className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums mt-0.5">
            {parsed
              ? `${formatNumber(parsed.naftaTanks, 2)} tanques (50 L) · ${formatNumber(parsed.naftaKm, 0)} km`
              : 'Tanques y km: —'}
          </div>
        </div>

        <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 p-3.5">
          <div className="text-[11px] text-lightMuted dark:text-darkMuted">Gasoil estimado</div>
          <div className="text-xl font-bold tabular-nums text-lightText dark:text-darkText mt-1">
            {parsed ? `${formatNumber(parsed.gasoilLiters, 1)} L` : '—'}
          </div>
          <div className="text-[11px] text-lightMuted dark:text-darkMuted tabular-nums mt-0.5">
            {parsed
              ? `${formatNumber(parsed.gasoilTanks, 2)} tanques (50 L) · ${formatNumber(parsed.gasoilKm, 0)} km`
              : 'Tanques y km: —'}
          </div>
        </div>
      </div>

      {/* Collapsible reference values */}
      <div>
        <button
          type="button"
          onClick={() => setShowRefs((v) => !v)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-amberOil hover:text-amberOil-hover transition-colors"
        >
          {showRefs ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          Ajustar valores de referencia
        </button>

        {showRefs && (
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-5 gap-2.5 rounded-xl border border-lightBorder/70 dark:border-darkBorder/70 bg-lightBg/40 dark:bg-darkBg/40 p-3">
            <div>
              <label className="block text-[10px] text-lightMuted dark:text-darkMuted mb-1">
                ARS por USD
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={arsPerUsdStr}
                onChange={(e) => setArsPerUsdStr(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2.5 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[10px] text-lightMuted dark:text-darkMuted mb-1">
                USD por EUR
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={usdPerEurStr}
                onChange={(e) => setUsdPerEurStr(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2.5 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[10px] text-lightMuted dark:text-darkMuted mb-1">
                USD / L nafta
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={naftaUsdStr}
                onChange={(e) => setNaftaUsdStr(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2.5 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[10px] text-lightMuted dark:text-darkMuted mb-1">
                USD / L gasoil
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={gasoilUsdStr}
                onChange={(e) => setGasoilUsdStr(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2.5 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
            <div>
              <label className="block text-[10px] text-lightMuted dark:text-darkMuted mb-1">
                Consumo (km/L)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={kmPerLStr}
                onChange={(e) => setKmPerLStr(e.target.value)}
                className="w-full rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-2.5 py-1.5 text-xs font-semibold tabular-nums focus:outline-none focus:border-amberOil"
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
