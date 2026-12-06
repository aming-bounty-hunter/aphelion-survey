// Inertial ship flight: thrust, braking, mouse steering, autopilot, gravity, collisions, exhaust and the drift track.
import { worldToScreen } from './camera.js';

export function nearestContact(s) {
  let contact = null;
  let distance = Infinity;
  for (const p of [...s.systems[s.system].planets, ...s.systems[s.system].contacts]) {
    const d = Math.hypot(p.x - s.ship.x, p.y - s.ship.y) - (p.r || 0);
    if (d < distance) [contact, distance] = [p, d];
  }
  return { contact, distance };
}

const turnToward = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function updateShip(s, keys, dt) {
  const p = s.ship;
  const turn = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  p.angle += turn * 2.7 * dt;
  if ((s.mouseSteer || keys.has('MouseRight')) && !turn) {
    const at = worldToScreen(s, p.x, p.y);
    p.angle += turnToward(p.angle, Math.atan2(s.pointer.y - at.y, s.pointer.x - at.x)) * Math.min(1, dt * 4);
  }
  let thrust = keys.has('KeyW') || keys.has('ArrowUp');
  let brake = keys.has('KeyS') || keys.has('ArrowDown');
  if (s.autopilot && s.target) {
    // Burn toward the target, flip and brake in time to stop beside it.
    const t = s.target;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    const speed = Math.hypot(p.vx, p.vy);
    if (d < (t.r || 0) + 125 && speed < 25) {
      s.autopilot = false;
      brake = true;
    } else {
      const stopping = d < (t.r || 0) + 140 + (speed * speed) / 260;
      const heading = stopping ? Math.atan2(-p.vy / (speed || 1), -p.vx / (speed || 1)) : Math.atan2((t.y - p.y) / (d || 1), (t.x - p.x) / (d || 1));
      const delta = turnToward(p.angle, heading);
      p.angle += Math.max(-2.7 * dt, Math.min(2.7 * dt, delta));
      thrust = Math.abs(delta) < 0.35;
    }
  }
  thrust = thrust && s.fuel > 0;
  if (thrust) {
    p.vx += Math.cos(p.angle) * 150 * dt;
    p.vy += Math.sin(p.angle) * 150 * dt;
    s.fuel = Math.max(0, s.fuel - 2.1 * dt);
    for (let i = 0; i < 2; i++) {
      s.particles.push({
        x: p.x - Math.cos(p.angle) * 18, y: p.y - Math.sin(p.angle) * 18,
        vx: -Math.cos(p.angle) * (60 + s.random() * 85) + (s.random() - 0.5) * 35,
        vy: -Math.sin(p.angle) * (60 + s.random() * 85) + (s.random() - 0.5) * 35,
        life: 0.45 + s.random() * 0.5,
      });
    }
  }
  if (brake && s.fuel > 0) {
    p.vx *= Math.pow(0.12, dt);
    p.vy *= Math.pow(0.12, dt);
    s.fuel = Math.max(0, s.fuel - 0.7 * dt);
  }
  const planets = s.systems[s.system].planets;
  for (const body of planets) {
    const dx = body.x - p.x;
    const dy = body.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > body.r + 25 && d < body.r + 180) {
      p.vx += (dx / d) * (12000 / (d * d)) * dt;
      p.vy += (dy / d) * (12000 / (d * d)) * dt;
    }
  }
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 230) {
    p.vx *= 230 / speed;
    p.vy *= 230 / speed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  s.trailClock = (s.trailClock || 0) + dt;
  if (s.trailClock >= 0.25) {
    s.trailClock = 0;
    s.trail = [...s.trail.slice(-47), { x: p.x, y: p.y }];
  }
  // Worlds are solid: bounce off, and a hard hit dents the hull.
  for (const planet of planets) {
    const d = Math.hypot(p.x - planet.x, p.y - planet.y) || 1;
    const nx = (p.x - planet.x) / d;
    const ny = (p.y - planet.y) / d;
    if (d >= planet.r + 20) continue;
    const impact = -(p.vx * nx + p.vy * ny);
    p.x = planet.x + nx * (planet.r + 20);
    p.y = planet.y + ny * (planet.r + 20);
    if (impact <= 0) continue;
    p.vx += impact * 1.2 * nx;
    p.vy += impact * 1.2 * ny;
    if (impact > 80 && s.hazardCooldown === 0) {
      s.hull = Math.max(0, s.hull - 7);
      s.shake = 10;
      s.hazardCooldown = 4;
    }
  }
  for (const a of s.particles) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.life -= dt;
  }
  s.particles = s.particles.filter((a) => a.life > 0).slice(-160);
  p.thrust = thrust;
}
