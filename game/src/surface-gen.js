// Surface expeditions: seeded terrain, weather and sites, plus landing and the clock while the crew is below.
import { random } from './universe.js';
import { createTerrain } from './surface-environment.js';
import { createRover, updateRover } from './rover.js';
import { vaultSitesFor } from './vault-puzzle.js';
import { addLog, say } from './log.js';

export function landOnWorld(s, planet) {
  if (!planet || planet.level < 2) return say(s, 'Survey first', 'Scan this world twice before landing.');
  if (s.fuel < 4) return say(s, 'Not enough fuel', 'Keep 4 fuel in reserve for the ascent.');
  if (!planet.surface) planet.surface = generateSurface(s.seed, s.systems[s.system], planet, vaultSitesFor(s, s.system, planet));
  s.surface = planet.surface;
  s.rover = createRover();
  s.days += 0.4;
  s.mode = 'surface';
  s.event = null;
  s.message = null;
  s.landHold = 0;
  addLog(s, `Touchdown on ${planet.name}`, 'Rover out. Find the lit sites, then return.', 'SURFACE');
  return true;
}

export function stepSurface(s, keys, dt) {
  s.elapsed += dt;
  s.days += dt / 60;
  updateRover(s, keys, dt);
  if (s.event) s.event.time -= dt;
  if (s.days < 60 && s.hull > 0) return;
  s.mode = 'stranded';
  s.endCause = s.hull <= 0 ? 'The hull failed on the surface.' : 'The mission clock ran out.';
  addLog(s, 'Expedition lost', s.endCause, 'MISSION');
}

const WEATHER = {
  ocean: 'salt squalls', desert: 'dust storms', ice: 'whiteouts', lava: 'ground heat', rock: 'grit wind', gas: 'charged wind', ruin: 'static storms',
};

const FINDS = [
  { type: 'vein', name: 'Prism Vein', detail: 'Crystals grown in the shadow of an old impact.', reward: 'minerals' },
  { type: 'ruin', name: 'Buried Array', detail: 'A silent antenna, still aimed past the chart.', reward: 'hint' },
  { type: 'fossil', name: 'Stone Garden', detail: 'Fossil spirals from a tide that dried an age ago.', reward: 'data' },
  { type: 'probe', name: 'Fallen Probe', detail: "Its black box holds a piece of someone's map.", reward: 'data' },
  { type: 'beacon', name: 'Old Beacon', detail: 'Repeats one bearing through the dust, patiently.', reward: 'hint' },
];

const BURIED_CACHE = { type: 'cache', name: 'Buried Cache', detail: 'Prospector fuel cells wrapped in old foil.', reward: 'cache' };

export function generateSurface(seed, system, planet, extraSites = []) {
  const rnd = random(seed * 1103 + system.id * 97 + planet.id * 31 + 7);
  const order = [...FINDS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const sites = order.map((site, i) => ({ ...site, x: 280 + i * 300 + rnd() * 40, sampled: false, scanned: false }));
  // A buried cache only the scanner drone can uncover, tucked between two ordinary sites.
  const gap = 1 + Math.floor(rnd() * 3);
  sites.push({ ...BURIED_CACHE, x: 430 + gap * 300 + rnd() * 30, sampled: false, scanned: false, hidden: true });
  extraSites.forEach((site, i) => sites.push({ ...site, x: 1760 + i * 90, sampled: false, scanned: true }));
  sites.sort((a, b) => a.x - b.x);
  return {
    planet,
    palette: { hazard: WEATHER[planet.type] || WEATHER.rock },
    sites,
    seed: rnd() * 1000,
    terrain: createTerrain(rnd),
    dayPhase: 0.12 + rnd() * 0.5,
    clock: 0,
  };
}
