import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readSetting, writeSetting } from '../storage';
import { dictionaries, type Dictionary } from './index';
import { defaultLanguage, isLanguageCode, type LanguageCode } from './languages';

const STORAGE_KEY = 'hs.lang';

type LanguageState = {
  language: LanguageCode;
  t: Dictionary;
  setLanguage: (code: LanguageCode) => void;
};

const LanguageContext = createContext<LanguageState | null>(null);

function savedLanguage(): LanguageCode {
  const saved = readSetting(STORAGE_KEY);
  return isLanguageCode(saved) ? saved : defaultLanguage;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<LanguageCode>(savedLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo<LanguageState>(
    () => ({
      language,
      t: dictionaries[language],
      setLanguage: (code) => {
        writeSetting(STORAGE_KEY, code);
        setLanguage(code);
      },
    }),
    [language],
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
  return useContext(LanguageContext)?.t ?? dictionaries[defaultLanguage];
}
