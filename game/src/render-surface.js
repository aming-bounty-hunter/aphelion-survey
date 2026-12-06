// Alien surfaces: day/night sky, planet-rise, parallax ridges, sloped ground, lit sites and rover instruments.
import { random } from './universe.js';
import { PALETTE, KIND_COLORS, drawText, drawPanel, drawBar, drawFittedText, drawKeyHintRow, drawSparkle,
  formatDay, setFont, fitText } from './ui-kit.js';
import { planetSprite } from './render-planets.js';
import { drawRover, drawDust, drawLander, drawDrone, drawSiteMarker } from './render-rover.js';
import { terrainSlopeAt, groundScreenY, surfaceDaylight, solarPhaseLabel, ROVER_SCREEN_X } from './surface-environment.js';
import { siteRewardLabel } from './scanner-drone.js';
import { SAMPLE_CASE_SLOTS } from './rover.js';

const NIGHT_SKY = ['#040816', '#0b1630', '#18203a'];

export function drawSurface(c, s) {
  const surface = s.surface;
  const rover = s.rover;
  const camera = rover.x - ROVER_SCREEN_X;
  const light = surfaceDaylight(surface);
  const dark = 1 - light;
  const groundAt = (wx) => groundScreenY(surface, wx);
  drawSurfaceSky(c, s, surface, camera, light);
  drawRidges(c, surface, camera, dark);
  drawLandmarks(c, surface, camera, dark);
  drawGround(c, surface, camera, dark, groundAt);
  drawLander(c, -camera, groundAt(0) + 4, s.elapsed, dark);
  if (Math.abs(camera) < 900) drawWorldLabel(c, -camera, groundAt(0) - 92, 'LANDER', 'HOLD E TO LIFT OFF', '#e9e2c8');
  for (const site of surface.sites) {
    if (site.hidden) continue;
    const x = site.x - camera;
    if (x < -120 || x > 1400) continue;
    const y = groundAt(site.x);
    drawSiteMarker(c, site, x, y + 2, surface.palette.accent, s.elapsed);
    const reward = site.sampled ? 'SAMPLED' : siteRewardLabel(site);
    drawWorldLabel(c, x, y - (site.type === 'vault' ? 150 : 112), site.name, reward, site.sampled ? '#a6b4ad' : '#fff1d7');
  }
  drawDust(c, rover, camera, groundAt);
  const roverY = groundAt(rover.x) + 6;
  const tilt = -Math.atan(terrainSlopeAt(surface, rover.x));
  drawRover(c, ROVER_SCREEN_X, roverY, tilt, rover.facing, dark, s.elapsed);
  if (rover.progress > 0) drawProgressRing(c, ROVER_SCREEN_X, roverY - 40, rover.progress / 1.5);
  if (rover.drone && rover.drone.active) {
    const dx = rover.drone.x - camera;
    drawDrone(c, dx, groundAt(rover.drone.x) - 70 - rover.drone.height, groundAt(rover.drone.x), s.elapsed);
  }
  drawWeather(c, surface, s.elapsed);
  drawSurfaceHud(c, s, surface, rover, light);
}

function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ch = (shift) => Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}

