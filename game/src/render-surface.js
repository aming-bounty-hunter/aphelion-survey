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
  const look = lookFor(surface.planet.type);
  const groundAt = (wx) => groundScreenY(surface, wx);
  const a = surfacePhase(surface) * Math.PI * 2;
  const sun ={ x: 640 + Math.cos(a) * 560, y: 560 - Math.sin(a) * 430, up: Math.sin(a) };
  const dusk = Math.max(0, 1 - Math.abs(sun.up) * 1.9) * (0.5 + light * 0.5);
  const horizon = mix(mix(NIGHT[2], look.sky[2], light), look.dusk, dusk * 0.9);
  drawSky(c, s, surface, look, light, sun, dusk);
  drawRidges(c, surface, look, camera, light, horizon, sun);
  if (surface.planet.type === 'ocean') drawSea(c, look, camera, light, horizon, sun);
  drawGround(c, surface, look, camera, light, groundAt, sun);
  drawLander(c, -camera, groundAt(0) + 4, s.elapsed, 1 - light);
  const atLander = !rover.site && Math.abs(rover.x) < 85;
  const labels = [[-camera, groundAt(0) - 112, 'Lander', atLander ? 'hold E · lift off · 4 fuel' : 'return here to lift off', atLander]];
  for (const site of surface.sites) {
    const x = site.x - camera;
    if (site.hidden || x < -120 || x > 1400) continue;
    drawSiteMarker(c, site, x, groundAt(site.x) + 2, s.elapsed);
    const near = site === rover.site;
    labels.push([x, groundAt(site.x) - (site.type === 'vault' ? 150 : 116), site.name, near ? 'hold E to sample' : site.sampled ? 'sampled' : siteRewardLabel(site), near]);
  }
  drawDust(c, rover, camera, groundAt, look.dust.join(', '));
  const roverY = groundAt(rover.x) + 6;
  if (rover.progress > 0 && rover.site) drawSampleMotes(c, rover.site.x - camera, groundAt(rover.site.x) - 30, ROVER_SCREEN_X - 36 * rover.facing, roverY - 70, rover.progress, s.elapsed);
  drawRover(c, ROVER_SCREEN_X, roverY, -Math.atan(terrainSlopeAt(surface, rover.x)), rover.facing, 1 - light, s.elapsed, rover.speed);
  if (rover.progress > 0) drawHoldRing(c, ROVER_SCREEN_X, roverY - 44, rover.progress / (rover.site ? 1.5 : 1.2));
  const drone = rover.drone;
  if (drone && drone.active) drawDrone(c, drone.x - camera, groundAt(drone.x) - 70 - drone.height, groundAt(drone.x), s.elapsed);
  for (const [x, y, title, sub, hot] of labels) {
    withHalo(c, () => {
      drawText(c, title, x, y, hot ? 32 : 26, INK.bone, 'italic', 'center');
      drawText(c, sub, x, y + 22, hot ? 18 : 16, hot ? INK.signal : sub === 'sampled' ? INK.ash : '#ffd9b0', 'mono', 'center');
    }, hot ? 12 : 7);
  }
  drawSurfaceHud(c, s, surface, rover, light);
}

const NIGHT = [[4, 6, 12], [10, 16, 32], [22, 29, 51]];
// Per world type, as hex: day sky (top, middle, horizon), dusk sky (top, middle, horizon), ground, dust.
const LOOKS = {
  ocean: '2c5470 8fb3b8 e9d6b8 1e2852 96607c ffaa6e 263e42 c8d6ce',
  desert: '5a4a6e c99a82 f3d3a3 2c1e46 ac5660 ffb060 6e4230 e8c496',
  ice: '30507a 9fbfd0 e8eef0 202e60 8a76aa ffc0ac 56788a e6eef0',
  lava: '3a2230 8a4a3e e89a62 1c0e1c 76262c ff783c 2c2022 c8a08c',
  rock: '3a3a52 8f8494 dcc1ac 242242 945e6e faaa78 4c464e d6c8ba',
  gas: '3a3456 9a7f92 ecc6a8 282046 966482 fab482 463e54 dccec4',
  ruin: '26334f 6f8a8e dcc79e 1c2848 786c82 f5be82 38484c d6ceba',
};
const LANDMARKS = {
  ice: (x, b, h) => [x - 14, b, x - 3, b - h, x + 4, b - h * 0.7, x + 16, b],
  desert: (x, b, h) => [x - 50, b, x - 36, b - h * 0.6, x + 34, b - h * 0.62, x + 50, b],
  lava: (x, b, h) => [x - 70, b, x - 12, b - h, x + 12, b - h, x + 70, b],
  ruin: (x, b, h) => [x - 14, b, x - 14, b - h, x + 14, b - h, x + 14, b - h * 0.5, x + 36, b - h * 0.5, x + 36, b],
  ocean: (x, b, h) => [x - 22, b, x - 16, b - h * 0.8, x + 10, b - h * 0.85, x + 20, b],
};
const noises = new Map();

