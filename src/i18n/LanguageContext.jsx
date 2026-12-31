import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from './translations';

const STORAGE_KEY = 'barrilar-lang';
const SUPPORTED = ['es', 'en', 'pt'];

const LanguageContext = createContext({
  lang: 'es',
  setLang: () => {},
  t: translations.es,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return SUPPORTED.includes(saved) ? saved : 'es';
    } catch {
      return 'es';
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = (next) => {
    if (SUPPORTED.includes(next)) {
      setLangState(next);
    }
  };

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t: translations[lang] || translations.es,
    }),
    [lang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
