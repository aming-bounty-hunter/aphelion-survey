// Standalone sector chart: branching routes, readable jump costs and navigation legend.
import { routeCost } from "./economy.js";
import { intersects } from "./label-layout.js";
const icons = {
  anchorage: "✚",
  belt: "◆",
  ruins: "⌂",
  nebula: "✧",
  storm: "ϟ",
  gravity: "◉",
  comet: "✶",
  derelict: "◇",
  origin: "✦",
};
function text(c, t, x, y, size = 14, color = "#e7f4ef", weight = 700) {
  c.fillStyle = color;
  c.font = `${weight} ${size}px system-ui`;
  c.fillText(t, x, y);
}
export function drawMap(c, s) {
  c.fillStyle = "#061520";
  c.fillRect(0, 0, 1280, 800);
  const g = c.createRadialGradient(640, 340, 20, 640, 340, 700);
  g.addColorStop(0, "rgba(35,91,91,.25)");
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 800);
  text(c, "✦   APHELION  /  NAVIGATION", 40, 44, 18, "#94dfd0");
  text(c, "SECTOR CHART", 40, 101, 30);
  text(c, "THE APHELION REACH  /  CHOOSE YOUR ROUTE", 40, 128, 14, "#9bdad0");
  text(
    c,
    `FUEL ${Math.ceil(s.fuel)}   /   DAY ${
      Math.floor(s.days) + 1
    } OF 60   /   FRAGMENTS ${s.fragments} OF 3`,
    765,
    101,
    15,
    "#e9c693",
  );
  c.strokeStyle = "rgba(113,194,188,.08)";
  for (let x = 50; x < 1240; x += 80) {
    c.beginPath();
    c.moveTo(x, 155);
    c.lineTo(x, 650);
    c.stroke();
  }
  for (let y = 170; y < 650; y += 80) {
    c.beginPath();
    c.moveTo(40, y);
    c.lineTo(1240, y);
    c.stroke();
  }
  const current = s.systems[s.system], costBoxes = [];
  for (const a of s.systems) {
    for (const e of a.edges) {
      if (e.to < a.id) continue;
      const b = s.systems[e.to],
        active = (a.id === s.system && b.id === s.selected) ||
          (b.id === s.system && a.id === s.selected);
      c.strokeStyle = active
        ? "#f3cb92"
        : a.known && b.known
        ? "rgba(117,213,200,.52)"
        : "rgba(107,136,144,.24)";
      c.lineWidth = active ? 3 : 1.3;
      c.setLineDash(active ? [] : [5, 7]);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
      c.setLineDash([]);
      if (a.id === s.system || b.id === s.system) {
        const label = `${routeCost(s, e)}F  ${e.days}D${e.danger ? " !" : ""}`,
          mx = (a.x + b.x) / 2,
          my = (a.y + b.y) / 2;
        let box;
        for (const offset of [0, -20, 20, -40, 40]) {
          const candidate = { x: mx - 30, y: my - 10 + offset, w: 68, h: 19 };
          if (
            !costBoxes.some((q) => intersects(candidate, q)) &&
            !s.systems.some((n) =>
              intersects(candidate, { x: n.x - 65, y: n.y - 30, w: 130, h: 92 })
            )
          ) {
            box = candidate;
            break;
          }
        }
        if (box) {
          costBoxes.push(box);
          c.fillStyle = "#09232b";
          c.fillRect(box.x, box.y, box.w, box.h);
          text(
            c,
            label,
            box.x + 4,
            box.y + 14,
            11,
            active ? "#ffe0a9" : "#c3dcd5",
          );
        }
      }
    }
  }
  for (const n of s.systems) {
    const selected = n.id === s.selected,
      color = n.visited
        ? "#8ce8d2"
        : n.known === 2
        ? "#efc58e"
        : n.known
        ? "#95aeb4"
        : "#435961";
    c.fillStyle = color;
    c.shadowColor = color;
    c.shadowBlur = selected ? 18 : 5;
    c.beginPath();
    c.arc(n.x, n.y, selected ? 17 : 13, 0, 7);
    c.fill();
    c.shadowBlur = 0;
    c.strokeStyle = n.id === s.system
      ? "#ffffff"
      : selected
      ? "#f6d39d"
      : "rgba(166,225,211,.35)";
    c.lineWidth = n.id === s.system ? 3 : 1.5;
    c.beginPath();
    c.arc(n.x, n.y, selected || n.id === s.system ? 25 : 20, 0, 7);
    c.stroke();
    text(
      c,
      n.known ? (icons[n.type] || "✧") : "?",
      n.x - 5,
      n.y + 5,
      14,
      "#08202a",
      800,
    );
    c.textAlign = "center";
    text(
      c,
      n.known ? n.name.toUpperCase() : "UNKNOWN",
      n.x,
      n.y + 39,
      14,
      n.known ? "#e8f5f0" : "#789398",
      800,
    );
    text(
      c,
      n.id === s.system
        ? "YOU ARE HERE"
        : n.id === 15
        ? "FINAL SIGNAL ZONE"
        : n.known && n.fragment && !n.fragmentFound
        ? "SIGNAL RUMOUR"
        : n.visited
        ? "VISITED"
        : n.known === 2
        ? "CHARTED"
        : n.known
        ? "RUMOURED"
        : "UNCHARTED",
      n.x,
      n.y + 55,
      10,
      n.id === s.system ? "#ffdc9c" : "#91b9b1",
    );
    c.textAlign = "left";
  }
  c.fillStyle = "#0b2530";
  c.fillRect(30, 663, 1220, 31);
  text(
    c,
    "● VISITED    ● CHARTED    ● RUMOURED    ● UNKNOWN       ! HAZARD       ✚ STATION       ✦ FINAL SIGNAL",
    45,
    684,
    13,
    "#b3d5cd",
  );
  const selected = s.systems[s.selected],
    edge = current.edges.find((e) => e.to === selected.id);
  c.fillStyle = "#0a202a";
  c.fillRect(30, 704, 1220, 74);
  c.strokeStyle = "#52716c";
  c.strokeRect(30.5, 704.5, 1219, 73);
  text(
    c,
    `ROUTE PREVIEW  /  ${
      selected.known ? selected.name.toUpperCase() : "UNKNOWN SIGNAL"
    }`,
    50,
    731,
    18,
  );
  text(
    c,
    edge
      ? `${routeCost(s, edge)} FUEL  •  ${edge.days} DAYS  •  ${
        edge.danger ? "HAZARD REPORTED" : "CLEAR CORRIDOR"
      }  •  ${s.fuel >= routeCost(s, edge) ? "IN RANGE" : "INSUFFICIENT FUEL"}`
      : "NO DIRECT ROUTE FROM CURRENT SYSTEM",
    50,
    757,
    14,
    edge ? "#efc795" : "#a2b9b8",
  );
  text(c, "CLICK SYSTEM  /  ENTER JUMP  /  M CLOSE", 875, 757, 13, "#9adbd1");
  s.chartCostBoxes = costBoxes;
}
