// Player controls: routes each key, click and wheel turn to the action of the current screen.
import { act, createWorld } from './world.js';
import { zoomFlightView, worldToScreen } from './camera.js';
import { JOURNAL_CATEGORIES, journalEntries } from './journal.js';
import { ROVER_SCREEN_X } from './surface-environment.js';

// Single-key commands per screen, as [action, argument] pairs handed to act().
const KEY_ACTIONS = {
  flight: { Space: ['scan'], KeyE: ['interact'], KeyJ: ['journal'], KeyF: ['station'], KeyC: ['refine'] },
  surface: { KeyQ: ['drone'], KeyJ: ['journal'] },
  map: { KeyM: ['map'], Escape: ['map'], KeyJ: ['journal'] },
  journal: { KeyJ: ['journal'], Escape: ['journal'] },
  station: { Digit1: ['service', 'refuel'], Digit2: ['service', 'repair'], Digit3: ['upgrade', 0], Digit4: ['upgrade', 1],
    Digit5: ['upgrade', 2], Digit6: ['upgrade', 3], Digit7: ['upgrade', 4], Digit8: ['contract', 0], Digit9: ['contract', 1], Digit0: ['contract', 2] },
  anomaly: { Digit1: ['choice', 1], Digit2: ['choice', 2] },
  crew: { Digit1: ['crewChoice', 1], Digit2: ['crewChoice', 2] },
};
const CUES = { scan: 'scan', drone: 'drone', choice: 'anomaly', jump: 'jump' };

export function handleKeyPress(session, code) {
  const s = session.world;
  session.audio.init();
  if (code === 'KeyN') s.muted = session.audio.toggle();
  else if (s.mode === 'title') {
    if (code === 'Enter' || code === 'Space') beginExpedition(session);
  } else if ((KEY_ACTIONS[s.mode] || {})[code]) {
    const [action, arg] = KEY_ACTIONS[s.mode][code];
    if (act(s, action, arg) && CUES[action]) session.audio.cue(CUES[action]);
  } else if (SCREEN_KEYS[s.mode]) SCREEN_KEYS[s.mode](session, code, s);
}

export function handlePointer(session, x, y, clicks) {
  const s = session.world;
  session.audio.init();
  if (s.mode === 'title') return beginExpedition(session);
  const spot = hotspotAt(s, x, y);
  if (spot) return runHotspot(session, spot, clicks);
  if (s.mode === 'map') {
    const near = s.systems.find((sys) => Math.hypot(sys.x - x, sys.y - y) < 48);
    if (near) runHotspot(session, { action: 'chartSystem', arg: near.id }, clicks);
  } else if (s.mode === 'surface') s.rover.driveTo = s.rover.x + x - ROVER_SCREEN_X;
  else if (s.mode === 'flight') pickFlightContact(s, x, y, clicks);
}

export function handleWheel(session, delta) {
  if (session.world.mode === 'flight') zoomFlightView(session.world, delta > 0 ? 0.9 : 1.1);
}

export function beginExpedition(session) {
  session.world.mode = 'flight';
  session.audio.cue('launch');
}

export function restartExpedition(session) {
  session.world = createWorld(session.world.seed);
  session.world.mode = 'flight';
}

// Renderers register clickable rectangles each frame; the newest one on top wins.
export function hotspotAt(s, x, y) {
  return (s.hotspots || []).slice().reverse().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) || null;
}

function runHotspot(session, spot, clicks) {
  const s = session.world;
  session.audio.cue('click');
  if (spot.action === 'journalTab') {
    s.journalTab = spot.arg;
    s.journalIndex = 0;
  } else if (spot.action === 'journalEntry') s.journalIndex = spot.arg;
  else if (spot.action === 'chartSystem') {
    s.selected = spot.arg;
    if (clicks > 1 && act(s, 'jump', s.selected)) session.audio.cue('jump');
  } else if (act(s, spot.action, spot.arg) && CUES[spot.action]) session.audio.cue(CUES[spot.action]);
}

function pickFlightContact(s, x, y, clicks) {
  let closest = null;
  let best = 50;
  for (const p of [...s.systems[s.system].planets, ...s.systems[s.system].contacts]) {
    const at = worldToScreen(s, p.x, p.y);
    const d = Math.max(0, Math.hypot(at.x - x, at.y - y) - (p.r || 0) * s.zoom);
    if (d < best) [closest, best] = [p, d];
  }
  if (!closest) return;
  s.target = closest;
  if (clicks > 1) s.autopilot = true;
}

function pauseFrom(s, mode) {
  s.pausedFrom = s.mode;
  s.mode = mode;
}

const SCREEN_KEYS = {
  flight(session, code, s) {
    if (code === 'KeyM') {
      const edges = s.systems[s.system].edges;
      s.selected = (edges.find((e) => !s.systems[e.to].visited) || edges[0]).to;
      act(s, 'map');
    }
    if (code === 'KeyT') s.mouseSteer = !s.mouseSteer;
    if (code === 'KeyQ' && s.target) s.autopilot = !s.autopilot;
    if (code === 'KeyK') s.showHints = !s.showHints;
    if (code === 'Equal' || code === 'NumpadAdd') zoomFlightView(s, 1.15);
    if (code === 'Minus' || code === 'NumpadSubtract') zoomFlightView(s, 1 / 1.15);
    SCREEN_KEYS.surface(session, code, s);
  },
  surface(session, code, s) {
    if (code === 'KeyH' || code === 'Tab') pauseFrom(s, 'help');
    if (code === 'KeyP' || code === 'Escape') pauseFrom(s, 'paused');
  },
  map(session, code, s) {
    const links = s.systems[s.system].edges.map((e) => e.to);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[code];
    if (step) s.selected = links[(links.indexOf(s.selected) + step + links.length) % links.length];
    if (code === 'Enter' && act(s, 'jump', s.selected)) session.audio.cue('jump');
  },
  journal(session, code, s) {
    const tab = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 }[code];
    const entry = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1 }[code];
    const digit = Number(code.replace('Digit', ''));
    if (tab || (digit >= 1 && digit <= JOURNAL_CATEGORIES.length)) {
      s.journalTab = tab ? (s.journalTab + tab + JOURNAL_CATEGORIES.length) % JOURNAL_CATEGORIES.length : digit - 1;
      s.journalIndex = 0;
    }
    const count = journalEntries(s, JOURNAL_CATEGORIES[s.journalTab].id).length;
    if (entry && count) s.journalIndex = (s.journalIndex + entry + count) % count;
  },
  station(session, code, s) {
    if (code === 'Escape' || code === 'KeyF') s.mode = 'flight';
  },
  help(session, code, s) {
    if (['KeyH', 'Tab', 'Escape', 'Enter'].includes(code)) s.mode = s.pausedFrom || 'flight';
  },
  paused(session, code, s) {
    if (code === 'KeyP' || code === 'Escape') s.mode = s.pausedFrom || 'flight';
    if (code === 'KeyR') restartExpedition(session);
  },
  win(session, code, s) {
    if (code === 'KeyR' || code === 'Enter') restartExpedition(session);
    if (code === 'KeyJ') {
      s.journalReturn = 'win';
      s.mode = 'journal';
    }
  },
  stranded(session, code) {
    if (code === 'KeyR' || code === 'Enter') restartExpedition(session);
  },
};
