// Anomaly choices: dive in for fuel, data and charted lanes at a hull cost, or observe safely for data and a day.
import { addLog } from './log.js';
import { anomalyProfiles } from './discoveries.js';
import { recordJournalEntry } from './journal.js';

export function resolveAnomaly(s, choice) {
  const contact = s.systems[s.system].contacts.find((x) => x.type === 'anomaly');
  if (!contact || contact.used) return undefined;
  const profile = anomalyProfiles[s.system % anomalyProfiles.length];
  contact.used = true;
  s.days += 1;
  s.anomalyChoices = (s.anomalyChoices || 0) + 1;
  if (choice === 1) {
    s.hull = Math.max(0, s.hull - 12);
    s.data += 35;
    s.fuel = Math.min(s.maxFuel, s.fuel + 18);
    for (const e of s.systems[s.system].edges) s.systems[e.to].known = Math.max(2, s.systems[e.to].known);
    addLog(s, profile.dive, '18 fuel and 35 data; hull −12. Neighbouring lanes charted.', 'ANOMALY');
  } else {
    s.data += 18;
    s.days += 1;
    addLog(s, profile.watch, 'A safe reading: 18 data for one more day.', 'ANOMALY');
  }
  s.mode = 'flight';
  recordJournalEntry(s, 'phenomena', 'anomaly-' + profile.name, {
    title: profile.name,
    subtitle: choice === 1 ? 'Entered at a cost' : 'Observed from a distance',
    detail: `${profile.intro} ${choice === 1 ? 'The Lantern went in and came back scarred.' : 'We kept our distance and took readings.'}`,
    art: { kind: 'phenomenon', type: 'anomaly' },
  });
  return true;
}
