// Synthesized sound: engine rumble, scan and discovery cues read from game state, plus the ambient score.
import { createAmbientScore } from './music.js';

const KIND_CUES = {
  FRAGMENT: 'fragment',
  CONTRACT: 'contract',
  DISCOVERY: 'discovery',
  SURFACE: 'discovery',
  RELIC: 'discovery',
  ANOMALY: 'discovery',
  HAZARD: 'hazard',
  ROUTE: 'chime',
  SALVAGE: 'chime',
  RESOURCE: 'chime',
  CREW: 'chime',
};

export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let score = null;
  let muted = false;
  let lastEntry = null;
  let lastCountdown = 99;

  function safely(fn) {
    try {
      return fn();
    } catch (error) {
      return undefined;
    }
  }

  function init() {
    safely(() => {
      if (!ctx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        ctx = new AudioContextClass();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.16;
        master.connect(ctx.destination);
        engine = createEngine(ctx, master);
        score = createAmbientScore(ctx, master);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    });
  }

  function tone(freq, duration, type = 'sine', volume = 0.12, slide = 1, delay = 0) {
    if (!ctx || muted) return;
    safely(() => {
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * slide, start + duration);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + duration + 0.05);
    });
  }

  function cue(name) {
    if (!ctx || muted) return;
    if (name === 'scan') tone(520, 0.5, 'sine', 0.14, 1.9);
    else if (name === 'click') tone(880, 0.06, 'triangle', 0.05, 1);
    else if (name === 'jump') {
      tone(160, 1.1, 'sawtooth', 0.08, 0.3);
      tone(640, 0.8, 'sine', 0.06, 2.2, 0.2);
    } else if (name === 'launch') {
      [294, 370, 440].forEach((f, i) => tone(f, 1.4, 'triangle', 0.06, 1, i * 0.08));
    } else if (name === 'drone') tone(300, 0.4, 'square', 0.03, 1.6);
    else if (name === 'hazard') {
      tone(90, 0.5, 'sawtooth', 0.12, 0.5);
      tone(60, 0.7, 'square', 0.05, 0.7);
    } else if (name === 'warning') tone(980, 0.12, 'square', 0.04, 1);
    else if (name === 'chime') tone(660, 0.3, 'sine', 0.08, 1.4);
    else if (name === 'anomaly') tone(220, 1.2, 'sine', 0.1, 0.6);
    else if (score && (name === 'fragment' || name === 'contract' || name === 'discovery')) safely(() => score.stinger(name));
  }

  // Sound follows the state: new log entries, flare countdowns, thrust and the current screen's mood.
  function update(s) {
    if (!ctx) return;
    safely(() => {
      const thrusting = s.mode === 'flight' && s.ship.thrust;
      engine.gain.setTargetAtTime(thrusting && !muted ? 0.14 : 0, ctx.currentTime, 0.08);
      const entry = s.log[0];
      if (entry && entry !== lastEntry) {
        if (lastEntry) cue(KIND_CUES[entry.kind] || 'chime');
        lastEntry = entry;
      }
      if (s.flare && s.mode === 'flight') {
        const whole = Math.ceil(s.flare.countdown);
        if (whole !== lastCountdown && whole <= 3 && whole > 0) cue('warning');
        lastCountdown = whole;
      }
      if (score) {
        score.setMood(s.mode === 'anomaly' || s.mode === 'crew' || s.mode === 'help' || s.mode === 'paused' ? 'flight' : s.mode);
        score.update();
      }
    });
  }

  function toggle() {
    muted = !muted;
    safely(() => {
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.16, ctx.currentTime, 0.05);
    });
    return muted;
  }

  return { init, cue, update, toggle };
}

function createEngine(ctx, master) {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 44;
  filter.type = 'lowpass';
  filter.frequency.value = 260;
  gain.gain.value = 0;
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  osc.start();
  return gain;
}
