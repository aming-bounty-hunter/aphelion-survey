// Sector chart: an atlas plate of lanes and jump costs, hatched fragment bearings, contract and vault marks, route preview.
import { INK, drawText, drawLabel, drawKey, drawStamp, paperSheet, line, fillCircle, strokeCircle, fillShape, strokeShape,
  tracePath, TAU } from './draw-kit.js';
import { drawIcon, TYPE_ICONS } from './icons.js';
import { drawLanternShip } from './render-ship.js';
import { routeCost } from './economy.js';
import { intersects } from './label-layout.js';
import { candidateOriginSystems, signalProgress, FRAGMENTS_NEEDED, ORIGIN_SYSTEM } from './triangulation.js';
import { contractTargets } from './contracts.js';
import { crewSkillActive } from './crew.js';

export function drawMap(c, s) {
  c.drawImage(paperSheet(1280, 800, 'atlas'), 0, 0);
  drawFrame(c);
  drawText(c, 'The Aphelion Reach', 52, 92, 52, INK.bone, 'italic');
  drawText(c, 'Plate II · sector chart · sixteen systems', 54, 120, 16, PALE);
  drawText(c, `fuel ${Math.ceil(s.fuel)} · day ${Math.floor(s.days) + 1} of 60`, 1228, 80, 20, INK.bone, 'mono', 'right');
  drawText(c, s.originFixed ? 'Origin fixed: plot a course' : `bearings ${signalProgress(s)} of ${FRAGMENTS_NEEDED} · each fragment casts one`, 1228, 106, 16, s.originFixed ? INK.signal : PALE, 'mono', 'right');
  c.save();
  c.beginPath();
  c.rect(40, 140, 1200, 530);
  c.clip();
  drawBearings(c, s);
  s.chartCostBoxes = drawLanes(c, s);
  if (!s.originFixed) {
    for (const sys of candidateOriginSystems(s)) strokeCircle(c, sys.x, sys.y, 30 + Math.sin(s.elapsed * 3) * 3, INK.signal, 1.5, [4, 5]);
  }
  c.restore();
  for (const n of s.systems) drawSystem(c, s, n);
  drawMarks(c, s);
  drawCompass(c, 1168, 600);
  drawRoutePreview(c, s);
}

const PALE = '#a7b6cf';
const HAIR = 'rgba(239, 230, 208, 0.16)';
const NOTES = {
  anchorage: 'Station: refuel, repair, contracts', belt: 'Asteroid belt: slow down near rocks', ruins: 'Ruins on the primary world',
  nebula: 'Nebula: scans cost 2 more fuel', storm: 'Flare star: shelter from eruptions', gravity: 'Gravity well: fast passes refund fuel',
  derelict: 'Debris field: thread it slowly', comet: 'Comet: free minerals in its tail', origin: 'The signal origin',
};

// The engraved border: a double rule with lettered columns and numbered rows, and a faint graticule.
function drawFrame(c) {
  c.strokeStyle = 'rgba(239, 230, 208, 0.5)';
  c.lineWidth = 1;
  c.strokeRect(28.5, 28.5, 1223, 743);
  c.strokeRect(36.5, 136.5, 1207, 538);
  for (let x = 120; x < 1240; x += 160) line(c, x, 140, x, 670, HAIR, 1);
  for (let y = 220; y < 670; y += 120) line(c, 40, y, 1240, y, HAIR, 1);
  for (let i = 0; i < 7; i++) drawText(c, 'ABCDEFG'[i], 120 + i * 160 + 80, 156, 16, PALE, 'mono', 'center');
  for (let i = 0; i < 4; i++) drawText(c, String(i + 1), 52, 280 + i * 120, 16, PALE, 'mono', 'center');
}

// Each fragment casts a hatched cone toward the origin; where the cones cross, the source hides.
function drawBearings(c, s) {
  for (const b of s.bearings || []) {
    const from = s.systems[b.from];
    const spread = Math.max(0.015, b.spread);
    const far = (a) => [from.x + Math.cos(a) * 1600, from.y + Math.sin(a) * 1600];
    const wedge = [from.x, from.y, ...far(b.angle - spread), ...far(b.angle + spread)];
    c.save();
    tracePath(c, wedge);
    c.clip();
    c.fillStyle = 'rgba(255, 106, 61, 0.08)';
    c.fill();
    c.beginPath();
    for (let k = -1600; k < 1600; k += 9) {
      c.moveTo(from.x + k, from.y - 1600);
      c.lineTo(from.x + k + 1600, from.y);
    }
    c.strokeStyle = 'rgba(255, 106, 61, 0.32)';
    c.lineWidth = 1;
    c.stroke();
    c.restore();
    strokeShape(c, wedge, 'rgba(255, 106, 61, 0.6)', 1, true, [3, 4]);
    line(c, from.x, from.y, ...far(b.angle), INK.signal, 1.5, [10, 6]);
  }
}

