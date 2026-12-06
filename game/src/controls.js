// Player controls: routes each key, click and wheel turn to the action of the current screen.
import { act, createWorld } from './world.js';
import { zoomFlightView, worldToScreen } from './camera.js';
import { JOURNAL_CATEGORIES, journalEntries } from './journal.js';
import { ROVER_SCREEN_X } from './surface-environment.js';

export function handleKeyPress(session, code) {
  const s = session.world;
  session.audio.init();
  if (code === 'KeyN') {
    s.muted = session.audio.toggle();
    return;
  }
  if (s.mode === 'title') {
    if (code === 'Enter' || code === 'Space') beginExpedition(session);
    return;
  }
  const handler = MODE_KEYS[s.mode];
  if (handler) handler(session, code);
}

export function handlePointer(session, x, y, clicks) {
  const s = session.world;
  session.audio.init();
  if (s.mode === 'title') {
    beginExpedition(session);
    return;
  }
  const spot = hotspotAt(s, x, y);
  if (spot) {
    runHotspot(session, spot, clicks);
    return;
  }
  if (s.mode === 'map') pickChartSystem(session, x, y, clicks);
  else if (s.mode === 'surface' && s.rover) s.rover.driveTo = s.rover.x + x - ROVER_SCREEN_X;
  else if (s.mode === 'flight') pickFlightContact(s, x, y, clicks);
}

