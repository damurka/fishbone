import { nid } from '../constants';
import type { AppState, Category, Diagram, DiagramAction, UndoState } from '../types';

const TEMPLATE_CATS = (): Category[] => [
  { id: nid(), name: 'Category 1', side: 'top', causes: [] },
  { id: nid(), name: 'Category 2', side: 'bottom', causes: [] },
];

type InnerAction = Exclude<DiagramAction, { type: 'ADD_DIAGRAM' | 'REMOVE_DIAGRAM' | 'MOVE_DIAGRAM' | 'UNDO' | 'REDO' | 'LOAD' }>;

function diagramReducer(state: Diagram, a: InnerAction): Diagram {
  switch (a.type) {
    case 'SET_PROBLEM': return { ...state, problem: a.v };
    case 'SET_EFFECT': return { ...state, effect: a.v };
    case 'ADD_CAT': {
      const topCount = state.categories.filter(c => c.side === 'top').length;
      const botCount = state.categories.filter(c => c.side === 'bottom').length;
      const side: 'top' | 'bottom' = topCount <= botCount ? 'top' : 'bottom';
      return { ...state, categories: [...state.categories, { id: nid(), name: 'New Category', side, causes: [] }] };
    }
    case 'REMOVE_CAT': {
      const removedCat = state.categories.find(c => c.id === a.id);
      const removedIds = removedCat ? removedCat.causes.map(x => x.id) : [];
      const nextRootId = removedIds.includes(state.criticalRootCauseId!) ? null : state.criticalRootCauseId;
      return { ...state, criticalRootCauseId: nextRootId, categories: state.categories.filter(c => c.id !== a.id) };
    }
    case 'RENAME_CAT': return { ...state, categories: state.categories.map(c => c.id === a.id ? { ...c, name: a.v } : c) };
    case 'ADD_CAUSE': return { ...state, categories: state.categories.map(c => c.id === a.catId ? { ...c, causes: [...c.causes, { id: nid(), text: 'New cause', modifiability: 'easy', highImpact: false }] } : c) };
    case 'REMOVE_CAUSE': return { ...state, criticalRootCauseId: state.criticalRootCauseId === a.causeId ? null : state.criticalRootCauseId, categories: state.categories.map(c => c.id === a.catId ? { ...c, causes: c.causes.filter(x => x.id !== a.causeId) } : c) };
    case 'SET_TEXT': return { ...state, categories: state.categories.map(c => c.id === a.catId ? { ...c, causes: c.causes.map(x => x.id === a.causeId ? { ...x, text: a.v } : x) } : c) };
    case 'SET_MOD': return { ...state, categories: state.categories.map(c => c.id === a.catId ? { ...c, causes: c.causes.map(x => x.id === a.causeId ? { ...x, modifiability: a.v } : x) } : c) };
    case 'TOGGLE_HIGH_IMPACT': {
      const tCat = state.categories.find(c => c.id === a.catId);
      const tCause = tCat?.causes.find(x => x.id === a.causeId);
      if (!tCause) return state;
      const willBeHigh = !tCause.highImpact;
      const nextRoot = !willBeHigh && state.criticalRootCauseId === a.causeId ? null : state.criticalRootCauseId;
      return { ...state, criticalRootCauseId: nextRoot, categories: state.categories.map(c => c.id === a.catId ? { ...c, causes: c.causes.map(x => x.id === a.causeId ? { ...x, highImpact: willBeHigh } : x) } : c) };
    }
    case 'SET_CRITICAL_ROOT':
      return { ...state, criticalRootCauseId: state.criticalRootCauseId === a.causeId ? null : a.causeId };
    case 'MOVE_CAT': {
      const { catId, direction } = a;
      const withSides = state.categories.map((c, i) => ({ ...c, side: c.side || (i % 2 === 0 ? 'top' : 'bottom') as const }));
      const cat = withSides.find(c => c.id === catId);
      if (!cat) return state;
      const side = cat.side;
      const sameSide = withSides.filter(c => c.side === side);
      const sideIdx = sameSide.findIndex(c => c.id === catId);
      const newSideIdx = sideIdx + direction;
      if (newSideIdx < 0 || newSideIdx >= sameSide.length) return state;
      const swap = sameSide[newSideIdx];
      const cats = state.categories.map(c => {
        if (c.id === catId) return swap;
        if (c.id === swap.id) return cat;
        return c;
      });
      return { ...state, categories: cats };
    }
    case 'FLIP_CAT_SIDE': {
      const withSides = state.categories.map((c, i) => ({ ...c, side: c.side || (i % 2 === 0 ? 'top' : 'bottom') as const }));
      const cat = withSides.find(c => c.id === a.catId);
      if (!cat) return state;
      const newSide: 'top' | 'bottom' = cat.side === 'top' ? 'bottom' : 'top';
      return { ...state, categories: withSides.map(c => c.id === a.catId ? { ...c, side: newSide } : c) };
    }
    case 'REORDER_CAT': {
      const { catId, toSide, toIndex } = a;
      const withSides = state.categories.map((c, i) => ({ ...c, side: c.side || (i % 2 === 0 ? 'top' : 'bottom') as const }));
      const cat = withSides.find(c => c.id === catId);
      if (!cat) return state;
      const others = withSides.filter(c => c.id !== catId);
      const updated = { ...cat, side: toSide };
      const sameSide = others.filter(c => c.side === toSide);
      const idx = Math.max(0, Math.min(toIndex, sameSide.length));
      const result: Category[] = [];
      let placed = false, si = 0;
      for (const c of others) {
        if (c.side === toSide) {
          if (si === idx && !placed) { result.push(updated); placed = true; }
          result.push(c);
          si++;
        } else {
          result.push(c);
        }
      }
      if (!placed) result.push(updated);
      return { ...state, categories: result };
    }
    case 'MOVE_CAUSE': {
      const { causeId, fromCatId, toCatId, toIndex } = a;
      let cause = state.categories.find(c => c.id === fromCatId)?.causes.find(x => x.id === causeId);
      if (!cause) return state;
      const stripped = state.categories.map(c =>
        c.id === fromCatId ? { ...c, causes: c.causes.filter(x => x.id !== causeId) } : c
      );
      return {
        ...state, categories: stripped.map(c => {
          if (c.id === toCatId) {
            const arr = [...c.causes];
            arr.splice(Math.min(toIndex, arr.length), 0, cause!);
            return { ...c, causes: arr };
          }
          return c;
        }),
      };
    }
    default: return state;
  }
}

