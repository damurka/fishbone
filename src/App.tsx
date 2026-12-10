import { useState, useReducer, useRef, useEffect, useCallback, useMemo } from 'react';
import Konva from 'konva';
import { FONT } from './constants';
import { THEMES } from './themes';
import { THEME_KEY, ACTIVE_TAB_KEY } from './state/storage';
import { loadState, saveState } from './state/storage';
import { undoReducer } from './state/reducer';
import { computeAllLayouts, computeExportBounds } from './layout/compute';
import { hitTestAll, containerToStage, stageToContainer, findDropTarget } from './layout/hitTest';
import { drawDiagram } from './canvas/draw';
import type { CauseGroupRef, CatGroupRef } from './canvas/draw';
import type { DiagramAction, DiagramLayout, EditingState, HitResultWithDiagram } from './types';

import { handleImportJSON } from './export/json';
import Toolbar from './components/Toolbar';
import EditorPopup from './components/EditorPopup';
import ContextMenu from './components/ContextMenu';
import type { ContextMenuState } from './components/ContextMenu';
import StatusBar from './components/StatusBar';
import Welcome from './components/Welcome';

import './App.css';

export default function App() {
  const [{ past, present, future }, dispatch] = useReducer(undoReducer, null, () => ({ past: [], present: loadState(), future: [] }));
  const canUndo = past.length > 0, canRedo = future.length > 0;
  const [editing, setEditing] = useState<EditingState | null>(null);
  const [zoom, setZoom] = useState(100);
  const [activeDiagramId, setActiveDiagramId] = useState<number | null>(() => {
    const saved = localStorage.getItem(ACTIVE_TAB_KEY);
    if (saved) { const id = Number(saved); if (!isNaN(id)) return id; }
    return null;
  });
  const [exportOpen, setExportOpen] = useState(false);
  const [ctxMenu, setCtxMenu] = useState<ContextMenuState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const diagramGroupsRef = useRef<Record<number, Konva.Group>>({});

  const [themeMode, setThemeMode] = useState<string>(() => localStorage.getItem(THEME_KEY) || 'auto');
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem(THEME_KEY) || 'auto';
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme:dark)').matches ?? false;
  });

  useEffect(() => {
    const dark = themeMode === 'dark' ? true : themeMode === 'light' ? false : (window.matchMedia?.('(prefers-color-scheme:dark)').matches ?? false);
    setIsDark(dark);
    if (themeMode === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = themeMode;
    localStorage.setItem(THEME_KEY, themeMode);
    if (themeMode === 'auto') {
      const mq = window.matchMedia('(prefers-color-scheme:dark)');
      const handler = () => setIsDark(mq.matches);
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
  }, [themeMode]);

  const theme = isDark ? THEMES.dark : THEMES.light;
  const cycleTheme = useCallback(() => setThemeMode(m => m === 'auto' ? 'light' : m === 'light' ? 'dark' : 'auto'), []);

  useEffect(() => { saveState(present); }, [present]);
  useEffect(() => { if (activeDiagramId != null) localStorage.setItem(ACTIVE_TAB_KEY, String(activeDiagramId)); }, [activeDiagramId]);

  // Keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); dispatch({ type: 'UNDO' }); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'Z' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); dispatch({ type: 'REDO' }); }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); dispatch({ type: 'REDO' }); }
      if (e.key === 'Delete' && editing === null && activeDiagramId) {
        e.preventDefault();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        dispatch({ type: 'ADD_DIAGRAM' });
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [editing, activeDiagramId]);

  const allLayouts = useMemo(() => computeAllLayouts(present), [present]);
  const layouts = useMemo(() => allLayouts.filter(l => l.diagramId === activeDiagramId), [allLayouts, activeDiagramId]);

  const causeGroupsRef = useRef<Record<number, CauseGroupRef>>({});
  const catGroupsRef = useRef<Record<number, CatGroupRef>>({});
  const dropIndicatorRef = useRef<Konva.Group | null>(null);
  const skipClickRef = useRef(false);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!present.diagrams.find(d => d.id === activeDiagramId)) {
      setActiveDiagramId(present.diagrams[0]?.id || null);
    }
  }, [present.diagrams, activeDiagramId]);

  useEffect(() => {
    if (!containerRef.current || stageRef.current) return;
    const el = containerRef.current;
    const stage = new Konva.Stage({ container: el, width: el.clientWidth, height: el.clientHeight });
    stageRef.current = stage;
    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) { stage.width(width); stage.height(height); }
    });
    ro.observe(el);
    return () => { ro.disconnect(); stage.destroy(); stageRef.current = null; };
  }, []);

  const fitView = useCallback(() => {
    const stage = stageRef.current;
    if (!stage || layouts.length === 0) return;
    const cw = stage.width(), ch = stage.height();
    const bounds = computeExportBounds(layouts);
    const scale = Math.min(cw / bounds.w, ch / bounds.h) * 0.92;
    stage.scale({ x: scale, y: scale });
    stage.position({ x: (cw - bounds.w * scale) / 2 - bounds.x * scale, y: (ch - bounds.h * scale) / 2 - bounds.y * scale });
    setZoom(Math.round(scale * 100));
  }, [layouts]);

  const didFit = useRef(false);
  useEffect(() => {
    if (!didFit.current && stageRef.current) {
      setTimeout(fitView, 50);
      didFit.current = true;
    }
  }, [fitView]);

  const prevDiagramCount = useRef(present.diagrams.length);
  useEffect(() => {
    if (present.diagrams.length > prevDiagramCount.current) setTimeout(fitView, 30);
    prevDiagramCount.current = present.diagrams.length;
  }, [present.diagrams.length, fitView]);

  const prevActiveId = useRef(activeDiagramId);
  useEffect(() => {
    if (prevActiveId.current !== activeDiagramId) {
      setEditing(null);
      setCtxMenu(null);
      if (activeDiagramId != null) setTimeout(fitView, 30);
    }
    prevActiveId.current = activeDiagramId;
  }, [activeDiagramId, fitView]);

  // Draw canvas
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const visibleDiagrams = layouts.map(l => present.diagrams.find(d => d.id === l.diagramId)!).filter(Boolean);
    drawDiagram(stage, layouts, visibleDiagrams, theme, causeGroupsRef, diagramGroupsRef, activeDiagramId, catGroupsRef);
    const layer = stage.findOne('Layer');
    if (layer) {
      const indGroup = new Konva.Group({ visible: false, listening: false });
      (indGroup as any)._rect = new Konva.Rect({ fill: 'rgba(100,200,255,0.25)', stroke: 'rgba(100,200,255,0.6)', strokeWidth: 2, cornerRadius: 2, listening: false });
      (indGroup as any)._label = new Konva.Text({ text: '', fontSize: 11, fontFamily: FONT, fontStyle: 'bold', fill: 'rgba(100,200,255,0.9)', listening: false });
      indGroup.add((indGroup as any)._rect);
      indGroup.add((indGroup as any)._label);
      layer.add(indGroup);
      dropIndicatorRef.current = indGroup;
    }
  }, [present, layouts, activeDiagramId, isDark]);

  // Canvas interaction
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let isPanning = false;
    let panStart: { x: number; y: number } | null = null;
    let dragCause: any = null;
    let dragStartPos: { cx: number; cy: number } | null = null;
    let hasDragged = false;
    let dragDiag: any = null;
    let dragCat: any = null;

    const getContainerXY = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const clampPos = (x: number, y: number, scale: number) => {
      const bounds = computeExportBounds(layouts);
      const cw = el.clientWidth, ch = el.clientHeight;
      const margin = 150;
      const dl = bounds.x * scale + x, dr = (bounds.x + bounds.w) * scale + x;
      const dt = bounds.y * scale + y, db = (bounds.y + bounds.h) * scale + y;
      let nx = x, ny = y;
      if (dr < margin) nx += margin - dr;
      if (dl > cw - margin) nx += cw - margin - dl;
      if (db < margin) ny += margin - db;
      if (dt > ch - margin) ny += ch - margin - dt;
      return { x: nx, y: ny };
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      const { x: cx, y: cy } = getContainerXY(e);
      const oldScale = stage.scaleX();
      const mp = { x: (cx - stage.x()) / oldScale, y: (cy - stage.y()) / oldScale };
      const dir = e.deltaY > 0 ? -1 : 1;
      const newScale = Math.max(0.2, Math.min(3, dir > 0 ? oldScale * 1.08 : oldScale / 1.08));
      stage.scale({ x: newScale, y: newScale });
      const pos = clampPos(cx - mp.x * newScale, cy - mp.y * newScale, newScale);
      stage.position(pos);
      setZoom(Math.round(newScale * 100));
      stage.batchDraw();
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const stage = stageRef.current;
      if (!stage) return;
      const { x: cx, y: cy } = getContainerXY(e);
      const sp = containerToStage(stage, cx, cy);
      const hit = hitTestAll(layouts, sp.x, sp.y);
      if (hit && hit.type === 'cause') {
        dragCause = hit;
        dragStartPos = { cx, cy };
        hasDragged = false;
        e.preventDefault();
      } else if (hit && hit.type === 'category') {
        const lay = layouts.find(l => l.diagramId === hit.diagramId);
        const catLayout = lay?.cats.find(c => c.id === hit.catId);
        dragCat = { diagramId: hit.diagramId, catId: hit.catId, startSx: sp.x, startSy: sp.y, catCx: catLayout?.cx || 0, catCy: catLayout?.bcy || 0, originalUp: catLayout?.up };
        dragStartPos = { cx, cy };
        hasDragged = false;
        e.preventDefault();
      } else if (hit && hit.type === 'backbone') {
        const lay = layouts.find(l => l.diagramId === hit.diagramId);
        dragDiag = { diagramId: hit.diagramId, startOx: lay?.ox || 0, startOy: lay?.oy || 0, startSx: sp.x, startSy: sp.y };
        dragStartPos = { cx, cy };
        hasDragged = false;
        setActiveDiagramId(hit.diagramId);
        e.preventDefault();
      } else {
        isPanning = true;
        panStart = { x: e.clientX - stage.x(), y: e.clientY - stage.y() };
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      if (isPanning && panStart) {
        const pos = clampPos(e.clientX - panStart.x, e.clientY - panStart.y, stage.scaleX());
        stage.position(pos);
        stage.batchDraw();
        return;
      }
      if (dragDiag && dragStartPos) {
        const { x: cx, y: cy } = getContainerXY(e);
        const dx = cx - dragStartPos.cx, dy = cy - dragStartPos.cy;
        if (!hasDragged && (dx * dx + dy * dy > 16)) hasDragged = true;
        if (hasDragged) {
          const sp = containerToStage(stage, cx, cy);
          const newOx = dragDiag.startOx + (sp.x - dragDiag.startSx);
          const newOy = dragDiag.startOy + (sp.y - dragDiag.startSy);
          const ref = diagramGroupsRef.current[dragDiag.diagramId];
          if (ref) { ref.position({ x: newOx, y: newOy }); ref.getLayer()?.batchDraw(); }
          dragDiag._lastOx = newOx; dragDiag._lastOy = newOy;
          document.body.style.cursor = 'move';
        }
        return;
      }
      if (dragCat && dragStartPos) {
        const { x: cx, y: cy } = getContainerXY(e);
        const dx = cx - dragStartPos.cx, dy = cy - dragStartPos.cy;
        if (!hasDragged && (dx * dx + dy * dy > 16)) hasDragged = true;
        if (hasDragged) {
          const sp = containerToStage(stage, cx, cy);
          const ref = catGroupsRef.current[dragCat.catId];
          if (ref) {
            const offsetX = sp.x - dragCat.startSx;
            const offsetY = sp.y - dragCat.startSy;
            ref.group.position({ x: offsetX, y: offsetY });
            ref.group.opacity(0.7);
          }
          const lay = layouts.find(l => l.diagramId === dragCat.diagramId);
          const ind = dropIndicatorRef.current;
          if (lay && ind) {
            const localX = sp.x - lay.ox, localY = sp.y - lay.oy;
            const targetSide = localY < lay.SY ? 'top' : 'bottom';
            const changingSide = (targetSide === 'top') !== dragCat.originalUp;
            const sameSideCats = lay.cats.filter(c => c.up === (targetSide === 'top') && c.id !== dragCat.catId);
            const labelText = changingSide ? (targetSide === 'top' ? '↑ TOP' : '↓ BOTTOM') : '';
            if (sameSideCats.length > 0) {
              let bestIdx = 0, bestDist = Infinity;
              sameSideCats.forEach((cat, i) => { const d = Math.abs(localX - cat.cx); if (d < bestDist) { bestDist = d; bestIdx = i; } });
              const nearest = sameSideCats[bestIdx];
              const insertAfter = localX > nearest.cx;
              const indicatorX = insertAfter ? nearest.cx + nearest.bw / 2 + 10 : nearest.cx - nearest.bw / 2 - 14;
              const indicatorY = lay.oy + nearest.bcy - 22;
              (ind as any)._rect.setAttrs({ x: lay.ox + indicatorX, y: indicatorY, width: 4, height: 44 });
              (ind as any)._label.setAttrs({ x: lay.ox + indicatorX - 30, y: indicatorY + (targetSide === 'top' ? -18 : 48), text: labelText });
            } else {
              const targetBcy = targetSide === 'top' ? 52 : lay.H - 52;
              (ind as any)._rect.setAttrs({ x: lay.ox + lay.TAIL + 60 + 20, y: lay.oy + targetBcy - 22, width: 80, height: 44, cornerRadius: 18 });
              (ind as any)._label.setAttrs({ x: lay.ox + lay.TAIL + 60 + 25, y: lay.oy + targetBcy + (targetSide === 'top' ? -38 : 28), text: targetSide === 'top' ? '↑ TOP' : '↓ BOTTOM' });
            }
            ind.visible(true);
          }
          stage.findOne('Layer')?.batchDraw();
          document.body.style.cursor = 'grabbing';
        }
        return;
      }
      if (dragCause && dragStartPos) {
        const { x: cx, y: cy } = getContainerXY(e);
        const dx = cx - dragStartPos.cx, dy = cy - dragStartPos.cy;
        if (!hasDragged && (dx * dx + dy * dy > 16)) hasDragged = true;
        if (hasDragged) {
          const ref = causeGroupsRef.current[dragCause.causeId];
          if (ref) {
            const sp = containerToStage(stage, cx, cy);
            ref.group.position({ x: sp.x - (layouts.find(l => l.diagramId === dragCause.diagramId)?.ox || 0), y: sp.y - ref.oy });
            ref.group.opacity(0.5);
            ref.group.getLayer()?.batchDraw();
          }
          document.body.style.cursor = 'grabbing';
        }
        return;
      }
      const { x: hx, y: hy } = getContainerXY(e);
      const sp = containerToStage(stage, hx, hy);
      const hit = hitTestAll(layouts, sp.x, sp.y);
      document.body.style.cursor = hit ? (hit.type === 'cause' || hit.type === 'category' ? 'grab' : hit.type === 'backbone' ? 'move' : 'pointer') : 'default';
    };

    const onMouseUp = (e: MouseEvent) => {
      const stage = stageRef.current;
      if (isPanning) { isPanning = false; panStart = null; return; }
      if (dragDiag) {
        if (hasDragged && dragDiag._lastOx != null) {
          dispatch({ type: 'MOVE_DIAGRAM', diagramId: dragDiag.diagramId, ox: Math.round(dragDiag._lastOx), oy: Math.round(dragDiag._lastOy) });
        }
        document.body.style.cursor = 'default';
        dragDiag = null; dragStartPos = null; hasDragged = false;
        return;
      }
      if (dragCat) {
        if (hasDragged && stage) {
          const ref = catGroupsRef.current[dragCat.catId];
          if (ref) { ref.group.position({ x: 0, y: 0 }); ref.group.opacity(1); }
          const ind = dropIndicatorRef.current;
          if (ind) ind.visible(false);
          stage.findOne('Layer')?.batchDraw();
          const { x: cx, y: cy } = getContainerXY(e);
          const sp = containerToStage(stage, cx, cy);
          const lay = layouts.find(l => l.diagramId === dragCat.diagramId);
          if (lay) {
            const localX = sp.x - lay.ox, localY = sp.y - lay.oy;
            const toSide: 'top' | 'bottom' = localY < lay.SY ? 'top' : 'bottom';
            const sameSideCats = lay.cats.filter(c => c.up === (toSide === 'top'));
            let bestIdx = sameSideCats.length, bestDist = Infinity;
            sameSideCats.forEach((cat, i) => {
              const dist = Math.abs(localX - cat.cx);
              if (dist < bestDist) { bestDist = dist; bestIdx = i; }
            });
            if (sameSideCats.length > 0 && bestDist < Infinity) {
              const nearest = sameSideCats[bestIdx];
              if (localX > nearest.cx) bestIdx++;
            }
            dispatch({ type: 'REORDER_CAT', diagramId: dragCat.diagramId, catId: dragCat.catId, toSide, toIndex: bestIdx });
          }
        }
        document.body.style.cursor = 'default';
        if (hasDragged) skipClickRef.current = true;
        dragCat = null; dragStartPos = null; hasDragged = false;
        return;
      }
      if (dragCause) {
        if (hasDragged && stage) {
          const { x: cx, y: cy } = getContainerXY(e);
          const sp = containerToStage(stage, cx, cy);
          const lay = layouts.find(l => l.diagramId === dragCause.diagramId);
          if (lay) {
            const target = findDropTarget(lay, sp.x - lay.ox, sp.y - lay.oy);
            if (target) {
              dispatch({ type: 'MOVE_CAUSE', diagramId: dragCause.diagramId, causeId: dragCause.causeId, fromCatId: dragCause.catId, toCatId: target.catId, toIndex: target.index });
            }
          }
          const ref = causeGroupsRef.current[dragCause.causeId];
          if (ref) { ref.group.opacity(1); ref.group.getLayer()?.batchDraw(); }
        }
        document.body.style.cursor = 'default';
        dragCause = null; dragStartPos = null; hasDragged = false;
      }
    };

    const onClick = (e: MouseEvent) => {
      if (hasDragged || skipClickRef.current) { skipClickRef.current = false; return; }
      if ((e.target as HTMLElement).closest('.editor-popup') || (e.target as HTMLElement).closest('.editor-backdrop')) return;
      const stage = stageRef.current;
      if (!stage) return;
      const { x: cx, y: cy } = getContainerXY(e);
      const sp = containerToStage(stage, cx, cy);
      const hit = hitTestAll(layouts, sp.x, sp.y);
      const containerW = el.clientWidth;
      setCtxMenu(null);
      if (!hit) { setEditing(null); setExportOpen(false); return; }

      const diagramId = hit.diagramId;
      const diagram = present.diagrams.find(d => d.id === diagramId);
      const lay = layouts.find(l => l.diagramId === diagramId);
      if (!diagram || !lay) return;
      setActiveDiagramId(diagramId);

      if (hit.type === 'backbone') return;

      if (hit.type === 'problem') {
        const p = stageToContainer(stage, lay.ox + lay.HEAD_X, lay.oy + lay.SY + lay.CR + 10);
        setEditing({ type: 'problem', diagramId, value: diagram.problem, x: p.x, y: p.y, containerW });
      } else if (hit.type === 'effect') {
        const p = stageToContainer(stage, lay.ox + lay.EFX + lay.EFW / 2, lay.oy + lay.EFY + lay.EFH + 10);
        setEditing({ type: 'effect', diagramId, value: diagram.effect || '', x: p.x, y: p.y, containerW });
      } else if (hit.type === 'category') {
        const cat = diagram.categories.find(c => c.id === hit.catId);
        const lCat = lay.cats.find(c => c.id === hit.catId);
        if (!cat || !lCat) return;
        const p = stageToContainer(stage, lay.ox + lCat.cx, lay.oy + lCat.bcy + (lCat.up ? 24 : -24));
        setEditing({ type: 'category', id: hit.catId, diagramId, value: cat.name, x: p.x - 60, y: p.y, above: !lCat.up, containerW });
      } else if (hit.type === 'cause') {
        const cat = diagram.categories.find(c => c.id === hit.catId);
        const cause = cat?.causes.find(c => c.id === hit.causeId);
        if (!cause) return;
        const p = stageToContainer(stage, lay.ox + hit.x, lay.oy + hit.y + 15);
        setEditing({ type: 'cause', id: hit.causeId, catId: hit.catId, diagramId, value: cause.text, x: p.x - 20, y: p.y, containerW });
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      const stage = stageRef.current;
      if (!stage) return;
      const { x: cx, y: cy } = getContainerXY(e);
      const sp = containerToStage(stage, cx, cy);
      const hit = hitTestAll(layouts, sp.x, sp.y);
      if (!hit) { setCtxMenu(null); return; }
      setCtxMenu({ x: e.clientX, y: e.clientY, hit });
      setActiveDiagramId(hit.diagramId);
    };

    let lastTouchDist = 0;
    let lastTouchCenter = { x: 0, y: 0 };
    let touchPanning = false;
    let touchStart = { x: 0, y: 0 };
    let touchStartTime = 0;
    let touchMoved = false;

    const getTouchXY = (t: Touch) => {
      const rect = el.getBoundingClientRect();
      return { x: t.clientX - rect.left, y: t.clientY - rect.top };
    };

    const onTouchStart = (e: TouchEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[1].clientX - e.touches[0].clientX;
        const dy = e.touches[1].clientY - e.touches[0].clientY;
        lastTouchDist = Math.sqrt(dx * dx + dy * dy);
        lastTouchCenter = { x: (e.touches[0].clientX + e.touches[1].clientX) / 2, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        touchPanning = false;
      } else if (e.touches.length === 1) {
        touchPanning = true;
        touchStart = { x: e.touches[0].clientX - stage.x(), y: e.touches[0].clientY - stage.y() };
        touchStartTime = Date.now();
        touchMoved = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        const dx = e.touches[1].clientX - e.touches[0].clientX;
        const dy = e.touches[1].clientY - e.touches[0].clientY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const center = { x: (e.touches[0].clientX + e.touches[1].clientX) / 2, y: (e.touches[0].clientY + e.touches[1].clientY) / 2 };
        if (lastTouchDist > 0) {
          const rect = el.getBoundingClientRect();
          const cx = center.x - rect.left, cy = center.y - rect.top;
          const oldScale = stage.scaleX();
          const mp = { x: (cx - stage.x()) / oldScale, y: (cy - stage.y()) / oldScale };
          const newScale = Math.max(0.2, Math.min(3, oldScale * (dist / lastTouchDist)));
          stage.scale({ x: newScale, y: newScale });
          const panDx = center.x - lastTouchCenter.x, panDy = center.y - lastTouchCenter.y;
          const tpos = clampPos(cx - mp.x * newScale + panDx, cy - mp.y * newScale + panDy, newScale);
          stage.position(tpos);
          setZoom(Math.round(newScale * 100));
          stage.batchDraw();
        }
        lastTouchDist = dist;
        lastTouchCenter = center;
        touchPanning = false;
      } else if (e.touches.length === 1 && touchPanning) {
        const tp = clampPos(e.touches[0].clientX - touchStart.x, e.touches[0].clientY - touchStart.y, stage.scaleX());
        stage.position(tp);
        stage.batchDraw();
        touchMoved = true;
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0 && !touchMoved && Date.now() - touchStartTime < 300) {
        const ct = e.changedTouches[0];
        if (ct) {
          const synth = new MouseEvent('click', { clientX: ct.clientX, clientY: ct.clientY, bubbles: true });
          el.dispatchEvent(synth);
        }
      }
      if (e.touches.length < 2) lastTouchDist = 0;
      if (e.touches.length === 0) touchPanning = false;
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('click', onClick);
    el.addEventListener('contextmenu', onContextMenu);
    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('click', onClick);
      el.removeEventListener('contextmenu', onContextMenu);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
    };
  }, [present, layouts]);

  const handleSwitchCause = useCallback((causeId: number, catId: number) => {
    if (!editing?.diagramId) return;
    const diagram = present.diagrams.find(d => d.id === editing.diagramId);
    if (!diagram) return;
    const cat = diagram.categories.find(c => c.id === catId);
    const cause = cat?.causes.find(c => c.id === causeId);
    if (!cause) return;
    const lay = layouts.find(l => l.diagramId === editing.diagramId);
    const lCat = lay?.cats.find(c => c.id === catId);
    const lCause = lCat?.causes.find(c => c.id === causeId);
    if (!lCause || !lay || !stageRef.current) return;
    const p = stageToContainer(stageRef.current, lay.ox + lCause.startX, lay.oy + lCause.cy + 15);
    const containerW = containerRef.current?.clientWidth || 800;
    setEditing({ type: 'cause', id: causeId, catId, diagramId: editing.diagramId, value: cause.text, x: p.x - 20, y: p.y, containerW });
  }, [present, layouts, editing]);

  const zoomBy = useCallback((factor: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const cw = stage.width(), ch = stage.height();
    const cx = cw / 2, cy = ch / 2;
    const oldScale = stage.scaleX();
    const mp = { x: (cx - stage.x()) / oldScale, y: (cy - stage.y()) / oldScale };
    const newScale = Math.max(0.1, Math.min(4, oldScale * factor));
    stage.scale({ x: newScale, y: newScale });
    stage.position({ x: cx - mp.x * newScale, y: cy - mp.y * newScale });
    setZoom(Math.round(newScale * 100));
    stage.batchDraw();
  }, []);

  const editingDiagram = editing ? present.diagrams.find(d => d.id === editing.diagramId) : null;

  const openEditorForHit = useCallback((hit: HitResultWithDiagram) => {
    const stage = stageRef.current;
    const el = containerRef.current;
    if (!stage || !el) return;
    const diagramId = hit.diagramId;
    const diagram = present.diagrams.find(d => d.id === diagramId);
    const lay = layouts.find(l => l.diagramId === diagramId);
    if (!diagram || !lay) return;
    const containerW = el.clientWidth;
    if (hit.type === 'problem') {
      const p = stageToContainer(stage, lay.ox + lay.HEAD_X, lay.oy + lay.SY + lay.CR + 10);
      setEditing({ type: 'problem', diagramId, value: diagram.problem, x: p.x, y: p.y, containerW });
    } else if (hit.type === 'category') {
      const cat = diagram.categories.find(c => c.id === hit.catId);
      const lCat = lay.cats.find(c => c.id === hit.catId);
      if (!cat || !lCat) return;
      const p = stageToContainer(stage, lay.ox + lCat.cx, lay.oy + lCat.bcy + (lCat.up ? 24 : -24));
      setEditing({ type: 'category', id: hit.catId, diagramId, value: cat.name, x: p.x - 60, y: p.y, above: !lCat.up, containerW });
    } else if (hit.type === 'cause') {
      const cat = diagram.categories.find(c => c.id === hit.catId);
      const cause = cat?.causes.find(c => c.id === hit.causeId);
      if (!cause) return;
      const p = stageToContainer(stage, lay.ox + hit.x, lay.oy + hit.y + 15);
      setEditing({ type: 'cause', id: hit.causeId, catId: hit.catId, diagramId, value: cause.text, x: p.x - 20, y: p.y, containerW });
    }
  }, [present, layouts]);

  return (
    <div className="app">
      <Toolbar
        dispatch={dispatch}
        canUndo={canUndo}
        canRedo={canRedo}
        activeDiagramId={activeDiagramId}
        layouts={allLayouts}
        present={present}
        theme={theme}
        themeMode={themeMode}
        cycleTheme={cycleTheme}
        exportOpen={exportOpen}
        setExportOpen={setExportOpen}
      />

      {present.diagrams.length > 0 && (
        <div className="tabbar">
          {present.diagrams.map(d => (
            <button
              key={d.id}
              className={`tab${d.id === activeDiagramId ? ' active' : ''}`}
              onClick={() => setActiveDiagramId(d.id)}
            >
              {d.problem || 'Untitled'}
              {present.diagrams.length > 1 && (
                <span
                  className="tab-close"
                  onClick={e => { e.stopPropagation(); dispatch({ type: 'REMOVE_DIAGRAM', diagramId: d.id }); }}
                >&#x2715;</span>
              )}
            </button>
          ))}
          <button className="tab-add" onClick={() => dispatch({ type: 'ADD_DIAGRAM' })} title="New fishbone">+</button>
        </div>
      )}

      <div style={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0 }}>
        <div className="canvas-wrap" ref={containerRef} />
        {present.diagrams.length === 0 && (
          <Welcome dispatch={dispatch} onImport={() => importRef.current?.click()} />
        )}
        {editing && editingDiagram && (
          <EditorPopup
            editing={editing}
            diagram={editingDiagram}
            dispatch={dispatch}
            onClose={() => setEditing(null)}
            onSwitchCause={handleSwitchCause}
          />
        )}
        {ctxMenu && (
          <ContextMenu
            menu={ctxMenu}
            diagrams={present.diagrams}
            dispatch={dispatch}
            onClose={() => setCtxMenu(null)}
            onEdit={() => openEditorForHit(ctxMenu.hit)}
          />
        )}
      </div>

      <StatusBar diagrams={present.diagrams} zoom={zoom} zoomBy={zoomBy} fitView={fitView} />
      <input ref={importRef} type="file" accept=".json" style={{ display: 'none' }} onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        await handleImportJSON(file, dispatch);
        e.target.value = '';
      }} />
    </div>
  );
}
