// Landing transitions preserve each world's surface sites and expedition costs.
import { generateSurface } from "./surface-gen.js";
import { createRover, updateRover } from "./rover.js";
import { addLog, say } from "./log.js";
export function landOnWorld(s, planet) {
  if (!planet || planet.level < 2) {
    return say(s, "SURVEY REQUIRED", "Scan this world twice before landing.");
  }
  if (s.fuel < 4) {
    return say(s, "INSUFFICIENT FUEL", "Keep four fuel in reserve for ascent.");
  }
  if (!planet.surface) {
    planet.surface = generateSurface(s.seed, s.systems[s.system], planet);
  }
  s.surface = planet.surface;
  s.rover = createRover();
  s.days += .4;
  s.mode = "surface";
  s.event = null;
  s.landHold = 0;
  addLog(
    s,
    "TOUCHDOWN ON " + planet.name.toUpperCase(),
    "Rover deployed. Find sites and return to the lander.",
    "SURFACE",
  );
  return true;
}
export function stepSurface(s, keys, dt) {
  s.elapsed += dt;
  s.days += dt / 45;
  updateRover(s, keys, dt);
  if (s.surfaceSpark) s.surfaceSpark.time -= dt;
  if (s.banner) s.banner.time -= dt;
  if (s.message) s.message.time -= dt;
  if (s.event) s.event.time -= dt;
  if (s.days >= 60 || s.hull <= 0) {
    s.mode = "stranded";
    addLog(
      s,
      "EXPEDITION LOST",
      s.hull <= 0
        ? "The hull failed on the surface."
        : "The mission clock ran out.",
      "MISSION",
    );
  }
}
