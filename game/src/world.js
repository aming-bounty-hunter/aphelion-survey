// Expedition state, action routing, clock and mission-ending conditions.
import { createUniverse, random } from "./universe.js";
import { updateShip } from "./ship.js";
import { updateHazards } from "./hazards.js";
import { interact, scan } from "./scan.js";
import { jump, refine, service } from "./economy.js";
import { buyUpgrade } from "./upgrades.js";
import { resolveAnomaly } from "./anomalies.js";
import { addLog, say } from "./log.js";
import { landOnWorld, stepSurface } from "./surface-scene.js";
import { nearestContact } from "./ship.js";
export function createWorld(seed = 1) {
  const s = {
    seed,
    random: random(seed + 731),
    systems: createUniverse(seed),
    system: 0,
    ship: { x: -100, y: 30, vx: 12, vy: 0, angle: -.12, thrust: false },
    camera: { x: -100, y: 30 },
    pointer: { x: 640, y: 400 },
    target: null,
    autopilot: false,
    mouseSteer: false,
    fuel: 100,
    maxFuel: 100,
    hull: 100,
    data: 45,
    cargo: 0,
    maxCargo: 20,
    days: 0,
    fragments: 0,
    mode: "title",
    ring: 0,
    scanCooldown: 0,
    hazardCooldown: 0,
    shake: 0,
    log: [],
    particles: [],
    banner: null,
    message: null,
    selected: 1,
    elapsed: 0,
    zeroFuelTime: 0,
    muted: false,
    zoom: 1,
    showHints: true,
    landHold: 0,
    surfaceFinds: 0,
    event: null,
  };
  addLog(
    s,
    "SURVEY BEGINS",
    "Find three fragments and trace their origin.",
    "MISSION",
  );
  return s;
}
function landingCandidate(s) {
  const target = s.target;
  if (target?.r) {
    const distance = Math.hypot(target.x - s.ship.x, target.y - s.ship.y) -
      target.r;
    if (distance < 190) return { contact: target, distance };
  }
  return nearestContact(s);
}
export function stepWorld(s, keys, dt) {
  if (s.mode === "surface") {
    stepSurface(s, keys, dt);
    return;
  }
  if (s.mode !== "flight") return;
  s.elapsed += dt;
  s.days += dt / 45;
  const near = landingCandidate(s);
  const world = near.contact;
  if (
    keys.has("KeyE") && world && world.r && world.level >= 2 &&
    near.distance < 190 && s.system !== 15
  ) {
    s.landHold += dt;
    if (s.landHold >= 1.2) landOnWorld(s, world);
  } else s.landHold = 0;
  if (s.mode !== "flight") return;
  updateShip(s, keys, dt);
  updateHazards(s, dt);
  s.camera.x += (s.ship.x - s.camera.x) * Math.min(1, dt * 2.4);
  s.camera.y += (s.ship.y - s.camera.y) * Math.min(1, dt * 2.4);
  s.scanCooldown = Math.max(0, s.scanCooldown - dt);
  s.shake = Math.max(0, s.shake - dt * 18);
  if (s.ring > 0) {
    s.ring += dt * 440;
    if (s.ring > 680) s.ring = 0;
  }
  if (s.surveyCardTime) s.surveyCardTime -= dt;
  if (s.event) s.event.time -= dt;
  if (s.banner) s.banner.time -= dt;
  if (s.message) s.message.time -= dt;
  s.zeroFuelTime = s.fuel <= 0 ? s.zeroFuelTime + dt : 0;
  if (s.days >= 60 || s.zeroFuelTime >= 10 || s.hull <= 0) {
    s.mode = "stranded";
    addLog(
      s,
      "EXPEDITION LOST",
      s.hull <= 0
        ? "Lantern lost hull integrity."
        : s.days >= 60
        ? "The mission clock ran out."
        : "Lantern is adrift without fuel.",
      "MISSION",
    );
  }
}
export function act(s, action, arg) {
  if (action === "land" && s.mode === "flight") {
    const n = landingCandidate(s);
    if (s.system !== 15 && n.contact && n.contact.r && n.distance < 190) {
      return landOnWorld(s, n.contact);
    }
    return say(s, "OUT OF RANGE", "Approach a surveyed world to land.");
  }
  if (action === "scan" && s.mode === "flight") return scan(s);
  if (action === "interact" && s.mode === "flight") return interact(s);
  if (action === "refine" && s.mode === "flight") return refine(s);
  if (action === "map" && (s.mode === "flight" || s.mode === "map")) {
    s.mode = s.mode === "map" ? "flight" : "map";
    return;
  }
  if (action === "station" && s.mode === "flight") {
    if (s.systems[s.system].type === "anchorage") s.mode = "station";
    else {say(
        s,
        "NO STATION IN SYSTEM",
        "Find an anchorage on the sector chart.",
      );}
    return;
  }
  if (action === "service" && s.mode === "station") return service(s, arg);
  if (action === "upgrade" && s.mode === "station") return buyUpgrade(s, arg);
  if (action === "choice" && s.mode === "anomaly") {
    return resolveAnomaly(s, arg);
  }
  if (action === "jump" && s.mode === "map") return jump(s, arg);
}
