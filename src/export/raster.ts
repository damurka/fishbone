import Konva from 'konva';
import { FONT, MOD } from '../constants';
import { THEMES } from '../themes';
import { computeExportBounds } from '../layout/compute';
import { drawDiagram } from '../canvas/draw';
import type { Diagram, DiagramLayout, Theme } from '../types';

export function doExportRaster(layouts: DiagramLayout[], diagrams: Diagram[], format: 'png' | 'jpeg', toClipboard: boolean, theme?: Theme): void {
  const bounds = computeExportBounds(layouts);
  const legendH = 40;
  const scale = 3;
  const container = document.createElement('div');
  container.style.cssText = 'position:absolute;left:-9999px;top:-9999px';
  document.body.appendChild(container);
  const T = theme || THEMES.light;
  const tmpStage = new Konva.Stage({ container, width: bounds.w, height: bounds.h + legendH });
  const tmpCauseRef = { current: {} as Record<number, { group: Konva.Group; oy: number; ox: number }> };
  const shiftedLayouts = layouts.map(l => ({ ...l, ox: l.ox - bounds.x, oy: l.oy - bounds.y }));
  drawDiagram(tmpStage, shiftedLayouts, diagrams, T, tmpCauseRef, null, null);

  const layer = tmpStage.findOne('Layer') as Konva.Layer;
  if (layer) {
    layer.add(new Konva.Rect({ x: 0, y: bounds.h, width: bounds.w, height: legendH, fill: T.bg, listening: false }));
    const ly = bounds.h + 10;
    let lx = 20;
    layer.add(new Konva.Text({ x: lx, y: ly, text: 'MODIFIABILITY:', fontSize: 10, fontFamily: FONT, fontStyle: 'bold', fill: T.fg3, letterSpacing: 1.5, listening: false }));
    lx += 110;
    const items = [
      { label: 'Easy', color: T.easy },
      { label: 'Partial', color: T.partial },
      { label: 'Hard', color: T.hard },
    ];
    for (const item of items) {
      layer.add(new Konva.Circle({ x: lx, y: ly + 5, radius: 4, fill: item.color, listening: false }));
      layer.add(new Konva.Text({ x: lx + 8, y: ly - 1, text: item.label, fontSize: 11, fontFamily: FONT, fill: T.fg2, listening: false }));
      lx += item.label.length * 7 + 24;
    }
    layer.add(new Konva.Circle({ x: lx, y: ly + 5, radius: 5, stroke: T.hard, strokeWidth: 1.5, listening: false }));
    layer.add(new Konva.Text({ x: lx + 9, y: ly - 1, text: 'High Impact', fontSize: 11, fontFamily: FONT, fontStyle: '600', fill: T.hard, listening: false }));
    lx += 90;
    layer.add(new Konva.Rect({ x: lx - 1, y: ly - 2, width: 14, height: 14, fill: T.critical, cornerRadius: 3, listening: false }));
    layer.add(new Konva.Text({ x: lx, y: ly - 1, text: '★', fontSize: 10, fontFamily: FONT, fill: '#fff', width: 12, align: 'center', listening: false }));
    layer.add(new Konva.Text({ x: lx + 17, y: ly - 1, text: 'Critical', fontSize: 11, fontFamily: FONT, fontStyle: '600', fill: T.critical, listening: false }));
    layer.batchDraw();
  }

  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const dataUrl = tmpStage.toDataURL({ pixelRatio: scale, mimeType: mime, quality: format === 'jpeg' ? 0.92 : undefined });
  tmpStage.destroy();
  document.body.removeChild(container);
  if (toClipboard) {
    fetch(dataUrl).then(r => r.blob()).then(blob => {
      navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).catch(() => {});
    });
  } else {
    const a = document.createElement('a'); a.href = dataUrl; a.download = 'fishbone-diagram.' + ext;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }
}
