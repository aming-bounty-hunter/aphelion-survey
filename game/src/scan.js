// Three scan levels reveal contacts, profile worlds, name rumoured systems and recover signal fragments.
import { addLog, say } from './log.js';
import { descriptions, random } from './universe.js';
import { nearestContact } from './ship.js';
import { fieldNotes, speciesFor } from './discoveries.js';
import { recordJournalEntry } from './journal.js';
import { triangulateOriginSignal, FRAGMENTS_NEEDED } from './triangulation.js';
import { progressContracts } from './contracts.js';
import { revealVaultRumour } from './vault-puzzle.js';
import { celebrateDiscovery } from './crew.js';

export function scan(s) {
  if (s.scanCooldown > 0) return false;
  const sys = s.systems[s.system];
  if (sys.scanLevel === 3) return say(s, 'Scans complete', 'All three scan levels are recorded here.');
  const level = (sys.scanLevel || 0) + 1;
  const cost = [0, 1, 3, 6][level] + (sys.type === 'nebula' ? 2 : 0);
  if (s.fuel < cost) return say(s, 'Not enough fuel', `This scan needs ${cost} fuel.`);
  s.fuel -= cost;
  s.days += [0, 0.1, 0.3, 0.6][level];
  sys.scanLevel = level;
  s.scanCooldown = 1;
  s.ring = 0.01;
  const near = (p) => Math.hypot(p.x - s.ship.x, p.y - s.ship.y) < (p.r || 0) + 520 + (s.scanner ? 140 : 0);
  const worlds = sys.planets.filter(near);
  for (const p of worlds) p.level = Math.max(p.level, level);
  for (const c of sys.contacts.filter(near)) c.revealed = true;
  if (level === 1) {
    s.data += 8;
    const lead = sys.edges.find((e) => s.systems[e.to].fragment && !s.systems[e.to].fragmentFound);
    if (lead) nameRumouredSystem(s, s.systems[lead.to], 'Ping echo');
    addLog(s, 'Ping returns', `${worlds.length} worlds and nearby contacts marked.`, 'SCAN');
  } else if (level === 2) {
    // The survey profiles every world in range for the journal, and any life seen from orbit.
    s.data += 12;
    s.target = sys.planets.find((p) => p.level >= 2) || s.target;
    for (const p of sys.planets.filter((q) => q.level >= 2)) {
      const v = planetReadings(s, p);
      recordJournalEntry(s, 'worlds', `world-${sys.id}-${p.id}`, {
        title: p.name, subtitle: `${p.type[0].toUpperCase()}${p.type.slice(1)} world · ${sys.name}`, art: { kind: 'planet', type: p.type },
        detail: `${v.atmosphere} air, ${v.temperature} °C, ${v.gravity} g. ${descriptions[p.type]}`,
      });
      if (v.life === 'None') continue;
      const species = speciesFor(p.type, 0);
      const added = recordJournalEntry(s, 'life', 'life-' + species.name, {
        title: species.name, subtitle: `Seen from orbit · ${p.name}`, detail: species.detail, art: { kind: 'species', type: p.type },
      });
      if (added) celebrateDiscovery(s, 'life');
    }
    addLog(s, 'Survey complete', fieldNotes[(s.system * 3 + s.seed) % fieldNotes.length], 'DISCOVERY');
  } else {
    s.data += 15;
    progressContracts(s, 'deepScan', { system: sys.id });
    if (sys.fragment && !sys.fragmentFound) {
      sys.fragmentFound = true;
      s.fragments++;
      addLog(s, `Signal fragment ${s.fragments} of ${FRAGMENTS_NEEDED}`, 'A bearing points deeper into the Reach.', 'FRAGMENT', 'SIGNAL');
      triangulateOriginSignal(s, sys.id);
      celebrateDiscovery(s, 'fragment');
      return true;
    }
    const echo = s.systems.find((t) => t.fragment && !t.fragmentFound && t.id !== sys.id && t.known < 2);
    if (!echo) addLog(s, 'Deep scan complete', 'Subsurface readings filed in the archive.', 'SCAN');
    else {
      nameRumouredSystem(s, echo, 'Deep-scan echo');
      addLog(s, 'Echo bearing', `Deep returns point toward ${echo.name}.`, 'SCAN');
    }
  }
  return true;
}

