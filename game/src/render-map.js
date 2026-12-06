// Sector chart: branching routes, jump costs, fragment bearings, contract and vault markers, route preview.
import { PALETTE as P, KIND_COLORS, drawText, drawPanel, drawKeyHint, roundRectPath, setFont, fillCircle,
  strokeCircle, fillShape, strokeShape, drawGlow } from './ui-kit.js';
import { routeCost } from './economy.js';
import { intersects } from './label-layout.js';
import { candidateOriginSystems, signalProgress, FRAGMENTS_NEEDED, ORIGIN_SYSTEM } from './triangulation.js';
import { contractTargets } from './contracts.js';
import { crewSkillActive } from './crew.js';

export function drawMap(c, s) {
  c.fillStyle = '#05131d';
  c.fillRect(0, 0, 1280, 800);
  drawGlow(c, 640, 380, 720, 'rgba(35, 96, 96, 0.3)');
  c.fillStyle = 'rgba(113, 194, 188, 0.07)';
  for (let x = 50; x < 1240; x += 80) c.fillRect(x, 140, 1, 528);
  for (let y = 160; y < 668; y += 80) c.fillRect(30, y, 1220, 1);
  drawText(c, '✦  APHELION  /  NAVIGATION', 34, 40, 17, P.teal, 800);
  drawText(c, 'SECTOR CHART', 34, 92, 36, P.ink, 850);
  drawText(c, 'THE APHELION REACH  ·  CHOOSE YOUR ROUTE', 34, 122, 17, P.muted, 700);
  drawText(c, `FUEL ${Math.ceil(s.fuel)}   ·   DAY ${Math.floor(s.days) + 1} OF 60   ·   BEARINGS ${signalProgress(s)} OF ${FRAGMENTS_NEEDED}`, 1246, 92, 20, P.gold, 850, 'right');
  drawText(c, s.originFixed ? 'ORIGIN TRIANGULATED' : 'EACH FRAGMENT CASTS A BEARING TOWARD THE ORIGIN', 1246, 122, 16, s.originFixed ? P.gold : P.muted, 700, 'right');
  c.save();
  c.beginPath();
  c.rect(30, 140, 1220, 528);
  c.clip();
  drawBearingWedges(c, s);
  s.chartCostBoxes = drawRoutes(c, s);
  if (!s.originFixed) {
    c.setLineDash([4, 5]);
    for (const sys of candidateOriginSystems(s)) strokeCircle(c, sys.x, sys.y, 34, `rgba(255, 196, 120, ${0.5 + Math.sin(s.elapsed * 3) * 0.2})`, 2);
    c.setLineDash([]);
  }
  c.restore();
  for (const n of s.systems) drawSystemNode(c, s, n);
  drawMarkers(c, s);
  drawRoutePreview(c, s);
}

const ICONS = { anchorage: '✚', belt: '◆', ruins: '⌂', nebula: '✧', storm: 'ϟ', gravity: '◉', comet: '✶', derelict: '◇', origin: '✦' };
const NOTES = {
  anchorage: 'STATION: REFUEL, REPAIR, CONTRACTS', belt: 'ASTEROID BELT: SLOW DOWN NEAR ROCKS',
  ruins: 'ANCIENT RUINS ON THE PRIMARY WORLD', nebula: 'NEBULA: SCANS COST 2 MORE FUEL',
  storm: 'FLARE STAR: SHELTER FROM ERUPTIONS', gravity: 'GRAVITY WELL: SLINGSHOTS REFUND FUEL',
  derelict: 'DEBRIS FIELD: THREAD IT SLOWLY', comet: 'COMET: FREE MINERALS IN ITS TAIL', origin: 'THE SIGNAL ORIGIN',
};

