import type { CategoryLayout, CauseLayout, Diagram, DiagramLayout, ExportBounds, AppState } from '../types';

const LEAN = 25 * Math.PI / 180;

export function computeLayout(diagram: Diagram): Omit<DiagramLayout, 'diagramId' | 'ox' | 'oy'> {
  const catsWithSide = diagram.categories.map((cat, i) => ({
    ...cat,
    side: cat.side || (i % 2 === 0 ? 'top' as const : 'bottom' as const),
  }));
  const topCats = catsWithSide.filter(c => c.side === 'top');
  const botCats = catsWithSide.filter(c => c.side === 'bottom');
  const maxTopCauses = topCats.reduce((m, c) => Math.max(m, c.causes.length), 0);
  const maxBotCauses = botCats.reduce((m, c) => Math.max(m, c.causes.length), 0);
  const MIN_CAUSE_SPACING = 40;
  const minHalfTop = Math.max(300, maxTopCauses * MIN_CAUSE_SPACING + 120);
  const minHalfBot = Math.max(300, maxBotCauses * MIN_CAUSE_SPACING + 120);
  const H = Math.max(700, (minHalfTop + minHalfBot));
  const maxPerSide = Math.max(topCats.length, botCats.length, 1);
  const EFW = 160, EFH = 60;
  const W = Math.max(1400, maxPerSide * 340 + 580);
  const SY = H / 2;
  const TAIL = 55, CR = 58;
  const HEAD_X = W - EFW - 80;
  const SP_S = TAIL + 5, SP_E = HEAD_X - CR - 15;
  const divX = SP_E + 10;
  const AREA_L = TAIL + 60, AREA_W = SP_E - AREA_L - 40;
  const TOP = 52, BOT = H - 52, BH = 36, CL = 130;
  const CAUSE_STOP = 20;

  function layoutSide(sideCats: typeof catsWithSide, up: boolean): CategoryLayout[] {
    const n = sideCats.length;
    return sideCats.map((cat, pi) => {
      const cx = AREA_L + (pi + 0.5) * AREA_W / Math.max(n, 1);
      const bcy = up ? TOP : BOT;
      const bsy = up ? bcy + BH / 2 + 6 : bcy - BH / 2 - 6;
      const bey = SY;
      const vd = Math.abs(bey - bsy);
      const lean = vd * Math.tan(LEAN);
      const bsx = cx, bex = cx + lean;
      const ba = Math.atan2(bey - bsy, bex - bsx);
      const bw = Math.max(cat.name.length * 9.5 + 36, 100);
      const nc = cat.causes.length;
      const margin = Math.min(30, vd * 0.1);
      const usableVd = vd - CAUSE_STOP;
      const causes: CauseLayout[] = cat.causes.map((cause, j) => {
        const frac = nc === 1 ? 0.45 : (margin + j * (usableVd - 2 * margin) / Math.max(nc - 1, 1)) / vd;
        const cy = bsy + frac * (bey - bsy);
        const boneX = bsx + frac * (bex - bsx);
        return { ...cause, catId: cat.id, cy, endX: boneX, startX: boneX - CL };
      });
      return { ...cat, cx, bcy, bw, bsx, bsy, bex, bey, ba, up, sideIndex: pi, causes };
    });
  }

  const cats = [...layoutSide(topCats, true), ...layoutSide(botCats, false)];
  const EFX = HEAD_X + CR + 30;
  const EFY = SY - EFH / 2;
  return { W, H, SY, TAIL, SP_S, SP_E, HEAD_X, CR, divX, cats, CL, topCount: topCats.length, botCount: botCats.length, EFX, EFY, EFW, EFH };
}

export function computeAllLayouts(state: AppState): DiagramLayout[] {
  return state.diagrams.map(d => {
    const lay = computeLayout(d);
    return { ...lay, diagramId: d.id, ox: d.ox || 0, oy: d.oy || 0 };
  });
}

export function computeExportBounds(layouts: DiagramLayout[]): ExportBounds {
  if (layouts.length === 0) return { x: 0, y: 0, w: 1200, h: 700 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const l of layouts) {
    minX = Math.min(minX, l.ox); minY = Math.min(minY, l.oy);
    maxX = Math.max(maxX, l.ox + l.W); maxY = Math.max(maxY, l.oy + l.H);
  }
  return { x: minX - 20, y: minY - 20, w: maxX - minX + 40, h: maxY - minY + 40 };
}