function drawLanes(c, s) {
  const boxes = [];
  const nodes = s.systems.map((n) => ({ x: n.x - 70, y: n.y - 24, w: 140, h: 92 }));
  for (const a of s.systems) {
    for (const e of a.edges) {
      if (e.to < a.id) continue;
      const b = s.systems[e.to];
      const active = (a.id === s.system && b.id === s.selected) || (b.id === s.system && a.id === s.selected);
      const local = a.id === s.system || b.id === s.system;
      if (active) {
        const nx = (b.y - a.y) / Math.hypot(b.x - a.x, b.y - a.y);
        const ny = -(b.x - a.x) / Math.hypot(b.x - a.x, b.y - a.y);
        for (const k of [-2.5, 2.5]) line(c, a.x + nx * k, a.y + ny * k, b.x + nx * k, b.y + ny * k, INK.signal, 1.5);
      } else line(c, a.x, a.y, b.x, b.y, local ? 'rgba(239, 230, 208, 0.85)' : a.known && b.known ? 'rgba(239, 230, 208, 0.42)' : 'rgba(239, 230, 208, 0.22)', local ? 1.6 : 1, local || (a.known && b.known) ? null : [3, 6]);
      if (!local) continue;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const box = [0, -22, 22, -44, 44].map((o) => ({ x: mx - 40, y: my - 12 + o, w: 80, h: 24 }))
        .find((q) => !boxes.some((o) => intersects(q, o)) && !nodes.some((o) => intersects(q, o)));
      if (!box) continue;
      boxes.push(box);
      c.fillStyle = active ? INK.signal : INK.atlas;
      c.beginPath();
      c.roundRect(box.x, box.y, box.w, box.h, 12);
      c.fill();
      if (!active) {
        c.strokeStyle = 'rgba(239, 230, 208, 0.5)';
        c.lineWidth = 1;
        c.stroke();
      }
      drawText(c, `${routeCost(s, e)}f ${e.days}d`, box.x + 40 - (e.danger ? 8 : 0), box.y + 17, 16, active ? INK.deep : INK.bone, 'mono', 'center');
      if (e.danger) drawIcon(c, 'hazard', box.x + 66, box.y + 12, 13, active ? INK.deep : INK.signal);
    }
  }
  return boxes;
}

function drawSystem(c, s, n) {
  const selected = n.id === s.selected;
  const here = n.id === s.system;
  const origin = n.id === ORIGIN_SYSTEM && s.originFixed;
  if (here) {
    // The Lantern sits on its own system, nose toward the selected lane.
    strokeCircle(c, n.x, n.y, 19, INK.bone, 1.5);
    const to = s.systems[s.selected];
    drawLanternShip(c, n.x, n.y, Math.atan2(to.y - n.y, to.x - n.x), 0.66, { time: s.elapsed });
  } else if (n.visited) {
    fillCircle(c, n.x, n.y, 15, INK.bone);
    drawIcon(c, TYPE_ICONS[n.type], n.x, n.y, 16, INK.atlas, 2.4);
  } else if (n.known) {
    fillCircle(c, n.x, n.y, 15, INK.atlas);
    strokeCircle(c, n.x, n.y, 15, origin ? INK.signal : INK.bone, 1.5, n.known === 2 ? null : [3, 3]);
    drawIcon(c, TYPE_ICONS[n.type], n.x, n.y, 15, origin ? INK.signal : n.known === 2 ? INK.bone : PALE);
  } else {
    fillCircle(c, n.x, n.y, 13, INK.atlas);
    strokeCircle(c, n.x, n.y, 13, PALE, 1, [2, 4]);
    drawText(c, '?', n.x, n.y + 7, 22, PALE, 'italic', 'center');
  }
  if (selected) strokeCircle(c, n.x, n.y, 23, INK.signal, 2);
  drawText(c, n.known ? n.name : 'Uncharted', n.x, n.y + 40, 22, n.known ? INK.bone : PALE, 'italic', 'center');
  let status = n.known ? 'rumoured' : '';
  if (n.known === 2) status = 'charted';
  if (n.visited) status = 'visited';
  if (n.fragmentFound) status = 'fragment found';
  else if (n.known && n.fragment) status = 'signal rumour';
  if (n.id === ORIGIN_SYSTEM) status = s.originFixed ? 'origin fixed' : 'final signal zone';
  if (here) status = 'you are here';
  const hot = here || n.fragmentFound || (n.known && n.fragment) || n.id === ORIGIN_SYSTEM;
  if (status) drawText(c, status, n.x, n.y + 60, 16, hot ? '#ffb08f' : PALE, 'mono', 'center');
  s.hotspots.push({ x: n.x - 30, y: n.y - 30, w: 60, h: 60, action: 'chartSystem', arg: n.id });
}

