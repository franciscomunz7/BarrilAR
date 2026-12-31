import { useEffect, useState } from 'react';
import {
  BarChart3,
  Flame,
  Globe2,
  Home,
  Menu,
  Moon,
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
import HomeView from './views/HomeView';
import MarketsView from './views/MarketsView';
import StocksView from './views/StocksView';
import ArgentinaView from './views/ArgentinaView';
import GlobalView from './views/GlobalView';

const NAV_ITEMS = [
  { id: 'home', label: 'Inicio', icon: Home },
  { id: 'markets', label: 'Mercados & Energía', icon: BarChart3 },
  { id: 'stocks', label: 'Acciones & Comparador', icon: TrendingUp },
  { id: 'argentina', label: 'Argentina & Vaca Muerta', icon: Flame },
  { id: 'global', label: 'Global & Noticias', icon: Globe2 },
];

const CURRENCY_OPTIONS = [
  { code: 'USD', label: 'USD · Dólar' },
  { code: 'ARS', label: 'ARS · Peso' },
  { code: 'EUR', label: 'EUR · Euro' },
  { code: 'BRL', label: 'BRL · Real' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currency, setCurrency] = useState('USD');
  const [selectedTicker, setSelectedTicker] = useState('YPF');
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
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('barrilar-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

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

  return (
    <div className="min-h-screen flex flex-col bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-lightBorder dark:border-darkBorder bg-lightCard/90 dark:bg-darkCard/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="focus:outline-none"
            aria-label="Ir a inicio de BarrilAR"
          >
            <BarrilARLogo />
          </button>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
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

          {/* Right actions */}
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="currency-select">
              Seleccionar moneda
            </label>
            <select
              id="currency-select"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="h-9 rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg px-2.5 text-xs font-semibold text-lightText dark:text-darkText focus:outline-none focus:border-amberOil cursor-pointer"
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.code}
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
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg text-lightText dark:text-darkText"
              aria-label="Abrir menú"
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
                  {item.label}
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
            currency={currency}
            rates={rates}
            onNavigate={handleNavigate}
            onSelectCompany={setSelectedTicker}
            isDark={isDark}
          />
        )}
        {activeTab === 'markets' && (
          <MarketsView markets={marketsData} currency={currency} rates={rates} isDark={isDark} />
        )}
        {activeTab === 'stocks' && (
          <StocksView
            companies={companiesData}
            currency={currency}
            usdArsRate={rates}
            selectedTicker={selectedTicker}
            onSelectCompany={setSelectedTicker}
            isDark={isDark}
          />
        )}
        {activeTab === 'argentina' && (
          <ArgentinaView argentina={argentinaData} isDark={isDark} />
        )}
        {activeTab === 'global' && (
          <GlobalView globalData={globalData} glossary={glossaryData} isDark={isDark} />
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
          </div>
          <span>Información orientativa · No es asesoramiento financiero</span>
        </div>
      </footer>
    </div>
  );
}
