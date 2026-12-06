// Expedition journal screen: category tabs with completion, the entry list and illustrated record plates.
import { PALETTE as P, drawText, drawPanel, drawFittedText, drawWrapped, drawBar, drawRingGauge, drawKeyHintRow,
  roundRectPath, fillCircle, strokeCircle, fillShape, strokeShape, drawGlow, TAU } from './ui-kit.js';
import { JOURNAL_CATEGORIES, journalEntries, journalCompletion } from './journal.js';
import { drawPlanet } from './render-planets.js';
import { drawCrewPortrait } from './render-hud.js';
import { averageMorale, crewMember } from './crew.js';
import { random } from './universe.js';

const EMPTY_HINTS = {
  worlds: 'Scan a system twice to profile its worlds.',
  life: 'Survey living worlds and sample fossil beds.',
  relics: 'Salvage wrecks, sample ruins and find the vault keys.',
  signals: 'Deep scan fragment systems to cast bearings.',
  phenomena: 'Study anomalies, weather flares, ride lenses.',
};
const CATEGORY_CREW = { worlds: 'xeno', life: 'xeno', relics: 'engineer', signals: 'pilot', phenomena: 'medic' };

export function renderExpeditionJournal(c, s) {
  c.fillStyle = '#081923';
  c.fillRect(0, 0, 1280, 800);
  drawGlow(c, 1000, 380, 520, 'rgba(244, 203, 142, 0.10)');
  const completion = journalCompletion(s);
  drawText(c, '✦  APHELION  /  EXPEDITION RECORD', 30, 38, 17, P.teal, 800);
  drawText(c, 'EXPEDITION JOURNAL', 30, 86, 40, P.ink, 850);
  const visited = s.systems.filter((x) => x.visited).length;
  drawText(c, `DAY ${Math.floor(s.days) + 1}  ·  ${completion.found} RECORDS  ·  ${visited} SYSTEMS VISITED`, 560, 86, 18, P.muted, 700);
  drawRingGauge(c, 1200, 62, 40, completion.overall, P.gold, 9);
  drawText(c, `${Math.round(completion.overall * 100)}%`, 1200, 70, 22, P.gold, 850, 'center');
  drawText(c, 'RECORDED', 1140, 70, 16, P.muted, 800, 'right');
  JOURNAL_CATEGORIES.forEach((cat, i) => drawCategoryTab(c, s, cat, i, completion.byCategory[cat.id]));
  const category = JOURNAL_CATEGORIES[s.journalTab] || JOURNAL_CATEGORIES[0];
  const entries = journalEntries(s, category.id);
  s.journalIndex = Math.min(s.journalIndex, Math.max(0, entries.length - 1));
  drawEntryList(c, s, category, entries);
  drawRecordCard(c, s, category, entries[s.journalIndex]);
  c.fillStyle = 'rgba(3, 14, 24, 0.95)';
  c.fillRect(0, 716, 1280, 84);
  drawKeyHintRow(c, [['← →', 'CATEGORY'], ['↑ ↓', 'ENTRY'], ['CLICK', 'SELECT'], ['J', 'CLOSE JOURNAL']], 30, 768, 17, 26);
  drawText(c, 'CREW', 860, 768, 17, P.muted, 800);
  s.crew.forEach((member, i) => drawCrewPortrait(c, member, 940 + i * 50, 762, 19));
  drawText(c, `MORALE ${averageMorale(s)}`, 1250, 768, 18, P.green, 850, 'right');
}

function drawCategoryTab(c, s, cat, i, { count, total }) {
  const y = 122 + i * 118;
  const selected = i === s.journalTab;
  c.fillStyle = selected ? 'rgba(143, 230, 214, 0.13)' : 'rgba(6, 22, 32, 0.85)';
  roundRectPath(c, 30, y, 300, 106, 8);
  c.fill();
  c.strokeStyle = selected ? cat.color : 'rgba(143, 214, 206, 0.22)';
  c.lineWidth = selected ? 2 : 1;
  c.stroke();
  drawText(c, cat.icon, 64, y + 50, 32, cat.color, 800, 'center');
  drawText(c, cat.title, 96, y + 36, 21, P.ink, 850);
  drawText(c, `${Math.min(count, total)} / ${total}`, 314, y + 36, 20, cat.color, 850, 'right');
  drawBar(c, 96, y + 50, 218, 6, count / total, cat.color);
  drawFittedText(c, cat.blurb, 96, y + 84, 222, 16, P.muted, 600);
  s.hotspots.push({ x: 30, y, w: 300, h: 106, action: 'journalTab', arg: i });
}

