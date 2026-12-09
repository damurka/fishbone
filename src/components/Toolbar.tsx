import { useRef } from 'react';
import { doExportSVG } from '../export/svg';
import { doExportRaster } from '../export/raster';
import { doExportJSON, handleImportJSON } from '../export/json';
import type { AppState, Diagram, DiagramAction, DiagramLayout, Theme } from '../types';

interface Props {
  dispatch: React.Dispatch<DiagramAction>;
  canUndo: boolean;
  canRedo: boolean;
  activeDiagramId: number | null;
  layouts: DiagramLayout[];
  present: AppState;
  theme: Theme;
  themeMode: string;
  cycleTheme: () => void;
  exportOpen: boolean;
  setExportOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

export default function Toolbar({
  dispatch, canUndo, canRedo, activeDiagramId,
  layouts, present, theme,
  themeMode, cycleTheme,
  exportOpen, setExportOpen,
}: Props) {
  const importRef = useRef<HTMLInputElement>(null);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleImportJSON(file, dispatch);
    e.target.value = '';
  };

  return (
    <div className="toolbar">
      <span className="toolbar-title">Fishbone Diagram</span>
      <div className="toolbar-sep" />
      <div className="legend">
        <span className="legend-label">Modifiability:</span>
        <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--easy)' }} /> Easy</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--partial)' }} /> Partial</div>
        <div className="legend-item"><span className="legend-dot" style={{ background: 'var(--hard)' }} /> Hard</div>
        <div className="toolbar-sep" />
        <div className="legend-item" style={{ color: 'var(--hard)' }}>&#x2B2D; High Impact</div>
      </div>
      <div className="toolbar-actions">
        <button className="btn" onClick={() => dispatch({ type: 'ADD_DIAGRAM' })}>+ Fishbone</button>
        <button className="btn" disabled={!activeDiagramId} onClick={() => dispatch({ type: 'ADD_CAT', diagramId: activeDiagramId! })}>+ Category</button>
        <div className="toolbar-sep" />
        <button className="btn" disabled={!canUndo} onClick={() => dispatch({ type: 'UNDO' })}>Undo</button>
        <button className="btn" disabled={!canRedo} onClick={() => dispatch({ type: 'REDO' })}>Redo</button>
        <button className="theme-btn" onClick={cycleTheme} title={themeMode === 'auto' ? 'Theme: Auto' : themeMode === 'light' ? 'Theme: Light' : 'Theme: Dark'}>
          {themeMode === 'light' ? '☀' : themeMode === 'dark' ? '☾' : '◐'}
        </button>
        <div className="export-wrap">
          <button className="btn btn-primary" onClick={() => setExportOpen(o => !o)}>Export &#x25BE;</button>
          {exportOpen && (
            <div className="export-menu">
              <button onClick={() => { doExportSVG(layouts, present.diagrams, theme); setExportOpen(false); }}>SVG <span className="export-sub">Vector, scalable</span></button>
              <button onClick={() => { doExportRaster(layouts, present.diagrams, 'png', false, theme); setExportOpen(false); }}>PNG <span className="export-sub">PowerPoint, slides</span></button>
              <button onClick={() => { doExportRaster(layouts, present.diagrams, 'jpeg', false, theme); setExportOpen(false); }}>JPEG <span className="export-sub">Publishing, web</span></button>
              <div className="export-sep" />
              <button onClick={() => { doExportRaster(layouts, present.diagrams, 'png', true, theme); setExportOpen(false); }}>Copy as PNG</button>
              <div className="export-sep" />
              <button onClick={() => { doExportJSON(present); setExportOpen(false); }}>Save as JSON <span className="export-sub">Re-importable</span></button>
              <button onClick={() => { importRef.current?.click(); setExportOpen(false); }}>Import from JSON</button>
            </div>
          )}
        </div>
        <input ref={importRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
      </div>
    </div>
  );
}
