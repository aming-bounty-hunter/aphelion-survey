// Station contract board: survey, recovery, courier and sample jobs that pull a route across the chart.
import { addLog, say } from './log.js';
import { random } from './universe.js';
import { celebrateDiscovery } from './crew.js';
import { recordJournalEntry } from './journal.js';

export const MAX_ACTIVE_CONTRACTS = 2;

export function offerStationContracts(s, stationId) {
  if (!s.contracts.offers[stationId]) s.contracts.offers[stationId] = draftContracts(s, stationId);
  return s.contracts.offers[stationId];
}

export function acceptContract(s, index) {
  const offers = offerStationContracts(s, s.system);
  const contract = offers[index];
  if (!contract) return false;
  if (contract.status !== 'offered') return say(s, 'CONTRACT TAKEN', 'That job is already on your board.');
  if (s.contracts.active.length >= MAX_ACTIVE_CONTRACTS) {
    return say(s, 'BOARD FULL', 'Finish an active contract before taking another.');
  }
  contract.status = 'active';
  s.contracts.active.push(contract);
  if (contract.kind === 'recover') placeLostProbe(s, contract);
  const where = contract.system == null ? 'any surveyed world' : s.systems[contract.system].name;
  addLog(s, 'CONTRACT ACCEPTED', `${contract.title}: ${where}.`, 'CONTRACT');
  return true;
}

// Called by scans, jumps, salvage and rover samples; pays out every contract the event satisfies.
export function progressContracts(s, event, detail = {}) {
  if (!s.contracts) return 0;
  let paid = 0;
  for (const contract of s.contracts.active.slice()) {
    if (!contractSatisfied(s, contract, event, detail)) continue;
    if (contract.kind === 'courier') s.cargo -= contract.cargo;
    completeContract(s, contract);
    paid++;
  }
  return paid;
}

export function contractTargets(s) {
  if (!s.contracts) return [];
  return s.contracts.active
    .filter((c) => c.system != null)
    .map((c) => ({ system: c.system, kind: c.kind, label: c.short }));
}

function contractSatisfied(s, contract, event, detail) {
  if (contract.kind === 'survey') return event === 'deepScan' && detail.system === contract.system;
  if (contract.kind === 'recover') return event === 'recover' && detail.contractId === contract.id;
  if (contract.kind === 'courier') {
    return event === 'arrive' && detail.system === contract.system && s.cargo >= contract.cargo;
  }
  if (contract.kind === 'sample') return event === 'sample' && detail.siteType === contract.siteType;
  return false;
}

function completeContract(s, contract) {
  contract.status = 'done';
  s.contracts.active = s.contracts.active.filter((c) => c !== contract);
  s.contracts.done.push(contract);
  s.data += contract.reward.data;
  s.fuel = Math.min(s.maxFuel, s.fuel + contract.reward.fuel);
  celebrateDiscovery(s, 'contract');
  const fuelText = contract.reward.fuel ? ` and ${contract.reward.fuel} fuel` : '';
  addLog(s, 'CONTRACT COMPLETE', `${contract.title}: paid ${contract.reward.data} data${fuelText}.`, 'CONTRACT');
  recordJournalEntry(s, 'relics', 'contract-' + contract.id, {
    title: contract.title,
    subtitle: 'Guild contract fulfilled',
    detail: contract.text,
    art: { kind: 'relic', glyph: 'contract' },
  });
}

function placeLostProbe(s, contract) {
  const system = s.systems[contract.system];
  if (system.contacts.some((c) => c.contractId === contract.id)) return;
  const r = random(s.seed * 59 + contract.system * 7);
  system.contacts.push({
    id: 'probe',
    type: 'probe',
    name: contract.probeName,
    contractId: contract.id,
    x: Math.round(-260 + r() * 120),
    y: Math.round(-40 + r() * 90),
    revealed: true,
    used: false,
  });
}

function draftContracts(s, stationId) {
  const r = random(s.seed * 4093 + stationId * 131 + 5);
  const pool = stationId === 0 ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 11, 12, 13, 14];
  const pick = () => pool[Math.floor(r() * pool.length)];
  const surveyTarget = pick();
  let recoverTarget = pick();
  if (recoverTarget === surveyTarget) recoverTarget = pool[(pool.indexOf(surveyTarget) + 2) % pool.length];
  const courierTarget = pool[(pool.indexOf(recoverTarget) + 3) % pool.length];
  const siteType = SAMPLE_TYPES[Math.floor(r() * SAMPLE_TYPES.length)];
  const probeName = PROBE_NAMES[Math.floor(r() * PROBE_NAMES.length)];
  const name = (id) => s.systems[id].name;
  const reach = (id) => 1 + Math.abs(Math.floor(id / 4) - Math.floor(stationId / 4));
  return [
    {
      id: `${stationId}-survey`,
      kind: 'survey',
      station: stationId,
      system: surveyTarget,
      title: 'DEEP SURVEY: ' + name(surveyTarget).toUpperCase(),
      short: 'DEEP SURVEY',
      text: `The cartographers' guild wants a level-three scan of ${name(surveyTarget)}.`,
      reward: { data: 22 + reach(surveyTarget) * 6, fuel: 10 },
      status: 'offered',
    },
    {
      id: `${stationId}-recover`,
      kind: 'recover',
      station: stationId,
      system: recoverTarget,
      probeName,
      title: 'RECOVER ' + probeName.toUpperCase(),
      short: 'RECOVER PROBE',
      text: `${probeName} stopped reporting near ${name(recoverTarget)}. Bring its memory core home.`,
      reward: { data: 20 + reach(recoverTarget) * 5, fuel: 16 },
      status: 'offered',
    },
    r() < 0.5
      ? {
          id: `${stationId}-courier`,
          kind: 'courier',
          station: stationId,
          system: courierTarget,
          cargo: 8,
          title: 'COURIER TO ' + name(courierTarget).toUpperCase(),
          short: 'DELIVER 8 MINERALS',
          text: `A relay crew at ${name(courierTarget)} needs 8 minerals to keep their beacon lit.`,
          reward: { data: 38 + reach(courierTarget) * 4, fuel: 0 },
          status: 'offered',
        }
      : {
          id: `${stationId}-sample`,
          kind: 'sample',
          station: stationId,
          system: null,
          siteType,
          title: 'SAMPLE A ' + SITE_LABELS[siteType],
          short: 'SAMPLE ' + SITE_LABELS[siteType],
          text: `A museum on the inner worlds will pay for a fresh ${SITE_LABELS[siteType].toLowerCase()} sample.`,
          reward: { data: 34, fuel: 6 },
          status: 'offered',
        },
  ];
}

const SAMPLE_TYPES = ['fossil', 'vein', 'ruin', 'probe'];
const SITE_LABELS = { fossil: 'FOSSIL BED', vein: 'CRYSTAL VEIN', ruin: 'RUIN SITE', probe: 'FALLEN PROBE' };
const PROBE_NAMES = ['Probe Wren-4', 'Probe Marten-2', 'Probe Osprey-9', 'Probe Linnet-6'];