function reducer(state: AppState, a: DiagramAction): AppState {
  switch (a.type) {
    case 'ADD_DIAGRAM': {
      let maxBottom = 0;
      for (const d of state.diagrams) maxBottom = Math.max(maxBottom, (d.oy || 0) + 700);
      const oy = state.diagrams.length > 0 ? maxBottom + 80 : 0;
      return { ...state, diagrams: [...state.diagrams, { id: nid(), ox: 0, oy, problem: 'Primary Cause', criticalRootCauseId: null, categories: TEMPLATE_CATS() }] };
    }
    case 'REMOVE_DIAGRAM':
      return { ...state, diagrams: state.diagrams.filter(d => d.id !== a.diagramId) };
    case 'MOVE_DIAGRAM':
      return { ...state, diagrams: state.diagrams.map(d => d.id === a.diagramId ? { ...d, ox: a.ox, oy: a.oy } : d) };
    case 'UNDO':
    case 'REDO':
    case 'LOAD':
      return state;
    default:
      return { ...state, diagrams: state.diagrams.map(d => d.id === (a as { diagramId: number }).diagramId ? diagramReducer(d, a as InnerAction) : d) };
  }
}

export function undoReducer(st: UndoState, a: DiagramAction): UndoState {
  if (a.type === 'UNDO') return st.past.length ? { past: st.past.slice(0, -1), present: st.past.at(-1)!, future: [st.present, ...st.future] } : st;
  if (a.type === 'REDO') return st.future.length ? { past: [...st.past, st.present], present: st.future[0], future: st.future.slice(1) } : st;
  if (a.type === 'LOAD') return { past: [], present: a.state, future: [] };
  const next = reducer(st.present, a);
  return next === st.present ? st : { past: [...st.past.slice(-29), st.present], present: next, future: [] };
}
