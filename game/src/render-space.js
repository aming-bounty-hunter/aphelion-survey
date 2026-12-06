// Star-lit systems: nebula backdrop, corona, orbits, belt, worlds, contacts, hazards and the Lantern.
import { random } from './universe.js';
import { drawPlanet } from './render-planets.js';
import { placeLabels } from './label-layout.js';
import { drawLanternShip } from './render-ship.js';
import { worldToScreen, shakeOffset, STAR_POSITION } from './camera.js';
import { shadowStrip, FLARE_WARNING_SECONDS } from './solar-flares.js';
import { LENS_POSITION } from './hazards.js';

const VIEW_TOP = 64;
const VIEW_BOTTOM = 762;
const rand = random(49591);
const STARS = Array.from({ length: 380 }, () => ({
  x: rand() * 1280,
  y: rand() * 800,
  r: rand() * 1.6 + 0.4,
  a: rand() * 0.7 + 0.2,
  depth: 0.015 + rand() * 0.03,
}));
const ROCKS = Array.from({ length: 130 }, () => ({
  a: rand() * Math.PI * 2,
  r: 150 + rand() * 75,
  size: 1.5 + rand() * 6,
  shade: 120 + Math.floor(rand() * 80),
}));
const STAR_COLORS = [
  ['#fff3c4', '255,183,99'],
  ['#ffe2cf', '244,111,91'],
  ['#f6f9ff', '175,210,255'],
  ['#e6f6ff', '112,181,255'],
];
const backdrops = new Map();

export function drawSpace(c, s) {
  const sys = s.systems[s.system];
  drawBackdrop(c, s, sys);
  const shake = shakeOffset(s);
  c.save();
  c.beginPath();
  c.rect(0, VIEW_TOP, 1280, VIEW_BOTTOM - VIEW_TOP);
  c.clip();
  c.translate(shake.x, shake.y);
  const z = s.zoom || 1;
  const at = (x, y) => worldToScreen(s, x, y);
  const labels = [];
  const obstacles = [];
  if (s.surveyCardTime > 0 && s.target && s.target.level >= 2) obstacles.push({ x: 290, y: 84, w: 420, h: 300 });
  if (s.banner && s.banner.time > 0) obstacles.push({ x: 330, y: 672, w: 620, h: 80 });
  if (s.message && s.message.time > 0) obstacles.push({ x: 330, y: 594, w: 620, h: 74 });
  if (s.flare && s.flare.countdown < 11) obstacles.push({ x: 396, y: 70, w: 488, h: 70 });
  if (s.tutorial && !s.tutorial.done) obstacles.push({ x: 300, y: 100, w: 680, h: 58 });
  const star = at(STAR_POSITION.x, STAR_POSITION.y);
  drawStarCorona(c, star.x, star.y, z, s.system, s.elapsed, s.flare);
  drawOrbits(c, star, z);
  if (s.flare && s.flare.countdown < FLARE_WARNING_SECONDS) drawFlareShadows(c, s, at);
  drawAsteroidBelt(c, sys, at, z);
  if (sys.type === 'gravity') drawGravityLens(c, s, sys, at, z);
  for (const p of sys.planets) {
    const pos = at(p.x, p.y);
    const r = p.r * z;
    drawPlanet(c, p, pos.x, pos.y, z);
    obstacles.push({ x: pos.x - r - 5, y: pos.y - r - 5, w: 2 * r + 10, h: 2 * r + 10 });
    if (p.id === 0) drawMoon(c, pos, r, z, s.elapsed);
    if (p.level) labels.push({ x: pos.x, y: pos.y, radius: r, title: p.name, sub: `${p.type} · ${LEVEL_NAMES[p.level]}` });
  }
  if (sys.debris) drawDebris(c, sys.debris, at, z);
  for (const contact of sys.contacts) {
    const pos = at(contact.x, contact.y);
    drawContact(c, contact, pos.x, pos.y, z, s.elapsed);
    obstacles.push({ x: pos.x - 26 * z, y: pos.y - 26 * z, w: 52 * z, h: 52 * z, soft: true });
    if (contact.revealed) {
      labels.push({
        x: pos.x,
        y: pos.y,
        radius: 26 * z,
        title: contact.name,
        sub: contact.used ? 'EXHAUSTED' : CONTACT_SUBTITLES[contact.type] || 'CONTACT',
        color: contact.type === 'anomaly' ? '#e2ccff' : '#ffdca0',
      });
    }
  }
  drawExhaust(c, s, at, z);
  const ship = at(s.ship.x, s.ship.y);
  drawScanPulse(c, s, ship, z);
  drawTargetLock(c, s, ship, at, z);
  drawVelocityVector(c, s, ship, z);
  drawLanternShip(c, ship.x, ship.y, s.ship.angle, z * 1.05, { thrust: s.ship.thrust, time: s.elapsed });
  c.strokeStyle = 'rgba(155, 232, 218, 0.5)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(ship.x, ship.y, 46 * z, 0, Math.PI * 2);
  c.stroke();
  obstacles.push({ x: ship.x - 52 * z, y: ship.y - 52 * z, w: 104 * z, h: 104 * z });
  labels.unshift({ x: ship.x, y: ship.y, radius: 50 * z, title: 'LANTERN', sub: s.autopilot ? 'AUTOPILOT ACTIVE' : 'SURVEY VESSEL' });
  s.labelBoxes = placeLabels(c, labels, obstacles);
  s.bodyBoxes = obstacles;
  c.restore();
  if (s.flare && s.flare.flash > 0) {
    c.fillStyle = `rgba(255, 214, 160, ${s.flare.flash * 0.55})`;
    c.fillRect(0, VIEW_TOP, 1280, VIEW_BOTTOM - VIEW_TOP);
  }
}

