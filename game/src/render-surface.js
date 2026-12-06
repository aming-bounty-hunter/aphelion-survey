// Alien surfaces: a sky that follows the sun, the sister world, hazed ridges, sea or ground, sites, rover and instruments.
import { random } from './universe.js';
import { INK, drawText, drawLabel, drawInstrument, drawKeyRow, withHalo, edgeShade, fillShape, tracePath, drawGlow,
  formatDay, line, fillCircle } from './draw-kit.js';
import { drawIcon } from './icons.js';
import { drawPlanet, makeNoise } from './render-planets.js';
import { drawRover, drawDust, drawLander, drawDrone, drawSiteMarker, drawSampleMotes } from './render-rover.js';
import { drawFieldNotes, drawMessage, drawDiscoveryPlate } from './render-hud.js';
import { terrainSlopeAt, groundScreenY, surfaceDaylight, surfacePhase, solarPhaseLabel, ROVER_SCREEN_X } from './surface-environment.js';
import { siteRewardLabel, SAMPLE_CASE_SLOTS } from './rover.js';

export function drawSurface(c, s) {
  const { surface, rover } = s;
  const camera = rover.x - ROVER_SCREEN_X;
  const light = surfaceDaylight(surface);
  const look = LOOKS[surface.planet.type] || LOOKS.rock;
  const groundAt = (wx) => groundScreenY(surface, wx);
  const sun = sunPosition(surface);
  const horizon = mix(mix(NIGHT[2], look.sky[2], light), look.dusk, duskAmount(sun, light) * 0.9);
  drawSky(c, s, surface, look, light, sun);
  drawRidges(c, surface, look, camera, light, horizon, sun);
  if (surface.planet.type === 'ocean') drawSea(c, look, camera, light, horizon, sun);
  drawGround(c, surface, look, camera, light, groundAt, sun);
  drawLander(c, -camera, groundAt(0) + 4, s.elapsed, 1 - light);
  // Labels name each site; the one in reach turns into the action prompt.
  const labels = [];
  const atLander = !rover.site && Math.abs(rover.x) < 85;
  if (Math.abs(camera) < 900) labels.push([-camera, groundAt(0) - 112, 'Lander', atLander ? 'hold E · lift off · 4 fuel' : 'return here to lift off', atLander]);
  for (const site of surface.sites) {
    const x = site.x - camera;
    if (site.hidden || x < -120 || x > 1400) continue;
    drawSiteMarker(c, site, x, groundAt(site.x) + 2, s.elapsed);
    const near = site === rover.site;
    labels.push([x, groundAt(site.x) - (site.type === 'vault' ? 150 : 116), site.name, near ? 'hold E to sample' : site.sampled ? 'sampled' : siteRewardLabel(site), near]);
  }
  for (const [x, y, title, sub, hot] of labels) {
    withHalo(c, () => {
      drawText(c, title, x, y, hot ? 32 : 26, INK.bone, 'italic', 'center');
      drawText(c, sub, x, y + 22, hot ? 18 : 16, hot ? INK.signal : sub === 'sampled' ? INK.ash : '#ffd9b0', 'mono', 'center');
    });
  }
  drawDust(c, rover, camera, groundAt, look.dust);
  const roverY = groundAt(rover.x) + 6;
  if (rover.progress > 0 && rover.site) drawSampleMotes(c, rover.site.x - camera, groundAt(rover.site.x) - 30, ROVER_SCREEN_X - 36 * rover.facing, roverY - 70, rover.progress, s.elapsed);
  drawRover(c, ROVER_SCREEN_X, roverY, -Math.atan(terrainSlopeAt(surface, rover.x)), rover.facing, 1 - light, s.elapsed, rover.speed);
  if (rover.progress > 0) drawHoldRing(c, ROVER_SCREEN_X, roverY - 44, rover.progress / (rover.site ? 1.5 : 1.2));
  const drone = rover.drone;
  if (drone && drone.active) drawDrone(c, drone.x - camera, groundAt(drone.x) - 70 - drone.height, groundAt(drone.x), s.elapsed);
  drawSurfaceHud(c, s, surface, rover, light);
}

