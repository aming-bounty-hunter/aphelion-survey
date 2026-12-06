// Sector chart: branching routes, jump costs, fragment bearings, contract and vault markers, route preview.
import { PALETTE, KIND_COLORS, drawText, drawPanel, drawKeyHint, roundRectPath, setFont } from './ui-kit.js';
import { routeCost } from './economy.js';
import { intersects } from './label-layout.js';
import { candidateOriginSystems, signalProgress, FRAGMENTS_NEEDED, ORIGIN_SYSTEM } from './triangulation.js';
import { contractTargets } from './contracts.js';
import { crewSkillActive } from './crew.js';

const ICONS = { anchorage: '✚', belt: '◆', ruins: '⌂', nebula: '✧', storm: 'ϟ', gravity: '◉', comet: '✶', derelict: '◇', origin: '✦' };
const HAZARDS = {
  anchorage: 'STATION: REFUEL, REPAIR, CONTRACTS',
  belt: 'ASTEROID BELT: SLOW DOWN NEAR ROCKS',
  ruins: 'ANCIENT RUINS ON THE PRIMARY WORLD',
  nebula: 'NEBULA: SCANS COST 2 MORE FUEL',
  storm: 'FLARE STAR: SHELTER FROM ERUPTIONS',
  gravity: 'GRAVITY LENS: FREE SLINGSHOT',
  derelict: 'DEBRIS FIELD: THREAD IT SLOWLY',
  comet: 'COMET: FREE MINERALS IN ITS TAIL',
  origin: 'THE SIGNAL ORIGIN',
};
const CHART_TOP = 140;
const CHART_BOTTOM = 668;

export function drawMap(c, s) {
  drawChartBackdrop(c);
  drawChartHeader(c, s);
  c.save();
  c.beginPath();
  c.rect(30, CHART_TOP, 1220, CHART_BOTTOM - CHART_TOP);
  c.clip();
  drawBearingWedges(c, s);
  const costBoxes = drawRoutes(c, s);
  drawCandidates(c, s);
  c.restore();
  drawSystems(c, s);
  drawMarkers(c, s);
  s.chartCostBoxes = costBoxes;
  drawRoutePreview(c, s);
}

