// Synthesized sound: a generative ambient score, engine rumble and cues read from the game state.

const CHORDS = [[38, 50, 57, 64, 65], [34, 46, 53, 57, 62], [41, 53, 60, 64, 69], [36, 48, 55, 62, 64]];
const VICTORY_CHORDS = [[38, 50, 57, 62, 66], [43, 55, 59, 62, 67]];
const BELLS = [62, 65, 67, 69, 72, 74, 77, 79];
const CHORD_SECONDS = 9.6;
// Per screen: pad volume, chance of a bell each beat, and pad brightness (filter cutoff).
const MOODS = {
  title: [0.55, 0.35, 1100], flight: [0.5, 0.28, 950], surface: [0.4, 0.18, 700], map: [0.32, 0.12, 800],
  journal: [0.36, 0.22, 900], station: [0.42, 0.3, 1200], win: [0.62, 0.5, 1600], stranded: [0.3, 0.05, 500],
};
const KIND_CUES = { FRAGMENT: 'fragment', CONTRACT: 'contract', DISCOVERY: 'discovery', SURFACE: 'discovery', RELIC: 'discovery', ANOMALY: 'discovery', HAZARD: 'hazard' };
const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let score = null;
  let muted = false;
  let lastEntry = null;
  let lastCountdown = 99;
  const safely = (fn) => {
    try {
      return fn();
    } catch (error) {
      return undefined;
    }
  };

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
    else if (name === 'click') tone(880, 0.06, 'triangle', 0.05);
    else if (name === 'jump') {
      tone(160, 1.1, 'sawtooth', 0.08, 0.3);
      tone(640, 0.8, 'sine', 0.06, 2.2, 0.2);
    } else if (name === 'launch') [294, 370, 440].forEach((f, i) => tone(f, 1.4, 'triangle', 0.06, 1, i * 0.08));
    else if (name === 'drone') tone(300, 0.4, 'square', 0.03, 1.6);
    else if (name === 'hazard') tone(90, 0.5, 'sawtooth', 0.12, 0.5);
    else if (name === 'warning') tone(980, 0.12, 'square', 0.04);
    else if (name === 'anomaly') tone(220, 1.2, 'sine', 0.1, 0.6);
    else if (['fragment', 'contract', 'discovery'].includes(name)) safely(() => score.stinger(name));
    else tone(660, 0.3, 'sine', 0.08, 1.4);
  }

  // Sound follows the state: new log entries, flare countdowns, thrust and the current screen's mood.
  function update(s) {
    if (!ctx) return;
    safely(() => {
      engine.gain.setTargetAtTime(s.mode === 'flight' && s.ship.thrust && !muted ? 0.14 : 0, ctx.currentTime, 0.08);
      const entry = s.log[0];
      if (entry && entry !== lastEntry) {
        if (lastEntry) cue(KIND_CUES[entry.kind] || 'chime');
        lastEntry = entry;
      }
      const whole = s.flare && s.mode === 'flight' ? Math.ceil(s.flare.countdown) : 99;
      if (whole !== lastCountdown && whole <= 3 && whole > 0) cue('warning');
      lastCountdown = whole;
      score.setMood(MOODS[s.mode] ? s.mode : 'flight');
      score.update();
    });
  }

  function toggle() {
    muted = !muted;
    safely(() => master.gain.setTargetAtTime(muted ? 0 : 0.16, ctx.currentTime, 0.05));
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

// Slow modal pads every 9.6 s and sparse pentatonic bells through an echo, shaped by the current screen.
export function createAmbientScore(ctx, destination) {
  const bus = ctx.createGain();
  const delay = ctx.createDelay(1.5);
  const feedback = ctx.createGain();
  const wet = ctx.createGain();
  bus.gain.value = 0;
  delay.delayTime.value = 0.42;
  feedback.gain.value = 0.36;
  wet.gain.value = 0.3;
  bus.connect(destination);
  bus.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(destination);
  let mood = null;
  let moodName = '';
  let nextChord = ctx.currentTime + 0.2;
  let nextBell = ctx.currentTime + 1.5;
  let chordIndex = 0;
  let seed = 1234567;
  const roll = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return {
    update() {
      const now = ctx.currentTime;
      for (; nextChord < now + 0.6; nextChord += CHORD_SECONDS) {
        const chords = moodName === 'win' ? VICTORY_CHORDS : CHORDS;
        playPad(ctx, bus, chords[chordIndex++ % chords.length], nextChord, mood ? mood[2] : 950);
      }
      for (; nextBell < now + 0.6; nextBell += 0.6) {
        if (mood && roll() < mood[1]) playBell(ctx, bus, BELLS[Math.floor(roll() * BELLS.length)], nextBell, 0.05 + roll() * 0.04);
      }
    },
    setMood(name) {
      if (name === moodName) return;
      moodName = name;
      mood = MOODS[name];
      bus.gain.setTargetAtTime(mood[0] * 0.5, ctx.currentTime, 1.2);
    },
    stinger(kind) {
      const notes = kind === 'fragment' ? [62, 69, 74, 81] : kind === 'contract' ? [67, 74] : [69, 74, 79];
      notes.forEach((note, i) => playBell(ctx, bus, note, ctx.currentTime + 0.02 + i * 0.11, kind === 'fragment' ? 0.12 : 0.08));
    },
  };
}

function playPad(ctx, bus, chord, start, cutoff) {
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff * 0.6, start);
  filter.frequency.linearRampToValueAtTime(cutoff, start + CHORD_SECONDS * 0.5);
  filter.frequency.linearRampToValueAtTime(cutoff * 0.6, start + CHORD_SECONDS + 3);
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(0.09, start + 3);
  env.gain.setValueAtTime(0.09, start + CHORD_SECONDS - 1);
  env.gain.linearRampToValueAtTime(0.0001, start + CHORD_SECONDS + 3);
  env.connect(filter);
  filter.connect(bus);
  chord.forEach((note, i) => {
    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = midi(note);
      osc.detune.value = detune;
      osc.connect(env);
      osc.start(start);
      osc.stop(start + CHORD_SECONDS + 3.2);
    }
  });
}

function playBell(ctx, bus, note, start, volume) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(volume, start + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, start + 2.4);
  env.connect(bus);
  for (const [ratio, level] of [[1, 1], [2.01, 0.25], [3.98, 0.08]]) {
    const osc = ctx.createOscillator();
    const partial = ctx.createGain();
    partial.gain.value = level;
    osc.frequency.value = midi(note) * ratio;
    osc.connect(partial);
    partial.connect(env);
    osc.start(start);
    osc.stop(start + 2.5);
  }
}