const NIGHT = [[4, 6, 12], [10, 16, 32], [22, 29, 51]];
// Per world type: sky top, middle and horizon by day and at dusk, the ground and its dust.
const LOOKS = {
  ocean: { sky: [[44, 84, 112], [143, 179, 184], [233, 214, 184]], dusks: [[30, 40, 82], [150, 96, 124], [255, 170, 110]], ground: [38, 62, 66], dust: '200, 214, 206' },
  desert: { sky: [[90, 74, 110], [201, 154, 130], [243, 211, 163]], dusks: [[44, 30, 70], [172, 86, 96], [255, 176, 96]], ground: [110, 66, 48], dust: '232, 196, 150' },
  ice: { sky: [[48, 80, 122], [159, 191, 208], [232, 238, 240]], dusks: [[32, 46, 96], [138, 118, 170], [255, 192, 172]], ground: [86, 120, 138], dust: '230, 238, 240' },
  lava: { sky: [[58, 34, 48], [138, 74, 62], [232, 154, 98]], dusks: [[28, 14, 28], [118, 38, 44], [255, 120, 60]], ground: [44, 32, 34], dust: '200, 160, 140' },
  rock: { sky: [[58, 58, 82], [143, 132, 148], [220, 193, 172]], dusks: [[36, 34, 66], [148, 94, 110], [250, 170, 120]], ground: [76, 70, 78], dust: '214, 200, 186' },
  gas: { sky: [[58, 52, 86], [154, 127, 146], [236, 198, 168]], dusks: [[40, 32, 70], [150, 100, 130], [250, 180, 130]], ground: [70, 62, 84], dust: '220, 206, 196' },
  ruin: { sky: [[38, 51, 79], [111, 138, 142], [220, 199, 158]], dusks: [[28, 40, 72], [120, 108, 130], [245, 190, 130]], ground: [56, 72, 76], dust: '214, 206, 186' },
};
for (const look of Object.values(LOOKS)) look.dusk = look.dusks[2];
const LANDMARKS = {
  ice: (x, b, h) => [x - 14, b, x - 3, b - h, x + 4, b - h * 0.7, x + 16, b],
  desert: (x, b, h) => [x - 50, b, x - 36, b - h * 0.6, x + 34, b - h * 0.62, x + 50, b],
  lava: (x, b, h) => [x - 70, b, x - 12, b - h, x + 12, b - h, x + 70, b],
  ruin: (x, b, h) => [x - 14, b, x - 14, b - h, x + 14, b - h, x + 14, b - h * 0.5, x + 36, b - h * 0.5, x + 36, b],
  ocean: (x, b, h) => [x - 22, b, x - 16, b - h * 0.8, x + 10, b - h * 0.85, x + 20, b],
};
const noises = new Map();

function mix(a, b, t) {
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * Math.max(0, Math.min(1, t)));
}

const rgb = (v, alpha = 1) => `rgba(${v.map(Math.round).join(', ')}, ${alpha})`;

// The sun rises on the right, crosses the sky and sets on the left as the local day turns.
function sunPosition(surface) {
  const a = surfacePhase(surface) * Math.PI * 2;
  return { x: 640 + Math.cos(a) * 560, y: 560 - Math.sin(a) * 430, up: Math.sin(a) };
}

function duskAmount(sun, light) {
  return Math.max(0, 1 - Math.abs(sun.up) * 1.9) * (0.5 + light * 0.5);
}

