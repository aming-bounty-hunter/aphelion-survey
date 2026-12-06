// The system plate: survey orbits, lit worlds, contacts, debris, the Lantern and its track, scan returns and callouts.
import { random } from './universe.js';
import { drawPlanet, drawMoon } from './render-planets.js';
import { drawStarfield, drawLocalStar, STAR_KINDS } from './render-starfield.js';
import { placeLabels } from './label-layout.js';
import { drawLanternShip } from './render-ship.js';
import { worldToScreen, shakeOffset, STAR_POSITION } from './camera.js';
import { shadowStrip, FLARE_WARNING_SECONDS } from './solar-flares.js';
import { INK, TAU, fillCircle, strokeCircle, fillShape, strokeShape, line, drawGlow } from './draw-kit.js';

export function drawSpace(c, s) {
  const sys = s.systems[s.system];
  const kind = s.system % 4;
  const z = s.zoom || 1;
  const at = (x, y) => worldToScreen(s, x, y);
  drawStarfield(c, s, sys);
  const shake = shakeOffset(s);
  c.save();
  c.translate(shake.x, shake.y);
  const star = at(STAR_POSITION.x, STAR_POSITION.y);
  const warning = s.flare && s.flare.countdown < FLARE_WARNING_SECONDS ? 1 - Math.max(0, s.flare.countdown) / FLARE_WARNING_SECONDS : 0;
  drawLocalStar(c, star.x, star.y, z, kind, s.elapsed, warning);
  for (const p of sys.planets) {
    const orbit = Math.hypot(p.x - STAR_POSITION.x, p.y - STAR_POSITION.y) * z;
    strokeCircle(c, star.x, star.y, orbit, 'rgba(239, 230, 208, 0.12)', 1, [2, 8]);
  }
  if (warning) drawFlareShadows(c, s, at, warning);
  drawBelt(c, sys, at, z);
  const labels = [];
  const obstacles = hudObstacles(s);
  obstacles.push({ x: star.x - 46 * z, y: star.y - 46 * z, w: 92 * z, h: 92 * z });
  for (const p of sys.planets) {
    const pos = at(p.x, p.y);
    const r = p.r * z;
    const light = Math.atan2(STAR_POSITION.y - p.y, STAR_POSITION.x - p.x);
    drawPlanet(c, p, pos.x, pos.y, z, light, STAR_KINDS[kind].tint, Math.ceil(p.r * 1.3));
    obstacles.push({ x: pos.x - r - 4, y: pos.y - r - 4, w: 2 * r + 8, h: 2 * r + 8 });
    if (p.id === 0) {
      const a = 0.5 + s.elapsed * 0.06;
      drawMoon(c, pos.x + Math.cos(a) * (r + 40 * z), pos.y + Math.sin(a) * (r + 40 * z) * 0.55, 8 * z, light);
    }
    if (p.level) labels.push({ x: pos.x, y: pos.y, radius: r, body: p, title: p.name, sub: `${TYPE_NAMES[p.type]} · ${LEVEL_NAMES[p.level]}` });
  }
  for (const shard of sys.debris || []) drawShard(c, at(shard.x, shard.y), shard, z);
  for (const contact of sys.contacts) {
    const pos = at(contact.x, contact.y);
    drawContact(c, contact, pos.x, pos.y, z, s.elapsed);
    obstacles.push({ x: pos.x - 24 * z, y: pos.y - 24 * z, w: 48 * z, h: 48 * z, soft: true });
    if (contact.revealed) labels.push({ x: pos.x, y: pos.y, radius: 22 * z, body: contact, title: contact.name, sub: contact.used ? 'spent' : CONTACT_NOTES[contact.type] });
  }
  const ship = at(s.ship.x, s.ship.y);
  drawTrack(c, s, at);
  drawEmbers(c, s, at, z);
  drawScanPulse(c, s, sys, ship, at, z);
  if (s.target) drawTargetLock(c, ship, at(s.target.x, s.target.y), ((s.target.r || 18) + 14) * z);
  drawBearingRing(c, s, ship, z);
  drawLanternShip(c, ship.x, ship.y, s.ship.angle, z * 1.35, { thrust: s.ship.thrust, time: s.elapsed });
  obstacles.push({ x: ship.x - 64 * z, y: ship.y - 64 * z, w: 128 * z, h: 128 * z });
  const speed = Math.round(Math.hypot(s.ship.vx, s.ship.vy));
  labels.unshift({ x: ship.x, y: ship.y, radius: 58 * z, title: 'Lantern', sub: s.autopilot ? `autopilot · ${speed} km/s` : `${speed} km/s · ${s.ship.thrust ? 'burning' : 'coasting'}`, color: '#ffd9b0' });
  const target = labels.find((l) => l.body === s.target);
  if (target) {
    labels.splice(labels.indexOf(target), 1);
    labels.unshift(target);
    const t = s.target;
    const dist = Math.max(0, Math.hypot(t.x - s.ship.x, t.y - s.ship.y) - (t.r || 0));
    target.extra = [`${Math.round(dist)} km · ${Math.ceil(dist / 50)} fuel`];
    if (t.r && t.level >= 2 && s.system !== 15) target.extra.push(dist < 190 ? 'Hold E · land' : 'Close in to land');
  }
  s.labelBoxes = placeLabels(c, labels, obstacles);
  const landing = s.labelBoxes.find((b) => b.item === target && target.extra.length > 1 && target.extra[1].startsWith('Hold'));
  if (landing) s.hotspots.push({ x: landing.x, y: landing.y, w: landing.w, h: landing.h, action: 'land' });
  c.restore();
  if (s.flare && s.flare.flash > 0) {
    c.fillStyle = `rgba(255, 196, 150, ${s.flare.flash * 0.5})`;
    c.fillRect(0, 0, 1280, 800);
  }
}

