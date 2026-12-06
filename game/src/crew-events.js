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
    id: 'drive-retune', crew: 'engineer', title: 'DRIVE RETUNE',
    text: 'Mira wants a day in the engine bay. She swears the jump coils are singing off-key.',
    options: [
      option('GIVE HER THE DAY', '+1 day  /  next 2 jumps cost 4 less fuel', 'DRIVE RETUNED', 'Mira rebalanced the coils. The next two jumps run lean.', (s) => {
        s.days += 1;
        s.retunedJumps = 2;
        adjustCrewMorale(s, 'engineer', 10, 'Proud of the retuned coils.');
      }),
      option('PUSH ON', 'No delay  /  Mira morale −14', 'RETUNE DENIED', 'The coils keep their sour note. Mira is not pleased.',
        (s) => adjustCrewMorale(s, 'engineer', -14, 'Still annoyed about the coils.')),
    ],
  },
  {
    id: 'spore-culture', crew: 'xeno', title: 'STOWAWAY SPORES', when: (s) => s.surfaceFinds > 0,
    text: 'Ilse found spores clinging to the rover wheels and wants to culture them in the galley.',
    options: [
      option('CULTURE THEM', '+22 data  /  new life record  /  Teo morale −10', 'SPORES CULTURED', 'The spores bloom violet under the galley lamps.', (s) => {
        s.data += 22;
        recordJournalEntry(s, 'life', 'life-wheel-spores', {
          title: 'Wheel Spores', subtitle: 'Cultured aboard the Lantern', art: { kind: 'species', type: 'spore', hue: 280 },
          detail: 'Violet spores that ride rover treads between worlds. They bloom only under warm light.',
        });
        adjustCrewMorale(s, 'medic', -10, 'Worried about the galley spores.');
        adjustCrewMorale(s, 'xeno', 8, 'Delighted with the spore culture.');
      }),
      option('VENT THE SAMPLES', 'Safe galley  /  Ilse morale −14', 'SPORES VENTED', 'The airlock flashes violet. Ilse goes quiet.',
        (s) => adjustCrewMorale(s, 'xeno', -14, 'Mourning the vented spores.')),
    ],
  },
  {
    id: 'letters-home', crew: 'medic', title: 'LETTERS HOME',
    text: 'Teo asks to spend relay bandwidth so everyone can send a letter home before the deep jumps.',
    options: [
      option('SEND THE LETTERS', '−10 data  /  whole crew morale +10', 'LETTERS SENT', 'Four letters ride the relay home. The cabin is warmer tonight.', (s) => {
        s.data = Math.max(0, s.data - 10);
        adjustCrewMorale(s, 'all', 10, 'Wrote home.');
      }),
      option('KEEP THE BANDWIDTH', 'Keep data  /  whole crew morale −6', 'RELAY KEPT CLEAR', 'The letters stay in a drawer. Nobody mentions it.',
        (s) => adjustCrewMorale(s, 'all', -6, 'Wishes the letters had gone.')),
    ],
  },
  {
    id: 'pilot-hunch', crew: 'pilot', title: "A PILOT'S HUNCH",
    text: 'Rook sees a pattern in the drift charts: quiet corridors linking the systems ahead.',
    options: [
      option('TRUST ROOK', 'Chart every neighbouring system  /  Rook morale +8', 'CORRIDORS CHARTED', 'Rook was right. Neighbouring systems appear on the chart.', (s) => {
        for (const edge of s.systems[s.system].edges) {
          s.systems[edge.to].known = 2;
          for (const far of s.systems[edge.to].edges) s.systems[far.to].known = Math.max(1, s.systems[far.to].known);
        }
        adjustCrewMorale(s, 'pilot', 8, 'Vindicated by the corridors.');
      }),
      option('STICK TO THE CHARTS', '+6 data from careful logs  /  Rook morale −8', 'CHARTS FOLLOWED', 'Careful logs add a little data. Rook sulks.', (s) => {
        s.data += 6;
        adjustCrewMorale(s, 'pilot', -8, 'Thinks the hunch was right.');
      }),
    ],
  },
  {
    id: 'signal-dreams', crew: 'xeno', title: 'SIGNAL DREAMS',
    text: 'Three of the crew dreamt the same tone last night. Ilse thinks the signal leaks through the hull.',
    options: [
      option('RECORD THE DREAMS', '+15 data  /  new signal record  /  crew morale −4', 'DREAMS RECORDED', 'The transcripts share a rhythm with the fragments.', (s) => {
        s.data += 15;
        recordJournalEntry(s, 'signals', 'signal-dreams', {
          title: 'The Shared Dream', subtitle: 'Recorded by the crew', art: { kind: 'signal', rings: 3 },
          detail: 'Three sleepers hummed the same falling tone. Its rhythm matches the signal fragments.',
        });
        adjustCrewMorale(s, 'all', -4, 'Sleeping badly.');
      }),
      option('SHIELD THE CABINS', '−3 fuel for shielding  /  crew morale +6', 'CABINS SHIELDED', 'The dreams stop. Everyone sleeps through the night.', (s) => {
        s.fuel = Math.max(0, s.fuel - 3);
        adjustCrewMorale(s, 'all', 6, 'Rested.');
      }),
    ],
  },
];
