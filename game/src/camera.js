// Flight camera: smooth follow with velocity lead, eased zoom, screen shake and world/screen mapping.

export const FLIGHT_CENTER = { x: 640, y: 420 };
export const ZOOM_LIMITS = { min: 0.5, max: 1.5 };

export function updateFlightCamera(s, dt) {
  const lead = 0.3;
  const goalX = s.ship.x + s.ship.vx * lead;
  const goalY = s.ship.y + s.ship.vy * lead;
  const follow = Math.min(1, dt * 2.4);
  s.camera.x += (goalX - s.camera.x) * follow;
  s.camera.y += (goalY - s.camera.y) * follow;
  if (s.zoomTarget == null) s.zoomTarget = s.zoom;
  s.zoom += (s.zoomTarget - s.zoom) * Math.min(1, dt * 6);
  s.shake = Math.max(0, s.shake - dt * 16);
}

export function zoomFlightView(s, factor) {
  const base = s.zoomTarget ?? s.zoom;
  s.zoomTarget = Math.max(ZOOM_LIMITS.min, Math.min(ZOOM_LIMITS.max, base * factor));
}

export function worldToScreen(s, x, y) {
  const z = s.zoom || 1;
  return {
    x: (x - s.camera.x) * z + FLIGHT_CENTER.x,
    y: (y - s.camera.y) * z + FLIGHT_CENTER.y,
  };
}

export function screenToWorld(s, x, y) {
  const z = s.zoom || 1;
  return {
    x: (x - FLIGHT_CENTER.x) / z + s.camera.x,
    y: (y - FLIGHT_CENTER.y) / z + s.camera.y,
  };
}

export function shipScreenPosition(s) {
  return worldToScreen(s, s.ship.x, s.ship.y);
}

// Deterministic jitter so screenshots stay reproducible while impacts still rattle the view.
export function shakeOffset(s) {
  if (!s.shake) return { x: 0, y: 0 };
  const t = s.elapsed || 0;
  return {
    x: Math.sin(t * 93.1) * s.shake * 0.7,
    y: Math.cos(t * 71.7) * s.shake * 0.6,
  };
}

// The local star sits at a fixed place in every system; flares and shadows are cast from it.
export const STAR_POSITION = { x: -320, y: -260 };
