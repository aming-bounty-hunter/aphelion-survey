// The Lantern: a cached survey-ship silhouette (lamp housing, survey hoop, radiator vanes) with live lamp and flame.
import { INK, fillShape, strokeShape, drawGlow } from './draw-kit.js';

export function drawLanternShip(c, x, y, angle, scale, options = {}) {
  const time = options.time || 0;
  c.save();
  c.translate(x, y);
  // The lamp lights the dark around the ship: the only warm light in the Reach.
  c.globalCompositeOperation = 'lighter';
  drawGlow(c, Math.cos(angle) * 28 * scale, Math.sin(angle) * 28 * scale, 120 * scale, 'rgba(255, 140, 70, 0.16)', 'rgba(255, 106, 61, 0)');
  c.globalCompositeOperation = 'source-over';
  c.rotate(angle);
  c.scale(scale, scale);
  if (options.thrust) drawFlames(c, time, options.boost || 1);
  c.drawImage(hullSprite(), -SPRITE.ox, -SPRITE.oy, SPRITE.w, SPRITE.h);
  const pulse = 0.82 + Math.sin(time * 2.6) * 0.1 + Math.sin(time * 17) * 0.04;
  c.globalCompositeOperation = 'lighter';
  drawGlow(c, 31, 0, 26, `rgba(255, 150, 70, ${0.55 * pulse})`, 'rgba(255, 106, 61, 0)');
  drawGlow(c, 31, 0, 9, `rgba(255, 236, 200, ${pulse})`, 'rgba(255, 180, 100, 0)');
  c.globalCompositeOperation = 'source-over';
  c.restore();
}

// Two nozzle flames: a vermilion envelope around a cream core, flickering in length.
function drawFlames(c, time, boost) {
  c.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const len = (30 + Math.sin(time * 41 + side) * 4 + Math.sin(time * 23) * 3) * boost;
    const outer = c.createLinearGradient(-29, 0, -29 - len, 0);
    outer.addColorStop(0, 'rgba(255, 170, 90, 0.95)');
    outer.addColorStop(0.35, 'rgba(255, 106, 61, 0.7)');
    outer.addColorStop(1, 'rgba(255, 70, 40, 0)');
    fillShape(c, [-29, side * 4.5 - 3.4, -29 - len * 0.55, side * 4.5 - 2, -29 - len, side * 4.5, -29 - len * 0.55, side * 4.5 + 2, -29, side * 4.5 + 3.4], outer);
    const core = c.createLinearGradient(-29, 0, -29 - len * 0.45, 0);
    core.addColorStop(0, 'rgba(255, 246, 225, 1)');
    core.addColorStop(1, 'rgba(255, 210, 150, 0)');
    fillShape(c, [-29, side * 4.5 - 1.6, -29 - len * 0.45, side * 4.5, -29, side * 4.5 + 1.6], core);
  }
  c.globalCompositeOperation = 'source-over';
}

const RES = 4;
const SPRITE = { w: 80, h: 48, ox: 38, oy: 24 };
const FORE = [19, -4, 8, -7, -6, -7.5, -6, 7.5, 8, 7, 19, 4];
const AFT = [-6, -7.5, -20, -8.5, -26, -5, -26, 5, -20, 8.5, -6, 7.5];
const LAMP = [38.5, 0, 34.8, 6.5, 27.2, 6.5, 23.5, 0, 27.2, -6.5, 34.8, -6.5];
let sprite = null;

export function hullSprite() {
  if (sprite) return sprite;
  sprite = document.createElement('canvas');
  sprite.width = SPRITE.w * RES;
  sprite.height = SPRITE.h * RES;
  const g = sprite.getContext('2d');
  g.scale(RES, RES);
  g.translate(SPRITE.ox, SPRITE.oy);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  const shade = g.createLinearGradient(0, -9, 0, 9);
  shade.addColorStop(0, '#f4ecd8');
  shade.addColorStop(0.55, '#cfc5ae');
  shade.addColorStop(1, '#6f665a');
  // Back half of the survey hoop, behind the hull.
  g.strokeStyle = '#6f665a';
  g.lineWidth = 2.6;
  g.beginPath();
  g.ellipse(1, 0, 3.6, 19, 0, Math.PI / 2, Math.PI * 1.5);
  g.stroke();
  for (const side of [-1, 1]) {
    const vane = [-9, side * 7, -30, side * 21, -35, side * 21, -23, side * 7.5];
    fillShape(g, vane, '#4b4840');
    strokeShape(g, vane, '#cfc5ae', 1);
    for (let i = 1; i < 4; i++) strokeShape(g, [-9 - i * 5.5, side * (7 + i * 0.4), -14 - i * 5.5, side * (11 + i * 3)], 'rgba(239, 230, 208, 0.35)', 0.8, false);
    fillShape(g, [-25, side * 6.6, -30.5, side * 7.8, -30.5, side * 1.4, -25, side * 2.4], '#8a8274');
  }
  fillShape(g, AFT, shade);
  fillShape(g, FORE, shade);
  g.fillStyle = '#d8cfba';
  g.fillRect(17, -2.4, 7, 4.8);
  strokeShape(g, AFT, '#2b2620', 0.8);
  strokeShape(g, FORE, '#2b2620', 0.8);
  for (const x of [-12, -18, 2, 12]) strokeShape(g, [x, -7, x, 7], 'rgba(60, 52, 44, 0.55)', 0.7, false);
  for (const x of [6, 9, 12]) {
    g.fillStyle = '#2b2620';
    g.fillRect(x, -4.6, 1.6, 1.6);
  }
  // Front half of the hoop crosses over the hull.
  g.strokeStyle = '#efe6d0';
  g.lineWidth = 2.6;
  g.beginPath();
  g.ellipse(1, 0, 3.6, 19, 0, -Math.PI / 2, Math.PI / 2);
  g.stroke();
  fillShape(g, LAMP, '#24170f');
  strokeShape(g, LAMP, INK.bone, 1.4);
  strokeShape(g, [27.2, -6.5, 34.8, 6.5], 'rgba(239, 230, 208, 0.6)', 0.8, false);
  strokeShape(g, [27.2, 6.5, 34.8, -6.5], 'rgba(239, 230, 208, 0.6)', 0.8, false);
  return sprite;
}