// A surveyed world's readings: seeded per world, shown on its callout and filed in the journal.
const AIR = { ocean: 'Nitrogen, water', desert: 'Carbon dioxide', ice: 'Nitrogen, methane', lava: 'Sulphur dioxide', rock: 'Trace argon', gas: 'Hydrogen, helium', ruin: 'Oxygen, nitrogen' };

export function planetReadings(s, p) {
  const r = random(s.seed * 821 + s.system * 41 + p.id * 313 + 17);
  r();
  return {
    gravity: (0.35 + r() * 1.45).toFixed(2),
    temperature: Math.round(({ lava: 260, ice: -130, desert: 35 }[p.type] ?? -25) + r() * 70),
    life: p.type === 'ocean' ? 'Microbial traces' : p.type === 'ruin' ? 'Indirect signs' : 'None',
    atmosphere: AIR[p.type],
  };
}

// Scan results that name a specific system: it is marked on the chart and kept in the journal.
function nameRumouredSystem(s, target, source) {
  target.known = Math.max(source === 'Ping echo' ? 1 : 2, target.known);
  s.rumour = target.name;
  recordJournalEntry(s, 'signals', 'rumour-' + target.id, {
    title: 'Rumour: ' + target.name, subtitle: source, art: { kind: 'signal', rings: 1 },
    detail: `A faint fragment signature repeats from ${target.name}. A deep scan there may recover it.`,
  });
}

// E acts on the locked target when it is in range, otherwise on whatever is nearest.
export function interact(s) {
  const t = s.target;
  const reach = t ? Math.hypot(t.x - s.ship.x, t.y - s.ship.y) - (t.r || 0) : Infinity;
  const { contact, distance } = reach <= 190 ? { contact: t, distance: reach } : nearestContact(s);
  if (!contact || distance > 190) return say(s, 'Out of range', 'Close within 190 km of the contact.');
  if (contact.r) return interactWithWorld(s, contact);
  if (!contact.revealed && contact.type !== 'belt') return say(s, 'Unknown signature', 'Ping it first.');
  if (contact.used) return say(s, 'Nothing left', contact.name + ' has nothing more to give.');
  if (contact.type === 'anomaly') s.mode = 'anomaly';
  else if (contact.type === 'wreck') {
    contact.used = true;
    s.cargo = Math.min(s.maxCargo, s.cargo + 10);
    s.data += 20;
    s.days += 0.4;
    addLog(s, 'Wreck salvaged', `${contact.name}: 10 minerals, 20 data.`, 'SALVAGE');
    recordJournalEntry(s, 'relics', `wreck-${s.system}`, {
      title: contact.name, subtitle: 'Derelict hull, salvaged', art: { kind: 'relic', glyph: 'wreck' },
      detail: 'Holds cold but intact. Scratched on a bulkhead: a tally of forty-one jumps.',
    });
    revealVaultRumour(s);
  } else if (contact.type === 'belt') {
    contact.used = true;
    s.cargo = Math.min(s.maxCargo, s.cargo + 10);
    s.days += 0.5;
    addLog(s, 'Minerals harvested', '10 minerals into the hold. C refines them.', 'RESOURCE');
  } else if (contact.type === 'probe') {
    contact.used = true;
    s.data += 8;
    s.days += 0.3;
    addLog(s, 'Probe recovered', contact.name + ' and its memory core are aboard.', 'SALVAGE');
    progressContracts(s, 'recover', { contractId: contact.contractId });
  }
  return contact.type;
}

// At the origin, a hail with three fragments in hand ends the voyage.
function interactWithWorld(s, world) {
  if (s.system !== 15) return world.level < 2 ? say(s, 'Survey first', 'Scan twice, then hold E to descend.') : say(s, 'Hold E to land', 'Keep holding E to send the lander down.');
  if (!world.level) return say(s, 'Unknown signature', 'Scan before hailing the origin.');
  if (s.fragments < FRAGMENTS_NEEDED) return say(s, 'Signal incomplete', 'Recover three fragments in other systems first.');
  world.sampled = true;
  s.data += 25;
  s.days += 0.5;
  s.mode = 'win';
  s.endCause = 'The origin answered.';
  addLog(s, 'The origin answers', 'Every light in the Reach blinks once.', 'MISSION', 'FOUND');
  recordJournalEntry(s, 'signals', 'origin-reached', {
    title: 'The Origin Answers', subtitle: world.name + ' · end of the signal', art: { kind: 'signal', rings: 5 },
    detail: 'A tower of folded glass under a dim sun. When the Lantern hails it, every light in the Reach blinks once.',
  });
  return 'win';
}
