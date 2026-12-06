// Landing and surface time: each world keeps its sites, and the mission clock keeps running below.
import { generateSurface } from './surface-gen.js';
import { createRover, updateRover } from './rover.js';
import { vaultSitesFor } from './vault-puzzle.js';
import { addLog, say } from './log.js';

export function landOnWorld(s, planet) {
  if (!planet || planet.level < 2) return say(s, 'SURVEY REQUIRED', 'Scan this world twice before landing.');
  if (s.fuel < 4) return say(s, 'INSUFFICIENT FUEL', 'Keep four fuel in reserve for ascent.');
  if (!planet.surface) {
    const extra = vaultSitesFor(s, s.system, planet);
    planet.surface = generateSurface(s.seed, s.systems[s.system], planet, extra);
  }
  s.surface = planet.surface;
  s.rover = createRover();
  s.days += 0.4;
  s.mode = 'surface';
  s.event = null;
  s.landHold = 0;
  addLog(s, 'TOUCHDOWN ON ' + planet.name.toUpperCase(), 'Rover deployed. Find sites and return to the lander.', 'SURFACE');
  return true;
}

export function stepSurface(s, keys, dt) {
  s.elapsed += dt;
  s.days += dt / 60;
  updateRover(s, keys, dt);
  if (s.event) s.event.time -= dt;
  if (s.days >= 60 || s.hull <= 0) {
    s.mode = 'stranded';
    s.endCause = s.hull <= 0 ? 'The hull failed on the surface.' : 'The mission clock ran out.';
    addLog(s, 'EXPEDITION LOST', s.endCause, 'MISSION');
  }
}
