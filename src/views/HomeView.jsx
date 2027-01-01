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
import { Activity, ArrowDownRight, ArrowRight, ArrowUpRight, ExternalLink, Flame, Newspaper, X } from 'lucide-react';
import { ChangePill, ViewToggle } from '../components/UI';
import CompanyLogo from '../components/CompanyLogo';
import CommodityIcon from '../components/CommodityIcon';
import AutoScrollTicker from '../components/AutoScrollTicker';
import NewsSpotlightBar from '../components/NewsSpotlightBar';
import LiquidGoldCanvas from '../components/LiquidGoldCanvas';
import HomeSummaryCarousel from '../components/HomeSummaryCarousel';
import { useLanguage } from '../i18n/LanguageContext';
import {
  convertFromUsd,
  formatDateShort,
  formatInteger,
  formatMoney,
  formatNewsDateAr,
  formatNumber,
  sortNewsDesc,
} from '../utils/format';
import { getChartColors, getTooltipProps } from '../utils/chartTheme';

const RANGE_OPTIONS = [
  { id: '3M', label: '3M', slice: 4 },
  { id: '6M', label: '6M', slice: 6 },
  { id: '1A', label: '1A', slice: 12 },
];

const COMPANY_COLORS = ['#D4A14E', '#10B981', '#60A5FA', '#A78BFA'];

function isSafeUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

