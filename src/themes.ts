import type { Theme } from './types';

export const THEMES: { light: Theme; dark: Theme } = {
  light: {
    bg: '#ffffff', surface: '#f8fafc', fg: '#1a3a4a', fg2: '#334155', fg3: '#94a3b8',
    border: '#e2e8f0', str: '#1a3a4a', onStr: '#ffffff',
    easy: '#0d9488', partial: '#d97706', hard: '#dc2626',
    critical: '#7c3aed', accent: '#2563eb',
  },
  dark: {
    bg: '#0f172a', surface: '#1e293b', fg: '#e2e8f0', fg2: '#94a3b8', fg3: '#475569',
    border: '#334155', str: '#94a3b8', onStr: '#0f172a',
    easy: '#2dd4bf', partial: '#fbbf24', hard: '#fb7185',
    critical: '#a78bfa', accent: '#60a5fa',
  },
};

export function getTheme(): Theme {
  const dt = document.documentElement.dataset.theme;
  if (dt === 'dark') return THEMES.dark;
  if (dt === 'light') return THEMES.light;
  return window.matchMedia?.('(prefers-color-scheme:dark)').matches ? THEMES.dark : THEMES.light;
}
