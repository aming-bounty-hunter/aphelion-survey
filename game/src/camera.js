// Flight camera: velocity-led follow, eased zoom, deterministic screen shake and world-to-screen mapping.
export const STAR_POSITION = { x: -320, y: -260 };

export function updateFlightCamera(s, dt) {
  const follow = Math.min(1, dt * 2.4);
  s.camera.x += (s.ship.x + s.ship.vx * 0.3 - s.camera.x) * follow;
  s.camera.y += (s.ship.y + s.ship.vy * 0.3 - s.camera.y) * follow;
  s.zoom += (s.zoomTarget - s.zoom) * Math.min(1, dt * 6);
  s.shake = Math.max(0, s.shake - dt * 16);
}

export function zoomFlightView(s, factor) {
  s.zoomTarget = Math.max(0.5, Math.min(1.5, s.zoomTarget * factor));
}

// The view centres on the open plate left of the field notes, not on the whole canvas.
export function worldToScreen(s, x, y) {
  return { x: (x - s.camera.x) * s.zoom + 560, y: (y - s.camera.y) * s.zoom + 410 };
}

// Deterministic jitter, so screenshots stay reproducible while impacts still rattle the view.
export function shakeOffset(s) {
  return { x: Math.sin(s.elapsed * 93.1) * s.shake * 0.7, y: Math.cos(s.elapsed * 71.7) * s.shake * 0.6 };
}
