// Star-lit systems: nebula backdrop, corona, orbits, belt, worlds, contacts, hazards and the Lantern.
import { random } from './universe.js';
import { drawPlanet } from './render-planets.js';
import { placeLabels } from './label-layout.js';
import { drawLanternShip } from './render-ship.js';
import { worldToScreen, shakeOffset, STAR_POSITION } from './camera.js';
import { shadowStrip, FLARE_WARNING_SECONDS } from './solar-flares.js';
import { TAU, fillCircle, strokeCircle, fillShape, strokeShape, drawGlow } from './ui-kit.js';


export function drawSpace(c, s) {
  const sys = s.systems[s.system];
  drawBackdrop(c, s, sys);
  const shake = shakeOffset(s);
  c.save();
  c.beginPath();
  c.rect(0, 64, 1280, 698);
  c.clip();
  c.translate(shake.x, shake.y);
  const z = s.zoom || 1;
  const at = (x, y) => worldToScreen(s, x, y);
  const labels = [];
  const obstacles = uiObstacles(s);
  const star = at(STAR_POSITION.x, STAR_POSITION.y);
  drawStarCorona(c, star.x, star.y, z, s.system, s.elapsed, s.flare);
  obstacles.push({ x: star.x - 70 * z, y: star.y - 70 * z, w: 140 * z, h: 140 * z });
  for (const r of [235, 360, 490, 620]) {
    c.strokeStyle = 'rgba(145, 206, 209, 0.17)';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(star.x, star.y, r * 1.5 * z, r * 0.72 * z, -0.22, 0, TAU);
    c.stroke();
  }
  if (s.flare && s.flare.countdown < FLARE_WARNING_SECONDS) drawFlareShadows(c, s, at);
  const belt = sys.contacts.find((x) => x.type === 'belt');
  for (const rock of ROCKS) {
    const pos = at(belt.x + Math.cos(rock.a) * rock.r * 1.2, belt.y + Math.sin(rock.a) * rock.r * 0.32);
    c.fillStyle = `rgba(${rock.shade + 40}, ${rock.shade + 25}, ${rock.shade}, 0.75)`;
    c.beginPath();
    c.ellipse(pos.x, pos.y, rock.size * z, rock.size * 0.65 * z, rock.a, 0, TAU);
    c.fill();
  }
  for (const p of sys.planets) {
    const pos = at(p.x, p.y);
    const r = p.r * z;
    drawPlanet(c, p, pos.x, pos.y, z);
    obstacles.push({ x: pos.x - r - 5, y: pos.y - r - 5, w: 2 * r + 10, h: 2 * r + 10 });
    if (p.id === 0) {
      const a = 0.5 + s.elapsed * 0.08;
      fillCircle(c, pos.x + Math.cos(a) * (r + 36 * z), pos.y + Math.sin(a) * (r + 36 * z) * 0.5, 7 * z, '#b9cbc6');
    }
    if (p.level) labels.push({ x: pos.x, y: pos.y, radius: r, title: p.name, sub: `${p.type} · ${LEVEL_NAMES[p.level]}` });
  }
  for (const shard of sys.debris || []) {
    const pos = at(shard.x, shard.y);
    const k = shard.size * z;
    const cos = Math.cos(shard.a) * k;
    const sin = Math.sin(shard.a) * k;
    fillShape(c, [pos.x - cos, pos.y - sin, pos.x + sin * 0.6, pos.y - cos * 0.6, pos.x + cos, pos.y + sin, pos.x - sin * 0.5, pos.y + cos * 0.5], '#8e8a86');
  }
  for (const contact of sys.contacts) {
    const pos = at(contact.x, contact.y);
    drawContact(c, contact, pos.x, pos.y, z, s.elapsed);
    obstacles.push({ x: pos.x - 26 * z, y: pos.y - 26 * z, w: 52 * z, h: 52 * z, soft: true });
    if (!contact.revealed) continue;
    labels.push({ x: pos.x, y: pos.y, radius: 26 * z, title: contact.name, sub: contact.used ? 'EXHAUSTED' : CONTACT_SUBTITLES[contact.type] || 'CONTACT', color: contact.type === 'anomaly' ? '#e2ccff' : '#ffdca0' });
  }
  for (const p of s.particles) {
    const pos = at(p.x, p.y);
    const life = Math.min(1, p.life);
    fillCircle(c, pos.x, pos.y, (1.5 + p.life * 3) * z, `rgba(${Math.floor(150 + life * 100)}, ${Math.floor(210 + life * 40)}, 255, ${life * 0.8})`);
  }
  const ship = at(s.ship.x, s.ship.y);
  drawScanPulse(c, s, ship, z);
  if (s.target) drawTargetLock(c, s, ship, at(s.target.x, s.target.y), ((s.target.r || 20) + 16) * z);
  strokeShape(c, [ship.x, ship.y, ship.x + s.ship.vx * 0.45 * z, ship.y + s.ship.vy * 0.45 * z], 'rgba(157, 227, 224, 0.85)', 2, false);
  drawLanternShip(c, ship.x, ship.y, s.ship.angle, z * 1.05, { thrust: s.ship.thrust, time: s.elapsed });
  strokeCircle(c, ship.x, ship.y, 46 * z, 'rgba(155, 232, 218, 0.5)', 1.5);
  obstacles.push({ x: ship.x - 52 * z, y: ship.y - 52 * z, w: 104 * z, h: 104 * z });
  labels.unshift({ x: ship.x, y: ship.y, radius: 50 * z, title: 'LANTERN', sub: s.autopilot ? 'AUTOPILOT ACTIVE' : 'SURVEY VESSEL' });
  s.labelBoxes = placeLabels(c, labels, obstacles);
  c.restore();
  if (s.flare && s.flare.flash > 0) {
    c.fillStyle = `rgba(255, 214, 160, ${s.flare.flash * 0.55})`;
    c.fillRect(0, 64, 1280, 698);
  }
}

