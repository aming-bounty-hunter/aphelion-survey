// Cartographic callouts: each body is named by a leader line and an inked label, clear of the HUD and each other.
import { INK, setFont, drawText, withHalo, line, fillCircle } from './draw-kit.js';

export function placeLabels(c, items, obstacles, bounds = LABEL_BOUNDS) {
  const placed = [];
  for (const item of items) {
    setFont(c, item.size || 24, 'italic');
    const titleWidth = c.measureText(item.title).width;
    setFont(c, 16);
    const lines = [item.sub, ...(item.extra || [])].filter(Boolean);
    const w = Math.max(titleWidth, ...lines.map((t) => c.measureText(t).width)) + 8;
    const h = 34 + lines.length * 21;
    // First keep clear of everything; then allow covering small contact markers.
    for (const blockers of [obstacles, obstacles.filter((o) => !o.soft)]) {
      const box = firstFreeBox(item, w, h, bounds, [...blockers, ...placed]);
      if (!box) continue;
      placed.push(box);
      drawCallout(c, item, box, lines, titleWidth);
      break;
    }
  }
  return placed;
}

export function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export const LABEL_BOUNDS = { x: 24, y: 150, w: 920, h: 520 };
const ANGLES = [-0.62, 0.62, Math.PI + 0.62, Math.PI - 0.62, -1.15, 1.15, Math.PI + 1.15, Math.PI - 1.15];

function firstFreeBox(item, w, h, bounds, blockers) {
  for (const reach of [22, 64]) {
    for (const a of ANGLES) {
      const ex = item.x + Math.cos(a) * (item.radius + reach);
      const ey = item.y + Math.sin(a) * (item.radius + reach);
      const right = Math.cos(a) >= 0;
      const box = { x: right ? ex + 6 : ex - 6 - w, y: ey - 28, w, h, ex, ey, a, right, item };
      const inside = box.x >= bounds.x && box.y >= bounds.y && box.x + w <= bounds.x + bounds.w && box.y + h <= bounds.y + bounds.h;
      if (inside && !blockers.some((o) => intersects(box, o))) return box;
    }
  }
  return null;
}

// Leader from the body's edge to an underline, the serif name above it and mono readings below.
function drawCallout(c, item, box, lines, titleWidth) {
  const { ex, ey, a, right } = box;
  const sx = item.x + Math.cos(a) * (item.radius + 4);
  const sy = item.y + Math.sin(a) * (item.radius + 4);
  const color = item.color || INK.bone;
  const endX = right ? ex + 8 + titleWidth : ex - 8 - titleWidth;
  line(c, sx, sy, ex, ey, 'rgba(239, 230, 208, 0.55)', 1);
  line(c, ex, ey, endX, ey, 'rgba(239, 230, 208, 0.55)', 1);
  fillCircle(c, sx, sy, 2, color);
  const tx = right ? ex + 8 : ex - 8;
  const align = right ? 'left' : 'right';
  withHalo(c, () => {
    drawText(c, item.title, tx, ey - 6, item.size || 24, color, 'italic', align);
    lines.forEach((text, i) => drawText(c, text, tx, ey + 19 + i * 21, 16, i ? INK.bone : INK.ash, 'mono', align));
  });
}
