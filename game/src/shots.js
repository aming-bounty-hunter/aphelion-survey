// Deterministic screenshot voyages use the same actions and simulation as live play.
import { act, stepWorld } from "./world.js";
function fly(s, seconds, keys = []) {
  const held = new Set(keys);
  for (let i = 0; i < Math.round(seconds * 60); i++) stepWorld(s, held, 1 / 60);
}
function scan(s) {
  act(s, "scan");
  fly(s, 1.05);
}
function go(s, id) {
  act(s, "map");
  act(s, "jump", id);
}
function approach(s, p) {
  s.target = p;
  s.autopilot = true;
  fly(s, 11);
}
export function stageShot(s, scene) {
  s.mode = "flight";
  scan(s);
  act(s, "interact");
  scan(s);
  scan(s);
  fly(s, .3, ["KeyW"]);
  if (scene === "cover") {
    s.zoom = .83;
    s.surveyCardTime = 0;
    return;
  }
  if (scene === "surface") {
    const p = s.systems[0].planets[0];
    approach(s, p);
    fly(s, 1.4, ["KeyE"]);
    if (s.mode === "surface") {
      fly(s, 2.5, ["KeyD"]);
      fly(s, .8);
      fly(s, 1.6, ["KeyE"]);
      fly(s, 6.1);
    }
    return;
  }
  if (scene === "survey") return;
  go(s, 1);
  scan(s);
  scan(s);
  scan(s);
  go(s, 5);
  scan(s);
  scan(s);
  scan(s);
  act(s, "map");
  s.selected =
    s.systems[s.system].edges.find((e) => e.to !== 1 && e.to !== 0).to;
}
