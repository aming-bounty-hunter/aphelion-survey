// Surface vehicles and markers: the six-wheeled rover, the lander, the scanner drone, site beacons, dust and sample motes.
import { INK, fillCircle, strokeCircle, fillShape, strokeShape, drawGlow, line } from './draw-kit.js';

export function drawRover(c, x, y, tilt, facing, darkness, time, speed = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(facing, 1);
  if (darkness > 0.05) {
    c.globalCompositeOperation = 'lighter';
    const beam = c.createLinearGradient(60, -30, 470, 20);
    beam.addColorStop(0, `rgba(255, 236, 200, ${0.5 * darkness})`);
    beam.addColorStop(1, 'rgba(255, 236, 200, 0)');
    fillShape(c, [60, -34, 480, -120, 480, 70, 60, -24], beam);
    c.globalCompositeOperation = 'source-over';
  }
  c.fillStyle = 'rgba(5, 6, 10, 0.45)';
  c.beginPath();
  c.ellipse(0, 4, 74, 8, 0, 0, Math.PI * 2);
  c.fill();
  const spin = time * speed * 0.08;
  for (const dx of [-44, -2, 40]) {
    strokeShape(c, [dx, -6, dx + (dx < 0 ? 12 : -12), -22], '#8a8274', 3, false);
    fillCircle(c, dx, -6, 15, '#1c1a18');
    strokeCircle(c, dx, -6, 15, '#cfc5ae', 3);
    strokeCircle(c, dx, -6, 6, '#6f665a', 2);
    for (let k = 0; k < 3; k++) {
      const a = spin + (k * Math.PI) / 3;
      line(c, dx - Math.cos(a) * 12, -6 - Math.sin(a) * 12, dx + Math.cos(a) * 12, -6 + Math.sin(a) * 12, '#4b4840', 1.5);
    }
  }
  const body = c.createLinearGradient(0, -60, 0, -20);
  body.addColorStop(0, '#f2ead6');
  body.addColorStop(1, '#a89f8a');
  fillShape(c, ROVER_BODY, body);
  strokeShape(c, ROVER_BODY, '#2b2620', 1.5);
  fillShape(c, ROVER_GLASS, '#1d2430');
  strokeShape(c, [30, -52, 44, -50], 'rgba(239, 230, 208, 0.6)', 2, false);
  c.fillStyle = '#3b3a44';
  c.fillRect(-58, -60, 54, 5);
  for (let i = 0; i < 6; i++) line(c, -56 + i * 9, -60, -56 + i * 9, -55, '#7e7a86', 1);
  strokeShape(c, [-36, -55, -36, -88], '#cfc5ae', 2, false);
  strokeShape(c, [-46, -96, -36, -88, -24, -98], '#cfc5ae', 2, false);
  c.globalCompositeOperation = 'lighter';
  if (Math.sin(time * 4) > -0.2) drawGlow(c, -36, -90, 9, 'rgba(255, 106, 61, 0.95)');
  drawGlow(c, 62, -30, 12 + darkness * 10, 'rgba(255, 244, 220, 0.9)');
  c.globalCompositeOperation = 'source-over';
  c.restore();
}

const ROVER_BODY = [-64, -22, -60, -46, -4, -50, 18, -64, 46, -60, 60, -40, 64, -22];
const ROVER_GLASS = [20, -58, 44, -56, 54, -40, 24, -40];
const LANDER = [-34, -24, -24, -70, 24, -70, 34, -24];

export function drawLander(c, x, y, time, darkness) {
  c.save();
  c.translate(x, y);
  if (darkness > 0.1) drawGlow(c, 0, -44, 110, `rgba(255, 210, 160, ${0.25 * darkness})`);
  for (const side of [-1, 1]) {
    strokeShape(c, [side * 26, -26, side * 54, 0, side * 66, 0], '#cfc5ae', 3, false);
    strokeShape(c, [side * 14, -24, side * 36, 0], '#8a8274', 2, false);
  }
  const shell = c.createLinearGradient(-30, 0, 30, 0);
  shell.addColorStop(0, '#f2ead6');
  shell.addColorStop(1, '#8a8274');
  fillShape(c, LANDER, shell);
  strokeShape(c, LANDER, '#2b2620', 1.5);
  c.fillStyle = '#1d2430';
  c.fillRect(-12, -60, 24, 16);
  fillShape(c, [-6, -70, 6, -70, 3, -82, -3, -82], '#6f665a');
  const blink = Math.sin(time * 3) > 0 ? 0.95 : 0.25;
  drawGlow(c, 0, -84, 9, `rgba(255, 106, 61, ${blink})`);
  c.restore();
}

export function drawDust(c, rover, cameraX, groundY, tone = '226, 200, 166') {
  for (const d of rover.dust) {
    fillCircle(c, d.x - cameraX, groundY(d.x) - 8 - d.lift, 5 + (1.4 - d.life) * 10, `rgba(${tone}, ${Math.min(0.42, d.life * 0.4)})`);
  }
}

