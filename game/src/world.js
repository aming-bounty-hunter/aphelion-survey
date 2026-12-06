// Expedition state, the per-frame clock, action routing, system arrivals and how a voyage ends.
import { planCrewRoster, applyJumpCrewEffects, grantShoreLeave } from './crew.js';
import { rollCrewEvent, resolveCrewEvent } from './crew-events.js';
import { offerStationContracts, acceptContract, progressContracts } from './contracts.js';
import { placeSealedVault } from './vault-puzzle.js';
import { forecastSolarFlare, updateSolarFlare } from './solar-flares.js';
import { updateHazards, spawnDebrisField } from './hazards.js';
import { scan, interact } from './scan.js';
import { updateShip } from './ship.js';
import { jump, service, refine, buyUpgrade } from './economy.js';
import { resolveAnomaly } from './anomalies.js';
import { landOnWorld, stepSurface } from './surface-gen.js';
import { launchScannerDrone } from './rover.js';
import { recordJournalEntry } from './journal.js';
import { updateTutorial } from './tutorial.js';
import { updateFlightCamera } from './camera.js';
import { createUniverse, random } from './universe.js';
import { addLog, say } from './log.js';

export function createWorld(seed = 1) {
  const s = {
    seed, random: random(seed + 731), systems: createUniverse(seed), system: 0, mode: 'title',
    ship: { x: -100, y: 30, vx: 12, vy: 0, angle: -0.12, thrust: false }, camera: { x: -100, y: 30 }, trail: [],
    pointer: { x: 640, y: 400 }, target: null, autopilot: false, mouseSteer: false, zoom: 1, zoomTarget: 1,
    fuel: 100, maxFuel: 100, hull: 100, data: 45, cargo: 0, maxCargo: 20, days: 0, fragments: 0,
    ring: 0, scanCooldown: 0, hazardCooldown: 0, shake: 0, elapsed: 0, zeroFuelTime: 0, landHold: 0,
    log: [], particles: [], banner: null, message: null, event: null, selected: 1, muted: false, showHints: true,
    crew: planCrewRoster(seed), crewEvent: null, eventsSeen: [], jumps: 0, shoreLeaveVisit: -1, surfaceFinds: 0,
    contracts: { offers: {}, active: [], done: [] },
    journal: { entries: [], fresh: 0 }, journalTab: 0, journalIndex: 0, journalReturn: 'flight',
    bearings: [], originFixed: false, vault: placeSealedVault(seed), flare: null,
    tutorial: { step: 0, time: 0, hold: 0, done: false }, endCause: '',
  };
  addLog(s, 'Survey begins', 'Find three signal fragments and trace their origin.', 'MISSION');
  return s;
}

export const MISSION_DAYS = 60;
export const SECONDS_PER_DAY = 60;
const LANDING_RANGE = 190;

export function stepWorld(s, keys, dt) {
  if (s.mode === 'title' || s.mode === 'paused') return;
  if (s.banner) s.banner.time -= dt;
  if (s.message) s.message.time -= dt;
  if (s.journal.fresh > 0) s.journal.fresh -= dt;
  if (s.mode === 'surface') return stepSurface(s, keys, dt);
  if (s.mode !== 'flight') return;
  s.elapsed += dt;
  s.days += dt / SECONDS_PER_DAY;
  holdToLand(s, keys, dt);
  if (s.mode !== 'flight') return;
  updateShip(s, keys, dt);
  updateHazards(s, dt);
  updateSolarFlare(s, dt);
  updateFlightCamera(s, dt);
  updateTutorial(s, dt);
  s.scanCooldown = Math.max(0, s.scanCooldown - dt);
  if (s.ring > 0) s.ring = s.ring + dt * 440 > 680 ? 0 : s.ring + dt * 440;
  if (s.surveyCardTime) s.surveyCardTime -= dt;
  checkExpeditionEnd(s, dt);
}

// Landing considers worlds only, preferring the targeted one, so a nearby wreck never blocks a descent.
function landingCandidate(s) {
  const edge = (p) => Math.hypot(p.x - s.ship.x, p.y - s.ship.y) - p.r;
  if (s.target && s.target.r && edge(s.target) < LANDING_RANGE) return { world: s.target, distance: edge(s.target) };
  const world = s.systems[s.system].planets.reduce((best, p) => (edge(p) < edge(best) ? p : best));
  return { world, distance: edge(world) };
}