function drawEntryList(c, s, category, entries) {
  const x = 350;
  const y = 122;
  drawPanel(c, x, y, 410, 578, category.color);
  drawText(c, category.title, x + 18, y + 34, 20, category.color, 850);
  drawText(c, `${entries.length} FOUND`, x + 392, y + 34, 16, P.muted, 800, 'right');
  if (!entries.length) {
    drawText(c, 'NO RECORDS YET', x + 18, y + 90, 20, P.ink, 800);
    drawWrapped(c, EMPTY_HINTS[category.id], x + 18, y + 118, 370, 22, 17, P.muted, 500, 3);
    return;
  }
  const visible = entries.length > 8 ? 7 : 8;
  const first = Math.max(0, Math.min(s.journalIndex - 3, entries.length - visible));
  entries.slice(first, first + visible).forEach((entry, i) => {
    const top = y + 52 + i * 65;
    const selected = first + i === s.journalIndex;
    if (selected) {
      c.fillStyle = 'rgba(244, 203, 142, 0.12)';
      c.fillRect(x + 8, top, 394, 60);
      c.fillStyle = P.gold;
      c.fillRect(x + 8, top, 4, 60);
    }
    drawFittedText(c, entry.title, x + 22, top + 25, 290, 19, selected ? P.gold : P.ink, 800);
    drawText(c, `DAY ${entry.day}`, x + 392, top + 25, 16, P.muted, 700, 'right');
    drawFittedText(c, entry.subtitle, x + 22, top + 49, 370, 16, P.muted, 600);
    s.hotspots.push({ x: x + 8, y: top, w: 394, h: 60, action: 'journalEntry', arg: first + i });
  });
  if (entries.length > visible) drawText(c, `↑ ↓  ${entries.length - visible} MORE RECORDS`, x + 22, y + 538, 16, P.teal, 800);
}

function drawRecordCard(c, s, category, entry) {
  const x = 780;
  const y = 122;
  const w = 470;
  drawPanel(c, x, y, w, 578, P.gold);
  c.save();
  roundRectPath(c, x + 14, y + 14, w - 28, 270, 6);
  c.clip();
  drawSpecimenPlate(c, entry ? entry.art : { kind: 'empty' }, x + 14, y + 14, w - 28, 270, s.elapsed);
  c.restore();
  if (!entry) {
    drawText(c, 'AWAITING DISCOVERY', x + 22, y + 330, 24, P.muted, 850);
    return;
  }
  drawFittedText(c, entry.title, x + 22, y + 326, w - 44, 28, P.ink, 850);
  drawFittedText(c, entry.subtitle.toUpperCase(), x + 22, y + 354, w - 44, 16, category.color, 800);
  drawText(c, `RECORDED DAY ${entry.day}  ·  ${entry.system.toUpperCase()}`, x + 22, y + 382, 16, P.muted, 700);
  c.fillStyle = 'rgba(143, 214, 206, 0.25)';
  c.fillRect(x + 22, y + 396, w - 44, 1);
  drawWrapped(c, entry.detail, x + 22, y + 426, w - 44, 26, 18, P.ink, 500, 4);
  const member = crewMember(s, CATEGORY_CREW[category.id]);
  c.fillStyle = 'rgba(143, 230, 214, 0.07)';
  c.fillRect(x + 14, y + 520, w - 28, 50);
  drawCrewPortrait(c, member, x + 40, y + 545, 18);
  drawText(c, `FILED BY ${member.name.toUpperCase()}`, x + 68, y + 541, 16, member.color, 800);
  drawFittedText(c, `“${member.note}”`, x + 68, y + 562, w - 100, 16, P.muted, 600);
}