const TYPE_NAMES = { ocean: 'Ocean world', ice: 'Ice world', desert: 'Desert world', lava: 'Lava world', gas: 'Gas giant', rock: 'Rock world', ruin: 'Ruin world' };
const LEVEL_NAMES = ['', 'pinged', 'surveyed', 'deep-scanned'];
const CONTACT_NOTES = { wreck: 'Wreck · salvage with E', anomaly: 'Anomaly · study with E', belt: 'Belt · minerals', probe: 'Guild probe · recover' };
const rand = random(49591);
const ROCKS = Array.from({ length: 120 }, () => ({ a: rand() * TAU, r: 140 + rand() * 90, size: 1.6 + rand() * rand() * 7, spin: rand() * TAU }));
const WRECK = [-26, -6, -8, -11, 6, -8, 24, -2, 10, 4, 14, 9, -4, 8, -24, 7];

// HUD regions callouts must keep clear of: the place, the mission, the notebook and the instrument rail.
function hudObstacles(s) {
  const list = [{ x: 0, y: 0, w: 460, h: 150 }, { x: 860, y: 0, w: 420, h: 160 }, { x: 948, y: 150, w: 332, h: 450 }, { x: 0, y: 664, w: 1280, h: 136 }];
  if (s.surveyCardTime > 0 && s.target && s.target.level >= 2) list.push({ x: 24, y: 150, w: 330, h: 230 });
  if (s.banner && s.banner.time > 0) list.push({ x: 320, y: 150, w: 640, h: 120 });
  if (s.message && s.message.time > 0) list.push({ x: 300, y: 600, w: 680, h: 70 });
  return list;
}

function drawBelt(c, sys, at, z) {
  const belt = sys.contacts.find((x) => x.type === 'belt');
  for (const rock of ROCKS) {
    const p = at(belt.x + Math.cos(rock.a) * rock.r * 1.2, belt.y + Math.sin(rock.a) * rock.r * 0.34);
    const k = rock.size * z;
    c.fillStyle = '#2a2622';
    c.beginPath();
    c.ellipse(p.x, p.y, k, k * 0.7, rock.spin, 0, TAU);
    c.fill();
    c.fillStyle = '#8f8476';
    c.beginPath();
    c.ellipse(p.x - k * 0.25, p.y - k * 0.2, k * 0.6, k * 0.42, rock.spin, 0, TAU);
    c.fill();
  }
}

function drawShard(c, p, shard, z) {
  const k = shard.size * z;
  const cos = Math.cos(shard.a) * k;
  const sin = Math.sin(shard.a) * k;
  const plate = [p.x - cos, p.y - sin, p.x + sin * 0.6, p.y - cos * 0.6, p.x + cos, p.y + sin, p.x - sin * 0.5, p.y + cos * 0.5];
  fillShape(c, plate, '#4a4540');
  strokeShape(c, plate.slice(0, 6), '#b8ad98', 1, false);
}

