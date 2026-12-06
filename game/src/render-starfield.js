// Deep-space backdrop: a seeded nebula and galaxies painted once per system, parallax stars, dust and the local star.
import { random } from './universe.js';
import { makeNoise } from './render-planets.js';
import { TAU, fillCircle, drawGlow } from './draw-kit.js';

export function drawStarfield(c, s, sys) {
  const key = `${sys.id}-${sys.type}`;
  if (!backdrops.has(key)) backdrops.set(key, paintBackdrop(sys));
  const cam = s.camera;
  c.drawImage(backdrops.get(key), -40 - wrap(cam.x * 0.02, 40), -40 - wrap(cam.y * 0.02, 40));
  for (const star of STARS) {
    const x = wrap(star.x - cam.x * star.depth, 1280);
    const y = wrap(star.y - cam.y * star.depth, 800);
    c.fillStyle = star.color;
    c.fillRect(x, y, star.size, star.size);
  }
  // Near dust streaks along the ship's motion, so drift reads even in empty space.
  const vx = s.ship.vx * 0.06;
  const vy = s.ship.vy * 0.06;
  c.strokeStyle = 'rgba(239, 230, 208, 0.16)';
  c.lineWidth = 1.2;
  c.beginPath();
  for (const mote of DUST) {
    const x = wrap(mote.x - cam.x * mote.depth, 1280);
    const y = wrap(mote.y - cam.y * mote.depth, 800);
    c.moveTo(x, y);
    c.lineTo(x - vx * mote.depth - 0.8, y - vy * mote.depth);
  }
  c.stroke();
}

// Star kinds by system: disc colour, corona rgb, and the tint they cast on worlds.
export const STAR_KINDS = [
  { core: '#fff3dc', rgb: '255, 196, 128', tint: [1, 0.94, 0.84] },
  { core: '#ffd5b8', rgb: '255, 130, 84', tint: [1, 0.8, 0.66] },
  { core: '#f6f7ff', rgb: '205, 218, 255', tint: [0.97, 0.98, 1] },
  { core: '#e4eeff', rgb: '140, 176, 255', tint: [0.86, 0.92, 1] },
];

