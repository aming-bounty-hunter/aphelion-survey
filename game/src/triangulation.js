// Signal triangulation: each recovered fragment casts a bearing toward the origin until three cross.
import { addLog } from './log.js';
import { recordJournalEntry } from './journal.js';

export const ORIGIN_SYSTEM = 15;
export const FRAGMENTS_NEEDED = 3;

// Record a bearing from the system where a fragment (or the vault lens) was read.
export function triangulateOriginSignal(s, fromSystem, source = 'fragment') {
  if (!s.bearings) s.bearings = [];
  if (s.bearings.some((b) => b.from === fromSystem && b.source === source)) return false;
  const from = s.systems[fromSystem];
  const origin = s.systems[ORIGIN_SYSTEM];
  const angle = Math.atan2(origin.y - from.y, origin.x - from.x);
  const spread = bearingSpread(s.bearings.length + 1);
  s.bearings.push({ from: fromSystem, source, angle, spread });
  const count = s.bearings.length;
  recordJournalEntry(s, 'signals', `bearing-${source}-${fromSystem}`, {
    title: source === 'lens' ? 'Lens Bearing' : `Fragment ${count} Bearing`,
    subtitle: `${from.name} → ${Math.round((angle * 180) / Math.PI + 360) % 360}°`,
    detail:
      count >= FRAGMENTS_NEEDED
        ? 'The third bearing crosses the others. The origin is fixed on the chart.'
        : `A bearing line cast from ${from.name}. ${FRAGMENTS_NEEDED - count} more will fix the source.`,
    art: { kind: 'signal', rings: count },
    systemName: from.name,
  });
  if (count >= FRAGMENTS_NEEDED && !s.originFixed) fixOrigin(s);
  return true;
}

export function bearingSpread(index) {
  if (index >= FRAGMENTS_NEEDED) return 0.03;
  return index === 1 ? 0.32 : 0.14;
}

// Systems still inside every bearing cone: the candidates the chart highlights before the fix.
export function candidateOriginSystems(s) {
  if (!s.bearings || !s.bearings.length) return [];
  return s.systems.filter((sys) => {
    if (s.bearings.some((b) => b.from === sys.id)) return false;
    return s.bearings.every((b) => {
      const from = s.systems[b.from];
      const angle = Math.atan2(sys.y - from.y, sys.x - from.x);
      const delta = Math.abs(Math.atan2(Math.sin(angle - b.angle), Math.cos(angle - b.angle)));
      return delta <= b.spread + 0.06;
    });
  });
}

export function signalProgress(s) {
  return Math.min(FRAGMENTS_NEEDED, s.bearings ? s.bearings.length : 0);
}

function fixOrigin(s) {
  s.originFixed = true;
  const origin = s.systems[ORIGIN_SYSTEM];
  origin.known = 2;
  addLog(s, 'ORIGIN TRIANGULATED', 'Three bearings cross at ' + origin.name + '. Plot a course.', 'FRAGMENT');
  recordJournalEntry(s, 'signals', 'origin-fixed', {
    title: 'The Origin, Fixed',
    subtitle: 'Three bearings cross',
    detail: 'Every bearing meets beyond the last lane. Something there has been calling for an age.',
    art: { kind: 'signal', rings: 4 },
    systemName: origin.name,
  });
}
