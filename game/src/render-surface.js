// Alien surfaces: day/night sky, planet-rise, parallax ridges, sloped ground, lit sites and rover instruments.
import { random } from './universe.js';
import { PALETTE as P, drawText, drawPanel, drawBar, drawFittedText, drawSparkle, formatDay, setFont, fitText,
  tracePath, fillShape, drawGlow, paintRect, drawFigureBar, drawLogPanel, drawHintBar } from './ui-kit.js';
import { planetSprite } from './render-planets.js';
import { drawRover, drawDust, drawLander, drawDrone, drawSiteMarker } from './render-rover.js';
import { drawMessage } from './render-hud.js';
import { terrainSlopeAt, groundScreenY, surfaceDaylight, solarPhaseLabel, ROVER_SCREEN_X } from './surface-environment.js';
import { siteRewardLabel, SAMPLE_CASE_SLOTS } from './rover.js';

const NIGHT_SKY = ['#040816', '#0b1630', '#18203a'];
const SAMPLE_COLORS = { vein: '#bff3ff', ruin: '#e9d29a', fossil: '#9ff0b4', probe: '#9fd2ff', beacon: '#ffb565', cache: '#ffe08a', glyph: '#ffd98a' };
const LANDMARKS = {
  ice: (x, b, h) => [x - 14, b, x - 3, b - h, x + 4, b - h * 0.7, x + 16, b],
  desert: (x, b, h) => [x - 50, b, x - 36, b - h * 0.6, x + 34, b - h * 0.62, x + 50, b],
  lava: (x, b, h) => [x - 70, b, x - 12, b - h, x + 12, b - h, x + 70, b],
  ruin: (x, b, h) => [x - 14, b, x - 14, b - h, x + 14, b - h, x + 14, b - h * 0.5, x + 36, b - h * 0.5, x + 36, b],
  ocean: (x, b, h) => [x - 22, b, x - 16, b - h * 0.8, x + 10, b - h * 0.85, x + 20, b],
};

export function drawSurface(c, s) {
  const { surface, rover } = s;
  const camera = rover.x - ROVER_SCREEN_X;
  const light = surfaceDaylight(surface);
  const dark = 1 - light;
  const groundAt = (wx) => groundScreenY(surface, wx);
  drawSky(c, s, surface, camera, light);
  drawRidges(c, surface, camera, dark);
  drawGround(c, surface, camera, dark, groundAt);
  drawLander(c, -camera, groundAt(0) + 4, s.elapsed, dark);
  if (Math.abs(camera) < 900) drawWorldLabel(c, -camera, groundAt(0) - 92, 'LANDER', 'HOLD E TO LIFT OFF', '#e9e2c8');
  for (const site of surface.sites) {
    const x = site.x - camera;
    if (site.hidden || x < -120 || x > 1400) continue;
    drawSiteMarker(c, site, x, groundAt(site.x) + 2, surface.palette.accent, s.elapsed);
    drawWorldLabel(c, x, groundAt(site.x) - (site.type === 'vault' ? 150 : 112), site.name, site.sampled ? 'SAMPLED' : siteRewardLabel(site), site.sampled ? '#a6b4ad' : '#fff1d7');
  }
  drawDust(c, rover, camera, groundAt);
  const roverY = groundAt(rover.x) + 6;
  drawRover(c, ROVER_SCREEN_X, roverY, -Math.atan(terrainSlopeAt(surface, rover.x)), rover.facing, dark, s.elapsed);
  if (rover.progress > 0) {
    c.strokeStyle = '#90ead6';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(ROVER_SCREEN_X, roverY - 40, 66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, rover.progress / 1.5));
    c.stroke();
  }
  const drone = rover.drone;
  if (drone && drone.active) drawDrone(c, drone.x - camera, groundAt(drone.x) - 70 - drone.height, groundAt(drone.x), s.elapsed);
  drawSurfaceHud(c, s, surface, rover, light);
}

