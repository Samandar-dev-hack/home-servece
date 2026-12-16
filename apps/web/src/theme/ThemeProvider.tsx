import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { readSetting, writeSetting } from '../storage';

export type Theme = 'light' | 'dark';

export const accents = ['kok', 'zumrad', 'binafsha', 'olovrang', 'pushti', 'firuza'] as const;

export type Accent = (typeof accents)[number];

const brandColors: Record<Accent, string> = {
  kok: '#1a56ff',
  zumrad: '#0c7c5f',
  binafsha: '#6d4aff',
  olovrang: '#c2410c',
  pushti: '#c2255c',
  firuza: '#0e7490',
};

const NIGHT_BAR = '#0b1220';

const STORAGE_KEY = 'hs.theme';
const ACCENT_KEY = 'hs.accent';

export function isAccent(value: unknown): value is Accent {
  return typeof value === 'string' && (accents as readonly string[]).includes(value);
}

function initialAccent(): Accent {
  const saved = readSetting(ACCENT_KEY);
  return isAccent(saved) ? saved : 'kok';
}

type ThemeState = {
  theme: Theme;
  toggleTheme: () => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
};

const ThemeContext = createContext<ThemeState | null>(null);

function initialTheme(): Theme {
  const saved = readSetting(STORAGE_KEY);
  if (saved === 'light' || saved === 'dark') {
    return saved;
  }
  const phonePrefersDark =
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return phonePrefersDark ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [accent, setAccentState] = useState<Accent>(initialAccent);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  useEffect(() => {
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? NIGHT_BAR : brandColors[accent]);
  }, [theme, accent]);

  const value = useMemo<ThemeState>(
    () => ({
      theme,
      toggleTheme: () => {
        const next: Theme = theme === 'dark' ? 'light' : 'dark';
        writeSetting(STORAGE_KEY, next);
        setTheme(next);
      },
      accent,
      setAccent: (next: Accent) => {
        writeSetting(ACCENT_KEY, next);
        setAccentState(next);
      },
    }),
    [theme, accent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  const state = useContext(ThemeContext);
  if (!state) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return state;
}