// The drone sweeps a ticked scan cone over the ground below it.
export function drawDrone(c, x, y, groundY, time) {
  const sweep = Math.sin(time * 2.4) * 34;
  c.globalCompositeOperation = 'lighter';
  const beam = c.createLinearGradient(x, y, x, groundY);
  beam.addColorStop(0, 'rgba(239, 230, 208, 0.35)');
  beam.addColorStop(1, 'rgba(239, 230, 208, 0.03)');
  fillShape(c, [x - 5, y + 6, x - 96 + sweep, groundY, x + 96 + sweep, groundY, x + 5, y + 6], beam);
  c.globalCompositeOperation = 'source-over';
  for (let i = -4; i <= 4; i++) line(c, x + sweep + i * 22, groundY - 4, x + sweep + i * 22, groundY + 4, 'rgba(239, 230, 208, 0.55)', 1);
  const hover = y + Math.sin(time * 5) * 3;
  fillShape(c, [x - 14, hover - 4, x + 14, hover - 4, x + 10, hover + 6, x - 10, hover + 6], '#e6dcc4');
  for (const side of [-1, 1]) {
    line(c, x + side * 12, hover - 3, x + side * 24, hover - 9, '#cfc5ae', 2);
    c.strokeStyle = 'rgba(239, 230, 208, 0.7)';
    c.beginPath();
    c.ellipse(x + side * 24, hover - 11, 12, 2.5, 0, 0, Math.PI * 2);
    c.stroke();
  }
  fillCircle(c, x, hover + 7, 2.5, INK.signal);
}

// Unsampled sites raise a light column you can see from afar; key sites burn vermilion.
export function drawSiteMarker(c, site, x, y, time) {
  const special = site.type === 'vault' || site.type === 'glyph';
  const color = site.sampled ? '#6f665a' : special ? INK.signal : INK.bone;
  if (!site.sampled) {
    c.globalCompositeOperation = 'lighter';
    const column = c.createLinearGradient(x, y - 300, x, y);
    column.addColorStop(0, 'rgba(255, 255, 255, 0)');
    column.addColorStop(1, special ? 'rgba(255, 106, 61, 0.42)' : `rgba(239, 230, 208, ${0.26 + Math.sin(time * 2 + x * 0.01) * 0.06})`);
    c.fillStyle = column;
    c.fillRect(x - 14, y - 300, 28, 300);
    drawGlow(c, x, y - 26, 64, special ? 'rgba(255, 106, 61, 0.4)' : 'rgba(239, 230, 208, 0.28)');
    c.globalCompositeOperation = 'source-over';
  }
  c.save();
  c.translate(x, y);
  for (const shape of SITE_GLYPHS[site.type] || SITE_GLYPHS.beacon) {
    if (shape.fill) fillShape(c, shape.points, site.sampled ? '#3b3733' : '#2b2620');
    strokeShape(c, shape.points, color, 2.5, shape.closed !== false);
  }
  c.restore();
}

// While the rover samples, motes rise from the site and arc into the sample case.
export function drawSampleMotes(c, fromX, fromY, toX, toY, progress, time) {
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const t = (time * 0.9 + i / 18) % 1;
    const px = fromX + (toX - fromX) * t + Math.sin(i * 2.1 + time * 3) * 10;
    const py = fromY + (toY - fromY) * t - Math.sin(t * Math.PI) * 70;
    drawGlow(c, px, py, 11, `rgba(255, ${170 + (i % 3) * 25}, 110, ${Math.min(1, progress * 2) * (1 - t * 0.7)})`);
  }
  c.globalCompositeOperation = 'source-over';
}

const open = (points) => ({ points, closed: false });
const spiral = (turns, scale, lift) => open(Array.from({ length: turns * 2 }, (_, k) => {
  const i = k >> 1;
  return k % 2 ? lift + Math.sin(i * 0.17) * i * scale * 0.7 : Math.cos(i * 0.17) * i * scale;
}));

const SITE_GLYPHS = {
  vein: [-2, -1, 0, 1, 2].map((i) => ({ points: [i * 13 - 6, 0, i * 13, -26 - (Math.abs(i) % 3) * 16, i * 13 + 7, 0], fill: true })),
  ruin: [{ points: [-30, 0, -30, -66, 30, -66, 30, 0], fill: true }, open([-44, 0, -44, -42, -30, -52]), open([44, 0, 44, -42, 30, -52]), open([0, -66, 0, 0])],
  fossil: [spiral(100, 0.34, -24)],
  probe: [{ points: [-20, -32, 20, -32, 20, -7, -20, -7], fill: true }, { points: [-20, -20, -44, -30, -44, -10, -20, -13] }, { points: [20, -20, 44, -30, 44, -10, 20, -13] }],
  beacon: [open([0, 0, 0, -66]), { points: [-18, -62, 18, -62, 0, -86], fill: true }],
  cache: [{ points: [-26, -30, 26, -30, 26, 0, -26, 0], fill: true }, open([-26, -15, 26, -15])],
  glyph: [{ points: [-22, 0, -16, -70, 16, -70, 22, 0], fill: true }, spiral(50, 0.3, -36)],
  vault: [{ points: [-58, 0, -58, -70, -30, -104, 0, -112, 30, -104, 58, -70, 58, 0], fill: true }, open([0, -30, 0, 0]), { points: [-20, -52, 0, -74, 20, -52, 0, -30] }],
};
