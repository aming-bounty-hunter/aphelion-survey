// Three scan levels reveal contacts, profile worlds, name rumoured systems and recover signal fragments.
import { addLog, say } from './log.js';
import { descriptions } from './universe.js';
import { nearestContact } from './ship.js';
import { fieldNotes, speciesFor } from './discoveries.js';
import { planetReadings } from './survey-card.js';
import { recordJournalEntry } from './journal.js';
import { triangulateOriginSignal, FRAGMENTS_NEEDED } from './triangulation.js';
import { progressContracts } from './contracts.js';
import { revealVaultRumour } from './vault-puzzle.js';
import { celebrateDiscovery } from './crew.js';

const SCAN_FUEL = [0, 1, 3, 6];
const SCAN_DAYS = [0, 0.1, 0.3, 0.6];
const SCAN_RANGE = 520;
const INTERACT_RANGE = 190;

export function scan(s) {
  if (s.scanCooldown > 0) return false;
  const sys = s.systems[s.system];
  if (sys.scanLevel === 3) return say(s, 'SCAN ARRAY COMPLETE', 'All three scan levels are already recorded here.');
  const level = (sys.scanLevel || 0) + 1;
  const cost = SCAN_FUEL[level] + (sys.type === 'nebula' ? 2 : 0);
  if (s.fuel < cost) return say(s, 'INSUFFICIENT FUEL', 'Scanner needs more fuel.');
  s.fuel -= cost;
  s.days += SCAN_DAYS[level];
  sys.scanLevel = level;
  s.scanCooldown = 1;
  s.ring = 0.01;
  const range = SCAN_RANGE + (s.scanner ? 140 : 0);
  let worlds = 0;
  for (const p of sys.planets) {
    if (Math.hypot(p.x - s.ship.x, p.y - s.ship.y) >= p.r + range) continue;
    p.level = Math.max(p.level, level);
    worlds++;
  }
  for (const c of sys.contacts) {
    if (Math.hypot(c.x - s.ship.x, c.y - s.ship.y) < range) c.revealed = true;
  }
  if (level === 1) pingSystem(s, sys, worlds);
  else if (level === 2) surveyWorlds(s, sys);
  else deepScan(s, sys);
  return true;
}

function pingSystem(s, sys, worlds) {
  s.data += 8;
  const lead = sys.edges.find((e) => s.systems[e.to].fragment && !s.systems[e.to].fragmentFound);
  if (lead) nameRumouredSystem(s, s.systems[lead.to], 'ping');
  addLog(s, 'PING RETURNS', `${worlds} worlds and nearby contacts identified.`, 'SCAN');
}

function surveyWorlds(s, sys) {
  s.data += 12;
  s.target = sys.planets.find((p) => p.level >= 2) || s.target;
  s.surveyCardTime = 12;
  for (const p of sys.planets) if (p.level >= 2) profileWorld(s, sys, p);
  const note = fieldNotes[(s.system * 3 + s.seed) % fieldNotes.length];
  addLog(s, 'SURVEY COMPLETE', note, 'DISCOVERY');
  s.event = {
    title: sys.planets[0].name.toUpperCase() + ' SURVEYED',
    detail: note,
    reward: '+12 DATA / WORLD PROFILE',
    time: 7,
  };
}

// A world profile for the journal, plus any life the orbital survey can already see.
function profileWorld(s, sys, p) {
  const v = planetReadings(s, p);
  recordJournalEntry(s, 'worlds', `world-${sys.id}-${p.id}`, {
    title: p.name,
    subtitle: `${p.type[0].toUpperCase()}${p.type.slice(1)} world  ·  ${sys.name}`,
    detail: `${v.atmosphere} air, ${v.temperature}°C, ${v.gravity} g. ${descriptions[p.type]}`,
    art: { kind: 'planet', type: p.type },
  });
  if (v.life === 'NONE DETECTED') return;
  const species = speciesFor(p.type, 0);
  const added = recordJournalEntry(s, 'life', 'life-' + species.name, {
    title: species.name,
    subtitle: `Seen from orbit  ·  ${p.name}`,
    detail: species.detail,
    art: { kind: 'species', type: p.type, hue: species.hue },
  });
  if (added) celebrateDiscovery(s, 'life');
}

function deepScan(s, sys) {
  s.data += 15;
  progressContracts(s, 'deepScan', { system: sys.id });
  if (sys.fragment && !sys.fragmentFound) {
    sys.fragmentFound = true;
    s.fragments++;
    addLog(s, `SIGNAL FRAGMENT ${s.fragments}/${FRAGMENTS_NEEDED}`, 'A bearing points deeper into the Reach.', 'FRAGMENT');
    triangulateOriginSignal(s, sys.id);
    celebrateDiscovery(s, 'fragment');
    return;
  }
  const echo = s.systems.find((t) => t.fragment && !t.fragmentFound && t.id !== sys.id && t.known < 2);
  if (echo) {
    nameRumouredSystem(s, echo, 'deep');
    addLog(s, 'ECHO BEARING', `Deep returns point toward ${echo.name}.`, 'SCAN');
  } else {
    addLog(s, 'DEEP SCAN COMPLETE', 'Subsurface readings added to the archive.', 'SCAN');
  }
}

