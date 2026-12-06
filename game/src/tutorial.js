// First-minute flight tutorial: one fading prompt at a time, advanced by what the pilot actually does.
import { drawText, drawKeyHint, roundRectPath, setFont, PALETTE } from './ui-kit.js';

export function updateTutorial(s, dt) {
  const t = s.tutorial;
  if (t.done) return;
  t.time += dt;
  if (s.ship.thrust) t.hold += dt;
  if (STEPS[t.step][1](s, t)) {
    t.step += 1;
    t.stepTime = t.time;
  }
  t.done = t.step >= STEPS.length || t.time > 75;
}

export function drawTutorialPrompt(c, s) {
  const t = s.tutorial;
  if (t.done || s.mode !== 'flight') return;
  const keys = STEPS[t.step][0];
  c.globalAlpha = Math.max(0, Math.min(1, (t.time - (t.stepTime || 0)) * 2.5, (75 - t.time) / 3));
  setFont(c, 18, 800);
  const width = 70 + keys.reduce((w, [key, action]) => w + c.measureText(key + action).width + 64, 0);
  const x = 640 - width / 2;
  c.fillStyle = 'rgba(6, 26, 36, 0.92)';
  roundRectPath(c, x, 106, width, 46, 23);
  c.fill();
  c.strokeStyle = 'rgba(143, 230, 214, 0.65)';
  c.lineWidth = 1.5;
  c.stroke();
  drawText(c, `${t.step + 1}/${STEPS.length}`, x + 20, 136, 16, PALETTE.gold, 800);
  let cursor = x + 62;
  for (const [key, action] of keys) cursor += drawKeyHint(c, key, action, cursor, 135, 18) + 26;
  c.globalAlpha = 1;
}

// Each step: the keys to show, and the condition that proves the pilot has tried them.
const STEPS = [
  [[['W', 'THRUST'], ['A / D', 'TURN']], (s, t) => t.hold > 0.7],
  [[['SPACE', 'PING THE SYSTEM']], (s) => s.systems[s.system].scanLevel >= 1],
  [[['CLICK', 'TARGET A CONTACT'], ['Q', 'AUTOPILOT']], (s) => Boolean(s.target)],
  [[['E', 'SALVAGE OR STUDY NEARBY']], (s) => s.systems[s.system].contacts.some((c) => c.used)],
  [[['SPACE', 'SURVEY WORLDS'], ['HOLD E', 'LAND']], (s) => s.systems[s.system].scanLevel >= 2],
  [[['F', 'STATION'], ['M', 'CHART'], ['J', 'JOURNAL']], (s, t) => t.time - t.stepTime > 9],
];
