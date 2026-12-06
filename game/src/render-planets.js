// Lit procedural worlds: per-pixel terrain, seas, bands, craters, clouds, rings, terminator and atmosphere.
import { random } from './universe.js';

// Draw a world lit from screen angle `light`; the sprite is painted once per world, detail and light.
export function drawPlanet(c, p, x, y, scale = 1, light = -2.4, tint = WHITE, detail = 0) {
  const r = p.r * scale;
  detail = detail || Math.max(24, Math.min(320, Math.ceil((r * 1.1) / 16) * 16));
  const sprite = planetSprite(p, detail, light, tint);
  const k = r / detail;
  c.save();
  c.translate(x, y);
  c.rotate(sprite.tilt);
  c.drawImage(sprite.canvas, -sprite.cx * k, -sprite.cy * k, sprite.canvas.width * k, sprite.canvas.height * k);
  c.restore();
}

const WHITE = [1, 1, 1];
const sprites = new Map();

// Pigments: a ramp of [t, r, g, b] stops per world, its sea, air colour and strength, and rings.
const LOOKS = {
  ocean: { ramp: [[0, 14, 44, 56], [0.5, 31, 88, 90], [0.53, 88, 136, 118], [0.56, 112, 116, 82], [0.75, 139, 136, 98], [1, 186, 170, 128]], sea: 0.53, air: [140, 190, 220], airK: 0.9, clouds: 0.62 },
  ice: { ramp: [[0, 76, 102, 122], [0.45, 150, 178, 190], [0.75, 205, 222, 224], [1, 236, 242, 240]], air: [170, 205, 230], airK: 0.6, cracks: true },
  desert: { ramp: [[0, 92, 50, 33], [0.35, 150, 92, 52], [0.7, 205, 152, 96], [1, 232, 196, 140]], air: [235, 180, 140], airK: 0.35, dunes: true },
  lava: { ramp: [[0, 26, 19, 19], [0.5, 54, 36, 32], [1, 92, 62, 50]], air: [255, 120, 70], airK: 0.25, embers: true },
  gas: { ramp: [[0, 112, 74, 58], [0.3, 166, 120, 84], [0.55, 210, 176, 132], [0.8, 232, 214, 178], [1, 244, 234, 210]], air: [235, 210, 175], airK: 0.55, bands: true, rings: true },
  rock: { ramp: [[0, 58, 52, 49], [0.5, 120, 110, 100], [1, 182, 168, 150]], air: [200, 200, 200], airK: 0, craters: true },
  ruin: { ramp: [[0, 52, 50, 74], [0.5, 104, 99, 132], [1, 176, 168, 196]], air: [190, 180, 230], airK: 0.45, lights: true, rings: true },
};

export function planetSprite(p, R, light, tint = WHITE) {
  const seed = ([...(p.name || 'x')].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) + Math.round(p.r) * 131) >>> 0;
  const key = `${p.type}-${seed}-${R}-${light.toFixed(2)}-${tint.join()}`;
  if (sprites.has(key)) return sprites.get(key);
  const look = LOOKS[p.type] || LOOKS.rock;
  const rnd = random(seed);
  const tilt = look.rings ? -0.35 + rnd() * 0.25 : 0;
  // Light arrives slightly from the viewer's side so worlds read as gibbous rather than half-lit.
  const la = light - tilt;
  const L = norm([Math.cos(la), Math.sin(la), 0.42]);
  const ringN = norm([0, 1, -0.24 - rnd() * 0.08]);
  const ringOuter = look.rings ? 2.15 : 1;
  const halo = 1 + look.airK * 0.16 + 0.02;
  const halfW = Math.ceil(R * Math.max(halo, ringOuter)) + 2;
  const halfH = Math.ceil(R * Math.max(halo, look.rings ? ringOuter * Math.abs(ringN[2]) + 0.05 : 0)) + 2;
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
        alpha = 1;
        if (look.rings) {
          const shadow = ringShadow(ringN, L, x, y, z);
          for (let k = 0; k < 3; k++) rgb[k] *= shadow;
        }
        // Antialias the limb.
        alpha = Math.min(1, (1 - Math.sqrt(d2)) * R + 0.5);
      } else if (look.airK > 0 && d2 < halo * halo) {
        const d = Math.sqrt(d2);
        const t = (d - 1) / (halo - 1);
        const facing = Math.max(0, (x * L[0] + y * L[1]) / d) * 0.85 + 0.15;
        alpha = Math.pow(1 - t, 2.2) * look.airK * facing * 0.85;
        rgb = look.air.map((v, k) => v * tint[k]);
      }
      if (look.rings) {
        const ring = ringSample(ringN, L, fbm, x, y, d2, tint);
        if (ring && (d2 > 1 || ring.z > Math.sqrt(1 - d2))) {
          const a = ring.a;
          rgb = rgb ? rgb.map((v, k) => v * (1 - a) + ring.rgb[k] * a) : ring.rgb;
          alpha = alpha + a * (1 - alpha);
        }
      }
      if (!alpha) continue;
      const i = (py * canvas.width + px) * 4;
      img.data[i] = rgb[0];
      img.data[i + 1] = rgb[1];
      img.data[i + 2] = rgb[2];
      img.data[i + 3] = Math.min(255, alpha * 255);
    }
  }
  g.putImageData(img, 0, 0);
  const sprite = { canvas, cx: halfW, cy: halfH, tilt };
  sprites.set(key, sprite);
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
  } else if (look.dunes) {
    h = h * 0.75 + 0.25 * (0.5 + 0.5 * Math.sin(y * 16 + x * 4 + h * 8));
  } else if (look.cracks) {
    const vein = 1 - Math.abs(fbm(sx * 2, sy * 2, sz * 2, 3) * 2 - 1);
    h = h * 0.8 + Math.abs(y) * 0.25 - (vein > 0.93 ? 0.35 : 0);
  } else if (look.embers) {
    const vein = 1 - Math.abs(fbm(sx * 1.6 + 3, sy * 1.6, sz * 1.6, 4) * 2 - 1);
    if (vein > 0.86) glow = (vein - 0.86) / 0.14;
  } else if (look.lights) {
    const lon = Math.atan2(x, z);
    const grid = Math.abs(Math.sin(lon * 9)) < 0.07 || Math.abs(Math.sin(y * 12)) < 0.06;
    if (grid && h > 0.47) {
      h += 0.18;
      glow = 0.55;
    }
  }
  if (look.craters) {
    for (const [cv, size] of craters) {
      const d = Math.acos(Math.max(-1, Math.min(1, x * cv[0] + y * cv[1] + z * cv[2]))) / size;
      if (d < 1.15) h += d < 0.85 ? -0.12 : 0.16 * (1 - Math.abs(d - 1) / 0.15);
    }
  }
  if (look.sea != null) {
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
  let spec = 0;
  if (wet) {
    const rz = 2 * dot * z - L[2];
    spec = Math.pow(Math.max(0, rz), 36) * 0.9 * lit;
  }
  for (let k = 0; k < 3; k++) {
    let v = rgb[k] * (0.035 + lit * limb * tint[k] * 1.08);
    v += look.air[k] * tint[k] * rim * (0.08 + lit * 0.9);
    v += 255 * spec * tint[k];
    if (glow) v += (k === 0 ? 255 : k === 1 ? (look.lights ? 180 : 110) : (look.lights ? 90 : 40)) * glow * (1 - lit * 0.75);
    rgb[k] = v;
  }
  return rgb;
}

