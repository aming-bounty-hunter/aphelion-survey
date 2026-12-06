// Debris fields to thread, belt impacts, comet tails, gravity assists and lens slingshots in flight.
import { addLog } from './log.js';
import { random } from './universe.js';
import { celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';

export const LENS_POSITION = { x: -300, y: 40, r: 58 };

export function updateHazards(s, dt) {
  const sys = s.systems[s.system];
  s.hazardCooldown = Math.max(0, s.hazardCooldown - dt);
  updateDebrisField(s, sys, dt);
  checkBeltImpact(s, sys);
  sampleCometTail(s, sys);
  checkGravityAssist(s, sys);
  updateGravityLens(s, sys);
}

// Derelict systems scatter tumbling hull plates around the wreck; fast ships pay for them.
export function spawnDebrisField(s, sys) {
  if (sys.type !== 'derelict' || sys.debris) return;
  const r = random(s.seed * 313 + sys.id * 17);
  const wreck = sys.contacts.find((c) => c.type === 'wreck');
  sys.debris = Array.from({ length: 30 }, () => {
    const angle = r() * Math.PI * 2;
    const distance = 60 + r() * 170;
    return {
      x: wreck.x + Math.cos(angle) * distance,
      y: wreck.y + Math.sin(angle) * distance * 0.7,
      vx: (r() - 0.5) * 14,
      vy: (r() - 0.5) * 10,
      a: r() * 6.28,
      spin: (r() - 0.5) * 1.6,
      size: 5 + r() * 9,
    };
  });
}

function updateDebrisField(s, sys, dt) {
  if (!sys.debris) return;
  const ship = s.ship;
  const speed = Math.hypot(ship.vx, ship.vy);
  for (const shard of sys.debris) {
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    shard.a += shard.spin * dt;
    const dx = shard.x - ship.x;
    const dy = shard.y - ship.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > shard.size + 14) continue;
    shard.vx += (dx / d) * 30;
    shard.vy += (dy / d) * 30;
    if (speed > 60 && s.hazardCooldown === 0) {
      const damage = s.plating ? 3 : 6;
      s.hull = Math.max(0, s.hull - damage);
      s.shake = 10;
      s.hazardCooldown = 1.5;
      celebrateDiscovery(s, 'hazard');
      addLog(s, 'DEBRIS STRIKE', `Hull −${damage}. Slow down to thread the field.`, 'HAZARD');
    }
  }
  if (!sys.debrisLogged) {
    sys.debrisLogged = true;
    recordJournalEntry(s, 'phenomena', 'debris-' + sys.id, {
      title: 'Debris Field',
      subtitle: 'Tumbling hull plates',
      detail: 'A slow cloud of torn plating circles the wreck. Ships that brake can thread it unharmed.',
      art: { kind: 'phenomenon', type: 'debris' },
    });
  }
}

function checkBeltImpact(s, sys) {
  const belt = sys.contacts.find((c) => c.type === 'belt');
  if (!belt) return;
  const ship = s.ship;
  const near = Math.hypot(ship.x - belt.x, ship.y - belt.y) < 75;
  if (!near || Math.hypot(ship.vx, ship.vy) <= 65 || s.hazardCooldown !== 0) return;
  const damage = s.plating ? 4 : 9;
  s.hull = Math.max(0, s.hull - damage);
  s.shake = 12;
  s.hazardCooldown = 6;
  celebrateDiscovery(s, 'hazard');
  addLog(s, 'ASTEROID IMPACT', 'High speed through the belt cost hull integrity.', 'HAZARD');
}

function sampleCometTail(s, sys) {
  if (sys.type !== 'comet' || sys.cometHarvest || s.elapsed <= 2) return;
  sys.cometHarvest = true;
  s.cargo = Math.min(s.maxCargo, s.cargo + 5);
  addLog(s, 'COMET TAIL SAMPLED', 'Icy grains gathered from the passing tail.', 'RESOURCE');
  recordJournalEntry(s, 'phenomena', 'comet-' + sys.id, {
    title: 'Luminous Comet',
    subtitle: 'Tail sampled in passing',
    detail: 'A wandering comet sheds a tail of bright mineral grains that the hold scoops up.',
    art: { kind: 'phenomenon', type: 'comet' },
  });
}

function checkGravityAssist(s, sys) {
  const ship = s.ship;
  const planet = sys.planets[0];
  const d = Math.hypot(ship.x - planet.x, ship.y - planet.y);
  if (sys.assist || d >= planet.r + 75 || d <= planet.r + 20 || Math.hypot(ship.vx, ship.vy) <= 80) return;
  sys.assist = true;
  const boost = sys.type === 'gravity' ? 10 : 5;
  s.fuel = Math.min(s.maxFuel, s.fuel + boost);
  addLog(s, 'GRAVITY ASSIST', `A close pass saved ${boost} fuel.`, 'ROUTE');
}

// A lens of bent spacetime in gravity systems flings a fast ship onward and refunds fuel.
function updateGravityLens(s, sys) {
  if (sys.type !== 'gravity' || sys.lensUsed) return;
  const ship = s.ship;
  const d = Math.hypot(ship.x - LENS_POSITION.x, ship.y - LENS_POSITION.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (d > LENS_POSITION.r * 0.7 || speed < 70) return;
  sys.lensUsed = true;
  ship.vx *= 1.45;
  ship.vy *= 1.45;
  s.fuel = Math.min(s.maxFuel, s.fuel + 8);
  s.shake = 6;
  addLog(s, 'LENS SLINGSHOT', 'Bent spacetime flung the Lantern onward. 8 fuel saved.', 'ROUTE');
  recordJournalEntry(s, 'phenomena', 'lens-' + sys.id, {
    title: 'Gravity Lens',
    subtitle: 'Slingshot through bent light',
    detail: 'Starlight wraps into rings around an invisible mass. Diving through it at speed costs nothing.',
    art: { kind: 'phenomenon', type: 'lens' },
  });
}
