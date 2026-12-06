// Expedition state, the per-frame clock, action routing, system arrivals and how a voyage ends.
import { planCrewRoster, applyJumpCrewEffects, grantShoreLeave } from './crew.js';
import { rollCrewEvent, resolveCrewEvent } from './crew-events.js';
import { offerStationContracts, acceptContract, progressContracts } from './contracts.js';
import { placeSealedVault } from './vault-puzzle.js';
import { forecastSolarFlare, updateSolarFlare } from './solar-flares.js';
import { updateHazards, spawnDebrisField } from './hazards.js';
import { scan, interact } from './scan.js';
import { updateShip, nearestContact } from './ship.js';
import { jump, service, refine } from './economy.js';
import { buyUpgrade } from './upgrades.js';
import { resolveAnomaly } from './anomalies.js';
import { landOnWorld, stepSurface } from './surface-scene.js';
import { launchScannerDrone } from './scanner-drone.js';
import { recordJournalEntry } from './journal.js';
import { updateTutorial } from './tutorial.js';
import { updateFlightCamera } from './camera.js';
import { createUniverse, random } from './universe.js';
import { addLog, say } from './log.js';

export const MISSION_DAYS = 60;
export const SECONDS_PER_DAY = 60;
const LANDING_RANGE = 190;

export function createWorld(seed = 1) {
  const s = {
    seed,
    random: random(seed + 731),
    systems: createUniverse(seed),
    system: 0,
    ship: { x: -100, y: 30, vx: 12, vy: 0, angle: -0.12, thrust: false },
    camera: { x: -100, y: 30 },
    pointer: { x: 640, y: 400 },
    target: null,
    autopilot: false,
    mouseSteer: false,
    fuel: 100,
    maxFuel: 100,
    hull: 100,
    data: 45,
    cargo: 0,
    maxCargo: 20,
    days: 0,
    fragments: 0,
    mode: 'title',
    ring: 0,
    scanCooldown: 0,
    hazardCooldown: 0,
    shake: 0,
    log: [],
    particles: [],
    banner: null,
    message: null,
    selected: 1,
    elapsed: 0,
    zeroFuelTime: 0,
    muted: false,
    zoom: 1,
    zoomTarget: 1,
    showHints: true,
    landHold: 0,
    surfaceFinds: 0,
    event: null,
    crew: planCrewRoster(seed),
    crewEvent: null,
    eventsSeen: [],
    jumps: 0,
    contracts: { offers: {}, active: [], done: [] },
    journal: { entries: [], fresh: 0 },
    journalTab: 0,
    journalIndex: 0,
    journalReturn: 'flight',
    bearings: [],
    originFixed: false,
    vault: placeSealedVault(seed),
    flare: null,
    sparkles: [],
    tutorial: { step: 0, time: 0, hold: 0, done: false },
    shoreLeaveVisit: -1,
    endCause: '',
  };
  addLog(s, 'SURVEY BEGINS', 'Find three fragments and trace their origin.', 'MISSION');
  return s;
}

export function stepWorld(s, keys, dt) {
  if (s.mode === 'title' || s.mode === 'paused') return;
  tickNotices(s, dt);
  if (s.mode === 'surface') {
    stepSurface(s, keys, dt);
    return;
  }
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
  if (s.ring > 0) {
    s.ring += dt * 440;
    if (s.ring > 680) s.ring = 0;
  }
  if (s.surveyCardTime) s.surveyCardTime -= dt;
  checkExpeditionEnd(s, dt);
}

// Banners, messages, sparkles and the journal's NEW badge fade on real time in every live screen.
function tickNotices(s, dt) {
  if (s.banner) s.banner.time -= dt;
  if (s.message) s.message.time -= dt;
  if (s.journal.fresh > 0) s.journal.fresh -= dt;
  for (const spark of s.sparkles) spark.life -= dt;
  s.sparkles = s.sparkles.filter((spark) => spark.life > 0);
}

// Landing considers worlds only, preferring the targeted one, so a nearby wreck never blocks a descent.
function landingCandidate(s) {
  const edge = (p) => Math.hypot(p.x - s.ship.x, p.y - s.ship.y) - p.r;
  if (s.target && s.target.r && edge(s.target) < LANDING_RANGE) return { world: s.target, distance: edge(s.target) };
  let world = null;
  let distance = Infinity;
  for (const p of s.systems[s.system].planets) {
    if (edge(p) < distance) {
      world = p;
      distance = edge(p);
    }
  }
  return { world, distance };
}