function drawChartBackdrop(c) {
  c.fillStyle = '#05131d';
  c.fillRect(0, 0, 1280, 800);
  const g = c.createRadialGradient(640, 380, 20, 640, 380, 720);
  g.addColorStop(0, 'rgba(35, 96, 96, 0.3)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 800);
  c.strokeStyle = 'rgba(113, 194, 188, 0.07)';
  c.lineWidth = 1;
  for (let x = 50; x < 1240; x += 80) {
    c.beginPath();
    c.moveTo(x, CHART_TOP);
    c.lineTo(x, CHART_BOTTOM);
    c.stroke();
  }
  for (let y = CHART_TOP + 20; y < CHART_BOTTOM; y += 80) {
    c.beginPath();
    c.moveTo(30, y);
    c.lineTo(1250, y);
    c.stroke();
  }
}

function drawChartHeader(c, s) {
  drawText(c, '✦  APHELION  /  NAVIGATION', 34, 40, 17, PALETTE.teal, 800);
  drawText(c, 'SECTOR CHART', 34, 92, 36, PALETTE.ink, 850);
  drawText(c, 'THE APHELION REACH  ·  CHOOSE YOUR ROUTE', 34, 122, 17, PALETTE.muted, 700);
  const status = `FUEL ${Math.ceil(s.fuel)}   ·   DAY ${Math.floor(s.days) + 1} OF 60   ·   BEARINGS ${signalProgress(s)} OF ${FRAGMENTS_NEEDED}`;
  drawText(c, status, 1246, 92, 20, PALETTE.gold, 850, 'right');
  drawText(c, s.originFixed ? 'ORIGIN TRIANGULATED' : 'EACH FRAGMENT CASTS A BEARING TOWARD THE ORIGIN', 1246, 122, 16,
    s.originFixed ? PALETTE.gold : PALETTE.muted, 700, 'right');
}

// Each recovered fragment throws a cone toward the origin; where they cross, the source hides.
function drawBearingWedges(c, s) {
  for (const bearing of s.bearings || []) {
    const from = s.systems[bearing.from];
    const length = 1500;
    const spread = Math.max(0.015, bearing.spread);
    const g = c.createRadialGradient(from.x, from.y, 10, from.x, from.y, length * 0.75);
    g.addColorStop(0, 'rgba(255, 181, 101, 0.30)');
    g.addColorStop(1, 'rgba(255, 181, 101, 0.02)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(from.x + Math.cos(bearing.angle - spread) * length, from.y + Math.sin(bearing.angle - spread) * length);
    c.lineTo(from.x + Math.cos(bearing.angle + spread) * length, from.y + Math.sin(bearing.angle + spread) * length);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(255, 196, 120, 0.75)';
    c.lineWidth = 1.5;
    c.setLineDash([10, 6]);
    c.beginPath();
    c.moveTo(from.x, from.y);
    c.lineTo(from.x + Math.cos(bearing.angle) * length, from.y + Math.sin(bearing.angle) * length);
    c.stroke();
    c.setLineDash([]);
  }
}

function drawRoutes(c, s) {
  const costBoxes = [];
  const nodeBoxes = s.systems.map((n) => ({ x: n.x - 70, y: n.y - 28, w: 140, h: 96 }));
  for (const a of s.systems) {
    for (const e of a.edges) {
      if (e.to < a.id) continue;
      const b = s.systems[e.to];
      const active = (a.id === s.system && b.id === s.selected) || (b.id === s.system && a.id === s.selected);
      const local = a.id === s.system || b.id === s.system;
      c.strokeStyle = active ? '#f6cf92' : a.known && b.known ? 'rgba(117, 213, 200, 0.55)' : 'rgba(107, 136, 144, 0.25)';
      c.lineWidth = active ? 4 : local ? 2 : 1.3;
      c.setLineDash(active || local ? [] : [5, 7]);
      c.beginPath();
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      c.stroke();
      c.setLineDash([]);
      if (!local) continue;
      const label = `${routeCost(s, e)}F  ${e.days}D${e.danger ? ' !' : ''}`;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      for (const offset of [0, -22, 22, -44, 44]) {
        const box = { x: mx - 38, y: my - 12 + offset, w: 80, h: 24 };
        if (costBoxes.some((q) => intersects(box, q)) || nodeBoxes.some((q) => intersects(box, q))) continue;
        costBoxes.push(box);
        c.fillStyle = active ? '#3a2d14' : '#0a2630';
        roundRectPath(c, box.x, box.y, box.w, box.h, 4);
        c.fill();
        drawText(c, label, box.x + 40, box.y + 18, 16, active ? '#ffe0a9' : e.danger ? '#ffc7b5' : '#cfe6df', 800, 'center');
        break;
      }
    }
  }
  return costBoxes;
}

function drawCandidates(c, s) {
  if (s.originFixed) return;
  const pulse = 0.5 + Math.sin((s.elapsed || 0) * 3) * 0.2;
  for (const sys of candidateOriginSystems(s)) {
    c.strokeStyle = `rgba(255, 196, 120, ${pulse})`;
    c.lineWidth = 2;
    c.setLineDash([4, 5]);
    c.beginPath();
    c.arc(sys.x, sys.y, 34, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }
}

function nodeColor(s, n) {
  if (n.id === ORIGIN_SYSTEM && s.originFixed) return '#ffcf7a';
  if (n.visited) return '#8ce8d2';
  if (n.known === 2) return '#efc58e';
  if (n.known) return '#95aeb4';
  return '#435961';
}

function nodeStatus(s, n) {
  if (n.id === s.system) return 'YOU ARE HERE';
  if (n.id === ORIGIN_SYSTEM) return s.originFixed ? 'ORIGIN FIXED' : 'FINAL SIGNAL ZONE';
  if (n.known && n.fragment && !n.fragmentFound) return 'SIGNAL RUMOUR';
  if (n.fragmentFound) return 'FRAGMENT FOUND';
  if (n.visited) return 'VISITED';
  if (n.known === 2) return 'CHARTED';
  return n.known ? 'RUMOURED' : 'UNCHARTED';
}

function drawSystems(c, s) {
  for (const n of s.systems) {
    const selected = n.id === s.selected;
    const here = n.id === s.system;
    const color = nodeColor(s, n);
    const glow = c.createRadialGradient(n.x, n.y, 4, n.x, n.y, 34);
    glow.addColorStop(0, color);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.globalAlpha = selected || here ? 0.55 : 0.25;
    c.fillStyle = glow;
    c.beginPath();
    c.arc(n.x, n.y, 34, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = color;
    c.beginPath();
    c.arc(n.x, n.y, selected ? 18 : 15, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = here ? '#ffffff' : selected ? '#f6d39d' : 'rgba(166, 225, 211, 0.35)';
    c.lineWidth = here ? 3 : 1.5;
    c.beginPath();
    c.arc(n.x, n.y, selected || here ? 26 : 21, 0, Math.PI * 2);
    c.stroke();
    drawText(c, n.known ? ICONS[n.type] || '✧' : '?', n.x, n.y + 6, 16, '#08202a', 850, 'center');
    drawText(c, n.known ? n.name.toUpperCase() : 'UNKNOWN', n.x, n.y + 44, 17, n.known ? PALETTE.ink : '#7d979c', 850, 'center');
    drawText(c, nodeStatus(s, n), n.x, n.y + 63, 16, here ? PALETTE.gold : n.fragmentFound ? PALETTE.amber : '#97bdb5', 700, 'center');
    s.hotspots.push({ x: n.x - 30, y: n.y - 30, w: 60, h: 60, action: 'chartSystem', arg: n.id });
  }
}

function drawMarkers(c, s) {
  for (const target of contractTargets(s)) {
    const n = s.systems[target.system];
    drawBadge(c, n.x + 22, n.y - 34, 'CONTRACT', KIND_COLORS.CONTRACT);
  }
  const vault = s.vault;
  if (vault && vault.known) {
    const door = s.systems[vault.system];
    drawBadge(c, door.x - 26, door.y - 18, vault.opened ? 'VAULT OPEN' : 'VAULT', KIND_COLORS.RELIC, true);
    for (const id of vault.keySystems) {
      const n = s.systems[id];
      drawBadge(c, n.x - 26, n.y - 18, vault.keys.includes(id) ? 'KEY ✓' : 'KEY', KIND_COLORS.RELIC, true);
    }
  }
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
  roundRectPath(c, x + 0.5, y - 16.5, w - 1, 22, 5);
  c.stroke();
  drawText(c, label, x + 8, y, 16, color, 850);
}

function drawRoutePreview(c, s) {
  const current = s.systems[s.system];
  const selected = s.systems[s.selected];
  const edge = current.edges.find((e) => e.to === selected.id);
  drawPanel(c, 30, 690, 1220, 98, PALETTE.gold, 'rgba(7, 24, 34, 0.96)');
  drawText(c, 'ROUTE PREVIEW', 54, 724, 18, PALETTE.muted, 850);
  drawText(c, selected.known ? selected.name.toUpperCase() : 'UNKNOWN SIGNAL', 220, 724, 22, PALETTE.ink, 850);
  if (!edge) {
    drawText(c, 'NO DIRECT ROUTE FROM ' + current.name.toUpperCase() + '  ·  CHOOSE A LINKED SYSTEM', 54, 760, 17, PALETTE.muted, 700);
  } else {
    const cost = routeCost(s, edge);
    const left = Math.ceil(s.fuel) - cost;
    const reach = left >= 0 ? `ARRIVE WITH ${left} FUEL` : 'NOT ENOUGH FUEL';
    const pilot = crewSkillActive(s, 'pilot') ? '  ·  PILOT −15%' : '';
    drawText(c, `${cost} FUEL  ·  ${edge.days} DAYS  ·  ${reach}${pilot}`, 54, 760, 19, left >= 0 ? PALETTE.gold : PALETTE.red, 850);
    const note = selected.known ? HAZARDS[selected.type] : 'UNCHARTED: ANYTHING COULD BE WAITING';
    drawText(c, note, 54, 781, 16, selected.type === 'storm' || selected.type === 'derelict' ? '#ffc7b5' : PALETTE.teal, 700);
    if (left >= 0) {
      c.fillStyle = 'rgba(244, 203, 142, 0.2)';
      roundRectPath(c, 1040, 708, 190, 62, 8);
      c.fill();
      c.strokeStyle = PALETTE.gold;
      c.lineWidth = 2;
      roundRectPath(c, 1040.5, 708.5, 189, 61, 8);
      c.stroke();
      drawText(c, 'JUMP', 1135, 740, 24, PALETTE.gold, 850, 'center');
      drawText(c, 'ENTER', 1135, 762, 16, PALETTE.muted, 800, 'center');
      s.hotspots.push({ x: 1040, y: 708, w: 190, h: 62, action: 'jump', arg: selected.id });
    }
  }
  drawKeyHint(c, 'M', 'CLOSE', 880, 740, 16);
  drawKeyHint(c, '← →', 'LINKS', 880, 768, 16);
}
