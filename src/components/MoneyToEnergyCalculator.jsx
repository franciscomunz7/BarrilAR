import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, DollarSign } from 'lucide-react';
import { formatNumber } from '../utils/format';

const CURRENCIES = [
  { id: 'ARS', label: 'ARS ($)' },
  { id: 'USD', label: 'USD (US$)' },
  { id: 'EUR', label: 'EUR (€)' },
];

export default function MoneyToEnergyCalculator({ brentPriceUsd = 75, rates }) {
  const defaultArsPerUsd = Math.round(rates?.usdArsRate || 1185);
  const defaultUsdPerEur = Number((rates?.usdEurRate ? 1 / rates.usdEurRate : 1.08).toFixed(2));

  const [inputCurrency, setInputCurrency] = useState('ARS');
  const [amountStr, setAmountStr] = useState('');
  const [showRefs, setShowRefs] = useState(false);

  const [arsPerUsdStr, setArsPerUsdStr] = useState(String(defaultArsPerUsd));
  const [usdPerEurStr, setUsdPerEurStr] = useState(String(defaultUsdPerEur));

  const [naftaPriceStr, setNaftaPriceStr] = useState(String(Math.round(1.15 * defaultArsPerUsd)));
  const [gasoilPriceStr, setGasoilPriceStr] = useState(String(Math.round(1.10 * defaultArsPerUsd)));

  const handleCurrencySwitch = (nextCur) => {
    if (nextCur === inputCurrency) return;
    const arsPerUsd = Math.max(1, parseFloat(String(arsPerUsdStr).replace(',', '.')) || defaultArsPerUsd);
    const usdPerEur = Math.max(0.1, parseFloat(String(usdPerEurStr).replace(',', '.')) || defaultUsdPerEur);

    const convertFuel = (valStr, fallbackUsd) => {
      const curVal = parseFloat(String(valStr).replace(',', '.'));
      if (!Number.isFinite(curVal) || curVal <= 0) return '';
      let usd = curVal;
      if (inputCurrency === 'ARS') usd = curVal / arsPerUsd;
      else if (inputCurrency === 'EUR') usd = curVal * usdPerEur;
      const safeUsd = usd > 0 ? usd : fallbackUsd;
      if (nextCur === 'ARS') return String(Math.round(safeUsd * arsPerUsd));
      if (nextCur === 'EUR') return String(Number((safeUsd / usdPerEur).toFixed(2)));
      return String(Number(safeUsd.toFixed(2)));
    };

    setNaftaPriceStr((prev) => convertFuel(prev, 1.15));
    setGasoilPriceStr((prev) => convertFuel(prev, 1.10));
    setInputCurrency(nextCur);
  };

  const parsed = useMemo(() => {
    const raw = parseFloat(String(amountStr).replace(',', '.'));
    const hasValue = amountStr.trim() !== '' && Number.isFinite(raw) && raw > 0;
    if (!hasValue) return null;

    const arsPerUsd = Math.max(1, parseFloat(String(arsPerUsdStr).replace(',', '.')) || defaultArsPerUsd);
    const usdPerEur = Math.max(0.1, parseFloat(String(usdPerEurStr).replace(',', '.')) || defaultUsdPerEur);

    const toUsd = (v) => {
      if (inputCurrency === 'ARS') return v / arsPerUsd;
      if (inputCurrency === 'EUR') return v * usdPerEur;
      return v;
    };

    const usd = toUsd(raw);
    const naftaLocal = Math.max(0.01, parseFloat(String(naftaPriceStr).replace(',', '.')) || 0);
    const gasoilLocal = Math.max(0.01, parseFloat(String(gasoilPriceStr).replace(',', '.')) || 0);

    const naftaUsd = naftaLocal > 0 ? toUsd(naftaLocal) : 1.15;
    const gasoilUsd = gasoilLocal > 0 ? toUsd(gasoilLocal) : 1.10;

    const bbls = brentPriceUsd > 0 ? usd / brentPriceUsd : 0;
    const crudeLiters = bbls * 158.987;
    const naftaLiters = naftaUsd > 0 ? usd / naftaUsd : 0;
    const gasoilLiters = gasoilUsd > 0 ? usd / gasoilUsd : 0;

    return {
      usd,
      bbls,
      crudeLiters,
      naftaLiters,
      naftaTanks: naftaLiters / 50,
      naftaKm: naftaLiters * 12,
      gasoilLiters,
      gasoilTanks: gasoilLiters / 50,
      gasoilKm: gasoilLiters * 12,
    };
  }, [
    amountStr,
    inputCurrency,
    arsPerUsdStr,
    usdPerEurStr,
    naftaPriceStr,
    gasoilPriceStr,
    brentPriceUsd,
    defaultArsPerUsd,
    defaultUsdPerEur,
  ]);

  return (
    <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-amberOil/10 border border-amberOil/20 text-amberOil flex items-center justify-center shrink-0">
          <DollarSign className="h-4 w-4" />
        </div>
        <div className="flex flex-col min-w-0">
          <h2 className="text-base font-semibold">De dinero a energía</h2>
          <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted">
            Convertí un monto en ARS, USD o EUR a barriles Brent, litros de combustible, tanques (50 L) y km estimados
          </p>
        </div>
      </div>

      {/* Currency selector + amount + visible pump prices */}
      <div className="space-y-2">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3">
            <span className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Moneda
            </span>
            <div className="inline-flex rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-1">
              {CURRENCIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCurrencySwitch(c.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    inputCurrency === c.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Monto ({inputCurrency})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              placeholder="Ej. 100000"
              aria-label="Monto a convertir"
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Precio / L nafta ({inputCurrency})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={naftaPriceStr}
              onChange={(e) => setNaftaPriceStr(e.target.value)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-[11px] text-lightMuted dark:text-darkMuted mb-1">
              Precio / L gasoil ({inputCurrency})
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={gasoilPriceStr}
              onChange={(e) => setGasoilPriceStr(e.target.value)}
              className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-3 py-2 text-sm font-semibold tabular-nums focus:outline-none focus:border-amberOil"
            />
          </div>
        </div>

        <p className="text-[11px] text-lightMuted dark:text-darkMuted">
          Valores de referencia editables — varían según provincia, ciudad y estación.
        </p>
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

      {/* Collapsible FX reference values */}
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
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-2 max-w-md gap-2.5 rounded-xl border border-lightBorder/70 dark:border-darkBorder/70 bg-lightBg/40 dark:bg-darkBg/40 p-3">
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
          </div>
        )}
      </div>
    </section>
  );
}
