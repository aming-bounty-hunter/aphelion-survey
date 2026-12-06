// Expedition journal: a field notebook with index tabs, typed entries, glued-in plates, ink sketches and stamps.
import { INK, TAU, drawText, drawLabel, drawFitted, drawWrapped, drawKeyRow, drawStamp, drawTickGauge, paperSheet, line,
  fillCircle, strokeCircle, fillShape, strokeShape, drawGlow, setFont } from './draw-kit.js';
import { drawIcon, drawCrewMedallion } from './icons.js';
import { JOURNAL_CATEGORIES, journalEntries, journalCompletion } from './journal.js';
import { drawPlanet } from './render-planets.js';
import { crewMember, SKILL_THRESHOLD } from './crew.js';
import { random } from './universe.js';

export function renderExpeditionJournal(c, s) {
  const lamp = c.createRadialGradient(640, 300, 100, 640, 400, 900);
  lamp.addColorStop(0, '#1b1a1c');
  lamp.addColorStop(1, INK.deep);
  c.fillStyle = lamp;
  c.fillRect(0, 0, 1280, 800);
  const completion = journalCompletion(s);
  const category = JOURNAL_CATEGORIES[s.journalTab] || JOURNAL_CATEGORIES[0];
  drawSpread(c);
  JOURNAL_CATEGORIES.forEach((cat, i) => drawTab(c, s, cat, i, i === s.journalTab));
  const entries = journalEntries(s, category.id);
  s.journalIndex = Math.min(s.journalIndex, Math.max(0, entries.length - 1));
  drawIndexPage(c, s, category, entries, completion);
  drawRecordPage(c, s, category, entries[s.journalIndex]);
  drawKeyRow(c, [['← →', 'section'], ['↑ ↓', 'entry'], ['CLICK', 'open'], ['J', 'close the journal']], 70, 786, INK.bone, INK.ash);
  drawText(c, `${Math.round(completion.overall * 100)}% of the Reach recorded`, 1210, 786, 16, INK.ash, 'mono', 'right');
}

const SEPIA = INK.sepia;
const UMBER = INK.umber;
const RULE = 'rgba(43, 34, 25, 0.16)';
const CATEGORY_ICONS = { worlds: 'world', life: 'life', relics: 'relic', signals: 'signal', phenomena: 'phenomenon' };
const CATEGORY_CREW = { worlds: 'xeno', life: 'xeno', relics: 'engineer', signals: 'pilot', phenomena: 'medic' };
const EMPTY_HINTS = {
  worlds: 'Survey a system (scan twice) to profile its worlds.',
  life: 'Survey living worlds; sample fossil beds on the surface.',
  relics: 'Salvage wrecks, sample ruins, find the vault keys.',
  signals: 'Deep scan fragment systems to cast bearings.',
  phenomena: 'Study anomalies, weather flares, fly gravity wells.',
};

// Index tabs stand up from the top edge of the notebook; the open section's tab is the page's own paper.
function drawTab(c, s, cat, i, open) {
  const x = 150 + i * 122;
  c.fillStyle = open ? '#e6dbc1' : '#a99d84';
  c.beginPath();
  c.roundRect(x, 6, 116, open ? 42 : 36, [8, 8, 0, 0]);
  c.fill();
  drawIcon(c, CATEGORY_ICONS[cat.id], x + 16, 26, 14, open ? INK.stamp : SEPIA);
  drawFitted(c, cat.title, x + 30, 32, 82, 16, SEPIA);
  s.hotspots.push({ x, y: 6, w: 116, h: 38, action: 'journalTab', arg: i });
}

function drawSpread(c) {
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 30;
  c.shadowOffsetY = 12;
  c.fillStyle = '#3a2c22';
  c.fillRect(52, 40, 1176, 712);
  c.restore();
  for (let k = 3; k >= 1; k--) {
    c.fillStyle = k % 2 ? '#d8cdb3' : '#c9bda2';
    c.fillRect(60 - k * 2, 44 + k, 580, 700);
    c.fillRect(640 + k * 2, 44 + k, 580, 700);
  }
  c.drawImage(paperSheet(580, 700), 60, 44);
  c.drawImage(paperSheet(580, 700), 640, 44);
  const gutter = c.createLinearGradient(580, 0, 700, 0);
  gutter.addColorStop(0, 'rgba(60, 40, 20, 0)');
  gutter.addColorStop(0.5, 'rgba(60, 40, 20, 0.32)');
  gutter.addColorStop(1, 'rgba(60, 40, 20, 0)');
  c.fillStyle = gutter;
  c.fillRect(580, 44, 120, 700);
  for (let y = 230; y < 720; y += 27) line(c, 96, y, 604, y, RULE);
  line(c, 132, 60, 132, 736, 'rgba(207, 63, 38, 0.25)');
}