function drawSurfaceSky(c, s, surface, camera, light) {
  const p = surface.palette;
  const dark = 1 - light;
  const g = c.createLinearGradient(0, 0, 0, 640);
  g.addColorStop(0, mix(p.sky[0], NIGHT_SKY[0], dark * 0.85));
  g.addColorStop(0.55, mix(p.sky[1], NIGHT_SKY[1], dark * 0.8));
  g.addColorStop(1, mix(p.sky[2], NIGHT_SKY[2], dark * 0.65));
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 800);
  const stars = random(Math.floor(surface.seed));
  for (let i = 0; i < 140; i++) {
    const x = stars() * 1280;
    const y = 64 + stars() * 420;
    c.fillStyle = `rgba(255, 255, 240, ${(0.15 + stars() * 0.6) * Math.min(1, dark * 1.4)})`;
    c.fillRect(x, y, 1.6, 1.6);
  }
  const sunY = 590 - light * 400;
  const sun = c.createRadialGradient(240, sunY, 4, 240, sunY, 220);
  sun.addColorStop(0, `rgba(255, 238, 200, ${0.85 * light + 0.1})`);
  sun.addColorStop(0.15, `rgba(255, 196, 140, ${0.4 * light + 0.05})`);
  sun.addColorStop(1, 'rgba(255, 180, 120, 0)');
  c.fillStyle = sun;
  c.fillRect(20, sunY - 220, 440, 440);
  drawPlanetRise(c, s, surface, camera, light);
  if (dark > 0.35 && ['ice', 'ruin', 'ocean'].includes(surface.planet.type)) drawAurora(c, s.elapsed, dark);
  c.strokeStyle = `rgba(255, 230, 196, ${0.1 * light + 0.03})`;
  c.lineWidth = 2;
  for (let i = 0; i < 10; i++) {
    const y = 330 + i * 14;
    c.beginPath();
    c.moveTo((i * 113) % 500, y);
    c.bezierCurveTo(400, y - 8, 800, y + 8, 1280, y - 2);
    c.stroke();
  }
}

// The sister world hangs over the horizon, lit on the sun's side and dark on the other.
function drawPlanetRise(c, s, surface, camera, light) {
  const sys = s.systems[s.system];
  const other = sys.planets.find((p) => p.id !== surface.planet.id && (p.type === 'gas' || p.r > 60)) || sys.planets[1];
  const x = 900 - camera * 0.02;
  const y = 250;
  const r = 165;
  const halo = c.createRadialGradient(x, y, r * 0.9, x, y, r * 1.5);
  halo.addColorStop(0, `rgba(255, 228, 190, ${0.18 + light * 0.1})`);
  halo.addColorStop(1, 'rgba(255, 228, 190, 0)');
  c.fillStyle = halo;
  c.fillRect(x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2);
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  c.drawImage(planetSprite(other.type), x - r * 1.167, y - r * 1.167, r * 2.334, r * 2.334);
  const shade = c.createLinearGradient(x - r, y - r * 0.6, x + r, y + r * 0.6);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(0.55, 'rgba(4, 8, 20, 0.25)');
  shade.addColorStop(1, 'rgba(4, 8, 20, 0.85)');
  c.fillStyle = shade;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
  c.strokeStyle = 'rgba(255, 236, 202, 0.6)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(x, y, r, 2.5, 4.6);
  c.stroke();
  if (other.type === 'gas') {
    c.strokeStyle = 'rgba(226, 194, 164, 0.45)';
    c.lineWidth = 12;
    c.beginPath();
    c.ellipse(x, y, r * 1.6, r * 0.32, -0.25, -0.1, Math.PI + 0.1);
    c.stroke();
  }
}