function holdToLand(s, keys, dt) {
  const { world, distance } = landingCandidate(s);
  if (keys.has('KeyE') && world.level >= 2 && distance < LANDING_RANGE && s.system !== 15) {
    s.landHold += dt;
    if (s.landHold >= 1.2) landOnWorld(s, world);
  } else s.landHold = 0;
}

export function checkExpeditionEnd(s, dt) {
  s.zeroFuelTime = s.fuel <= 0 ? s.zeroFuelTime + dt : 0;
  let cause = '';
  if (s.hull <= 0) cause = 'The hull gave out.';
  else if (s.days >= MISSION_DAYS) cause = 'The mission clock ran out.';
  else if (s.zeroFuelTime >= 10) cause = 'Out of fuel, the Lantern drifts.';
  if (!cause) return false;
  s.mode = 'stranded';
  s.endCause = cause;
  addLog(s, 'Expedition lost', cause, 'MISSION');
  return true;
}

// Everything that happens on arrival: crew fatigue, hazards, contracts, nebula records and dilemmas.
function arriveInSystem(s) {
  const sys = s.systems[s.system];
  s.jumps += 1;
  s.trail = [];
  const crew = applyJumpCrewEffects(s);
  if (crew.repaired) say(s, 'Field repairs', `Mira patched ${crew.repaired} hull in transit.`);
  forecastSolarFlare(s);
  spawnDebrisField(s, sys);
  progressContracts(s, 'arrive', { system: s.system });
  if (sys.type === 'nebula') {
    recordJournalEntry(s, 'phenomena', 'nebula-' + sys.id, {
      title: sys.name + ' Nebula', subtitle: 'Scanner range reduced', art: { kind: 'phenomenon', type: 'nebula' },
      detail: 'A blue haze swallows the scanner pulse and returns it late. Scans here cost 2 more fuel.',
    });
  }
  if (sys.type === 'storm') say(s, 'Flare star', 'This star erupts. Watch the countdown; hide in a shadow.');
  rollCrewEvent(s);
}

function openStation(s) {
  if (s.systems[s.system].type !== 'anchorage') return say(s, 'No station here', 'Anchorages are marked on the sector chart.');
  offerStationContracts(s, s.system);
  s.mode = 'station';
  if (s.shoreLeaveVisit !== s.jumps) {
    s.shoreLeaveVisit = s.jumps;
    if (grantShoreLeave(s)) say(s, 'Shore leave', 'The crew stretch their legs. Morale restored.');
  }
  return true;
}

function toggleJournal(s) {
  if (s.mode === 'journal') s.mode = s.journalReturn || 'flight';
  else {
    s.journalReturn = s.mode;
    s.mode = 'journal';
    s.journal.fresh = 0;
  }
  return true;
}

function landNearest(s) {
  const { world, distance } = landingCandidate(s);
  if (distance < LANDING_RANGE && s.system !== 15) return landOnWorld(s, world);
  return say(s, 'Out of range', 'Close within 190 km of a surveyed world.');
}

function toggleChart(s) {
  s.mode = s.mode === 'map' ? 'flight' : 'map';
  return true;
}

function jumpAndArrive(s, target) {
  const done = jump(s, target);
  if (done) arriveInSystem(s);
  return done;
}

// Each action lists the screens it works on; anything else is ignored.
const ACTIONS = {
  land: [['flight'], landNearest],
  scan: [['flight'], scan],
  interact: [['flight'], interact],
  refine: [['flight'], refine],
  map: [['flight', 'map'], toggleChart],
  journal: [['flight', 'surface', 'map', 'journal'], toggleJournal],
  station: [['flight'], openStation],
  service: [['station'], service],
  upgrade: [['station'], buyUpgrade],
  contract: [['station'], acceptContract],
  choice: [['anomaly'], resolveAnomaly],
  crewChoice: [['crew'], resolveCrewEvent],
  drone: [['surface'], launchScannerDrone],
  jump: [['map'], jumpAndArrive],
};

export function act(s, action, arg) {
  const entry = ACTIONS[action];
  if (!entry || !entry[0].includes(s.mode)) return undefined;
  return entry[1](s, arg);
}