const rand = random(49591);
const STARS = Array.from({ length: 380 }, () => ({ x: rand() * 1280, y: rand() * 800, r: rand() * 1.6 + 0.4, a: rand() * 0.7 + 0.2, depth: 0.015 + rand() * 0.03 }));
const ROCKS = Array.from({ length: 130 }, () => ({ a: rand() * TAU, r: 150 + rand() * 75, size: 1.5 + rand() * 6, shade: 120 + Math.floor(rand() * 80) }));
const STAR_COLORS = [['#fff3c4', '255,183,99'], ['#ffe2cf', '244,111,91'], ['#f6f9ff', '175,210,255'], ['#e6f6ff', '112,181,255']];
const LEVEL_NAMES = ['', 'PINGED', 'SURVEYED', 'DEEP SCANNED'];
const CONTACT_SUBTITLES = { wreck: 'WRECK · SALVAGE', anomaly: 'ANOMALY · STUDY', belt: 'BELT · MINERALS', probe: 'CONTRACT PROBE' };
const WRECK_HULL = [-26, -8, 4, -12, 25, 0, 5, 10, -27, 6];
const backdrops = new Map();

// Screen regions the HUD may cover this frame; world labels steer clear of them.
function uiObstacles(s) {
  const list = [];
  if (s.surveyCardTime > 0 && s.target && s.target.level >= 2) list.push({ x: 290, y: 84, w: 420, h: 300 });
  if (s.banner && s.banner.time > 0) list.push({ x: 330, y: 672, w: 620, h: 80 });
  if (s.message && s.message.time > 0) list.push({ x: 330, y: 594, w: 620, h: 74 });
  if (s.flare && s.flare.countdown < 11) list.push({ x: 396, y: 70, w: 488, h: 70 });
  if (s.tutorial && !s.tutorial.done) list.push({ x: 300, y: 100, w: 680, h: 58 });
  return list;
}

// The nebula is painted once per star colour and system type, then reused under parallax stars.
function drawBackdrop(c, s, sys) {
  const key = `${s.system % 4}-${sys.type}`;
  if (!backdrops.has(key)) backdrops.set(key, paintBackdrop(s.system % 4, sys.type));
  c.drawImage(backdrops.get(key), 0, 0);
  for (const star of STARS) {
    c.fillStyle = `rgba(222, 240, 236, ${star.a})`;
    c.fillRect((((star.x - s.camera.x * star.depth) % 1280) + 1280) % 1280, (((star.y - s.camera.y * star.depth) % 800) + 800) % 800, star.r, star.r);
  }
}

function paintBackdrop(tint, type) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const g = canvas.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, '#070d1f');
  bg.addColorStop(0.5, '#0f2836');
  bg.addColorStop(1, '#160f25');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1280, 800);
  const blobs = [[760, 260, 560, 'rgba(39,143,151,0.24)'], [240, 660, 480, 'rgba(93,64,139,0.24)'], [1080, 640, 440, 'rgba(184,91,86,0.15)'],
    [420, 200, 300, tint % 2 ? 'rgba(200,120,90,0.10)' : 'rgba(90,150,220,0.10)']];
  if (type === 'storm') blobs.push([860, 250, 520, 'rgba(214,98,90,0.26)']);
  if (type === 'nebula') blobs.push([640, 430, 640, 'rgba(70,130,230,0.22)']);
  for (const [x, y, r, color] of blobs) drawGlow(g, x, y, r, color);
  return canvas;
}

