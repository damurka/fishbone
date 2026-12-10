import Konva from 'konva';
import { FONT, FONT_HEADING, MOD } from '../constants';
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
    const { W, H, SY, TAIL, HEAD_X, CR, divX, cats, EFX, EFY, EFW, EFH } = layout;

    if (layouts.length > 1 && layout.diagramId === activeDiagramId) {
      dg.add(new Konva.Rect({ x: -4, y: -4, width: W + 8, height: H + 8, stroke: theme.accent, strokeWidth: 1.5, dash: [8, 4], cornerRadius: 10, listening: NL }));
    }
    if (layouts.length > 1) {
      dg.add(new Konva.Text({ x: 12, y: -20, text: 'Fishbone ' + (idx + 1), fontSize: 10, fontFamily: FONT_HEADING, fontStyle: 'bold', fill: theme.fg3, listening: NL }));
    }

    dg.add(new Konva.Text({ x: 0, y: 8, width: divX, text: 'ROOT CAUSES', fontSize: 10, fontFamily: FONT_HEADING, fontStyle: 'bold', fill: theme.fg3, align: 'center', letterSpacing: 2.5, listening: NL }));
    dg.add(new Konva.Text({ x: divX, y: 8, width: W - divX, text: 'PRIMARY CAUSE', fontSize: 10, fontFamily: FONT_HEADING, fontStyle: 'bold', fill: theme.fg3, align: 'center', letterSpacing: 2.5, listening: NL }));
    dg.add(new Konva.Line({ points: [divX, 28, divX, H - 10], stroke: theme.fg3, strokeWidth: 1, dash: [6, 4], listening: NL }));

    dg.add(new Konva.Line({ points: [TAIL + 8, SY, TAIL - 28, SY - 32, TAIL - 2, SY, TAIL - 28, SY + 32], fill: theme.strFill, closed: true, listening: NL }));
    dg.add(new Konva.Arrow({ points: [TAIL + 5, SY, HEAD_X - CR, SY], pointerLength: 20, pointerWidth: 14, fill: theme.strFill, stroke: theme.strFill, strokeWidth: 7, lineCap: 'round', listening: NL }));

    dg.add(new Konva.Circle({ x: HEAD_X, y: SY, radius: CR, fill: theme.strFill, listening: NL }));
    dg.add(new Konva.Circle({ x: HEAD_X, y: SY, radius: CR + 3, stroke: theme.accent, strokeWidth: 2.5, fill: undefined as unknown as string, listening: NL }));
    const probWords = (state.problem || 'Primary Cause').split(' ');
    const probLines: string[] = []; let cur = '';
    for (const w of probWords) { const t = cur ? cur + ' ' + w : w; if (t.length * 8 > CR * 1.5 && cur) { probLines.push(cur); cur = w; } else cur = t; }
    if (cur) probLines.push(cur);
    probLines.forEach((ln, i) => {
      dg.add(new Konva.Text({ x: HEAD_X - CR, y: SY + (i - (probLines.length - 1) / 2) * 18 - 7, text: ln, fontSize: 14, fontFamily: FONT_HEADING, fontStyle: 'bold', fill: theme.onStr, align: 'center', width: CR * 2, listening: NL }));
    });

    dg.add(new Konva.Arrow({ points: [HEAD_X + CR + 3, SY, EFX - 2, SY], pointerLength: 8, pointerWidth: 6, fill: theme.accent, stroke: theme.accent, strokeWidth: 2, dash: [4, 3], listening: NL }));
    dg.add(new Konva.Rect({ x: EFX, y: EFY, width: EFW, height: EFH, fill: theme.surface, stroke: theme.accent, strokeWidth: 2, cornerRadius: 8, listening: NL }));
    dg.add(new Konva.Text({ x: EFX, y: EFY - 16, text: 'PROBLEM', fontSize: 9, fontFamily: FONT_HEADING, fontStyle: 'bold', fill: theme.fg3, letterSpacing: 1.8, width: EFW, align: 'center', listening: NL }));
    const effectText = state.effect || 'Click to define problem';
    const efStyle = state.effect ? 'bold' : 'italic';
    const efFill = state.effect ? theme.fg : theme.fg3;
    dg.add(new Konva.Text({ x: EFX + 10, y: EFY + 8, text: effectText, fontSize: 13, fontFamily: FONT_HEADING, fontStyle: efStyle, fill: efFill, width: EFW - 20, height: EFH - 16, align: 'center', verticalAlign: 'middle', listening: NL }));

    cats.forEach(cat => {
      const catGroup = new Konva.Group({ listening: NL });
      catGroup.add(new Konva.Arrow({ points: [cat.bsx, cat.bsy, cat.bex, cat.bey], pointerLength: 13, pointerWidth: 10, fill: theme.strFill, stroke: theme.strFill, strokeWidth: 3, lineCap: 'round', listening: NL }));
      catGroup.add(new Konva.Circle({ x: cat.bex, y: SY, radius: 5, fill: theme.strFill, listening: NL }));
      catGroup.add(new Konva.Rect({ x: cat.cx - cat.bw / 2 - 2, y: cat.bcy - 18, width: cat.bw + 4, height: 36, cornerRadius: 18, stroke: theme.str, strokeWidth: 2, fill: theme.surface, listening: NL }));
      catGroup.add(new Konva.Text({ x: cat.cx - cat.bw / 2, y: cat.bcy - 7, text: cat.name.toUpperCase(), fontSize: 12, fontFamily: FONT_HEADING, fontStyle: 'bold', fill: theme.str, align: 'center', width: cat.bw, letterSpacing: 0.8, listening: NL }));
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
          textNode.fill(theme.critical);
          const tw = textNode.width();
          const tx = textNode.x();
          cg.add(new Konva.Rect({ x: tx - 3, y: -9, width: tw + 6, height: 18, fill: theme.critical, opacity: 0.12, cornerRadius: 3, listening: NL }));
          cg.add(new Konva.Rect({ x: tx - 5, y: -9, width: 3, height: 18, fill: theme.critical, cornerRadius: 1, listening: NL }));
          const starText = new Konva.Text({ text: '★', fontSize: 13, fontFamily: FONT, fill: theme.critical, listening: NL });
          starText.x(tx - 6 - starText.width());
          starText.y(-7);
          cg.add(starText);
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
