// Solar flares: a countdown warns the pilot to shelter in a world's shadow before the star erupts.
import { addLog } from './log.js';
import { STAR_POSITION } from './camera.js';
import { celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';

export const FLARE_WARNING_SECONDS = 10;
export const FLARE_INTERVAL_SECONDS = 26;

export function forecastSolarFlare(s) {
  const sys = s.systems[s.system];
  s.flare = null;
  if (!flareProne(sys)) return false;
  s.flare = { countdown: FLARE_WARNING_SECONDS + 3, flash: 0, weathered: 0, hits: 0 };
  return true;
}

export function flareProne(system) {
  return system.type === 'storm';
}

export function updateSolarFlare(s, dt) {
  const flare = s.flare;
  if (!flare) return;
  flare.flash = Math.max(0, flare.flash - dt * 1.4);
  flare.countdown -= dt;
  if (flare.countdown > 0) return;
  eruptSolarFlare(s, flare);
  flare.countdown = FLARE_INTERVAL_SECONDS;
}

// True when a world sits between the star and the ship, close enough to the line to cast its shadow.
export function isShelteredFromStar(s) {
  return shelteringWorld(s) !== null;
}

export function shelteringWorld(s) {
  const star = STAR_POSITION;
  const dx = s.ship.x - star.x;
  const dy = s.ship.y - star.y;
  const length2 = dx * dx + dy * dy;
  for (const planet of s.systems[s.system].planets) {
    const px = planet.x - star.x;
    const py = planet.y - star.y;
    const t = (px * dx + py * dy) / length2;
    if (t <= 0 || t >= 1) continue;
    const cx = star.x + dx * t - planet.x;
    const cy = star.y + dy * t - planet.y;
    if (Math.hypot(cx, cy) < planet.r * 0.95) return planet;
  }
  return null;
}

// Shadow strip behind a world, pointing away from the star, for the renderer to paint.
export function shadowStrip(planet, length = 900) {
  const ax = planet.x - STAR_POSITION.x;
  const ay = planet.y - STAR_POSITION.y;
  const d = Math.hypot(ax, ay) || 1;
  const ux = ax / d;
  const uy = ay / d;
  const r = planet.r * 0.95;
  return [
    { x: planet.x - uy * r, y: planet.y + ux * r },
    { x: planet.x + uy * r, y: planet.y - ux * r },
    { x: planet.x + uy * r + ux * length, y: planet.y - ux * r + uy * length },
    { x: planet.x - uy * r + ux * length, y: planet.y + ux * r + uy * length },
  ];
}

function eruptSolarFlare(s, flare) {
  flare.flash = 1;
  const shelter = shelteringWorld(s);
  if (shelter) {
    flare.weathered++;
    addLog(s, 'FLARE WEATHERED', 'Sheltered in the shadow of ' + shelter.name + '.', 'HAZARD');
    recordJournalEntry(s, 'phenomena', 'flare-' + s.system, {
      title: 'Flare at ' + s.systems[s.system].name,
      subtitle: 'Weathered in a planetary shadow',
      detail: 'The star erupted while the Lantern hid behind ' + shelter.name + '. The shadow held.',
      art: { kind: 'phenomenon', type: 'flare' },
    });
    return;
  }
  flare.hits++;
  const damage = s.plating ? 6 : 12;
  s.hull = Math.max(0, s.hull - damage);
  s.shake = 14;
  celebrateDiscovery(s, 'hazard');
  addLog(s, 'SOLAR FLARE', `Caught in the open: hull −${damage}. Shelter behind a world.`, 'HAZARD');
}
