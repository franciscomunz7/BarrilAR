import { useEffect, useState } from 'react';
import {
  ArrowUp,
  BarChart3,
  Briefcase,
  Calculator,
  ChevronDown,
  Flame,
  Home,
  Menu,
  Moon,
  Newspaper,
  Search,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import marketsData from './data/markets.json';
import companiesData from './data/companies.json';
import argentinaData from './data/argentina.json';
import globalData from './data/global.json';
import glossaryData from './data/glossary.json';
import BarrilARLogo from './components/BarrilARLogo';
import BrandWordmark from './components/BrandWordmark';
import GlossaryDrawer from './components/GlossaryDrawer';
import GlobalSearchModal from './components/GlobalSearchModal';
import ContactModal from './components/ContactModal';
import LegalModal from './components/LegalModal';
import { useLanguage } from './i18n/LanguageContext';
import { LANG_OPTIONS } from './i18n/translations';
import HomeView from './views/HomeView';
import MarketsView from './views/MarketsView';
import StocksView from './views/StocksView';
import CalculatorsView from './views/CalculatorsView';
import ArgentinaView from './views/ArgentinaView';
import NoticiasView from './views/NoticiasView';
import JobsView from './views/JobsView';

const NAV_ITEMS = [
  { id: 'home', labelKey: 'home', icon: Home },
  { id: 'markets', labelKey: 'markets', icon: BarChart3 },
  { id: 'stocks', labelKey: 'stocks', icon: TrendingUp },
  { id: 'calculators', labelKey: 'calculators', icon: Calculator },
  { id: 'vaca-muerta', labelKey: 'vacaMuerta', icon: Flame },
  { id: 'noticias', labelKey: 'noticias', icon: Newspaper },
  { id: 'jobs', labelKey: 'jobs', icon: Briefcase },
];

const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD' },
  { code: 'ARS', label: 'ARS' },
  { code: 'EUR', label: 'EUR' },
  { code: 'BRL', label: 'BRL' },
];

const HASH_TO_TAB = {
  inicio: { tab: 'home', noticias: 'argentina', assetTab: 'stocks' },
  home: { tab: 'home', noticias: 'argentina', assetTab: 'stocks' },
  mercados: { tab: 'markets', noticias: 'argentina', assetTab: 'stocks' },
  markets: { tab: 'markets', noticias: 'argentina', assetTab: 'stocks' },
  acciones: { tab: 'stocks', noticias: 'argentina', assetTab: 'stocks' },
  stocks: { tab: 'stocks', noticias: 'argentina', assetTab: 'stocks' },
  bonos: { tab: 'stocks', noticias: 'argentina', assetTab: 'bonds' },
  ons: { tab: 'stocks', noticias: 'argentina', assetTab: 'bonds' },
  calculadoras: { tab: 'calculators', noticias: 'argentina', assetTab: 'stocks' },
  calculators: { tab: 'calculators', noticias: 'argentina', assetTab: 'stocks' },
  simuladores: { tab: 'calculators', noticias: 'argentina', assetTab: 'stocks' },
  'vaca-muerta': { tab: 'vaca-muerta', noticias: 'argentina', assetTab: 'stocks' },
  argentina: { tab: 'vaca-muerta', noticias: 'argentina', assetTab: 'stocks' },
  noticias: { tab: 'noticias', noticias: 'argentina', assetTab: 'stocks' },
  'noticias-global': { tab: 'noticias', noticias: 'global', assetTab: 'stocks' },
  global: { tab: 'noticias', noticias: 'global', assetTab: 'stocks' },
  empleo: { tab: 'jobs', noticias: 'argentina', assetTab: 'stocks' },
  oportunidades: { tab: 'jobs', noticias: 'argentina', assetTab: 'stocks' },
  jobs: { tab: 'jobs', noticias: 'argentina', assetTab: 'stocks' },
};

const TAB_TO_PATH = {
  home: '/',
  markets: '/mercados',
  stocks: '/acciones',
  calculators: '/simuladores',
  'vaca-muerta': '/vaca-muerta',
  noticias: '/noticias',
  jobs: '/oportunidades',
};