// Each recovered fragment throws a cone toward the origin; where the cones cross, the source hides.
function drawBearingWedges(c, s) {
  for (const b of s.bearings || []) {
    const from = s.systems[b.from];
    const spread = Math.max(0.015, b.spread);
    const g = c.createRadialGradient(from.x, from.y, 10, from.x, from.y, 1100);
    g.addColorStop(0, 'rgba(255, 181, 101, 0.30)');
    g.addColorStop(1, 'rgba(255, 181, 101, 0.02)');
    fillShape(c, [from.x, from.y, from.x + Math.cos(b.angle - spread) * 1500, from.y + Math.sin(b.angle - spread) * 1500,
      from.x + Math.cos(b.angle + spread) * 1500, from.y + Math.sin(b.angle + spread) * 1500], g);
    c.setLineDash([10, 6]);
    strokeShape(c, [from.x, from.y, from.x + Math.cos(b.angle) * 1500, from.y + Math.sin(b.angle) * 1500], 'rgba(255, 196, 120, 0.75)', 1.5, false);
    c.setLineDash([]);
  }
}

function drawRoutes(c, s) {
  const boxes = [];
  const nodes = s.systems.map((n) => ({ x: n.x - 70, y: n.y - 28, w: 140, h: 96 }));
  for (const a of s.systems) {
    for (const e of a.edges) {
      if (e.to < a.id) continue;
      const b = s.systems[e.to];
      const active = (a.id === s.system && b.id === s.selected) || (b.id === s.system && a.id === s.selected);
      const local = a.id === s.system || b.id === s.system;
      c.setLineDash(active || local ? [] : [5, 7]);
      strokeShape(c, [a.x, a.y, b.x, b.y], active ? '#f6cf92' : a.known && b.known ? 'rgba(117, 213, 200, 0.55)' : 'rgba(107, 136, 144, 0.25)', active ? 4 : local ? 2 : 1.3, false);
      c.setLineDash([]);
      if (!local) continue;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const box = [0, -22, 22, -44, 44].map((o) => ({ x: mx - 38, y: my - 12 + o, w: 80, h: 24 }))
        .find((q) => !boxes.some((o) => intersects(q, o)) && !nodes.some((o) => intersects(q, o)));
      if (!box) continue;
      boxes.push(box);
      c.fillStyle = active ? '#3a2d14' : '#0a2630';
      roundRectPath(c, box.x, box.y, box.w, box.h, 4);
      c.fill();
      drawText(c, `${routeCost(s, e)}F  ${e.days}D${e.danger ? ' !' : ''}`, box.x + 40, box.y + 18, 16, active ? '#ffe0a9' : e.danger ? '#ffc7b5' : '#cfe6df', 800, 'center');
    }
  }
  return boxes;
}

function drawSystemNode(c, s, n) {
  const selected = n.id === s.selected;
  const here = n.id === s.system;
  let color = n.visited ? '#8ce8d2' : n.known === 2 ? '#efc58e' : n.known ? '#95aeb4' : '#435961';
  if (n.id === ORIGIN_SYSTEM && s.originFixed) color = '#ffcf7a';
  c.globalAlpha = selected || here ? 0.55 : 0.25;
  drawGlow(c, n.x, n.y, 34, color, 'rgba(0, 0, 0, 0)', 4);
  c.globalAlpha = 1;
  fillCircle(c, n.x, n.y, selected ? 18 : 15, color);
  strokeCircle(c, n.x, n.y, selected || here ? 26 : 21, here ? '#ffffff' : selected ? '#f6d39d' : 'rgba(166, 225, 211, 0.35)', here ? 3 : 1.5);
  drawText(c, n.known ? ICONS[n.type] || '✧' : '?', n.x, n.y + 6, 16, '#08202a', 850, 'center');
  drawText(c, n.known ? n.name.toUpperCase() : 'UNKNOWN', n.x, n.y + 44, 17, n.known ? P.ink : '#7d979c', 850, 'center');
  let status = n.known ? 'RUMOURED' : 'UNCHARTED';
  if (n.known === 2) status = 'CHARTED';
  if (n.visited) status = 'VISITED';
  if (n.fragmentFound) status = 'FRAGMENT FOUND';
  else if (n.known && n.fragment) status = 'SIGNAL RUMOUR';
  if (n.id === ORIGIN_SYSTEM) status = s.originFixed ? 'ORIGIN FIXED' : 'FINAL SIGNAL ZONE';
  if (here) status = 'YOU ARE HERE';
  drawText(c, status, n.x, n.y + 63, 16, here ? P.gold : n.fragmentFound ? P.amber : '#97bdb5', 700, 'center');
  s.hotspots.push({ x: n.x - 30, y: n.y - 30, w: 60, h: 60, action: 'chartSystem', arg: n.id });
}

