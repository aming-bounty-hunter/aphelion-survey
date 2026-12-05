// Place world labels in the central play area without overlapping ships, bodies or other labels.
export function intersects(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h &&
    a.y + a.h > b.y;
}
export function placeLabels(c, items, obstacles) {
  const bounds = { x: 262, y: 83, w: 714, h: 665 }, placed = [];
  for (const item of items) {
    c.font = "800 15px system-ui";
    const w = Math.max(
        c.measureText(item.title.toUpperCase()).width,
        c.measureText(item.sub.toUpperCase()).width * .82,
      ) + 8,
      h = 35;
    const d = item.radius + 9,
      candidates = [
        [d, -12],
        [d, 18],
        [-w - d, -12],
        [-w - d, 18],
        [-w / 2, -d - 36],
        [-w / 2, d + 5],
        [d, -48],
        [-w - d, -48],
      ];
    for (const [dx, dy] of candidates) {
      const box = {
        x: Math.max(bounds.x, Math.min(bounds.x + bounds.w - w, item.x + dx)),
        y: Math.max(bounds.y, Math.min(bounds.y + bounds.h - h, item.y + dy)),
        w,
        h,
      };
      if ([...obstacles, ...placed].some((o) => intersects(box, o))) continue;
      placed.push(box);
      c.fillStyle = item.color || "#e3f5ed";
      c.font = "800 15px system-ui";
      c.fillText(item.title.toUpperCase(), box.x, box.y + 14);
      c.fillStyle = "#a6c7c3";
      c.font = "600 12px system-ui";
      c.fillText(item.sub.toUpperCase(), box.x, box.y + 31);
      break;
    }
  }
  return placed;
}
