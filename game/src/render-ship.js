// The Lantern: a cached survey-ship silhouette with a glowing core, twin nacelles and engine flames.
import { fillCircle, fillShape, strokeShape, drawGlow } from './ui-kit.js';

const RES = 3;
const W = 96;
const H = 76;
const HULL = [38, 0, 20, -8, 4, -12, -14, -11, -26, -7, -31, 0, -26, 7, -14, 11, 4, 12, 20, 8];
let sprite = null;

export function drawLanternShip(c, x, y, angle, scale, options = {}) {
  const time = options.time || 0;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  if (options.thrust) {
    for (const side of [-1, 1]) {
      const length = 54 + Math.sin(time * 37 + side * 2) * 6;
      const flame = c.createLinearGradient(-30, 0, -30 - length, 0);
      flame.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
      flame.addColorStop(0.25, 'rgba(140, 236, 255, 0.85)');
      flame.addColorStop(1, 'rgba(70, 120, 255, 0)');
      fillShape(c, [-28, side * 20 - 5, -30 - length, side * 20, -28, side * 20 + 5], flame);
    }
  }
  c.drawImage(lanternSprite(), -W / 2, -H / 2, W, H);
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  drawGlow(c, 2, 0, 15, `rgba(255, 220, 150, ${0.95 * pulse})`, 'rgba(255, 150, 80, 0)');
  fillCircle(c, 2, 0, 3.6, '#fff4d2');
  c.restore();
}

// The silhouette is painted once into an offscreen canvas and reused every frame.
export function lanternSprite() {
  if (sprite) return sprite;
  sprite = document.createElement('canvas');
  sprite.width = W * RES;
  sprite.height = H * RES;
  const g = sprite.getContext('2d');
  g.scale(RES, RES);
  g.translate(W / 2, H / 2);
  g.shadowColor = 'rgba(141, 236, 225, 0.75)';
  g.shadowBlur = 9;
  g.lineJoin = 'round';
  for (const side of [-1, 1]) {
    strokeShape(g, [-8, side * 8, 4, side * 19], '#86a9a6', 3, false);
    strokeShape(g, [-20, side * 6, -14, side * 19], '#86a9a6', 3, false);
    fillShape(g, [14, side * 20, 8, side * 14.5, -27, side * 15, -30, side * 20, -27, side * 25, 8, side * 25.5], '#c9dcd7');
    g.fillStyle = '#7fd8e6';
    g.fillRect(-30, side * 20 - 3, 3, 6);
  }
  fillShape(g, HULL, '#eef5ea');
  g.shadowBlur = 0;
  for (const x of [20, -14, -26]) strokeShape(g, [x, -9, x, 9], 'rgba(70, 120, 124, 0.85)', 1.2, false);
  fillShape(g, [34, 0, 24, -4, 24, 4], '#3f7c82');
  fillCircle(g, 2, 0, 7.5, '#f2c68c');
  fillCircle(g, 2, 0, 6, '#2c4f57');
  return sprite;
}