// The local star: wide light falloff, a corona with slow rays, a limb-darkened disc; it swells before a flare.
export function drawLocalStar(c, x, y, z, kind, time, warning = 0) {
  const { core, rgb } = STAR_KINDS[kind];
  const hot = warning ? `255, ${Math.round(150 - warning * 60)}, ${Math.round(90 - warning * 40)}` : rgb;
  c.globalCompositeOperation = 'lighter';
  drawGlow(c, x, y, 1100 * z, `rgba(${rgb}, ${0.09 + warning * 0.06})`, `rgba(${rgb}, 0)`);
  const reach = (300 + warning * 120) * z;
  const corona = c.createRadialGradient(x, y, 0, x, y, reach);
  corona.addColorStop(0, `rgba(${hot}, 0.95)`);
  corona.addColorStop(0.12, `rgba(${hot}, 0.55)`);
  corona.addColorStop(0.32, `rgba(${hot}, 0.14)`);
  corona.addColorStop(1, `rgba(${hot}, 0)`);
  fillCircle(c, x, y, reach, corona);
  for (let i = 0; i < 14; i++) {
    const a = time * 0.03 * (i % 2 ? 1 : -1) + i * 0.45 + (i % 3) * 0.2;
    const len = (150 + ((i * 53) % 170)) * z * (1 + warning * 0.8);
    const w = 2.6 * z;
    const ray = c.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ray.addColorStop(0, `rgba(${hot}, ${0.2 + warning * 0.25})`);
    ray.addColorStop(1, `rgba(${hot}, 0)`);
    c.fillStyle = ray;
    c.beginPath();
    c.moveTo(x - Math.sin(a) * w, y + Math.cos(a) * w);
    c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    c.lineTo(x + Math.sin(a) * w, y - Math.cos(a) * w);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  const disc = c.createRadialGradient(x, y, 0, x, y, 30 * z);
  disc.addColorStop(0, '#ffffff');
  disc.addColorStop(0.6, core);
  disc.addColorStop(1, `rgba(${hot}, 1)`);
  fillCircle(c, x, y, 30 * z * (1 + warning * 0.12), disc);
}

const backdrops = new Map();
const rand = random(49591);
const tones = ['rgba(239, 230, 208, A)', 'rgba(255, 214, 180, A)', 'rgba(200, 214, 255, A)'];
const STARS = Array.from({ length: 210 }, (_, i) => ({
  x: rand() * 1280, y: rand() * 800, depth: i < 160 ? 0.035 : 0.09, size: i < 160 ? 1 + rand() * 0.8 : 1.6 + rand() * 0.8,
  color: tones[i % 3].replace('A', (0.25 + rand() * 0.6).toFixed(2)),
}));
const DUST = Array.from({ length: 60 }, () => ({ x: rand() * 1280, y: rand() * 800, depth: 0.45 + rand() * 0.5 }));
// Nebula pigments per system type: two dusty tones and how strongly they show.
const NEBULAE = {
  nebula: [[58, 92, 150], [86, 124, 112], 0.5], storm: [[150, 64, 44], [96, 52, 70], 0.38], ruins: [[96, 86, 134], [70, 80, 110], 0.26],
  origin: [[110, 60, 90], [60, 70, 130], 0.42], comet: [[70, 110, 120], [120, 96, 80], 0.24],
};

function wrap(v, m) {
  return ((v % m) + m) % m;
}

// Painted once per system: a low-resolution noise nebula smoothed up, baked faint stars and a couple of galaxies.
function paintBackdrop(sys) {
  const canvas = document.createElement('canvas');
  canvas.width = 1360;
  canvas.height = 880;
  const g = canvas.getContext('2d');
  const base = g.createLinearGradient(0, 0, 400, 880);
  base.addColorStop(0, '#080a12');
  base.addColorStop(1, '#0b0d16');
  g.fillStyle = base;
  g.fillRect(0, 0, 1360, 880);
  const [toneA, toneB, strength] = NEBULAE[sys.type] || [[118, 72, 60], [52, 72, 108], 0.2];
  const fbm = makeNoise(sys.id * 131 + 17);
  const low = document.createElement('canvas');
  low.width = 170;
  low.height = 110;
  const lg = low.getContext('2d');
  const img = lg.createImageData(170, 110);
  for (let j = 0; j < 110; j++) {
    for (let i = 0; i < 170; i++) {
      const a = Math.max(0, fbm(i * 0.03, j * 0.03, 1.7, 5) - 0.42) * 2.6 * strength;
      const b = Math.max(0, fbm(i * 0.022 + 9, j * 0.022, 4.2, 4) - 0.45) * 2.4 * strength;
      const dust = Math.max(0, fbm(i * 0.05 + 3, j * 0.05 + 5, 8.1, 4) - 0.5) * 2.2;
      const k = (j * 170 + i) * 4;
      for (let ch = 0; ch < 3; ch++) img.data[k + ch] = (toneA[ch] * a + toneB[ch] * b) * (1 - dust * 0.8);
      img.data[k + 3] = Math.min(255, (a + b) * 255 * (1 - dust * 0.6));
    }
  }
  lg.putImageData(img, 0, 0);
  g.imageSmoothingQuality = 'high';
  g.drawImage(low, 0, 0, 1360, 880);
  const r = random(sys.id * 977 + 5);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = tones[i % 3].replace('A', (0.08 + r() * r() * 0.6).toFixed(2));
    g.fillRect(r() * 1360, r() * 880, 1, 1);
  }
  for (let i = 0; i < 2; i++) {
    const x = 100 + r() * 1160;
    const y = 80 + r() * 720;
    g.save();
    g.translate(x, y);
    g.rotate(r() * TAU);
    g.scale(1, 0.32 + r() * 0.2);
    drawGlow(g, 0, 0, 16 + r() * 18, 'rgba(240, 222, 196, 0.34)', 'rgba(200, 190, 220, 0)');
    fillCircle(g, 0, 0, 1.6, 'rgba(255, 244, 222, 0.8)');
    g.restore();
  }
  return canvas;
}
