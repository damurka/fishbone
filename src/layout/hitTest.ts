import type { DiagramLayout, DropTarget, HitResult, HitResultWithDiagram } from '../types';
import Konva from 'konva';

export function hitTest(layout: DiagramLayout, sx: number, sy: number): HitResult | null {
  const { HEAD_X, SY, CR, TAIL, cats, EFX, EFY, EFW, EFH } = layout;
  if (sx >= EFX && sx <= EFX + EFW && sy >= EFY && sy <= EFY + EFH) return { type: 'effect' };
  const dx = sx - HEAD_X, dy = sy - SY;
  if (dx * dx + dy * dy <= CR * CR) return { type: 'problem' };
  for (const cat of cats) {
    const hw = cat.bw / 2;
    if (sx >= cat.cx - hw && sx <= cat.cx + hw && sy >= cat.bcy - 18 && sy <= cat.bcy + 18)
      return { type: 'category', catId: cat.id, x: cat.cx, y: cat.bcy };
    for (const cause of cat.causes) {
      const textW = cause.text.length * 7 + 20;
      if (sx >= cause.startX - textW && sx <= cause.endX + 5 && sy >= cause.cy - 12 && sy <= cause.cy + 12)
        return { type: 'cause', causeId: cause.id, catId: cat.id, x: cause.startX, y: cause.cy };
    }
  }
  if (sy >= SY - 18 && sy <= SY + 18 && sx >= TAIL && sx <= HEAD_X - CR)
    return { type: 'backbone' };
  return null;
}

export function hitTestAll(layouts: DiagramLayout[], sx: number, sy: number): HitResultWithDiagram | null {
  for (const lay of layouts) {
    const localX = sx - lay.ox, localY = sy - lay.oy;
    if (localX >= -30 && localX <= lay.W + 30 && localY >= -30 && localY <= lay.H + 30) {
      const hit = hitTest(lay, localX, localY);
      if (hit) return { ...hit, diagramId: lay.diagramId };
    }
  }
  return null;
}

export function containerToStage(stage: Konva.Stage, cx: number, cy: number) {
  const scale = stage.scaleX();
  const pos = stage.position();
  return { x: (cx - pos.x) / scale, y: (cy - pos.y) / scale };
}

export function stageToContainer(stage: Konva.Stage, sx: number, sy: number) {
  const scale = stage.scaleX();
  const pos = stage.position();
  return { x: sx * scale + pos.x, y: sy * scale + pos.y };
}

export function findDropTarget(layout: DiagramLayout, sx: number, sy: number): DropTarget | null {
  const { cats, SY, H } = layout;
  if (cats.length === 0) return null;
  if (sy < 0 || sy > H) return null;
  const aboveSpine = sy < SY;
  let best = cats[0] as typeof cats[0] | null;
  let bestDist = Infinity;
  best = null;
  cats.forEach(cat => {
    if (cat.up !== aboveSpine) return;
    const dist = Math.abs(sx - cat.cx);
    if (dist < bestDist) { bestDist = dist; best = cat; }
  });
  if (!best) {
    cats.forEach(cat => {
      const dist = Math.abs(sx - cat.cx);
      if (dist < bestDist) { bestDist = dist; best = cat; }
    });
  }
  if (!best) return null;
  const causes = best.causes;
  if (causes.length === 0) return { catId: best.id, index: 0 };
  for (let i = 0; i < causes.length; i++) {
    if (best.up ? sy < causes[i].cy : sy > causes[i].cy) return { catId: best.id, index: i };
  }
  return { catId: best.id, index: causes.length };
}
