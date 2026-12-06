// The Lantern: a cached survey-ship silhouette with a glowing core, twin nacelles and engine flames.

const SPRITE_RES = 3;
const SPRITE_W = 96;
const SPRITE_H = 76;
let sprite = null;

export function drawLanternShip(c, x, y, angle, scale, options = {}) {
  const time = options.time || 0;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  if (options.thrust) drawEngineFlames(c, time, options.boost || 1);
  c.drawImage(lanternSprite(), -SPRITE_W / 2, -SPRITE_H / 2, SPRITE_W, SPRITE_H);
  drawLanternCore(c, time);
  c.restore();
}

function drawEngineFlames(c, time, boost) {
  for (const side of [-1, 1]) {
    const flicker = Math.sin(time * 37 + side * 2) * 6;
    const length = (54 + flicker) * boost;
    const flame = c.createLinearGradient(-30, 0, -30 - length, 0);
    flame.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    flame.addColorStop(0.25, 'rgba(140, 236, 255, 0.85)');
    flame.addColorStop(0.6, 'rgba(90, 160, 255, 0.35)');
    flame.addColorStop(1, 'rgba(70, 120, 255, 0)');
    c.fillStyle = flame;
    c.beginPath();
    c.moveTo(-28, side * 20 - 5);
    c.quadraticCurveTo(-30 - length * 0.5, side * 20 - 3, -30 - length, side * 20);
    c.quadraticCurveTo(-30 - length * 0.5, side * 20 + 3, -28, side * 20 + 5);
    c.closePath();
    c.fill();
  }
}

function drawLanternCore(c, time) {
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  const glow = c.createRadialGradient(2, 0, 0, 2, 0, 15);
  glow.addColorStop(0, `rgba(255, 236, 170, ${0.95 * pulse})`);
  glow.addColorStop(0.45, `rgba(255, 176, 92, ${0.55 * pulse})`);
  glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(2, 0, 15, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff4d2';
  c.beginPath();
  c.arc(2, 0, 3.6, 0, Math.PI * 2);
  c.fill();
}

// The silhouette is painted once into an offscreen canvas and reused every frame.
export function lanternSprite() {
  if (sprite) return sprite;
  sprite = document.createElement('canvas');
  sprite.width = SPRITE_W * SPRITE_RES;
  sprite.height = SPRITE_H * SPRITE_RES;
  const g = sprite.getContext('2d');
  g.scale(SPRITE_RES, SPRITE_RES);
  g.translate(SPRITE_W / 2, SPRITE_H / 2);
  g.shadowColor = 'rgba(141, 236, 225, 0.75)';
  g.shadowBlur = 9;
  paintNacelles(g);
  paintHull(g);
  g.shadowBlur = 0;
  paintDetails(g);
  return sprite;
}

function paintNacelles(g) {
  g.lineJoin = 'round';
  for (const side of [-1, 1]) {
    g.strokeStyle = '#86a9a6';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-8, side * 8);
    g.lineTo(4, side * 19);
    g.moveTo(-20, side * 6);
    g.lineTo(-14, side * 19);
    g.stroke();
    g.fillStyle = '#c9dcd7';
    g.beginPath();
    g.moveTo(14, side * 20);
    g.quadraticCurveTo(16, side * 20 - side * 5, 8, side * 20 - side * 5.5);
    g.lineTo(-27, side * 20 - side * 5);
    g.lineTo(-30, side * 20);
    g.lineTo(-27, side * 20 + side * 5);
    g.lineTo(8, side * 20 + side * 5.5);
    g.quadraticCurveTo(16, side * 20 + side * 5, 14, side * 20);
    g.closePath();
    g.fill();
    g.fillStyle = '#7fd8e6';
    g.fillRect(-30, side * 20 - 3, 3, 6);
  }
}

function paintHull(g) {
  g.fillStyle = '#eef5ea';
  g.beginPath();
  g.moveTo(38, 0);
  g.lineTo(20, -8);
  g.lineTo(4, -12);
  g.lineTo(-14, -11);
  g.lineTo(-26, -7);
  g.lineTo(-31, 0);
  g.lineTo(-26, 7);
  g.lineTo(-14, 11);
  g.lineTo(4, 12);
  g.lineTo(20, 8);
  g.closePath();
  g.fill();
}

function paintDetails(g) {
  g.strokeStyle = 'rgba(70, 120, 124, 0.85)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.moveTo(20, -8);
  g.lineTo(20, 8);
  g.moveTo(-14, -11);
  g.lineTo(-14, 11);
  g.moveTo(-26, -7);
  g.lineTo(-26, 7);
  g.stroke();
  g.fillStyle = '#3f7c82';
  g.beginPath();
  g.moveTo(34, 0);
  g.lineTo(24, -4);
  g.lineTo(24, 4);
  g.closePath();
  g.fill();
  g.strokeStyle = '#f2c68c';
  g.lineWidth = 1.6;
  g.beginPath();
  g.arc(2, 0, 7.5, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#2c4f57';
  g.beginPath();
  g.arc(2, 0, 6, 0, Math.PI * 2);
  g.fill();
}
