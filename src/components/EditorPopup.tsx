import { useState, useEffect, useRef } from 'react';
import { MOD } from '../constants';
import { getTheme } from '../themes';
import type { Diagram, DiagramAction, EditingState } from '../types';

interface Props {
  editing: EditingState;
  diagram: Diagram;
  dispatch: React.Dispatch<DiagramAction>;
  onClose: () => void;
  onSwitchCause: (causeId: number, catId: number) => void;
}

export default function EditorPopup({ editing, diagram, dispatch, onClose, onSwitchCause }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');

  useEffect(() => {
    if (!editing) return;
    setValue(editing.value || '');
    setTimeout(() => { inputRef.current?.focus(); inputRef.current?.select(); }, 40);
  }, [editing]);

  if (!editing || !diagram) return null;

  const commit = () => {
    const v = value.trim();
    if (!v) { onClose(); return; }
    if (editing.type === 'problem') dispatch({ type: 'SET_PROBLEM', diagramId: editing.diagramId, v });
    else if (editing.type === 'effect') dispatch({ type: 'SET_EFFECT', diagramId: editing.diagramId, v });
    else if (editing.type === 'category') dispatch({ type: 'RENAME_CAT', diagramId: editing.diagramId, id: editing.id!, v });
    else if (editing.type === 'cause') dispatch({ type: 'SET_TEXT', diagramId: editing.diagramId, catId: editing.catId!, causeId: editing.id!, v });
    onClose();
  };

  const cause = editing.type === 'cause'
    ? diagram.categories.find(c => c.id === editing.catId)?.causes.find(c => c.id === editing.id) : null;

  const cat = editing.type === 'category'
    ? diagram.categories.find(c => c.id === editing.id) : null;

  const style: React.CSSProperties = {
    left: Math.max(8, Math.min(editing.x, (editing.containerW || 800) - 230)),
    top: editing.above ? undefined : editing.y,
    bottom: editing.above ? `calc(100% - ${editing.y}px)` : undefined,
  };

  return (
    <>
      <div className="editor-backdrop" onClick={commit} />
      <div className="editor-popup" style={style} onClick={e => e.stopPropagation()}>
        <input ref={inputRef} className="editor-input" value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') onClose(); }} />

        {editing.type === 'problem' && (
          <button className="del-link" onClick={() => { dispatch({ type: 'REMOVE_DIAGRAM', diagramId: editing.diagramId }); onClose(); }}>Delete fishbone</button>
        )}

        {editing.type === 'cause' && cause && (
          <>
            <div className="editor-opts">
              {Object.entries(MOD).map(([k, m]) => (
                <button key={k} className={'mod-pill' + (cause.modifiability === k ? ' active' : '')}
                  style={cause.modifiability === k ? { background: m.color(getTheme()), borderColor: m.color(getTheme()) } : {}}
                  onClick={() => dispatch({ type: 'SET_MOD', diagramId: editing.diagramId, catId: editing.catId!, causeId: editing.id!, v: k as 'easy' | 'partial' | 'hard' })}>
                  {m.label}
                </button>
              ))}
            </div>
            <div className="editor-opts">
              <button className={'impact-btn' + (cause.highImpact ? ' active' : '')}
                onClick={() => dispatch({ type: 'TOGGLE_HIGH_IMPACT', diagramId: editing.diagramId, catId: editing.catId!, causeId: editing.id! })}>
                &#x2B2D; High Impact
              </button>
              {cause.highImpact && (
                <button className={'root-btn' + (diagram.criticalRootCauseId === editing.id ? ' active' : '')}
                  onClick={() => dispatch({ type: 'SET_CRITICAL_ROOT', diagramId: editing.diagramId, causeId: editing.id! })}>
                  &#x2605; Critical Root
                </button>
              )}
            </div>
            <button className="del-link" onClick={() => { dispatch({ type: 'REMOVE_CAUSE', diagramId: editing.diagramId, catId: editing.catId!, causeId: editing.id! }); onClose(); }}>Delete cause</button>
          </>
        )}

        {editing.type === 'category' && cat && (
          <>
            <div className="popup-divider" />
            <div className="cat-move-row">
              {(() => {
                const side = cat.side || 'top';
                const sameSide = diagram.categories.filter(c => (c.side || 'top') === side);
                const sideIdx = sameSide.findIndex(c => c.id === cat.id);
                return <>
                  <button className="cat-move-btn" disabled={sideIdx <= 0} onClick={e => { e.stopPropagation(); dispatch({ type: 'MOVE_CAT', diagramId: editing.diagramId, catId: editing.id!, direction: -1 }); onClose(); }}>{'◀'}</button>
                  <button className="cat-move-btn" onClick={e => { e.stopPropagation(); dispatch({ type: 'FLIP_CAT_SIDE', diagramId: editing.diagramId, catId: editing.id! }); onClose(); }}>{side === 'top' ? '↓ Bottom' : '↑ Top'}</button>
                  <span className="cat-move-label">{side === 'top' ? 'Top' : 'Bottom'} {sideIdx + 1}/{sameSide.length}</span>
                  <button className="cat-move-btn" disabled={sideIdx >= sameSide.length - 1} onClick={e => { e.stopPropagation(); dispatch({ type: 'MOVE_CAT', diagramId: editing.diagramId, catId: editing.id!, direction: 1 }); onClose(); }}>{'▶'}</button>
                </>;
              })()}
            </div>
            <div className="popup-divider" />
            <div className="cause-list">
              {cat.causes.map(c => (
                <div key={c.id} className="cause-item" onClick={() => onSwitchCause(c.id, cat.id)}>
                  <span className="cause-item-dot" style={{ background: MOD[c.modifiability].color(getTheme()) }} />
                  <span className="cause-item-text">{c.text}</span>
                  {c.highImpact && <span style={{ fontSize: 9, color: 'var(--hard)', fontWeight: 700 }}>&#x2B2D;</span>}
                  {diagram.criticalRootCauseId === c.id && <span className="cause-item-star">&#x2605;</span>}
                  <button className="cause-item-del" onClick={e => { e.stopPropagation(); dispatch({ type: 'REMOVE_CAUSE', diagramId: editing.diagramId, catId: cat.id, causeId: c.id }); }}>{'✕'}</button>
                </div>
              ))}
              {cat.causes.length === 0 && <span style={{ fontSize: 11, color: 'var(--fg3)', fontStyle: 'italic', padding: '4px 6px' }}>No causes yet</span>}
            </div>
            <div className="popup-actions">
              <button className="add-link" onClick={() => { dispatch({ type: 'ADD_CAUSE', diagramId: editing.diagramId, catId: cat.id }); }}>+ Add cause</button>
              <button className="del-link" onClick={() => { dispatch({ type: 'REMOVE_CAT', diagramId: editing.diagramId, id: cat.id }); onClose(); }}>Delete category</button>
            </div>
          </>
        )}
      </div>
    </>
  );
}
