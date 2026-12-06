// Screenshot voyages: deterministic runs that play the real rules with held keys and actions.
import { act, stepWorld } from './world.js';
import { DAY_LENGTH_SECONDS } from './surface-environment.js';

export function stageShot(s, scene) {
  s.mode = 'flight';
  s.tutorial.done = true;
  (SCENES[scene] || stageCover)(s);
}

function fly(s, seconds, keys = []) {
  const held = new Set(keys);
  for (let i = 0; i < Math.round(seconds * 60); i++) stepWorld(s, held, 1 / 60);
}

function scan(s) {
  act(s, 'scan');
  fly(s, 1.05);
}

function jumpTo(s, id) {
  act(s, 'map');
  if (!act(s, 'jump', id)) act(s, 'map');
  if (s.mode === 'crew') act(s, 'crewChoice', 1);
}

function approach(s, body, seconds = 11) {
  s.target = body;
  s.autopilot = true;
  fly(s, seconds);
}

function driveTo(s, x) {
  s.rover.driveTo = x;
  for (let i = 0; i < 900 && s.rover.driveTo != null; i++) stepWorld(s, new Set(), 1 / 60);
}

function landAndSample(s, planet, count) {
  approach(s, planet);
  fly(s, 1.4, ['KeyE']);
  if (s.mode !== 'surface') return false;
  for (const site of s.surface.sites.filter((x) => !x.hidden).slice(0, count)) {
    driveTo(s, site.x);
    fly(s, 1.7, ['KeyE']);
  }
  return true;
}

function surveyAndHarvest(s) {
  scan(s);
  act(s, 'interact');
  act(s, 'refine');
  act(s, 'refine');
  scan(s);
  scan(s);
}

function visitStation(s, upgrade, contracts) {
  act(s, 'station');
  if (upgrade != null) act(s, 'upgrade', upgrade);
  for (let i = 0; i < contracts; i++) act(s, 'contract', i);
  s.mode = 'flight';
}

// Two jumps out: the deep scan that recovers the first signal fragment, caught as the pulse sweeps out.
function stageCover(s) {
  surveyAndHarvest(s);
  visitStation(s, 1, 1);
  jumpTo(s, 1);
  surveyAndHarvest(s);
  jumpTo(s, 2);
  scan(s);
  act(s, 'interact');
  scan(s);
  fly(s, 1.6);
  fly(s, 0.3, ['KeyA']);
  fly(s, 1.1, ['KeyW']);
  act(s, 'scan');
  fly(s, 0.3);
  fly(s, 0.35, ['KeyW']);
  s.zoom = s.zoomTarget = 0.8;
  s.surveyCardTime = 0;
}

// An ocean landing under the ringed giant at dusk: two samples in the case, the third being taken, the drone aloft.
function stageSurface(s) {
  scan(s);
  act(s, 'interact');
  scan(s);
  const ocean = s.systems[0].planets.find((p) => p.type === 'ocean');
  if (!landAndSample(s, ocean, 2)) return;
  const next = s.surface.sites.find((x) => !x.hidden && !x.sampled);
  driveTo(s, next.x);
  fly(s, 0.5);
  act(s, 'drone');
  fly(s, 0.6, ['KeyE']);
  s.event = null;
  // The local clock is set to the moment the sun touches the ridge.
  s.surface.clock = ((((0.48 - s.surface.dayPhase) % 1) + 1) % 1) * DAY_LENGTH_SECONDS;
}

// Mid-voyage chart: two bearings cast, contracts on the board, the vault rumoured and a route selected.
function stageMap(s) {
  surveyAndHarvest(s);
  visitStation(s, 1, 2);
  for (const id of [1, 2, 6, 5]) {
    jumpTo(s, id);
    surveyAndHarvest(s);
  }
  act(s, 'map');
  const edges = s.systems[s.system].edges;
  s.selected = (edges.find((e) => s.systems[e.to].fragment && !s.systems[e.to].fragmentFound) || edges[0]).to;
}

// A long voyage written up: worlds, life, relics, signals and phenomena across many systems.
function stageJournal(s) {
  surveyAndHarvest(s);
  visitStation(s, null, 2);
  if (landAndSample(s, s.systems[0].planets.find((p) => p.type === 'lava'), 3)) {
    driveTo(s, 0);
    fly(s, 1.4, ['KeyE']);
  }
  for (const id of [1, 2, 6, 5, 9]) {
    jumpTo(s, id);
    surveyAndHarvest(s);
    const anomaly = s.systems[s.system].contacts.find((c) => c.type === 'anomaly');
    approach(s, anomaly, 9);
    act(s, 'interact');
    act(s, 'choice', 2);
  }
  act(s, 'journal');
  s.journalTab = 0;
  const worlds = s.journal.entries.filter((e) => e.category === 'worlds').reverse();
  s.journalIndex = Math.max(0, worlds.findIndex((e) => e.art.type === 'gas'));
}

const SCENES = { cover: stageCover, surface: stageSurface, map: stageMap, journal: stageJournal };
