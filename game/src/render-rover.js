// Surface vehicles and markers: the rover with headlight and dust, the lander, the drone and site beacons.
import { fillCircle, strokeCircle, fillShape, strokeShape, drawGlow } from './ui-kit.js';

export function drawRover(c, x, y, tilt, facing, darkness, time) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(facing, 1);
  if (darkness > 0.05) {
    c.globalCompositeOperation = 'lighter';
    const beam = c.createLinearGradient(56, -24, 420, 10);
    beam.addColorStop(0, `rgba(255, 244, 200, ${0.55 * darkness})`);
    beam.addColorStop(1, 'rgba(255, 244, 200, 0)');
    fillShape(c, [56, -28, 430, -110, 430, 60, 56, -18], beam);
    c.globalCompositeOperation = 'source-over';
  }
  c.fillStyle = 'rgba(1, 10, 15, 0.4)';
  c.beginPath();
  c.ellipse(0, 6, 66, 9, 0, 0, Math.PI * 2);
  c.fill();
  for (const dx of [-40, -14, 14, 40]) {
    fillCircle(c, dx, -2, 12, '#16272f');
    strokeCircle(c, dx, -2, 12, '#a8c2bc', 3);
    const a = time * 6;
    strokeShape(c, [dx - Math.cos(a) * 9, -2 - Math.sin(a) * 9, dx + Math.cos(a) * 9, -2 + Math.sin(a) * 9], '#6f8c88', 2, false);
  }
  strokeShape(c, [-40, -2, -27, -16, -14, -2], '#c9d8d0', 3, false);
  strokeShape(c, [14, -2, 27, -16, 40, -2], '#c9d8d0', 3, false);
  fillShape(c, ROVER_BODY, '#ddd2ad');
  strokeShape(c, ROVER_BODY, '#f4f8e0', 2);
  fillShape(c, ROVER_CABIN, '#49959a');
  c.fillStyle = '#304b5a';
  c.fillRect(-48, -46, 40, 6);
  strokeShape(c, [-30, -38, -30, -66, -19, -74], '#d7ecdf', 2, false);
  fillCircle(c, -19, -74, 4, Math.sin(time * 4) > 0 ? '#ffd38f' : '#c58f4d');
  fillCircle(c, 56, -24, 4, '#fff6d8');
  c.restore();
}

const ROVER_BODY = [-56, -16, -46, -36, -4, -38, 10, -58, 38, -56, 52, -32, 58, -16];
const ROVER_CABIN = [6, -38, 15, -52, 34, -50, 42, -38];
const LANDER_SHELL = [-40, -20, -28, -62, 26, -62, 40, -20];

export function drawDust(c, rover, cameraX, groundY) {
  for (const d of rover.dust) {
    fillCircle(c, d.x - cameraX, groundY(d.x) - 6 - d.lift, 4 + (1.4 - d.life) * 8, `rgba(230, 205, 170, ${Math.min(0.5, d.life * 0.45)})`);
  }
}

export function drawLander(c, x, y, time, darkness) {
  c.save();
  c.translate(x, y);
  if (darkness > 0.1) drawGlow(c, 0, -40, 90, `rgba(165, 220, 208, ${0.35 * darkness})`);
  fillShape(c, LANDER_SHELL, '#566b6a');
  strokeShape(c, LANDER_SHELL, '#e9d4b2', 3);
  c.fillStyle = '#a5dcd0';
  c.fillRect(-20, -52, 40, 15);
  strokeShape(c, [-30, -20, -56, 0, -72, 0], '#e9d4b2', 3, false);
  strokeShape(c, [30, -20, 56, 0, 72, 0], '#e9d4b2', 3, false);
  c.fillStyle = '#d7c9a9';
  c.fillRect(-48, -10, 96, 8);
  const blink = Math.sin(time * 3) > 0 ? 1 : 0.35;
  fillCircle(c, -68, -4, 4, `rgba(255, 120, 100, ${blink})`);
  fillCircle(c, 68, -4, 4, `rgba(255, 120, 100, ${blink})`);
  c.restore();
}

