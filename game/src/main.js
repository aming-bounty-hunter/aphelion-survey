// Launch the expedition, bind player actions and draw every frame.
import { act, createWorld, stepWorld } from "./world.js";
import { attachInput } from "./input.js";
import { createAudio } from "./audio.js";
import { drawSpace } from "./render-space.js";
import { drawBanner, drawHud, drawOverlay } from "./render-hud.js";
import { drawMap } from "./render-map.js";
import { stageShot } from "./shots.js";
import { drawSurface } from "./render-surface.js";
import { drawSurveyCard } from "./survey-card.js";
const canvas = document.querySelector("#game"),
  ctx = canvas.getContext("2d"),
  audio = createAudio(),
  params = new URLSearchParams(location.search);
let world = createWorld(Number(params.get("seed")) || 1),
  previous = performance.now(),
  frames = 0;
const keys = attachInput(canvas, {
  key(code) {
    audio.init();
    if (code === "KeyN") {
      world.muted = audio.toggle();
      return;
    }
    if (code === "KeyR") {
      world = createWorld(world.seed);
      world.mode = "flight";
      return;
    }
    if (code === "Enter" && world.mode === "title") {
      world.mode = "flight";
      return;
    }
    if (code === "KeyH" || code === "Tab") {
      if (world.mode === "flight") world.mode = "help";
      else if (world.mode === "help") world.mode = "flight";
      return;
    }
    if (code === "KeyP") {
      if (world.mode === "flight") world.mode = "paused";
      else if (world.mode === "paused") world.mode = "flight";
      return;
    }
    if (world.mode === "station") {
      if (code === "Digit1") act(world, "service", "refuel");
      if (code === "Digit2") act(world, "service", "repair");
      const n = Number(code.slice(-1));
      if (n >= 3 && n <= 7) act(world, "upgrade", n - 3);
      if (code === "Escape" || code === "KeyF") world.mode = "flight";
      return;
    }
    if (world.mode === "anomaly") {
      if (code === "Digit1" || code === "Digit2") {
        act(world, "choice", Number(code.slice(-1)));
      }
      return;
    }
    if (world.mode === "map") {
      if (code === "KeyM" || code === "Escape") act(world, "map");
      if (code === "Enter") {
        if (act(world, "jump", world.selected)) {
          audio.tone(190, .45, "sine", .1, 2);
        }
      }
      return;
    }
    if (world.mode === "surface") return;
    if (world.mode !== "flight") return;
    if (code === "Equal" || code === "NumpadAdd") {
      world.zoom = Math.min(1.5, world.zoom * 1.15);
    }
    if (code === "Minus" || code === "NumpadSubtract") {
      world.zoom = Math.max(.55, world.zoom / 1.15);
    }
    if (code === "KeyK") world.showHints = !world.showHints;
    if (code === "Space") {
      if (act(world, "scan")) audio.tone(520, .35, "sine", .15, 1.8);
    }
    if (code === "KeyE") {
      act(world, "interact");
      audio.tone(660, .2, "sine", .1, 1.4);
    }
    if (code === "KeyM") {
      world.selected = world.systems[world.system].edges[0].to;
      act(world, "map");
    }
    if (code === "KeyF") act(world, "station");
    if (code === "KeyC") act(world, "refine");
    if (code === "KeyT") world.mouseSteer = !world.mouseSteer;
    if (code === "KeyQ" && world.target) world.autopilot = !world.autopilot;
  },
  wheel(delta) {
    if (world.mode === "flight") {
      world.zoom = Math.max(
        .55,
        Math.min(1.5, world.zoom * (delta > 0 ? .9 : 1.1)),
      );
    }
  },
  move(x, y) {
    world.pointer = { x, y };
  },
  pointer(x, y, clicks) {
    audio.init();
    if (world.mode === "title") {
      world.mode = "flight";
      return;
    }
    if (world.mode === "map") {
      let closest = null, dist = 48;
      for (const sys of world.systems) {
        const d = Math.hypot(sys.x - x, sys.y - y);
        if (d < dist) {
          dist = d;
          closest = sys;
        }
      }
      if (closest) {
        world.selected = closest.id;
        if (clicks > 1) act(world, "jump", closest.id);
      }
      return;
    }
    if (world.mode === "surface") {
      world.rover.driveTo = world.rover.x + x - 440;
      return;
    }
    if (world.mode !== "flight") return;
    if (x >= 20 && x <= 248 && y >= 600 && y <= 645 && world.target?.r) {
      act(world, "land");
      return;
    }
    let closest = null, dist = 50;
    const ox = 485 - world.camera.x * world.zoom,
      oy = 430 - world.camera.y * world.zoom;
    for (
      const p of [
        ...world.systems[world.system].planets,
        ...world.systems[world.system].contacts,
      ]
    ) {
      const d = Math.max(
        0,
        Math.hypot(p.x * world.zoom + ox - x, p.y * world.zoom + oy - y) -
          (p.r || 0) * world.zoom,
      );
      if (d < dist) {
        dist = d;
        closest = p;
      }
    }
    if (closest) {
      world.target = closest;
      if (closest.r && closest.level >= 2) world.surveyCardTime = 12;
      if (clicks > 1) world.autopilot = true;
    }
  },
});
if (params.has("shot")) stageShot(world, params.get("shot"));
function frame(now) {
  const dt = Math.min(.05, (now - previous) / 1000);
  previous = now;
  if (!params.has("shot")) {
    if (world.mode === "title") world.elapsed += dt;
    stepWorld(world, keys, dt);
  }
  audio.thrust(world.mode === "flight" && world.ship.thrust);
  if (world.mode === "surface") drawSurface(ctx, world);
  else if (world.mode === "map") drawMap(ctx, world);
  else {
    drawSpace(ctx, world);
    drawHud(ctx, world);
    if (world.mode !== "flight") drawOverlay(ctx, world);
    else {
      if (world.surveyCardTime > 0) drawSurveyCard(ctx, world, world.target);
      drawBanner(ctx, world);
    }
  }
  frames++;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.surveyState = () => ({
  mode: world.mode,
  seed: world.seed,
  system: world.system,
  fuel: world.fuel,
  maxFuel: world.maxFuel,
  hull: world.hull,
  data: world.data,
  cargo: world.cargo,
  fragments: world.fragments,
  days: world.days,
  ship: { ...world.ship },
  camera: { ...world.camera },
  target: world.target?.name,
  zoom: world.zoom,
  rover: world.rover ? { ...world.rover } : null,
  surface: world.surface
    ? { planet: world.surface.planet.name, sites: world.surface.sites }
    : null,
  labelBoxes: world.labelBoxes || [],
  chartCostBoxes: world.chartCostBoxes || [],
  autopilot: world.autopilot,
  systems: world.systems.map((s) => ({
    id: s.id,
    name: s.name,
    type: s.type,
    x: s.x,
    y: s.y,
    known: s.known,
    visited: s.visited,
    edges: s.edges,
    fragment: s.fragment,
    fragmentFound: s.fragmentFound,
    scanLevel: s.scanLevel,
    contacts: s.contacts,
  })),
  log: world.log,
  frames,
});