function drawIndexPage(c, s, category, entries, completion) {
  const visited = s.systems.filter((x) => x.visited).length;
  const { count, total } = completion.byCategory[category.id];
  drawText(c, 'Expedition journal', 150, 104, 44, SEPIA, 'italic');
  drawText(c, `day ${Math.floor(s.days) + 1} · ${completion.found} records · ${visited} systems`, 152, 132, 16, UMBER);
  drawIcon(c, CATEGORY_ICONS[category.id], 162, 176, 22, INK.stamp);
  drawText(c, category.title, 186, 188, 34, SEPIA, 'serif');
  drawText(c, `${Math.min(count, total)} of ${total}`, 600, 186, 16, UMBER, 'mono', 'right');
  drawTickGauge(c, 420, 206, 180, count / total, INK.stamp, 18);
  if (!entries.length) {
    drawText(c, 'Nothing recorded yet.', 150, 280, 26, SEPIA, 'italic');
    drawWrapped(c, EMPTY_HINTS[category.id], 150, 312, 430, 24, 16, UMBER, 'mono', 3);
    return;
  }
  const visible = 8;
  const first = Math.max(0, Math.min(s.journalIndex - 3, entries.length - visible));
  entries.slice(first, first + visible).forEach((entry, i) => {
    const top = 254 + i * 54;
    const selected = first + i === s.journalIndex;
    if (selected) strokeShape(c, [104, top - 8, 120, top, 104, top + 8], INK.stamp, 2.5, false);
    setFont(c, 24, 'italic');
    const title = entry.title.length > 26 ? entry.title.slice(0, 25) + '…' : entry.title;
    const tw = drawText(c, title, 150, top + 6, 24, selected ? INK.stamp : SEPIA, 'italic');
    const day = `D${String(entry.day).padStart(2, '0')}`;
    setFont(c, 16);
    for (let x = 158 + tw; x < 560; x += 9) fillCircle(c, x, top + 4, 1, 'rgba(43, 34, 25, 0.35)');
    drawText(c, day, 600, top + 6, 16, UMBER, 'mono', 'right');
    drawFitted(c, entry.subtitle, 150, top + 27, 440, 16, UMBER);
    s.hotspots.push({ x: 96, y: top - 20, w: 508, h: 52, action: 'journalEntry', arg: first + i });
  });
  if (entries.length > visible) drawText(c, `↓ ${entries.length - visible} more in this section`, 150, 712, 16, INK.stamp);
}

function drawRecordPage(c, s, category, entry) {
  if (!entry) {
    drawText(c, 'Awaiting discovery', 690, 120, 34, UMBER, 'italic');
    drawWrapped(c, 'Every scan, sample and salvage adds a page here. The final survey report grades how much of the Reach you recorded.', 692, 160, 470, 24, 16, UMBER, 'mono', 4);
    return;
  }
  const art = entry.art || { kind: 'planet' };
  const photo = art.kind === 'planet' || art.kind === 'phenomenon';
  if (photo) drawPhotoPlate(c, art, entry, s.elapsed);
  else drawSketch(c, art, 930, 236, s.elapsed);
  drawStamp(c, `RECORDED D${String(entry.day).padStart(2, '0')}`, 1080, photo ? 392 : 380, INK.stamp, -0.1, 16);
  drawText(c, entry.title, 690, 446, 38, SEPIA, 'italic');
  drawFitted(c, entry.subtitle.includes(entry.system) ? entry.subtitle : `${entry.subtitle} · ${entry.system}`, 692, 474, 480, 16, UMBER);
  line(c, 692, 490, 1170, 490, RULE);
  drawWrapped(c, entry.detail, 692, 520, 476, 25, 17, SEPIA, 'mono', 5);
  const member = crewMember(s, CATEGORY_CREW[category.id]);
  drawCrewMedallion(c, member, 716, 680, 22, member.morale >= SKILL_THRESHOLD, true);
  drawLabel(c, 'Filed by', 752, 668, UMBER);
  drawText(c, member.name, 752, 696, 26, SEPIA, 'italic');
  drawFitted(c, `“${member.note}”`, 1170, 696, 230, 16, UMBER, 'mono', 'right');
}

