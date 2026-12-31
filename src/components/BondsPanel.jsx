import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Landmark,
  Search,
  X,
} from 'lucide-react';
import { ChangePill, ViewToggle } from './UI';
import CompanyLogo from './CompanyLogo';
import { useLanguage } from '../i18n/LanguageContext';

const BATCH_SIZE = 12;

function formatArtTimestamp(iso) {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('es-AR', {
      timeZone: 'America/Argentina/Buenos_Aires',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function formatBondPrice(val, currency) {
  if (!Number.isFinite(val)) return '—';
  const formatted = val.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency === 'ARS') return `$ ${formatted}`;
  return `US$ ${formatted}`;
}

function formatVolume(val) {
  if (!Number.isFinite(val) || val <= 0) return '—';
  return val.toLocaleString('es-AR', { maximumFractionDigits: 0 });
}

function formatPercent(val) {
  if (!Number.isFinite(val)) return '—';
  return `${val.toLocaleString('es-AR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function SortIcon({ field, sortBy, sortDir }) {
  if (sortBy !== field) return <ArrowUpDown className="h-3 w-3 opacity-50" />;
  return sortDir === 'desc' ? (
    <ArrowDown className="h-3 w-3 text-amberOil" />
  ) : (
    <ArrowUp className="h-3 w-3 text-amberOil" />
  );
}

export default function BondsPanel() {
  const { t } = useLanguage();
  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('ALL');
  const [currencyFilter, setCurrencyFilter] = useState('ALL');
  const [mode, setMode] = useState('table');
  const [sortBy, setSortBy] = useState('volume');
  const [sortDir, setSortDir] = useState('desc');
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`./data/bonds.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setPayload(data && typeof data === 'object' ? data : { items: [] });
      })
      .catch(() => {
        if (!active) return;
        setPayload({ items: [] });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const items = useMemo(
    () => (Array.isArray(payload?.items) ? payload.items : []),
    [payload]
  );

  const sectorOptions = useMemo(
    () => [
      { value: 'ALL', label: t.bonds.allSectors },
      { value: 'Petróleo y Gas', label: t.bonds.sectorOilGas },
      { value: 'Eléctricas / Renovables', label: t.bonds.sectorPower },
      { value: 'Transporte de Gas', label: t.bonds.sectorGasTrans },
      { value: 'Minería / Metales', label: t.bonds.sectorMining },
    ],
    [t]
  );

  const currencyOptions = useMemo(
    () => [
      { value: 'ALL', label: t.bonds.allCurrencies },
      { value: 'USD', label: 'USD' },
      { value: 'ARS', label: 'ARS' },
    ],
    [t]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((b) => {
      if (!b || typeof b !== 'object') return false;
      if (sectorFilter !== 'ALL' && b.sector !== sectorFilter) return false;
      if (currencyFilter === 'USD' && !String(b.currency ?? '').toUpperCase().includes('USD')) {
        return false;
      }
      if (currencyFilter === 'ARS' && String(b.currency ?? '').toUpperCase() !== 'ARS') {
        return false;
      }
      if (!q) return true;
      return (
        String(b.symbol ?? '').toLowerCase().includes(q) ||
        String(b.issuer ?? '').toLowerCase().includes(q) ||
        String(b.sector ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, query, sectorFilter, currencyFilter]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      if (sortBy === 'symbol') {
        const av = `${a.symbol ?? ''} ${a.issuer ?? ''}`.trim();
        const bv = `${b.symbol ?? ''} ${b.issuer ?? ''}`.trim();
        return sortDir === 'desc' ? bv.localeCompare(av) : av.localeCompare(bv);
      }
      if (sortBy === 'maturity') {
        const av = a.maturity ? Date.parse(a.maturity) : NaN;
        const bv = b.maturity ? Date.parse(b.maturity) : NaN;
        const aBad = !Number.isFinite(av);
        const bBad = !Number.isFinite(bv);
        if (aBad && bBad) return 0;
        if (aBad) return 1;
        if (bBad) return -1;
        return sortDir === 'desc' ? bv - av : av - bv;
      }
      const avRaw = a?.[sortBy];
      const bvRaw = b?.[sortBy];
      const av = avRaw === null || avRaw === undefined || avRaw === '' ? NaN : Number(avRaw);
      const bv = bvRaw === null || bvRaw === undefined || bvRaw === '' ? NaN : Number(bvRaw);
      const aBad = !Number.isFinite(av);
      const bBad = !Number.isFinite(bv);
      if (aBad && bBad) return 0;
      if (aBad) return 1;
      if (bBad) return -1;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [filtered, sortBy, sortDir]);

  const visible = sorted.slice(0, visibleCount);
  const remaining = Math.max(0, sorted.length - visibleCount);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setVisibleCount(BATCH_SIZE);
  };

  const resetVisible = () => setVisibleCount(BATCH_SIZE);

  return (
    <div className="space-y-5">
      {/* Header banner */}
      <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amberOil/15 text-amberOil border border-amberOil/30">
            <Landmark className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-lightText dark:text-darkText">
              {t.bonds.title}
            </h2>
            <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted mt-0.5">
              {t.bonds.subtitle}
            </p>
          </div>
        </div>
        {payload?.lastUpdated && (
          <div className="text-[11px] text-lightMuted dark:text-darkMuted whitespace-nowrap shrink-0 tabular-nums">
            {t.bonds.lastUpdated}: <span className="font-semibold text-lightText dark:text-darkText">{formatArtTimestamp(payload.lastUpdated)}</span> ART
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-lightMuted dark:text-darkMuted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              resetVisible();
            }}
            placeholder={t.bonds.searchPlaceholder}
            className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard pl-9 pr-9 py-2 text-sm focus:outline-none focus:border-amberOil"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                resetVisible();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText"
              aria-label={t.common.clear}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sectorFilter}
            onChange={(e) => {
              setSectorFilter(e.target.value);
              resetVisible();
            }}
            aria-label={t.bonds.sectorLabel}
            className="h-9 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-3 text-xs font-semibold text-lightText dark:text-darkText focus:outline-none focus:border-amberOil cursor-pointer"
          >
            {sectorOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-1">
            {currencyOptions.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setCurrencyFilter(opt.value);
                  resetVisible();
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  currencyFilter === opt.value
                    ? 'bg-amberOil text-darkBg'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg:ml-auto">
          <ViewToggle mode={mode} onChange={setMode} />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-10 text-center text-sm text-lightMuted dark:text-darkMuted">
          {t.bonds.loading}
        </div>
      ) : sorted.length === 0 ? (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-8 sm:p-10 text-center space-y-2">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-amberOil/15 text-amberOil border border-amberOil/30">
            <Landmark className="h-5 w-5" />
          </div>
          <h3 className="text-sm sm:text-base font-bold text-lightText dark:text-darkText">
            {t.bonds.emptyTitle}
          </h3>
          <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted max-w-xl mx-auto">
            {t.bonds.emptySub}
          </p>
        </div>
      ) : mode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visible.map((b) => (
            <div
              key={b.symbol}
              className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 hover:border-amberOil/50 transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CompanyLogo ticker={b.logoTicker || b.symbol} name={b.issuer} size="md" />
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-lightText dark:text-darkText truncate">
                      {b.symbol}
                    </div>
                    <div className="text-xs text-lightMuted dark:text-darkMuted truncate">
                      {b.issuer}
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center rounded-md border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-1.5 py-0.5 text-[10px] font-semibold text-lightText dark:text-darkText shrink-0">
                  {b.currency || '—'}
                </span>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-lightMuted dark:text-darkMuted">{t.bonds.colPrice}</div>
                  <div className="text-lg font-bold tabular-nums text-lightText dark:text-darkText">
                    {formatBondPrice(b.price, b.currency)}
                  </div>
                </div>
                {Number.isFinite(b.change1d) ? (
                  <ChangePill value={b.change1d} />
                ) : (
                  <span className="text-xs text-lightMuted dark:text-darkMuted">—</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-lightBorder/70 dark:border-darkBorder/70 text-[11px]">
                <div>
                  <span className="text-lightMuted dark:text-darkMuted block">{t.bonds.colVolume}</span>
                  <span className="font-semibold tabular-nums text-lightText dark:text-darkText">
                    {formatVolume(b.volume)}
                  </span>
                </div>
                <div>
                  <span className="text-lightMuted dark:text-darkMuted block">{t.bonds.colTir}</span>
                  <span className="font-semibold tabular-nums text-lightText dark:text-darkText">
                    {formatPercent(b.tir)}
                  </span>
                </div>
                <div>
                  <span className="text-lightMuted dark:text-darkMuted block">{t.bonds.couponLabel}</span>
                  <span className="font-semibold tabular-nums text-lightText dark:text-darkText">
                    {formatPercent(b.coupon)}
                  </span>
                </div>
                <div>
                  <span className="text-lightMuted dark:text-darkMuted block">{t.bonds.colMaturity}</span>
                  <span className="font-semibold tabular-nums text-lightText dark:text-darkText">
                    {b.maturity || t.bonds.notAvailable}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-lightBorder dark:border-darkBorder bg-lightBg/70 dark:bg-darkBg/60 text-lightMuted dark:text-darkMuted">
                <tr>
                  <th className="py-3 pl-4 pr-2 font-semibold w-10">#</th>
                  <th className="py-3 px-2 font-semibold">
                    <button
                      type="button"
                      onClick={() => handleSort('symbol')}
                      className="inline-flex items-center gap-1 hover:text-amberOil transition-colors"
                    >
                      {t.bonds.colTicker}
                      <SortIcon field="symbol" sortBy={sortBy} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-2 font-semibold">{t.bonds.colSector}</th>
                  <th className="py-3 px-2 font-semibold">{t.bonds.colCurrency}</th>
                  <th className="py-3 px-2 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('price')}
                      className="inline-flex items-center justify-end gap-1 hover:text-amberOil transition-colors"
                    >
                      {t.bonds.colPrice}
                      <SortIcon field="price" sortBy={sortBy} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-2 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('change1d')}
                      className="inline-flex items-center justify-end gap-1 hover:text-amberOil transition-colors"
                    >
                      {t.bonds.colChange}
                      <SortIcon field="change1d" sortBy={sortBy} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-2 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('volume')}
                      className="inline-flex items-center justify-end gap-1 hover:text-amberOil transition-colors"
                    >
                      {t.bonds.colVolume}
                      <SortIcon field="volume" sortBy={sortBy} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 px-2 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('tir')}
                      className="inline-flex items-center justify-end gap-1 hover:text-amberOil transition-colors"
                    >
                      {t.bonds.colTir}
                      <SortIcon field="tir" sortBy={sortBy} sortDir={sortDir} />
                    </button>
                  </th>
                  <th className="py-3 pl-2 pr-4 font-semibold text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('maturity')}
                      className="inline-flex items-center justify-end gap-1 hover:text-amberOil transition-colors"
                    >
                      {t.bonds.colMaturity}
                      <SortIcon field="maturity" sortBy={sortBy} sortDir={sortDir} />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-lightBorder/60 dark:divide-darkBorder/60">
                {visible.map((b, idx) => (
                  <tr
                    key={b.symbol}
                    className="hover:bg-lightBg/70 dark:hover:bg-darkBg/50 transition-colors"
                  >
                    <td className="py-3 pl-4 pr-2 tabular-nums text-lightMuted dark:text-darkMuted font-medium">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CompanyLogo ticker={b.logoTicker || b.symbol} name={b.issuer} size="sm" />
                        <div className="min-w-0">
                          <div className="font-bold text-lightText dark:text-darkText">{b.symbol}</div>
                          <div className="text-[11px] text-lightMuted dark:text-darkMuted truncate max-w-[180px]">
                            {b.issuer}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-lightMuted dark:text-darkMuted whitespace-nowrap">
                      {b.sector || t.bonds.notAvailable}
                    </td>
                    <td className="py-3 px-2 whitespace-nowrap">
                      <span className="inline-flex items-center rounded-md border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-1.5 py-0.5 text-[10px] font-semibold">
                        {b.currency || t.bonds.notAvailable}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatBondPrice(b.price, b.currency)}
                    </td>
                    <td className="py-3 px-2 text-right whitespace-nowrap">
                      {Number.isFinite(b.change1d) ? (
                        <ChangePill value={b.change1d} />
                      ) : (
                        <span className="text-lightMuted dark:text-darkMuted">—</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap text-lightText dark:text-darkText">
                      {formatVolume(b.volume)}
                    </td>
                    <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap text-lightMuted dark:text-darkMuted">
                      {formatPercent(b.tir)}
                    </td>
                    <td className="py-3 pl-2 pr-4 text-right tabular-nums whitespace-nowrap text-lightMuted dark:text-darkMuted">
                      {b.maturity || t.bonds.notAvailable}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {sorted.length > BATCH_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
          {remaining > 0 ? (
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-amberOil/60 px-4 py-2 text-xs font-semibold text-lightText dark:text-darkText transition-colors"
            >
              <ChevronDown className="h-4 w-4 text-amberOil" />
              {t.common.showMore} ({remaining} {t.common.remaining})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setVisibleCount(BATCH_SIZE)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-amberOil/60 px-4 py-2 text-xs font-semibold text-lightText dark:text-darkText transition-colors"
            >
              <ChevronUp className="h-4 w-4 text-amberOil" />
              {t.common.showLess}
            </button>
          )}
        </div>
      )}

      {/* Source & Disclaimer footer */}
      <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightCard/60 dark:bg-darkCard/60 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-lightMuted dark:text-darkMuted">
        <p>{t.bonds.disclaimer}</p>
        <div className="flex items-center gap-2 shrink-0 whitespace-nowrap">
          <span>
            {t.bonds.sourceNote}{' '}
            <a
              href={payload?.sourceUrl || 'https://data912.com/live/arg_corp'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amberOil hover:underline"
            >
              Data912 / BYMA
              <ExternalLink className="h-3 w-3" />
            </a>
          </span>
        </div>
      </div>
    </div>
  );
}
