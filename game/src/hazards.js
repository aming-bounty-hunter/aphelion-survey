// Debris fields to thread, belt impacts, comet tails and gravity assists that refund fuel in flight.
import { addLog } from './log.js';
import { random } from './universe.js';
import { celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';

export function updateHazards(s, dt) {
  const sys = s.systems[s.system];
  const ship = s.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  s.hazardCooldown = Math.max(0, s.hazardCooldown - dt);
  for (const shard of sys.debris || []) {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.a += shard.spin * dt;
    const dx = shard.x - ship.x;
    const dy = shard.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > shard.size + 14) continue;
    shard.vx += (dx / d) * 30;
    shard.vy += (dy / d) * 30;
    if (speed > 60) strike(s, 'DEBRIS STRIKE', 6, 1.5, 'Slow down to thread the field.');
  }
  const belt = sys.contacts.find((c) => c.type === 'belt');
  if (Math.hypot(ship.x - belt.x, ship.y - belt.y) < 75 && speed > 65) strike(s, 'ASTEROID IMPACT', 9, 6, 'High speed through the belt.');
  if (sys.type === 'comet' && !sys.cometHarvest && s.elapsed > 2) {
    sys.cometHarvest = true;
    s.cargo = Math.min(s.maxCargo, s.cargo + 5);
    addLog(s, 'COMET TAIL SAMPLED', 'Icy grains gathered from the passing tail.', 'RESOURCE');
    record(s, 'comet', 'Luminous Comet', 'Tail sampled in passing', 'A wandering comet sheds a tail of bright mineral grains that the hold scoops up.');
  }
  const planet = sys.planets[0];
  const close = Math.hypot(ship.x - planet.x, ship.y - planet.y) - planet.r;
  if (!sys.assist && close > 20 && close < 75 && speed > 80) {
    sys.assist = true;
    const boost = sys.type === 'gravity' ? 10 : 5;
    s.fuel = Math.min(s.maxFuel, s.fuel + boost);
    addLog(s, 'GRAVITY ASSIST', `A close pass saved ${boost} fuel.`, 'ROUTE');
    if (sys.type === 'gravity') record(s, 'lens', 'Gravity Well', 'Slingshot past a dense world', 'Starlight bends into rings around the primary. A fast pass here refunds a jump\'s worth of fuel.');
  }
}

// Derelict systems scatter tumbling hull plates around the wreck; brake to pass between them.
export function spawnDebrisField(s, sys) {
  if (sys.type !== 'derelict' || sys.debris) return;
  const r = random(s.seed * 313 + sys.id * 17);
  const wreck = sys.contacts.find((c) => c.type === 'wreck');
  sys.debris = Array.from({ length: 30 }, () => {
    const angle = r() * Math.PI * 2;
    const distance = 60 + r() * 170;
    return { x: wreck.x + Math.cos(angle) * distance, y: wreck.y + Math.sin(angle) * distance * 0.7, vx: (r() - 0.5) * 14, vy: (r() - 0.5) * 10, a: r() * 6.28, spin: (r() - 0.5) * 1.6, size: 5 + r() * 9 };
  });
  record(s, 'debris', 'Debris Field', 'Tumbling hull plates', 'A slow cloud of torn plating circles the wreck. Ships that brake can thread it unharmed.');
}

function strike(s, title, damage, cooldown, advice) {
  if (s.hazardCooldown > 0) return;
  const hit = s.plating ? Math.ceil(damage / 2) : damage;
  s.hull = Math.max(0, s.hull - hit);
  s.shake = 11;
  s.hazardCooldown = cooldown;
  celebrateDiscovery(s, 'hazard');
  addLog(s, title, `Hull −${hit}. ${advice}`, 'HAZARD');
}

function record(s, type, title, subtitle, detail) {
  recordJournalEntry(s, 'phenomena', `${type}-${s.system}`, { title, subtitle, detail, art: { kind: 'phenomenon', type } });
}