function drawContact(c, contact, x, y, z, time) {
  const used = contact.used;
  if (contact.type === 'wreck') {
    c.save();
    c.translate(x, y);
    c.scale(z * 1.1, z * 1.1);
    c.rotate(-0.5);
    fillShape(c, WRECK, '#3b3733');
    strokeShape(c, WRECK, used ? INK.smoke : '#c9bea6', 1.4);
    strokeShape(c, [-8, -11, -14, -22, 0, -10], used ? INK.smoke : '#c9bea6', 1.4, false);
    strokeShape(c, [-6, 8, -14, 19, 3, 9], used ? INK.smoke : '#c9bea6', 1.4, false);
    c.restore();
    if (!used && Math.sin(time * 3.4) > 0.2) drawGlow(c, x + 6 * z, y - 4 * z, 10 * z, 'rgba(255, 106, 61, 0.95)');
  } else if (contact.type === 'anomaly') {
    c.globalCompositeOperation = 'lighter';
    drawGlow(c, x, y, 40 * z, used ? 'rgba(150, 140, 190, 0.18)' : 'rgba(190, 180, 255, 0.32)');
    c.globalCompositeOperation = 'source-over';
    fillCircle(c, x, y, 9 * z, '#04050a');
    strokeCircle(c, x, y, 12 * z, used ? 'rgba(200, 196, 220, 0.5)' : 'rgba(236, 230, 255, 0.95)', 2);
    for (let i = 0; i < 2; i++) {
      const a = time * (0.4 + i * 0.25) * (i ? -1 : 1);
      const r = (19 + i * 7) * z;
      strokeShape(c, [0, 1, 2, 3].flatMap((k) => [x + Math.cos(a + k * Math.PI / 2) * r, y + Math.sin(a + k * Math.PI / 2) * r]), 'rgba(214, 206, 240, 0.55)', 1);
    }
  } else if (contact.type === 'probe') {
    c.fillStyle = '#9a917f';
    c.fillRect(x - 5 * z, y - 5 * z, 10 * z, 10 * z);
    c.fillStyle = '#3d4552';
    c.fillRect(x - 22 * z, y - 4 * z, 14 * z, 8 * z);
    c.fillRect(x + 8 * z, y - 4 * z, 14 * z, 8 * z);
    if (!used && Math.sin(time * 5) > 0) fillCircle(c, x, y - 9 * z, 3 * z, INK.signal);
  } else if (!contact.revealed) strokeCircle(c, x, y, 10 * z, 'rgba(239, 230, 208, 0.3)', 1, [2, 3]);
}

// The drift track: a dotted survey line of where the Lantern has been, with a tick every few seconds.
function drawTrack(c, s, at) {
  const trail = s.trail || [];
  for (let i = 0; i < trail.length; i++) {
    const p = at(trail[i].x, trail[i].y);
    const age = (trail.length - i) / trail.length;
    fillCircle(c, p.x, p.y, i % 8 === 0 ? 2.4 : 1.3, `rgba(239, 230, 208, ${0.55 * (1 - age) + 0.08})`);
  }
}

function drawEmbers(c, s, at, z) {
  c.globalCompositeOperation = 'lighter';
  for (const p of s.particles) {
    const pos = at(p.x, p.y);
    const life = Math.min(1, p.life);
    fillCircle(c, pos.x, pos.y, (1 + life * 2.6) * z, `rgba(255, ${Math.round(90 + life * 130)}, ${Math.round(50 + life * 90)}, ${life * 0.75})`);
  }
  c.globalCompositeOperation = 'source-over';
}

