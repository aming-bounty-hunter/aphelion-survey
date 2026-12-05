// Rover movement, battery consumption and holding to collect a nearby surface site.
import { addLog, say } from "./log.js";
export function createRover() {
  return { x: 0, speed: 0, battery: 100, progress: 0, site: null, distance: 0 };
}
export function updateRover(s, keys, dt) {
  const rover = s.rover, surface = s.surface;
  let axis = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0) -
    (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0);
  if (!axis && rover.driveTo != null) {
    const d = rover.driveTo - rover.x;
    if (Math.abs(d) < 10) rover.driveTo = null;
    else axis = Math.sign(d);
  } else if (axis) rover.driveTo = null;
  const target = axis * 125;
  rover.speed += (target - rover.speed) * Math.min(1, dt * 4);
  rover.x = Math.max(-35, Math.min(1750, rover.x + rover.speed * dt));
  rover.distance += Math.abs(rover.speed) * dt;
  const storm = surface.planet.type === "ice" ||
    surface.planet.type === "desert";
  rover.battery = Math.max(
    0,
    rover.battery -
      dt * (.35 + Math.abs(rover.speed) * .003 + (storm ? .3 : 0)),
  );
  if (surface.planet.type === "lava") {
    s.surfaceHeat = (s.surfaceHeat || 0) + dt;
    if (s.surfaceHeat > 12) {
      s.surfaceHeat = 0;
      s.hull = Math.max(0, s.hull - 2);
      addLog(
        s,
        "HEAT WARNING",
        "The hot ground is wearing the lander hull.",
        "HAZARD",
      );
    }
  }
  let closest = null, distance = 85;
  for (const site of surface.sites) {
    const d = Math.abs(site.x - rover.x);
    if (d < distance && !site.sampled) {
      closest = site;
      distance = d;
    }
  }
  rover.site = closest;
  if (keys.has("KeyE") && Math.abs(rover.speed) < 45 && rover.battery > 0) {
    if (closest) {
      rover.progress += dt;
      if (rover.progress >= 1.5) {
        sampleSite(s, closest);
        rover.progress = 0;
      }
    } else if (Math.abs(rover.x) < 85) {
      rover.progress += dt;
      if (rover.progress >= 1.2) {
        if (s.fuel < 4) {
          say(
            s,
            "LIFTOFF REQUIRES 4 FUEL",
            "Refine minerals from the hold before launch.",
          );
          rover.progress = 0;
        } else {
          s.fuel -= 4;
          s.days += .3;
          s.mode = "flight";
          s.landHold = 0;
          addLog(
            s,
            "ROVER RECOVERED",
            "Surface team aboard. Four fuel spent on ascent.",
            "SURFACE",
          );
        }
      }
    }
  } else rover.progress = Math.max(0, rover.progress - dt * 2);
  if (rover.battery <= 0 && !rover.warned) {
    rover.warned = true;
    addLog(
      s,
      "ROVER BATTERY EMPTY",
      "Emergency tow recovered the rover at a cost of one day.",
      "HAZARD",
    );
    s.days += 1;
    rover.x = 0;
    rover.battery = 15;
  }
}
export function sampleSite(s, site) {
  site.sampled = true;
  s.days += .2;
  s.data += 16;
  s.rover.battery = Math.max(0, s.rover.battery - 3);
  s.surfaceSpark = { x: site.x, time: 2 };
  if (site.reward === "minerals") s.cargo = Math.min(s.maxCargo, s.cargo + 8);
  if (site.reward === "hint") {
    const sys = s.systems[s.system];
    const edge = sys.edges.find((e) => !s.systems[e.to].visited);
    if (edge) s.systems[edge.to].known = 2;
  }
  s.surfaceFinds = (s.surfaceFinds || 0) + 1;
  addLog(s, site.name + " SAMPLED", site.detail, "SURFACE");
  s.event = {
    title: site.name,
    detail: site.detail,
    reward: site.reward === "minerals"
      ? "+16 DATA  /  +8 MINERALS"
      : site.reward === "hint"
      ? "+16 DATA  /  ROUTE CHARTED"
      : "+16 DATA",
    time: 6,
  };
}
