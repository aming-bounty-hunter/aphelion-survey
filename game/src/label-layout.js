// Cartographic callouts: each body is named by a leader line and an inked label, clear of the HUD and each other.
import { INK, setFont, drawText, withHalo, line, fillCircle } from './draw-kit.js';

const BOUNDS = { x: 24, y: 150, w: 920, h: 520 };
const ANGLES = [-0.62, 0.62, Math.PI + 0.62, Math.PI - 0.62, -1.15, 1.15, Math.PI + 1.15, Math.PI - 1.15, 1.5, -1.5, Math.PI - 1.5, Math.PI + 1.5, 0.2, Math.PI - 0.2];

export function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Find room for a callout: near then farther out, at many angles, never over the HUD, a body or another callout.
function findRoom(item, w, h, blockers) {
  for (const reach of [22, 64]) {
    for (const a of ANGLES) {
      const ex = item.x + Math.cos(a) * (item.radius + reach);
      const ey = item.y + Math.sin(a) * (item.radius + reach);
      const right = Math.cos(a) >= 0;
      const b = { x: right ? ex + 6 : ex - 6 - w, y: ey - 28, w, h, ex, ey, a, right, item };
      const inside = b.x >= BOUNDS.x && b.y >= BOUNDS.y && b.x + w <= BOUNDS.x + BOUNDS.w && b.y + h <= BOUNDS.y + BOUNDS.h;
      if (inside && !blockers.some((o) => intersects(b, o))) return b;
    }
  }
  return null;
}

export function placeLabels(c, items, obstacles) {
  const placed = [];
  for (const item of items) {
    setFont(c, 24, 'italic');
    const titleWidth = c.measureText(item.title).width;
    setFont(c, 16);
    const full = [item.sub, ...(item.extra || [])];
    let box = null;
    let lines = full;
    // The full callout first, then the name and type, then the name alone; small contact markers may be covered last.
    for (const option of [full, full.slice(0, 1), []]) {
      const w = Math.max(titleWidth, ...option.map((t) => c.measureText(t).width)) + 8;
      for (const blockers of [obstacles, obstacles.filter((o) => !o.soft)]) {
        box = box || findRoom(item, w, 34 + option.length * 21, [...blockers, ...placed]);
      }
      if (box) {
        lines = option;
        break;
      }
    }
    if (!box) continue;
    placed.push(box);
    // Leader from the body's edge to an underline, the serif name above it and mono readings below.
    const { ex, ey, a, right } = box;
    const sx = item.x + Math.cos(a) * (item.radius + 4);
    const sy = item.y + Math.sin(a) * (item.radius + 4);
    line(c, sx, sy, ex, ey, 'rgba(239, 230, 208, 0.55)');
    line(c, ex, ey, right ? ex + 8 + titleWidth : ex - 8 - titleWidth, ey, 'rgba(239, 230, 208, 0.55)');
    fillCircle(c, sx, sy, 2, item.color || INK.bone);
    const tx = right ? ex + 8 : ex - 8;
    withHalo(c, () => {
      drawText(c, item.title, tx, ey - 6, 24, item.color || INK.bone, 'italic', right ? 'left' : 'right');
      lines.forEach((text, i) => drawText(c, text, tx, ey + 19 + i * 21, 16, i ? INK.bone : INK.ash, 'mono', right ? 'left' : 'right'));
    });
  }
  return placed;
}
