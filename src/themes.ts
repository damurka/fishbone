import type { Theme } from './types';

export const THEMES: { light: Theme; dark: Theme } = {
  light: {
    bg: '#F8FAFC', surface: '#FFFFFF', fg: '#0F172A', fg2: '#334155', fg3: '#94A3B8',
    border: '#E2E8F0', str: '#334155', onStr: '#ffffff',
    easy: '#10B981', partial: '#F59E0B', hard: '#EF4444',
    critical: '#7C3AED', accent: '#2563EB',
  },
  dark: {
    bg: '#0F172A', surface: '#1E293B', fg: '#F1F5F9', fg2: '#94A3B8', fg3: '#64748B',
    border: '#334155', str: '#CBD5E1', onStr: '#ffffff',
    easy: '#34D399', partial: '#FBBF24', hard: '#F87171',
    critical: '#A78BFA', accent: '#3B82F6',
  },
};

export function getTheme(): Theme {
  const dt = document.documentElement.dataset.theme;
  if (dt === 'dark') return THEMES.dark;
  if (dt === 'light') return THEMES.light;
  return window.matchMedia?.('(prefers-color-scheme:dark)').matches ? THEMES.dark : THEMES.light;
}
