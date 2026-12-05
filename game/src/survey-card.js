// Deterministic planetary readings and a compact holographic survey dossier.
import { random } from "./universe.js";
const atmosphere = {
  ocean: "NITROGEN / WATER",
  desert: "CO₂ / ARGON",
  ice: "NITROGEN / METHANE",
  lava: "SULPHUR / CO₂",
  rock: "TRACE ARGON",
  gas: "HYDROGEN / HELIUM",
  ruin: "OXYGEN / NITROGEN",
};
export function planetReadings(s, p) {
  const r = random(s.seed * 821 + s.system * 41 + p.id * 313 + 17);
  return {
    radius: Math.round(2400 + r() * 6800),
    gravity: (.35 + r() * 1.45).toFixed(2),
    temperature: Math.round(
      (p.type === "lava"
        ? 260
        : p.type === "ice"
        ? -130
        : p.type === "desert"
        ? 35
        : -25) + r() * 70,
    ),
    life: p.type === "ocean"
      ? "MICROBIAL TRACES"
      : p.type === "ruin"
      ? "INDIRECT SIGNAL"
      : "NONE DETECTED",
    atmosphere: atmosphere[p.type],
    minerals: .35 + r() * .6,
    volatiles: .2 + r() * .75,
    anomaly: p.type === "ruin" || (s.system + p.id) % 3 === 0,
  };
}
export function drawSurveyCard(c, s, p) {
  if (!p || p.level < 2) return;
  const v = planetReadings(s, p), x = 278, y = 95, w = 400, h = 278;
  c.fillStyle = "rgba(3,20,29,.94)";
  c.fillRect(x, y, w, h);
  c.strokeStyle = "#6fdccf";
  c.strokeRect(x + .5, y + .5, w - 1, h - 1);
  c.fillStyle = "#8ce4d4";
  c.font = "800 13px system-ui";
  c.fillText("PLANETARY SURVEY  /  VERIFIED", x + 18, y + 25);
  c.font = "800 25px system-ui";
  c.fillStyle = "#f2f7ef";
  c.fillText(p.name.toUpperCase(), x + 18, y + 56);
  c.font = "700 14px system-ui";
  c.fillStyle = "#efc995";
  c.fillText(p.type.toUpperCase() + " WORLD", x + 230, y + 55);
  c.fillStyle = "#a8c7c3";
  c.font = "600 14px system-ui";
  const rows = [
    ["RADIUS", `${v.radius.toLocaleString()} KM`],
    ["GRAVITY", `${v.gravity} G`],
    ["ATMOSPHERE", v.atmosphere],
    ["SURFACE TEMP", `${v.temperature}° C`],
    ["LIFE SIGNS", v.life],
    ["SURFACE SITES", "5 POTENTIAL"],
  ];
  rows.forEach(([a, b], i) => {
    const yy = y + 86 + i * 25;
    c.fillStyle = "#87aaa9";
    c.fillText(a, x + 18, yy);
    c.fillStyle = "#e9f6ef";
    c.fillText(b, x + 159, yy);
  });
  c.font = "800 13px system-ui";
  c.fillStyle = v.anomaly ? "#f4c88d" : "#89d8cb";
  c.fillText(
    v.anomaly ? "✦ ANOMALY DETECTED" : "◆ RESOURCE SIGNATURES",
    x + 18,
    y + 252,
  );
  c.fillStyle = "#284950";
  c.fillRect(x + 255, y + 240, 115, 6);
  c.fillStyle = "#83dec8";
  c.fillRect(x + 255, y + 240, 115 * v.minerals, 6);
  c.fillStyle = "#284950";
  c.fillRect(x + 255, y + 252, 115, 6);
  c.fillStyle = "#eac18f";
  c.fillRect(x + 255, y + 252, 115 * v.volatiles, 6);
}
