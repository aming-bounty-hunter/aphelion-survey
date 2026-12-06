// Screenshot voyages: deterministic runs that play the real rules with held keys and actions.
import { act, stepWorld } from './world.js';
import { DAY_LENGTH_SECONDS } from './surface-environment.js';

export function stageShot(s, scene) {
  s.mode = 'flight';
  s.tutorial.done = true;
  const stage = SCENES[scene] || SCENES.cover;
  stage(s);
}

function fly(s, seconds, keys = []) {
  const held = new Set(keys);
  for (let i = 0; i < Math.round(seconds * 60); i++) stepWorld(s, held, 1 / 60);
}

function scan(s, settle = 1.05) {
  act(s, 'scan');
  fly(s, settle);
}

function settleDialogs(s) {
  if (s.mode === 'crew') act(s, 'crewChoice', 1);
  if (s.mode === 'anomaly') act(s, 'choice', 2);
}

function jumpTo(s, id) {
  if (s.mode !== 'flight') return false;
  act(s, 'map');
  const done = act(s, 'jump', id);
  if (!done) act(s, 'map');
  settleDialogs(s);
  return done;
}

function approach(s, body, seconds = 11) {
  s.target = body;
  s.autopilot = true;
  fly(s, seconds);
}

function landOn(s, planet) {
  approach(s, planet);
  fly(s, 1.4, ['KeyE']);
  return s.mode === 'surface';
}

function driveTo(s, x) {
  s.rover.driveTo = x;
  for (let i = 0; i < 900 && s.rover.driveTo != null; i++) stepWorld(s, new Set(), 1 / 60);
}

function sampleNearest(s) {
  fly(s, 1.7, ['KeyE']);
  fly(s, 0.2);
}

function returnToOrbit(s) {
  driveTo(s, 0);
  fly(s, 1.4, ['KeyE']);
}

function surveyAndHarvest(s) {
  scan(s);
  act(s, 'interact');
  act(s, 'refine');
  act(s, 'refine');
  scan(s);
  scan(s);
}

function acceptFirstContracts(s, count) {
  act(s, 'station');
  for (let i = 0; i < count; i++) act(s, 'contract', i);
  s.mode = 'flight';
}

// An opening system: salvage, a contract, a survey and a deep scan, caught as the pulse sweeps out.
function stageCover(s) {
  acceptFirstContracts(s, 1);
  scan(s);
  act(s, 'interact');
  scan(s);
  fly(s, 1.6);
  fly(s, 0.3, ['KeyA']);
  fly(s, 0.7, ['KeyW']);
  act(s, 'scan');
  fly(s, 0.6, ['KeyW']);
  s.zoom = 0.8;
  s.zoomTarget = 0.8;
  s.surveyCardTime = 0;
}

// A dusk landing on a world of the opening system, with samples taken and the drone flying ahead.
function stageSurface(s) {
  scan(s);
  act(s, 'interact');
  scan(s);
  const world = s.systems[0].planets.find((p) => p.type === 'ocean') || s.systems[0].planets[0];
  if (!landOn(s, world)) return;
  const sites = s.surface.sites.filter((site) => !site.hidden);
  driveTo(s, sites[0].x);
  sampleNearest(s);
  driveTo(s, sites[1].x);
  sampleNearest(s);
  driveTo(s, sites[1].x + 150);
  act(s, 'drone');
  fly(s, 1.1, ['KeyD']);
  s.event = null;
  // The voyage is caught at dusk: the local clock is set to the moment the sun touches the ridge.
  s.surface.clock = ((((0.49 - s.surface.dayPhase) % 1) + 1) % 1) * DAY_LENGTH_SECONDS;
}

// Mid-voyage chart: two bearings cast, contracts on the board, vault rumoured and a route selected.
function stageMap(s) {
  surveyAndHarvest(s);
  act(s, 'station');
  act(s, 'upgrade', 1);
  acceptFirstContracts(s, 2);
  jumpTo(s, 1);
  surveyAndHarvest(s);
  jumpTo(s, 2);
  surveyAndHarvest(s);
  jumpTo(s, 6);
  surveyAndHarvest(s);
  jumpTo(s, 5);
  surveyAndHarvest(s);
  act(s, 'map');
  const edges = s.systems[s.system].edges;
  s.selected = (edges.find((e) => s.systems[e.to].fragment && !s.systems[e.to].fragmentFound) || edges[0]).to;
}

// A long voyage written up: worlds, life, relics, signals and phenomena across many systems.
function stageJournal(s) {
  surveyAndHarvest(s);
  acceptFirstContracts(s, 2);
  const home = s.systems[0];
  const lava = home.planets.find((p) => p.type === 'lava') || home.planets[3];
  if (landOn(s, lava)) {
    for (const site of s.surface.sites.filter((x) => !x.hidden).slice(0, 3)) {
      driveTo(s, site.x);
      sampleNearest(s);
    }
    returnToOrbit(s);
  }
  for (const id of [1, 2, 6, 5, 9]) {
    jumpTo(s, id);
    surveyAndHarvest(s);
    const anomaly = s.systems[s.system].contacts.find((c) => c.type === 'anomaly');
    if (anomaly && !anomaly.used) {
      approach(s, anomaly, 9);
      act(s, 'interact');
      if (s.mode === 'anomaly') act(s, 'choice', 2);
    }
  }
  act(s, 'journal');
  s.journalTab = 0;
  const worlds = s.journal.entries.filter((e) => e.category === 'worlds').reverse();
  s.journalIndex = Math.max(0, worlds.findIndex((e) => e.art.type === 'gas'));
}

function stageStation(s) {
  scan(s);
  act(s, 'interact');
  act(s, 'station');
  act(s, 'contract', 1);
}

const SCENES = {
  cover: stageCover,
  surface: stageSurface,
  map: stageMap,
  journal: stageJournal,
  station: stageStation,
};