// The scan pulse: a ticked ring sweeping out; every body it crosses answers with a bracket and a ping line.
function drawScanPulse(c, s, sys, ship, at, z) {
  if (s.ring <= 0) return;
  const r = s.ring * z;
  const fade = Math.max(0, 1 - s.ring / 680);
  c.globalCompositeOperation = 'lighter';
  strokeCircle(c, ship.x, ship.y, Math.max(0, r - 10), `rgba(255, 170, 120, ${0.14 * fade})`, 18);
  c.globalCompositeOperation = 'source-over';
  strokeCircle(c, ship.x, ship.y, r, `rgba(239, 230, 208, ${0.85 * fade})`, 1.5);
  c.beginPath();
  for (let i = 0; i < 72; i++) {
    const a = (i * TAU) / 72;
    const k = i % 18 === 0 ? 16 : i % 2 ? 0 : 7;
    c.moveTo(ship.x + Math.cos(a) * r, ship.y + Math.sin(a) * r);
    c.lineTo(ship.x + Math.cos(a) * (r - k), ship.y + Math.sin(a) * (r - k));
  }
  c.strokeStyle = `rgba(239, 230, 208, ${0.7 * fade})`;
  c.lineWidth = 1.5;
  c.stroke();
  for (const body of [...sys.planets, ...sys.contacts]) {
    const since = s.ring - (Math.hypot(body.x - s.ship.x, body.y - s.ship.y) - (body.r || 0));
    if (since < 0 || since > 300) continue;
    const k = 1 - since / 300;
    const pos = at(body.x, body.y);
    const reach = (body.r || 16) * z + 10 + (1 - k) * 14;
    const ink = body.type === 'anomaly' || body.type === 'wreck' ? `rgba(255, 106, 61, ${k})` : `rgba(239, 230, 208, ${k})`;
    for (let q = 0; q < 4; q++) {
      const a = q * (Math.PI / 2) + Math.PI / 4;
      c.strokeStyle = ink;
      c.lineWidth = 2;
      c.beginPath();
      c.arc(pos.x, pos.y, reach, a - 0.22, a + 0.22);
      c.stroke();
    }
    line(c, ship.x, ship.y, pos.x, pos.y, `rgba(239, 230, 208, ${0.3 * k})`, 1, [3, 6]);
  }
}

function drawTargetLock(c, ship, t, r) {
  line(c, ship.x, ship.y, t.x, t.y, 'rgba(239, 230, 208, 0.35)', 1, [5, 7]);
  c.strokeStyle = INK.bone;
  c.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI / 2);
    c.beginPath();
    c.arc(t.x, t.y, r, a - 0.18, a + 0.18);
    c.stroke();
  }
}

// A compass rose of ticks around the ship, with the heading and the velocity vector inked on it.
function drawBearingRing(c, s, ship, z) {
  const r = 50 * z * 1.35;
  c.beginPath();
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36;
    const k = i % 9 === 0 ? 9 : 4;
    c.moveTo(ship.x + Math.cos(a) * r, ship.y + Math.sin(a) * r);
    c.lineTo(ship.x + Math.cos(a) * (r + k), ship.y + Math.sin(a) * (r + k));
  }
  c.strokeStyle = 'rgba(239, 230, 208, 0.32)';
  c.lineWidth = 1;
  c.stroke();
  const h = s.ship.angle;
  fillShape(c, [ship.x + Math.cos(h) * (r + 14), ship.y + Math.sin(h) * (r + 14), ship.x + Math.cos(h + 0.07) * (r + 3), ship.y + Math.sin(h + 0.07) * (r + 3),
    ship.x + Math.cos(h - 0.07) * (r + 3), ship.y + Math.sin(h - 0.07) * (r + 3)], INK.bone);
  const speed = Math.hypot(s.ship.vx, s.ship.vy);
  if (speed < 12) return;
  const len = Math.min(150, speed * 0.7) * z;
  const ux = s.ship.vx / speed;
  const uy = s.ship.vy / speed;
  const tip = [ship.x + ux * (r + len), ship.y + uy * (r + len)];
  line(c, ship.x + ux * r, ship.y + uy * r, tip[0], tip[1], 'rgba(239, 230, 208, 0.6)', 1.2, [6, 4]);
  strokeShape(c, [tip[0] - ux * 9 - uy * 5, tip[1] - uy * 9 + ux * 5, tip[0], tip[1], tip[0] - ux * 9 + uy * 5, tip[1] - uy * 9 - ux * 5], 'rgba(239, 230, 208, 0.8)', 1.4, false);
}

function drawFlareShadows(c, s, at, warning) {
  for (const planet of s.systems[s.system].planets) {
    const points = shadowStrip(planet).flatMap((p) => {
      const q = at(p.x, p.y);
      return [q.x, q.y];
    });
    fillShape(c, points, `rgba(4, 5, 10, ${0.35 + warning * 0.3})`);
    strokeShape(c, points, 'rgba(239, 230, 208, 0.4)', 1, true, [6, 8]);
  }
}