function drawAurora(c, time, dark) {
  for (let band = 0; band < 3; band++) {
    c.strokeStyle = `rgba(${band === 1 ? '150, 120, 255' : '110, 255, 200'}, ${0.12 * dark})`;
    c.lineWidth = 26 - band * 6;
    c.beginPath();
    for (let x = 0; x <= 1280; x += 40) {
      const y = 140 + band * 26 + Math.sin(x * 0.006 + time * 0.4 + band) * 34;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
}

function ridgeLayer(c, seed, camera, base, amplitude, step, parallax, color) {
  const r = random(Math.floor(seed) + step);
  const peaks = Array.from({ length: 90 }, () => r());
  const offset = (((camera * parallax) % step) + step) % step;
  const index = Math.floor((camera * parallax) / step);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 800);
  for (let i = -1; i < Math.ceil(1280 / step) + 2; i++) {
    const n = peaks[(((i + index) % peaks.length) + peaks.length) % peaks.length];
    c.lineTo(i * step - offset, base - n * amplitude);
  }
  c.lineTo(1280, 800);
  c.closePath();
  c.fill();
}

function drawRidges(c, surface, camera, dark) {
  const p = surface.palette;
  ridgeLayer(c, surface.seed, camera, 500, 150, 170, 0.06, mix(p.far, '#0b1324', dark * 0.6));
  const haze = c.createLinearGradient(0, 380, 0, 560);
  haze.addColorStop(0, 'rgba(255, 230, 200, 0)');
  haze.addColorStop(1, `rgba(255, 220, 190, ${0.12 * (1 - dark)})`);
  c.fillStyle = haze;
  c.fillRect(0, 380, 1280, 180);
  ridgeLayer(c, surface.seed + 15, camera, 575, 130, 120, 0.2, mix(p.mid, '#081020', dark * 0.65));
}

// Type-specific silhouettes give each world its own skyline: spires, mesas, cones, stacks or towers.
function drawLandmarks(c, surface, camera, dark) {
  const type = surface.planet.type;
  const color = mix(surface.palette.mid, '#050a14', 0.35 + dark * 0.4);
  const r = random(Math.floor(surface.seed) + 404);
  c.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    const wx = i * 260 + r() * 120;
    const x = ((((wx - camera * 0.32) % 2340) + 2340) % 2340) - 200;
    const h = 60 + r() * 110;
    const base = 600;
    c.beginPath();
    if (type === 'ice') {
      c.moveTo(x - 14, base);
      c.lineTo(x - 3, base - h);
      c.lineTo(x + 4, base - h * 0.7);
      c.lineTo(x + 16, base);
    } else if (type === 'desert' || type === 'rock') {
      c.moveTo(x - 50, base);
      c.lineTo(x - 36, base - h * 0.6);
      c.lineTo(x + 34, base - h * 0.62);
      c.lineTo(x + 50, base);
    } else if (type === 'lava') {
      c.moveTo(x - 70, base);
      c.lineTo(x - 12, base - h);
      c.lineTo(x + 12, base - h);
      c.lineTo(x + 70, base);
    } else if (type === 'ruin') {
      c.rect(x - 14, base - h, 28, h);
      c.rect(x + 20, base - h * 0.5, 16, h * 0.5);
    } else {
      c.moveTo(x - 22, base);
      c.lineTo(x - 16, base - h * 0.8);
      c.lineTo(x + 10, base - h * 0.85);
      c.lineTo(x + 20, base);
    }
    c.fill();
    if (type === 'lava') {
      c.fillStyle = `rgba(255, 130, 60, ${0.5 + dark * 0.3})`;
      c.fillRect(x - 8, base - h - 4, 16, 6);
      c.fillStyle = color;
    }
  }
  if (type === 'ocean') {
    const sea = c.createLinearGradient(0, 560, 0, 620);
    sea.addColorStop(0, mix('#3d8a95', '#0a1830', dark * 0.7));
    sea.addColorStop(1, mix('#1d4c5a', '#050b18', dark * 0.7));
    c.fillStyle = sea;
    c.fillRect(0, 572, 1280, 60);
    c.strokeStyle = `rgba(220, 250, 240, ${0.25 * (1 - dark) + 0.08})`;
    c.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const y = 580 + i * 6;
      c.beginPath();
      c.moveTo(((i * 170 - camera * 0.4) % 400) - 100, y);
      c.lineTo(((i * 170 - camera * 0.4) % 400) + 1280, y);
      c.stroke();
    }
  }
}

