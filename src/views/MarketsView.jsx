import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpDown, BarChart3, Building2, ChevronDown, ChevronUp, GitCompare, TrendingUp, X } from 'lucide-react';
import { ChangePill, ViewToggle } from '../components/UI';
import CommodityIcon from '../components/CommodityIcon';
import CompanyLogo from '../components/CompanyLogo';
import MarketsProPanels from '../components/MarketsProPanels';
import WorldOilRanking from '../components/WorldOilRanking';
import WorldMineralRanking from '../components/WorldMineralRanking';
import miningRankingsData from '../data/miningRankings.json';
import { useLanguage } from '../i18n/LanguageContext';
import {
  calcStats,
  convertFromUsd,
  formatDateShort,
  formatMoney,
  formatNumber,
} from '../utils/format';

const CATEGORY_TABS = [
  { id: 'Todos', label: 'Todos' },
  { id: 'Energía', label: 'Energía' },
  { id: 'Crudos', label: 'Petróleo Crudo' },
  { id: 'Gas', label: 'Gas Natural & GNL' },
  { id: 'Refinados', label: 'Gasoil & Refinados' },
  { id: 'Minería & Metales', label: 'Minería & Metales' },
];
const REFINED_UNITS = [
  { id: 'orig', label: 'Original' },
  { id: 'L', label: 'Litro' },
  { id: 'gal', label: 'Galón' },
  { id: 'bbl', label: 'Barril' },
];
const COMPARE_COLORS = [
  '#D4A14E', '#10B981', '#60A5FA', '#A78BFA',
  '#F97316', '#EC4899', '#14B8A6', '#EAB308',
  '#EF4444', '#84CC16', '#06B6D4', '#8B5CF6',
  '#F43F5E', '#3B82F6', '#22C55E', '#94A3B8',
];
const RANGE_OPTS = [
  { id: '1D', slice: 2 },
  { id: '1S', slice: 2 },
  { id: '1M', slice: 3 },
  { id: '3M', slice: 4 },
  { id: '6M', slice: 6 },
  { id: '1A', slice: 12 },
  { id: 'Todo', slice: 999 },
];

function safeNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function getExposure(company) {
  const s = String(company?.sector || '').toLowerCase();
  if (s.includes('servicio')) return 'Servicios';
  if (s.includes('refin')) return 'Refino';
  if (s.includes('midstream') || s.includes('infra')) return 'Midstream';
  if (s.includes('gas')) return 'Gas';
  if (s.includes('integrada') || s.includes('supermajor')) return 'Integrada';
  return 'Crudo';
}

function convertBenchmarkUnit(priceUsd, currentUnit, targetUnit) {
  const p = safeNum(priceUsd, 0);
  if (targetUnit === 'orig' || currentUnit === 'MMBtu' || currentUnit === 'MMBtu eq.') {
    return { price: p, unit: currentUnit };
  }
  // Convert to price per barrel first
  let perBbl = p;
  if (currentUnit === 'gal') perBbl = p * 42;
  else if (currentUnit === 'L') perBbl = p * 158.987;

  if (targetUnit === 'bbl') return { price: perBbl, unit: 'bbl' };
  if (targetUnit === 'gal') return { price: perBbl / 42, unit: 'gal' };
  if (targetUnit === 'L') return { price: perBbl / 158.987, unit: 'L' };
  return { price: p, unit: currentUnit };
}

