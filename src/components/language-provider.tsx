'use client';

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { getLabel, type Locale } from '@/lib/i18n';

type LanguageContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
  l: (english: string, hindi: string) => string;
};
const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('buildspace-locale');
      if (saved === 'en' || saved === 'hi') setLocaleState(saved);
    } catch {
      // The switch also works when browser storage is disabled.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo<LanguageContextValue>(() => ({
    locale,
    setLocale(next) {
      setLocaleState(next);
      try {
        window.localStorage.setItem('buildspace-locale', next);
      } catch {
        // Keep this session's selection in React state.
      }
    },
    t: (key) => getLabel(locale, key),
    l: (english, hindi) => locale === 'hi' ? hindi : english,
  }), [locale]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}
