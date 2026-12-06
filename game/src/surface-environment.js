// Surface environment: rolling terrain height and slope, and the day/night light a rover drives in.

export function createTerrain(rnd) {
  return {
    waves: [
      { a: 30 + rnd() * 10, f: 0.0036 + rnd() * 0.001, p: rnd() * 6.28 },
      { a: 12 + rnd() * 7, f: 0.0095 + rnd() * 0.003, p: rnd() * 6.28 },
      { a: 4 + rnd() * 3, f: 0.027 + rnd() * 0.008, p: rnd() * 6.28 },
    ],
  };
}

// Elevation in pixels above the base line; the lander pad near x = 0 is levelled.
export function terrainHeightAt(surface, x) {
  let h = 0;
  for (const w of surface.terrain.waves) h += Math.sin(x * w.f + w.p) * w.a;
  const pad = Math.exp(-(x * x) / (2 * 95 * 95));
  return h * (1 - pad * 0.9);
}

export function terrainSlopeAt(surface, x) {
  return (terrainHeightAt(surface, x + 4) - terrainHeightAt(surface, x - 4)) / 8;
}

export function groundScreenY(surface, x) {
  return GROUND_BASE - terrainHeightAt(surface, x);
}

// 0 at deep night, 1 at full day; the phase advances with time spent on the surface.
export function surfaceDaylight(surface) {
  const phase = surfacePhase(surface);
  const sun = Math.sin(phase * Math.PI * 2);
  return smoothstep(-0.3, 0.35, sun);
}

export function surfacePhase(surface) {
  return (((surface.dayPhase + surface.clock / DAY_LENGTH_SECONDS) % 1) + 1) % 1;
}

export function solarPhaseLabel(surface) {
  const phase = surfacePhase(surface);
  const light = surfaceDaylight(surface);
  if (light > 0.82) return 'DAY';
  if (light < 0.18) return 'NIGHT';
  return Math.cos(phase * Math.PI * 2) > 0 ? 'DAWN' : 'DUSK';
}

export const DAY_LENGTH_SECONDS = 150;
export const GROUND_BASE = 640;
export const ROVER_SCREEN_X = 500;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