const ROUTE_SEO = {
  home: {
    path: '/',
    title: 'BarrilAR · Terminal de Petróleo, Energía y Vaca Muerta',
    description: 'Inteligencia de mercado energético y minero en Argentina y el mundo: cotizaciones, bonos y ONs, Vaca Muerta, noticias y oportunidades.',
  },
  markets: {
    path: '/mercados',
    title: 'Mercados Energéticos & Minería · BarrilAR',
    description: 'Cotizaciones en tiempo real de Brent, WTI, Henry Hub, litio, cobre, oro y rankings mundiales de producción y reservas.',
  },
  stocks: {
    path: '/acciones',
    title: 'Acciones, Bonos y ONs de Energía y Minería · BarrilAR',
    description: 'Comparador financiero, múltiplos y obligaciones negociables de YPF, Vista, Pampa Energía, Petrobras, litio y minería global.',
  },
  calculators: {
    path: '/simuladores',
    title: 'Simuladores y Calculadoras Energéticas · BarrilAR',
    description: 'Calculadoras de barril a surtidor, crack spread, valor de extracción, simulador económico de pozo y conversor energético.',
  },
  'vaca-muerta': {
    path: '/vaca-muerta',
    title: 'Vaca Muerta & Panorama Energético Nacional · BarrilAR',
    description: 'Producción mensual shale vs convencional, mapa geológico de la Cuenca Neuquina, ranking de operadoras e infraestructura.',
  },
  noticias: {
    path: '/noticias',
    title: 'Noticias de Energía, Petróleo, Gas y Minería · BarrilAR',
    description: 'Actualidad energética y minera de Argentina y el mundo: Vaca Muerta, OPEP, transición energética, litio y macroeconomía.',
  },
  jobs: {
    path: '/oportunidades',
    title: 'Oportunidades, Empleo y Formación en Energía y Minería · BarrilAR',
    description: 'Vacantes laborales, licitaciones, portales oficiales y programas de formación en petróleo, gas, Vaca Muerta, litio y minería.',
  },
};

function readRouteFromLocation() {
  try {
    const pathname = (window.location.pathname || '/').replace(/\/+$/, '').replace(/^\/+/, '').toLowerCase();
    if (pathname && HASH_TO_TAB[pathname]) {
      return HASH_TO_TAB[pathname];
    }
    const rawHashVal = (window.location.hash || '').replace(/^#\/?/, '').trim().toLowerCase();
    if (rawHashVal && HASH_TO_TAB[rawHashVal]) {
      return HASH_TO_TAB[rawHashVal];
    }
    return { tab: 'home', noticias: 'argentina', assetTab: 'stocks' };
  } catch {
    return { tab: 'home', noticias: 'argentina', assetTab: 'stocks' };
  }
}

const INITIAL_ROUTE = readRouteFromLocation();

if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
  window.history.scrollRestoration = INITIAL_ROUTE.tab === 'home' ? 'manual' : 'auto';
}

