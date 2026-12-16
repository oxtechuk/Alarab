import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import ar, { type Dict } from './ar';
import en from './en';
import type { Lang, Localized } from '@/types';

const dictionaries: Record<Lang, Dict> = { ar, en };
const STORAGE_KEY = 'alaraba.lang';

interface I18nValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  /** Typed dictionary for the current language */
  d: Dict;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  /** Replaces {var} in the text */
  fmt: (text: string, vars?: Record<string, string | number>) => string;
  /** Picks the current language's text from a { ar, en } object */
  l: (value?: Localized | null) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function initialLang(): Lang {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(STORAGE_KEY);
  } catch {
    /* storage unavailable (sandboxed frame) */
  }
  return saved === 'en' || saved === 'ar' ? saved : 'ar';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* ignore */
    }
  }, [lang, dir]);

  const fmt = useCallback(
    (text: string, vars?: Record<string, string | number>) =>
      vars ? text.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`)) : text,
    [],
  );
  const l = useCallback((v?: Localized | null) => (v ? v[lang] || v.ar : ''), [lang]);

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      dir,
      d: dictionaries[lang],
      setLang: setLangState,
      toggleLang: () => setLangState((p) => (p === 'ar' ? 'en' : 'ar')),
      fmt,
      l,
    }),
    [lang, dir, fmt, l],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