export function drawDrone(c, x, y, groundY, time) {
  const beam = c.createLinearGradient(x, y, x, groundY);
  beam.addColorStop(0, 'rgba(143, 230, 214, 0.45)');
  beam.addColorStop(1, 'rgba(143, 230, 214, 0.04)');
  fillShape(c, [x - 6, y + 6, x - 90, groundY, x + 90, groundY, x + 6, y + 6], beam);
  const hover = y + Math.sin(time * 5) * 3;
  c.fillStyle = '#d6e6df';
  c.fillRect(x - 14, hover - 5, 28, 10);
  for (const side of [-1, 1]) {
    strokeShape(c, [x + side * 14, hover - 2, x + side * 24, hover - 8], '#8fe6d6', 2, false);
    c.beginPath();
    c.ellipse(x + side * 24, hover - 10, 11, 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  fillCircle(c, x, hover + 5, 3, '#8fe6d6');
}

// Each site has a glyph by type and, until sampled, a light column visible from far away.
export function drawSiteMarker(c, site, x, y, accent, time) {
  const color = site.sampled ? '#7f908a' : site.type === 'vault' || site.type === 'glyph' ? '#ffd98a' : accent;
  if (!site.sampled) {
    const column = c.createLinearGradient(x, y - 260, x, y);
    column.addColorStop(0, 'rgba(255, 255, 255, 0)');
    column.addColorStop(1, rgba(color, 0.32 + Math.sin(time * 2 + x * 0.01) * 0.08));
    c.fillStyle = column;
    c.fillRect(x - 16, y - 260, 32, 260);
    drawGlow(c, x, y - 30, 70, rgba(color, 0.45));
  }
  c.save();
  c.translate(x, y);
  c.fillStyle = site.sampled ? '#56685f' : color;
  for (const shape of SITE_GLYPHS[site.type] || SITE_GLYPHS.beacon) {
    if (shape.fill) fillShape(c, shape.points, c.fillStyle);
    strokeShape(c, shape.points, color, 3, shape.closed !== false);
  }
  c.restore();
}

const open = (points) => ({ points, closed: false });
const spiral = (turns, scale, lift) => open(Array.from({ length: turns * 2 }, (_, k) => {
  const i = k >> 1;
  return k % 2 ? lift + Math.sin(i * 0.17) * i * scale * 0.7 : Math.cos(i * 0.17) * i * scale;
}));

const SITE_GLYPHS = {
  vein: [-2, -1, 0, 1, 2].map((i) => ({ points: [i * 13 - 6, 0, i * 13, -26 - (Math.abs(i) % 3) * 16, i * 13 + 7, 0], fill: true })),
  ruin: [{ points: [-30, 0, -30, -66, 30, -66, 30, 0] }, open([-44, 0, -44, -42, -30, -52]), open([44, 0, 44, -42, 30, -52]), open([0, -66, 0, 0])],
  fossil: [spiral(100, 0.34, -24)],
  probe: [{ points: [-20, -32, 20, -32, 20, -7, -20, -7] }, { points: [-20, -20, -44, -30, -44, -10, -20, -13] }, { points: [20, -20, 44, -30, 44, -10, 20, -13] }],
  beacon: [open([0, 0, 0, -66]), { points: [-18, -62, 18, -62, 0, -86] }],
  cache: [{ points: [-26, -30, 26, -30, 26, 0, -26, 0], fill: true }, open([-26, -15, 26, -15])],
  glyph: [{ points: [-22, 0, -16, -70, 16, -70, 22, 0] }, spiral(50, 0.3, -36)],
  vault: [open([-58, 0, -58, -70, -30, -104, 0, -112, 30, -104, 58, -70, 58, 0]), open([0, -30, 0, 0]), { points: [-20, -52, 0, -74, 20, -52, 0, -30] }],
};

function rgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, alpha))})`;
}
