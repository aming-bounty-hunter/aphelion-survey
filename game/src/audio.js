// Synthesized ambient drone, engine rumble, scan ping and discovery chime.
export function createAudio() {
  let ctx = null, master = null, engine = null, muted = false;
  function init() {
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = .13;
        master.connect(ctx.destination);
        for (const f of [48, 72, 97]) {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = "sine";
          o.frequency.value = f;
          g.gain.value = .025;
          o.connect(g);
          g.connect(master);
          o.start();
        }
        const o = ctx.createOscillator();
        engine = ctx.createGain();
        o.type = "sawtooth";
        o.frequency.value = 42;
        engine.gain.value = 0;
        o.connect(engine);
        engine.connect(master);
        o.start();
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
    } catch (_) {}
  }
  function tone(f = 440, d = .2, type = "sine", volume = .12, slide = 1) {
    try {
      if (!ctx || muted) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(f * slide, ctx.currentTime + d);
      g.gain.setValueAtTime(volume, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + d);
      o.connect(g);
      g.connect(master);
      o.start();
      o.stop(ctx.currentTime + d);
    } catch (_) {}
  }
  return {
    init,
    tone,
    thrust(on) {
      try {
        if (engine) {
          engine.gain.setTargetAtTime(on ? .15 : 0, ctx.currentTime, .08);
        }
      } catch (_) {}
    },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : .13;
      return muted;
    },
  };
}
