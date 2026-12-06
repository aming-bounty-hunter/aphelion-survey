// Lit procedural worlds: per-pixel terrain, seas, bands, craters, clouds, rings, terminator and atmosphere.
import { random } from './universe.js';

// Draw a world lit from screen angle `light`; the sprite is painted once per world, detail and light.
export function drawPlanet(c, p, x, y, scale = 1, light = -2.4, tint = WHITE, detail = 0) {
  const r = p.r * scale;
  const sprite = planetSprite(p, detail || Math.max(24, Math.min(320, Math.ceil((r * 1.1) / 16) * 16)), light, tint);
  if (!sprite) {
    // Until its portrait is painted (one world every other frame), a world shows as a disc lit from the same side.
    const [, red, green, blue] = (LOOKS[p.type] || LOOKS.rock).ramp[2];
    const g = c.createRadialGradient(x + Math.cos(light) * r * 0.45, y + Math.sin(light) * r * 0.45, r * 0.1, x, y, r);
    g.addColorStop(0, `rgb(${red}, ${green}, ${blue})`);
    g.addColorStop(1, '#07080c');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    return;
  }
  const k = r / sprite.R;
  c.save();
  c.translate(x, y);
  c.rotate(sprite.tilt);
  c.drawImage(sprite.canvas, -sprite.cx * k, -sprite.cy * k, sprite.canvas.width * k, sprite.canvas.height * k);
  c.restore();
}

const WHITE = [1, 1, 1];
const sprites = new Map();
let lastPainted = -1e9;

// Pigments: a ramp of [t, r, g, b] stops per world, sea level, air colour and strength, and the world's features.
const LOOKS = {
  ocean: { ramp: [[0, 14, 44, 56], [0.5, 31, 88, 90], [0.53, 88, 136, 118], [0.56, 112, 116, 82], [0.75, 139, 136, 98], [1, 186, 170, 128]], sea: 0.53, air: [140, 190, 220], airK: 0.9, clouds: 1 },
  ice: { ramp: [[0, 76, 102, 122], [0.45, 150, 178, 190], [0.75, 205, 222, 224], [1, 236, 242, 240]], air: [170, 205, 230], airK: 0.6, cracks: 1 },
  desert: { ramp: [[0, 92, 50, 33], [0.35, 150, 92, 52], [0.7, 205, 152, 96], [1, 232, 196, 140]], air: [235, 180, 140], airK: 0.35, dunes: 1 },
  lava: { ramp: [[0, 26, 19, 19], [0.5, 54, 36, 32], [1, 92, 62, 50]], air: [255, 120, 70], airK: 0.25, embers: 1 },
  gas: { ramp: [[0, 112, 74, 58], [0.3, 166, 120, 84], [0.55, 210, 176, 132], [0.8, 232, 214, 178], [1, 244, 234, 210]], air: [235, 210, 175], airK: 0.55, bands: 1, rings: 1 },
  rock: { ramp: [[0, 58, 52, 49], [0.5, 120, 110, 100], [1, 182, 168, 150]], air: [200, 200, 200], airK: 0, craters: 1 },
  ruin: { ramp: [[0, 52, 50, 74], [0.5, 104, 99, 132], [1, 176, 168, 196]], air: [190, 180, 230], airK: 0.45, lights: 1, rings: 1 },
};

