// Solar flares: a countdown warns the pilot to shelter in a world's shadow before the star erupts.
import { addLog } from './log.js';
import { STAR_POSITION } from './camera.js';
import { celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';

export function forecastSolarFlare(s) {
  s.flare = s.systems[s.system].type === 'storm' ? { countdown: FLARE_WARNING_SECONDS + 3, flash: 0, weathered: 0, hits: 0 } : null;
}

export const FLARE_WARNING_SECONDS = 10;

export function updateSolarFlare(s, dt) {
  const flare = s.flare;
  if (!flare) return;
  flare.flash = Math.max(0, flare.flash - dt * 1.4);
  flare.countdown -= dt;
  if (flare.countdown > 0) return;
  flare.countdown = 26;
  flare.flash = 1;
  const shelter = shelteringWorld(s);
  if (shelter) {
    flare.weathered++;
    addLog(s, 'FLARE WEATHERED', 'Sheltered in the shadow of ' + shelter.name + '.', 'HAZARD');
    recordJournalEntry(s, 'phenomena', 'flare-' + s.system, {
      title: 'Flare at ' + s.systems[s.system].name, subtitle: 'Weathered in a planetary shadow', art: { kind: 'phenomenon', type: 'flare' },
      detail: 'The star erupted while the Lantern hid behind ' + shelter.name + '. The shadow held.',
    });
    return;
  }
  const damage = s.plating ? 6 : 12;
  flare.hits++;
  s.hull = Math.max(0, s.hull - damage);
  s.shake = 14;
  celebrateDiscovery(s, 'hazard');
  addLog(s, 'SOLAR FLARE', `Caught in the open: hull −${damage}. Shelter behind a world.`, 'HAZARD');
}

export function isShelteredFromStar(s) {
  return shelteringWorld(s) !== null;
}

// A world shelters the ship when it sits between ship and star, close to the line joining them.
export function shelteringWorld(s) {
  const dx = s.ship.x - STAR_POSITION.x;
  const dy = s.ship.y - STAR_POSITION.y;
  return s.systems[s.system].planets.find((planet) => {
    const t = ((planet.x - STAR_POSITION.x) * dx + (planet.y - STAR_POSITION.y) * dy) / (dx * dx + dy * dy);
    return t > 0 && t < 1 && Math.hypot(STAR_POSITION.x + dx * t - planet.x, STAR_POSITION.y + dy * t - planet.y) < planet.r * 0.95;
  }) || null;
}

// The shadow strip behind a world, pointing away from the star, for the renderer to paint.
export function shadowStrip(planet, length = 900) {
  const ax = planet.x - STAR_POSITION.x;
  const ay = planet.y - STAR_POSITION.y;
  const d = Math.hypot(ax, ay) || 1;
  const [ux, uy, r] = [ax / d, ay / d, planet.r * 0.95];
  return [
    { x: planet.x - uy * r, y: planet.y + ux * r }, { x: planet.x + uy * r, y: planet.y - ux * r },
    { x: planet.x + uy * r + ux * length, y: planet.y - ux * r + uy * length }, { x: planet.x - uy * r + ux * length, y: planet.y + ux * r + uy * length },
  ];
}
