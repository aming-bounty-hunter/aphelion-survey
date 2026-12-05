// Compact local radar plots nearby worlds, contacts and ship heading.
export function drawMinimap(c, s, x, y) {
  c.fillStyle = "rgba(3,17,27,.88)";
  c.fillRect(x, y, 228, 126);
  c.strokeStyle = "rgba(139,218,208,.32)";
  c.strokeRect(x + .5, y + .5, 227, 125);
  c.fillStyle = "#a2dcd4";
  c.font = "700 12px system-ui";
  c.fillText("LOCAL RADAR", x + 12, y + 20);
  const cx = x + 114, cy = y + 77;
  c.strokeStyle = "rgba(137,211,204,.2)";
  for (const r of [25, 48]) {
    c.beginPath();
    c.arc(cx, cy, r, 0, 7);
    c.stroke();
  }
  for (
    const p of [...s.systems[s.system].planets, ...s.systems[s.system].contacts]
  ) {
    const dx = (p.x - s.ship.x) * .09, dy = (p.y - s.ship.y) * .09;
    if (Math.hypot(dx, dy) > 48) continue;
    c.fillStyle = p.type === "anomaly"
      ? "#d4afff"
      : p.type === "wreck"
      ? "#f2c68c"
      : "#8be3d2";
    c.beginPath();
    c.arc(cx + dx, cy + dy, p.r ? 3 : 2, 0, 7);
    c.fill();
  }
  c.fillStyle = "#fff";
  c.beginPath();
  c.moveTo(cx + 6, cy);
  c.lineTo(cx - 4, cy - 4);
  c.lineTo(cx - 4, cy + 4);
  c.fill();
}
