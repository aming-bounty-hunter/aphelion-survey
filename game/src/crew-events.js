// Crew dilemmas raised after jumps: each asks the captain to trade time, fuel or data for morale.
import { addLog } from './log.js';
import { adjustCrewMorale } from './crew.js';
import { recordJournalEntry } from './journal.js';

export function rollCrewEvent(s) {
  if (!s.crew || s.jumps % 2 !== 1) return false;
  const deck = CREW_EVENTS.slice();
  let n = (s.seed * 2654435761) >>> 0;
  for (let i = deck.length - 1; i > 0; i--) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const j = n % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const next = deck.find((event) => !s.eventsSeen.includes(event.id) && (!event.when || event.when(s)));
  if (!next) return false;
  s.eventsSeen.push(next.id);
  s.crewEvent = next.id;
  s.mode = 'crew';
  return true;
}

export function activeCrewEvent(s) {
  return CREW_EVENTS.find((event) => event.id === s.crewEvent) || null;
}

export function resolveCrewEvent(s, choice) {
  const option = activeCrewEvent(s)?.options[choice - 1];
  if (!option) return false;
  option.apply(s);
  addLog(s, option.logTitle, option.result, 'CREW');
  s.crewEvent = null;
  s.mode = 'flight';
  return true;
}

const option = (label, detail, logTitle, result, apply) => ({ label, detail, logTitle, result, apply });

export const CREW_EVENTS = [
  {
    id: 'drive-retune', crew: 'engineer', title: 'Drive retune',
    text: 'Mira wants a day in the engine bay. She swears the jump coils are singing off-key.',
    options: [
      option('Give her the day', '+1 day · next 2 jumps cost 4 less fuel', 'Drive retuned', 'Mira rebalanced the coils. The next two jumps run lean.', (s) => {
        s.days += 1;
        s.retunedJumps = 2;
        adjustCrewMorale(s, 'engineer', 10, 'Proud of the retuned coils.');
      }),
      option('Push on', 'No delay · Mira morale −14', 'Retune refused', 'The coils keep their sour note. Mira says nothing.',
        (s) => adjustCrewMorale(s, 'engineer', -14, 'Still sore about the coils.')),
    ],
  },
  {
    id: 'spore-culture', crew: 'xeno', title: 'Stowaway spores', when: (s) => s.surfaceFinds > 0,
    text: 'Ilse found spores on the rover wheels and wants to culture them in the galley.',
    options: [
      option('Culture them', '+22 data · new life record · Teo morale −10', 'Spores cultured', 'The spores bloom violet under the galley lamps.', (s) => {
        s.data += 22;
        recordJournalEntry(s, 'life', 'life-wheel-spores', {
          title: 'Wheel Spores', subtitle: 'Cultured aboard the Lantern', art: { kind: 'species', type: 'spore', hue: 280 },
          detail: 'Violet spores that ride rover treads between worlds. They bloom only under warm light.',
        });
        adjustCrewMorale(s, 'medic', -10, 'Worried about the galley spores.');
        adjustCrewMorale(s, 'xeno', 8, 'Delighted with the spore culture.');
      }),
      option('Vent the samples', 'Safe galley · Ilse morale −14', 'Spores vented', 'The airlock flashes violet. Ilse goes quiet.',
        (s) => adjustCrewMorale(s, 'xeno', -14, 'Mourning the vented spores.')),
    ],
  },
  {
    id: 'letters-home', crew: 'medic', title: 'Letters home',
    text: 'Teo asks for relay bandwidth so everyone can send a letter home before the deep jumps.',
    options: [
      option('Send the letters', '−10 data · whole crew morale +10', 'Letters sent', 'Four letters ride the relay home. The cabin is warmer tonight.', (s) => {
        s.data = Math.max(0, s.data - 10);
        adjustCrewMorale(s, 'all', 10, 'Wrote home.');
      }),
      option('Keep the bandwidth', 'Keep the data · crew morale −6', 'Relay kept clear', 'The letters stay in a drawer. Nobody mentions it.',
        (s) => adjustCrewMorale(s, 'all', -6, 'Wishes the letters had gone.')),
    ],
  },
  {
    id: 'pilot-hunch', crew: 'pilot', title: "A pilot's hunch",
    text: 'Rook sees a pattern in the drift charts: quiet corridors linking the systems ahead.',
    options: [
      option('Trust Rook', 'Chart every neighbouring system · Rook morale +8', 'Corridors charted', 'Rook was right. The neighbours appear on the chart.', (s) => {
        for (const edge of s.systems[s.system].edges) {
          s.systems[edge.to].known = 2;
          for (const far of s.systems[edge.to].edges) s.systems[far.to].known = Math.max(1, s.systems[far.to].known);
        }
        adjustCrewMorale(s, 'pilot', 8, 'Vindicated by the corridors.');
      }),
      option('Stick to the charts', '+6 data from careful logs · Rook morale −8', 'Charts followed', 'Careful logs add a little data. Rook sulks.', (s) => {
        s.data += 6;
        adjustCrewMorale(s, 'pilot', -8, 'Thinks the hunch was right.');
      }),
    ],
  },
  {
    id: 'signal-dreams', crew: 'xeno', title: 'Signal dreams',
    text: 'Three of the crew dreamt the same tone last night. Ilse thinks the signal leaks through the hull.',
    options: [
      option('Record the dreams', '+15 data · new signal record · crew morale −4', 'Dreams recorded', 'The transcripts share a rhythm with the fragments.', (s) => {
        s.data += 15;
        recordJournalEntry(s, 'signals', 'signal-dreams', {
          title: 'The Shared Dream', subtitle: 'Recorded by the crew', art: { kind: 'signal', rings: 3 },
          detail: 'Three sleepers hummed the same falling tone. Its rhythm matches the signal fragments.',
        });
        adjustCrewMorale(s, 'all', -4, 'Sleeping badly.');
      }),
      option('Shield the cabins', '−3 fuel for shielding · crew morale +6', 'Cabins shielded', 'The dreams stop. Everyone sleeps through.', (s) => {
        s.fuel = Math.max(0, s.fuel - 3);
        adjustCrewMorale(s, 'all', 6, 'Rested.');
      }),
    ],
  },
];
