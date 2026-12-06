// First-minute flight tutorial: one fading prompt at a time, advanced by what the pilot actually does.
import { INK, drawText, drawKey, setFont, withHalo, line } from './draw-kit.js';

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
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, (t.time - (t.stepTime || 0)) * 2.5, (75 - t.time) / 3));
  setFont(c, 16);
  const width = keys.reduce((w, [key, action]) => w + c.measureText(key + action).width + 64, 40);
  let x = 640 - width / 2;
  withHalo(c, () => {
    drawText(c, `${t.step + 1} of ${STEPS.length}`, x, 146, 16, INK.signal);
    x += 76;
    for (const [key, action] of keys) x += drawKey(c, key, action, x, 146, INK.bone, INK.bone) + 26;
  }, 12);
  c.restore();
}

// Each step: the keys to show, and the condition that proves the pilot has tried them.
const STEPS = [
  [[['W', 'thrust'], ['A D', 'turn']], (s, t) => t.hold > 0.7],
  [[['SPACE', 'ping the system']], (s) => s.systems[s.system].scanLevel >= 1],
  [[['CLICK', 'target a contact'], ['Q', 'autopilot']], (s) => Boolean(s.target)],
  [[['E', 'salvage or study it']], (s) => s.systems[s.system].contacts.some((c) => c.used)],
  [[['SPACE', 'survey the worlds'], ['HOLD E', 'land']], (s) => s.systems[s.system].scanLevel >= 2],
  [[['F', 'station'], ['M', 'chart'], ['J', 'journal']], (s, t) => t.time - t.stepTime > 9],
];