export default function MarketsView({
  markets,
  producers = [],
  companies = [],
  currency,
  rates,
  isDark,
  onSelectCompany,
  onNavigate,
  initialCommodityId = null,
  onClearInitialCommodity,
}) {
  const { t } = useLanguage();
  const [category, setCategory] = useState('Todos');
  const [mode, setMode] = useState('cards');
  const [selectedId, setSelectedId] = useState('brent');
  const [modalOpen, setModalOpen] = useState(false);
  const [historyRange, setHistoryRange] = useState('1A');
  const [refinedUnit, setRefinedUnit] = useState('orig');
  const [compareIds, setCompareIds] = useState(['brent', 'wti']);
  const [showAllCards, setShowAllCards] = useState(false);

  useEffect(() => {
    if (!initialCommodityId) return;
    setSelectedId(initialCommodityId);
    setModalOpen(true);
    if (onClearInitialCommodity) onClearInitialCommodity();
  }, [initialCommodityId, onClearInitialCommodity]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const openCommodity = (id) => {
    setSelectedId(id);
    setModalOpen(true);
  };

  const safeMarkets = markets && typeof markets === 'object' ? markets : {};
  const benchmarks = Array.isArray(safeMarkets.benchmarks) ? safeMarkets.benchmarks : [];
  const spreadHistory = Array.isArray(safeMarkets.spreadHistory) ? safeMarkets.spreadHistory : [];
  const companyList = Array.isArray(companies) ? companies : [];

  const gridColor = isDark ? '#232833' : '#E3E6EC';
  const tickColor = isDark ? '#9AA2B1' : '#5B6474';
  const tooltipBg = isDark ? '#161A22' : '#FFFFFF';
  const tooltipBorder = isDark ? '#2D3545' : '#D8DEE8';

  const [tableSortBy, setTableSortBy] = useState(null);
  const [tableSortDir, setTableSortDir] = useState('desc');

  const handleTableSort = (field) => {
    if (tableSortBy === field) {
      setTableSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setTableSortBy(field);
      setTableSortDir('desc');
    }
  };

  const filtered = useMemo(() => {
    if (category === 'Todos') return benchmarks;
    if (category === 'Energía') {
      return benchmarks.filter((b) => b?.group !== 'Minería & Metales');
    }
    if (category === 'Minería & Metales') {
      return benchmarks.filter((b) => b?.group === 'Minería & Metales');
    }
    if (category === 'Refinados') {
      return benchmarks.filter((b) => b?.category === 'Refinados' || b?.id === 'glp');
    }
    if (category === 'Gas') {
      return benchmarks.filter((b) => b?.category === 'Gas' && b?.id !== 'glp');
    }
    return benchmarks.filter((b) => b?.category === category);
  }, [benchmarks, category]);

  const sortedTableRows = useMemo(() => {
    if (!tableSortBy) return filtered;
    const arr = [...filtered];
    arr.sort((a, b) => {
      if (tableSortBy === 'name') {
        const av = String(a?.name ?? '');
        const bv = String(b?.name ?? '');
        return tableSortDir === 'desc' ? bv.localeCompare(av) : av.localeCompare(bv);
      }
      const getVal = (item) => {
        if (!item) return NaN;
        if (tableSortBy === 'range52w') {
          const lo = Number(item.low52w);
          const hi = Number(item.high52w);
          return Number.isFinite(lo) && Number.isFinite(hi) ? hi - lo : NaN;
        }
        const raw = item[tableSortBy];
        return raw === null || raw === undefined || raw === '' ? NaN : Number(raw);
      };
      const av = getVal(a);
      const bv = getVal(b);
      const aBad = !Number.isFinite(av);
      const bBad = !Number.isFinite(bv);
      if (aBad && bBad) return 0;
      if (aBad) return 1;
      if (bBad) return -1;
      return tableSortDir === 'desc' ? bv - av : av - bv;
    });
    return arr;
  }, [filtered, tableSortBy, tableSortDir]);

  const topMoversCompanies = useMemo(() => {
    return [...companyList]
      .sort((a, b) => Math.abs(safeNum(b?.change1d, 0)) - Math.abs(safeNum(a?.change1d, 0)))
      .slice(0, 3);
  }, [companyList]);

  const activeBenchmark =
    benchmarks.find((b) => b?.id === selectedId) || benchmarks[0] || null;

  const activeStats = useMemo(
    () => calcStats(Array.isArray(activeBenchmark?.history) ? activeBenchmark.history : []),
    [activeBenchmark]
  );

  const historyData = useMemo(() => {
    const opt = RANGE_OPTS.find((r) => r.id === historyRange) || RANGE_OPTS[5];
    const full = Array.isArray(activeBenchmark?.history) ? activeBenchmark.history : [];
    const sliced = full.length > opt.slice ? full.slice(-opt.slice) : full;
    return sliced
      .filter((pt) => pt && pt.date != null)
      .map((pt) => {
        const converted = convertFromUsd(safeNum(pt.price), currency, rates);
        const val = safeNum(converted, 0);
        return {
          date: formatDateShort(pt.date),
          price: Number(val.toFixed(currency === 'ARS' ? 0 : 2)),
        };
      });
  }, [activeBenchmark, currency, rates, historyRange]);

  const toggleCompareId = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const comparedItems = useMemo(
    () => compareIds.map((id) => benchmarks.find((b) => b?.id === id)).filter(Boolean),
    [compareIds, benchmarks]
  );

  const compareChartData = useMemo(() => {
    const firstHist = Array.isArray(comparedItems[0]?.history) ? comparedItems[0].history : [];
    if (!comparedItems.length || !firstHist.length) return [];
    const baseDates = firstHist.map((h) => h?.date).filter(Boolean);
    return baseDates.map((d, idx) => {
      const row = { date: formatDateShort(d) };
      comparedItems.forEach((b) => {
        const hist = Array.isArray(b?.history) ? b.history : [];
        const first = safeNum(hist[0]?.price, 1) || 1;
        const curr = safeNum(hist[idx]?.price, first);
        row[b.id] = Number((((curr / first) - 1) * 100).toFixed(2));
      });
      return row;
    });
  }, [comparedItems]);

  const spreadData = useMemo(() => {
    return spreadHistory
      .filter((pt) => pt && pt.date != null)
      .map((pt) => {
        const converted = convertFromUsd(safeNum(pt.spread), currency, rates);
        return {
          date: formatDateShort(pt.date),
          spread: Number(safeNum(converted, 0).toFixed(currency === 'ARS' ? 0 : 2)),
        };
      });
  }, [spreadHistory, currency, rates]);

  const spreadAvgUsd = useMemo(() => {
    if (!spreadHistory.length) return 0;
    const sum = spreadHistory.reduce((acc, pt) => acc + safeNum(pt?.spread, 0), 0);
    return sum / spreadHistory.length;
  }, [spreadHistory]);

  const latestSpread = spreadHistory.length ? spreadHistory[spreadHistory.length - 1] : null;

  const getRangePct = (item) => {
    const min = safeNum(item?.low52w, 0);
    const max = safeNum(item?.high52w, 1);
    if (max <= min) return 50;
    return Math.max(0, Math.min(100, ((safeNum(item?.priceUsd, min) - min) / (max - min)) * 100));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t.markets.title}</h1>
        <p className="text-sm text-lightMuted dark:text-darkMuted">
          {t.markets.subtitle} {currency} {t.markets.subtitleEnd}
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2 flex-nowrap overflow-x-auto no-scrollbar sm:flex-wrap max-w-full pb-0.5 sm:pb-0">
          {[
            { id: 'Todos', label: t.common.all },
            { id: 'Energía', label: t.common.energy },
            { id: 'Crudos', label: t.common.crudes },
            { id: 'Gas', label: t.common.gasLng },
            { id: 'Refinados', label: t.common.refined },
            { id: 'Minería & Metales', label: t.common.miningMetals },
          ].map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-amberOil text-darkBg border-amberOil'
                  : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
              }`}
            >
              {cat.label}
            </button>
          ))}
          {category === 'Refinados' && (
            <div className="inline-flex items-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 ml-1">
              {REFINED_UNITS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setRefinedUnit(u.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    refinedUnit === u.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <ViewToggle mode={mode} onChange={setMode} />
      </div>

      {/* Cards or Table */}
      {mode === 'cards' ? (
        <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {(showAllCards ? filtered : filtered.slice(0, 12)).map((item) => {
            if (!item) return null;
            const pct52 = getRangePct(item);
            const rawPrice = safeNum(item.priceUsd, 0);
            const chg1d = safeNum(item.change1d, 0);
            const denom = 1 + chg1d / 100;
            const prevCloseUsd = denom !== 0 ? rawPrice / denom : rawPrice;
            const diffUsd = rawPrice - prevCloseUsd;
            const disp = convertBenchmarkUnit(rawPrice, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
            const diffDisp = convertBenchmarkUnit(diffUsd, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
            const lowDisp = convertBenchmarkUnit(item.low52w, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
            const highDisp = convertBenchmarkUnit(item.high52w, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
            return (
              <button
                key={item.id ?? item.name}
                type="button"
                onClick={() => openCommodity(item.id)}
                className={`text-left rounded-2xl border p-4 transition-colors ${
                  selectedId === item.id
                    ? 'border-amberOil bg-amberOil/5 dark:bg-amberOil/10'
                    : 'border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-amberOil/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CommodityIcon id={item.id} name={item.name} category={item.category} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{item.name ?? '—'}</div>
                      <div className="text-[11px] text-lightMuted dark:text-darkMuted flex flex-wrap items-center gap-1">
                        <span>{item.category ?? 'Mercado'} · {disp.unit ?? ''}</span>
                        {item.referenceBadge && (
                          <span className="rounded px-1.5 py-0.2 bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[9px] font-semibold">
                            {item.referenceBadge}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <ChangePill value={chg1d} compact />
                </div>

                <div className="flex items-baseline justify-between gap-2 my-2">
                  <span className="text-xl font-bold tabular-nums">
                    {formatMoney(disp.price, currency, rates, disp.unit === 'L' ? 3 : 2)}
                  </span>
                  <span className={`text-[11px] tabular-nums ${diffDisp.price >= 0 ? 'text-up' : 'text-down'}`}>
                    {diffDisp.price >= 0 ? '+' : ''}
                    {formatMoney(diffDisp.price, currency, rates, disp.unit === 'L' ? 3 : 2)}
                  </span>
                </div>

                {/* 52-week range bar */}
                <div className="my-2.5" title={`Posición actual en el rango de 52 semanas: ${formatNumber(pct52, 0)}%`}>
                  <div className="flex justify-between text-[10px] text-lightMuted dark:text-darkMuted mb-1 tabular-nums">
                    <span>Mín {formatMoney(lowDisp.price, currency, rates, disp.unit === 'L' ? 2 : 1)}</span>
                    <span className="text-amberOil font-medium">{formatNumber(pct52, 0)}%</span>
                    <span>Máx {formatMoney(highDisp.price, currency, rates, disp.unit === 'L' ? 2 : 1)}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-lightBorder dark:bg-darkBorder overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amberOil transition-all duration-300"
                      style={{ width: `${pct52}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1 text-[10px] text-lightMuted dark:text-darkMuted border-t border-lightBorder/60 dark:border-darkBorder/60 pt-2">
                  {[
                    { l: '1S', v: safeNum(item.change1w, 0) },
                    { l: '1M', v: safeNum(item.change1m, 0) },
                    { l: '3M', v: safeNum(item.change3m, 0) },
                    { l: 'YTD', v: safeNum(item.changeYtd, 0) },
                    { l: '1A', v: safeNum(item.change1y, 0) },
                  ].map((x) => (
                    <div key={x.l}>
                      <span className="block">{x.l}</span>
                      <span className={x.v >= 0 ? 'text-up' : 'text-down'}>
                        {formatNumber(x.v, 1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            );
          })}
        </div>
        {filtered.length > 12 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllCards((v) => !v)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-2 text-xs font-semibold hover:border-amberOil hover:text-amberOil transition-colors"
            >
              {showAllCards ? (
                <>
                  Mostrar menos <ChevronUp className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Mostrar más ({filtered.length - 12} restantes) <ChevronDown className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        )}
        </div>
      ) : (
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                <th className="py-2.5 px-1.5 text-left font-medium w-8">#</th>
                <th className="text-left py-2.5 px-2 font-medium whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleTableSort('name')}
                    className={`inline-flex items-center gap-1 hover:text-amberOil ${tableSortBy === 'name' ? 'text-amberOil font-semibold' : ''}`}
                  >
                    Referencia
                    {tableSortBy === 'name' ? (
                      tableSortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-50" />
                    )}
                  </button>
                </th>
                {[
                  { id: 'priceUsd', label: `Precio (${currency})` },
                  { id: 'change1d', label: '1D' },
                  { id: 'change1w', label: '1S' },
                  { id: 'change1m', label: '1M' },
                  { id: 'change3m', label: '3M' },
                  { id: 'changeYtd', label: 'YTD' },
                  { id: 'change1y', label: '1A' },
                  { id: 'range52w', label: `Rango 52S (${currency})` },
                ].map((col) => {
                  const isActive = tableSortBy === col.id;
                  return (
                    <th key={col.id} className="text-right py-2.5 px-2 font-medium whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleTableSort(col.id)}
                        className={`inline-flex items-center gap-1 hover:text-amberOil ${isActive ? 'text-amberOil font-semibold' : ''}`}
                      >
                        {col.label}
                        {isActive ? (
                          tableSortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />
                        ) : (
                          <ArrowUpDown className="h-3 w-3 opacity-50" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sortedTableRows.map((item, rowIdx) => {
                if (!item) return null;
                const disp = convertBenchmarkUnit(item.priceUsd, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
                const lowDisp = convertBenchmarkUnit(item.low52w, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
                const highDisp = convertBenchmarkUnit(item.high52w, item.unit, category === 'Refinados' ? refinedUnit : 'orig');
                return (
                  <tr
                    key={item.id ?? item.name}
                    onClick={() => openCommodity(item.id)}
                    className={`border-b border-lightBorder/60 dark:border-darkBorder/60 cursor-pointer transition-colors ${
                      selectedId === item.id
                        ? 'bg-amberOil/10'
                        : 'hover:bg-lightBg dark:hover:bg-darkBg/60'
                    }`}
                  >
                    <td className="py-2.5 px-1.5 text-xs text-lightMuted dark:text-darkMuted tabular-nums">
                      {rowIdx + 1}
                    </td>
                    <td className="py-2.5 px-2 font-semibold whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <CommodityIcon id={item.id} name={item.name} category={item.category} size="sm" />
                        <span>{item.name ?? '—'}</span>
                        <span className="text-[10px] font-normal text-lightMuted dark:text-darkMuted">
                          ({disp.unit})
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right font-medium tabular-nums">
                      {formatMoney(disp.price, currency, rates, disp.unit === 'L' ? 3 : 2)}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChangePill value={safeNum(item.change1d, 0)} compact />
                    </td>
                    {[item.change1w, item.change1m, item.change3m, item.changeYtd, item.change1y].map(
                      (val, idx) => {
                        const n = safeNum(val, 0);
                        return (
                          <td key={idx} className="py-2.5 px-2 text-right text-xs tabular-nums">
                            <span className={n >= 0 ? 'text-up' : 'text-down'}>
                              {formatNumber(n, 1)}%
                            </span>
                          </td>
                        );
                      }
                    )}
                    <td className="py-2.5 px-2 text-right text-xs text-lightMuted dark:text-darkMuted tabular-nums">
                      {formatMoney(lowDisp.price, currency, rates, disp.unit === 'L' ? 2 : 1)} –{' '}
                      {formatMoney(highDisp.price, currency, rates, disp.unit === 'L' ? 2 : 1)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Detailed historical chart (well-spaced) */}
      <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp className="h-4 w-4 text-amberOil shrink-0" />
              <h2 className="text-base font-semibold">
                Evolución histórica: {activeBenchmark?.name}
              </h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {activeBenchmark?.description} · Fuente: {activeBenchmark?.source}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              {RANGE_OPTS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHistoryRange(opt.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    historyRange === opt.id
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {opt.id}
                </button>
              ))}
            </div>
            <div className="rounded-lg bg-lightBg dark:bg-darkBg border border-lightBorder/80 dark:border-darkBorder/80 px-3 py-1.5">
              <span className="text-lightMuted dark:text-darkMuted">Prom.: </span>
              <span className="font-semibold tabular-nums">
                {formatMoney(activeStats.avg, currency, rates)}
              </span>
            </div>
            <div className="rounded-lg bg-lightBg dark:bg-darkBg border border-lightBorder/80 dark:border-darkBorder/80 px-3 py-1.5">
              <span className="text-lightMuted dark:text-darkMuted">Volat.: </span>
              <span className="font-semibold tabular-nums text-amberOil">
                {formatNumber(activeStats.volatility, 1)}%
              </span>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div className="w-full h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={historyData} margin={{ top: 16, right: 24, left: 8, bottom: 12 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={40}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    domain={['auto', 'auto']}
                    width={currency === 'ARS' ? 76 : 56}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: '0.75rem',
                      fontSize: '12px',
                    }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#111318', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#374151' }}
                      cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                    formatter={(val) => [
                      `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                      activeBenchmark?.name,
                    ]}
                  />
                  <Line
                    type="monotone"
                    dataKey="price"
                    stroke="#D4A14E"
                    strokeWidth={2.4}
                    dot={false}
                    activeDot={{ r: 5, fill: '#D4A14E' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-line comparative chart + Expanded Spread panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <GitCompare className="h-4 w-4 text-amberOil shrink-0" />
                <h2 className="text-base font-semibold">Comparador multi-línea (Variación %)</h2>
              </div>
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Rendimiento porcentual comparado sin mezclar escalas ({compareIds.length} seleccionados)
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompareIds(benchmarks.map((b) => b.id))}
                className="rounded-md border border-lightBorder dark:border-darkBorder px-2.5 py-1 text-[11px] font-medium hover:border-amberOil hover:text-amberOil transition-colors"
              >
                Todos
              </button>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="rounded-md border border-lightBorder dark:border-darkBorder px-2.5 py-1 text-[11px] font-medium hover:border-down hover:text-down transition-colors"
              >
                Limpiar
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {benchmarks.map((b) => {
              const active = compareIds.includes(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => toggleCompareId(b.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium border transition-colors ${
                    active
                      ? 'bg-amberOil/15 text-amberOil border-amberOil/50'
                      : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {b.name}
                </button>
              );
            })}
          </div>

          {comparedItems.length === 0 ? (
            <div className="h-80 flex items-center justify-center rounded-xl border border-dashed border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
              Seleccioná uno o más activos arriba para comparar su variación porcentual (%).
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={compareChartData} margin={{ top: 16, right: 24, left: 16, bottom: 16 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fill: tickColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={36}
                        tickMargin={10}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fill: tickColor, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        tickMargin={6}
                        width={56}
                        domain={['auto', 'auto']}
                        tickFormatter={(v) => `${Number(v) > 0 ? '+' : ''}${formatNumber(v, 0)}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: tooltipBg,
                          borderColor: tooltipBorder,
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                        }}
                        labelStyle={{ color: isDark ? '#F4F5F7' : '#0F172A', fontWeight: 600, marginBottom: '4px' }}
                        itemStyle={{ color: isDark ? '#E5E7EB' : '#1E293B' }}
                        cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                        formatter={(val, name) => [`${Number(val) > 0 ? '+' : ''}${formatNumber(val, 2)}%`, name]}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
                      {comparedItems.map((b, idx) => (
                        <Line
                          key={b.id}
                          type="monotone"
                          dataKey={b.id}
                          name={b.name}
                          stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          strokeWidth={2}
                          dot={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-1">
            <BarChart3 className="h-4 w-4 text-amberOil shrink-0" />
            <h2 className="text-base font-semibold">Spread Brent–WTI</h2>
          </div>
          <p className="text-xs text-lightMuted dark:text-darkMuted mb-3">
            Diferencial por barril entre crudo internacional y estadounidense
          </p>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <div className="text-3xl font-bold text-amberOil tabular-nums">
              {formatMoney(latestSpread?.spread, currency, rates)}
            </div>
            <div className="text-xs text-lightMuted dark:text-darkMuted tabular-nums">
              Prom.: {formatMoney(spreadAvgUsd, currency, rates)}
            </div>
          </div>
          <p className="text-[11px] text-lightMuted dark:text-darkMuted leading-relaxed mb-4">
            Un spread más amplio favorece la competitividad de exportación del crudo americano y
            mejora el margen de refinerías con acceso a WTI.
          </p>

          <div className="w-full h-72 mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spreadData} margin={{ top: 12, right: 16, left: 10, bottom: 14 }}>
                <defs>
                  <linearGradient id="spreadGradExpanded" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4A14E" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#D4A14E" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={44}
                  tickMargin={8}
                  interval="preserveStartEnd"
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={6}
                  width={currency === 'ARS' ? 68 : 48}
                  tickFormatter={(v) => formatNumber(v, currency === 'ARS' ? 0 : 1)}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: tooltipBg,
                    borderColor: tooltipBorder,
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                  }}
                  labelStyle={{ color: isDark ? '#F4F5F7' : '#0F172A', fontWeight: 600, marginBottom: '4px' }}
                  itemStyle={{ color: isDark ? '#E5E7EB' : '#1E293B' }}
                  cursor={{ fill: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)', stroke: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)' }}
                  formatter={(val) => [
                    `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                    'Spread',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="spread"
                  stroke="#D4A14E"
                  strokeWidth={2}
                  fill="url(#spreadGradExpanded)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <MarketsProPanels
        markets={markets}
        currency={currency}
        rates={rates}
        isDark={isDark}
      />

      <WorldOilRanking producers={producers} isDark={isDark} />

      {/* World Mining Rankings: Lithium, Gold, Copper (USGS MCS 2026) */}
      {(miningRankingsData?.rankings || []).map((ranking) => (
        <WorldMineralRanking key={ranking.id} data={ranking} isDark={isDark} />
      ))}

      {/* Compact Empresas & Acciones summary */}
      {companyList.length > 0 && (
        <section className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-amberOil shrink-0" />
              <h2 className="text-sm sm:text-base font-semibold">
                {t.markets.companiesSummaryTitle}
              </h2>
            </div>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              {t.markets.companiesSummarySub}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap sm:items-center gap-2">
            {topMoversCompanies.map((c) => (
              <button
                key={c.ticker}
                type="button"
                onClick={() => {
                  if (onSelectCompany) onSelectCompany(c.ticker);
                  if (onNavigate) onNavigate('stocks');
                }}
                className="w-full sm:w-auto inline-flex items-center justify-between sm:justify-start gap-2 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/60 dark:bg-darkBg/60 px-3 py-2 sm:px-2.5 sm:py-1.5 text-xs hover:border-amberOil/60 transition-colors"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                  <span className="font-bold">{c.ticker}</span>
                </span>
                <span className={`tabular-nums font-semibold ${safeNum(c.change1d) >= 0 ? 'text-up' : 'text-down'}`}>
                  {safeNum(c.change1d) >= 0 ? '+' : ''}{formatNumber(c.change1d, 1)}%
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('stocks')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-xl bg-amberOil hover:bg-amberOil-hover text-darkBg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              {t.markets.seeAllStocks}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* Interactive Commodity Detail Modal */}
      {modalOpen && activeBenchmark && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <CommodityIcon
                  id={activeBenchmark.id}
                  name={activeBenchmark.name}
                  category={activeBenchmark.category}
                  size="lg"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold truncate">{activeBenchmark.name}</h2>
                    <ChangePill value={safeNum(activeBenchmark.change1d, 0)} compact />
                  </div>
                  <p className="text-xs text-lightMuted dark:text-darkMuted">
                    {activeBenchmark.category} · {activeBenchmark.unit} · Fuente: {activeBenchmark.source}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil shrink-0"
                aria-label="Cerrar ficha de commodity"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeBenchmark.description && (
              <p className="text-xs text-lightMuted dark:text-darkMuted leading-relaxed">
                {activeBenchmark.description}
              </p>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Precio actual ({currency})
                </span>
                <span className="text-lg font-bold tabular-nums">
                  {formatMoney(activeBenchmark.priceUsd, currency, rates)}
                </span>
              </div>
              <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Rango 52S
                </span>
                <span className="text-xs font-semibold tabular-nums">
                  {formatMoney(activeBenchmark.low52w, currency, rates, 1)} –{' '}
                  {formatMoney(activeBenchmark.high52w, currency, rates, 1)}
                </span>
              </div>
              <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Promedio período
                </span>
                <span className="text-sm font-bold tabular-nums">
                  {formatMoney(activeStats.avg, currency, rates)}
                </span>
              </div>
              <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Volatilidad aprox.
                </span>
                <span className="text-sm font-bold tabular-nums text-amberOil">
                  {formatNumber(activeStats.volatility, 1)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2 text-center rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/40 dark:bg-darkBg/40 p-2.5 text-xs">
              {[
                { l: '1S', v: safeNum(activeBenchmark.change1w, 0) },
                { l: '1M', v: safeNum(activeBenchmark.change1m, 0) },
                { l: '3M', v: safeNum(activeBenchmark.change3m, 0) },
                { l: 'YTD', v: safeNum(activeBenchmark.changeYtd, 0) },
                { l: '1A', v: safeNum(activeBenchmark.change1y, 0) },
              ].map((x) => (
                <div key={x.l}>
                  <span className="block text-[10px] text-lightMuted dark:text-darkMuted">{x.l}</span>
                  <span className={`font-semibold tabular-nums ${x.v >= 0 ? 'text-up' : 'text-down'}`}>
                    {x.v >= 0 ? '+' : ''}{formatNumber(x.v, 1)}%
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                Gráfico histórico ({currency})
              </h3>
              <div className="inline-flex flex-wrap rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
                {RANGE_OPTS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHistoryRange(opt.id)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      historyRange === opt.id
                        ? 'bg-amberOil text-darkBg'
                        : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                    }`}
                  >
                    {opt.id}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[540px] w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historyData} margin={{ top: 12, right: 20, left: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={36}
                      tickMargin={8}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      width={currency === 'ARS' ? 76 : 56}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                      }}
                      labelStyle={{ color: isDark ? '#F4F5F7' : '#0F172A', fontWeight: 600, marginBottom: '4px' }}
                      itemStyle={{ color: isDark ? '#E5E7EB' : '#1E293B' }}
                      formatter={(val) => [
                        `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                        activeBenchmark.name,
                      ]}
                    />
                    <Line
                      type="monotone"
                      dataKey="price"
                      stroke="#D4A14E"
                      strokeWidth={2.4}
                      dot={false}
                      activeDot={{ r: 5, fill: '#D4A14E' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
