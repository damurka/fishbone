import { useRef, useState, useEffect } from 'react';
import { doExportSVG } from '../export/svg';
import { doExportRaster } from '../export/raster';
import { doExportJSON, handleImportJSON } from '../export/json';
import type { AppState, DiagramAction, DiagramLayout, Theme } from '../types';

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
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await handleImportJSON(file, dispatch);
    e.target.value = '';
  };

  return (
    <div className="toolbar">
      <div className="hamburger-wrap" ref={menuRef}>
        <button className="hamburger" onClick={() => setMenuOpen(o => !o)}>&#9776;</button>
        {menuOpen && (
          <div className="hamburger-menu">
            <button onClick={() => { dispatch({ type: 'ADD_DIAGRAM' }); setMenuOpen(false); }}>
              <span style={{ width: 16, textAlign: 'center' }}>+</span> New Fishbone
            </button>
            <div className="hamburger-menu-sep" />
            <button onClick={() => { doExportJSON(present); setMenuOpen(false); }}>
              <span style={{ width: 16, textAlign: 'center' }}>&#x1F4BE;</span> Save as JSON
            </button>
            <button onClick={() => { importRef.current?.click(); setMenuOpen(false); }}>
              <span style={{ width: 16, textAlign: 'center' }}>&#x1F4C2;</span> Import JSON
            </button>
          </div>
        )}
      </div>

      <span className="toolbar-title">Fishbone</span>
      <div className="toolbar-sep" />

      <div style={{ display: 'flex', gap: 2 }}>
        <button className="icon-btn undo-btn" disabled={!canUndo} onClick={() => dispatch({ type: 'UNDO' })} title="Undo">&#x21A9;</button>
        <button className="icon-btn redo-btn" disabled={!canRedo} onClick={() => dispatch({ type: 'REDO' })} title="Redo">&#x21AA;</button>
      </div>

      <button className="theme-btn" onClick={cycleTheme} title={themeMode === 'auto' ? 'Theme: Auto' : themeMode === 'light' ? 'Theme: Light' : 'Theme: Dark'}>
        {themeMode === 'light' ? '☀' : themeMode === 'dark' ? '☾' : '◐'}
      </button>

      <div className="toolbar-spacer" />

      <button className="btn btn-ghost" disabled={!activeDiagramId} onClick={() => dispatch({ type: 'ADD_CAT', diagramId: activeDiagramId! })}>+ Category</button>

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
  );
}
