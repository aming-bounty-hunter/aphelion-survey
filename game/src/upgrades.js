// Station upgrades trade survey data for lasting changes to Lantern's capabilities.
import { addLog, say } from "./log.js";
export const upgrades = [{
  name: "EXPANDED TANK",
  cost: 35,
  detail: "+30 fuel capacity",
  key: "tank",
}, {
  name: "EFFICIENT DRIVE",
  cost: 40,
  detail: "Jump fuel cost -25%",
  key: "drive",
}, {
  name: "LONG-RANGE SCANNER",
  cost: 30,
  detail: "+140 km scan radius",
  key: "scanner",
}, {
  name: "HULL PLATING",
  cost: 35,
  detail: "Halves hazard damage",
  key: "plating",
}, {
  name: "CARGO HOLD",
  cost: 25,
  detail: "+20 mineral capacity",
  key: "hold",
}];
export function buyUpgrade(s, index) {
  const u = upgrades[index];
  if (!u) return;
  if (s[u.key]) return say(s, "ALREADY INSTALLED", u.name + " is fitted.");
  if (s.data < u.cost) {
    return say(s, "INSUFFICIENT DATA", `Requires ${u.cost} data.`);
  }
  s.data -= u.cost;
  s[u.key] = true;
  if (u.key === "tank") {
    s.maxFuel += 30;
    s.fuel += 30;
  }
  if (u.key === "hold") s.maxCargo += 20;
  addLog(s, u.name + " INSTALLED", u.detail + ".", "STATION");
}
