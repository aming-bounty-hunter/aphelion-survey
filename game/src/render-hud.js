// Flight instruments, mission log, discovery banners and interactive service panels.
import { drawMinimap } from "./minimap.js";
import { upgrades } from "./upgrades.js";
import { routeCost } from "./economy.js";
import { anomalyChoices } from "./anomalies.js";
import { intersects } from "./label-layout.js";
const C = {
  white: "#e8f6f2",
  teal: "#91e5d5",
  muted: "#9ab7ba",
  gold: "#f2ca92",
  dim: "#061824",
};
function panel(c, x, y, w, h) {
  c.fillStyle = "rgba(4,19,30,.91)";
  c.fillRect(x, y, w, h);
  c.strokeStyle = "rgba(145,211,205,.3)";
  c.lineWidth = 1;
  c.strokeRect(x + .5, y + .5, w - 1, h - 1);
}
function text(c, t, x, y, size = 14, color = C.white, weight = 500) {
  c.font = `${weight} ${size}px system-ui`;
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function bar(c, x, y, w, value, color) {
  c.fillStyle = "#29434a";
  c.fillRect(x, y, w, 7);
  c.fillStyle = color;
  c.fillRect(x, y, w * Math.max(0, Math.min(1, value)), 7);
}
function cut(c, t, w) {
  let clipped = false;
  while (c.measureText(t + (clipped ? "…" : "")).width > w && t.length > 3) {
    t = t.slice(0, -1);
    clipped = true;
  }
  return t + (clipped ? "…" : "");
}
export function drawHud(c, s) {
  c.fillStyle = "rgba(2,15,25,.94)";
  c.fillRect(0, 0, 1280, 75);
  c.strokeStyle = "#30505a";
  c.beginPath();
  c.moveTo(0, 74.5);
  c.lineTo(1280, 74.5);
  c.stroke();
  text(c, "✦", 24, 45, 26, C.teal, 800);
  text(c, "APHELION", 58, 33, 21, C.white, 850);
  text(c, "S U R V E Y", 59, 54, 12, C.teal, 800);
  text(c, "CURRENT SYSTEM", 256, 24, 12, C.muted, 700);
  text(c, s.systems[s.system].name.toUpperCase(), 256, 49, 20, C.white, 800);
  text(c, "EXPEDITION CLOCK", 548, 24, 12, C.muted, 700);
  text(
    c,
    `DAY ${String(Math.floor(s.days) + 1).padStart(2, "0")} / 60`,
    548,
    49,
    20,
    C.white,
    800,
  );
  text(c, "SURVEY DATA", 775, 24, 12, C.muted, 700);
  text(c, `${String(s.data).padStart(3, "0")} ◈`, 775, 49, 22, C.gold, 800);
  text(c, "CARGO", 967, 24, 12, C.muted, 700);
  text(c, `${s.cargo} / ${s.maxCargo}`, 967, 49, 20, C.white, 800);
  text(c, "THE APHELION REACH", 1100, 43, 12, C.teal, 800);
  panel(c, 20, 91, 228, 161);
  text(c, "LANTERN  /  SHIP STATUS", 34, 113, 12, C.muted, 800);
  text(c, "FUEL", 34, 141, 16, C.white, 750);
  text(c, `${Math.ceil(s.fuel)} / ${s.maxFuel}`, 143, 141, 16, C.teal, 800);
  bar(c, 34, 150, 199, s.fuel / s.maxFuel, C.teal);
  text(c, "HULL", 34, 181, 16, C.white, 750);
  text(
    c,
    `${Math.ceil(s.hull)}%`,
    181,
    181,
    16,
    s.hull < 30 ? C.gold : C.white,
    800,
  );
  bar(c, 34, 190, 199, s.hull / 100, "#e8c18c");
  const costs = s.systems[s.system].edges.map((e) => routeCost(s, e));
  text(
    c,
    `NEXT JUMP  ${Math.min(...costs)}–${Math.max(...costs)} FUEL`,
    34,
    225,
    12,
    C.muted,
    700,
  );
  text(
    c,
    s.hull < 45
      ? "CREW: HULL REPAIRS URGENT"
      : s.fuel < 25
      ? "CREW: WATCHING THE GAUGE"
      : "CREW: ALL SYSTEMS STEADY",
    34,
    243,
    12,
    C.teal,
    700,
  );
  panel(c, 20, 263, 228, 103);
  text(c, "EXPEDITION  /  SIGNAL ORIGIN", 34, 285, 12, C.muted, 800);
  text(c, `${s.fragments} / 3`, 34, 319, 26, C.white, 800);
  text(c, "FRAGMENTS", 114, 319, 13, C.teal, 800);
  text(
    c,
    s.fragments >= 3 ? "Origin bearing resolved" : "Deep scan distant systems",
    34,
    344,
    12,
    C.muted,
    600,
  );
  drawMinimap(c, s, 20, 378);
  const target = s.target;
  if (target) {
    panel(c, 20, 515, 228, 130);
    const dist = Math.max(
      0,
      Math.hypot(target.x - s.ship.x, target.y - s.ship.y) - (target.r || 0),
    );
    text(c, "TARGET LOCK", 34, 537, 12, C.muted, 800);
    text(c, target.name.toUpperCase(), 34, 559, 14, C.gold, 750);
    text(
      c,
      `${Math.round(dist)} KM  /  ETA ${Math.ceil(dist / 100)}S`,
      34,
      580,
      12,
      C.white,
      700,
    );
    text(
      c,
      `EST. ${Math.ceil(dist / 100 * 2)} FUEL  /  Q AUTO`,
      34,
      598,
      12,
      C.teal,
      700,
    );
    if (target.r && target.level >= 2) {
      text(c, "HOLD E / CLICK LAND", 34, 627, 13, C.gold, 800);
    }
  }
  panel(c, 990, 91, 270, 358);
  text(c, "FIELD LOG", 1007, 119, 18, C.white, 800);
  text(c, "LATEST TRANSMISSIONS", 1007, 138, 12, C.teal, 800);
  c.strokeStyle = "#29454d";
  c.beginPath();
  c.moveTo(1007, 149);
  c.lineTo(1243, 149);
  c.stroke();
  let y = 170;
  for (const e of s.log.slice(0, 5)) {
    text(
      c,
      `${String(e.day).padStart(2, "0")} / ${e.kind}`,
      1007,
      y,
      12,
      C.teal,
      800,
    );
    c.font = "750 18px system-ui";
    text(c, cut(c, e.title, 233), 1007, y + 21, 18, C.white, 750);
    c.font = "14px system-ui";
    text(c, cut(c, e.detail, 233), 1007, y + 39, 14, C.muted);
    y += 56;
  }
  panel(c, 990, 460, 270, 87);
  text(c, "SCAN ARRAY", 1007, 482, 12, C.muted, 800);
  text(
    c,
    `LEVEL ${s.systems[s.system].scanLevel || 0} / 3`,
    1007,
    506,
    17,
    C.white,
    800,
  );
  text(
    c,
    s.systems[s.system].type === "nebula"
      ? "NEBULA / SCANS COST +2 FUEL"
      : "SPACE  /  PING → SURVEY → DEEP",
    1007,
    529,
    12,
    C.teal,
    800,
  );
  if (s.showHints) {
    c.fillStyle = "rgba(3,17,27,.95)";
    c.fillRect(0, 762, 1280, 38);
    text(
      c,
      "W THRUST   A/D TURN   S BRAKE   SPACE SCAN   E INTERACT   M CHART   F STATION   C REFINE   H HELP",
      22,
      786,
      13,
      C.white,
      700,
    );
    text(c, "+ / − ZOOM  /  K HINTS", 1045, 786, 12, C.teal, 800);
  }
  if (s.message && s.message.time > 0) {
    panel(c, 304, 679, 600, 62);
    text(c, s.message.title, 322, 704, 15, C.gold, 800);
    text(c, s.message.detail, 322, 726, 13, C.white);
  }
}
export function drawBanner(c, s) {
  const event = s.event && s.event.time > 0 ? s.event : null,
    banner = s.banner && s.banner.time > 0 ? s.banner : null;
  if (!event && !banner) return;
  const w = 560,
    h = event ? 86 : 62,
    candidates = [{ x: 310, y: 668, w, h }, { x: 310, y: 580, w, h }, {
      x: 360,
      y: 92,
      w,
      h,
    }];
  const box = candidates.find((b) =>
    !(s.bodyBoxes || []).some((o) => intersects(b, o)) &&
    !(s.labelBoxes || []).some((o) => intersects(b, o)) &&
    !(s.surveyCardTime > 0 && intersects(b, { x: 278, y: 95, w: 400, h: 278 }))
  );
  if (!box) return;
  panel(c, box.x, box.y, w, h);
  if (event) {
    c.strokeStyle = "rgba(144,235,218,.7)";
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6,
        px = box.x + 28 + Math.cos(angle) * 16,
        py = box.y + 25 + Math.sin(angle) * 16;
      c.beginPath();
      c.moveTo(px, py);
      c.lineTo(px + Math.cos(angle) * 8, py + Math.sin(angle) * 8);
      c.stroke();
    }
    text(
      c,
      "DISCOVERY  /  " + event.title,
      box.x + 52,
      box.y + 28,
      19,
      C.gold,
      800,
    );
    text(c, event.detail, box.x + 20, box.y + 51, 14, C.white);
    text(c, event.reward, box.x + 20, box.y + 73, 13, C.teal, 800);
  } else {
    text(c, "✦  " + banner.title, box.x + 20, box.y + 27, 19, C.gold, 800);
    text(c, banner.detail, box.x + 20, box.y + 49, 13, C.white);
  }
}
export function drawOverlay(c, s) {
  c.fillStyle = "rgba(2,10,19,.77)";
  c.fillRect(0, 75, 1280, 725);
  panel(c, 260, 155, 760, 510);
  if (s.mode === "title" || s.mode === "help") {
    text(c, "A LANTERN IN THE DARK", 300, 200, 14, C.teal, 800);
    text(c, "APHELION SURVEY", 300, 257, 42, C.white, 850);
    text(
      c,
      "A forgotten signal is calling from beyond the chart.",
      300,
      292,
      17,
      C.muted,
    );
    text(
      c,
      "DEEP SCAN 3 FRAGMENTS  /  FIND THE ORIGIN",
      300,
      332,
      17,
      C.gold,
      800,
    );
    text(
      c,
      "W thrust · A/D turn · S brake · Space scan · hold E land",
      300,
      378,
      16,
      C.white,
      650,
    );
    text(
      c,
      "Click a contact to target · Q or double-click for autopilot",
      300,
      410,
      16,
      C.white,
      650,
    );
    text(
      c,
      "Hold right mouse or T to steer · M chart · F station",
      300,
      442,
      16,
      C.white,
      650,
    );
    text(
      c,
      "Rover: A/D drive · hold E sample / ascend · wheel zoom",
      300,
      474,
      16,
      C.white,
      650,
    );
    text(
      c,
      "Scan three times in fragment systems. Balance fuel, hull and days.",
      300,
      520,
      14,
      C.muted,
    );
    text(
      c,
      s.mode === "title" ? "PRESS ENTER TO BEGIN" : "PRESS H TO RETURN",
      300,
      598,
      19,
      C.teal,
      800,
    );
    return;
  }
  if (s.mode === "station") {
    text(
      c,
      s.systems[s.system].name.toUpperCase() + "  /  ANCHORAGE",
      300,
      195,
      14,
      C.teal,
      800,
    );
    text(c, "STATION SERVICES", 300, 238, 32, C.white, 800);
    text(c, `AVAILABLE DATA  ${s.data} ◈`, 720, 237, 17, C.gold, 800);
    text(c, "1   REFUEL TANK", 300, 287, 17, C.white, 750);
    text(c, "15 DATA", 840, 287, 15, C.gold, 750);
    text(c, "2   REPAIR HULL", 300, 322, 17, C.white, 750);
    text(c, "12 DATA", 840, 322, 15, C.gold, 750);
    upgrades.forEach((u, i) => {
      const y = 365 + i * 43;
      text(c, `${i + 3}   ${u.name}`, 300, y, 16, C.white, 750);
      text(c, u.detail, 575, y, 13, C.muted);
      text(
        c,
        s[u.key] ? "INSTALLED" : `${u.cost} DATA`,
        840,
        y,
        14,
        C.gold,
        750,
      );
    });
    text(
      c,
      "PRESS 1–7 TO PURCHASE  /  F OR ESC TO DEPART",
      300,
      625,
      14,
      C.teal,
      800,
    );
    return;
  }
  if (s.mode === "anomaly") {
    const profile = anomalyChoices[s.system % 4];
    text(
      c,
      "CONTACT  /  " +
        s.systems[s.system].contacts.find((p) => p.type === "anomaly").name
          .toUpperCase(),
      300,
      204,
      14,
      C.teal,
      800,
    );
    text(c, profile.name, 300, 259, 34, C.white, 800);
    text(c, profile.intro, 300, 300, 17, C.muted);
    text(c, "1   DIVE INTO THE FOLD", 300, 372, 20, C.gold, 800);
    text(c, profile.risk, 300, 400, 15, C.white);
    text(c, "2   OBSERVE FROM A DISTANCE", 300, 465, 20, C.teal, 800);
    text(c, profile.safe, 300, 493, 15, C.white);
    text(c, "CHOOSE 1 OR 2", 300, 600, 18, C.white, 800);
    return;
  }
  const win = s.mode === "win";
  text(
    c,
    win ? "TRANSMISSION COMPLETE" : "EXPEDITION STATUS",
    300,
    215,
    14,
    C.teal,
    800,
  );
  text(
    c,
    win
      ? "THE REACH REMEMBERS"
      : s.mode === "paused"
      ? "PAUSED"
      : "LANTERN ADRIFT",
    300,
    280,
    35,
    C.white,
    800,
  );
  text(
    c,
    win
      ? "Your discoveries will guide the next explorers home."
      : s.mode === "paused"
      ? "The expedition clock is stopped."
      : "The expedition is over, but the stars remain.",
    300,
    325,
    17,
    C.muted,
  );
  text(
    c,
    `SYSTEMS ${
      s.systems.filter((a) => a.visited).length
    } / 16    FRAGMENTS ${s.fragments}    DATA ${s.data}    SITES ${s.surfaceFinds}`,
    300,
    395,
    17,
    C.teal,
    800,
  );
  if (win) {
    text(
      c,
      `EXPEDITION RATING  ${
        s.days < 35 && s.hull > 50 ? "A / PATHFINDER" : "B / SURVEYOR"
      }`,
      300,
      450,
      20,
      C.gold,
      800,
    );
  }
  text(
    c,
    s.mode === "paused" ? "PRESS P TO RESUME" : "PRESS R TO BEGIN AGAIN",
    300,
    580,
    20,
    C.white,
    800,
  );
}