// Rings: banded density by radius, lit by the star and darkened where the world's shadow falls.
function ringSample(n, L, fbm, x, y, d2, tint) {
  const z = -(n[0] * x + n[1] * y) / n[2];
  const r = Math.sqrt(d2 + z * z);
  if (r < 1.35 || r > 2.15) return null;
  const band = fbm(r * 9, 0.5, 0.5, 3);
  let a = (0.25 + 0.75 * smooth(0.35, 0.65, band)) * smooth(1.35, 1.45, r) * (1 - smooth(2.0, 2.15, r));
  if (r > 1.78 && r < 1.84) a *= 0.15;
  const b = L[0] * x + L[1] * y + L[2] * z;
  const disc = b * b - (d2 + z * z - 1);
  const shade = disc > 0 && -b - Math.sqrt(disc) > 0 ? 0.12 : 1;
  const tone = 0.55 + 0.45 * fbm(r * 23, 2.5, 1.5, 2);
  const rgb = [222, 204, 170].map((v, k) => v * tone * shade * tint[k] * 0.92);
  return { a: a * 0.88, rgb, z };
}

function ringShadow(n, L, x, y, z) {
  const t = -(n[0] * x + n[1] * y + n[2] * z) / (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
  if (!(t > 0)) return 1;
  const r = Math.hypot(x + t * L[0], y + t * L[1], z + t * L[2]);
  return r > 1.4 && r < 2.1 ? 0.42 : 1;
}

// Seeded 3D value noise summed over octaves, sampled on the sphere so worlds have no seams.
export function makeNoise(seed) {
  const rnd = random(seed * 7 + 3);
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    perm[i] = i;
    vals[i] = rnd();
  }
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];
  const at = (x, y, z) => vals[perm[perm[perm[x & 255] + (y & 255)] + (z & 255)]];
  const lerp = (a, b, t) => a + (b - a) * t;
  const noise = (x, y, z) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fy = y - iy;
    const fz = z - iz;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    const w = fz * fz * (3 - 2 * fz);
    const a = lerp(lerp(at(ix, iy, iz), at(ix + 1, iy, iz), u), lerp(at(ix, iy + 1, iz), at(ix + 1, iy + 1, iz), u), v);
    const b = lerp(lerp(at(ix, iy, iz + 1), at(ix + 1, iy, iz + 1), u), lerp(at(ix, iy + 1, iz + 1), at(ix + 1, iy + 1, iz + 1), u), v);
    return lerp(a, b, w);
  };
  return (x, y, z, octaves = 4) => {
    let sum = 0;
    let amp = 0.5;
    let f = 1;
    let total = 0;
    for (let o = 0; o < octaves; o++) {
      sum += noise(x * f, y * f, z * f) * amp;
      total += amp;
      amp *= 0.5;
      f *= 2.07;
    }
    return sum / total;
  };
}

function ramp(stops, t) {
  let i = 1;
  while (i < stops.length - 1 && stops[i][0] < t) i++;
  const [t0, ...a] = stops[i - 1];
  const [t1, ...b] = stops[i];
  const k = Math.max(0, Math.min(1, (t - t0) / (t1 - t0 || 1)));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function smooth(a, b, x) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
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
