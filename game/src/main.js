// Boots the expedition, wires input and sound, and paints whichever screen the voyage is on.
import { createWorld, stepWorld } from './world.js';
import { drawSpace } from './render-space.js';
import { drawHud, drawBanner } from './render-hud.js';
import { drawSurface } from './render-surface.js';
import { drawMap } from './render-map.js';
import { renderExpeditionJournal } from './render-journal.js';
import { renderStationServices } from './render-station.js';
import { renderTitleScreen, renderChoiceDialog, renderEndingScreen, renderPauseCard } from './render-screens.js';
import { drawSurveyCard } from './survey-card.js';
import { drawTutorialPrompt } from './tutorial.js';
import { handleKeyPress, handlePointer, handleWheel } from './controls.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { worldToScreen } from './camera.js';
import { stageShot } from './screenshot-scenes.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');
const session = { world: createWorld(Number(params.get('seed')) || 1), audio: createAudio() };
let previous = performance.now();
let frames = 0;

const keys = attachInput(canvas, {
  key: (code) => handleKeyPress(session, code),
  pointer: (x, y, clicks) => handlePointer(session, x, y, clicks),
  wheel: (delta) => handleWheel(session, delta),
  move: (x, y) => {
    session.world.pointer = { x, y };
  },
});

if (shotScene) stageShot(session.world, shotScene);

function drawFlightLayers(c, s) {
  drawSpace(c, s);
  drawHud(c, s);
}

function drawScreen(c, s, time) {
  s.hotspots = [];
  const mode = s.mode === 'help' || s.mode === 'paused' ? s.pausedFrom || 'flight' : s.mode;
  if (mode === 'title') renderTitleScreen(c, s, time);
  else if (mode === 'surface') drawSurface(c, s);
  else if (mode === 'map') drawMap(c, s);
  else if (mode === 'journal') renderExpeditionJournal(c, s);
  else {
    drawFlightLayers(c, s);
    if (mode === 'station') renderStationServices(c, s);
    else if (mode === 'anomaly' || mode === 'crew') renderChoiceDialog(c, s);
    else if (mode === 'win' || mode === 'stranded') renderEndingScreen(c, s);
    else {
      if (s.surveyCardTime > 0) drawSurveyCard(c, s, s.target);
      drawBanner(c, s);
      drawTutorialPrompt(c, s);
    }
  }
  if (s.mode === 'help' || s.mode === 'paused') renderPauseCard(c, s);
}

function frame(now) {
  const dt = Math.min(0.05, (now - previous) / 1000);
  previous = now;
  const s = session.world;
  if (!shotScene) stepWorld(s, keys, dt);
  session.audio.update(s, keys);
  drawScreen(ctx, s, shotScene ? 4.2 : now / 1000);
  frames++;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Read-only views for the automated playtest and screenshot tools.
window.surveyScreenOf = (x, y) => worldToScreen(session.world, x, y);
window.surveyState = () => {
  const s = session.world;
  return {
    mode: s.mode,
    seed: s.seed,
    system: s.system,
    fuel: s.fuel,
    maxFuel: s.maxFuel,
    hull: s.hull,
    data: s.data,
    cargo: s.cargo,
    fragments: s.fragments,
    days: s.days,
    jumps: s.jumps,
    ship: { ...s.ship },
    camera: { ...s.camera },
    target: s.target?.name,
    zoom: s.zoom,
    autopilot: s.autopilot,
    rover: s.rover ? { ...s.rover, dust: undefined, drone: s.rover.drone ? { ...s.rover.drone } : null } : null,
    surface: s.surface ? { planet: s.surface.planet.name, sites: s.surface.sites } : null,
    labelBoxes: s.labelBoxes || [],
    crew: s.crew.map((m) => ({ id: m.id, morale: m.morale })),
    crewEvent: s.crewEvent,
    contracts: {
      offers: s.contracts.offers,
      active: s.contracts.active.map((c) => c.id),
      done: s.contracts.done.map((c) => c.id),
    },
    journal: s.journal.entries.map((e) => ({ key: e.key, category: e.category, title: e.title })),
    bearings: s.bearings.length,
    originFixed: s.originFixed,
    vault: { ...s.vault },
    flare: s.flare ? { ...s.flare } : null,
    hotspots: s.hotspots || [],
    systems: s.systems.map((sys) => ({
      id: sys.id,
      name: sys.name,
      type: sys.type,
      x: sys.x,
      y: sys.y,
      known: sys.known,
      visited: sys.visited,
      edges: sys.edges,
      fragment: sys.fragment,
      fragmentFound: sys.fragmentFound,
      scanLevel: sys.scanLevel,
      contacts: sys.contacts,
      planets: sys.planets.map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, r: p.r, level: p.level })),
    })),
    log: s.log,
    frames,
  };
};
