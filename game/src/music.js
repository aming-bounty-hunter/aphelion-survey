// Generative ambient score: slow modal pads, sparse echoing bells and surface wind, all synthesized live.

const CHORDS = [
  [38, 50, 57, 64, 65],
  [34, 46, 53, 57, 62],
  [41, 53, 60, 64, 69],
  [36, 48, 55, 62, 64],
];
const VICTORY_CHORDS = [
  [38, 50, 57, 62, 66],
  [43, 55, 59, 62, 67],
];
const BELL_SCALE = [62, 65, 67, 69, 72, 74, 77, 79];
const CHORD_SECONDS = 9.6;
const MOODS = {
  title: { volume: 0.55, bells: 0.35, wind: 0, filter: 1100 },
  flight: { volume: 0.5, bells: 0.28, wind: 0, filter: 950 },
  surface: { volume: 0.34, bells: 0.18, wind: 0.5, filter: 700 },
  map: { volume: 0.32, bells: 0.12, wind: 0, filter: 800 },
  journal: { volume: 0.36, bells: 0.22, wind: 0, filter: 900 },
  station: { volume: 0.42, bells: 0.3, wind: 0, filter: 1200 },
  win: { volume: 0.62, bells: 0.5, wind: 0, filter: 1600 },
  stranded: { volume: 0.3, bells: 0.05, wind: 0.25, filter: 500 },
};

export function createAmbientScore(ctx, destination) {
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(destination);
  const delay = ctx.createDelay(1.5);
  delay.delayTime.value = 0.42;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.36;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  bus.connect(delay);
  delay.connect(feedback);
  feedback.connect(delay);
  delay.connect(wet);
  wet.connect(destination);
  const wind = createWind(ctx, destination);
  let mood = MOODS.title;
  let moodName = 'title';
  let nextChordAt = ctx.currentTime + 0.2;
  let nextBellAt = ctx.currentTime + 1.5;
  let chordIndex = 0;
  let seed = 1234567;
  const roll = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  function update() {
    const now = ctx.currentTime;
    while (nextChordAt < now + 0.6) {
      const chords = moodName === 'win' ? VICTORY_CHORDS : CHORDS;
      playPad(ctx, bus, chords[chordIndex % chords.length], nextChordAt, mood.filter);
      chordIndex++;
      nextChordAt += CHORD_SECONDS;
    }
    while (nextBellAt < now + 0.6) {
      if (roll() < mood.bells) {
        const note = BELL_SCALE[Math.floor(roll() * BELL_SCALE.length)];
        playBell(ctx, bus, note, nextBellAt, 0.05 + roll() * 0.04);
      }
      nextBellAt += 0.6;
    }
  }

  function setMood(name) {
    const next = MOODS[name] || MOODS.flight;
    if (next === mood) return;
    mood = next;
    moodName = name;
    bus.gain.setTargetAtTime(mood.volume * 0.5, ctx.currentTime, 1.2);
    wind.gain.setTargetAtTime(mood.wind * 0.08, ctx.currentTime, 1.5);
  }

  function stinger(kind) {
    const start = ctx.currentTime + 0.02;
    const notes = kind === 'fragment' ? [62, 69, 74, 81] : kind === 'contract' ? [67, 74] : [69, 74, 79];
    notes.forEach((note, i) => playBell(ctx, bus, note, start + i * 0.11, kind === 'fragment' ? 0.12 : 0.08));
  }

  bus.gain.setTargetAtTime(mood.volume * 0.5, ctx.currentTime, 1.5);
  return { update, setMood, stinger };
}

function frequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function playPad(ctx, bus, chord, start, cutoff) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff * 0.6, start);
  filter.frequency.linearRampToValueAtTime(cutoff, start + CHORD_SECONDS * 0.5);
  filter.frequency.linearRampToValueAtTime(cutoff * 0.6, start + CHORD_SECONDS + 3);
  filter.connect(bus);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.linearRampToValueAtTime(0.09, start + 3);
  env.gain.setValueAtTime(0.09, start + CHORD_SECONDS - 1);
  env.gain.linearRampToValueAtTime(0.0001, start + CHORD_SECONDS + 3);
  env.connect(filter);
  chord.forEach((note, i) => {
    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'sine' : 'triangle';
      osc.frequency.value = frequency(note);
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
    osc.type = 'sine';
    osc.frequency.value = frequency(note) * ratio;
    osc.connect(partial);
    partial.connect(env);
    osc.start(start);
    osc.stop(start + 2.5);
  }
}

function createWind(ctx, destination) {
  const length = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let n = 99991;
  for (let i = 0; i < length; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    data[i] = n / 2147483648 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 420;
  band.Q.value = 0.7;
  const lfo = ctx.createOscillator();
  const lfoDepth = ctx.createGain();
  lfo.frequency.value = 0.08;
  lfoDepth.gain.value = 220;
  lfo.connect(lfoDepth);
  lfoDepth.connect(band.frequency);
  const gain = ctx.createGain();
  gain.gain.value = 0;
  source.connect(band);
  band.connect(gain);
  gain.connect(destination);
  source.start();
  lfo.start();
  return gain;
}
