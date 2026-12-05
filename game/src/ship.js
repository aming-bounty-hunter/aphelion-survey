// Inertial ship flight, mouse steering, braking, autopilot and exhaust particles.
export function nearestContact(s) {
  let best = null, dist = Infinity;
  for (
    const p of [...s.systems[s.system].planets, ...s.systems[s.system].contacts]
  ) {
    const d = Math.hypot(p.x - s.ship.x, p.y - s.ship.y) - (p.r || 0);
    if (d < dist) {
      best = p;
      dist = d;
    }
  }
  return { contact: best, distance: dist };
}
export function updateShip(s, keys, dt) {
  const p = s.ship;
  let turn = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
    (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
  p.angle += turn * 2.7 * dt;
  if ((s.mouseSteer || keys.has("MouseRight")) && !turn) {
    const a = Math.atan2(s.pointer.y - 430, s.pointer.x - 485);
    p.angle += Math.atan2(Math.sin(a - p.angle), Math.cos(a - p.angle)) *
      Math.min(1, dt * 4);
  }
  let thrust = keys.has("KeyW") || keys.has("ArrowUp"),
    brake = keys.has("KeyS") || keys.has("ArrowDown");
  if (s.autopilot && s.target) {
    const t = s.target,
      dx = t.x - p.x,
      dy = t.y - p.y,
      d = Math.hypot(dx, dy),
      speed = Math.hypot(p.vx, p.vy);
    if (d < (t.r || 0) + 125 && speed < 25) {
      s.autopilot = false;
      brake = true;
    } else {
      const stop = speed * speed / 260;
      let ax = dx / (d || 1), ay = dy / (d || 1);
      if (d < (t.r || 0) + 140 + stop) {
        ax = -p.vx / (speed || 1);
        ay = -p.vy / (speed || 1);
      }
      const a = Math.atan2(ay, ax),
        delta = Math.atan2(Math.sin(a - p.angle), Math.cos(a - p.angle));
      p.angle += Math.max(-2.7 * dt, Math.min(2.7 * dt, delta));
      thrust = Math.abs(delta) < .35;
    }
  }
  thrust = thrust && s.fuel > 0;
  if (thrust) {
    p.vx += Math.cos(p.angle) * 150 * dt;
    p.vy += Math.sin(p.angle) * 150 * dt;
    s.fuel = Math.max(0, s.fuel - 2.1 * dt);
    for (let i = 0; i < 2; i++) {
      s.particles.push({
        x: p.x - Math.cos(p.angle) * 18,
        y: p.y - Math.sin(p.angle) * 18,
        vx: -Math.cos(p.angle) * (60 + s.random() * 85) +
          (s.random() - .5) * 35,
        vy: -Math.sin(p.angle) * (60 + s.random() * 85) +
          (s.random() - .5) * 35,
        life: .45 + s.random() * .5,
      });
    }
  }
  if (brake && s.fuel > 0) {
    p.vx *= Math.pow(.12, dt);
    p.vy *= Math.pow(.12, dt);
    s.fuel = Math.max(0, s.fuel - .7 * dt);
  }
  for (const body of s.systems[s.system].planets) {
    const dx = body.x - p.x, dy = body.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d > body.r + 25 && d < body.r + 180) {
      const pull = 12000 / (d * d);
      p.vx += dx / d * pull * dt;
      p.vy += dy / d * pull * dt;
    }
  }
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 230) {
    p.vx *= 230 / speed;
    p.vy *= 230 / speed;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  for (const planet of s.systems[s.system].planets) {
    const dx = p.x - planet.x,
      dy = p.y - planet.y,
      d = Math.hypot(dx, dy) || 1,
      edge = planet.r + 20;
    if (d < edge) {
      const nx = dx / d, ny = dy / d, impact = -(p.vx * nx + p.vy * ny);
      p.x = planet.x + nx * edge;
      p.y = planet.y + ny * edge;
      if (impact > 0) {
        p.vx += impact * 1.2 * nx;
        p.vy += impact * 1.2 * ny;
        if (impact > 80 && s.hazardCooldown === 0) {
          s.hull = Math.max(0, s.hull - 7);
          s.shake = 10;
          s.hazardCooldown = 4;
        }
      }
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
