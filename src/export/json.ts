import { setIdCounter } from '../constants';
import type { AppState, DiagramAction } from '../types';

export function doExportJSON(state: AppState): void {
  const data = JSON.stringify(state, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'fishbone-diagram.json';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function handleImportJSON(file: File, dispatch: React.Dispatch<DiagramAction>): Promise<void> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result as string);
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
          dispatch({ type: 'LOAD', state: data });
        }
      } catch { /* invalid JSON */ }
      resolve();
    };
    reader.readAsText(file);
  });
}
