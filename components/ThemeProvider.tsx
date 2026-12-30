'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AppTheme } from '@/lib/types';

export const APP_THEMES: {
  id: AppTheme;
  name: string;
  tagline: string;
  previewBg: string;
  previewSurface: string;
  previewText: string;
  previewBorder: string;
  isDark: boolean;
}[] = [
  {
    id: 'white',
    name: 'White',
    tagline: 'Clean crisp studio light',
    previewBg: '#ffffff',
    previewSurface: '#f4f4f5',
    previewText: '#09090b',
    previewBorder: '#e4e4e7',
    isDark: false,
  },
  {
    id: 'silver',
    name: 'Silver',
    tagline: 'Brushed metallic cool gray',
    previewBg: '#dfe3e8',
    previewSurface: '#eceff2',
    previewText: '#0f172a',
    previewBorder: '#bcc3cd',
    isDark: false,
  },
  {
    id: 'black',
    name: 'Black',
    tagline: 'Deep obsidian dark mode',
    previewBg: '#0e0e11',
    previewSurface: '#18181d',
    previewText: '#f4f4f5',
    previewBorder: '#2c2c35',
    isDark: true,
  },
  {
    id: 'oled',
    name: 'OLED',
    tagline: 'Pure true #000000 black',
    previewBg: '#000000',
    previewSurface: '#0a0a0c',
    previewText: '#ffffff',
    previewBorder: '#1e1e23',
    isDark: true,
  },
];

const VALID_THEMES = new Set<AppTheme>(['white', 'silver', 'black', 'oled']);

interface ThemeContextValue {
  theme: AppTheme;
  isDark: boolean;
  setTheme: (next: AppTheme, persistToAccount?: boolean) => Promise<void>;
  applyThemeSilently: (next?: AppTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'white',
  isDark: false,
  setTheme: async () => {},
  applyThemeSilently: () => {},
});

function applyDomTheme(t: AppTheme) {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', t);
  if (t === 'black' || t === 'oled') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>('white');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('devzard_theme') as AppTheme | null;
      if (saved && VALID_THEMES.has(saved)) {
        setThemeState(saved);
        applyDomTheme(saved);
      } else {
        applyDomTheme('white');
      }
    } catch {
      applyDomTheme('white');
    }
  }, []);

  const applyThemeSilently = useCallback((next?: AppTheme) => {
    if (!next || !VALID_THEMES.has(next)) return;
    setThemeState(next);
    applyDomTheme(next);
    try {
      window.localStorage.setItem('devzard_theme', next);
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback(async (next: AppTheme, persistToAccount = true) => {
    if (!VALID_THEMES.has(next)) return;
    setThemeState(next);
    applyDomTheme(next);
    try {
      window.localStorage.setItem('devzard_theme', next);
    } catch {
      // ignore
    }
    if (persistToAccount) {
      try {
        await fetch('/api/account', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ preferredTheme: next }),
        });
      } catch {
        // user may be signed out; localStorage already saved
      }
    }
  }, []);

  const isDark = theme === 'black' || theme === 'oled';

  return (
    <ThemeContext.Provider value={{ theme, isDark, setTheme, applyThemeSilently }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