// Worlds and phenomena are photographs glued in with corner mounts; the rest are drawn in ink on the page.
function drawPhotoPlate(c, art, entry, time) {
  c.save();
  c.translate(930, 228);
  c.rotate(-0.012);
  c.shadowColor = 'rgba(40, 25, 10, 0.35)';
  c.shadowBlur = 10;
  c.fillStyle = '#f4efe2';
  c.fillRect(-236, -162, 472, 324);
  c.shadowColor = 'transparent';
  c.fillStyle = '#0b0e17';
  c.fillRect(-224, -150, 448, 300);
  c.save();
  c.beginPath();
  c.rect(-224, -150, 448, 300);
  c.clip();
  const r = random(entry.title.length * 97 + entry.day);
  for (let i = 0; i < 90; i++) {
    c.fillStyle = `rgba(239, 230, 208, ${0.1 + r() * 0.5})`;
    c.fillRect(-224 + r() * 448, -150 + r() * 300, 1.3, 1.3);
  }
  if (art.kind === 'planet') {
    drawGlow(c, -150, -110, 260, 'rgba(255, 210, 160, 0.1)');
    drawPlanet(c, { type: art.type, name: entry.title, r: 104 }, 0, 6, 1, -2.4, [1, 0.95, 0.86], 112);
  } else drawPhenomenon(c, art.type, 0, 0, time);
  c.restore();
  for (const [x, y, sx, sy] of [[-236, -162, 1, 1], [236, -162, -1, 1], [-236, 162, 1, -1], [236, 162, -1, -1]]) {
    fillShape(c, [x, y, x + sx * 34, y, x, y + sy * 34], '#2b2219');
  }
  c.restore();
}

function drawPhenomenon(c, type, cx, cy, time) {
  if (type === 'flare') {
    drawGlow(c, cx - 60, cy, 170, 'rgba(255, 220, 170, 0.95)', 'rgba(255, 106, 61, 0)');
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = 'rgba(255, 170, 110, 0.75)';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cx - 60, cy - 30, 50 + i * 26, -1.2, 0.3 + i * 0.1);
      c.stroke();
    }
    fillCircle(c, cx + 120, cy + 20, 34, '#05060a');
  } else if (type === 'nebula' || type === 'comet') {
    drawGlow(c, cx - 70, cy - 20, 150, 'rgba(70, 110, 170, 0.6)');
    drawGlow(c, cx + 70, cy + 30, 130, 'rgba(150, 90, 80, 0.5)');
    drawGlow(c, cx, cy + 50, 100, 'rgba(110, 150, 130, 0.45)');
    if (type === 'comet') line(c, cx + 60, cy - 40, cx - 160, cy + 70, 'rgba(239, 230, 208, 0.6)', 3);
  } else {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(cx, cy);
      c.rotate(time * (0.3 + i * 0.15) * (i % 2 ? -1 : 1) + i);
      c.strokeStyle = `rgba(226, 220, 248, ${0.9 - i * 0.18})`;
      c.lineWidth = 2;
      c.strokeRect(-24 - i * 22, -24 - i * 22, 48 + i * 44, 48 + i * 44);
      c.restore();
    }
    fillCircle(c, cx, cy, 12, '#000');
    strokeCircle(c, cx, cy, 15, 'rgba(240, 236, 255, 0.95)', 2);
  }
}

// Naturalist sketches in sepia: species, relics and signals.
function drawSketch(c, art, cx, cy, time) {
  c.lineCap = 'round';
  if (art.kind === 'species') drawSpecies(c, art, cx, cy, time);
  else if (art.kind === 'relic') drawRelic(c, art.glyph, cx, cy, time);
  else {
    for (let i = 1; i <= 5; i++) strokeCircle(c, cx, cy, 20 + i * 24, i <= (art.rings || 1) ? INK.stamp : RULE, i <= (art.rings || 1) ? 2 : 1);
    const wave = [];
    for (let x = -200; x <= 200; x += 4) wave.push(cx + x, cy + Math.sin(x * 0.07 + time * 3) * 26 * Math.exp(-(x * x) / 9000));
    strokeShape(c, wave, SEPIA, 2, false);
    fillCircle(c, cx, cy, 6, INK.stamp);
  }
  c.lineCap = 'butt';
}

