// Boots the expedition once the two typefaces are ready, wires input and sound, and paints the current screen.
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

function paintActiveScreen(c, s, time) {
  s.hotspots = [];
  const mode = s.mode === 'help' || s.mode === 'paused' ? s.pausedFrom || 'flight' : s.mode;
  if (mode === 'title') renderTitleScreen(c, s, time);
  else if (mode === 'surface') drawSurface(c, s);
  else if (mode === 'map') drawMap(c, s);
  else if (mode === 'journal') renderExpeditionJournal(c, s);
  else {
    drawSpace(c, s);
    drawHud(c, s);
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

function runFrame(now) {
  const s = session.world;
  if (!shotScene) stepWorld(s, keys, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  session.audio.update(s);
  paintActiveScreen(ctx, s, shotScene ? 4.2 : now / 1000);
  frames++;
  requestAnimationFrame(runFrame);
}

// Canvas text needs the faces loaded first, or the first frames and every measurement would use a fallback.
await Promise.all(['48px "Instrument Serif"', 'italic 48px "Instrument Serif"', '600 16px "IBM Plex Mono"']
  .map((face) => document.fonts.load(face)));

const ctx = document.querySelector('#game').getContext('2d');
const params = new URLSearchParams(location.search);
const shotScene = params.get('shot');
const session = { world: createWorld(Number(params.get('seed')) || 1), audio: createAudio() };
let previous = performance.now();
let frames = 0;
const keys = attachInput(ctx.canvas, {
  key: (code) => handleKeyPress(session, code),
  pointer: (x, y, clicks) => handlePointer(session, x, y, clicks),
  wheel: (delta) => handleWheel(session, delta),
  move: (x, y) => {
    session.world.pointer = { x, y };
  },
});
if (shotScene) stageShot(session.world, shotScene);
requestAnimationFrame(runFrame);

// Read-only hooks for the automated playtest and screenshot tools (they project what they need).
window.surveyWorld = () => ({ world: session.world, frames });
window.surveyScreenOf = (x, y) => worldToScreen(session.world, x, y);
