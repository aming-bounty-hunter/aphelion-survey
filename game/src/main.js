// Boots the expedition once the two typefaces are ready, wires input and sound, and paints the current screen.
import { createWorld, stepWorld } from './world.js';
import { drawSpace } from './render-space.js';
import { drawHud, drawBanner } from './render-hud.js';
import { drawSurface } from './render-surface.js';
import { drawMap } from './render-map.js';
import { renderExpeditionJournal } from './render-journal.js';
import { renderStationServices } from './render-station.js';
import { renderTitleScreen, renderChoiceDialog, renderEndingScreen, renderPauseCard } from './render-screens.js';
import { drawTutorialPrompt } from './tutorial.js';
import { attachInput } from './controls.js';
import { createAudio } from './audio.js';
import { worldToScreen } from './camera.js';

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
      drawBanner(c, s);
      drawTutorialPrompt(c, s);
    }
  }
  if (s.mode === 'help' || s.mode === 'paused') renderPauseCard(c, s);
}

// Canvas text needs the faces loaded first, or the first frames and every measurement would use a fallback.
await Promise.all(['48px "Instrument Serif"', 'italic 48px "Instrument Serif"', '600 16px "IBM Plex Mono"'].map((face) => document.fonts.load(face)));

const ctx = document.querySelector('#game').getContext('2d');
const params = new URLSearchParams(location.search);
// Under ?shot=... the clock stands still so the screenshot tools can stage a moment through the rules and capture it.
const shotScene = params.get('shot');
const session = { world: createWorld(Number(params.get('seed')) || 1), audio: createAudio() };
const keys = attachInput(ctx.canvas, session);
let previous = performance.now();
let frames = 0;
requestAnimationFrame(function runFrame(now) {
  if (!shotScene) stepWorld(session.world, keys, Math.min(0.05, (now - previous) / 1000));
  previous = now;
  session.audio.update(session.world);
  paintActiveScreen(ctx, session.world, shotScene ? 4.2 : now / 1000);
  frames++;
  requestAnimationFrame(runFrame);
});

// Read-only hooks for the automated playtest and screenshot tools (they project what they need).
window.surveyWorld = () => ({ world: session.world, frames });
window.surveyScreenOf = (x, y) => worldToScreen(session.world, x, y);
