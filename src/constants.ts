import type { Theme } from './types';

export const FONT = "'Inter', system-ui, sans-serif";
export const FONT_HEADING = "'Space Grotesk', 'Inter', system-ui, sans-serif";

export const MOD: Record<string, { label: string; color: (t: Theme) => string }> = {
  easy:    { label: 'Easy',    color: t => t.easy },
  partial: { label: 'Partial', color: t => t.partial },
  hard:    { label: 'Hard',    color: t => t.hard },
};

let _id = 100;
export const nid = (): number => ++_id;
export const setIdCounter = (val: number): void => { _id = val; };
export const getIdCounter = (): number => _id;
