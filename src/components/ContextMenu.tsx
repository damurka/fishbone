import { useEffect, useRef } from 'react';
import type { DiagramAction, HitResultWithDiagram, Diagram } from '../types';

export interface ContextMenuState {
  x: number;
  y: number;
  hit: HitResultWithDiagram;
}

interface Props {
  menu: ContextMenuState;
  diagrams: Diagram[];
  dispatch: React.Dispatch<DiagramAction>;
  onClose: () => void;
  onEdit: () => void;
}

export default function ContextMenu({ menu, diagrams, dispatch, onClose, onEdit }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    if (r.right > vw) el.style.left = Math.max(4, vw - r.width - 4) + 'px';
    if (r.bottom > vh) el.style.top = Math.max(4, vh - r.height - 4) + 'px';
  }, [menu]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('mousedown', h);
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('mousedown', h); window.removeEventListener('keydown', k); };
  }, [onClose]);

  const { hit } = menu;
  const diagram = diagrams.find(d => d.id === hit.diagramId);
  if (!diagram) return null;

  const items: JSX.Element[] = [];

  if (hit.type === 'problem') {
    items.push(
      <button key="edit" onClick={() => { onEdit(); onClose(); }}>
        <span className="ctx-icon">{'✎'}</span>
        <span className="ctx-label">Edit problem</span>
      </button>,
      <button key="add-cat" onClick={() => { dispatch({ type: 'ADD_CAT', diagramId: hit.diagramId }); onClose(); }}>
        <span className="ctx-icon">+</span>
        <span className="ctx-label">Add category</span>
      </button>,
      <div key="sep1" className="context-menu-sep" />,
      <button key="del" className="ctx-danger" onClick={() => { dispatch({ type: 'REMOVE_DIAGRAM', diagramId: hit.diagramId }); onClose(); }}>
        <span className="ctx-icon">{'✕'}</span>
        <span className="ctx-label">Delete fishbone</span>
      </button>,
    );
  } else if (hit.type === 'category') {
    items.push(
      <button key="edit" onClick={() => { onEdit(); onClose(); }}>
        <span className="ctx-icon">{'✎'}</span>
        <span className="ctx-label">Edit category</span>
      </button>,
      <button key="add-cause" onClick={() => { dispatch({ type: 'ADD_CAUSE', diagramId: hit.diagramId, catId: hit.catId }); onClose(); }}>
        <span className="ctx-icon">+</span>
        <span className="ctx-label">Add cause</span>
      </button>,
      <button key="flip" onClick={() => { dispatch({ type: 'FLIP_CAT_SIDE', diagramId: hit.diagramId, catId: hit.catId }); onClose(); }}>
        <span className="ctx-icon">{'↕'}</span>
        <span className="ctx-label">Flip side</span>
      </button>,
      <div key="sep1" className="context-menu-sep" />,
      <button key="del" className="ctx-danger" onClick={() => { dispatch({ type: 'REMOVE_CAT', diagramId: hit.diagramId, id: hit.catId }); onClose(); }}>
        <span className="ctx-icon">{'✕'}</span>
        <span className="ctx-label">Delete category</span>
      </button>,
    );
  } else if (hit.type === 'cause') {
    const cat = diagram.categories.find(c => c.id === hit.catId);
    const cause = cat?.causes.find(c => c.id === hit.causeId);
    items.push(
      <button key="edit" onClick={() => { onEdit(); onClose(); }}>
        <span className="ctx-icon">{'✎'}</span>
        <span className="ctx-label">Edit cause</span>
      </button>,
    );
    if (cause) {
      const nextMod = cause.modifiability === 'easy' ? 'partial' : cause.modifiability === 'partial' ? 'hard' : 'easy';
      items.push(
        <button key="cycle-mod" onClick={() => { dispatch({ type: 'SET_MOD', diagramId: hit.diagramId, catId: hit.catId, causeId: hit.causeId, v: nextMod }); onClose(); }}>
          <span className="ctx-icon">{'◔'}</span>
          <span className="ctx-label">Modifiability: {nextMod}</span>
        </button>,
        <button key="impact" onClick={() => { dispatch({ type: 'TOGGLE_HIGH_IMPACT', diagramId: hit.diagramId, catId: hit.catId, causeId: hit.causeId }); onClose(); }}>
          <span className="ctx-icon">{'⬡'}</span>
          <span className="ctx-label">{cause.highImpact ? 'Remove high impact' : 'Mark high impact'}</span>
        </button>,
      );
      if (cause.highImpact) {
        items.push(
          <button key="crit" onClick={() => { dispatch({ type: 'SET_CRITICAL_ROOT', diagramId: hit.diagramId, causeId: hit.causeId }); onClose(); }}>
            <span className="ctx-icon">{'★'}</span>
            <span className="ctx-label">{diagram.criticalRootCauseId === hit.causeId ? 'Unmark critical root' : 'Mark critical root'}</span>
          </button>,
        );
      }
    }
    items.push(
      <div key="sep1" className="context-menu-sep" />,
      <button key="del" className="ctx-danger" onClick={() => { dispatch({ type: 'REMOVE_CAUSE', diagramId: hit.diagramId, catId: hit.catId, causeId: hit.causeId }); onClose(); }}>
        <span className="ctx-icon">{'✕'}</span>
        <span className="ctx-label">Delete cause</span>
      </button>,
    );
  } else if (hit.type === 'backbone') {
    items.push(
      <button key="add-cat" onClick={() => { dispatch({ type: 'ADD_CAT', diagramId: hit.diagramId }); onClose(); }}>
        <span className="ctx-icon">+</span>
        <span className="ctx-label">Add category</span>
      </button>,
      <button key="add-diag" onClick={() => { dispatch({ type: 'ADD_DIAGRAM' }); onClose(); }}>
        <span className="ctx-icon">+</span>
        <span className="ctx-label">New fishbone</span>
      </button>,
    );
  }

  return (
    <div ref={ref} className="context-menu" style={{ left: menu.x, top: menu.y }}>
      {items}
    </div>
  );
}