export function planetSprite(p, R, light, tint = WHITE) {
  const seed = ([...(p.name || 'x')].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) + Math.round(p.r) * 131) >>> 0;
  const key = `${p.type}-${seed}-${R}-${light.toFixed(2)}-${tint}`;
  if (sprites.has(key)) return sprites.get(key);
  if (performance.now() - lastPainted < 30) return null;
  const look = LOOKS[p.type] || LOOKS.rock;
  const rnd = random(seed);
  const tilt = look.rings ? -0.35 + rnd() * 0.25 : 0;
  // Light arrives slightly from the viewer's side so worlds read as gibbous rather than half-lit.
  const L = norm([Math.cos(light - tilt), Math.sin(light - tilt), 0.42]);
  const ringN = norm([0, 1, -0.24 - rnd() * 0.08]);
  const halo = 1.02 + look.airK * 0.16;
  const halfW = Math.ceil(R * Math.max(halo, look.rings ? 2.15 : 0)) + 2;
  const halfH = Math.ceil(R * Math.max(halo, look.rings ? 2.15 * Math.abs(ringN[2]) + 0.05 : 0)) + 2;
  const canvas = document.createElement('canvas');
  canvas.width = halfW * 2;
  canvas.height = halfH * 2;
  const g = canvas.getContext('2d');
  const img = g.createImageData(canvas.width, canvas.height);
  const fbm = makeNoise(seed);
  const off = [rnd() * 50, rnd() * 50, rnd() * 50];
  const craters = Array.from({ length: 9 }, () => [norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), 0.08 + rnd() * 0.22]);
  for (let py = 0; py < canvas.height; py++) {
    for (let px = 0; px < canvas.width; px++) {
      const x = (px + 0.5 - halfW) / R;
      const y = (py + 0.5 - halfH) / R;
      const d2 = x * x + y * y;
      let rgb = null;
      let alpha = 0;
      if (d2 <= 1) {
        const z = Math.sqrt(1 - d2);
        rgb = shadeSurface(look, fbm, off, craters, x, y, z, L, tint);
        if (look.rings) rgb = rgb.map((v) => v * ringShadow(ringN, L, x, y, z));
        alpha = Math.min(1, (1 - Math.sqrt(d2)) * R + 0.5);
      } else if (look.airK && d2 < halo * halo) {
        // The atmosphere's rim, brightest on the lit limb.
        const d = Math.sqrt(d2);
        alpha = Math.pow(1 - (d - 1) / (halo - 1), 2.2) * look.airK * (Math.max(0, (x * L[0] + y * L[1]) / d) * 0.85 + 0.15) * 0.85;
        rgb = look.air.map((v, k) => v * tint[k]);
      }
      const ring = look.rings && ringSample(ringN, L, fbm, x, y, d2, tint);
      if (ring && (d2 > 1 || ring.z > Math.sqrt(1 - d2))) {
        rgb = rgb ? rgb.map((v, k) => v * (1 - ring.a) + ring.rgb[k] * ring.a) : ring.rgb;
        alpha += ring.a * (1 - alpha);
      }
      if (!alpha) continue;
      const i = (py * canvas.width + px) * 4;
      img.data.set([rgb[0], rgb[1], rgb[2], Math.min(255, alpha * 255)], i);
    }
  }
  g.putImageData(img, 0, 0);
  const sprite = { canvas, cx: halfW, cy: halfH, tilt, R };
  sprites.set(key, sprite);
  lastPainted = performance.now();
  return sprite;
}

// One surface pixel: albedo from the world's pigments, then light, limb, sea glint, air and night glow.
function shadeSurface(look, fbm, off, craters, x, y, z, L, tint) {
  const sx = x * 1.7 + off[0];
  const sy = y * 1.7 + off[1];
  const sz = z * 1.7 + off[2];
  let h = fbm(sx, sy, sz, 5);
  let glow = 0;
  let wet = false;
  if (look.bands) {
    const warp = fbm(sx * 1.4, sy * 3, sz * 1.4, 3);
    h = 0.5 + 0.32 * Math.sin(y * 10 + warp * 5) + 0.14 * Math.sin(y * 27 + warp * 9);
    const storm = Math.hypot((x - 0.28) * 1.2, (y - 0.32) * 2.6);
    if (storm < 0.16) h = 0.15 + storm * 2;
  } else if (look.dunes) h = h * 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(y * 16 + x * 4 + h * 8));
  else if (look.cracks) h = h * 0.8 + Math.abs(y) * 0.25 - (1 - Math.abs(fbm(sx * 2, sy * 2, sz * 2, 3) * 2 - 1) > 0.93 ? 0.35 : 0);
  else if (look.embers) glow = Math.max(0, (1 - Math.abs(fbm(sx * 1.6 + 3, sy * 1.6, sz * 1.6, 4) * 2 - 1) - 0.86) / 0.14);
  else if (look.lights && h > 0.47 && (Math.abs(Math.sin(Math.atan2(x, z) * 9)) < 0.07 || Math.abs(Math.sin(y * 12)) < 0.06)) {
    // Ruin worlds: a grid of ancient structures, lit amber on the night side.
    h += 0.18;
    glow = 0.55;
  }
  if (look.craters) {
    for (const [cv, size] of craters) {
      const d = Math.acos(Math.max(-1, Math.min(1, x * cv[0] + y * cv[1] + z * cv[2]))) / size;
      if (d < 1.15) h += d < 0.85 ? -0.12 : 0.16 * (1 - Math.abs(d - 1) / 0.15);
    }
  }
  if (look.sea) {
    wet = h < look.sea;
    if (Math.abs(y) > 0.8 + fbm(sx * 3, sy, sz, 2) * 0.12) h = 0.98;
  }
  const rgb = ramp(look.ramp, Math.max(0, Math.min(1, h)));
  if (look.clouds) {
    const cloud = smooth(0.5, 0.7, fbm(sx * 1.3 + 9, sy * 2.6, sz * 1.3, 4));
    for (let k = 0; k < 3; k++) rgb[k] += (232 - rgb[k]) * cloud * 0.85;
    if (cloud > 0.2) wet = false;
  }
  const dot = x * L[0] + y * L[1] + z * L[2];
  const lit = Math.pow(smooth(-0.18, 1, dot), 1.25);
  const limb = 0.72 + 0.28 * z;
  const rim = Math.pow(1 - z, 2.6) * look.airK;
  const spec = wet ? Math.pow(Math.max(0, 2 * dot * z - L[2]), 36) * 0.9 * lit : 0;
  const ember = look.lights ? [255, 180, 90] : [255, 110, 40];
  return rgb.map((v, k) => v * (0.035 + lit * limb * tint[k] * 1.08) + look.air[k] * tint[k] * rim * (0.08 + lit * 0.9)
    + 255 * spec * tint[k] + ember[k] * glow * (1 - lit * 0.75));
}