// Scan results that name a specific system: it is marked on the chart and kept in the journal.
function nameRumouredSystem(s, target, source) {
  target.known = Math.max(source === 'deep' ? 2 : 1, target.known);
  s.rumour = target.name;
  recordJournalEntry(s, 'signals', 'rumour-' + target.id, {
    title: 'Rumour: ' + target.name,
    subtitle: source === 'deep' ? 'Deep-scan echo' : 'Ping echo',
    detail: `A faint fragment signature repeats from ${target.name}. A deep scan there may recover it.`,
    art: { kind: 'signal', rings: 1 },
  });
}

// E acts on the locked target when it is in range, otherwise on whatever is nearest.
function interactionTarget(s) {
  const t = s.target;
  if (t) {
    const distance = Math.hypot(t.x - s.ship.x, t.y - s.ship.y) - (t.r || 0);
    if (distance <= INTERACT_RANGE) return { contact: t, distance };
  }
  return nearestContact(s);
}

export function interact(s) {
  const { contact, distance } = interactionTarget(s);
  if (!contact || distance > INTERACT_RANGE) return say(s, 'OUT OF RANGE', 'Approach a contact within 190 km.');
  if (contact.r) return interactWithWorld(s, contact);
  if (!contact.revealed && contact.type !== 'belt') return say(s, 'UNKNOWN SIGNATURE', 'Ping the contact first.');
  if (contact.type === 'anomaly') {
    if (contact.used) return say(s, 'FOLD QUIET', 'This anomaly has been studied.');
    s.mode = 'anomaly';
    return 'anomaly';
  }
  if (contact.type === 'wreck') return salvageWreck(s, contact);
  if (contact.type === 'belt') return harvestBelt(s, contact);
  if (contact.type === 'probe') return recoverProbe(s, contact);
  return undefined;
}

function salvageWreck(s, wreck) {
  if (wreck.used) return say(s, 'SALVAGE COMPLETE', 'Nothing remains aboard.');
  wreck.used = true;
  s.cargo = Math.min(s.maxCargo, s.cargo + 10);
  s.data += 20;
  s.days += 0.4;
  addLog(s, 'WRECK SALVAGED', `${wreck.name}: 10 minerals and 20 data recovered.`, 'SALVAGE');
  recordJournalEntry(s, 'relics', `wreck-${s.system}`, {
    title: wreck.name,
    subtitle: 'Derelict hull, salvaged',
    detail: 'Its holds were cold but intact. Scratched on the bulkhead: a tally of forty-one jumps.',
    art: { kind: 'relic', glyph: 'wreck' },
  });
  revealVaultRumour(s);
  return 'salvage';
}

function harvestBelt(s, belt) {
  if (belt.used) return say(s, 'BELT DEPLETED', 'This seam has been harvested.');
  belt.used = true;
  s.cargo = Math.min(s.maxCargo, s.cargo + 10);
  s.days += 0.5;
  addLog(s, 'MINERAL SEAM HARVESTED', '10 minerals added to the hold.', 'RESOURCE');
  return 'harvest';
}

function recoverProbe(s, probe) {
  if (probe.used) return say(s, 'PROBE RECOVERED', 'Its memory core is already aboard.');
  probe.used = true;
  s.data += 8;
  s.days += 0.3;
  addLog(s, 'PROBE RECOVERED', probe.name + ' and its memory core are aboard.', 'SALVAGE');
  progressContracts(s, 'recover', { contractId: probe.contractId });
  return 'probe';
}

function interactWithWorld(s, world) {
  if (s.system !== 15) {
    if (world.level < 2) return say(s, 'SURVEY REQUIRED', 'Scan twice, then hold E to descend.');
    return say(s, 'HOLD E TO LAND', 'Keep holding E to send the lander down.');
  }
  if (!world.level) return say(s, 'SIGNATURE UNKNOWN', 'Scan before deploying a probe.');
  if (world.sampled) return say(s, 'SURVEY COMPLETE', 'This world has already been sampled.');
  if (s.fragments < FRAGMENTS_NEEDED) {
    return say(s, 'SIGNAL INCOMPLETE', 'Gather three signal fragments in other systems.');
  }
  world.sampled = true;
  s.data += 25;
  s.days += 0.5;
  s.mode = 'win';
  s.endCause = 'The origin answered.';
  addLog(s, 'THE ORIGIN ANSWERS', 'The Reach remembers. Your chart will guide others home.', 'MISSION');
  recordJournalEntry(s, 'signals', 'origin-reached', {
    title: 'The Origin Answers',
    subtitle: world.name + ' · end of the signal',
    detail: 'A tower of folded glass under a dim sun. When the Lantern hails it, every light in the Reach blinks once.',
    art: { kind: 'signal', rings: 5 },
  });
  return 'win';
}
