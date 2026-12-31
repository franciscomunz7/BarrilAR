import { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  Flame,
  Globe2,
  Home,
  Menu,
  Moon,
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
import GlossaryDrawer from './components/GlossaryDrawer';
import GlobalSearchModal from './components/GlobalSearchModal';
import ContactModal from './components/ContactModal';
import HomeView from './views/HomeView';
import MarketsView from './views/MarketsView';
import StocksView from './views/StocksView';
import ArgentinaView from './views/ArgentinaView';
import GlobalView from './views/GlobalView';
import CalculatorsView from './views/CalculatorsView';

const NAV_ITEMS = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'markets', label: 'Mercados & Energía', icon: BarChart3 },
  { id: 'stocks', label: 'Acciones & Comparador', icon: TrendingUp },
  { id: 'argentina', label: 'Argentina & Vaca Muerta', icon: Flame },
  { id: 'calculators', label: 'Calculadoras', icon: Calculator },
  { id: 'global', label: 'Global & Noticias', icon: Globe2 },
];

const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD' },
  { code: 'ARS', label: 'ARS' },
  { code: 'EUR', label: 'EUR' },
  { code: 'BRL', label: 'BRL' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [selectedTicker, setSelectedTicker] = useState('YPF');
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [mode, setMode] = useState(() => {
    try {
      const saved = window.localStorage.getItem('barrilar-mode');
      return saved === 'atp' ? 'atp' : 'tech';
    } catch {
      return 'tech';
    }
  });
  const [isDark, setIsDark] = useState(() => {
    try {
      const saved = window.localStorage.getItem('barrilar-theme');
      return saved ? saved === 'dark' : true;
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('barrilar-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem('barrilar-mode', mode);
    } catch {
      // ignore
    }
  }, [mode]);

  const rates = {
    usdArsRate: marketsData.usdArsRate,
    eurArsRate: marketsData.eurArsRate,
    usdEurRate: marketsData.usdEurRate,
    usdBrlRate: marketsData.usdBrlRate,
  };

  const handleNavigate = (tab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isSimple = mode === 'atp';
  const glossaryCount = glossaryData?.terms?.length || 26;

  return (
    <div className="min-h-screen flex flex-col bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-lightBorder dark:border-darkBorder bg-lightCard/90 dark:bg-darkCard/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="focus:outline-none shrink-0"
            aria-label="Ir a inicio de BarrilAR"
          >
            <BarrilARLogo />
          </button>

          {/* Desktop nav */}
          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amberOil/15 text-amberOil'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText hover:bg-lightBg dark:hover:bg-darkBg'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right tools */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Simple (ATP) / Técnico */}
            <div className="hidden md:inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              <button
                type="button"
                onClick={() => setMode('atp')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  isSimple
                    ? 'bg-up text-darkBg'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
                title="Modo Simple (Apto para todo público)"
              >
                ATP
              </button>
              <button
                type="button"
                onClick={() => setMode('tech')}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  !isSimple
                    ? 'bg-amberOil text-darkBg'
                    : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                }`}
                title="Modo Técnico Profesional"
              >
                Técnico
              </button>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightMuted dark:text-darkMuted hover:text-amberOil hover:border-amberOil/50 transition-colors"
              aria-label="Buscar en BarrilAR"
              title="Buscar"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setGlossaryOpen(true)}
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-2.5 text-xs font-medium text-lightMuted dark:text-darkMuted hover:text-amberOil hover:border-amberOil/50 transition-colors whitespace-nowrap"
              title="Glosario Técnico"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Glosario ({glossaryCount})</span>
            </button>

            <label className="sr-only" htmlFor="currency-select">
              Seleccionar moneda
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="h-9 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-2 text-xs font-semibold text-lightText dark:text-darkText focus:outline-none focus:border-amberOil cursor-pointer"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightMuted dark:text-darkMuted hover:text-amberOil hover:border-amberOil/50 transition-colors"
              aria-label={isDark ? 'Activar modo claro' : 'Activar modo oscuro'}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="xl:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard px-4 py-3 space-y-1">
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
                  {item.label}
                </button>
              );
            })}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-lightBorder/60 dark:border-darkBorder/60">
              <div className="inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
                <button
                  type="button"
                  onClick={() => setMode('atp')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    isSimple ? 'bg-up text-darkBg' : 'text-lightMuted dark:text-darkMuted'
                  }`}
                >
                  Simple (ATP)
                </button>
                <button
                  type="button"
                  onClick={() => setMode('tech')}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    !isSimple ? 'bg-amberOil text-darkBg' : 'text-lightMuted dark:text-darkMuted'
                  }`}
                >
                  Técnico
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setGlossaryOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-lightBorder dark:border-darkBorder px-3 py-1.5 text-xs font-medium"
              >
                <BookOpen className="h-3.5 w-3.5 text-amberOil" />
                Glosario ({glossaryCount})
              </button>
            </div>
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
            currency={currency}
            rates={rates}
            onNavigate={handleNavigate}
            onSelectCompany={setSelectedTicker}
            isDark={isDark}
            isSimple={isSimple}
          />
        )}
        {activeTab === 'markets' && (
          <MarketsView
            markets={marketsData}
            currency={currency}
            rates={rates}
            isDark={isDark}
            isSimple={isSimple}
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
            isSimple={isSimple}
          />
        )}
        {activeTab === 'argentina' && (
          <ArgentinaView argentina={argentinaData} isDark={isDark} isSimple={isSimple} />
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
        {activeTab === 'global' && (
          <GlobalView globalData={globalData} isDark={isDark} isSimple={isSimple} />
        )}
      </main>

      {/* Minimalist single-line footer */}
      <footer className="border-t border-lightBorder dark:border-darkBorder bg-lightCard/80 dark:bg-darkCard/80 mt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[11px] text-lightMuted dark:text-darkMuted">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a
              href="https://www.eia.gov/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amberOil transition-colors"
            >
              EIA
            </a>
            <a
              href="https://www.argentina.gob.ar/economia/energia"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amberOil transition-colors"
            >
              Secretaría de Energía
            </a>
            <a
              href="https://www.iapg.org.ar/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amberOil transition-colors"
            >
              IAPG
            </a>
            <a
              href="https://econojournal.com.ar/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amberOil transition-colors"
            >
              EconoJournal
            </a>
            <a
              href="https://oilprice.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-amberOil transition-colors"
            >
              OilPrice
            </a>
            <button
              type="button"
              onClick={() => setContactOpen(true)}
              className="hover:text-amberOil transition-colors font-medium"
            >
              Contacto
            </button>
          </div>
          <span>Información orientativa · No es asesoramiento financiero</span>
        </div>
      </footer>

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
        onOpenGlossary={() => setGlossaryOpen(true)}
      />
      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
    </div>
  );
}