export default function HomeView({
  markets,
  companies,
  argentina,
  globalData,
  currency,
  rates,
  onNavigate,
  onSelectCompany,
  onSelectCommodity,
  isDark,
}) {
  const { t } = useLanguage();
  const [range, setRange] = useState('1A');
  const [stocksMode, setStocksMode] = useState('cards');
  const [selectedMover, setSelectedMover] = useState(null);
  const [featuredBonds, setFeaturedBonds] = useState([]);

  useEffect(() => {
    let cancelled = false;
    fetch(`./data/bonds.json?t=${Date.now()}`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !Array.isArray(data?.items)) return;
        const picked = data.items
          .filter((b) => b && b.symbol && Number.isFinite(Number(b.price)) && Number.isFinite(Number(b.change1d)))
          .slice(0, 5);
        setFeaturedBonds(picked);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedMover) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSelectedMover(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedMover]);

  const brent = markets.benchmarks.find((b) => b.id === 'brent');
  const wti = markets.benchmarks.find((b) => b.id === 'wti');
  const henryHub = markets.benchmarks.find((b) => b.id === 'henry-hub');
  const allCompanies = Array.isArray(companies?.companies) ? companies.companies : [];
  const latestNews = useMemo(
    () => sortNewsDesc(globalData?.news).slice(0, 6),
    [globalData?.news]
  );

  const chartData = useMemo(() => {
    const opt = RANGE_OPTIONS.find((o) => o.id === range) || RANGE_OPTIONS[2];
    const sliced = (markets.spreadHistory || []).slice(-opt.slice);
    return sliced.map((pt) => ({
      date: formatDateShort(pt.date),
      brent: Number((convertFromUsd(pt.brent, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
      wti: Number((convertFromUsd(pt.wti, currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
    }));
  }, [markets.spreadHistory, range, currency, rates]);

  const topCompanies = allCompanies.slice(0, 4);
  const companyPerfData = useMemo(() => {
    if (!topCompanies.length || !topCompanies[0]?.history?.length) return [];
    const dates = topCompanies[0].history.map((h) => h.date);
    return dates.map((d, idx) => {
      const row = { date: d };
      topCompanies.forEach((c) => {
        const first = c.history?.[0]?.price || 1;
        const curr = c.history?.[idx]?.price || first;
        row[c.ticker] = Number(((curr / first) * 100).toFixed(1));
      });
      return row;
    });
  }, [allCompanies]);

  const movers = useMemo(() => {
    const all = [
      ...(markets.benchmarks || []).map((b) => ({
        name: b.name,
        fullName: b.name,
        commodityId: b.id,
        category: b.category,
        ticker: null,
        tag: b.category,
        priceUsd: Number(b.priceUsd || 0),
        change1d: Number(b.change1d || 0),
        change1m: Number(b.change1m || 0),
        change1y: Number(b.change1y || 0),
        unit: b.unit || '',
        source: b.source || '',
        summary: b.description || '',
        history: Array.isArray(b.history) ? b.history.slice(-12) : [],
        price: formatMoney(b.priceUsd, currency, rates),
        target: 'markets',
      })),
      ...allCompanies.map((c) => ({
        name: c.ticker,
        ticker: c.ticker,
        fullName: c.name,
        tag: c.group === 'Minería & Litio' ? c.sector : 'Acción',
        category: c.group === 'Minería & Litio' ? c.sector : (c.sector || 'Energía'),
        priceUsd: Number(c.priceUsd || 0),
        change1d: Number(c.change1d || 0),
        change1m: Number(c.change1m || 0),
        change1y: Number(c.change1y || 0),
        unit: 'acción',
        source: c.exchange || '',
        summary: c.summary || '',
        history: Array.isArray(c.history) ? c.history.slice(-12) : [],
        price: formatMoney(c.priceUsd, currency, rates),
        target: 'stocks',
      })),
    ];
    all.sort((a, b) => b.change1d - a.change1d);
    return {
      gainers: all.slice(0, 3),
      losers: all.slice(-3).reverse(),
    };
  }, [markets.benchmarks, allCompanies, currency, rates]);

  const top5Featured = useMemo(() => {
    if (!allCompanies.length) return [];
    const used = new Set();
    const picks = [];
    const addPick = (comp, reason, tone) => {
      if (!comp || used.has(comp.ticker)) return;
      used.add(comp.ticker);
      picks.push({ ...comp, highlightReason: reason, highlightTone: tone });
    };

    const byDayDesc = [...allCompanies].sort((a, b) => Number(b.change1d || 0) - Number(a.change1d || 0));
    const byDayAsc = [...allCompanies].sort((a, b) => Number(a.change1d || 0) - Number(b.change1d || 0));
    const byVolAbs = [...allCompanies].sort((a, b) => Math.abs(Number(b.change1d || 0)) - Math.abs(Number(a.change1d || 0)));
    const byCap = [...allCompanies].sort((a, b) => Number(b.marketCapB || 0) - Number(a.marketCapB || 0));
    const by1y = [...allCompanies].sort((a, b) => Number(b.change1y || 0) - Number(a.change1y || 0));

    addPick(byDayDesc[0], 'Mayor suba del día', 'up');
    addPick(byDayAsc[0], 'Mayor baja del día', 'down');
    addPick(byVolAbs.find((c) => !used.has(c.ticker)), 'Mayor variación diaria', 'amber');
    addPick(byCap.find((c) => !used.has(c.ticker)), 'Líder por Market Cap', 'neutral');
    addPick(by1y.find((c) => !used.has(c.ticker)), 'Mejor retorno 1A', 'up');

    for (const c of byCap) {
      if (picks.length >= 5) break;
      addPick(c, 'Alta liquidez global', 'neutral');
    }
    return picks.slice(0, 5);
  }, [allCompanies]);

  const latestProd = argentina.monthlyProduction[argentina.monthlyProduction.length - 1] || {};
  const oilTotal = (latestProd.oilShale || 0) + (latestProd.oilConv || 0) || 1;
  const oilShalePct = ((latestProd.oilShale || 0) / oilTotal) * 100;
  const gasTotal = (latestProd.gasShale || 0) + (latestProd.gasConv || 0) || 1;
  const gasShalePct = ((latestProd.gasShale || 0) / gasTotal) * 100;

  const { grid: gridColor, tick: tickColor } = getChartColors(isDark);
  const lineTooltipProps = getTooltipProps(isDark, false);

  const tickerBenchIds = [
    'brent', 'wti', 'henry-hub', 'gold', 'silver', 'copper',
    'medanito', 'escalante', 'platinum', 'aluminum', 'lithium-etf',
    'ttf', 'jkm', 'rbob', 'ulsd', 'opec',
  ];
  const tickerBenchmarks = tickerBenchIds
    .map((id) => (markets.benchmarks || []).find((b) => b.id === id))
    .filter(Boolean);

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="group relative overflow-hidden rounded-2xl border border-lightBorder/80 dark:border-darkBorder/80 bg-gradient-to-b from-lightCard via-lightCard/90 to-lightBg/70 dark:from-darkCard dark:via-darkCard/90 dark:to-darkBg/70 px-2 sm:px-6 py-4 md:py-3.5 lg:py-4 text-center flex flex-col items-center">
        <LiquidGoldCanvas isDark={isDark} />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(11,13,16,0.35)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(11,13,16,0.55)_100%)] z-0"
        />
        <div className="relative z-10 w-full flex flex-col items-center gap-2 md:gap-1.5">
          <div className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-widest text-lightMuted dark:text-darkMuted">
            <span className="h-1.5 w-1.5 rounded-full bg-amberOil animate-pulse" aria-hidden="true" />
            <span>ENERGÍA &amp; MINERÍA GLOBAL</span>
          </div>

          <h1
            style={{ fontFamily: "'Plus Jakarta Sans', Inter, sans-serif" }}
            className="hero-breath max-w-full text-[clamp(14px,4.1vw,18px)] sm:text-3xl md:text-3xl lg:text-4xl font-extrabold tracking-tight leading-[1.15] whitespace-nowrap text-lightText dark:text-darkText transition-transform duration-500 sm:group-hover:scale-[1.03]"
          >
            Mercados{' '}
            <span className="hero-gold-shimmer bg-gradient-to-r from-[#9A6B16] via-[#D4A14E] to-[#9A6B16] dark:from-[#D4A14E] dark:via-[#F3D399] dark:to-[#D4A14E] bg-clip-text text-transparent">
              energéticos
            </span>
            <span
              aria-hidden="true"
              className="hero-divider-pulse inline-block w-[1px] h-[0.8em] align-middle mx-2 sm:mx-3.5 bg-gradient-to-b from-transparent via-amber-400/70 to-transparent"
            />
            Visión{' '}
            <span className="hero-gold-shimmer bg-gradient-to-r from-[#9A6B16] via-[#D4A14E] to-[#9A6B16] dark:from-[#D4A14E] dark:via-[#F3D399] dark:to-[#D4A14E] bg-clip-text text-transparent">
              global
            </span>
          </h1>

          <p className="max-w-full text-[clamp(9.5px,2.6vw,12px)] sm:text-sm md:text-base whitespace-nowrap tracking-tight sm:tracking-normal text-lightMuted dark:text-darkMuted leading-relaxed">
            Datos en tiempo real de petróleo, gas, litio y minería a escala global.
          </p>
        </div>
      </section>

      {/* 1. TOP TICKER: Acciones Energía & Minería (Auto-scroll + pause + drag) */}
      <section className="rounded-2xl border border-[#E2D6BF]/60 dark:border-white/[0.05] bg-lightCard dark:bg-darkCard p-3">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-lightMuted dark:text-darkMuted">
            {t.home.stocksStrip}
          </span>
          <button
            type="button"
            onClick={() => onNavigate('stocks')}
            className="text-[11px] font-medium text-amberOil hover:text-amberOil-hover"
          >
            {t.home.seeStocks}
          </button>
        </div>
        <AutoScrollTicker speed={0.65} direction="left">
          {allCompanies.map((c) => {
            const up = Number(c.change1d || 0) >= 0;
            return (
              <button
                key={c.ticker}
                type="button"
                onClick={() =>
                  setSelectedMover({
                    ticker: c.ticker,
                    fullName: c.name,
                    name: c.name,
                    category: c.sector || 'Energía & Minería',
                    priceUsd: c.priceUsd,
                    change1d: c.change1d,
                    ytd: c.changeYtd,
                    marketCapB: c.marketCapB,
                    country: c.country,
                  })
                }
                className="shrink-0 h-[54px] min-w-[168px] flex items-center gap-2.5 rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/60 dark:bg-darkBg/60 px-3 py-2 hover:border-amber-700/35 dark:hover:border-amber-500/35 transition-colors duration-200"
              >
                <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                <div className="text-left min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-bold truncate">{c.ticker}</span>
                    <span
                      className={`inline-flex items-center text-[10px] font-semibold tabular-nums shrink-0 ${
                        up ? 'text-up' : 'text-down'
                      }`}
                    >
                      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {formatNumber(Math.abs(c.change1d || 0), 2)}%
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-lightMuted dark:text-darkMuted tabular-nums">
                    {formatMoney(c.priceUsd, currency, rates)}
                  </div>
                </div>
              </button>
            );
          })}
        </AutoScrollTicker>
      </section>

      {/* 2. News Spotlight Slider (single headline, 5.5s auto-slide, pause on hover, swipe) */}
      <NewsSpotlightBar
        news={globalData?.news}
        onOpenNewsTab={() => onNavigate('noticias')}
      />

      {/* 3. SECOND TICKER: Commodities, Bonos & ONs (Auto-scroll + pause + drag) */}
      <section className="rounded-2xl border border-[#E2D6BF]/60 dark:border-white/[0.05] bg-lightCard dark:bg-darkCard p-3">
        <div className="flex items-center justify-between mb-2 px-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-lightMuted dark:text-darkMuted">
            COMMODITIES, BONOS & ONs ({currency})
          </span>
          <button
            type="button"
            onClick={() => onNavigate('markets')}
            className="text-[11px] font-medium text-amberOil hover:text-amberOil-hover"
          >
            {t.home.seeMarkets}
          </button>
        </div>
        <AutoScrollTicker speed={0.55} direction="right">
          {(() => {
            const mixed = [];
            let bi = 0;
            tickerBenchmarks.forEach((b, idx) => {
              mixed.push({ kind: 'commodity', data: b });
              if ((idx + 1) % 2 === 0 && bi < featuredBonds.length) {
                mixed.push({ kind: 'bond', data: featuredBonds[bi] });
                bi += 1;
              }
            });
            while (bi < featuredBonds.length) {
              mixed.push({ kind: 'bond', data: featuredBonds[bi] });
              bi += 1;
            }
            return mixed.map((entry) => {
              if (entry.kind === 'commodity') {
                const b = entry.data;
                const up = Number(b.change1d || 0) >= 0;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() =>
                      setSelectedMover({
                        commodityId: b.id,
                        name: b.name,
                        fullName: b.name,
                        category: b.category || 'Commodity',
                        source: b.source,
                        priceUsd: b.priceUsd,
                        change1d: b.change1d,
                        description: b.description,
                        unit: b.unit,
                      })
                    }
                    className="shrink-0 h-[54px] min-w-[168px] flex items-center gap-2.5 rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/60 dark:bg-darkBg/60 px-3 py-2 hover:border-amber-700/35 dark:hover:border-amber-500/35 transition-colors duration-200 text-left"
                  >
                    <CommodityIcon id={b.id} name={b.name} category={b.category} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold truncate">{b.name}</span>
                        <span
                          className={`inline-flex items-center text-[10px] font-semibold tabular-nums shrink-0 ${
                            up ? 'text-up' : 'text-down'
                          }`}
                        >
                          {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                          {formatNumber(Math.abs(b.change1d || 0), 2)}%
                        </span>
                      </div>
                      <div className="text-[11px] font-medium text-lightMuted dark:text-darkMuted tabular-nums">
                        {formatMoney(b.priceUsd, currency, rates)}
                      </div>
                    </div>
                  </button>
                );
              }
              const bond = entry.data;
              const up = Number(bond.change1d || 0) >= 0;
              return (
                <button
                  key={`bond-${bond.symbol}`}
                  type="button"
                  onClick={() =>
                    setSelectedMover({
                      ticker: bond.logoTicker || bond.issuer,
                      fullName: `${bond.issuer} · ${bond.symbol}`,
                      name: bond.symbol,
                      category: bond.sector || 'Renta Fija · ON',
                      source: bond.source,
                      priceUsd: bond.price,
                      change1d: bond.change1d,
                      isBond: true,
                      tir: bond.tir,
                      coupon: bond.coupon,
                      maturity: bond.maturity,
                      law: bond.law,
                      bondCurrency: bond.currency,
                    })
                  }
                  className="shrink-0 h-[54px] min-w-[168px] flex items-center gap-2.5 rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/60 dark:bg-darkBg/60 px-3 py-2 hover:border-amber-700/35 dark:hover:border-amber-500/35 transition-colors duration-200 text-left"
                >
                  <CompanyLogo ticker={bond.logoTicker || bond.issuer} name={bond.issuer} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold truncate">{bond.symbol}</span>
                      <span
                        className={`inline-flex items-center text-[10px] font-semibold tabular-nums shrink-0 ${
                          up ? 'text-up' : 'text-down'
                        }`}
                      >
                        {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {formatNumber(Math.abs(bond.change1d || 0), 2)}%
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-lightMuted dark:text-darkMuted tabular-nums truncate">
                      {Number.isFinite(Number(bond.tir))
                        ? `TIR ${formatNumber(bond.tir, 1)}%`
                        : `US$ ${formatNumber(bond.price, 2)} · c/100`}
                    </div>
                  </div>
                </button>
              );
            });
          })()}
        </AutoScrollTicker>
      </section>

      {/* 4. Quick access to World Oil Ranking */}
      <button
        type="button"
        onClick={() => {
          onNavigate('markets');
          window.setTimeout(() => {
            const el = document.getElementById('ranking-mundial');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 120);
        }}
        className="w-full rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard hover:border-amberOil/60 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 transition-colors text-left"
      >
        <div className="flex items-center gap-2.5 text-xs sm:text-sm">
          <span className="h-2 w-2 rounded-full bg-amberOil shrink-0" aria-hidden="true" />
          <span className="font-semibold">Ranking Mundial de Petróleo y Reservas</span>
          <span className="hidden sm:inline text-lightMuted dark:text-darkMuted">
            · 30 países con producción, balance exportador y reservas probadas
          </span>
        </div>
        <span className="text-xs font-semibold text-amberOil whitespace-nowrap">
          Ver Ranking Mundial de Petróleo →
        </span>
      </button>

      {/* 5. 4 KPIs (solo informativos, sin redirección) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {[
          {
            label: 'Brent Spot',
            value: formatMoney(brent?.priceUsd, currency, rates),
            sub: `${currency} / bbl · Ref. global`,
            change: brent?.change1d,
          },
          {
            label: 'WTI Spot',
            value: formatMoney(wti?.priceUsd, currency, rates),
            sub: `${currency} / bbl · Ref. EE.UU.`,
            change: wti?.change1d,
          },
          {
            label: 'Henry Hub',
            value: formatMoney(henryHub?.priceUsd, currency, rates),
            sub: 'Gas natural · MMBtu',
            change: henryHub?.change1d,
          },
          {
            label: 'Vaca Muerta',
            value: `${formatNumber(oilShalePct, 1)}%`,
            sub: `${formatNumber(argentina.summary.oilKbblD, 1)} kbbl/d totales`,
            change: argentina.summary.oilChangeYoY,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="text-left rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-3 sm:p-5"
          >
            <div className="flex items-center justify-between gap-1 mb-1.5 sm:mb-2">
              <span className="text-[11px] sm:text-xs font-medium text-lightMuted dark:text-darkMuted uppercase tracking-wider truncate">
                {kpi.label}
              </span>
              <ChangePill value={kpi.change} compact />
            </div>
            <div className="text-lg sm:text-2xl font-bold tabular-nums tracking-tight">{kpi.value}</div>
            <div className="hidden sm:block text-xs text-lightMuted dark:text-darkMuted mt-1">{kpi.sub}</div>
          </div>
        ))}
      </section>

      {/* Main chart + Snapshot Vaca Muerta */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold">Brent vs WTI ({currency})</h2>
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Evolución comparada de los dos principales crudos de referencia
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5 self-start">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    range === opt.id
                      ? 'bg-lightCard dark:bg-darkCard text-amberOil shadow-sm'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="w-full h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 14, right: 20, left: 6, bottom: 8 }}>
                    <defs>
                      <linearGradient id="brentGradHome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#D4A14E" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#D4A14E" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="wtiGradHome" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10B981" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={36}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      domain={['auto', 'auto']}
                      width={currency === 'ARS' ? 72 : 52}
                    />
                    <Tooltip
                      {...lineTooltipProps}
                      formatter={(val, name) => [
                        `${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`,
                        name === 'brent' ? 'Brent' : 'WTI',
                      ]}
                    />
                    <Area
                      type="monotone"
                      dataKey="brent"
                      stroke="#D4A14E"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#brentGradHome)"
                    />
                    <Area
                      type="monotone"
                      dataKey="wti"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#wtiGradHome)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Snapshot Vaca Muerta */}
        <div className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-amberOil mb-2">
              <Flame className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">
                Snapshot Vaca Muerta
              </span>
            </div>
            <h2 className="text-lg font-semibold mb-1">Pulso energético local</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted mb-4">
              {argentina.source}
            </p>

            <div className="space-y-4 mb-5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium">Petróleo · Shale vs Conv.</span>
                  <span className="text-amberOil font-semibold tabular-nums">
                    {formatNumber(oilShalePct, 1)}% shale
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-500/30 overflow-hidden">
                  <div className="h-full bg-amberOil" style={{ width: `${oilShalePct}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-lightMuted dark:text-darkMuted mt-1 tabular-nums">
                  <span>{formatNumber(argentina.summary.oilKbblD, 1)} kbbl/d total</span>
                  <span>{latestProd.oilShale} shale</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-medium">Gas · Shale vs Conv.</span>
                  <span className="text-up font-semibold tabular-nums">
                    {formatNumber(gasShalePct, 1)}% shale
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-500/30 overflow-hidden">
                  <div className="h-full bg-up" style={{ width: `${gasShalePct}%` }} />
                </div>
                <div className="flex justify-between text-[11px] text-lightMuted dark:text-darkMuted mt-1 tabular-nums">
                  <span>{formatNumber(argentina.summary.gasMMm3D, 1)} MMm³/d total</span>
                  <span>{latestProd.gasShale} shale</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-lightBg/60 dark:bg-darkBg/60 p-2.5 border border-lightBorder/60 dark:border-darkBorder/60">
                <div className="text-lightMuted dark:text-darkMuted">Exportaciones</div>
                <div className="font-bold text-sm tabular-nums mt-0.5">
                  {formatNumber(argentina.summary.exportsKbblD, 1)} kbbl/d
                </div>
              </div>
              <div className="rounded-xl bg-lightBg/60 dark:bg-darkBg/60 p-2.5 border border-lightBorder/60 dark:border-darkBorder/60">
                <div className="text-lightMuted dark:text-darkMuted">Fracturas/mes</div>
                <div className="font-bold text-sm tabular-nums mt-0.5 text-amberOil">
                  {formatInteger(argentina.summary.fracStagesMonth)}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('vaca-muerta')}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amberOil hover:bg-amberOil-hover px-4 py-2.5 text-sm font-semibold text-darkBg transition-colors"
          >
            Ver Argentina & Vaca Muerta
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Performance mini-chart + Top 3 Subas / Bajas */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold">Desempeño relativo de energéticas (Base 100)</h2>
              <p className="text-xs text-lightMuted dark:text-darkMuted">
                Evolución porcentual acumulada de los últimos 12 meses
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('stocks')}
              className="text-xs font-medium text-amberOil hover:text-amberOil-hover shrink-0"
            >
              Comparar las {allCompanies.length} →
            </button>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <div className="w-full h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={companyPerfData} margin={{ top: 10, right: 20, left: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis
                      dataKey="date"
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      tick={{ fill: tickColor, fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      width={44}
                    />
                    <Tooltip {...lineTooltipProps} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    {topCompanies.map((c, idx) => (
                      <Line
                        key={c.ticker}
                        type="monotone"
                        dataKey={c.ticker}
                        stroke={COMPANY_COLORS[idx % COMPANY_COLORS.length]}
                        strokeWidth={2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Top 3 Subas / Top 3 Bajas */}
        <div id="termometro" className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 flex flex-col justify-between scroll-mt-20">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Activity className="h-4 w-4 text-amberOil" />
              <h2 className="text-base font-semibold">Termómetro del día</h2>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-up mb-2">
                  Top 3 Subas
                </div>
                <div className="space-y-1.5">
                  {movers.gainers.map((m) => (
                    <button
                      key={`g-${m.name}`}
                      type="button"
                      onClick={() => setSelectedMover(m)}
                      className="w-full flex items-center justify-between gap-2 text-xs rounded-lg px-2.5 py-1.5 bg-lightBg/50 dark:bg-darkBg/50 hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {m.ticker ? (
                          <CompanyLogo ticker={m.ticker} name={m.fullName} size="sm" />
                        ) : (
                          <CommodityIcon id={m.commodityId} name={m.name} category={m.category} size="sm" />
                        )}
                        <span className="font-medium truncate">
                          {m.name}{' '}
                          <span className="text-lightMuted dark:text-darkMuted text-[10px]">
                            · {m.tag}
                          </span>
                        </span>
                      </span>
                      <ChangePill value={m.change1d} compact />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-down mb-2">
                  Top 3 Bajas
                </div>
                <div className="space-y-1.5">
                  {movers.losers.map((m) => (
                    <button
                      key={`l-${m.name}`}
                      type="button"
                      onClick={() => setSelectedMover(m)}
                      className="w-full flex items-center justify-between gap-2 text-xs rounded-lg px-2.5 py-1.5 bg-lightBg/50 dark:bg-darkBg/50 hover:bg-lightBg dark:hover:bg-darkBg transition-colors"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {m.ticker ? (
                          <CompanyLogo ticker={m.ticker} name={m.fullName} size="sm" />
                        ) : (
                          <CommodityIcon id={m.commodityId} name={m.name} category={m.category} size="sm" />
                        )}
                        <span className="font-medium truncate">
                          {m.name}{' '}
                          <span className="text-lightMuted dark:text-darkMuted text-[10px]">
                            · {m.tag}
                          </span>
                        </span>
                      </span>
                      <ChangePill value={m.change1d} compact />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Companies Top 5 Dynamic */}
      <section id="top-5-destacadas" className="rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard p-5 scroll-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold">Empresas destacadas · Top 5 del día</h2>
            <p className="text-xs text-lightMuted dark:text-darkMuted">
              Selección dinámica según el movimiento diario, capitalización y retorno interanual
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('stocks')}
              className="text-xs font-semibold text-amberOil hover:text-amberOil-hover whitespace-nowrap"
            >
              Ver las {allCompanies.length} →
            </button>
            <ViewToggle mode={stocksMode} onChange={setStocksMode} />
          </div>
        </div>

        {stocksMode === 'cards' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {top5Featured.map((c) => {
              const badgeCls =
                c.highlightTone === 'up'
                  ? 'bg-up/15 text-up'
                  : c.highlightTone === 'down'
                    ? 'bg-down/15 text-down'
                    : c.highlightTone === 'amber'
                      ? 'bg-amberOil/15 text-amberOil'
                      : 'bg-slate-500/15 text-lightMuted dark:text-darkMuted';
              return (
                <button
                  key={c.ticker}
                  type="button"
                  onClick={() => {
                    onSelectCompany(c.ticker);
                    onNavigate('stocks');
                  }}
                  className="text-left rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3.5 hover:border-amberOil/60 transition-colors flex flex-col justify-between gap-2.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <CompanyLogo ticker={c.ticker} name={c.name} size="md" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold">{c.ticker}</div>
                          <div className="text-[11px] text-lightMuted dark:text-darkMuted truncate">
                            {c.name}
                          </div>
                        </div>
                      </div>
                      <ChangePill value={c.change1d} compact />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}>
                        {c.highlightReason}
                      </span>
                      <span className="inline-block rounded-full px-2 py-0.5 text-[9px] font-semibold border border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted">
                        {c.group === 'Minería & Litio' ? c.sector : 'Energía'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between pt-2 border-t border-lightBorder/60 dark:border-darkBorder/60">
                    <span className="text-base font-bold tabular-nums">
                      {formatMoney(c.priceUsd, currency, rates)}
                    </span>
                    <span className="text-[10px] text-lightMuted dark:text-darkMuted">
                      {c.country}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-lightBorder dark:border-darkBorder text-xs text-lightMuted dark:text-darkMuted">
                  <th className="py-2.5 px-2 text-left font-medium w-10">#</th>
                  <th className="sticky left-0 bg-lightCard dark:bg-darkCard text-left py-2.5 px-2 font-medium">
                    Empresa
                  </th>
                  <th className="text-left py-2.5 px-2 font-medium">¿Por qué destaca hoy?</th>
                  <th className="text-right py-2.5 px-2 font-medium">Precio ({currency})</th>
                  <th className="text-right py-2.5 px-2 font-medium">Día</th>
                  <th className="text-right py-2.5 px-2 font-medium">1A</th>
                  <th className="text-right py-2.5 px-2 font-medium">Cap. (B USD)</th>
                </tr>
              </thead>
              <tbody>
                {top5Featured.map((c, idx) => {
                  const badgeCls =
                    c.highlightTone === 'up'
                      ? 'bg-up/15 text-up'
                      : c.highlightTone === 'down'
                        ? 'bg-down/15 text-down'
                        : c.highlightTone === 'amber'
                          ? 'bg-amberOil/15 text-amberOil'
                          : 'bg-slate-500/15 text-lightMuted dark:text-darkMuted';
                  return (
                    <tr
                      key={c.ticker}
                      onClick={() => {
                        onSelectCompany(c.ticker);
                        onNavigate('stocks');
                      }}
                      className="border-b border-lightBorder/60 dark:border-darkBorder/60 hover:bg-lightBg dark:hover:bg-darkBg/60 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-2 text-left font-bold text-amberOil tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="sticky left-0 bg-lightCard dark:bg-darkCard py-2.5 px-2 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <CompanyLogo ticker={c.ticker} name={c.name} size="sm" />
                          <span className="font-bold text-amberOil">{c.ticker}</span>
                          <span className="hidden sm:inline text-xs text-lightMuted dark:text-darkMuted">
                            {c.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2 whitespace-nowrap">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}>
                          {c.highlightReason}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-medium tabular-nums whitespace-nowrap">
                        {formatMoney(c.priceUsd, currency, rates)}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <ChangePill value={c.change1d} compact />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <ChangePill value={c.change1y} compact />
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatNumber(c.marketCapB, 1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Dynamic auto-rotating summary carousel (Vacantes AR, Vacantes Global, Formación, Operadoras, Infraestructura) */}
      <HomeSummaryCarousel argentina={argentina} onNavigate={onNavigate} />

      {/* Direct Termómetro del día Modal */}
      {selectedMover && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setSelectedMover(null)}
        >
          <div
            className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {selectedMover.ticker ? (
                  <CompanyLogo ticker={selectedMover.ticker} name={selectedMover.fullName} size="lg" />
                ) : (
                  <CommodityIcon
                    id={selectedMover.commodityId}
                    name={selectedMover.name}
                    category={selectedMover.category}
                    size="lg"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold truncate">
                      {selectedMover.fullName || selectedMover.name}
                    </h3>
                    {selectedMover.ticker && (
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-amberOil/15 text-amberOil">
                        {selectedMover.ticker}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-lightMuted dark:text-darkMuted">
                    {selectedMover.category}
                    {selectedMover.source ? ` · ${selectedMover.source}` : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMover(null)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil shrink-0"
                aria-label="Cerrar detalle"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Precio ({currency})
                </span>
                <span className="text-base font-bold tabular-nums">
                  {formatMoney(selectedMover.priceUsd, currency, rates)}
                </span>
              </div>
              <div className="rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Variación 1D
                </span>
                <div className="mt-0.5">
                  <ChangePill value={selectedMover.change1d} compact />
                </div>
              </div>
              <div className="col-span-2 sm:col-span-1 rounded-xl border border-lightBorder dark:border-darkBorder bg-lightBg/50 dark:bg-darkBg/50 p-3">
                <span className="block text-[10px] uppercase tracking-wider text-lightMuted dark:text-darkMuted">
                  Var. 1M / 1A
                </span>
                <span className="text-xs font-semibold tabular-nums">
                  <span className={selectedMover.change1m >= 0 ? 'text-up' : 'text-down'}>
                    {selectedMover.change1m >= 0 ? '+' : ''}{formatNumber(selectedMover.change1m, 1)}%
                  </span>
                  {' / '}
                  <span className={selectedMover.change1y >= 0 ? 'text-up' : 'text-down'}>
                    {selectedMover.change1y >= 0 ? '+' : ''}{formatNumber(selectedMover.change1y, 1)}%
                  </span>
                </span>
              </div>
            </div>

            {selectedMover.summary && (
              <p className="text-xs text-lightMuted dark:text-darkMuted leading-relaxed">
                {selectedMover.summary}
              </p>
            )}

            {Array.isArray(selectedMover.history) && selectedMover.history.length > 1 && (
              <div className="rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 p-3">
                <div className="text-[11px] font-semibold text-lightMuted dark:text-darkMuted mb-2">
                  Evolución reciente ({currency})
                </div>
                <div className="w-full h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={selectedMover.history.map((pt) => ({
                        date: formatDateShort(pt.date),
                        price: Number((convertFromUsd(Number(pt.price || 0), currency, rates) || 0).toFixed(currency === 'ARS' ? 0 : 2)),
                      }))}
                      margin={{ top: 6, right: 12, left: 0, bottom: 4 }}
                    >
                      <defs>
                        <linearGradient id="moverModalGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#D4A14E" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#D4A14E" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                      <XAxis dataKey="date" tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={28} />
                      <YAxis tick={{ fill: tickColor, fontSize: 10 }} axisLine={false} tickLine={false} domain={['auto', 'auto']} width={currency === 'ARS' ? 68 : 48} />
                      <Tooltip
                        {...lineTooltipProps}
                        formatter={(val) => [`${currency} ${formatNumber(val, currency === 'ARS' ? 0 : 2)}`, selectedMover.name]}
                      />
                      <Area type="monotone" dataKey="price" stroke="#D4A14E" strokeWidth={2} fill="url(#moverModalGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