function drawSky(c, s, surface, look, light, sun) {
  const dusk = duskAmount(sun, light);
  const g = c.createLinearGradient(0, 0, 0, 600);
  look.sky.forEach((tone, i) => g.addColorStop(i / 2, rgb(mix(mix(NIGHT[i], tone, light), look.dusks[i], dusk))));
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 800);
  const stars = random(Math.floor(surface.seed));
  for (let i = 0; i < 170; i++) {
    c.fillStyle = `rgba(255, 250, 240, ${(0.15 + stars() * 0.7) * Math.max(0, 1 - light * 1.6)})`;
    c.fillRect(stars() * 1280, stars() * 520, 1.5, 1.5);
  }
  if (sun.up > -0.12) {
    c.globalCompositeOperation = 'lighter';
    drawGlow(c, sun.x, sun.y, 620, rgb(look.dusk, 0.2 + dusk * 0.35), rgb(look.dusk, 0));
    drawGlow(c, sun.x, sun.y, 150, 'rgba(255, 244, 220, 0.9)', 'rgba(255, 220, 180, 0)');
    c.globalCompositeOperation = 'source-over';
    fillCircle(c, sun.x, sun.y, 22, '#fff6e4');
  }
  // The sister world hangs over the horizon, lit from wherever the sun now is.
  const sys = s.systems[s.system];
  const other = sys.planets.find((q) => q.id !== surface.planet.id && (q.type === 'gas' || q.r > 60)) || sys.planets[1];
  const px = 930 - (s.rover.x * 0.015);
  const py = 230;
  const shown = { ...other, r: other.type === 'gas' ? 150 : 120 };
  c.globalAlpha = 0.55 + light * 0.45;
  drawPlanet(c, shown, px, py, 1, Math.atan2(sun.y - py, sun.x - px), [1, 0.92, 0.82], 176);
  c.globalAlpha = 1;
}

// Three ridgelines from seeded noise, each hazed toward the horizon colour with distance, rim-lit on the sun side.
function drawRidges(c, surface, look, camera, light, horizon, sun) {
  const key = Math.floor(surface.seed);
  if (!noises.has(key)) noises.set(key, makeNoise(key));
  const fbm = noises.get(key);
  const ground = mix(NIGHT[1], look.ground, 0.35 + light * 0.65);
  const layers = [[440, 170, 0.05, 0.72, 0.0016], [520, 120, 0.16, 0.48, 0.0032], [585, 70, 0.34, 0.24, 0.006]];
  layers.forEach(([base, amp, parallax, haze, freq], index) => {
    const points = [0, 800];
    for (let x = -8; x <= 1288; x += 8) {
      const n = fbm((x + camera * parallax) * freq, index * 7.3, 0.5, 5);
      const peak = index === 1 ? Math.pow(1 - Math.abs(n * 2 - 1), 1.6) : n;
      points.push(x, base - peak * amp);
    }
    points.push(1288, 800);
    const tone = mix(ground, horizon, haze);
    const fill = c.createLinearGradient(0, base - amp, 0, base + 120);
    fill.addColorStop(0, rgb(mix(tone, horizon, 0.12)));
    fill.addColorStop(1, rgb(mix(tone, NIGHT[0], 0.25)));
    fillShape(c, points, fill);
    if (sun.up > -0.1) {
      tracePath(c, points.slice(2, -2), false);
      c.strokeStyle = rgb(look.dusk, 0.18 * light * (1 - haze * 0.5));
      c.lineWidth = 1.5;
      c.stroke();
    }
    if (index === 1) {
      const shape = LANDMARKS[surface.planet.type] || LANDMARKS.desert;
      const r = random(key + 404);
      for (let i = 0; i < 8; i++) {
        const x = ((((i * 290 + r() * 120 - camera * 0.26) % 2320) + 2320) % 2320) - 200;
        const h = 50 + r() * 100;
        fillShape(c, shape(x, 560, h), rgb(mix(tone, NIGHT[0], 0.15)));
        if (surface.planet.type === 'lava') drawGlow(c, x, 560 - h, 18, 'rgba(255, 120, 60, 0.6)');
      }
    }
  });
}

function drawSea(c, look, camera, light, horizon, sun) {
  const g = c.createLinearGradient(0, 566, 0, 660);
  g.addColorStop(0, rgb(mix(horizon, [20, 50, 60], 0.35)));
  g.addColorStop(1, rgb(mix([18, 40, 48], NIGHT[0], 1 - light)));
  c.fillStyle = g;
  c.fillRect(0, 566, 1280, 100);
  for (let i = 0; i < 9; i++) {
    const y = 572 + i * i * 1.2 + i * 3;
    c.fillStyle = `rgba(239, 230, 208, ${0.05 + 0.1 * light})`;
    c.fillRect(((i * 173 - camera * (0.3 + i * 0.04)) % 300) - 300, y, 1600, 1);
  }
  if (sun.up < -0.1) return;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const y = 570 + i * 3.4;
    const w = 10 + i * 2.6 + Math.sin(i * 1.7 + camera * 0.02) * 8;
    c.fillStyle = rgb(look.dusk, 0.5 * (1 - i / 26));
    c.fillRect(sun.x - w / 2 + Math.sin(i * 2.3) * 10, y, w, 1.6);
  }
  c.globalCompositeOperation = 'source-over';
}

