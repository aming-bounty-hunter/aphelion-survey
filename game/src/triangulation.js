// Signal triangulation: each recovered fragment casts a bearing toward the origin until three cross.
import { addLog } from './log.js';
import { recordJournalEntry } from './journal.js';

export const ORIGIN_SYSTEM = 15;
export const FRAGMENTS_NEEDED = 3;

// Record a bearing from the system where a fragment (or the vault lens) was read; each one narrows the cone.
export function triangulateOriginSignal(s, fromSystem, source = 'fragment') {
  if (s.bearings.some((b) => b.from === fromSystem && b.source === source)) return false;
  const from = s.systems[fromSystem];
  const origin = s.systems[ORIGIN_SYSTEM];
  const angle = Math.atan2(origin.y - from.y, origin.x - from.x);
  const count = s.bearings.push({ from: fromSystem, source, angle, spread: [0.32, 0.14, 0.03][Math.min(2, s.bearings.length)] });
  recordJournalEntry(s, 'signals', `bearing-${source}-${fromSystem}`, {
    title: source === 'lens' ? 'Lens Bearing' : `Fragment ${count} Bearing`,
    subtitle: `${from.name} → ${Math.round((angle * 180) / Math.PI + 360) % 360}°`,
    detail: count >= FRAGMENTS_NEEDED ? 'The third bearing crosses the others. The origin is fixed on the chart.'
      : `A bearing line cast from ${from.name}. ${FRAGMENTS_NEEDED - count} more will fix the source.`,
    art: { kind: 'signal', rings: count },
    systemName: from.name,
  });
  if (count >= FRAGMENTS_NEEDED && !s.originFixed) {
    s.originFixed = true;
    origin.known = 2;
    addLog(s, 'ORIGIN TRIANGULATED', 'Three bearings cross at ' + origin.name + '. Plot a course.', 'FRAGMENT');
    recordJournalEntry(s, 'signals', 'origin-fixed', {
      title: 'The Origin, Fixed', subtitle: 'Three bearings cross', art: { kind: 'signal', rings: 4 }, systemName: origin.name,
      detail: 'Every bearing meets beyond the last lane. Something there has been calling for an age.',
    });
  }
  return true;
}

// Systems still inside every bearing cone: the candidates the chart rings before the fix.
export function candidateOriginSystems(s) {
  if (!s.bearings.length) return [];
  return s.systems.filter((sys) => !s.bearings.some((b) => b.from === sys.id) && s.bearings.every((b) => {
    const from = s.systems[b.from];
    const angle = Math.atan2(sys.y - from.y, sys.x - from.x);
    return Math.abs(Math.atan2(Math.sin(angle - b.angle), Math.cos(angle - b.angle))) <= b.spread + 0.06;
  }));
}

export function signalProgress(s) {
  return Math.min(FRAGMENTS_NEEDED, s.bearings.length);
}
