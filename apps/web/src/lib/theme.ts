import { useCallback, useEffect, useState } from 'react';

export type ThemeName = 'anthropic' | 'apple';
export type Mode = 'light' | 'dark';

/** To add a theme: add a [data-theme="x"] block in styles/themes.css and list it here. */
export const THEMES: { id: ThemeName; label: string }[] = [
  { id: 'anthropic', label: 'Warm' },
  { id: 'apple', label: 'Crisp' },
];

export function useTheme() {
  const root = document.documentElement;
  const [theme, setTheme] = useState<ThemeName>((root.dataset.theme as ThemeName) || 'anthropic');
  const [mode, setMode] = useState<Mode>((root.dataset.mode as Mode) || 'light');

  useEffect(() => {
    root.dataset.theme = theme;
    root.dataset.mode = mode;
    try { localStorage.setItem('trueotd-theme', JSON.stringify({ theme, mode })); } catch { /* storage may be blocked */ }
  }, [theme, mode, root]);

  const toggleMode = useCallback(() => setMode((m) => (m === 'light' ? 'dark' : 'light')), []);
  return { theme, setTheme, mode, toggleMode };
}
