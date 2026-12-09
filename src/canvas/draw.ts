import Konva from 'konva';
import { FONT, MOD } from '../constants';
import { computeExportBounds } from '../layout/compute';
import type { Diagram, DiagramLayout, Theme } from '../types';

export interface CauseGroupRef {
  group: Konva.Group;
  oy: number;
  ox: number;
}

export interface CatGroupRef {
  group: Konva.Group;
  ox: number;
  oy: number;
}

export function drawDiagram(
  stage: Konva.Stage,
  layouts: DiagramLayout[],
  diagrams: Diagram[],
  theme: Theme,
  causeGroupsRef: React.MutableRefObject<Record<number, CauseGroupRef>>,
  diagramGroupsRef: React.MutableRefObject<Record<number, Konva.Group>> | null,
  activeDiagramId: number | null,
  catGroupsRef?: React.MutableRefObject<Record<number, CatGroupRef>> | null,
) {
  const layer = stage.findOne('Layer') || new Konva.Layer({ listening: false });
  layer.destroyChildren();
  causeGroupsRef.current = {};
  if (diagramGroupsRef) diagramGroupsRef.current = {};
  if (catGroupsRef) catGroupsRef.current = {};
  const NL = false;

  const bounds = computeExportBounds(layouts);
  layer.add(new Konva.Rect({ x: bounds.x - 1000, y: bounds.y - 1000, width: bounds.w + 2000, height: bounds.h + 2000, fill: theme.bg, listening: NL }));

  layouts.forEach((layout, idx) => {
    const state = diagrams[idx];
    const dg = new Konva.Group({ x: layout.ox, y: layout.oy });
    const { W, H, SY, TAIL, HEAD_X, CR, divX, cats } = layout;

    if (layouts.length > 1 && layout.diagramId === activeDiagramId) {
      dg.add(new Konva.Rect({ x: -4, y: -4, width: W + 8, height: H + 8, stroke: theme.accent, strokeWidth: 2, dash: [10, 5], cornerRadius: 8, listening: NL }));
    }
    if (layouts.length > 1) {
      dg.add(new Konva.Text({ x: 12, y: -18, text: 'Fishbone ' + (idx + 1), fontSize: 10, fontFamily: FONT, fontStyle: 'bold', fill: theme.fg3, listening: NL }));
    }

    dg.add(new Konva.Text({ x: 0, y: 8, width: divX, text: 'ROOT CAUSES', fontSize: 11, fontFamily: FONT, fontStyle: 'bold', fill: theme.fg3, align: 'center', letterSpacing: 2, listening: NL }));
    dg.add(new Konva.Text({ x: divX, y: 8, width: W - divX, text: 'PRIMARY CAUSE', fontSize: 11, fontFamily: FONT, fontStyle: 'bold', fill: theme.fg3, align: 'center', letterSpacing: 2, listening: NL }));
    dg.add(new Konva.Line({ points: [divX, 28, divX, H - 10], stroke: theme.border, strokeWidth: 1, dash: [6, 4], listening: NL }));

    dg.add(new Konva.Line({ points: [TAIL + 8, SY, TAIL - 28, SY - 32, TAIL - 2, SY, TAIL - 28, SY + 32], fill: theme.str, closed: true, listening: NL }));
    dg.add(new Konva.Arrow({ points: [TAIL + 5, SY, HEAD_X - CR, SY], pointerLength: 20, pointerWidth: 14, fill: theme.str, stroke: theme.str, strokeWidth: 7, lineCap: 'round', listening: NL }));

    dg.add(new Konva.Circle({ x: HEAD_X, y: SY, radius: CR, fill: theme.str, listening: NL }));
    const probWords = (state.problem || 'Problem').split(' ');
    const probLines: string[] = []; let cur = '';
    for (const w of probWords) { const t = cur ? cur + ' ' + w : w; if (t.length * 8 > CR * 1.5 && cur) { probLines.push(cur); cur = w; } else cur = t; }
    if (cur) probLines.push(cur);
    probLines.forEach((ln, i) => {
      dg.add(new Konva.Text({ x: HEAD_X - CR, y: SY + (i - (probLines.length - 1) / 2) * 18 - 7, text: ln, fontSize: 14, fontFamily: FONT, fontStyle: 'bold', fill: theme.onStr, align: 'center', width: CR * 2, listening: NL }));
    });

    cats.forEach(cat => {
      const catGroup = new Konva.Group({ listening: NL });
      catGroup.add(new Konva.Arrow({ points: [cat.bsx, cat.bsy, cat.bex, cat.bey], pointerLength: 13, pointerWidth: 10, fill: theme.str, stroke: theme.str, strokeWidth: 3, lineCap: 'round', listening: NL }));
      catGroup.add(new Konva.Circle({ x: cat.bex, y: SY, radius: 5, fill: theme.str, listening: NL }));
      catGroup.add(new Konva.Rect({ x: cat.cx - cat.bw / 2, y: cat.bcy - 18, width: cat.bw, height: 36, cornerRadius: 18, fill: theme.str, listening: NL }));
      catGroup.add(new Konva.Text({ x: cat.cx - cat.bw / 2, y: cat.bcy - 7, text: cat.name.toUpperCase(), fontSize: 13, fontFamily: FONT, fontStyle: 'bold', fill: theme.onStr, align: 'center', width: cat.bw, letterSpacing: 0.6, listening: NL }));
      if (catGroupsRef) catGroupsRef.current[cat.id] = { group: catGroup, ox: layout.ox, oy: layout.oy };

      cat.causes.forEach(cause => {
        const mc = MOD[cause.modifiability].color(theme);
        const isCritRoot = cause.id === state.criticalRootCauseId;
        const cg = new Konva.Group({ x: cause.startX, y: cause.cy });

        if (cause.highImpact) {
          const arrowLen = cause.endX - cause.startX;
          const textW = cause.text.length * 7 + 8;
          const totalLeft = -textW;
          const totalRight = arrowLen;
          const ecx = (totalLeft + totalRight) / 2;
          const rx = (totalRight - totalLeft) / 2 + 10;
          cg.add(new Konva.Ellipse({ x: ecx, y: 0, radiusX: rx, radiusY: 16, stroke: theme.hard, strokeWidth: 2, listening: NL }));
        }

        cg.add(new Konva.Arrow({ points: [0, 0, cause.endX - cause.startX, 0], pointerLength: 9, pointerWidth: 7, fill: mc, stroke: mc, strokeWidth: 2.2, lineCap: 'round', listening: NL }));
        const textNode = new Konva.Text({ text: cause.text, fontSize: 12, fontFamily: FONT, fontStyle: (cause.highImpact || isCritRoot) ? 'bold' : 'normal', fill: theme.fg2, y: -7, listening: NL });
        textNode.x(-8 - textNode.width());
        cg.add(textNode);

        if (isCritRoot) {
          const labelY = 20;
          const starText = new Konva.Text({ text: '★ critical root cause', fontSize: 9, fontFamily: FONT, fontStyle: 'bold', fill: theme.critical, y: labelY, listening: NL });
          starText.x(-8 - starText.width());
          cg.add(starText);
          const ax = starText.x() - 38;
          cg.add(new Konva.Arrow({ points: [ax, labelY + 5, ax + 28, labelY + 5], pointerLength: 9, pointerWidth: 8, fill: theme.hard, stroke: theme.hard, strokeWidth: 4, lineCap: 'round', listening: NL }));
        }
        causeGroupsRef.current[cause.id] = { group: cg, oy: layout.oy, ox: layout.ox };
        catGroup.add(cg);
      });

      if (cat.causes.length === 0) {
        catGroup.add(new Konva.Text({ text: '+ add cause', fontSize: 11, fontFamily: FONT, fontStyle: 'italic', fill: theme.fg3, x: cat.cx - 30, y: SY + (cat.up ? -40 : 30), listening: NL }));
      }
      dg.add(catGroup);
    });

    if (cats.length === 0) {
      dg.add(new Konva.Text({ text: 'Click "+ Category" to begin', fontSize: 13, fontFamily: FONT, fill: theme.fg3, x: W / 2 - 100, y: SY - 20, listening: NL }));
    }

    if (diagramGroupsRef) diagramGroupsRef.current[layout.diagramId] = dg;
    layer.add(dg);
  });

  if (!stage.findOne('Layer')) stage.add(layer);
  layer.batchDraw();
}
