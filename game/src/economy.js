// Jump costs, salvage conversion, repairs and station services.
import { addLog, say } from "./log.js";
export function routeCost(s, edge) {
  return Math.ceil(edge.cost * (s.drive ? .75 : 1));
}
export function jump(s, target) {
  const edge = s.systems[s.system].edges.find((e) => e.to === target);
  if (!edge) return say(s, "NO DIRECT ROUTE", "Select a linked system.");
  const cost = routeCost(s, edge);
  if (s.fuel < cost) {
    return say(s, "INSUFFICIENT FUEL", `This jump needs ${cost} fuel.`);
  }
  s.fuel -= cost;
  s.days += edge.days;
  s.system = target;
  const sys = s.systems[target];
  sys.visited = true;
  sys.known = 2;
  for (const e of sys.edges) {
    s.systems[e.to].known = Math.max(1, s.systems[e.to].known);
  }
  Object.assign(s.ship, { x: -100, y: 30, vx: 12, vy: 0, angle: 0 });
  Object.assign(s.camera, { x: -100, y: 30 });
  s.target = null;
  s.autopilot = false;
  s.mode = "flight";
  addLog(
    s,
    sys.name.toUpperCase() + " ARRIVAL",
    `${cost} fuel / ${edge.days} days. New contacts ahead.`,
    "ROUTE",
  );
  return true;
}
export function service(s, kind) {
  if (kind === "refuel") {
    if (s.fuel >= s.maxFuel - 1) {
      return say(s, "TANK FULL", "The fuel tank is already full.");
    }
    if (s.data < 15) {
      return say(s, "INSUFFICIENT DATA", "Refuel costs 15 data.");
    }
    s.data -= 15;
    s.fuel = s.maxFuel;
    addLog(
      s,
      "TANKS TOPPED OFF",
      "Tender filled the drive reserves.",
      "STATION",
    );
  }
  if (kind === "repair") {
    if (s.hull >= 100) return say(s, "HULL INTACT", "No repairs are needed.");
    if (s.data < 12) {
      return say(s, "INSUFFICIENT DATA", "Repairs cost 12 data.");
    }
    s.data -= 12;
    s.hull = 100;
    addLog(s, "HULL REPAIRED", "Station crews restored integrity.", "STATION");
  }
}
export function refine(s) {
  if (s.cargo < 5) {
    return say(s, "NO MINERALS", "Salvage or survey ice to collect minerals.");
  }
  if (s.fuel >= s.maxFuel - 1) {
    return say(s, "TANK FULL", "Save those minerals for later.");
  }
  s.cargo -= 5;
  s.fuel = Math.min(s.maxFuel, s.fuel + 7);
  s.days += .5;
  addLog(s, "MINERALS REFINED", "5 cargo converted to 7 fuel.", "RESOURCE");
}