const LEVEL_NAMES = ['', 'PINGED', 'SURVEYED', 'DEEP SCANNED'];
const CONTACT_SUBTITLES = {
  wreck: 'WRECK · SALVAGE',
  anomaly: 'ANOMALY · STUDY',
  belt: 'BELT · MINERALS',
  probe: 'CONTRACT PROBE',
};

// The nebula is painted once per star colour and storm state, then reused with parallax stars on top.
function drawBackdrop(c, s, sys) {
  const key = `${s.system % 4}-${sys.type === 'storm'}-${sys.type === 'nebula'}`;
  if (!backdrops.has(key)) backdrops.set(key, paintBackdrop(s.system % 4, sys.type));
  c.drawImage(backdrops.get(key), 0, 0);
  for (const star of STARS) {
    const x = (((star.x - s.camera.x * star.depth) % 1280) + 1280) % 1280;
    const y = (((star.y - s.camera.y * star.depth) % 800) + 800) % 800;
    c.fillStyle = `rgba(222, 240, 236, ${star.a})`;
    c.fillRect(x, y, star.r, star.r);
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
  const blobs = [
    [760, 260, 560, 'rgba(39,143,151,0.24)'],
    [240, 660, 480, 'rgba(93,64,139,0.24)'],
    [1080, 640, 440, 'rgba(184,91,86,0.15)'],
    [420, 200, 300, tint % 2 ? 'rgba(200,120,90,0.10)' : 'rgba(90,150,220,0.10)'],
  ];
  if (type === 'storm') blobs.push([860, 250, 520, 'rgba(214,98,90,0.26)']);
  if (type === 'nebula') blobs.push([640, 430, 640, 'rgba(70,130,230,0.22)']);
  for (const [x, y, r, color] of blobs) {
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 1280, 800);
  }
  const dust = random(7 + tint);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 900; i++) {
    const t = dust();
    const x = t * 1280;
    const y = 640 - t * 520 + (dust() - 0.5) * 160 * (1 - Math.abs(t - 0.5));
    g.fillStyle = `rgba(160, 200, 230, ${0.02 + dust() * 0.05})`;
    g.fillRect(x, y, 2, 2);
  }
  g.globalCompositeOperation = 'source-over';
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
  c.fillStyle = glow;
  c.beginPath();
  c.arc(x, y, reach, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.translate(x, y);
  c.rotate(time * 0.05);
  c.fillStyle = `rgba(${rgb},${0.16 + warning * 0.25})`;
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    const spike = (70 + (i % 3) * 30 + Math.sin(time * 1.3 + i) * 8) * z * (1 + warning * 0.6);
    c.beginPath();
    c.moveTo(0, -7 * z);
    c.lineTo(spike, 0);
    c.lineTo(0, 7 * z);
    c.fill();
  }
  c.restore();
  c.fillStyle = core;
  c.beginPath();
  c.arc(x, y, 38 * z, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = `rgba(${rgb},0.3)`;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(x - 170 * z, y);
  c.lineTo(x + 170 * z, y);
  c.moveTo(x, y - 110 * z);
  c.lineTo(x, y + 110 * z);
  c.stroke();
}

function drawOrbits(c, star, z) {
  c.strokeStyle = 'rgba(145, 206, 209, 0.17)';
  c.lineWidth = 1;
  for (const r of [235, 360, 490, 620]) {
    c.beginPath();
    c.ellipse(star.x, star.y, r * 1.5 * z, r * 0.72 * z, -0.22, 0, Math.PI * 2);
    c.stroke();
  }
}

