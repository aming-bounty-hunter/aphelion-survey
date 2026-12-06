// Synthesized sound: an engine rumble under thrust, and tone cues and bell figures read from the game state.
const BELLS = { FRAGMENT: [62, 69, 74, 81], CONTRACT: [67, 74], DISCOVERY: [69, 74, 79], SURFACE: [69, 76], RELIC: [62, 69, 76], ANOMALY: [57, 64, 63] };
const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let muted = false;
  let lastEntry = null;
  let lastCount = 99;
  const safely = (fn) => {
    try {
      fn();
    } catch (error) {
      // Sound is a nicety; a browser without it plays silently.
    }
  };

  function voice(type, freq, volume, to) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = volume;
    osc.connect(gain).connect(to);
    osc.start();
    return { osc, gain };
  }

  function tone(freq, duration, type = 'sine', volume = 0.1, slide = 1, delay = 0) {
    safely(() => {
      const start = ctx.currentTime + delay;
      const { osc, gain } = voice(type, freq, 0, master);
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * slide, start + duration);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.stop(start + duration + 0.05);
    });
  }

  const CUES = {
    scan: () => tone(520, 0.6, 'sine', 0.12, 1.9),
    click: () => tone(880, 0.06, 'triangle', 0.04),
    jump: () => [tone(160, 1.1, 'sawtooth', 0.07, 0.3), tone(640, 0.8, 'sine', 0.05, 2.2, 0.2)],
    launch: () => [294, 370, 440].forEach((f, i) => tone(f, 1.4, 'triangle', 0.05, 1, i * 0.08)),
    drone: () => tone(300, 0.4, 'square', 0.025, 1.6),
    warning: () => tone(980, 0.12, 'square', 0.035),
    HAZARD: () => tone(90, 0.5, 'sawtooth', 0.12, 0.5),
  };

  return {
    init() {
      safely(() => {
        if (!ctx) {
          ctx = new AudioContext();
          master = ctx.createGain();
          master.gain.value = muted ? 0 : 0.16;
          master.connect(ctx.destination);
          const rumble = ctx.createBiquadFilter();
          rumble.type = 'lowpass';
          rumble.frequency.value = 260;
          rumble.connect(master);
          engine = voice('sawtooth', 44, 0, rumble).gain;
        }
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      });
    },
    cue(name) {
      if (!ctx || muted) return;
      if (CUES[name]) CUES[name]();
      else (BELLS[name] || [74, 79]).forEach((note, i) => tone(midi(note), 1.6, 'sine', 0.07, 1, i * 0.11));
    },
    // New log entries ring their bell figure; flare countdowns beep; thrust drives the rumble.
    update(s) {
      if (!ctx) return;
      safely(() => {
        engine.gain.setTargetAtTime(s.mode === 'flight' && s.ship.thrust && !muted ? 0.14 : 0, ctx.currentTime, 0.08);
        const entry = s.log[0];
        if (entry !== lastEntry && lastEntry) this.cue(entry.kind);
        lastEntry = entry;
        const count = s.flare && s.mode === 'flight' ? Math.ceil(s.flare.countdown) : 99;
        if (count !== lastCount && count <= 3 && count > 0) this.cue('warning');
        lastCount = count;
      });
    },
    toggle() {
      muted = !muted;
      safely(() => master.gain.setTargetAtTime(muted ? 0 : 0.16, ctx.currentTime, 0.05));
      return muted;
    },
  };
}
