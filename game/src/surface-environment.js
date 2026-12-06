// Surface environment: rolling terrain height and slope, and the day/night light a rover drives in.
export const DAY_LENGTH_SECONDS = 150;
export const ROVER_SCREEN_X = 500;

export function createTerrain(rnd) {
  const wave = (a, da, f, df) => ({ a: a + rnd() * da, f: f + rnd() * df, p: rnd() * 6.28 });
  return { waves: [wave(30, 10, 0.0036, 0.001), wave(12, 7, 0.0095, 0.003), wave(4, 3, 0.027, 0.008)] };
}

// Elevation above the base line; the lander pad near x = 0 is levelled.
export function terrainHeightAt(surface, x) {
  return surface.terrain.waves.reduce((h, w) => h + Math.sin(x * w.f + w.p) * w.a, 0) * (1 - Math.exp(-(x * x) / 18050) * 0.9);
}

export const terrainSlopeAt = (surface, x) => (terrainHeightAt(surface, x + 4) - terrainHeightAt(surface, x - 4)) / 8;
export const groundScreenY = (surface, x) => 640 - terrainHeightAt(surface, x);
export const surfacePhase = (surface) => (((surface.dayPhase + surface.clock / DAY_LENGTH_SECONDS) % 1) + 1) % 1;

// 0 at deep night, 1 in full day.
export function surfaceDaylight(surface) {
  const t = Math.max(0, Math.min(1, (Math.sin(surfacePhase(surface) * Math.PI * 2) + 0.3) / 0.65));
  return t * t * (3 - 2 * t);
}

export function solarPhaseLabel(surface) {
  const light = surfaceDaylight(surface);
  if (light > 0.82) return 'day';
  if (light < 0.18) return 'night';
  return Math.cos(surfacePhase(surface) * Math.PI * 2) > 0 ? 'dawn' : 'dusk';
}
