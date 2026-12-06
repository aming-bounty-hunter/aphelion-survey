// Crew dilemmas raised after jumps: each asks the captain to trade time, fuel or data for morale.
import { addLog } from './log.js';
import { adjustCrewMorale } from './crew.js';
import { recordJournalEntry } from './journal.js';

export function rollCrewEvent(s) {
  if (!s.crew || s.jumps % 2 !== 1) return false;
  const seen = s.eventsSeen || (s.eventsSeen = []);
  const order = shuffledDeck(s.seed);
  const next = order.find((event) => !seen.includes(event.id) && (!event.when || event.when(s)));
  if (!next) return false;
  seen.push(next.id);
  s.crewEvent = next.id;
  s.mode = 'crew';
  return true;
}

export function activeCrewEvent(s) {
  return CREW_EVENTS.find((event) => event.id === s.crewEvent) || null;
}

export function resolveCrewEvent(s, choice) {
  const event = activeCrewEvent(s);
  if (!event) {
    s.mode = 'flight';
    return false;
  }
  const option = event.options[choice - 1];
  if (!option) return false;
  option.apply(s);
  addLog(s, option.logTitle, option.result, 'CREW');
  s.crewEvent = null;
  s.mode = 'flight';
  return true;
}

function shuffledDeck(seed) {
  const deck = CREW_EVENTS.slice();
  let n = (seed * 2654435761) >>> 0;
  for (let i = deck.length - 1; i > 0; i--) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const j = n % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function chartNeighbours(s) {
  let charted = 0;
  for (const edge of s.systems[s.system].edges) {
    const near = s.systems[edge.to];
    if (near.known < 2) charted++;
    near.known = 2;
    for (const far of near.edges) s.systems[far.to].known = Math.max(1, s.systems[far.to].known);
  }
  return charted;
}

export const CREW_EVENTS = [
  {
    id: 'drive-retune',
    crew: 'engineer',
    title: 'DRIVE RETUNE',
    text: 'Mira wants a day in the engine bay. She swears the jump coils are singing off-key.',
    options: [
      {
        label: 'GIVE HER THE DAY',
        detail: '+1 day  /  next 2 jumps cost 4 less fuel',
        logTitle: 'DRIVE RETUNED',
        result: 'Mira rebalanced the coils. The next two jumps run lean.',
        apply(s) {
          s.days += 1;
          s.retunedJumps = 2;
          adjustCrewMorale(s, 'engineer', 10, 'Proud of the retuned coils.');
        },
      },
      {
        label: 'PUSH ON',
        detail: 'No delay  /  Mira morale −14',
        logTitle: 'RETUNE DENIED',
        result: 'The coils keep their sour note. Mira is not pleased.',
        apply(s) {
          adjustCrewMorale(s, 'engineer', -14, 'Still annoyed about the coils.');
        },
      },
    ],
  },
  {
    id: 'spore-culture',
    crew: 'xeno',
    title: 'STOWAWAY SPORES',
    text: 'Ilse found spores clinging to the rover wheels and wants to culture them in the galley.',
    when: (s) => (s.surfaceFinds || 0) > 0,
    options: [
      {
        label: 'CULTURE THEM',
        detail: '+22 data  /  new life record  /  Teo morale −10',
        logTitle: 'SPORES CULTURED',
        result: 'The spores bloom violet under the galley lamps.',
        apply(s) {
          s.data += 22;
          recordJournalEntry(s, 'life', 'life-wheel-spores', {
            title: 'Wheel Spores',
            subtitle: 'Cultured aboard the Lantern',
            detail: 'Violet spores that ride rover treads between worlds. They bloom only under warm light.',
            art: { kind: 'species', type: 'spore', hue: 280 },
          });
          adjustCrewMorale(s, 'medic', -10, 'Worried about the galley spores.');
          adjustCrewMorale(s, 'xeno', 8, 'Delighted with the spore culture.');
        },
      },
      {
        label: 'VENT THE SAMPLES',
        detail: 'Safe galley  /  Ilse morale −14',
        logTitle: 'SPORES VENTED',
        result: 'The airlock flashes violet for a moment. Ilse goes quiet.',
        apply(s) {
          adjustCrewMorale(s, 'xeno', -14, 'Mourning the vented spores.');
        },
      },
    ],
  },
  {
    id: 'letters-home',
    crew: 'medic',
    title: 'LETTERS HOME',
    text: 'Teo asks to spend relay bandwidth so everyone can send a letter home before the deep jumps.',
    options: [
      {
        label: 'SEND THE LETTERS',
        detail: '−10 data  /  whole crew morale +10',
        logTitle: 'LETTERS SENT',
        result: 'Four letters ride the relay home. The cabin is warmer tonight.',
        apply(s) {
          s.data = Math.max(0, s.data - 10);
          adjustCrewMorale(s, 'all', 10, 'Wrote home.');
        },
      },
      {
        label: 'KEEP THE BANDWIDTH',
        detail: 'Keep data  /  whole crew morale −6',
        logTitle: 'RELAY KEPT CLEAR',
        result: 'The letters stay in a drawer. Nobody mentions it.',
        apply(s) {
          adjustCrewMorale(s, 'all', -6, 'Wishes the letters had gone.');
        },
      },
    ],
  },
  {
    id: 'pilot-hunch',
    crew: 'pilot',
    title: "A PILOT'S HUNCH",
    text: 'Rook sees a pattern in the drift charts: quiet corridors linking the systems ahead.',
    options: [
      {
        label: 'TRUST ROOK',
        detail: 'Chart every neighbouring system  /  Rook morale +8',
        logTitle: 'CORRIDORS CHARTED',
        result: 'Rook was right. Neighbouring systems appear on the chart.',
        apply(s) {
          chartNeighbours(s);
          adjustCrewMorale(s, 'pilot', 8, 'Vindicated by the corridors.');
        },
      },
      {
        label: 'STICK TO THE CHARTS',
        detail: '+6 data from careful logs  /  Rook morale −8',
        logTitle: 'CHARTS FOLLOWED',
        result: 'Careful logs add a little data. Rook sulks at the helm.',
        apply(s) {
          s.data += 6;
          adjustCrewMorale(s, 'pilot', -8, 'Thinks the hunch was right.');
        },
      },
    ],
  },
  {
    id: 'microfracture',
    crew: 'engineer',
    title: 'MICROFRACTURE',
    text: 'A hairline fracture is creeping across the cargo bay. Mira can patch it from outside.',
    options: [
      {
        label: 'SPACEWALK PATCH',
        detail: '+half a day  /  hull +8  /  Mira morale +6',
        logTitle: 'FRACTURE PATCHED',
        result: 'Mira walked the hull and sealed the crack by starlight.',
        apply(s) {
          s.days += 0.5;
          s.hull = Math.min(100, s.hull + 8);
          adjustCrewMorale(s, 'engineer', 6, 'Enjoyed the spacewalk.');
        },
      },
      {
        label: 'SEAL THE BAY',
        detail: 'Lose 6 minerals  /  Mira morale −6',
        logTitle: 'CARGO BAY SEALED',
        result: 'Six minerals vent with the bay air. The hull holds.',
        apply(s) {
          s.cargo = Math.max(0, s.cargo - 6);
          adjustCrewMorale(s, 'engineer', -6, 'Hates losing cargo.');
        },
      },
    ],
  },
  {
    id: 'signal-dreams',
    crew: 'xeno',
    title: 'SIGNAL DREAMS',
    text: 'Three of the crew dreamt the same tone last night. Ilse thinks the signal leaks through the hull.',
    options: [
      {
        label: 'RECORD THE DREAMS',
        detail: '+15 data  /  new signal record  /  crew morale −4',
        logTitle: 'DREAMS RECORDED',
        result: 'The transcripts share a rhythm with the fragments.',
        apply(s) {
          s.data += 15;
          recordJournalEntry(s, 'signals', 'signal-dreams', {
            title: 'The Shared Dream',
            subtitle: 'Recorded by the crew',
            detail: 'Three sleepers hummed the same falling tone. Its rhythm matches the signal fragments.',
            art: { kind: 'signal', rings: 3 },
          });
          adjustCrewMorale(s, 'all', -4, 'Sleeping badly.');
        },
      },
      {
        label: 'SHIELD THE CABINS',
        detail: '−3 fuel for shielding  /  crew morale +6',
        logTitle: 'CABINS SHIELDED',
        result: 'The dreams stop. Everyone sleeps through the night.',
        apply(s) {
          s.fuel = Math.max(0, s.fuel - 3);
          adjustCrewMorale(s, 'all', 6, 'Rested.');
        },
      },
    ],
  },
];