function drawGround(c, surface, camera, dark, groundAt) {
  const p = surface.palette;
  const top = mix(p.ground, '#060b14', dark * 0.55);
  const g = c.createLinearGradient(0, 560, 0, 800);
  g.addColorStop(0, top);
  g.addColorStop(1, mix(p.ground, '#03060c', 0.6 + dark * 0.3));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-10, 800);
  for (let x = -10; x <= 1290; x += 8) c.lineTo(x, groundAt(camera + x));
  c.lineTo(1290, 800);
  c.closePath();
  c.fill();
  c.strokeStyle = `rgba(255, 226, 190, ${0.35 * (1 - dark) + 0.08})`;
  c.lineWidth = 2;
  c.beginPath();
  for (let x = -10; x <= 1290; x += 8) {
    const y = groundAt(camera + x);
    if (x === -10) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  c.strokeStyle = 'rgba(255, 220, 182, 0.08)';
  for (let band = 1; band < 6; band++) {
    c.beginPath();
    for (let x = -10; x <= 1290; x += 16) {
      const y = groundAt(camera + x) + band * 24 + Math.sin((camera + x) * 0.01 + band) * 4;
      if (x === -10) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  const gravel = random(Math.floor(surface.seed) + 99);
  for (let i = 0; i < 160; i++) {
    const wx = gravel() * 2400 - 300;
    const depth = gravel() * 120;
    const x = wx - camera;
    const size = 1.5 + gravel() * 4 + depth * 0.03;
    if (x < -20 || x > 1300) continue;
    const y = groundAt(wx) + 8 + depth;
    c.fillStyle = i % 4 ? 'rgba(232, 210, 178, 0.18)' : 'rgba(6, 20, 28, 0.35)';
    c.beginPath();
    c.ellipse(x, y, size * 1.6, size * 0.8, 0, 0, Math.PI * 2);
    c.fill();
  }
  if (surface.planet.type === 'lava') {
    c.strokeStyle = '#ff8c54';
    c.lineWidth = 4;
    c.beginPath();
    for (let x = -10; x <= 1290; x += 20) c.lineTo(x, groundAt(camera + x) + 70 + Math.sin((camera + x) * 0.012) * 18);
    c.stroke();
  }
}

function drawWorldLabel(c, x, y, title, sub, color) {
  setFont(c, 19, 850);
  const w = Math.max(c.measureText(title).width, (setFont(c, 16, 700), c.measureText(sub).width)) + 18;
  c.fillStyle = 'rgba(4, 14, 22, 0.62)';
  c.fillRect(x - w / 2, y - 22, w, 48);
  drawText(c, title, x, y, 19, color, 850, 'center');
  drawText(c, sub, x, y + 20, 16, '#c3e3d8', 700, 'center');
}

function drawProgressRing(c, x, y, value) {
  c.strokeStyle = '#90ead6';
  c.lineWidth = 6;
  c.beginPath();
  c.arc(x, y, 66, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, value));
  c.stroke();
}

function drawWeather(c, surface, time) {
  const type = surface.planet.type;
  const r = random(Math.floor(surface.seed) + 7);
  const color = type === 'lava' ? '255, 150, 90' : type === 'ice' ? '235, 248, 255' : '235, 215, 180';
  const count = type === 'ice' || type === 'desert' ? 90 : 45;
  for (let i = 0; i < count; i++) {
    const speed = 30 + r() * 80;
    const x = (((r() * 1400 + time * speed * (type === 'lava' ? 0.3 : 1)) % 1400) + 1400) % 1400 - 60;
    const y = 64 + ((r() * 700 + time * (type === 'lava' ? -25 : 18) * (0.5 + r())) % 700 + 700) % 700;
    c.fillStyle = `rgba(${color}, ${0.15 + r() * 0.35})`;
    c.fillRect(x, y, type === 'ice' ? 2.5 : 3, type === 'ice' ? 2.5 : 1.5);
  }
}

function drawSurfaceHud(c, s, surface, rover, light) {
  c.fillStyle = 'rgba(3, 14, 24, 0.94)';
  c.fillRect(0, 0, 1280, 64);
  drawText(c, '✦', 18, 42, 26, PALETTE.teal, 800);
  drawText(c, 'SURFACE', 50, 32, 21, PALETTE.ink, 850);
  drawText(c, 'EXPEDITION', 51, 52, 15, PALETTE.teal, 800);
  drawText(c, 'WORLD', 210, 24, 16, PALETTE.muted, 700);
  drawText(c, `${surface.planet.name.toUpperCase()}  ·  ${surface.planet.type.toUpperCase()}`, 210, 52, 23, PALETTE.gold, 850);
  const figures = [
    [560, 'LOCAL TIME', solarPhaseLabel(surface), light < 0.4 ? PALETTE.violet : PALETTE.gold],
    [730, 'DAY', `${formatDay(s.days)} / 60`, PALETTE.ink],
    [870, 'DATA', `${s.data} ◈`, PALETTE.gold],
    [1000, 'FUEL', `${Math.ceil(s.fuel)}`, s.fuel < 8 ? PALETTE.red : PALETTE.teal],
    [1110, 'MINERALS', `${s.cargo}`, PALETTE.ink],
  ];
  for (const [x, label, value, color] of figures) {
    drawText(c, label, x, 24, 16, PALETTE.muted, 700);
    drawText(c, value, x, 52, 23, color, 850);
  }
  drawRoverPanel(c, s, surface, rover, light);
  drawSampleCase(c, s, rover);
  drawSurfaceLog(c, s);
  if (s.event && s.event.time > 0) drawDiscoveryCard(c, s.event);
  drawSurfacePrompt(c, rover);
  c.fillStyle = 'rgba(3, 14, 24, 0.94)';
  c.fillRect(0, 762, 1280, 38);
  drawKeyHintRow(c, [['A D', 'DRIVE'], ['HOLD E', 'SAMPLE / LIFT OFF'], ['Q', 'SCANNER DRONE'], ['CLICK', 'DRIVE TO'],
    ['J', 'JOURNAL']], 16, 789, 16, 22);
  if (s.message && s.message.time > 0) {
    drawPanel(c, 340, 610, 600, 64, PALETTE.gold);
    drawText(c, s.message.title, 362, 637, 18, PALETTE.gold, 850);
    drawFittedText(c, s.message.detail, 362, 661, 560, 16, PALETTE.ink, 600);
  }
}

function drawRoverPanel(c, s, surface, rover, light) {
  drawPanel(c, 14, 76, 262, 176, PALETTE.teal);
  drawText(c, 'ROVER BATTERY', 30, 104, 17, PALETTE.muted, 800);
  const low = rover.battery < 25;
  drawText(c, `${Math.ceil(rover.battery)}%`, 30, 146, 38, low ? PALETTE.red : PALETTE.ink, 850);
  drawBar(c, 30, 158, 230, 9, rover.battery / 100, low ? PALETTE.red : '#9de8d5');
  const slope = terrainSlopeAt(surface, rover.x) * Math.sign(rover.speed || 1);
  let status = light > 0.5 && Math.abs(rover.speed) < 10 ? 'SOLAR CHARGING' : 'CRUISING';
  if (slope > 0.12 && Math.abs(rover.speed) > 10) status = `CLIMBING ${Math.round((Math.atan(slope) * 180) / Math.PI)}°  ·  HEAVY DRAIN`;
  else if (light < 0.35) status = 'NIGHT  ·  HEADLIGHT ON';
  drawText(c, status, 30, 192, 16, light < 0.35 ? PALETTE.violet : PALETTE.teal, 800);
  drawFittedText(c, 'WEATHER  ' + surface.palette.hazard.toUpperCase(), 30, 218, 230, 16, PALETTE.gold, 700);
  drawText(c, rover.drone && rover.drone.active ? 'DRONE AIRBORNE' : 'Q  DRONE READY  ·  8%', 30, 242, 16, PALETTE.muted, 700);
}

const SAMPLE_COLORS = { vein: '#bff3ff', ruin: '#e9d29a', fossil: '#9ff0b4', probe: '#9fd2ff', beacon: '#ffb565', cache: '#ffe08a', glyph: '#ffd98a' };

function drawSampleCase(c, s, rover) {
  drawPanel(c, 14, 262, 262, 112, PALETTE.gold);
  drawText(c, 'SAMPLE CASE', 30, 290, 17, PALETTE.muted, 800);
  drawText(c, `${rover.samples.length} / ${SAMPLE_CASE_SLOTS}`, 260, 290, 18, PALETTE.ink, 850, 'right');
  for (let i = 0; i < SAMPLE_CASE_SLOTS; i++) {
    const x = 30 + i * 46;
    const sample = rover.samples[i];
    c.fillStyle = sample ? 'rgba(255, 255, 255, 0.08)' : 'rgba(80, 112, 118, 0.25)';
    c.fillRect(x, 302, 38, 38);
    c.strokeStyle = sample ? SAMPLE_COLORS[sample.type] || PALETTE.teal : 'rgba(143, 214, 206, 0.3)';
    c.lineWidth = 1.5;
    c.strokeRect(x + 0.5, 302.5, 37, 37);
    if (sample) {
      c.fillStyle = SAMPLE_COLORS[sample.type] || PALETTE.teal;
      c.beginPath();
      c.moveTo(x + 19, 309);
      c.lineTo(x + 31, 321);
      c.lineTo(x + 19, 333);
      c.lineTo(x + 7, 321);
      c.closePath();
      c.fill();
    }
  }
  drawText(c, 'LAB ANALYSIS ON ASCENT', 30, 362, 16, PALETTE.muted, 700);
}

function drawSurfaceLog(c, s) {
  drawPanel(c, 1004, 76, 262, 300, PALETTE.gold);
  drawText(c, 'SURFACE LOG', 1020, 104, 19, PALETTE.ink, 850);
  let y = 136;
  const kinds = ['SURFACE', 'HAZARD', 'RELIC', 'CONTRACT', 'DISCOVERY'];
  for (const entry of s.log.filter((e) => kinds.includes(e.kind)).slice(0, 3)) {
    const color = KIND_COLORS[entry.kind] || PALETTE.gold;
    c.fillStyle = color;
    c.fillRect(1020, y - 14, 4, 70);
    drawText(c, `DAY ${String(entry.day).padStart(2, '0')}  ·  ${entry.kind}`, 1032, y, 16, color, 800);
    drawFittedText(c, entry.title, 1032, y + 23, 222, 18, PALETTE.ink, 800);
    drawFittedText(c, entry.detail, 1032, y + 45, 222, 16, PALETTE.muted, 500);
    y += 82;
  }
}

function drawDiscoveryCard(c, event) {
  const age = 6 - event.time;
  drawPanel(c, 330, 78, 620, 140, PALETTE.green, 'rgba(5, 22, 30, 0.93)');
  drawText(c, '✦  SURFACE DISCOVERY', 354, 108, 16, PALETTE.green, 850);
  drawText(c, event.title, 354, 146, 28, '#fff3dc', 850);
  setFont(c, 16, 600);
  c.fillStyle = '#d6e5dc';
  c.fillText(fitText(c, event.detail, 570), 354, 172);
  drawText(c, event.reward, 354, 200, 17, PALETTE.gold, 850);
  if (age < 1.8) {
    for (let i = 0; i < 12; i++) {
      const t = (i * 0.29 + age) % 1;
      drawSparkle(c, 340 + ((i * 131) % 600), 150 - Math.sin(t * Math.PI) * 70, 3 + (i % 3) * 2, (1.8 - age) * (1 - t));
    }
  }
}

function drawSurfacePrompt(c, rover) {
  drawPanel(c, 340, 690, 600, 56, PALETTE.teal);
  let prompt = 'DRIVE TO A GLOWING SITE  ·  Q SCANS AHEAD';
  if (rover.site) prompt = 'HOLD E  ·  SAMPLE ' + rover.site.name;
  else if (Math.abs(rover.x) < 85) prompt = 'HOLD E  ·  RETURN TO ORBIT (4 FUEL)';
  drawText(c, prompt, 640, 726, 19, PALETTE.ink, 850, 'center');
}