function drawFlareShadows(c, s, at) {
  const pulse = 0.5 + Math.sin(s.elapsed * 6) * 0.15;
  for (const planet of s.systems[s.system].planets) {
    const corners = shadowStrip(planet).map((p) => at(p.x, p.y));
    c.fillStyle = `rgba(2, 8, 16, ${0.42 * pulse + 0.18})`;
    c.beginPath();
    corners.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(143, 230, 214, 0.35)';
    c.setLineDash([6, 8]);
    c.stroke();
    c.setLineDash([]);
  }
}

function drawAsteroidBelt(c, sys, at, z) {
  const belt = sys.contacts.find((x) => x.type === 'belt');
  if (!belt) return;
  for (const rock of ROCKS) {
    const pos = at(belt.x + Math.cos(rock.a) * rock.r * 1.2, belt.y + Math.sin(rock.a) * rock.r * 0.32);
    c.fillStyle = `rgba(${rock.shade + 40}, ${rock.shade + 25}, ${rock.shade}, 0.75)`;
    c.beginPath();
    c.ellipse(pos.x, pos.y, rock.size * z, rock.size * 0.65 * z, rock.a, 0, Math.PI * 2);
    c.fill();
  }
}

function drawGravityLens(c, s, sys, at, z) {
  const pos = at(LENS_POSITION.x, LENS_POSITION.y);
  const r = LENS_POSITION.r * z;
  for (let i = 4; i >= 1; i--) {
    c.strokeStyle = `rgba(190, 210, 255, ${0.12 + i * 0.06})`;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(pos.x, pos.y, r * (0.4 + i * 0.22), r * (0.4 + i * 0.22) * 0.92, s.elapsed * 0.2 * i, 0.3, Math.PI * 1.7);
    c.stroke();
  }
  const core = c.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r * 0.5);
  core.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
  core.addColorStop(0.7, 'rgba(10, 16, 40, 0.6)');
  core.addColorStop(1, 'rgba(160, 190, 255, 0.0)');
  c.fillStyle = core;
  c.beginPath();
  c.arc(pos.x, pos.y, r * 0.5, 0, Math.PI * 2);
  c.fill();
  if (!sys.lensUsed) {
    c.fillStyle = '#cfdcff';
    c.font = '800 16px system-ui, sans-serif';
    c.textAlign = 'center';
    c.fillText('GRAVITY LENS', pos.x, pos.y + r + 24);
    c.textAlign = 'left';
  }
}

function drawMoon(c, pos, r, z, time) {
  const a = 0.5 + time * 0.08;
  const mx = pos.x + Math.cos(a) * (r + 36 * z);
  const my = pos.y + Math.sin(a) * (r + 36 * z) * 0.5;
  const moon = c.createRadialGradient(mx - 2 * z, my - 2 * z, 0, mx, my, 7 * z);
  moon.addColorStop(0, '#e6f0ea');
  moon.addColorStop(1, '#7d918f');
  c.fillStyle = moon;
  c.beginPath();
  c.arc(mx, my, 7 * z, 0, Math.PI * 2);
  c.fill();
}

function drawDebris(c, debris, at, z) {
  c.fillStyle = '#8e8a86';
  c.strokeStyle = '#d8c3a2';
  c.lineWidth = 1;
  for (const shard of debris) {
    const pos = at(shard.x, shard.y);
    c.save();
    c.translate(pos.x, pos.y);
    c.rotate(shard.a);
    c.scale(z, z);
    c.beginPath();
    c.moveTo(-shard.size, -shard.size * 0.4);
    c.lineTo(shard.size * 0.6, -shard.size * 0.6);
    c.lineTo(shard.size, shard.size * 0.3);
    c.lineTo(-shard.size * 0.4, shard.size * 0.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
}

function drawContact(c, contact, x, y, z, time) {
  if (contact.type === 'wreck') drawWreck(c, x, y, z, contact.used);
  else if (contact.type === 'anomaly') drawAnomaly(c, x, y, z, time, contact.used);
  else if (contact.type === 'probe') drawProbe(c, x, y, z, time, contact.used);
  else {
    c.strokeStyle = '#e7c292';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(x, y, 11 * z, 0, Math.PI * 2);
    c.stroke();
  }
}

function drawWreck(c, x, y, z, used) {
  c.save();
  c.translate(x, y);
  c.scale(z * 1.15, z * 1.15);
  c.rotate(-0.4);
  c.strokeStyle = used ? '#9a9387' : '#ecc489';
  c.fillStyle = '#5f5753';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-26, -8);
  c.lineTo(4, -12);
  c.lineTo(25, 0);
  c.lineTo(5, 10);
  c.lineTo(-27, 6);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-9, -11);
  c.lineTo(-16, -25);
  c.lineTo(2, -12);
  c.moveTo(-10, 9);
  c.lineTo(-18, 22);
  c.lineTo(4, 10);
  c.stroke();
  c.fillStyle = used ? '#4b4a48' : '#ffd38f';
  c.fillRect(-4, -3, 6, 5);
  c.restore();
}