export default function App() {
  const { lang, setLang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState(() => INITIAL_ROUTE.tab);
  const [noticiasSection, setNoticiasSection] = useState(() => INITIAL_ROUTE.noticias);
  const [stocksAssetTab, setStocksAssetTab] = useState(() => INITIAL_ROUTE.assetTab || 'stocks');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [selectedTicker, setSelectedTicker] = useState('YPF');
  const [selectedCommodityId, setSelectedCommodityId] = useState(null);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState('aviso');
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = window.localStorage.getItem('barrilar-theme');
      if (saved === 'gold' || saved === 'light') return false;
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    root.removeAttribute('data-theme');
    try {
      window.localStorage.setItem('barrilar-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const [showScrollTop, setShowScrollTop] = useState(false);
  const [scrollBtnBottom, setScrollBtnBottom] = useState(null);

  useEffect(() => {
    const updateScrollBtn = () => {
      setShowScrollTop(window.scrollY > 350);
      if (window.innerWidth < 768) {
        setScrollBtnBottom(null);
        return;
      }
      const footer = document.querySelector('footer');
      if (!footer) {
        setScrollBtnBottom(24);
        return;
      }
      const footerRect = footer.getBoundingClientRect();
      const overlap = Math.max(0, window.innerHeight - footerRect.top);
      setScrollBtnBottom(overlap > 0 ? overlap + 16 : 24);
    };
    window.addEventListener('scroll', updateScrollBtn, { passive: true });
    window.addEventListener('resize', updateScrollBtn, { passive: true });
    updateScrollBtn();
    return () => {
      window.removeEventListener('scroll', updateScrollBtn);
      window.removeEventListener('resize', updateScrollBtn);
    };
  }, []);

  useEffect(() => {
    if (INITIAL_ROUTE.tab !== 'home') return undefined;

    const scrollHomeToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };

    scrollHomeToTop();
    const frame = window.requestAnimationFrame(scrollHomeToTop);
    const timeout = window.setTimeout(scrollHomeToTop, 0);
    window.addEventListener('pageshow', scrollHomeToTop);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      window.removeEventListener('pageshow', scrollHomeToTop);
    };
  }, []);

  // Keep active tab synchronized with browser Back/Forward & manual hash changes
  useEffect(() => {
    const seo = ROUTE_SEO[activeTab] || ROUTE_SEO.home;
    document.title = seo.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute('content', seo.description);
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) canonicalEl.setAttribute('href', `https://www.barrilar.com.ar${seo.path}`);
  }, [activeTab]);

  useEffect(() => {
    const onPopState = () => {
      const route = readRouteFromLocation();
      setActiveTab(route.tab);
      setNoticiasSection(route.noticias);
      setStocksAssetTab(route.assetTab || 'stocks');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const rates = {
    usdArsRate: marketsData.usdArsRate,
    eurArsRate: marketsData.eurArsRate,
    usdEurRate: marketsData.usdEurRate,
    usdBrlRate: marketsData.usdBrlRate,
  };

  const [jobsPrefilter, setJobsPrefilter] = useState(null);

  const handleNavigate = (tab, sectionId = null) => {
    if (tab === 'jobs' && sectionId && typeof sectionId === 'object') {
      setJobsPrefilter(sectionId);
      sectionId = null;
    } else if (tab === 'jobs') {
      setJobsPrefilter(null);
    }
    let nextTab = tab;
    let nextNoticias = noticiasSection;
    let nextAssetTab = stocksAssetTab;
    let nextPath = TAB_TO_PATH[tab] || '/';

    if (tab === 'bonos' || tab === 'ons') {
      nextTab = 'stocks';
      nextAssetTab = 'bonds';
      nextPath = '/acciones';
    } else if (tab === 'stocks' || tab === 'acciones') {
      nextTab = 'stocks';
      nextAssetTab = 'stocks';
      nextPath = '/acciones';
    } else if (tab === 'vaca-muerta' || tab === 'argentina') {
      nextTab = 'vaca-muerta';
      nextPath = '/vaca-muerta';
    } else if (tab === 'global') {
      nextTab = 'noticias';
      nextNoticias = 'global';
      nextPath = '/noticias';
    } else if (tab === 'noticias') {
      nextTab = 'noticias';
      nextNoticias = 'argentina';
      nextPath = '/noticias';
    }

    setActiveTab(nextTab);
    setNoticiasSection(nextNoticias);
    setStocksAssetTab(nextAssetTab);
    setMobileMenuOpen(false);

    try {
      if (window.location.pathname !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
    } catch {
      // ignore
    }

    if (sectionId) {
      window.setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText overflow-x-clip">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-lightBorder dark:border-darkBorder bg-lightCard/90 dark:bg-darkCard/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="focus:outline-none shrink-0 min-w-0"
            aria-label={t.header.goHome}
          >
            <BarrilARLogo />
          </button>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex items-center gap-1 xl:gap-1.5 rounded-lg px-2 xl:px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amberOil/15 text-amberOil'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText hover:bg-lightBg dark:hover:bg-darkBg'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.nav[item.labelKey]}
                </button>
              );
            })}
          </nav>

          {/* Right tools */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightMuted dark:text-darkMuted hover:text-amberOil hover:border-amberOil/50 transition-colors shrink-0"
              aria-label={t.header.searchAria}
              title={t.header.searchTitle}
            >
              <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <label className="sr-only" htmlFor="currency-select">
              {t.header.currencyAria}
            </label>
            <div className="relative inline-flex items-center shrink-0">
              <select
                id="currency-select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="h-8 sm:h-9 appearance-none rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-2 pr-5 sm:pl-3 sm:pr-7 text-[11px] sm:text-xs font-semibold text-lightText dark:text-darkText focus:outline-none focus:border-amberOil cursor-pointer"
              >
                {CURRENCY_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-1 sm:right-2 h-3 w-3 sm:h-3.5 sm:w-3.5 text-lightMuted dark:text-darkMuted"
                aria-hidden="true"
              />
            </div>

            <label className="sr-only" htmlFor="lang-select">
              {t.header.langAria}
            </label>
            <div className="relative inline-flex items-center shrink-0">
              <select
                id="lang-select"
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="h-8 sm:h-9 appearance-none rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg pl-2 pr-5 sm:pl-2.5 sm:pr-7 text-[11px] sm:text-xs font-semibold text-lightText dark:text-darkText focus:outline-none focus:border-amberOil cursor-pointer"
                aria-label={t.header.langAria}
              >
                {LANG_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-1 sm:right-2 h-3 w-3 sm:h-3.5 sm:w-3.5 text-lightMuted dark:text-darkMuted"
                aria-hidden="true"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightMuted dark:text-darkMuted hover:text-amberOil hover:border-amber-700/35 dark:hover:border-amber-500/35 transition-colors duration-200 shrink-0"
              aria-label={isDark ? t.header.lightMode : t.header.darkMode}
            >
              {isDark ? <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amberOil" /> : <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText shrink-0"
              aria-label={t.header.openMenu}
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-amberOil/15 text-amberOil'
                      : 'text-lightMuted dark:text-darkMuted hover:bg-lightBg dark:hover:bg-darkBg'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.nav[item.labelKey]}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 py-6 sm:py-8">
        {activeTab === 'home' && (
          <HomeView
            markets={marketsData}
            companies={companiesData}
            argentina={argentinaData}
            globalData={globalData}
            currency={currency}
            rates={rates}
            onNavigate={handleNavigate}
            onSelectCompany={setSelectedTicker}
            onSelectCommodity={(id) => {
              setSelectedCommodityId(id);
              handleNavigate('markets');
            }}
            isDark={isDark}
          />
        )}
        {activeTab === 'markets' && (
          <MarketsView
            markets={marketsData}
            producers={globalData.topProducers}
            companies={companiesData.companies}
            currency={currency}
            rates={rates}
            isDark={isDark}
            onSelectCompany={setSelectedTicker}
            onNavigate={handleNavigate}
            initialCommodityId={selectedCommodityId}
            onClearInitialCommodity={() => setSelectedCommodityId(null)}
          />
        )}
        {activeTab === 'stocks' && (
          <StocksView
            companies={companiesData}
            currency={currency}
            usdArsRate={rates}
            selectedTicker={selectedTicker}
            onSelectCompany={setSelectedTicker}
            isDark={isDark}
            initialAssetTab={stocksAssetTab}
          />
        )}
        {activeTab === 'calculators' && (
          <CalculatorsView
            markets={marketsData}
            companies={companiesData}
            currency={currency}
            rates={rates}
            isDark={isDark}
          />
        )}
        {activeTab === 'vaca-muerta' && (
          <ArgentinaView argentina={argentinaData} isDark={isDark} />
        )}
        {activeTab === 'noticias' && (
          <NoticiasView
            key={noticiasSection}
            globalData={globalData}
            isDark={isDark}
            initialSection={noticiasSection}
          />
        )}
        {activeTab === 'jobs' && (
          <JobsView
            initialFilter={jobsPrefilter}
            onConsumeInitialFilter={() => setJobsPrefilter(null)}
          />
        )}
      </main>

      {/* Uniform, compact, formal 2-line footer */}
      <footer className="border-t border-lightBorder dark:border-darkBorder bg-lightCard/60 dark:bg-darkCard/60 mt-10">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-6 sm:py-4 text-[11px] font-normal text-lightMuted dark:text-darkMuted space-y-4 sm:space-y-2">
          {/* Fila 1 */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 md:gap-2 pb-4 md:pb-2 border-b border-lightBorder/60 dark:border-darkBorder/60">
            <div className="hidden md:flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="uppercase tracking-wider opacity-70">{t.footer.sources}</span>
              <a href="https://www.eia.gov/" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                EIA
              </a>
              <a href="https://www.argentina.gob.ar/economia/energia" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                Secretaría de Energía
              </a>
              <a href="https://www.iapg.org.ar/" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                IAPG
              </a>
              <a href="https://econojournal.com.ar/" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                EconoJournal
              </a>
              <a href="https://oilprice.com/" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                OilPrice
              </a>
              <a href="https://www.rigzone.com/" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                Rigzone
              </a>
              <a href="https://www.argentina.gob.ar/economia/mineria" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                SIACAM / Minería
              </a>
              <a href="https://www.argentina.gob.ar/economia/mineria/segemar" target="_blank" rel="noopener noreferrer" className="hover:text-amberOil transition-colors">
                SEGEMAR
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:gap-x-4 sm:gap-y-1 shrink-0">
              <button
                type="button"
                onClick={() => setSourcesOpen(true)}
                className="md:hidden no-underline hover:text-amberOil active:text-amberOil transition-colors whitespace-nowrap"
              >
                Fuentes
              </button>
              <button
                type="button"
                onClick={() => setGlossaryOpen(true)}
                className="hover:text-amberOil transition-colors whitespace-nowrap"
              >
                {t.footer.glossary}
              </button>
              <button
                type="button"
                onClick={() => setLegalOpen(true)}
                className="hover:text-amberOil transition-colors whitespace-nowrap"
              >
                {t.footer.legal}
              </button>
              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="hover:text-amberOil transition-colors whitespace-nowrap"
              >
                {t.footer.contact}
              </button>
            </div>
          </div>

          {/* Fila 2 */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-1 opacity-80 leading-relaxed">
            <p>{t.footer.disclaimer}</p>
            <p className="shrink-0">
              © {new Date().getFullYear()} <BrandWordmark size="xs" /> · {t.footer.rights}
            </p>
          </div>
        </div>
      </footer>

      {sourcesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
          onClick={() => setSourcesOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-lightText dark:text-darkText">Fuentes</h2>
              <button
                type="button"
                onClick={() => setSourcesOpen(false)}
                className="h-8 w-8 rounded-lg inline-flex items-center justify-center border border-lightBorder dark:border-darkBorder hover:border-amberOil transition-colors"
                aria-label="Cerrar fuentes"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ul className="grid grid-cols-1 gap-2 text-xs">
              {[
                { label: 'EIA', url: 'https://www.eia.gov/' },
                { label: 'Secretaría de Energía', url: 'https://www.argentina.gob.ar/economia/energia' },
                { label: 'IAPG', url: 'https://www.iapg.org.ar/' },
                { label: 'EconoJournal', url: 'https://econojournal.com.ar/' },
                { label: 'OilPrice', url: 'https://oilprice.com/' },
                { label: 'Rigzone', url: 'https://www.rigzone.com/' },
                { label: 'SIACAM / Minería', url: 'https://www.argentina.gob.ar/economia/mineria' },
                { label: 'SEGEMAR', url: 'https://www.argentina.gob.ar/economia/mineria/segemar' },
              ].map((src) => (
                <li key={src.label}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between rounded-xl border border-lightBorder/80 dark:border-darkBorder/80 bg-lightBg/50 dark:bg-darkBg/50 px-3 py-2 font-medium text-lightText dark:text-darkText hover:border-amberOil hover:text-amberOil transition-colors"
                  >
                    <span>{src.label}</span>
                    <span className="text-[11px] opacity-70">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Modals & Drawers */}
      <GlossaryDrawer
        open={glossaryOpen}
        onClose={() => setGlossaryOpen(false)}
        glossary={glossaryData}
      />
      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        markets={marketsData}
        companies={companiesData}
        argentina={argentinaData}
        globalData={globalData}
        glossary={glossaryData}
        onNavigate={handleNavigate}
        onSelectCompany={setSelectedTicker}
        onSelectCommodity={(id) => {
          setSelectedCommodityId(id);
          handleNavigate('markets');
        }}
        onOpenGlossary={() => setGlossaryOpen(true)}
        onOpenContact={() => setContactOpen(true)}
      />
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      <LegalModal
        open={legalOpen}
        onClose={() => setLegalOpen(false)}
        initialTab={legalTab}
      />
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Volver arriba"
        style={scrollBtnBottom !== null ? { bottom: `${scrollBtnBottom}px` } : undefined}
        className={`fixed bottom-5 right-4 md:right-6 z-40 w-9 h-9 md:w-10 md:h-10 rounded-xl flex items-center justify-center backdrop-blur-md border transition-all duration-300 bg-[#FFFDF8]/75 border-amber-700/30 text-amber-700 hover:bg-amber-700/10 dark:bg-zinc-950/60 dark:border-amber-500/30 dark:text-amber-400/90 dark:hover:bg-amber-500/15 ${
          showScrollTop ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
        }`}
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </div>
  );
}