function drawGround(c, surface, look, camera, light, groundAt, sun) {
  const edge = [];
  for (let x = -10; x <= 1290; x += 8) edge.push(x, groundAt(camera + x));
  const ground = mix(NIGHT[1], look.ground, 0.3 + light * 0.7);
  const g = c.createLinearGradient(0, 560, 0, 800);
  g.addColorStop(0, rgb(ground));
  g.addColorStop(1, rgb(mix(ground, NIGHT[0], 0.7)));
  fillShape(c, [-10, 800, ...edge, 1290, 800], g);
  tracePath(c, edge, false);
  c.strokeStyle = rgb(mix(look.dusk, [255, 255, 255], 0.3), 0.18 + light * 0.3);
  c.lineWidth = 2;
  c.stroke();
  for (let band = 1; band < 6; band++) {
    tracePath(c, edge.map((v, i) => (i % 2 ? v + band * 26 + Math.sin((camera + edge[i - 1]) * 0.01 + band) * 5 : v)), false);
    c.strokeStyle = `rgba(0, 0, 0, ${0.12 + band * 0.02})`;
    c.lineWidth = 1;
    c.stroke();
  }
  const gravel = random(Math.floor(surface.seed) + 99);
  const side = sun.x < 640 ? -1 : 1;
  for (let i = 0; i < 150; i++) {
    const wx = gravel() * 2400 - 300;
    const depth = gravel() * 130;
    const size = 1.5 + gravel() * 4 + depth * 0.05;
    const x = wx - camera;
    if (x < -20 || x > 1300) continue;
    const y = groundAt(wx) + 10 + depth;
    c.fillStyle = 'rgba(5, 6, 10, 0.5)';
    c.beginPath();
    c.ellipse(x, y, size * 1.6, size * 0.8, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = rgb(mix(ground, [239, 230, 208], 0.25 + light * 0.25));
    c.beginPath();
    c.ellipse(x + side * size * 0.4, y - size * 0.25, size * 0.9, size * 0.45, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (surface.planet.type !== 'lava') return;
  tracePath(c, edge.map((v, i) => (i % 2 ? v + 70 + Math.sin((camera + edge[i - 1]) * 0.012) * 6 : v)), false);
  c.strokeStyle = '#ff7a3a';
  c.lineWidth = 3;
  c.stroke();
}

// The sun dial: a half-circle horizon with ticks and the sun's place on it; below the line it is night.
function drawSunDial(c, x, y, surface, light) {
  const a = surfacePhase(surface) * Math.PI * 2;
  drawLabel(c, 'Sun', x - 34, 686, INK.ash);
  line(c, x - 40, y, x + 40, y, INK.ash, 1);
  c.strokeStyle = 'rgba(239, 230, 208, 0.5)';
  c.lineWidth = 1;
  c.beginPath();
  c.arc(x, y, 30, Math.PI, Math.PI * 2);
  c.stroke();
  for (let i = 0; i <= 6; i++) {
    const t = Math.PI + (i * Math.PI) / 6;
    line(c, x + Math.cos(t) * 30, y + Math.sin(t) * 30, x + Math.cos(t) * 25, y + Math.sin(t) * 25, INK.ash, 1);
  }
  fillCircle(c, x + Math.cos(a) * 30, y - Math.sin(a) * 30, 5, Math.sin(a) > 0 ? INK.signal : INK.smoke);
  withHalo(c, () => drawText(c, solarPhaseLabel(surface).toLowerCase(), x, y + 24, 16, light > 0.4 ? INK.bone : INK.ash, 'mono', 'center'));
}

// A vernier ring fills around the rover while E is held.
function drawHoldRing(c, x, y, progress) {
  c.strokeStyle = 'rgba(239, 230, 208, 0.25)';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(x, y, 62, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = INK.signal;
  c.beginPath();
  c.arc(x, y, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress));
  c.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    line(c, x + Math.cos(a) * 66, y + Math.sin(a) * 66, x + Math.cos(a) * (i % 6 ? 70 : 75), y + Math.sin(a) * (i % 6 ? 70 : 75), 'rgba(239, 230, 208, 0.5)', 1);
  }
}

function drawSurfaceHud(c, s, surface, rover, light) {
  edgeShade(c, 0, 0, 1280, 150, 'up', 0.55);
  edgeShade(c, 0, 640, 1280, 160, 'down', 0.85);
  edgeShade(c, 920, 0, 360, 520, 'right', 0.55);
  const planet = surface.planet;
  withHalo(c, () => {
    drawText(c, planet.name, 40, 76, 52, INK.bone, 'italic');
    drawText(c, `${planet.type} world · ${solarPhaseLabel(surface).toLowerCase()} · ${surface.palette.hazard}`, 42, 106, 16, INK.ash);
    drawLabel(c, 'Sample case', 1240, 50, INK.ash, 'right');
    drawText(c, 'lab analysis on ascent', 1240, 116, 16, INK.ash, 'mono', 'right');
  });
  for (let i = 0; i < SAMPLE_CASE_SLOTS; i++) {
    const x = 1036 + i * 42;
    const sample = rover.samples[i];
    c.strokeStyle = sample ? INK.bone : INK.smoke;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(x, 64, 26, 30, 13);
    c.stroke();
    if (sample) {
      c.fillStyle = INK.signal;
      c.beginPath();
      c.roundRect(x + 5, 75, 16, 14, 7);
      c.fill();
    }
  }
  const kinds = ['SURFACE', 'HAZARD', 'RELIC', 'CONTRACT', 'DISCOVERY'];
  drawFieldNotes(c, s, s.log.filter((e) => kinds.includes(e.kind)).slice(0, 3), 968, 186, '');
  const low = rover.battery < 25;
  const climb = terrainSlopeAt(surface, rover.x) * Math.sign(rover.speed || 1);
  let status = light > 0.5 && Math.abs(rover.speed) < 10 ? 'solar charging' : 'cruising';
  if (climb > 0.12 && Math.abs(rover.speed) > 10) status = `climbing ${Math.round((Math.atan(climb) * 180) / Math.PI)}° · heavy drain`;
  else if (light < 0.35) status = 'night · headlight on';
  const airborne = rover.drone && rover.drone.active;
  withHalo(c, () => {
    drawInstrument(c, 'Battery', String(Math.ceil(rover.battery)), '%', 40, 724, rover.battery / 100, low ? INK.signal : INK.bone, 170);
    drawText(c, status, 150, 686, 16, low ? INK.signal : INK.ash);
    drawInstrument(c, 'Fuel', String(Math.ceil(s.fuel)), `/${s.maxFuel}`, 430, 724, s.fuel / s.maxFuel, s.fuel < 8 ? INK.signal : INK.bone);
    drawInstrument(c, 'Data', String(s.data), '', 610, 724, null);
    drawInstrument(c, 'Day', formatDay(s.days), '/60', 740, 724, s.days / 60);
    drawLabel(c, 'Drone', 930, 686, INK.ash);
    drawIcon(c, 'scan', 942, 714, 22, airborne ? INK.signal : INK.bone);
    drawText(c, airborne ? 'aloft' : 'ready', 964, 721, 18, airborne ? INK.signal : INK.bone);
    drawText(c, '8% a flight', 930, 754, 16, INK.ash);
  });
  drawSunDial(c, 1150, 736, surface, light);
  drawKeyRow(c, [['A D', 'drive'], ['HOLD E', 'sample or lift off'], ['Q', 'drone'], ['CLICK', 'drive to'], ['J', 'journal']], 40, 786, INK.bone, INK.ash, 22);
  if (s.event && s.event.time > 0) drawDiscoveryPlate(c, s.event.title, s.event.detail, 6 - s.event.time, s.event.time, 'life', 'SAMPLED', s.event.reward);
  if (s.message && s.message.time > 0) drawMessage(c, s.message, 620);
}