function mix(hexA, hexB, t) {
  const [a, b] = [parseInt(hexA.slice(1), 16), parseInt(hexB.slice(1), 16)];
  const ch = (shift) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

function drawSky(c, s, surface, camera, light) {
  const dark = 1 - light;
  const g = c.createLinearGradient(0, 0, 0, 640);
  surface.palette.sky.forEach((color, i) => g.addColorStop(i / 2, mix(color, NIGHT_SKY[i], dark * (0.85 - i * 0.1))));
  paintRect(c, 0, 0, 1280, 800, g);
  const stars = random(Math.floor(surface.seed));
  for (let i = 0; i < 140; i++) paintRect(c, stars() * 1280, 64 + stars() * 420, 1.6, 1.6, `rgba(255, 255, 240, ${(0.15 + stars() * 0.6) * Math.min(1, dark * 1.4)})`);
  drawGlow(c, 240, 590 - light * 400, 220, `rgba(255, 238, 200, ${0.85 * light + 0.1})`, 'rgba(255, 180, 120, 0)');
  // The sister world hangs over the horizon, lit on the sun's side and dark on the other.
  const sys = s.systems[s.system];
  const other = sys.planets.find((q) => q.id !== surface.planet.id && (q.type === 'gas' || q.r > 60)) || sys.planets[1];
  const x = 900 - camera * 0.02;
  const r = 165;
  drawGlow(c, x, 250, r * 1.5, `rgba(255, 228, 190, ${0.18 + light * 0.1})`, 'rgba(255, 228, 190, 0)', r * 0.9);
  c.save();
  c.beginPath();
  c.arc(x, 250, r, 0, Math.PI * 2);
  c.clip();
  c.drawImage(planetSprite(other.type), x - r * 1.167, 250 - r * 1.167, r * 2.334, r * 2.334);
  const shade = c.createLinearGradient(x - r, 150, x + r, 350);
  shade.addColorStop(0.3, 'rgba(4, 8, 20, 0)');
  shade.addColorStop(1, 'rgba(4, 8, 20, 0.85)');
  paintRect(c, x - r, 250 - r, r * 2, r * 2, shade);
  c.restore();
  if (other.type !== 'gas') return;
  c.strokeStyle = 'rgba(226, 194, 164, 0.45)';
  c.lineWidth = 12;
  c.beginPath();
  c.ellipse(x, 250, r * 1.6, r * 0.32, -0.25, -0.1, Math.PI + 0.1);
  c.stroke();
}

function ridge(c, seed, camera, base, amplitude, step, parallax, color) {
  const r = random(Math.floor(seed) + step);
  const peaks = Array.from({ length: 90 }, () => r());
  const offset = (((camera * parallax) % step) + step) % step;
  const index = Math.floor((camera * parallax) / step);
  const points = [0, 800];
  for (let i = -1; i < Math.ceil(1280 / step) + 2; i++) points.push(i * step - offset, base - peaks[(((i + index) % 90) + 90) % 90] * amplitude);
  fillShape(c, [...points, 1280, 800], color);
}

// Far ridges, haze, then a skyline of type-specific landmarks: spires, mesas, cones, towers or sea stacks.
function drawRidges(c, surface, camera, dark) {
  const p = surface.palette;
  ridge(c, surface.seed, camera, 500, 150, 170, 0.06, mix(p.far, '#0b1324', dark * 0.6));
  const haze = c.createLinearGradient(0, 380, 0, 560);
  haze.addColorStop(0, 'rgba(255, 230, 200, 0)');
  haze.addColorStop(1, `rgba(255, 220, 190, ${0.12 * (1 - dark)})`);
  paintRect(c, 0, 380, 1280, 180, haze);
  ridge(c, surface.seed + 15, camera, 575, 130, 120, 0.2, mix(p.mid, '#081020', dark * 0.65));
  const type = surface.planet.type;
  const shape = LANDMARKS[type] || LANDMARKS[type === 'rock' ? 'desert' : 'ocean'];
  const r = random(Math.floor(surface.seed) + 404);
  for (let i = 0; i < 9; i++) {
    const x = ((((i * 260 + r() * 120 - camera * 0.32) % 2340) + 2340) % 2340) - 200;
    const h = 60 + r() * 110;
    fillShape(c, shape(x, 600, h), mix(p.mid, '#050a14', 0.35 + dark * 0.4));
    if (type === 'lava') paintRect(c, x - 8, 596 - h, 16, 6, `rgba(255, 130, 60, ${0.5 + dark * 0.3})`);
  }
  if (type !== 'ocean') return;
  paintRect(c, 0, 572, 1280, 60, mix('#2d6f7c', '#07122a', dark * 0.7));
  for (let i = 0; i < 8; i++) paintRect(c, ((i * 170 - camera * 0.4) % 400) - 100, 580 + i * 6, 1400, 2, `rgba(220, 250, 240, ${0.25 * (1 - dark) + 0.08})`);
}

function drawGround(c, surface, camera, dark, groundAt) {
  const p = surface.palette;
  const edge = [];
  for (let x = -10; x <= 1290; x += 8) edge.push(x, groundAt(camera + x));
  const g = c.createLinearGradient(0, 560, 0, 800);
  g.addColorStop(0, mix(p.ground, '#060b14', dark * 0.55));
  g.addColorStop(1, mix(p.ground, '#03060c', 0.6 + dark * 0.3));
  fillShape(c, [-10, 800, ...edge, 1290, 800], g);
  const offsetEdge = (lift, wave) => edge.map((v, i) => (i % 2 ? v + lift + Math.sin((camera + edge[i - 1]) * wave) * 6 : v));
  tracePath(c, edge, false);
  c.strokeStyle = `rgba(255, 226, 190, ${0.35 * (1 - dark) + 0.08})`;
  c.lineWidth = 2;
  c.stroke();
  c.strokeStyle = 'rgba(255, 220, 182, 0.08)';
  for (let band = 1; band < 6; band++) {
    tracePath(c, offsetEdge(band * 24, 0.01), false);
    c.stroke();
  }
  const gravel = random(Math.floor(surface.seed) + 99);
  for (let i = 0; i < 160; i++) {
    const wx = gravel() * 2400 - 300;
    const depth = gravel() * 120;
    const size = 1.5 + gravel() * 4 + depth * 0.03;
    if (wx - camera < -20 || wx - camera > 1300) continue;
    c.fillStyle = i % 4 ? 'rgba(232, 210, 178, 0.18)' : 'rgba(6, 20, 28, 0.35)';
    c.beginPath();
    c.ellipse(wx - camera, groundAt(wx) + 8 + depth, size * 1.6, size * 0.8, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (surface.planet.type !== 'lava') return;
  tracePath(c, offsetEdge(70, 0.012), false);
  c.strokeStyle = '#ff8c54';
  c.lineWidth = 4;
  c.stroke();
}

function drawWorldLabel(c, x, y, title, sub, color) {
  setFont(c, 16, 700);
  const subWidth = c.measureText(sub).width;
  setFont(c, 19, 850);
  const w = Math.max(c.measureText(title).width, subWidth) + 18;
  paintRect(c, x - w / 2, y - 22, w, 48, 'rgba(4, 14, 22, 0.62)');
  drawText(c, title, x, y, 19, color, 850, 'center');
  drawText(c, sub, x, y + 20, 16, '#c3e3d8', 700, 'center');
}

function drawSurfaceHud(c, s, surface, rover, light) {
  drawFigureBar(c, 'SURFACE', 'EXPEDITION', [
    [210, 'WORLD', `${surface.planet.name.toUpperCase()}  ·  ${surface.planet.type.toUpperCase()}`, P.gold],
    [560, 'LOCAL TIME', solarPhaseLabel(surface), light < 0.4 ? P.violet : P.gold],
    [730, 'DAY', `${formatDay(s.days)} / 60`, P.ink],
    [870, 'DATA', `${s.data} ◈`, P.gold],
    [1000, 'FUEL', `${Math.ceil(s.fuel)}`, s.fuel < 8 ? P.red : P.teal],
    [1110, 'MINERALS', `${s.cargo}`, P.ink],
  ]);
  drawPanel(c, 14, 76, 262, 176, P.teal);
  drawText(c, 'ROVER BATTERY', 30, 104, 17, P.muted, 800);
  const low = rover.battery < 25;
  drawText(c, `${Math.ceil(rover.battery)}%`, 30, 146, 38, low ? P.red : P.ink, 850);
  drawBar(c, 30, 158, 230, 9, rover.battery / 100, low ? P.red : '#9de8d5');
  const climb = terrainSlopeAt(surface, rover.x) * Math.sign(rover.speed || 1);
  let status = light > 0.5 && Math.abs(rover.speed) < 10 ? 'SOLAR CHARGING' : 'CRUISING';
  if (climb > 0.12 && Math.abs(rover.speed) > 10) status = `CLIMBING ${Math.round((Math.atan(climb) * 180) / Math.PI)}°  ·  HEAVY DRAIN`;
  else if (light < 0.35) status = 'NIGHT  ·  HEADLIGHT ON';
  drawText(c, status, 30, 192, 16, light < 0.35 ? P.violet : P.teal, 800);
  drawFittedText(c, 'WEATHER  ' + surface.palette.hazard.toUpperCase(), 30, 218, 230, 16, P.gold, 700);
  drawText(c, rover.drone && rover.drone.active ? 'DRONE AIRBORNE' : 'Q  DRONE READY  ·  8%', 30, 242, 16, P.muted, 700);
  drawPanel(c, 14, 262, 262, 112, P.gold);
  drawText(c, 'SAMPLE CASE', 30, 290, 17, P.muted, 800);
  drawText(c, `${rover.samples.length} / ${SAMPLE_CASE_SLOTS}`, 260, 290, 18, P.ink, 850, 'right');
  for (let i = 0; i < SAMPLE_CASE_SLOTS; i++) {
    const sample = rover.samples[i];
    const color = sample ? SAMPLE_COLORS[sample.type] || P.teal : 'rgba(143, 214, 206, 0.3)';
    paintRect(c, 30 + i * 46, 302, 38, 38, sample ? 'rgba(255, 255, 255, 0.08)' : 'rgba(80, 112, 118, 0.25)');
    c.strokeStyle = color;
    c.lineWidth = 1.5;
    c.strokeRect(30.5 + i * 46, 302.5, 37, 37);
    if (sample) fillShape(c, [49 + i * 46, 309, 61 + i * 46, 321, 49 + i * 46, 333, 37 + i * 46, 321], color);
  }
  drawText(c, 'LAB ANALYSIS ON ASCENT', 30, 362, 16, P.muted, 700);
  const kinds = ['SURFACE', 'HAZARD', 'RELIC', 'CONTRACT', 'DISCOVERY'];
  drawLogPanel(c, s.log.filter((e) => kinds.includes(e.kind)).slice(0, 3), 1004, 76, 300, 'SURFACE LOG', P.gold);
  if (s.event && s.event.time > 0) drawDiscoveryCard(c, s.event);
  drawPanel(c, 340, 690, 600, 56, P.teal);
  let prompt = 'DRIVE TO A GLOWING SITE  ·  Q SCANS AHEAD';
  if (rover.site) prompt = 'HOLD E  ·  SAMPLE ' + rover.site.name;
  else if (Math.abs(rover.x) < 85) prompt = 'HOLD E  ·  RETURN TO ORBIT (4 FUEL)';
  drawText(c, prompt, 640, 726, 19, P.ink, 850, 'center');
  drawHintBar(c, [['A D', 'DRIVE'], ['HOLD E', 'SAMPLE / LIFT OFF'], ['Q', 'SCANNER DRONE'], ['CLICK', 'DRIVE TO'], ['J', 'JOURNAL']]);
  if (s.message && s.message.time > 0) drawMessage(c, s.message, 610);
}

function drawDiscoveryCard(c, event) {
  const age = 6 - event.time;
  drawPanel(c, 330, 78, 620, 140, P.green, 'rgba(5, 22, 30, 0.93)');
  drawText(c, '✦  SURFACE DISCOVERY', 354, 108, 16, P.green, 850);
  drawText(c, event.title, 354, 146, 28, '#fff3dc', 850);
  setFont(c, 16, 600);
  drawText(c, fitText(c, event.detail, 570), 354, 172, 16, '#d6e5dc', 600);
  drawText(c, event.reward, 354, 200, 17, P.gold, 850);
  for (let i = 0; age < 1.8 && i < 12; i++) {
    const t = (i * 0.29 + age) % 1;
    drawSparkle(c, 340 + ((i * 131) % 600), 150 - Math.sin(t * Math.PI) * 70, 3 + (i % 3) * 2, (1.8 - age) * (1 - t));
  }
}