function drawSpecies(c, art, cx, cy, time) {
  if (art.fossil) {
    c.strokeStyle = SEPIA;
    c.lineWidth = 2;
    c.beginPath();
    c.ellipse(cx, cy, 170, 104, -0.1, 0, TAU);
    c.stroke();
    const spiral = [];
    for (let i = 0; i < 160; i++) spiral.push(cx + Math.cos(i * 0.12) * (4 + i * 0.5), cy + Math.sin(i * 0.12) * (4 + i * 0.5) * 0.85);
    strokeShape(c, spiral, SEPIA, 2.5, false);
    return;
  }
  if (art.type === 'ocean' || art.type === 'gas' || art.type === 'spore') {
    for (let i = 0; i < 9; i++) {
      const tentacle = [];
      for (let k = 0; k <= 9; k++) tentacle.push(cx - 56 + i * 14 + Math.sin(time * 2 + i + k * 0.8) * 7 * Math.min(1, k), cy - 4 + k * 13);
      strokeShape(c, tentacle, UMBER, 1.5, false);
    }
    c.strokeStyle = SEPIA;
    c.lineWidth = 2.5;
    c.beginPath();
    c.ellipse(cx, cy - 4, 78, 70, 0, Math.PI, TAU);
    c.closePath();
    c.stroke();
    for (let i = 1; i < 4; i++) line(c, cx - 70 + i * 35, cy - 4, cx - 40 + i * 20, cy - 60, RULE, 1.5);
  } else if (art.type === 'ice' || art.type === 'rock') {
    for (let i = 0; i < 9; i++) {
      const bx = cx - 100 + i * 25;
      strokeShape(c, [bx - 8, cy + 90, bx, cy + 10 - ((i * 37) % 60), bx + 8, cy + 90], SEPIA, 2);
    }
    line(c, cx - 130, cy + 90, cx + 130, cy + 90, SEPIA, 2);
  } else {
    for (let i = 0; i < 46; i++) {
      const d = 14 + i * 2.8;
      strokeCircle(c, cx + Math.cos(i * 2.4) * d, cy + Math.sin(i * 2.4) * d * 0.8, 3 + (i % 4), i % 7 ? SEPIA : INK.stamp, 1.5);
    }
  }
}

function drawRelic(c, glyph, cx, cy, time) {
  if (glyph === 'lens') {
    for (let i = 5; i >= 1; i--) strokeCircle(c, cx, cy, i * 20, i === 1 ? INK.stamp : SEPIA, 2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + time * 0.1;
      line(c, cx + Math.cos(a) * 112, cy + Math.sin(a) * 112, cx + Math.cos(a) * 140, cy + Math.sin(a) * 140, SEPIA, 2);
    }
  } else if (glyph === 'logbook') {
    strokeShape(c, [cx, cy - 70, cx - 150, cy - 90, cx - 150, cy + 80, cx, cy + 100, cx + 150, cy + 80, cx + 150, cy - 90, cx, cy - 70, cx, cy + 100], SEPIA, 2.5, false);
    for (let i = 0; i < 6; i++) {
      line(c, cx - 128, cy - 52 + i * 24, cx - 22, cy - 40 + i * 24, RULE, 2);
      line(c, cx + 22, cy - 40 + i * 24, cx + 128, cy - 52 + i * 24, RULE, 2);
    }
  } else if (glyph === 'wreck') {
    strokeShape(c, [cx - 160, cy + 10, cx - 60, cy - 40, cx - 10, cy - 10, cx - 30, cy + 40], SEPIA, 2.5);
    strokeShape(c, [cx + 10, cy - 30, cx + 150, cy - 50, cx + 170, cy, cx + 30, cy + 30], SEPIA, 2.5);
    for (let i = 0; i < 5; i++) line(c, cx - 140 + i * 24, cy + 4 - i * 9, cx - 120 + i * 24, cy + 24 - i * 9, RULE, 2);
  } else {
    const wide = glyph === 'key' ? 54 : 130;
    strokeShape(c, [cx - wide, cy - 84, cx + wide, cy - 84, cx + wide + 14, cy + 84, cx - wide - 14, cy + 84], SEPIA, 2.5);
    const spiral = [];
    for (let i = 0; i < 80; i++) spiral.push(cx + Math.cos(i * 0.25) * i * 0.62, cy + Math.sin(i * 0.25) * i * 0.62);
    strokeShape(c, spiral, INK.stamp, 2.5, false);
  }
}
