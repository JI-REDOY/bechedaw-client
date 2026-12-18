'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { MESSAGES, type LangCode, type MessageKey } from '@/lib/i18n';

interface LanguageContextValue {
  lang: LangCode;
  setLang: (lang: LangCode) => void;
  toggleLang: () => void;
  t: (key: MessageKey) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LangCode>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bechedaw-lang');
      if (saved === 'bn' || saved === 'en') {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // ignore
    }
  }, []);

  const setLang = (next: LangCode) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem('bechedaw-lang', next);
    } catch {
      // ignore
    }
  };

  const toggleLang = () => setLang(lang === 'en' ? 'bn' : 'en');

  const t = (key: MessageKey): string => MESSAGES[lang][key] ?? MESSAGES.en[key];

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return ctx;
}