function holdToLand(s, keys, dt) {
  const { world, distance } = landingCandidate(s);
  const canLand = world && world.level >= 2 && distance < LANDING_RANGE && s.system !== 15;
  if (keys.has('KeyE') && canLand) {
    s.landHold += dt;
    if (s.landHold >= 1.2) landOnWorld(s, world);
  } else {
    s.landHold = 0;
  }
}

export function checkExpeditionEnd(s, dt) {
  s.zeroFuelTime = s.fuel <= 0 ? s.zeroFuelTime + dt : 0;
  let cause = '';
  if (s.hull <= 0) cause = 'Lantern lost hull integrity.';
  else if (s.days >= MISSION_DAYS) cause = 'The mission clock ran out.';
  else if (s.zeroFuelTime >= 10) cause = 'Lantern is adrift without fuel.';
  if (!cause) return false;
  s.mode = 'stranded';
  s.endCause = cause;
  addLog(s, 'EXPEDITION LOST', cause, 'MISSION');
  return true;
}

// Everything that happens on arrival: crew fatigue, hazards, contracts, rumours and crew dilemmas.
function arriveInSystem(s) {
  const sys = s.systems[s.system];
  s.jumps += 1;
  const crew = applyJumpCrewEffects(s);
  if (crew.repaired) say(s, 'FIELD REPAIRS', `Mira patched ${crew.repaired} hull in transit.`);
  forecastSolarFlare(s);
  spawnDebrisField(s, sys);
  progressContracts(s, 'arrive', { system: s.system });
  if (sys.type === 'nebula') {
    recordJournalEntry(s, 'phenomena', 'nebula-' + sys.id, {
      title: sys.name + ' Nebula',
      subtitle: 'Scanner range reduced',
      detail: 'A blue haze swallows the scanner pulse and returns it late. Scans here cost more fuel.',
      art: { kind: 'phenomenon', type: 'nebula' },
    });
  }
  if (sys.type === 'storm') say(s, 'FLARE STAR', 'This star erupts. Watch the countdown and hide in a shadow.');
  rollCrewEvent(s);
}

function openStation(s) {
  if (s.systems[s.system].type !== 'anchorage') {
    say(s, 'NO STATION IN SYSTEM', 'Find an anchorage on the sector chart.');
    return false;
  }
  offerStationContracts(s, s.system);
  s.mode = 'station';
  if (s.shoreLeaveVisit !== s.jumps) {
    s.shoreLeaveVisit = s.jumps;
    if (grantShoreLeave(s)) say(s, 'SHORE LEAVE', 'The crew stretch their legs. Morale restored.');
  }
  return true;
}

function toggleJournal(s) {
  if (s.mode === 'journal') {
    s.mode = s.journalReturn || 'flight';
    return true;
  }
  if (!['flight', 'surface', 'map'].includes(s.mode)) return false;
  s.journalReturn = s.mode;
  s.mode = 'journal';
  s.journal.fresh = 0;
  return true;
}

function landNearest(s) {
  const { world, distance } = landingCandidate(s);
  if (world && distance < LANDING_RANGE && s.system !== 15) return landOnWorld(s, world);
  return say(s, 'OUT OF RANGE', 'Approach a surveyed world to land.');
}

const ACTIONS = {
  land: { modes: ['flight'], run: (s) => landNearest(s) },
  scan: { modes: ['flight'], run: (s) => scan(s) },
  interact: { modes: ['flight'], run: (s) => interact(s) },
  refine: { modes: ['flight'], run: (s) => refine(s) },
  map: {
    modes: ['flight', 'map'],
    run: (s) => {
      s.mode = s.mode === 'map' ? 'flight' : 'map';
      return true;
    },
  },
  journal: { modes: ['flight', 'surface', 'map', 'journal'], run: (s) => toggleJournal(s) },
  station: { modes: ['flight'], run: (s) => openStation(s) },
  service: { modes: ['station'], run: (s, kind) => service(s, kind) },
  upgrade: { modes: ['station'], run: (s, index) => buyUpgrade(s, index) },
  contract: { modes: ['station'], run: (s, index) => acceptContract(s, index) },
  choice: { modes: ['anomaly'], run: (s, choice) => resolveAnomaly(s, choice) },
  crewChoice: { modes: ['crew'], run: (s, choice) => resolveCrewEvent(s, choice) },
  drone: { modes: ['surface'], run: (s) => launchScannerDrone(s) },
  jump: {
    modes: ['map'],
    run: (s, target) => {
      const done = jump(s, target);
      if (done) arriveInSystem(s);
      return done;
    },
  },
};

export function act(s, action, arg) {
  const entry = ACTIONS[action];
  if (!entry || !entry.modes.includes(s.mode)) return undefined;
  return entry.run(s, arg);
}