function drawStarCorona(c, x, y, z, systemId, time, flare) {
  const [core, rgb] = STAR_COLORS[systemId % 4];
  const warning = flare && flare.countdown < FLARE_WARNING_SECONDS ? 1 - flare.countdown / FLARE_WARNING_SECONDS : 0;
  const reach = (250 + warning * 80) * z;
  const glow = c.createRadialGradient(x, y, 0, x, y, reach);
  glow.addColorStop(0, core);
  glow.addColorStop(0.13, `rgba(${rgb},0.85)`);
  glow.addColorStop(0.35, `rgba(${rgb},${0.22 + warning * 0.2})`);
  glow.addColorStop(1, `rgba(${rgb},0)`);
  fillCircle(c, x, y, reach, glow);
  // Twelve slow corona spikes, flaring longer as an eruption nears.
  for (let i = 0; i < 12; i++) {
    const a = time * 0.05 + (i * Math.PI) / 6;
    const k = (70 + (i % 3) * 30) * z * (1 + warning * 0.6);
    fillShape(c, [x - Math.sin(a) * 7 * z, y + Math.cos(a) * 7 * z, x + Math.cos(a) * k, y + Math.sin(a) * k, x + Math.sin(a) * 7 * z, y - Math.cos(a) * 7 * z], `rgba(${rgb},${0.16 + warning * 0.25})`);
  }
  fillCircle(c, x, y, 38 * z, core);
  strokeShape(c, [x - 170 * z, y, x + 170 * z, y], `rgba(${rgb},0.3)`, 1.5, false);
  strokeShape(c, [x, y - 110 * z, x, y + 110 * z], `rgba(${rgb},0.3)`, 1.5, false);
}

function drawFlareShadows(c, s, at) {
  const alpha = 0.42 * (0.5 + Math.sin(s.elapsed * 6) * 0.15) + 0.18;
  for (const planet of s.systems[s.system].planets) {
    const points = shadowStrip(planet).flatMap((p) => {
      const q = at(p.x, p.y);
      return [q.x, q.y];
    });
    fillShape(c, points, `rgba(2, 8, 16, ${alpha})`);
    c.setLineDash([6, 8]);
    strokeShape(c, points, 'rgba(143, 230, 214, 0.35)', 1);
    c.setLineDash([]);
  }
}

function drawContact(c, contact, x, y, z, time) {
  const used = contact.used;
  if (contact.type === 'wreck') {
    c.save();
    c.translate(x, y);
    c.scale(z * 1.15, z * 1.15);
    c.rotate(-0.4);
    fillShape(c, WRECK_HULL, '#5f5753');
    strokeShape(c, WRECK_HULL, used ? '#9a9387' : '#ecc489', 2);
    strokeShape(c, [-9, -11, -16, -25, 2, -12], used ? '#9a9387' : '#ecc489', 2, false);
    strokeShape(c, [-10, 9, -18, 22, 4, 10], used ? '#9a9387' : '#ecc489', 2, false);
    c.fillStyle = used ? '#4b4a48' : '#ffd38f';
    c.fillRect(-4, -3, 6, 5);
    c.restore();
  } else if (contact.type === 'anomaly') {
    drawGlow(c, x, y, 34 * z, used ? 'rgba(140,120,170,0.25)' : 'rgba(205,160,255,0.45)', 'rgba(160,120,255,0)');
    for (let i = 0; i < 3; i++) {
      const a = 0.5 + time * (0.3 + i * 0.15) * (i % 2 ? -1 : 1);
      const r = (11 + i * 5) * z * Math.SQRT2;
      const corners = [0, 1, 2, 3].flatMap((k) => [x + Math.cos(a + (k * Math.PI) / 2) * r, y + Math.sin(a + (k * Math.PI) / 2) * r]);
      strokeShape(c, corners, used ? '#9d8fb5' : '#dcb6ff', 2);
    }
  } else if (contact.type === 'probe') {
    c.fillStyle = '#4b6d8c';
    c.fillRect(x - 7 * z, y - 7 * z, 14 * z, 14 * z);
    c.fillStyle = '#2d4f78';
    c.fillRect(x - 26 * z, y - 5 * z, 16 * z, 10 * z);
    c.fillRect(x + 10 * z, y - 5 * z, 16 * z, 10 * z);
    if (!used && Math.sin(time * 5) > 0) fillCircle(c, x, y - 12 * z, 3 * z, '#ffe08a');
  } else strokeCircle(c, x, y, 11 * z, '#e7c292', 1.5);
}

function drawScanPulse(c, s, ship, z) {
  if (s.ring <= 0) return;
  const fade = Math.max(0, 1 - s.ring / 700);
  strokeCircle(c, ship.x, ship.y, s.ring * z, `rgba(119, 255, 230, ${fade * 0.8})`, 3);
  strokeCircle(c, ship.x, ship.y, s.ring * z - 10, `rgba(119, 255, 230, ${fade * 0.3})`, 12);
  const sweep = s.ring / 110;
  strokeShape(c, [ship.x, ship.y, ship.x + Math.cos(sweep) * s.ring * z, ship.y + Math.sin(sweep) * s.ring * z], `rgba(119, 255, 230, ${fade * 0.45})`, 2, false);
}

function drawTargetLock(c, s, ship, t, r) {
  c.setLineDash([5, 7]);
  strokeShape(c, [ship.x, ship.y, t.x, t.y], 'rgba(255, 211, 142, 0.65)', 1.5, false);
  c.setLineDash([]);
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    c.beginPath();
    c.arc(t.x, t.y, r, a - 0.3, a + 0.3);
    c.lineWidth = 2.5;
    c.stroke();
  }
}