function drawMarkers(c, s) {
  for (const target of contractTargets(s)) drawBadge(c, s.systems[target.system].x + 22, s.systems[target.system].y - 34, 'CONTRACT', KIND_COLORS.CONTRACT);
  const vault = s.vault;
  if (!vault || !vault.known) return;
  const door = s.systems[vault.system];
  drawBadge(c, door.x - 26, door.y - 18, vault.opened ? 'VAULT OPEN' : 'VAULT', KIND_COLORS.RELIC, true);
  for (const id of vault.keySystems) drawBadge(c, s.systems[id].x - 26, s.systems[id].y - 18, vault.keys.includes(id) ? 'KEY ✓' : 'KEY', KIND_COLORS.RELIC, true);
}

function drawBadge(c, anchorX, y, label, color, alignRight = false) {
  setFont(c, 16, 850);
  const w = c.measureText(label).width + 16;
  const x = alignRight ? anchorX - w : anchorX;
  c.fillStyle = 'rgba(20, 16, 6, 0.9)';
  roundRectPath(c, x, y - 17, w, 23, 5);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  c.stroke();
  drawText(c, label, x + 8, y, 16, color, 850);
}

function drawRoutePreview(c, s) {
  const current = s.systems[s.system];
  const selected = s.systems[s.selected];
  const edge = current.edges.find((e) => e.to === selected.id);
  drawPanel(c, 30, 690, 1220, 98, P.gold, 'rgba(7, 24, 34, 0.96)');
  drawText(c, 'ROUTE PREVIEW', 54, 724, 18, P.muted, 850);
  drawText(c, selected.known ? selected.name.toUpperCase() : 'UNKNOWN SIGNAL', 220, 724, 22, P.ink, 850);
  drawKeyHint(c, 'M', 'CLOSE', 880, 740, 16);
  drawKeyHint(c, '← →', 'LINKS', 880, 768, 16);
  if (!edge) {
    drawText(c, `NO DIRECT ROUTE FROM ${current.name.toUpperCase()}  ·  CHOOSE A LINKED SYSTEM`, 54, 760, 17, P.muted, 700);
    return;
  }
  const cost = routeCost(s, edge);
  const left = Math.ceil(s.fuel) - cost;
  const pilot = crewSkillActive(s, 'pilot') ? '  ·  PILOT −15%' : '';
  drawText(c, `${cost} FUEL  ·  ${edge.days} DAYS  ·  ${left >= 0 ? `ARRIVE WITH ${left} FUEL` : 'NOT ENOUGH FUEL'}${pilot}`, 54, 760, 19, left >= 0 ? P.gold : P.red, 850);
  const risky = selected.type === 'storm' || selected.type === 'derelict';
  drawText(c, selected.known ? NOTES[selected.type] : 'UNCHARTED: ANYTHING COULD BE WAITING', 54, 781, 16, risky ? '#ffc7b5' : P.teal, 700);
  if (left < 0) return;
  c.fillStyle = 'rgba(244, 203, 142, 0.2)';
  roundRectPath(c, 1040, 708, 190, 62, 8);
  c.fill();
  c.strokeStyle = P.gold;
  c.lineWidth = 2;
  c.stroke();
  drawText(c, 'JUMP', 1135, 740, 24, P.gold, 850, 'center');
  drawText(c, 'ENTER', 1135, 762, 16, P.muted, 800, 'center');
  s.hotspots.push({ x: 1040, y: 708, w: 190, h: 62, action: 'jump', arg: selected.id });
}
