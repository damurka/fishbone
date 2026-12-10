import { FONT, MOD } from '../constants';
import { THEMES } from '../themes';
import { computeExportBounds } from '../layout/compute';
import type { Diagram, DiagramLayout, Theme } from '../types';

export function generateSVG(layouts: DiagramLayout[], diagrams: Diagram[], theme?: Theme): string {
  const T = theme || THEMES.light;
  const bounds = computeExportBounds(layouts);
  const legendH = 40;
  const totalH = bounds.h + legendH;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.w}" height="${totalH}" viewBox="${bounds.x} ${bounds.y} ${bounds.w} ${totalH}">`;
  s += `<style>@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');</style>`;
  s += `<rect x="${bounds.x}" y="${bounds.y}" width="${bounds.w}" height="${totalH}" fill="${T.bg}"/>`;

  layouts.forEach((layout, idx) => {
    const state = diagrams[idx];
    const { W, H, SY, TAIL, HEAD_X, CR, divX, cats, EFX, EFY, EFW, EFH } = layout;
    s += `<g transform="translate(${layout.ox},${layout.oy})">`;

    s += `<text x="${divX / 2}" y="20" text-anchor="middle" fill="${T.fg3}" font-size="11" font-weight="700" font-family="${FONT}" letter-spacing="2">ROOT CAUSES</text>`;
    s += `<text x="${divX + (W - divX) / 2}" y="20" text-anchor="middle" fill="${T.fg3}" font-size="11" font-weight="700" font-family="${FONT}" letter-spacing="2">PRIMARY CAUSE</text>`;
    s += `<line x1="${divX}" y1="28" x2="${divX}" y2="${H - 10}" stroke="${T.fg3}" stroke-width="1" stroke-dasharray="6,4"/>`;
    s += `<polygon points="${TAIL + 8},${SY} ${TAIL - 28},${SY - 32} ${TAIL - 2},${SY} ${TAIL - 28},${SY + 32}" fill="${T.strFill}"/>`;
    const tipX = HEAD_X - CR;
    s += `<line x1="${TAIL + 5}" y1="${SY}" x2="${tipX - 20}" y2="${SY}" stroke="${T.strFill}" stroke-width="7" stroke-linecap="round"/>`;
    const aLen = 20, aW = 7;
    s += `<polygon points="${tipX},${SY} ${tipX - aLen},${SY - aW} ${tipX - aLen},${SY + aW}" fill="${T.strFill}"/>`;
    s += `<circle cx="${HEAD_X}" cy="${SY}" r="${CR}" fill="${T.strFill}"/>`;
    const probWords = (state.problem || 'Primary Cause').split(' ');
    const pLines: string[] = []; let pc = '';
    for (const w of probWords) { const t = pc ? pc + ' ' + w : w; if (t.length * 8 > CR * 1.5 && pc) { pLines.push(pc); pc = w; } else pc = t; } if (pc) pLines.push(pc);
    s += `<text text-anchor="middle" fill="${T.onStr}" font-size="14" font-weight="700" font-family="${FONT}">`;
    pLines.forEach((ln, i) => { s += `<tspan x="${HEAD_X}" y="${SY + (i - (pLines.length - 1) / 2) * 18}" dominant-baseline="central">${esc(ln)}</tspan>`; });
    s += `</text>`;

    s += `<line x1="${HEAD_X + CR + 3}" y1="${SY}" x2="${EFX - 2}" y2="${SY}" stroke="${T.accent}" stroke-width="2" stroke-dasharray="4,3" marker-end="url(#efArr)"/>`;
    s += `<defs><marker id="efArr" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><polygon points="0,0 8,3 0,6" fill="${T.accent}"/></marker></defs>`;
    s += `<rect x="${EFX}" y="${EFY}" width="${EFW}" height="${EFH}" rx="8" fill="${T.surface}" stroke="${T.accent}" stroke-width="2"/>`;
    s += `<text x="${EFX + EFW / 2}" y="${EFY - 6}" text-anchor="middle" fill="${T.fg3}" font-size="9" font-weight="700" font-family="${FONT}" letter-spacing="1.8">PROBLEM</text>`;
    const effectText = state.effect || '';
    if (effectText) {
      s += `<text x="${EFX + EFW / 2}" y="${SY + 1}" text-anchor="middle" dominant-baseline="central" fill="${T.fg}" font-size="13" font-weight="700" font-family="${FONT}">${esc(effectText)}</text>`;
    }

    cats.forEach(cat => {
      const ba = cat.ba, bLen = 13, bW = 5;
      s += `<line x1="${cat.bsx}" y1="${cat.bsy}" x2="${cat.bex}" y2="${cat.bey}" stroke="${T.strFill}" stroke-width="3" stroke-linecap="round"/>`;
      s += `<polygon points="${cat.bex},${cat.bey} ${cat.bex - bLen * Math.cos(ba) + bW * Math.sin(ba)},${cat.bey - bLen * Math.sin(ba) - bW * Math.cos(ba)} ${cat.bex - bLen * Math.cos(ba) - bW * Math.sin(ba)},${cat.bey - bLen * Math.sin(ba) + bW * Math.cos(ba)}" fill="${T.strFill}"/>`;
      s += `<circle cx="${cat.bex}" cy="${SY}" r="5" fill="${T.strFill}"/>`;
      s += `<rect x="${cat.cx - cat.bw / 2}" y="${cat.bcy - 18}" width="${cat.bw}" height="36" rx="18" fill="${T.surface}" stroke="${T.str}" stroke-width="2"/>`;
      s += `<text x="${cat.cx}" y="${cat.bcy + 1}" text-anchor="middle" dominant-baseline="central" fill="${T.str}" font-size="13" font-weight="700" font-family="${FONT}" style="text-transform:uppercase;letter-spacing:0.6px">${esc(cat.name)}</text>`;
      cat.causes.forEach(cause => {
        const mc = MOD[cause.modifiability].color(T);
        const isCritRoot = cause.id === state.criticalRootCauseId;
        if (cause.highImpact) {
          const arrowLen = cause.endX - cause.startX;
          const textW = cause.text.length * 7 + 8;
          const ecx = cause.startX + (arrowLen - textW) / 2;
          const erx = (arrowLen + textW) / 2 + 10;
          s += `<ellipse cx="${ecx}" cy="${cause.cy}" rx="${erx}" ry="16" fill="none" stroke="${T.hard}" stroke-width="2"/>`;
        }
        s += `<line x1="${cause.startX}" y1="${cause.cy}" x2="${cause.endX - 7}" y2="${cause.cy}" stroke="${mc}" stroke-width="2.2" stroke-linecap="round"/>`;
        s += `<polygon points="${cause.endX},${cause.cy} ${cause.endX - 9},${cause.cy - 3.5} ${cause.endX - 9},${cause.cy + 3.5}" fill="${mc}"/>`;
        s += `<text x="${cause.startX - 8}" y="${cause.cy + 1}" text-anchor="end" dominant-baseline="central" fill="${isCritRoot ? T.critical : T.fg2}" font-size="12" font-weight="${(cause.highImpact || isCritRoot) ? 700 : 500}" font-family="${FONT}">${esc(cause.text)}</text>`;
        if (isCritRoot) {
          const textW = cause.text.length * 7 + 8;
          const tx = cause.startX - 8 - textW;
          s += `<rect x="${tx - 3}" y="${cause.cy - 9}" width="${textW + 6}" height="18" rx="3" fill="${T.critical}" opacity="0.12"/>`;
          s += `<rect x="${tx - 5}" y="${cause.cy - 9}" width="3" height="18" rx="1" fill="${T.critical}"/>`;
          s += `<text x="${tx - 8}" y="${cause.cy + 1}" text-anchor="end" dominant-baseline="central" fill="${T.critical}" font-size="13" font-family="${FONT}">★</text>`;
        }
      });
    });
    s += `</g>`;
  });

  const ly = bounds.y + bounds.h + 10;
  let lx = bounds.x + 20;
  s += `<text x="${lx}" y="${ly + 14}" fill="${T.fg3}" font-size="10" font-weight="700" font-family="${FONT}" letter-spacing="1.5">MODIFIABILITY:</text>`;
  lx += 110;
  const legendItems: { label: string; color: string }[] = [
    { label: 'Easy', color: T.easy },
    { label: 'Partial', color: T.partial },
    { label: 'Hard', color: T.hard },
  ];
  for (const item of legendItems) {
    s += `<circle cx="${lx}" cy="${ly + 11}" r="4" fill="${item.color}"/>`;
    s += `<text x="${lx + 8}" y="${ly + 14}" fill="${T.fg2}" font-size="11" font-family="${FONT}">${item.label}</text>`;
    lx += item.label.length * 7 + 24;
  }
  s += `<circle cx="${lx}" cy="${ly + 11}" r="5" fill="none" stroke="${T.hard}" stroke-width="1.5"/>`;
  s += `<text x="${lx + 9}" y="${ly + 14}" fill="${T.hard}" font-size="11" font-weight="600" font-family="${FONT}">High Impact</text>`;
  lx += 90;
  s += `<rect x="${lx - 1}" y="${ly + 4}" width="14" height="14" rx="3" fill="${T.critical}"/>`;
  s += `<text x="${lx + 6}" y="${ly + 12}" text-anchor="middle" dominant-baseline="central" fill="#fff" font-size="10" font-family="${FONT}">★</text>`;
  s += `<text x="${lx + 17}" y="${ly + 14}" fill="${T.critical}" font-size="11" font-weight="600" font-family="${FONT}">Critical</text>`;

  s += `</svg>`;
  return s;
}

export function doExportSVG(layouts: DiagramLayout[], diagrams: Diagram[], theme?: Theme): void {
  const svg = generateSVG(layouts, diagrams, theme);
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const a = document.createElement('a'); a.href = url; a.download = 'fishbone-diagram.svg';
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}