function lookFor(type) {
  const tones = (LOOKS[type] || LOOKS.rock).split(' ').map((h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)));
  return { sky: tones.slice(0, 3), dusks: tones.slice(3, 6), dusk: tones[5], ground: tones[6], dust: tones[7] };
}

function mix(a, b, t) {
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * Math.max(0, Math.min(1, t)));
}

const rgb = (v, alpha = 1) => `rgba(${v.map(Math.round).join(', ')}, ${alpha})`;

function drawSky(c, s, surface, look, light, sun, dusk) {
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
  const planets = s.systems[s.system].planets;
  const other = planets.find((q) => q.id !== surface.planet.id && (q.type === 'gas' || q.r > 60)) || planets[1];
  const px = 930 - s.rover.x * 0.015;
  c.globalAlpha = 0.55 + light * 0.45;
  drawPlanet(c, { ...other, r: other.type === 'gas' ? 150 : 120 }, px, 230, 1, Math.atan2(sun.y - 230, sun.x - px), [1, 0.92, 0.82], 176);
  c.globalAlpha = 1;
}

// Three ridgelines from seeded noise, each hazed toward the horizon colour with distance, rim-lit on the sun side.
function drawRidges(c, surface, look, camera, light, horizon, sun) {
  const key = Math.floor(surface.seed);
  if (!noises.has(key)) noises.set(key, makeNoise(key));
  const fbm = noises.get(key);
  const ground = mix(NIGHT[1], look.ground, 0.35 + light * 0.65);
  [[440, 170, 0.05, 0.72, 0.0016], [520, 120, 0.16, 0.48, 0.0032], [585, 70, 0.34, 0.24, 0.006]].forEach(([base, amp, parallax, haze, freq], index) => {
    const points = [0, 800];
    for (let x = -8; x <= 1288; x += 8) {
      const n = fbm((x + camera * parallax) * freq, index * 7.3, 0.5, 5);
      points.push(x, base - (index === 1 ? Math.pow(1 - Math.abs(n * 2 - 1), 1.6) : n) * amp);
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
    if (index !== 1) return;
    const shape = LANDMARKS[surface.planet.type] || LANDMARKS.desert;
    const r = random(key + 404);
    for (let i = 0; i < 8; i++) {
      const x = ((((i * 290 + r() * 120 - camera * 0.26) % 2320) + 2320) % 2320) - 200;
      const h = 50 + r() * 100;
      fillShape(c, shape(x, 560, h), rgb(mix(tone, NIGHT[0], 0.15)));
      if (surface.planet.type === 'lava') drawGlow(c, x, 560 - h, 18, 'rgba(255, 120, 60, 0.6)');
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
    c.fillStyle = `rgba(239, 230, 208, ${0.05 + 0.1 * light})`;
    c.fillRect(((i * 173 - camera * (0.3 + i * 0.04)) % 300) - 300, 572 + i * i * 1.2 + i * 3, 1600, 1);
  }
  if (sun.up < -0.1) return;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 26; i++) {
    const w = 10 + i * 2.6 + Math.sin(i * 1.7 + camera * 0.02) * 8;
    c.fillStyle = rgb(look.dusk, 0.5 * (1 - i / 26));
    c.fillRect(sun.x - w / 2 + Math.sin(i * 2.3) * 10, 570 + i * 3.4, w, 1.6);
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
  const strata = (band, color, width) => {
    tracePath(c, edge.map((v, i) => (i % 2 ? v + band * 26 + Math.sin((camera + edge[i - 1]) * 0.01 + band) * 5 : v)), false);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  strata(0, rgb(mix(look.dusk, [255, 255, 255], 0.3), 0.18 + light * 0.3), 2);
  for (let band = 1; band < 6; band++) strata(band, `rgba(0, 0, 0, ${0.12 + band * 0.02})`, 1);
  if (surface.planet.type === 'lava') strata(2.7, '#ff7a3a', 3);
  const gravel = random(Math.floor(surface.seed) + 99);
  const side = sun.x < 640 ? -1 : 1;
  for (let i = 0; i < 150; i++) {
    const wx = gravel() * 2400 - 300;
    const depth = gravel() * 130;
    const size = 1.5 + gravel() * 4 + depth * 0.05;
    const x = wx - camera;
    if (x < -20 || x > 1300) continue;
    const y = groundAt(wx) + 10 + depth;
    for (const [dx, dy, k, color] of [[0, 0, 1, 'rgba(5, 6, 10, 0.5)'], [side * 0.4, -0.25, 0.56, rgb(mix(ground, [239, 230, 208], 0.25 + light * 0.25))]]) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x + dx * size, y + dy * size, size * 1.6 * k, size * 0.8 * k, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
}

// A vernier ring fills around the rover while E is held.
function drawHoldRing(c, x, y, progress) {
  c.lineWidth = 4;
  for (const [color, end] of [['rgba(239, 230, 208, 0.25)', 1], [INK.signal, Math.min(1, progress)]]) {
    c.strokeStyle = color;
    c.beginPath();
    c.arc(x, y, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * end);
    c.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const k = i % 6 ? 70 : 75;
    line(c, x + Math.cos(a) * 66, y + Math.sin(a) * 66, x + Math.cos(a) * k, y + Math.sin(a) * k, 'rgba(239, 230, 208, 0.5)', 1);
  }
}

function drawSurfaceHud(c, s, surface, rover, light) {
  edgeShade(c, 0, 0, 1280, 150, 'up', 0.55);
  edgeShade(c, 0, 640, 1280, 160, 'down', 0.85);
  edgeShade(c, 920, 0, 360, 520, 'right', 0.55);
  const low = rover.battery < 25;
  const climb = terrainSlopeAt(surface, rover.x) * Math.sign(rover.speed || 1);
  let status = light > 0.5 && Math.abs(rover.speed) < 10 ? 'solar charging' : 'cruising';
  if (climb > 0.12 && Math.abs(rover.speed) > 10) status = `climbing ${Math.round((Math.atan(climb) * 180) / Math.PI)}° · heavy drain`;
  else if (light < 0.35) status = 'night · headlight on';
  const aloft = rover.drone && rover.drone.active;
  withHalo(c, () => {
    drawText(c, surface.planet.name, 40, 76, 52, INK.bone, 'italic');
    drawText(c, `${surface.planet.type} world · ${solarPhaseLabel(surface)} · ${surface.palette.hazard}`, 42, 106, 16, INK.ash);
    drawLabel(c, 'Sample case', 1240, 50, INK.ash, 'right');
    drawText(c, 'lab analysis on ascent', 1240, 116, 16, INK.ash, 'mono', 'right');
    drawInstrument(c, 'Battery', String(Math.ceil(rover.battery)), '%', 40, 724, rover.battery / 100, low ? INK.signal : INK.bone, 170);
    drawText(c, status, 150, 686, 16, low ? INK.signal : INK.ash);
    drawInstrument(c, 'Fuel', String(Math.ceil(s.fuel)), `/${s.maxFuel}`, 430, 724, s.fuel / s.maxFuel, s.fuel < 8 ? INK.signal : INK.bone);
    drawInstrument(c, 'Data', String(s.data), '', 610, 724, null);
    drawInstrument(c, 'Day', formatDay(s.days), '/60', 740, 724, s.days / 60);
    drawLabel(c, 'Drone', 930, 686, INK.ash);
    drawIcon(c, 'scan', 942, 714, 22, aloft ? INK.signal : INK.bone);
    drawText(c, aloft ? 'aloft' : 'ready', 964, 721, 18, aloft ? INK.signal : INK.bone);
    drawText(c, '8% a flight', 930, 754, 16, INK.ash);
  });
  for (let i = 0; i < SAMPLE_CASE_SLOTS; i++) {
    const x = 1036 + i * 42;
    c.strokeStyle = rover.samples[i] ? INK.bone : INK.smoke;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(x, 64, 26, 30, 13);
    c.stroke();
    if (rover.samples[i]) fillCircle(c, x + 13, 82, 8, INK.signal);
  }
  const kinds = ['SURFACE', 'HAZARD', 'RELIC', 'CONTRACT', 'DISCOVERY'];
  drawFieldNotes(c, s, s.log.filter((e) => kinds.includes(e.kind)).slice(0, 3), 950, 186, '');
  drawKeyRow(c, [['A D', 'drive'], ['HOLD E', 'sample or lift off'], ['Q', 'drone'], ['CLICK', 'drive to'], ['J', 'journal']], 40, 786, INK.bone, INK.ash, 22);
  if (s.event && s.event.time > 0) drawDiscoveryPlate(c, s.event.title, s.event.detail, 6 - s.event.time, s.event.time, 'life', 'SAMPLED', s.event.reward);
  if (s.message && s.message.time > 0) drawMessage(c, s.message, 620);
}
