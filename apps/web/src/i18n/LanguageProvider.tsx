import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readSetting, writeSetting } from '../storage';
import { loadDictionary, loadedDictionary, type Dictionary } from './index';
import { uz } from './uz';
import { defaultLanguage, isLanguageCode, type LanguageCode } from './languages';

const STORAGE_KEY = 'hs.lang';

type LanguageState = {
  language: LanguageCode;
  t: Dictionary;
  setLanguage: (code: LanguageCode) => void;
};

const LanguageContext = createContext<LanguageState | null>(null);

export function savedLanguage(): LanguageCode {
  const saved = readSetting(STORAGE_KEY);
  return isLanguageCode(saved) ? saved : defaultLanguage;
}

export function useDictionary(wanted: LanguageCode): [LanguageCode, Dictionary] {
  const [shown, setShown] = useState<LanguageCode>(() =>
    loadedDictionary(wanted) ? wanted : defaultLanguage,
  );
  useEffect(() => {
    if (loadedDictionary(wanted)) {
      setShown(wanted);
      return;
    }
    let current = true;
    loadDictionary(wanted).then(
      () => {
        if (current) {
          setShown(wanted);
        }
      },
      () => undefined,
    );
    return () => {
      current = false;
    };
  }, [wanted]);
  return [shown, loadedDictionary(shown) ?? uz];
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [wanted, setWanted] = useState<LanguageCode>(savedLanguage);
  const [language, t] = useDictionary(wanted);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<LanguageState>(
    () => ({
      language,
      t,
      setLanguage: (code) => {
        writeSetting(STORAGE_KEY, code);
        setWanted(code);
      },
    }),
    [language, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageState {
  const state = useContext(LanguageContext);
  if (!state) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }
  return state;
}

export function useT(): Dictionary {
  return useContext(LanguageContext)?.t ?? uz;
}

export function useLocale(): LanguageCode {
  return useContext(LanguageContext)?.language ?? defaultLanguage;
}
