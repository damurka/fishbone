import Konva from 'konva';
import { THEMES } from '../themes';
import { computeExportBounds } from '../layout/compute';
import { drawDiagram } from '../canvas/draw';
import type { Diagram, DiagramLayout, Theme } from '../types';

export function doExportRaster(layouts: DiagramLayout[], diagrams: Diagram[], format: 'png' | 'jpeg', toClipboard: boolean, theme?: Theme): void {
  const bounds = computeExportBounds(layouts);
  const scale = 3;
  const container = document.createElement('div');
  container.style.cssText = 'position:absolute;left:-9999px;top:-9999px';
  document.body.appendChild(container);
  const tmpStage = new Konva.Stage({ container, width: bounds.w, height: bounds.h });
  const tmpCauseRef = { current: {} as Record<number, { group: Konva.Group; oy: number; ox: number }> };
  const shiftedLayouts = layouts.map(l => ({ ...l, ox: l.ox - bounds.x, oy: l.oy - bounds.y }));
  drawDiagram(tmpStage, shiftedLayouts, diagrams, theme || THEMES.light, tmpCauseRef, null, null);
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