function drawMarks(c, s) {
  for (const target of contractTargets(s)) drawStamp(c, 'CONTRACT', s.systems[target.system].x + 70, s.systems[target.system].y - 30, INK.bone, 0.06, 16);
  const vault = s.vault;
  if (!vault || !vault.known) return;
  const door = s.systems[vault.system];
  drawStamp(c, vault.opened ? 'OPENED' : 'VAULT', door.x - 64, door.y - 28, INK.signal, -0.08, 16);
  for (const id of vault.keySystems) drawStamp(c, vault.keys.includes(id) ? 'KEY FOUND' : 'KEY', s.systems[id].x - 52, s.systems[id].y - 28, INK.signal, -0.06, 16);
}

function drawCompass(c, x, y) {
  strokeCircle(c, x, y, 34, 'rgba(239, 230, 208, 0.6)', 1);
  strokeCircle(c, x, y, 26, 'rgba(239, 230, 208, 0.3)', 1);
  for (let i = 0; i < 32; i++) {
    const a = (i * TAU) / 32;
    const k = i % 8 === 0 ? 8 : 3;
    line(c, x + Math.cos(a) * 34, y + Math.sin(a) * 34, x + Math.cos(a) * (34 - k), y + Math.sin(a) * (34 - k), 'rgba(239, 230, 208, 0.6)', 1);
  }
  fillShape(c, [x, y - 46, x + 7, y, x, y + 8, x - 7, y], INK.bone);
  fillShape(c, [x, y + 46, x + 5, y, x - 5, y], 'rgba(239, 230, 208, 0.35)');
  drawText(c, 'N', x, y - 52, 20, INK.bone, 'italic', 'center');
}

function drawRoutePreview(c, s) {
  const current = s.systems[s.system];
  const selected = s.systems[s.selected];
  const edge = current.edges.find((e) => e.to === selected.id);
  drawLabel(c, 'Route', 52, 714, PALE);
  drawText(c, selected.known ? selected.name : 'An uncharted system', 52, 754, 38, INK.bone, 'italic');
  drawKey(c, 'M', 'close', 740, 754, INK.bone, PALE);
  drawKey(c, '← →', 'lanes', 740, 786, INK.bone, PALE);
  if (!edge) {
    drawText(c, `No lane from ${current.name}. Pick a linked system.`, 52, 782, 16, PALE);
    return;
  }
  const cost = routeCost(s, edge);
  const left = Math.ceil(s.fuel) - cost;
  const risky = selected.type === 'storm' || selected.type === 'derelict';
  drawText(c, selected.known ? NOTES[selected.type] : 'Uncharted: anything could be waiting', 52, 782, 16, risky ? '#ffb08f' : PALE);
  drawLabel(c, 'Fuel', 470, 714, PALE);
  drawText(c, String(cost), 470, 754, 32, left >= 0 ? INK.bone : INK.signal);
  drawText(c, left >= 0 ? `arrive with ${left}` : 'not enough', 470, 782, 16, left >= 0 ? PALE : INK.signal);
  drawLabel(c, 'Days', 620, 714, PALE);
  drawText(c, String(edge.days), 620, 754, 32, INK.bone);
  if (crewSkillActive(s, 'pilot')) drawText(c, 'pilot −15%', 620, 782, 16, PALE);
  if (left < 0) return;
  c.strokeStyle = INK.signal;
  c.lineWidth = 2;
  c.strokeRect(1044, 700, 184, 70);
  c.lineWidth = 1;
  c.strokeRect(1049, 705, 174, 60);
  drawText(c, 'Jump', 1100, 748, 36, INK.signal, 'italic', 'center');
  drawKey(c, 'ENTER', '', 1150, 744, INK.signal, INK.signal);
  s.hotspots.push({ x: 1044, y: 700, w: 184, h: 70, action: 'jump', arg: selected.id });
}
