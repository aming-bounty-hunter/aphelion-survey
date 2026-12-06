// Rover kit: driving over sloped terrain, battery by climb and nightfall, the scanner drone and sampling.
import { addLog, say } from './log.js';
import { terrainSlopeAt, surfaceDaylight } from './surface-environment.js';
import { crewSkillActive, celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';
import { progressContracts } from './contracts.js';
import { collectGlyphKey, openSealedVault, revealVaultRumour } from './vault-puzzle.js';
import { speciesFor, SITE_RECORDS } from './discoveries.js';

export const SAMPLE_CASE_SLOTS = 5;
export const DRONE_BATTERY_COST = 8;
const DRIVE_SPEED = 125;
const SITE_REACH = 85;
const REWARD_LABELS = { minerals: 'MINERALS + DATA', hint: 'ROUTE CHART', data: 'SURVEY DATA', glyph: 'GLYPH KEY', vault: 'VAULT DOOR', cache: 'FUEL CACHE' };

export function createRover() {
  return { x: 0, speed: 0, facing: 1, battery: 100, progress: 0, site: null, samples: [], dust: [], drone: null, warned: false, driveTo: null };
}

export function updateRover(s, keys, dt) {
  const { rover, surface } = s;
  surface.clock += dt;
  let axis = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  if (axis) rover.driveTo = null;
  else if (rover.driveTo != null) {
    const gap = rover.driveTo - rover.x;
    if (Math.abs(gap) < 10) rover.driveTo = null;
    else axis = Math.sign(gap);
  }
  const climb = terrainSlopeAt(surface, rover.x) * Math.sign(rover.speed || axis);
  const target = axis * DRIVE_SPEED * Math.max(0.45, 1 - Math.max(0, climb) * 0.7);
  rover.speed += (target - rover.speed) * Math.min(1, dt * 4);
  rover.x = Math.max(-35, Math.min(1900, rover.x + rover.speed * dt));
  if (Math.abs(rover.speed) > 5) rover.facing = Math.sign(rover.speed);
  drainBattery(rover, surface, climb, dt);
  kickUpDust(s, rover, dt);
  updateScannerDrone(s, dt);
  if (surface.planet.type === 'lava') scorchHull(s, dt);
  rover.site = surface.sites.filter((site) => !site.sampled && !site.hidden && Math.abs(site.x - rover.x) < SITE_REACH)
    .sort((a, b) => Math.abs(a.x - rover.x) - Math.abs(b.x - rover.x))[0] || null;
  handleHoldAction(s, keys, rover, dt);
  if (rover.battery <= 0 && !rover.warned) {
    rover.warned = true;
    addLog(s, 'ROVER BATTERY EMPTY', 'Emergency tow recovered the rover at a cost of one day.', 'HAZARD');
    s.days += 1;
    rover.x = 0;
    rover.battery = 15;
  }
}

// Climbing, weather and darkness drain the cells; standing still in daylight trickle-charges them.
function drainBattery(rover, surface, climb, dt) {
  const light = surfaceDaylight(surface);
  const speed = Math.abs(rover.speed);
  const storm = surface.planet.type === 'ice' || surface.planet.type === 'desert' ? 0.14 : 0;
  let drain = 0.12 + speed * 0.002 + storm + (1 - light) * 0.1 + Math.max(0, climb) * speed * 0.008 - Math.max(0, -climb) * speed * 0.002;
  if (speed < 10 && light > 0.5) drain -= 0.35 * light;
  rover.battery = Math.max(0, Math.min(100, rover.battery - drain * dt));
}

function kickUpDust(s, rover, dt) {
  if (Math.abs(rover.speed) > 30 && s.random() < dt * 30) {
    rover.dust.push({ x: rover.x - rover.facing * (30 + s.random() * 20), lift: 0, vx: -rover.facing * (20 + s.random() * 30), vy: 18 + s.random() * 26, life: 0.8 + s.random() * 0.6 });
  }
  for (const d of rover.dust) {
    d.x += d.vx * dt;
    d.lift += d.vy * dt;
    d.vy -= 20 * dt;
    d.life -= dt;
  }
  rover.dust = rover.dust.filter((d) => d.life > 0).slice(-40);
}

function scorchHull(s, dt) {
  s.surfaceHeat = (s.surfaceHeat || 0) + dt;
  if (s.surfaceHeat <= 12) return;
  s.surfaceHeat = 0;
  s.hull = Math.max(0, s.hull - 2);
  addLog(s, 'HEAT WARNING', 'The hot ground is wearing the lander hull.', 'HAZARD');
}

// The drone flies a short sortie ahead, uncovering buried sites and labelling what each holds.
export function launchScannerDrone(s) {
  const rover = s.rover;
  if (!rover) return false;
  if (rover.drone && rover.drone.active) return say(s, 'DRONE AIRBORNE', 'Wait for the drone to return.');
  if (rover.battery < DRONE_BATTERY_COST + 4) return say(s, 'BATTERY TOO LOW', 'The drone needs 8 battery to fly.');
  rover.battery -= DRONE_BATTERY_COST;
  rover.drone = { x: rover.x, height: 0, dir: rover.facing || 1, time: 0, active: true, found: 0 };
  return true;
}

function updateScannerDrone(s, dt) {
  const drone = s.rover.drone;
  if (!drone || !drone.active) return;
  drone.time += dt;
  drone.height = Math.min(120, drone.height + dt * 160);
  if (drone.time < 2.6) drone.x += drone.dir * 300 * dt;
  else {
    const back = s.rover.x - drone.x;
    drone.x += Math.sign(back) * Math.min(Math.abs(back), 360 * dt);
    if (Math.abs(back) < 8) {
      drone.active = false;
      if (!drone.found) say(s, 'DRONE DOCKED', 'Scanned sites now show what they hold.');
    }
  }
  for (const site of s.surface.sites) {
    if (site.scanned || Math.abs(site.x - drone.x) > 190) continue;
    site.scanned = true;
    if (!site.hidden) continue;
    site.hidden = false;
    drone.found++;
    addLog(s, 'DRONE FOUND ' + site.name, 'A buried signature now glows on the surface.', 'SURFACE');
  }
}

export function siteRewardLabel(site) {
  return site.scanned ? REWARD_LABELS[site.reward] || 'SURVEY DATA' : 'UNSCANNED SITE';
}

function handleHoldAction(s, keys, rover, dt) {
  if (!keys.has('KeyE') || Math.abs(rover.speed) >= 45 || rover.battery <= 0) {
    rover.progress = Math.max(0, rover.progress - dt * 2);
    return;
  }
  if (rover.site) {
    rover.progress += dt * (crewSkillActive(s, 'xeno') ? 1.45 : 1);
    if (rover.progress >= 1.5) {
      rover.progress = 0;
      sampleSite(s, rover.site);
    }
  } else if (Math.abs(rover.x) < SITE_REACH) {
    rover.progress += dt;
    if (rover.progress >= 1.2) liftOff(s, rover);
  }
}

export function sampleSite(s, site) {
  const rover = s.rover;
  if (site.reward === 'vault') {
    revealVaultRumour(s);
    if (!openSealedVault(s)) return false;
  } else if (rover && rover.samples.length >= SAMPLE_CASE_SLOTS) {
    return say(s, 'SAMPLE CASE FULL', 'Return to the lander so the lab can analyse the case.');
  }
  site.sampled = true;
  s.days += 0.2;
  const data = 16 + (crewSkillActive(s, 'xeno') ? 8 : 0);
  s.data += data;
  let reward = `+${data} DATA`;
  if (site.reward === 'minerals') {
    s.cargo = Math.min(s.maxCargo, s.cargo + 8);
    reward += '  /  +8 MINERALS';
  } else if (site.reward === 'hint') {
    const edge = s.systems[s.system].edges.find((e) => !s.systems[e.to].visited && s.systems[e.to].known < 2);
    if (edge) {
      s.systems[edge.to].known = 2;
      reward += '  /  ' + s.systems[edge.to].name.toUpperCase() + ' CHARTED';
    }
  } else if (site.reward === 'cache') {
    s.fuel = Math.min(s.maxFuel, s.fuel + 6);
    s.cargo = Math.min(s.maxCargo, s.cargo + 4);
    reward += '  /  +6 FUEL';
  } else if (site.reward === 'glyph') {
    collectGlyphKey(s, s.system);
    reward += '  /  GLYPH KEY';
  } else if (site.reward === 'vault') reward += '  /  APHELION LENS';
  if (rover && site.reward !== 'vault') rover.samples.push({ type: site.type, name: site.name });
  s.surfaceFinds = (s.surfaceFinds || 0) + 1;
  addLog(s, site.name + ' SAMPLED', site.detail, 'SURFACE');
  recordSiteInJournal(s, site);
  progressContracts(s, 'sample', { siteType: site.type });
  celebrateDiscovery(s, 'surface');
  s.event = { title: site.name, detail: site.detail, reward, time: 6 };
  return true;
}

function recordSiteInJournal(s, site) {
  const record = SITE_RECORDS[site.type];
  const planet = s.surface.planet;
  if (!record || site.type === 'glyph' || site.type === 'vault') return;
  if (site.type === 'fossil') {
    const species = speciesFor(planet.type, 1);
    recordJournalEntry(s, 'life', 'life-' + species.name, {
      title: species.name, subtitle: `Fossil bed  ·  ${planet.name}`, detail: species.detail,
      art: { kind: 'species', type: planet.type, hue: species.hue, fossil: true },
    });
    return;
  }
  recordJournalEntry(s, record.category, `site-${s.system}-${planet.id}-${site.type}`, {
    title: site.name.toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase()),
    subtitle: `${record.subtitle}  ·  ${planet.name}`,
    detail: site.detail,
    art: record.category === 'signals' ? { kind: 'signal', rings: 2 } : { kind: 'relic', glyph: record.art },
  });
}

// Back aboard, the lab turns the sample case into data; the xenologist doubles the yield.
function liftOff(s, rover) {
  if (s.fuel < 4) {
    say(s, 'LIFTOFF REQUIRES 4 FUEL', 'Refine minerals from the hold before launch.');
    rover.progress = 0;
    return;
  }
  s.fuel -= 4;
  s.days += 0.3;
  s.mode = 'flight';
  s.landHold = 0;
  if (rover.samples.length) {
    const gained = rover.samples.length * (crewSkillActive(s, 'xeno') ? 8 : 4);
    s.data += gained;
    addLog(s, 'LAB ANALYSIS', `${rover.samples.length} samples analysed for ${gained} data.`, 'DISCOVERY');
    rover.samples = [];
  }
  addLog(s, 'ROVER RECOVERED', 'Surface team aboard. Four fuel spent on ascent.', 'SURFACE');
}
