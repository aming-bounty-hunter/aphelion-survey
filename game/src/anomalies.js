// Four unstable contacts offer different risks whose consequences persist between systems.
import { addLog } from "./log.js";
export const anomalyChoices = [
  {
    name: "WHISPERING FOLD",
    intro: "The fold carries a route through impossible space.",
    risk: "Gain 18 fuel and 35 data; lose 12 hull.",
    safe: "Gain 18 data safely; spend an extra day.",
    fuel: 18,
    data: 35,
    damage: 12,
  },
  {
    name: "RESONANT ENGINE",
    intro: "An abandoned engine is still gathering stellar wind.",
    risk: "Gain 26 fuel and 20 data; lose 18 hull.",
    safe: "Gain 22 data safely; spend an extra day.",
    fuel: 26,
    data: 20,
    damage: 18,
  },
  {
    name: "MEMORY TIDE",
    intro: "The signal repeats a lost expedition’s last bearing.",
    risk: "Gain 12 fuel and 45 data; lose 8 hull.",
    safe: "Gain 18 data safely; spend an extra day.",
    fuel: 12,
    data: 45,
    damage: 8,
  },
  {
    name: "GLASS CURRENT",
    intro: "Bright fragments orbit a tear in the local gravity field.",
    risk: "Gain 22 fuel and 25 data; lose 15 hull.",
    safe: "Gain 18 data safely; spend an extra day.",
    fuel: 22,
    data: 25,
    damage: 15,
  },
];
export function resolveAnomaly(s, choice) {
  const c = s.systems[s.system].contacts.find((x) => x.type === "anomaly");
  if (!c || c.used) return;
  const profile = anomalyChoices[s.system % anomalyChoices.length];
  c.used = true;
  s.days += 1;
  s.anomalyChoices = (s.anomalyChoices || 0) + 1;
  if (choice === 1) {
    s.hull = Math.max(0, s.hull - profile.damage);
    s.data += profile.data;
    s.fuel = Math.min(s.maxFuel, s.fuel + profile.fuel);
    for (const e of s.systems[s.system].edges) {
      s.systems[e.to].known = Math.max(2, s.systems[e.to].known);
    }
    addLog(
      s,
      profile.name + " CROSSED",
      `${profile.fuel} fuel recovered; hull -${profile.damage}. Routes charted.`,
      "ANOMALY",
    );
  } else {
    s.data += s.system % 4 === 1 ? 22 : 18;
    s.days += 1;
    addLog(
      s,
      profile.name + " OBSERVED",
      "A safe reading yields data, at the cost of a day.",
      "ANOMALY",
    );
  }
  s.mode = "flight";
}