export function handleWheel(session, delta) {
  const s = session.world;
  if (s.mode === 'flight') zoomFlightView(s, delta > 0 ? 0.9 : 1.1);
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
  const spots = s.hotspots || [];
  for (let i = spots.length - 1; i >= 0; i--) {
    const h = spots[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function runHotspot(session, spot, clicks) {
  const s = session.world;
  session.audio.cue('click');
  if (spot.action === 'journalTab') {
    s.journalTab = spot.arg;
    s.journalIndex = 0;
  } else if (spot.action === 'journalEntry') {
    s.journalIndex = spot.arg;
  } else if (spot.action === 'chartSystem') {
    s.selected = spot.arg;
    if (clicks > 1) jumpToSelected(session);
  } else {
    const result = act(s, spot.action, spot.arg);
    if (spot.action === 'jump' && result) session.audio.cue('jump');
  }
}

function pickChartSystem(session, x, y, clicks) {
  const s = session.world;
  let closest = null;
  let best = 48;
  for (const sys of s.systems) {
    const d = Math.hypot(sys.x - x, sys.y - y);
    if (d < best) {
      best = d;
      closest = sys;
    }
  }
  if (!closest) return;
  s.selected = closest.id;
  if (clicks > 1) jumpToSelected(session);
}

function pickFlightContact(s, x, y, clicks) {
  const sys = s.systems[s.system];
  let closest = null;
  let best = 50;
  for (const p of [...sys.planets, ...sys.contacts]) {
    const at = worldToScreen(s, p.x, p.y);
    const d = Math.max(0, Math.hypot(at.x - x, at.y - y) - (p.r || 0) * s.zoom);
    if (d < best) {
      best = d;
      closest = p;
    }
  }
  if (!closest) return;
  s.target = closest;
  if (clicks > 1) s.autopilot = true;
}

function jumpToSelected(session) {
  if (act(session.world, 'jump', session.world.selected)) session.audio.cue('jump');
}

function cycleLinkedSystem(s, step) {
  const links = s.systems[s.system].edges.map((e) => e.to);
  const index = links.indexOf(s.selected);
  s.selected = links[(index + step + links.length) % links.length];
}

function defaultChartSelection(s) {
  const edges = s.systems[s.system].edges;
  const fresh = edges.find((e) => !s.systems[e.to].visited);
  return (fresh || edges[0]).to;
}

function moveJournalCursor(s, tabStep, entryStep) {
  if (tabStep) {
    s.journalTab = (s.journalTab + tabStep + JOURNAL_CATEGORIES.length) % JOURNAL_CATEGORIES.length;
    s.journalIndex = 0;
  }
  if (entryStep) {
    const count = journalEntries(s, JOURNAL_CATEGORIES[s.journalTab].id).length;
    if (count) s.journalIndex = (s.journalIndex + entryStep + count) % count;
  }
}

function pauseFrom(s, mode) {
  s.pausedFrom = s.mode;
  s.mode = mode;
}

const DIGITS = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4, Digit5: 5, Digit6: 6, Digit7: 7, Digit8: 8, Digit9: 9, Digit0: 10 };

const MODE_KEYS = {
  flight(session, code) {
    const s = session.world;
    if (code === 'Space' && act(s, 'scan')) session.audio.cue('scan');
    if (code === 'KeyE') act(s, 'interact');
    if (code === 'KeyM') {
      s.selected = defaultChartSelection(s);
      act(s, 'map');
    }
    if (code === 'KeyJ') act(s, 'journal');
    if (code === 'KeyF') act(s, 'station');
    if (code === 'KeyC') act(s, 'refine');
    if (code === 'KeyT') s.mouseSteer = !s.mouseSteer;
    if (code === 'KeyQ' && s.target) s.autopilot = !s.autopilot;
    if (code === 'KeyK') s.showHints = !s.showHints;
    if (code === 'Equal' || code === 'NumpadAdd') zoomFlightView(s, 1.15);
    if (code === 'Minus' || code === 'NumpadSubtract') zoomFlightView(s, 1 / 1.15);
    if (code === 'KeyH' || code === 'Tab') pauseFrom(s, 'help');
    if (code === 'KeyP' || code === 'Escape') pauseFrom(s, 'paused');
  },
  surface(session, code) {
    const s = session.world;
    if (code === 'KeyQ' && act(s, 'drone')) session.audio.cue('drone');
    if (code === 'KeyJ') act(s, 'journal');
    if (code === 'KeyH' || code === 'Tab') pauseFrom(s, 'help');
    if (code === 'KeyP' || code === 'Escape') pauseFrom(s, 'paused');
  },
  map(session, code) {
    const s = session.world;
    if (code === 'KeyM' || code === 'Escape') act(s, 'map');
    if (code === 'Enter') jumpToSelected(session);
    if (code === 'ArrowRight' || code === 'ArrowDown') cycleLinkedSystem(s, 1);
    if (code === 'ArrowLeft' || code === 'ArrowUp') cycleLinkedSystem(s, -1);
    if (code === 'KeyJ') act(s, 'journal');
  },
  journal(session, code) {
    const s = session.world;
    if (code === 'KeyJ' || code === 'Escape') act(s, 'journal');
    if (code === 'ArrowRight' || code === 'KeyD') moveJournalCursor(s, 1, 0);
    if (code === 'ArrowLeft' || code === 'KeyA') moveJournalCursor(s, -1, 0);
    if (code === 'ArrowDown' || code === 'KeyS') moveJournalCursor(s, 0, 1);
    if (code === 'ArrowUp' || code === 'KeyW') moveJournalCursor(s, 0, -1);
    const n = DIGITS[code];
    if (n && n <= JOURNAL_CATEGORIES.length) {
      s.journalTab = n - 1;
      s.journalIndex = 0;
    }
  },
  station(session, code) {
    const s = session.world;
    const n = DIGITS[code];
    if (n === 1) act(s, 'service', 'refuel');
    if (n === 2) act(s, 'service', 'repair');
    if (n >= 3 && n <= 7) act(s, 'upgrade', n - 3);
    if (n >= 8) act(s, 'contract', n - 8);
    if (code === 'Escape' || code === 'KeyF') s.mode = 'flight';
  },
  anomaly(session, code) {
    const n = DIGITS[code];
    if ((n === 1 || n === 2) && act(session.world, 'choice', n)) session.audio.cue('anomaly');
  },
  crew(session, code) {
    const n = DIGITS[code];
    if (n === 1 || n === 2) act(session.world, 'crewChoice', n);
  },
  help(session, code) {
    const s = session.world;
    if (code === 'KeyH' || code === 'Tab' || code === 'Escape' || code === 'Enter') s.mode = s.pausedFrom || 'flight';
  },
  paused(session, code) {
    const s = session.world;
    if (code === 'KeyP' || code === 'Escape') s.mode = s.pausedFrom || 'flight';
    if (code === 'KeyR') restartExpedition(session);
  },
  win(session, code) {
    if (code === 'KeyR' || code === 'Enter') restartExpedition(session);
    if (code === 'KeyJ') {
      session.world.journalReturn = 'win';
      session.world.mode = 'journal';
    }
  },
  stranded(session, code) {
    if (code === 'KeyR' || code === 'Enter') restartExpedition(session);
  },
};