// Rings: banded density by radius, lit by the star and darkened where the world's shadow falls.
function ringSample(n, L, fbm, x, y, d2, tint) {
  const z = -(n[0] * x + n[1] * y) / n[2];
  const r = Math.sqrt(d2 + z * z);
  if (r < 1.35 || r > 2.15) return null;
  let a = (0.25 + 0.75 * smooth(0.35, 0.65, fbm(r * 9, 0.5, 0.5, 3))) * smooth(1.35, 1.45, r) * (1 - smooth(2.0, 2.15, r));
  if (r > 1.78 && r < 1.84) a *= 0.15;
  const b = L[0] * x + L[1] * y + L[2] * z;
  const disc = b * b - (d2 + z * z - 1);
  const shade = disc > 0 && -b - Math.sqrt(disc) > 0 ? 0.12 : 1;
  const tone = 0.55 + 0.45 * fbm(r * 23, 2.5, 1.5, 2);
  return { a: a * 0.88, rgb: [222, 204, 170].map((v, k) => v * tone * shade * tint[k] * 0.92), z };
}

function ringShadow(n, L, x, y, z) {
  const t = -(n[0] * x + n[1] * y + n[2] * z) / (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
  const r = t > 0 ? Math.hypot(x + t * L[0], y + t * L[1], z + t * L[2]) : 0;
  return r > 1.4 && r < 2.1 ? 0.42 : 1;
}

// Seeded 3D value noise summed over octaves, sampled on the sphere so worlds have no seams.
export function makeNoise(seed) {
  const rnd = random(seed * 7 + 3);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  const vals = perm.map(() => rnd());
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  const P = new Uint8Array([...perm, ...perm]);
  const at = (x, y, z) => vals[P[P[P[x & 255] + (y & 255)] + (z & 255)]];
  const lerp = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, z) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const [u, v, w] = [x - ix, y - iy, z - iz].map((f) => f * f * (3 - 2 * f));
    const plane = (k) => lerp(lerp(at(ix, iy, k), at(ix + 1, iy, k), u), lerp(at(ix, iy + 1, k), at(ix + 1, iy + 1, k), u), v);
    return lerp(plane(iz), plane(iz + 1), w);
  };
  return (x, y, z, octaves = 4) => {
    let sum = 0;
    let amp = 0.5;
    let total = 0;
    for (let o = 0, f = 1; o < octaves; o++, f *= 2.07, amp *= 0.5) {
      sum += noise(x * f, y * f, z * f) * amp;
      total += amp;
    }
    return sum / total;
  };
}

function ramp(stops, t) {
  let i = 1;
  while (i < stops.length - 1 && stops[i][0] < t) i++;
  const a = stops[i - 1];
  const b = stops[i];
  const k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)));
  return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function norm(v) {
  const l = Math.hypot(...v) || 1;
  return v.map((k) => k / l);
}

// A small airless moon: a lit gradient disc, cheap enough to draw every frame.
export function drawMoon(c, x, y, r, light) {
  const g = c.createRadialGradient(x + Math.cos(light) * r * 0.5, y + Math.sin(light) * r * 0.5, r * 0.1, x, y, r * 1.05);
  g.addColorStop(0, '#d8d0c0');
  g.addColorStop(0.55, '#7d766c');
  g.addColorStop(1, '#141418');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
