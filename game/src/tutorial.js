// First-minute flight tutorial: one fading prompt at a time, advanced by what the pilot actually does.
import { drawText, drawKeyHint, roundRectPath, setFont, PALETTE } from './ui-kit.js';

export const TUTORIAL_SECONDS = 75;

export function updateTutorial(s, dt) {
  const t = s.tutorial;
  if (!t || t.done) return;
  t.time += dt;
  if (s.ship.thrust) t.hold += dt;
  const step = TUTORIAL_STEPS[t.step];
  if (step && step.done(s, t)) {
    t.step += 1;
    t.stepTime = t.time;
  }
  if (t.step >= TUTORIAL_STEPS.length || t.time > TUTORIAL_SECONDS) t.done = true;
}

export function drawTutorialPrompt(c, s) {
  const t = s.tutorial;
  if (!t || t.done || s.mode !== 'flight') return;
  const step = TUTORIAL_STEPS[t.step];
  if (!step) return;
  const since = t.time - (t.stepTime || 0);
  const fadeOut = Math.min(1, (TUTORIAL_SECONDS - t.time) / 3);
  const alpha = Math.max(0, Math.min(1, since * 2.5, fadeOut));
  c.save();
  c.globalAlpha = alpha;
  setFont(c, 18, 800);
  const width = 70 + step.keys.reduce((w, [key, action]) => w + c.measureText(key + action).width + 64, 0);
  const x = 640 - width / 2;
  const y = 106;
  c.fillStyle = 'rgba(6, 26, 36, 0.92)';
  roundRectPath(c, x, y, width, 46, 23);
  c.fill();
  c.strokeStyle = 'rgba(143, 230, 214, 0.65)';
  c.lineWidth = 1.5;
  roundRectPath(c, x + 0.5, y + 0.5, width - 1, 45, 23);
  c.stroke();
  drawText(c, `${t.step + 1}/${TUTORIAL_STEPS.length}`, x + 20, y + 30, 16, PALETTE.gold, 800);
  let cursor = x + 62;
  for (const [key, action] of step.keys) cursor += drawKeyHint(c, key, action, cursor, y + 29, 18) + 26;
  c.restore();
}

const TUTORIAL_STEPS = [
  { keys: [['W', 'THRUST'], ['A / D', 'TURN']], done: (s, t) => t.hold > 0.7 },
  { keys: [['SPACE', 'PING THE SYSTEM']], done: (s) => (s.systems[s.system].scanLevel || 0) >= 1 },
  { keys: [['CLICK', 'TARGET A CONTACT'], ['Q', 'AUTOPILOT']], done: (s) => Boolean(s.target) },
  { keys: [['E', 'SALVAGE OR STUDY NEARBY']], done: (s) => s.systems[s.system].contacts.some((c) => c.used) },
  { keys: [['SPACE', 'SURVEY WORLDS'], ['HOLD E', 'LAND']], done: (s) => (s.systems[s.system].scanLevel || 0) >= 2 },
  { keys: [['F', 'STATION'], ['M', 'CHART'], ['J', 'JOURNAL']], done: (s, t) => t.time - (t.stepTime || 0) > 9 },
];
