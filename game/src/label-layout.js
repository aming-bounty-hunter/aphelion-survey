// Place world labels in the open play area without overlapping ships, bodies, panels or each other.

export const LABEL_BOUNDS = { x: 288, y: 72, w: 704, h: 684 };
const TITLE_FONT = '800 19px system-ui, sans-serif';
const SUB_FONT = '700 16px system-ui, sans-serif';

export function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function placeLabels(c, items, obstacles, bounds = LABEL_BOUNDS) {
  const placed = [];
  for (const item of items) {
    const title = item.title.toUpperCase();
    const sub = item.sub.toUpperCase();
    c.font = TITLE_FONT;
    const titleWidth = c.measureText(title).width;
    c.font = SUB_FONT;
    const w = Math.max(titleWidth, c.measureText(sub).width) + 12;
    const h = 46;
    const d = item.radius + 10;
    const candidates = [
      [d, -16], [d, 18], [-w - d, -16], [-w - d, 18],
      [-w / 2, -d - 46], [-w / 2, d + 6], [d, -58], [-w - d, -58], [d, 50], [-w - d, 50],
    ];
    // First try to keep clear of everything; then allow covering small contact markers.
    const hard = obstacles.filter((o) => !o.soft);
    for (const blockers of [obstacles, hard]) {
      const box = firstFreeBox(item, candidates, w, h, bounds, [...blockers, ...placed]);
      if (!box) continue;
      placed.push(box);
      drawLabel(c, box, title, sub, item.color);
      break;
    }
  }
  return placed;
}

function firstFreeBox(item, candidates, w, h, bounds, blockers) {
  for (const [dx, dy] of candidates) {
    const box = {
      x: Math.max(bounds.x, Math.min(bounds.x + bounds.w - w, item.x + dx)),
      y: Math.max(bounds.y, Math.min(bounds.y + bounds.h - h, item.y + dy)),
      w,
      h,
    };
    if (!blockers.some((o) => intersects(box, o))) return box;
  }
  return null;
}

function drawLabel(c, box, title, sub, color) {
  c.fillStyle = 'rgba(3, 13, 22, 0.55)';
  c.fillRect(box.x - 4, box.y - 2, box.w, box.h);
  c.fillStyle = color || '#e6f7ef';
  c.font = TITLE_FONT;
  c.fillText(title, box.x + 2, box.y + 18);
  c.fillStyle = '#b4d3cd';
  c.font = SUB_FONT;
  c.fillText(sub, box.x + 2, box.y + 38);
}
