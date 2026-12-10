export interface Cause {
  id: number;
  text: string;
  modifiability: 'easy' | 'partial' | 'hard';
  highImpact: boolean;
}

export interface Category {
  id: number;
  name: string;
  side: 'top' | 'bottom';
  causes: Cause[];
}

export interface Diagram {
  id: number;
  ox: number;
  oy: number;
  problem: string;
  effect?: string;
  criticalRootCauseId: number | null;
  categories: Category[];
}

export interface AppState {
  diagrams: Diagram[];
}

export interface UndoState {
  past: AppState[];
  present: AppState;
  future: AppState[];
}

export interface CauseLayout extends Cause {
  catId: number;
  cy: number;
  endX: number;
  startX: number;
}

export interface CategoryLayout extends Category {
  cx: number;
  bcy: number;
  bw: number;
  bsx: number;
  bsy: number;
  bex: number;
  bey: number;
  ba: number;
  up: boolean;
  sideIndex: number;
  causes: CauseLayout[];
}

export interface DiagramLayout {
  W: number;
  H: number;
  SY: number;
  TAIL: number;
  SP_S: number;
  SP_E: number;
  HEAD_X: number;
  CR: number;
  divX: number;
  cats: CategoryLayout[];
  CL: number;
  topCount: number;
  botCount: number;
  diagramId: number;
  ox: number;
  oy: number;
  EFX: number;
  EFY: number;
  EFW: number;
  EFH: number;
}

export interface ExportBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Theme {
  bg: string;
  surface: string;
  fg: string;
  fg2: string;
  fg3: string;
  border: string;
  str: string;
  strFill: string;
  onStr: string;
  easy: string;
  partial: string;
  hard: string;
  critical: string;
  accent: string;
}

export type HitResult = {
  type: 'problem';
} | {
  type: 'effect';
} | {
  type: 'category';
  catId: number;
  x: number;
  y: number;
} | {
  type: 'cause';
  causeId: number;
  catId: number;
  x: number;
  y: number;
} | {
  type: 'backbone';
};

export type HitResultWithDiagram = HitResult & { diagramId: number };

export interface EditingState {
  type: 'problem' | 'effect' | 'category' | 'cause';
  diagramId: number;
  id?: number;
  catId?: number;
  value: string;
  x: number;
  y: number;
  above?: boolean;
  containerW: number;
}

export interface DropTarget {
  catId: number;
  index: number;
}

export type DiagramAction =
  | { type: 'SET_PROBLEM'; diagramId: number; v: string }
  | { type: 'SET_EFFECT'; diagramId: number; v: string }
  | { type: 'ADD_CAT'; diagramId: number }
  | { type: 'REMOVE_CAT'; diagramId: number; id: number }
  | { type: 'RENAME_CAT'; diagramId: number; id: number; v: string }
  | { type: 'ADD_CAUSE'; diagramId: number; catId: number }
  | { type: 'REMOVE_CAUSE'; diagramId: number; catId: number; causeId: number }
  | { type: 'SET_TEXT'; diagramId: number; catId: number; causeId: number; v: string }
  | { type: 'SET_MOD'; diagramId: number; catId: number; causeId: number; v: Cause['modifiability'] }
  | { type: 'TOGGLE_HIGH_IMPACT'; diagramId: number; catId: number; causeId: number }
  | { type: 'SET_CRITICAL_ROOT'; diagramId: number; causeId: number }
  | { type: 'MOVE_CAT'; diagramId: number; catId: number; direction: number }
  | { type: 'FLIP_CAT_SIDE'; diagramId: number; catId: number }
  | { type: 'REORDER_CAT'; diagramId: number; catId: number; toSide: 'top' | 'bottom'; toIndex: number }
  | { type: 'MOVE_CAUSE'; diagramId: number; causeId: number; fromCatId: number; toCatId: number; toIndex: number }
  | { type: 'ADD_DIAGRAM' }
  | { type: 'REMOVE_DIAGRAM'; diagramId: number }
  | { type: 'MOVE_DIAGRAM'; diagramId: number; ox: number; oy: number }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'LOAD'; state: AppState };
