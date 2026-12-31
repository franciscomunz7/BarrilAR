import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronUp, GitCompare, Landmark, Search, X } from 'lucide-react';
import { ChangePill, ViewToggle } from '../components/UI';
import CompanyLogo from '../components/CompanyLogo';
import BondsPanel from '../components/BondsPanel';
import { formatDateAr, formatMoney, formatNumber } from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';
import { useLanguage } from '../i18n/LanguageContext';

const COMPARE_COLORS = ['#D4A14E', '#10B981', '#60A5FA', '#A78BFA'];

export default function StocksView({
  companies,
  currency,
  usdArsRate,
  selectedTicker,
  onSelectCompany,
  isDark,
  initialAssetTab = 'stocks',
}) {
  const { t } = useLanguage();
  const [assetTab, setAssetTab] = useState(initialAssetTab); // stocks | bonds
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('Todo'); // Todo | Energía | Minería & Litio
  const [mode, setMode] = useState('cards');
  const [subTab, setSubTab] = useState('directory'); // directory | compare
  const [compareTickers, setCompareTickers] = useState([]);
  const [detailTicker, setDetailTicker] = useState(null);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [sortBy, setSortBy] = useState(null);
  const [sortDir, setSortDir] = useState('desc');
  const [visibleCount, setVisibleCount] = useState(12);

  useEffect(() => {
    setAssetTab(initialAssetTab || 'stocks');
  }, [initialAssetTab]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDetailTicker(null);
        setCompareModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setVisibleCount(12);
  };

  const list = Array.isArray(companies?.companies) ? companies.companies : [];
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return list.filter((c) => {
      const isMining = c?.group === 'Minería & Litio';
      if (groupFilter === 'Energía' && isMining) return false;
      if (groupFilter === 'Minería & Litio' && !isMining) return false;
      if (!q) return true;
      return (
        String(c.ticker ?? '').toLowerCase().includes(q) ||
        String(c.name ?? '').toLowerCase().includes(q) ||
        String(c.country ?? '').toLowerCase().includes(q) ||
        String(c.sector ?? '').toLowerCase().includes(q)
      );
    });
  }, [list, query, groupFilter]);

  const sortedFiltered = useMemo(() => {
    if (!sortBy) return filtered;
    const arr = [...filtered];
    arr.sort((a, b) => {
      if (sortBy === 'ticker') {
        const av = String(a?.ticker ?? '');
        const bv = String(b?.ticker ?? '');
        return sortDir === 'desc' ? bv.localeCompare(av) : av.localeCompare(bv);
      }
      const avRaw = a?.[sortBy];
      const bvRaw = b?.[sortBy];
      const av = avRaw === null || avRaw === undefined || avRaw === '' ? NaN : Number(avRaw);
      const bv = bvRaw === null || bvRaw === undefined || bvRaw === '' ? NaN : Number(bvRaw);
      const aBad = !Number.isFinite(av) || (av === 0 && (sortBy === 'productionKboed' || sortBy === 'liftingCostUsd'));
      const bBad = !Number.isFinite(bv) || (bv === 0 && (sortBy === 'productionKboed' || sortBy === 'liftingCostUsd'));
      if (aBad && bBad) return 0;
      if (aBad) return 1;
      if (bBad) return -1;
      return sortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [filtered, sortBy, sortDir]);

  const visibleCompanies = sortedFiltered.slice(0, visibleCount);
  const remainingCompanies = Math.max(0, sortedFiltered.length - visibleCount);

  const activeCompany = list.find((c) => c.ticker === selectedTicker) || list[0];

  const toggleCompare = (ticker) => {
    setCompareTickers((prev) => {
      if (prev.includes(ticker)) {
        return prev.filter((t) => t !== ticker);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), ticker];
      }
      return [...prev, ticker];
    });
  };

  const comparedCompanies = useMemo(
    () => compareTickers.map((t) => list.find((c) => c.ticker === t)).filter(Boolean),
    [compareTickers, list]
  );

  const comparisonChartData = useMemo(() => {
    if (comparedCompanies.length === 0 || !comparedCompanies[0]?.history?.length) return [];
    const dates = comparedCompanies[0].history.map((h) => h.date);
    return dates.map((date, idx) => {
      const row = { date };
      comparedCompanies.forEach((c) => {
        const first = c.history?.[0]?.price || 1;
        const curr = c.history?.[idx]?.price || first;
        row[c.ticker] = Number(((curr / first) * 100).toFixed(1));
      });
      return row;
    });
  }, [comparedCompanies]);

  const marketCapRank = useMemo(
    () => [...list].sort((a, b) => (b.marketCapB || 0) - (a.marketCapB || 0)),
    [list]
  );
  const liftingRank = useMemo(
    () =>
      [...list]
        .filter((c) => (c.liftingCostUsd || 0) > 0)
        .sort((a, b) => (a.liftingCostUsd || 0) - (b.liftingCostUsd || 0)),
    [list]
  );
  const divRank = useMemo(
    () => [...list].sort((a, b) => (b.dividendYield || 0) - (a.dividendYield || 0)),
    [list]
  );

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const lineTooltipProps = getTooltipProps(isDark, false);
  const barTooltipProps = getTooltipProps(isDark, true);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.stocks.title}</h1>
          <p className="text-sm text-lightMuted dark:text-darkMuted">
            {assetTab === 'bonds' ? t.bonds.subtitle : t.stocks.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div className="inline-flex rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-1">
            <button
              type="button"
              onClick={() => setAssetTab('stocks')}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                assetTab === 'stocks'
                  ? 'bg-amberOil text-darkBg shadow-sm'
                  : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {t.bonds.subTabStocks}
            </button>
            <button
              type="button"
              onClick={() => setAssetTab('bonds')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                assetTab === 'bonds'
                  ? 'bg-amberOil text-darkBg shadow-sm'
                  : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              <Landmark className="h-3.5 w-3.5" />
              {t.bonds.subTabBonds}
            </button>
          </div>

          {assetTab === 'stocks' && (
            <div className="inline-flex rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-1">
              <button
                type="button"
                onClick={() => setSubTab('directory')}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  subTab === 'directory'
                    ? 'bg-amberOil/15 text-amberOil'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {t.stocks.directoryTab}
              </button>
              <button
                type="button"
                onClick={() => setSubTab('compare')}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  subTab === 'compare'
                    ? 'bg-amberOil/15 text-amberOil'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                {t.stocks.compareTab} ({compareTickers.length}/4)
              </button>
            </div>
          )}
        </div>
      </div>

      {assetTab === 'bonds' ? (
        <BondsPanel />
      ) : (
        <>
      {/* Sticky bar when >= 2 companies are selected in directory view */}
      {subTab === 'directory' && compareTickers.length >= 2 && (
        <div className="sticky top-16 z-30 rounded-xl border border-amberOil/50 bg-lightCard/95 dark:bg-darkCard/95 backdrop-blur-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-amberOil">
              {t.stocks.comparing} {compareTickers.length} {t.stocks.companiesWord}:
            </span>
            {comparedCompanies.map((c) => (
              <span
                key={c.ticker}
                className="inline-flex items-center gap-1 rounded-full border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-2 py-0.5 font-semibold"
              >
                <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                {c.ticker}
              </span>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareTickers([])}
              className="rounded-lg border border-lightBorder dark:border-darkBorder px-3 py-1.5 text-xs font-medium text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText"
            >
              {t.common.clear}
            </button>
            <button
              type="button"
              onClick={() => setCompareModalOpen(true)}
              className="rounded-lg bg-amberOil hover:bg-amberOil-hover px-3.5 py-1.5 text-xs font-semibold text-darkBg"
            >
              {t.stocks.seeComparison}
            </button>
          </div>
        </div>
      )}

      {/* Search, group filter & view toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-lightMuted dark:text-darkMuted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(12);
            }}
            placeholder="Buscar por ticker, empresa, país o sector..."
            className="w-full rounded-xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard pl-9 pr-9 py-2 text-sm focus:outline-none focus:border-amberOil"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setVisibleCount(12);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText"
              aria-label="Limpiar búsqueda"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['Todo', 'Energía', 'Minería & Litio'].map((grp) => (
            <button
              key={grp}
              type="button"
              onClick={() => {
                setGroupFilter(grp);
                setVisibleCount(12);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap ${
                groupFilter === grp
                  ? 'bg-amberOil text-darkBg border-amberOil'
                  : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {grp}
            </button>
          ))}
        </div>
        <div className="lg:ml-auto">
          <ViewToggle mode={mode} onChange={setMode} />
        </div>
      </div>

      {/* Directory */}
      {mode === 'cards' ? (
        <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {visibleCompanies.map((c) => {
            const inCompare = compareTickers.includes(c.ticker);
            return (
              <div
                key={c.ticker}
                className={`rounded-2xl border p-4 transition-colors ${
                  inCompare
                    ? 'border-amberOil bg-amberOil/5 dark:bg-amberOil/10'
                    : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-lightMuted/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCompany(c.ticker);
                      setDetailTicker(c.ticker);
                    }}
                    className="flex items-center gap-2.5 text-left min-w-0"
                  >
                    <CompanyLogo ticker={c.ticker} name={c.name} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold">{c.ticker}</div>
                      <div className="text-[11px] text-lightMuted dark:text-darkMuted truncate">
                        {c.name}
                      </div>
                    </div>
                  </button>
                  <ChangePill value={c.change1d} compact />
                </div>

                <div className="text-xl font-bold tabular-nums mb-2">
                  {formatMoney(c.priceUsd, currency, usdArsRate)}
                </div>

                <div className="grid grid-cols-3 gap-1 text-[10px] text-lightMuted dark:text-darkMuted mb-3">
                  <div>
                    <span className="block">P/E</span>
                    <span className="font-semibold text-lightText dark:text-darkText tabular-nums">
                      {formatNumber(c.peRatio, 1)}x
                    </span>
                  </div>
                  <div>
                    <span className="block">Div.</span>
                    <span className="font-semibold text-lightText dark:text-darkText tabular-nums">
                      {formatNumber(c.dividendYield, 1)}%
                    </span>
                  </div>
                  <div>
                    <span className="block">1A</span>
                    <span className={`font-semibold tabular-nums ${(c.change1y || 0) >= 0 ? 'text-up' : 'text-down'}`}>
                      {formatNumber(c.change1y, 1)}%
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs border-t border-lightBorder/60 dark:border-darkBorder/60 pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCompany(c.ticker);
                      setDetailTicker(c.ticker);
                    }}
                    className="font-medium text-amberOil hover:text-amberOil-hover"
                  >
                    Ver ficha
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(c.ticker)}
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium border transition-colors ${
                      inCompare
                        ? 'bg-amberOil/15 text-amberOil border-amberOil/40'
                        : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                    }`}
                  >
                    <GitCompare className="h-3 w-3" />
                    {inCompare ? 'Comparando' : 'Comparar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {sortedFiltered.length > 12 && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            {remainingCompanies > 0 && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors"
              >
                Mostrar más ({remainingCompanies} restantes) <ChevronDown className="h-3.5 w-3.5" />
              </button>
            )}
            {visibleCount > 12 && (
              <button
                type="button"
                onClick={() => setVisibleCount(12)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-medium text-lightMuted dark:text-darkMuted hover:border-amberOil hover:text-amberOil transition-colors"
              >
                Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
        </div>
      ) : (
        <div className="space-y-4">
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 overflow-x-auto">
          <table className="w-full text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                <th className="py-2.5 px-1.5 text-left font-medium w-8">#</th>
                <th className="sticky left-0 z-10 bg-lightCard dark:bg-darkCard text-left py-2.5 px-2 font-medium whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('ticker')}
                    className={`inline-flex items-center gap-1 hover:text-amberOil ${sortBy === 'ticker' ? 'text-amberOil font-semibold' : ''}`}
                  >
                    Empresa
                    {sortBy === 'ticker' ? (
                      sortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-50" />
                    )}
                  </button>
                </th>
                {[
                  { id: 'priceUsd', label: `Precio (${currency})` },
                  { id: 'change1d', label: '1D' },
                  { id: 'change1y', label: '1A' },
                  { id: 'marketCapB', label: 'Cap. (B)' },
                  { id: 'peRatio', label: 'P/E' },
                  { id: 'evEbitdax', label: 'EV/EBITDAX' },
                  { id: 'dividendYield', label: 'Div.' },
                  { id: 'productionKboed', label: 'Prod. (kboe/d)' },
                  { id: 'liftingCostUsd', label: 'Lifting' },
                ].map((col) => {
                  const isActive = sortBy === col.id;
                  return (
                    <th key={col.id} className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort(col.id)}
                        className={`inline-flex items-center gap-1 hover:text-amberOil ${isActive ? 'text-amberOil font-semibold' : ''}`}
                      >
                        {col.label}
                        {isActive ? (
                          sortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </button>
                    </th>
                  );
                })}
                <th className="text-center py-2.5 px-2 font-medium">Comp.</th>
              </tr>
            </thead>
            <tbody>
              {visibleCompanies.map((c, rowIdx) => {
                const inCompare = compareTickers.includes(c.ticker);
                return (
                  <tr
                    key={c.ticker}
                    className={`border-b border-lightBorder/60 dark:border-darkBorder/60 transition-colors ${
                      activeCompany?.ticker === c.ticker
                        ? 'bg-amberOil/10'
                        : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                    }`}
                  >
                    <td className="py-2.5 px-1.5 text-xs text-lightMuted dark:text-darkMuted tabular-nums">
                      {rowIdx + 1}
                    </td>
                    <td
                      className="sticky left-0 z-10 bg-lightCard dark:bg-darkCard py-2.5 px-2 cursor-pointer whitespace-nowrap"
                      onClick={() => {
                        onSelectCompany(c.ticker);
                        setDetailTicker(c.ticker);
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                        <span className="font-bold text-amberOil">{c.ticker}</span>
                        <span className="hidden md:inline text-xs text-lightMuted dark:text-darkMuted">
                          {c.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums whitespace-nowrap">
                      {formatMoney(c.priceUsd, currency, usdArsRate)}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChangePill value={c.change1d} compact />
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChangePill value={c.change1y} compact />
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatNumber(c.marketCapB, 1)}</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatNumber(c.peRatio, 1)}x</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatNumber(c.evEbitdax, 1)}x</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">{formatNumber(c.dividendYield, 1)}%</td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {c.productionKboed ? formatNumber(c.productionKboed, 0) : '—'}
                    </td>
                    <td className="py-2.5 px-2 text-right tabular-nums">
                      {c.liftingCostUsd ? `USD ${formatNumber(c.liftingCostUsd, 1)}` : '—'}
                    </td>
                    <td className="py-2.5 px-2 text-center">
                      <button
                        type="button"
                        onClick={() => toggleCompare(c.ticker)}
                        className={`rounded-md px-2 py-0.5 text-xs border ${
                          inCompare
                            ? 'bg-amberOil/20 text-amberOil border-amberOil/40'
                            : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted'
                        }`}
                      >
                        {inCompare ? 'Sí' : '+'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {sortedFiltered.length > 12 && (
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
            {remainingCompanies > 0 && (
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 12)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors"
              >
                Mostrar más ({remainingCompanies} restantes) <ChevronDown className="h-3.5 w-3.5" />
              </button>
            )}
            {visibleCount > 12 && (
              <button
                type="button"
                onClick={() => setVisibleCount(12)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-medium text-lightMuted dark:text-darkMuted hover:border-amberOil hover:text-amberOil transition-colors"
              >
                Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
        </div>
      )}

      {/* Horizontal Visual Rankings (Market Cap, Lifting Cost, Dividend Yield) */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <h3 className="text-sm font-semibold mb-1">Ranking Market Cap (B USD)</h3>
          <p className="text-[11px] text-lightMuted dark:text-darkMuted mb-3">
            Valor de mercado de las {list.length} energéticas
          </p>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marketCapRank} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="ticker" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip {...barTooltipProps} formatter={(v) => [`USD ${formatNumber(v, 1)}B`, 'Market Cap']} />
                <Bar dataKey="marketCapB" fill="#D4A14E" maxBarSize={16} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <h3 className="text-sm font-semibold mb-1">Ranking Lifting Cost (USD/boe)</h3>
          <p className="text-[11px] text-lightMuted dark:text-darkMuted mb-3">
            Menor costo operativo de extracción primero
          </p>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={liftingRank} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="ticker" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip {...barTooltipProps} formatter={(v) => [`USD ${formatNumber(v, 1)}/boe`, 'Lifting Cost']} />
                <Bar dataKey="liftingCostUsd" fill="#10B981" maxBarSize={16} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <h3 className="text-sm font-semibold mb-1">Ranking Dividend Yield (%)</h3>
          <p className="text-[11px] text-lightMuted dark:text-darkMuted mb-3">
            Rendimiento anual estimado por dividendos
          </p>
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={divRank} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                <XAxis type="number" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="ticker" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip {...barTooltipProps} formatter={(v) => [`${formatNumber(v, 2)}%`, 'Dividend Yield']} />
                <Bar dataKey="dividendYield" fill="#60A5FA" maxBarSize={16} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Side-by-side Comparator (up to 4) */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Comparador lado a lado (hasta 4 empresas)</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Tocá cualquier empresa para agregarla o quitarla libremente · Gráfico normalizado base 100
            </p>
          </div>
          {compareTickers.length > 0 && (
            <button
              type="button"
              onClick={() => setCompareTickers([])}
              className="self-start rounded-lg border border-lightBorder dark:border-darkBorder px-3 py-1.5 text-xs font-medium text-lightMuted dark:text-darkMuted hover:text-down hover:border-down/50 transition-colors"
            >
              Limpiar selección
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {list.map((c) => {
            const active = compareTickers.includes(c.ticker);
            return (
              <button
                key={c.ticker}
                type="button"
                onClick={() => toggleCompare(c.ticker)}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold border transition-colors ${
                  active
                    ? 'bg-amberOil/15 text-amberOil border-amberOil/60'
                    : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
              >
                <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                {c.ticker}
              </button>
            );
          })}
        </div>

        {comparedCompanies.length === 0 ? (
          <div className="rounded-xl border border-dashed border-lightBorder dark:border-darkBorder p-8 text-center text-xs text-lightMuted dark:text-darkMuted">
            Seleccioná al menos 1 o 2 empresas arriba para visualizar la comparativa y el gráfico normalizado.
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={comparisonChartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: tickColor, fontSize: 11 }} axisLine={false} tickLine={false} width={46} />
                  <Tooltip {...lineTooltipProps} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  {comparedCompanies.map((c, idx) => (
                    <Line
                      key={c.ticker}
                      type="monotone"
                      dataKey={c.ticker}
                      stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                      strokeWidth={2.2}
                      dot={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2 px-2 font-medium">
                  Métrica
                </th>
                {comparedCompanies.map((c) => (
                  <th key={c.ticker} className="text-right py-2 px-2 font-semibold">
                    {c.ticker}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { label: `Precio (${currency})`, fn: (c) => formatMoney(c.priceUsd, currency, usdArsRate) },
                { label: 'Variación 1A', fn: (c) => `${formatNumber(c.change1y, 1)}%` },
                { label: 'Cap. bursátil (B USD)', fn: (c) => formatNumber(c.marketCapB, 1) },
                { label: 'P/E', fn: (c) => `${formatNumber(c.peRatio, 1)}x` },
                { label: 'EV/EBITDAX', fn: (c) => `${formatNumber(c.evEbitdax, 1)}x` },
                { label: 'Deuda/EBITDA', fn: (c) => `${formatNumber(c.debtToEbitda, 2)}x` },
                { label: 'ROCE (%)', fn: (c) => `${formatNumber(c.rocePct, 1)}%` },
                { label: 'Dividendo (%)', fn: (c) => `${formatNumber(c.dividendYield, 2)}%` },
                { label: 'Producción (kboe/d)', fn: (c) => (c.productionKboed ? formatNumber(c.productionKboed, 1) : '—') },
                { label: 'Lifting cost (USD/boe)', fn: (c) => (c.liftingCostUsd ? formatNumber(c.liftingCostUsd, 1) : '—') },
                { label: 'Breakeven (USD/bbl)', fn: (c) => (c.breakevenUsd ? formatNumber(c.breakevenUsd, 1) : '—') },
              ].map((row) => (
                <tr key={row.label} className="border-b border-lightBorder/60 dark:border-darkBorder/60">
                  <td className="sticky left-0 bg-lightCard dark:bg-darkCard py-2 px-2 text-lightMuted dark:text-darkMuted whitespace-nowrap">
                    {row.label}
                  </td>
                  {comparedCompanies.map((c) => (
                    <td key={c.ticker} className="py-2 px-2 text-right font-medium tabular-nums whitespace-nowrap">
                      {row.fn(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* POP-UP MODAL: Ficha Completa de Empresa */}
      {(() => {
        const modalComp = list.find((c) => c.ticker === detailTicker);
        if (!modalComp) return null;
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
            onClick={() => setDetailTicker(null)}
          >
            <div
              className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 sm:p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <CompanyLogo ticker={modalComp.ticker} name={modalComp.name} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amberOil/15 text-amberOil">
                        {modalComp.exchange}
                      </span>
                      <span className="text-xs text-lightMuted dark:text-darkMuted">
                        {modalComp.sector} · {modalComp.country}
                      </span>
                    </div>
                    <h2 className="text-xl font-bold">
                      {modalComp.name} ({modalComp.ticker})
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailTicker(null)}
                  className="h-8 w-8 shrink-0 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil"
                  aria-label="Cerrar ficha"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-lightBg/60 dark:bg-darkBg/60 border border-lightBorder/70 dark:border-darkBorder/70 px-4 py-3">
                <div className="text-2xl font-bold tabular-nums">
                  {formatMoney(modalComp.priceUsd, currency, usdArsRate)}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <ChangePill value={modalComp.change1d} compact />
                  <span className="text-lightMuted dark:text-darkMuted tabular-nums">
                    1M: <strong className={modalComp.change1m >= 0 ? 'text-up' : 'text-down'}>{formatNumber(modalComp.change1m, 1)}%</strong>
                  </span>
                  <span className="text-lightMuted dark:text-darkMuted tabular-nums">
                    YTD: <strong className={modalComp.changeYtd >= 0 ? 'text-up' : 'text-down'}>{formatNumber(modalComp.changeYtd, 1)}%</strong>
                  </span>
                  <span className="text-lightMuted dark:text-darkMuted tabular-nums">
                    1A: <strong className={modalComp.change1y >= 0 ? 'text-up' : 'text-down'}>{formatNumber(modalComp.change1y, 1)}%</strong>
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-lightMuted dark:text-darkMuted leading-relaxed">
                {modalComp.summary}
              </p>

              {/* 12m mini chart */}
              {Array.isArray(modalComp.history) && modalComp.history.length > 0 && (
                <div className="w-full h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={modalComp.history} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} width={46} />
                      <Tooltip {...lineTooltipProps} formatter={(v) => [formatMoney(v, currency, usdArsRate), modalComp.ticker]} />
                      <Line type="monotone" dataKey="price" stroke="#D4A14E" strokeWidth={2.2} dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {[
                  { label: 'Market Cap', val: `USD ${formatNumber(modalComp.marketCapB, 1)}B` },
                  { label: 'P/E', val: `${formatNumber(modalComp.peRatio, 1)}x` },
                  { label: 'EV/EBITDAX', val: `${formatNumber(modalComp.evEbitdax, 1)}x` },
                  { label: 'Div. Yield', val: `${formatNumber(modalComp.dividendYield, 2)}%` },
                  { label: 'Deuda/EBITDA', val: `${formatNumber(modalComp.debtToEbitda, 2)}x` },
                  { label: 'ROE / ROCE', val: `${formatNumber(modalComp.rocePct, 1)}%` },
                  { label: 'FCF Yield', val: `${formatNumber(modalComp.fcfYieldPct, 1)}%` },
                  { label: 'Producción', val: modalComp.productionKboed ? `${formatNumber(modalComp.productionKboed, 1)} kboe/d` : 'Midstream / Serv.' },
                  { label: 'Lifting Cost', val: modalComp.liftingCostUsd ? `USD ${formatNumber(modalComp.liftingCostUsd, 1)}/boe` : '—' },
                  { label: 'Breakeven', val: modalComp.breakevenUsd ? `USD ${formatNumber(modalComp.breakevenUsd, 1)}/bbl` : '—' },
                  { label: 'Reservas 1P', val: modalComp.reservesMmboe ? `${formatNumber(modalComp.reservesMmboe, 0)} MMboe` : '—' },
                  { label: 'Ratio R/P', val: modalComp.reserveLifeYears ? `${formatNumber(modalComp.reserveLifeYears, 1)} años` : '—' },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-2.5">
                    <div className="text-[10px] text-lightMuted dark:text-darkMuted">{m.label}</div>
                    <div className="text-xs sm:text-sm font-semibold tabular-nums mt-0.5">{m.val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* POP-UP MODAL: Comparativa Rápida (hasta 4 empresas) */}
      {compareModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setCompareModalOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  Comparativa rápida ({comparedCompanies.length} empresas)
                </h2>
                <p className="text-xs text-lightMuted dark:text-darkMuted">
                  Métricas clave lado a lado en {currency}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="h-8 w-8 shrink-0 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil"
                aria-label="Cerrar comparativa"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                    <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2.5 px-2 font-medium">Métrica</th>
                    {comparedCompanies.map((c) => (
                      <th key={c.ticker} className="text-right py-2.5 px-2">
                        <div className="inline-flex items-center justify-end gap-1.5 font-bold text-lightText dark:text-darkText">
                          <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                          {c.ticker}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { label: `Precio (${currency})`, fn: (c) => formatMoney(c.priceUsd, currency, usdArsRate) },
                    { label: 'Var. 1D', fn: (c) => `${formatNumber(c.change1d, 2)}%` },
                    { label: 'Var. 1A', fn: (c) => `${formatNumber(c.change1y, 1)}%` },
                    { label: 'Market Cap (B USD)', fn: (c) => formatNumber(c.marketCapB, 1) },
                    { label: 'P/E', fn: (c) => `${formatNumber(c.peRatio, 1)}x` },
                    { label: 'EV/EBITDAX', fn: (c) => `${formatNumber(c.evEbitdax, 1)}x` },
                    { label: 'Deuda/EBITDA', fn: (c) => `${formatNumber(c.debtToEbitda, 2)}x` },
                    { label: 'ROCE (%)', fn: (c) => `${formatNumber(c.rocePct, 1)}%` },
                    { label: 'FCF Yield (%)', fn: (c) => `${formatNumber(c.fcfYieldPct, 1)}%` },
                    { label: 'Div. Yield (%)', fn: (c) => `${formatNumber(c.dividendYield, 2)}%` },
                    { label: 'Producción (kboe/d)', fn: (c) => (c.productionKboed ? formatNumber(c.productionKboed, 1) : '—') },
                    { label: 'Lifting Cost (USD/boe)', fn: (c) => (c.liftingCostUsd ? formatNumber(c.liftingCostUsd, 1) : '—') },
                    { label: 'Breakeven (USD/bbl)', fn: (c) => (c.breakevenUsd ? formatNumber(c.breakevenUsd, 1) : '—') },
                    { label: 'Reservas 1P (MMboe)', fn: (c) => (c.reservesMmboe ? formatNumber(c.reservesMmboe, 0) : '—') },
                  ].map((row) => (
                    <tr key={row.label} className="border-b border-lightBorder/60 dark:border-darkBorder/60">
                      <td className="sticky left-0 bg-lightCard dark:bg-darkCard py-2 px-2 text-lightMuted dark:text-darkMuted whitespace-nowrap">
                        {row.label}
                      </td>
                      {comparedCompanies.map((c) => (
                        <td key={c.ticker} className="py-2 px-2 text-right font-semibold tabular-nums whitespace-nowrap">
                          {row.fn(c)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
