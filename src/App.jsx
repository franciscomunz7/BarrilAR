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
            <div className="hidden sm:inline-flex rounded-lg border border-lightBorder dark:border-darkBorder bg-lightBg dark:bg-darkBg p-0.5">
              {['USD', 'ARS'].map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    currency === cur
                      ? 'bg-amberOil text-darkBg'
                      : 'text-lightMuted dark:text-darkMuted hover:text-lightText dark:hover:text-darkText'
                  }`}
                >
                  {cur}
                </button>
              ))}
            </div>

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
            <div className="pt-2 flex items-center gap-2 sm:hidden">
              <span className="text-xs text-lightMuted dark:text-darkMuted">Moneda:</span>
              {['USD', 'ARS'].map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrency(cur)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold border ${
                    currency === cur
                      ? 'bg-amberOil text-darkBg border-amberOil'
                      : 'border-lightBorder dark:border-darkBorder text-lightMuted dark:text-darkMuted'
                  }`}
                >
                  {cur}
                </button>
              ))}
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
            globalData={globalData}
            currency={currency}
            onCurrencyChange={setCurrency}
            onNavigate={handleNavigate}
            onSelectCompany={setSelectedTicker}
            isDark={isDark}
          />
        )}
        {activeTab === 'markets' && (
          <MarketsView markets={marketsData} currency={currency} isDark={isDark} />
        )}
        {activeTab === 'stocks' && (
          <StocksView
            companies={companiesData}
            currency={currency}
            usdArsRate={marketsData.usdArsRate}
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

      {/* Footer */}
      <footer className="border-t border-lightBorder dark:border-darkBorder bg-lightCard dark:bg-darkCard mt-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 text-xs text-lightMuted dark:text-darkMuted">
          <div className="space-y-1">
            <div className="font-semibold text-lightText dark:text-darkText">
              BarrilAR · barrilar.com.ar
            </div>
            <p>
              Información de carácter informativo. No constituye asesoramiento financiero.
            </p>
          </div>
          <div className="space-y-1 md:text-right">
            <p>
              Fuentes oficiales de referencia: EIA (EE.UU.), OPEP, Secretaría de Energía de la
              Nación, IAPG y DolarAPI.
            </p>
            <p>© {new Date().getFullYear()} BarrilAR</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