function drawAnomaly(c, x, y, z, time, used) {
  c.save();
  c.translate(x, y);
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, 34 * z);
  glow.addColorStop(0, used ? 'rgba(140,120,170,0.25)' : 'rgba(205,160,255,0.45)');
  glow.addColorStop(1, 'rgba(160,120,255,0)');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(0, 0, 34 * z, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = used ? '#9d8fb5' : '#dcb6ff';
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    c.save();
    c.rotate(0.5 + time * (0.3 + i * 0.15) * (i % 2 ? -1 : 1));
    const r = (11 + i * 5) * z;
    c.strokeRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
  c.restore();
}

function drawProbe(c, x, y, z, time, used) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.rotate(0.3);
  c.strokeStyle = '#cfe7ff';
  c.fillStyle = '#4b6d8c';
  c.lineWidth = 1.5;
  c.fillRect(-7, -7, 14, 14);
  c.strokeRect(-7, -7, 14, 14);
  c.fillStyle = '#2d4f78';
  c.fillRect(-26, -5, 16, 10);
  c.fillRect(10, -5, 16, 10);
  c.strokeRect(-26, -5, 16, 10);
  c.strokeRect(10, -5, 16, 10);
  if (!used && Math.sin(time * 5) > 0) {
    c.fillStyle = '#ffe08a';
    c.beginPath();
    c.arc(0, -12, 3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawExhaust(c, s, at, z) {
  for (const p of s.particles) {
    const pos = at(p.x, p.y);
    const life = Math.min(1, p.life);
    c.fillStyle = `rgba(${Math.floor(150 + life * 100)}, ${Math.floor(210 + life * 40)}, 255, ${life * 0.8})`;
    c.beginPath();
    c.arc(pos.x, pos.y, (1.5 + p.life * 3) * z, 0, Math.PI * 2);
    c.fill();
  }
}

function drawScanPulse(c, s, ship, z) {
  if (s.ring <= 0) return;
  const fade = Math.max(0, 1 - s.ring / 700);
  c.strokeStyle = `rgba(119, 255, 230, ${fade * 0.8})`;
  c.lineWidth = 3;
  c.beginPath();
  c.arc(ship.x, ship.y, s.ring * z, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = `rgba(119, 255, 230, ${fade * 0.3})`;
  c.lineWidth = 12;
  c.beginPath();
  c.arc(ship.x, ship.y, Math.max(1, s.ring * z - 10), 0, Math.PI * 2);
  c.stroke();
  const sweep = s.ring / 110;
  const g = c.createLinearGradient(ship.x, ship.y, ship.x + Math.cos(sweep) * s.ring * z, ship.y + Math.sin(sweep) * s.ring * z);
  g.addColorStop(0, `rgba(119, 255, 230, ${fade * 0.5})`);
  g.addColorStop(1, 'rgba(119, 255, 230, 0)');
  c.strokeStyle = g;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(ship.x, ship.y);
  c.lineTo(ship.x + Math.cos(sweep) * s.ring * z, ship.y + Math.sin(sweep) * s.ring * z);
  c.stroke();
}

function drawTargetLock(c, s, ship, at, z) {
  if (!s.target) return;
  const t = at(s.target.x, s.target.y);
  const r = ((s.target.r || 20) + 16) * z;
  c.strokeStyle = 'rgba(255, 211, 142, 0.65)';
  c.lineWidth = 1.5;
  c.setLineDash([5, 7]);
  c.beginPath();
  c.moveTo(ship.x, ship.y);
  c.lineTo(t.x, t.y);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2) + Math.PI / 4;
    c.beginPath();
    c.arc(t.x, t.y, r, a - 0.3, a + 0.3);
    c.stroke();
  }
}

function drawVelocityVector(c, s, ship, z) {
  c.strokeStyle = 'rgba(157, 227, 224, 0.85)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(ship.x, ship.y);
  c.lineTo(ship.x + s.ship.vx * 0.45 * z, ship.y + s.ship.vy * 0.45 * z);
  c.stroke();
}
