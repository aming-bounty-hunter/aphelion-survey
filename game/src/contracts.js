// Station contract board: survey, probe-recovery and sample jobs that pull a route across the chart.
import { addLog, say } from './log.js';
import { random } from './universe.js';
import { celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';

export function offerStationContracts(s, stationId) {
  if (!s.contracts.offers[stationId]) s.contracts.offers[stationId] = draftContracts(s, stationId);
  return s.contracts.offers[stationId];
}

export const MAX_ACTIVE_CONTRACTS = 2;
const SITE_LABELS = { fossil: 'FOSSIL BED', vein: 'CRYSTAL VEIN', ruin: 'RUIN SITE', probe: 'FALLEN PROBE' };
const PROBE_NAMES = ['Probe Wren-4', 'Probe Marten-2', 'Probe Osprey-9', 'Probe Linnet-6'];

export function acceptContract(s, index) {
  const contract = offerStationContracts(s, s.system)[index];
  if (!contract) return false;
  if (contract.status !== 'offered') return say(s, 'CONTRACT TAKEN', 'That job is already on your board.');
  if (s.contracts.active.length >= MAX_ACTIVE_CONTRACTS) return say(s, 'BOARD FULL', 'Finish an active contract before taking another.');
  contract.status = 'active';
  s.contracts.active.push(contract);
  if (contract.kind === 'recover') {
    const r = random(s.seed * 59 + contract.system * 7);
    s.systems[contract.system].contacts.push({ id: 'probe', type: 'probe', name: contract.probeName, contractId: contract.id,
      x: Math.round(-260 + r() * 120), y: Math.round(-40 + r() * 90), revealed: true, used: false });
  }
  addLog(s, 'CONTRACT ACCEPTED', `${contract.title}: ${contract.system == null ? 'any surveyed world' : s.systems[contract.system].name}.`, 'CONTRACT');
  return true;
}

// Scans, salvage and rover samples report here; every contract the event satisfies pays out at once.
export function progressContracts(s, event, detail = {}) {
  if (!s.contracts) return 0;
  const done = s.contracts.active.filter((c) => (c.kind === 'survey' && event === 'deepScan' && detail.system === c.system) ||
    (c.kind === 'recover' && event === 'recover' && detail.contractId === c.id) ||
    (c.kind === 'sample' && event === 'sample' && detail.siteType === c.siteType));
  for (const contract of done) {
    contract.status = 'done';
    s.contracts.active = s.contracts.active.filter((c) => c !== contract);
    s.contracts.done.push(contract);
    s.data += contract.reward.data;
    s.fuel = Math.min(s.maxFuel, s.fuel + contract.reward.fuel);
    celebrateDiscovery(s, 'contract');
    addLog(s, 'CONTRACT COMPLETE', `${contract.title}: paid ${contract.reward.data} data and ${contract.reward.fuel} fuel.`, 'CONTRACT');
    recordJournalEntry(s, 'relics', 'contract-' + contract.id, {
      title: contract.title, subtitle: 'Guild contract fulfilled', detail: contract.text, art: { kind: 'relic', glyph: 'logbook' },
    });
  }
  return done.length;
}

export function contractTargets(s) {
  return s.contracts.active.filter((c) => c.system != null).map((c) => ({ system: c.system, kind: c.kind, label: c.short }));
}

function draftContracts(s, stationId) {
  const r = random(s.seed * 4093 + stationId * 131 + 5);
  const pool = stationId === 0 ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 11, 12, 13, 14];
  const surveyAt = pool[Math.floor(r() * pool.length)];
  let recoverAt = pool[Math.floor(r() * pool.length)];
  if (recoverAt === surveyAt) recoverAt = pool[(pool.indexOf(surveyAt) + 2) % pool.length];
  const siteType = Object.keys(SITE_LABELS)[Math.floor(r() * 4)];
  const probeName = PROBE_NAMES[Math.floor(r() * PROBE_NAMES.length)];
  const name = (id) => s.systems[id].name;
  const reach = (id) => 1 + Math.abs(Math.floor(id / 4) - Math.floor(stationId / 4));
  const job = (kind, system, title, short, text, data, fuel, extra = {}) => ({
    id: `${stationId}-${kind}`, kind, station: stationId, system, title, short, text, reward: { data, fuel }, status: 'offered', ...extra,
  });
  return [
    job('survey', surveyAt, 'DEEP SURVEY: ' + name(surveyAt).toUpperCase(), 'DEEP SURVEY',
      `The cartographers' guild wants a level-three scan of ${name(surveyAt)}.`, 22 + reach(surveyAt) * 6, 10),
    job('recover', recoverAt, 'RECOVER ' + probeName.toUpperCase(), 'RECOVER PROBE',
      `${probeName} stopped reporting near ${name(recoverAt)}. Bring its memory core home.`, 20 + reach(recoverAt) * 5, 16, { probeName }),
    job('sample', null, 'SAMPLE A ' + SITE_LABELS[siteType], 'SAMPLE ' + SITE_LABELS[siteType],
      `A museum on the inner worlds will pay for a fresh ${SITE_LABELS[siteType].toLowerCase()} sample.`, 34, 6, { siteType }),
  ];
}
