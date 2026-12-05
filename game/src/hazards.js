// Asteroid impacts, radiation exposure and gravity assists alter the expedition's route budget.
import { addLog } from "./log.js";
export function updateHazards(s, dt) {
  const p = s.ship, sys = s.systems[s.system];
  s.hazardCooldown = Math.max(0, s.hazardCooldown - dt);
  if (sys.type === "storm" && s.hazardCooldown === 0) {
    s.hull = Math.max(0, s.hull - (s.plating ? 3 : 7));
    s.hazardCooldown = 8;
    s.shake = 8;
    addLog(s, "RADIATION FRONT", "Storm exposure damaged the hull.", "HAZARD");
  }
  if (sys.type === "comet" && !sys.cometHarvest && s.elapsed > 2) {
    sys.cometHarvest = true;
    s.cargo = Math.min(s.maxCargo, s.cargo + 5);
    addLog(
      s,
      "COMET TAIL SAMPLED",
      "Icy grains gathered from the passing tail.",
      "RESOURCE",
    );
  }
  const belt = sys.contacts.find((c) => c.type === "belt");
  if (
    Math.hypot(p.x - belt.x, p.y - belt.y) < 75 &&
    Math.hypot(p.vx, p.vy) > 65 && s.hazardCooldown === 0
  ) {
    s.hull = Math.max(0, s.hull - (s.plating ? 4 : 9));
    s.shake = 12;
    s.hazardCooldown = 6;
    addLog(
      s,
      "ASTEROID IMPACT",
      "High speed through the belt cost hull integrity.",
      "HAZARD",
    );
  }
  const planet = sys.planets[0], d = Math.hypot(p.x - planet.x, p.y - planet.y);
  if (
    d < planet.r + 75 && d > planet.r + 20 && Math.hypot(p.vx, p.vy) > 80 &&
    !sys.assist
  ) {
    sys.assist = true;
    const boost = sys.type === "gravity" ? 10 : 5;
    s.fuel = Math.min(s.maxFuel, s.fuel + boost);
    addLog(s, "GRAVITY ASSIST", `A close pass saved ${boost} fuel.`, "ROUTE");
  }
}
