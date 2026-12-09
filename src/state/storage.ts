import { setIdCounter } from '../constants';
import type { AppState } from '../types';

export const STORAGE_KEY = 'fishbone-data';
export const THEME_KEY = 'fishbone-theme';
export const ACTIVE_TAB_KEY = 'fishbone-active-tab';

const init: AppState = { diagrams: [] };

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data.diagrams && Array.isArray(data.diagrams)) {
        let maxId = 100;
        for (const d of data.diagrams) {
          maxId = Math.max(maxId, d.id || 0);
          for (const c of d.categories || []) {
            maxId = Math.max(maxId, c.id || 0);
            for (const cause of c.causes || []) maxId = Math.max(maxId, cause.id || 0);
          }
        }
        setIdCounter(maxId + 1);
        return data as AppState;
      }
    }
  } catch { /* empty */ }
  return init;
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch { /* full */ }
}