// Each record gets a plate: a world portrait, a specimen, a relic, signal rings or a phenomenon.
export function drawSpecimenPlate(c, art, x, y, w, h, time = 0) {
  const tint = { planet: '#0b2433', species: '#0c2925', relic: '#271d12', signal: '#271a0b', phenomenon: '#1c1530' };
  c.fillStyle = tint[art.kind] || '#0b2433';
  c.fillRect(x, y, w, h);
  const r = random(Math.floor(x + w));
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(230, 240, 235, ${0.15 + r() * 0.45})`;
    c.fillRect(x + r() * w, y + r() * h, 1.4, 1.4);
  }
  const cx = x + w / 2;
  const cy = y + h / 2 + 4;
  if (art.kind === 'planet') drawPlanet(c, { type: art.type, r: 92 }, cx, cy, 1);
  else if (art.kind === 'species') drawSpecies(c, art, cx, cy, time);
  else if (art.kind === 'relic') drawRelic(c, art.glyph, cx, cy, time);
  else if (art.kind === 'signal') drawSignalRings(c, art.rings || 1, cx, cy, time);
  else if (art.kind === 'phenomenon') drawPhenomenon(c, art.type, cx, cy, time);
  else strokeCircle(c, cx, cy, 70, 'rgba(143, 214, 206, 0.4)', 2);
  for (const [px, py, dx, dy] of [[x + 8, y + 8, 1, 1], [x + w - 8, y + 8, -1, 1], [x + 8, y + h - 8, 1, -1], [x + w - 8, y + h - 8, -1, -1]]) {
    strokeShape(c, [px, py + dy * 18, px, py, px + dx * 18, py], 'rgba(244, 203, 142, 0.55)', 2, false);
  }
}

const hsl = (hue, sat, light, alpha = 1) => `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;

function drawSpecies(c, art, cx, cy, time) {
  const hue = art.hue ?? 160;
  drawGlow(c, cx, cy, 130, hsl(hue, 70, 55, 0.35));
  if (art.fossil) {
    c.fillStyle = '#5c5246';
    c.beginPath();
    c.ellipse(cx, cy, 160, 100, -0.1, 0, TAU);
    c.fill();
    const spiral = [];
    for (let i = 0; i < 160; i++) spiral.push(cx + Math.cos(i * 0.12) * (4 + i * 0.5), cy + Math.sin(i * 0.12) * (4 + i * 0.5) * 0.85);
    strokeShape(c, spiral, hsl(hue, 30, 82, 0.9), 4, false);
    return;
  }
  if (art.type === 'ocean' || art.type === 'gas') {
    for (let i = 0; i < 9; i++) {
      const tentacle = [];
      for (let k = 0; k <= 8; k++) tentacle.push(cx - 52 + i * 13 + Math.sin(time * 2 + i + k * 0.8) * 7 * Math.min(1, k), cy - 6 + k * 12);
      strokeShape(c, tentacle, hsl(hue, 70, 70, 0.6), 2, false);
    }
    c.fillStyle = hsl(hue, 75, 70, 0.75);
    c.beginPath();
    c.ellipse(cx, cy - 6, 72, 64, 0, Math.PI, TAU);
    c.fill();
  } else if (art.type === 'ice' || art.type === 'rock') {
    for (let i = 0; i < 9; i++) {
      const bx = cx - 90 + i * 22;
      fillShape(c, [bx - 7, cy + 80, bx, cy + 10 - ((i * 37) % 60), bx + 7, cy + 80], hsl(hue, 70, 55 + (i % 3) * 12, 0.9));
    }
  } else {
    for (let i = 0; i < 40; i++) {
      const d = 14 + i * 2.6 + Math.sin(time + i) * 3;
      fillCircle(c, cx + Math.cos(i * 2.4) * d, cy + Math.sin(i * 2.4) * d * 0.8, 3 + (i % 4), hsl(hue + (i % 5) * 8, 70, 62, 0.85));
    }
  }
}

function drawRelic(c, glyph, cx, cy, time) {
  drawGlow(c, cx, cy, 140, 'rgba(244, 203, 142, 0.3)');
  const ink = '#f2d39c';
  if (glyph === 'lens') {
    for (let i = 5; i >= 1; i--) {
      fillCircle(c, cx, cy, i * 18, `rgba(180, 220, 255, ${0.08 * i})`);
      strokeCircle(c, cx, cy, i * 18, ink, 2);
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + time * 0.2;
      strokeShape(c, [cx + Math.cos(a) * 95, cy + Math.sin(a) * 95, cx + Math.cos(a) * 125, cy + Math.sin(a) * 125], ink, 3, false);
    }
  } else if (glyph === 'key' || glyph === 'logbook') {
    const slab = glyph === 'key' ? [cx - 50, cy - 90, cx + 50, cy - 90, cx + 64, cy + 90, cx - 64, cy + 90] : [cx - 130, cy - 70, cx + 130, cy - 70, cx + 130, cy + 80, cx - 130, cy + 80];
    fillShape(c, slab, '#6b5a43');
    strokeShape(c, slab, ink, 3);
    const spiral = [];
    for (let i = 0; i < 70; i++) spiral.push(cx + Math.cos(i * 0.25) * i * 0.6, cy + Math.sin(i * 0.25) * i * 0.6);
    strokeShape(c, spiral, '#ffe7b0', 3, false);
  } else {
    const hull = [cx - 100, cy - 20, cx + 40, cy - 40, cx + 110, cy, cx + 30, cy + 40, cx - 110, cy + 24];
    fillShape(c, hull, '#6b5a43');
    strokeShape(c, hull, ink, 3);
    strokeShape(c, [cx - 40, cy - 30, cx - 70, cy - 90, cx, cy - 34], ink, 3, false);
  }
}

function drawSignalRings(c, rings, cx, cy, time) {
  for (let i = 1; i <= 5; i++) {
    const lit = i <= rings;
    strokeCircle(c, cx, cy, 18 + i * 20 + Math.sin(time * 2 + i) * 2, lit ? `rgba(255, 190, 110, ${0.95 - i * 0.12})` : 'rgba(255, 190, 110, 0.12)', lit ? 3 : 1.5);
  }
  const wave = [];
  for (let x = -190; x <= 190; x += 4) wave.push(cx + x, cy + Math.sin(x * 0.07 + time * 3) * 22 * Math.exp(-(x * x) / 9000));
  strokeShape(c, wave, '#ffe2a8', 2, false);
  fillCircle(c, cx, cy, 7, '#fff1cf');
}

function drawPhenomenon(c, type, cx, cy, time) {
  if (type === 'flare') {
    drawGlow(c, cx - 40, cy, 150, 'rgba(255, 220, 160, 0.95)', 'rgba(255, 120, 80, 0)');
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = 'rgba(255, 200, 140, 0.8)';
      c.lineWidth = 4;
      c.beginPath();
      c.arc(cx - 40, cy - 30, 50 + i * 26, -1.2, 0.3 + i * 0.1);
      c.stroke();
    }
    fillCircle(c, cx + 120, cy + 20, 34, '#10161f');
  } else if (type === 'nebula' || type === 'comet') {
    drawGlow(c, cx - 60, cy - 20, 140, 'rgba(80, 140, 240, 0.55)');
    drawGlow(c, cx + 70, cy + 30, 120, 'rgba(170, 110, 230, 0.55)');
    drawGlow(c, cx, cy + 50, 100, 'rgba(90, 200, 210, 0.5)');
  } else {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(cx, cy);
      c.rotate(time * (0.3 + i * 0.15) * (i % 2 ? -1 : 1) + i);
      c.strokeStyle = type === 'anomaly' ? '#e2c4ff' : `rgba(190, 210, 255, ${0.9 - i * 0.18})`;
      c.lineWidth = 3;
      c.strokeRect(-26 - i * 22, -26 - i * 22, 52 + i * 44, 52 + i * 44);
      c.restore();
    }
  }
}
