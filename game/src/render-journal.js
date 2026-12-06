// Expedition journal screen: category tabs with completion, the entry list and an illustrated record card.
import { PALETTE, drawText, drawPanel, drawFittedText, drawWrapped, drawBar, drawRingGauge, drawKeyHintRow,
  roundRectPath } from './ui-kit.js';
import { JOURNAL_CATEGORIES, journalEntries, journalCompletion } from './journal.js';
import { drawSpecimenPlate } from './render-specimens.js';
import { drawCrewPortrait } from './render-hud.js';
import { averageMorale, crewMember } from './crew.js';

const EMPTY_HINTS = {
  worlds: 'Scan a system twice to profile its worlds.',
  life: 'Survey living worlds and sample fossil beds.',
  relics: 'Salvage wrecks, sample ruins and find the vault keys.',
  signals: 'Deep scan fragment systems to cast bearings.',
  phenomena: 'Study anomalies, weather flares, ride lenses.',
};

export function renderExpeditionJournal(c, s) {
  drawJournalBackdrop(c);
  const completion = journalCompletion(s);
  drawJournalHeader(c, s, completion);
  drawCategoryTabs(c, s, completion);
  const category = JOURNAL_CATEGORIES[s.journalTab] || JOURNAL_CATEGORIES[0];
  const entries = journalEntries(s, category.id);
  if (s.journalIndex >= entries.length) s.journalIndex = Math.max(0, entries.length - 1);
  drawEntryList(c, s, category, entries);
  drawRecordCard(c, s, category, entries[s.journalIndex]);
  drawJournalFooter(c, s);
}

function drawJournalBackdrop(c) {
  const bg = c.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#071622');
  bg.addColorStop(1, '#0b1d26');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1280, 800);
  const glow = c.createRadialGradient(1000, 380, 30, 1000, 380, 520);
  glow.addColorStop(0, 'rgba(244, 203, 142, 0.10)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = glow;
  c.fillRect(0, 0, 1280, 800);
  c.strokeStyle = 'rgba(143, 214, 206, 0.05)';
  c.lineWidth = 1;
  for (let x = 0; x < 1280; x += 40) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 800);
    c.stroke();
  }
}

function drawJournalHeader(c, s, completion) {
  drawText(c, '✦  APHELION  /  EXPEDITION RECORD', 30, 38, 17, PALETTE.teal, 800);
  drawText(c, 'EXPEDITION JOURNAL', 30, 86, 40, PALETTE.ink, 850);
  const days = Math.floor(s.days) + 1;
  drawText(c, `DAY ${days}  ·  ${completion.found} RECORDS  ·  ${s.systems.filter((x) => x.visited).length} SYSTEMS VISITED`,
    560, 86, 18, PALETTE.muted, 700);
  drawRingGauge(c, 1200, 62, 40, completion.overall, PALETTE.gold, 9);
  drawText(c, `${Math.round(completion.overall * 100)}%`, 1200, 70, 22, PALETTE.gold, 850, 'center');
  drawText(c, 'RECORDED', 1140, 70, 16, PALETTE.muted, 800, 'right');
}

function drawCategoryTabs(c, s, completion) {
  JOURNAL_CATEGORIES.forEach((cat, i) => {
    const x = 30;
    const y = 122 + i * 118;
    const selected = i === s.journalTab;
    const { count, total } = completion.byCategory[cat.id];
    c.fillStyle = selected ? 'rgba(143, 230, 214, 0.13)' : 'rgba(6, 22, 32, 0.85)';
    roundRectPath(c, x, y, 300, 106, 8);
    c.fill();
    c.strokeStyle = selected ? cat.color : 'rgba(143, 214, 206, 0.22)';
    c.lineWidth = selected ? 2 : 1;
    roundRectPath(c, x + 0.5, y + 0.5, 299, 105, 8);
    c.stroke();
    drawText(c, cat.icon, x + 34, y + 50, 32, cat.color, 800, 'center');
    drawText(c, cat.title, x + 66, y + 36, 21, PALETTE.ink, 850);
    drawText(c, `${Math.min(count, total)} / ${total}`, x + 284, y + 36, 20, cat.color, 850, 'right');
    drawBar(c, x + 66, y + 50, 218, 6, count / total, cat.color);
    drawFittedText(c, cat.blurb, x + 66, y + 84, 222, 16, PALETTE.muted, 600);
    s.hotspots.push({ x, y, w: 300, h: 106, action: 'journalTab', arg: i });
  });
}

function drawEntryList(c, s, category, entries) {
  const x = 350;
  const y = 122;
  drawPanel(c, x, y, 410, 578, category.color);
  drawText(c, category.title, x + 18, y + 34, 20, category.color, 850);
  drawText(c, `${entries.length} FOUND`, x + 392, y + 34, 16, PALETTE.muted, 800, 'right');
  if (!entries.length) {
    drawText(c, 'NO RECORDS YET', x + 18, y + 90, 20, PALETTE.ink, 800);
    drawWrapped(c, EMPTY_HINTS[category.id], x + 18, y + 118, 370, 22, 17, PALETTE.muted, 500, 3);
    return;
  }
  const visible = entries.length > 8 ? 7 : 8;
  const first = Math.max(0, Math.min(s.journalIndex - 3, entries.length - visible));
  entries.slice(first, first + visible).forEach((entry, i) => {
    const index = first + i;
    const top = y + 52 + i * 65;
    const selected = index === s.journalIndex;
    if (selected) {
      c.fillStyle = 'rgba(244, 203, 142, 0.12)';
      c.fillRect(x + 8, top, 394, 60);
      c.fillStyle = PALETTE.gold;
      c.fillRect(x + 8, top, 4, 60);
    }
    drawFittedText(c, entry.title, x + 22, top + 25, 290, 19, selected ? PALETTE.gold : PALETTE.ink, 800);
    drawText(c, `DAY ${entry.day}`, x + 392, top + 25, 16, PALETTE.muted, 700, 'right');
    drawFittedText(c, entry.subtitle, x + 22, top + 49, 370, 16, PALETTE.muted, 600);
    s.hotspots.push({ x: x + 8, y: top, w: 394, h: 60, action: 'journalEntry', arg: index });
  });
  if (entries.length > visible) {
    drawText(c, `↑ ↓  ${entries.length - visible} MORE RECORDS`, x + 22, y + 538, 16, PALETTE.teal, 800);
  }
}

function drawRecordCard(c, s, category, entry) {
  const x = 780;
  const y = 122;
  const w = 470;
  drawPanel(c, x, y, w, 578, PALETTE.gold);
  c.save();
  roundRectPath(c, x + 14, y + 14, w - 28, 270, 6);
  c.clip();
  drawSpecimenPlate(c, entry ? entry.art : { kind: category.id }, x + 14, y + 14, w - 28, 270, s.elapsed);
  c.restore();
  if (!entry) {
    drawText(c, 'AWAITING DISCOVERY', x + 22, y + 330, 24, PALETTE.muted, 850);
    return;
  }
  drawFittedText(c, entry.title, x + 22, y + 326, w - 44, 28, PALETTE.ink, 850);
  drawFittedText(c, entry.subtitle.toUpperCase(), x + 22, y + 354, w - 44, 16, category.color, 800);
  drawText(c, `RECORDED DAY ${entry.day}  ·  ${entry.system.toUpperCase()}`, x + 22, y + 382, 16, PALETTE.muted, 700);
  c.fillStyle = 'rgba(143, 214, 206, 0.25)';
  c.fillRect(x + 22, y + 396, w - 44, 1);
  drawWrapped(c, entry.detail, x + 22, y + 426, w - 44, 26, 18, PALETTE.ink, 500, 4);
  const member = crewMember(s, CATEGORY_CREW[category.id]);
  if (!member) return;
  c.fillStyle = 'rgba(143, 230, 214, 0.07)';
  c.fillRect(x + 14, y + 520, w - 28, 50);
  drawCrewPortrait(c, member, x + 40, y + 545, 18);
  drawText(c, `FILED BY ${member.name.toUpperCase()}`, x + 68, y + 541, 16, member.color, 800);
  drawFittedText(c, `“${member.note}”`, x + 68, y + 562, w - 100, 16, PALETTE.muted, 600);
}

const CATEGORY_CREW = { worlds: 'xeno', life: 'xeno', relics: 'engineer', signals: 'pilot', phenomena: 'medic' };

function drawJournalFooter(c, s) {
  c.fillStyle = 'rgba(3, 14, 24, 0.95)';
  c.fillRect(0, 716, 1280, 84);
  drawKeyHintRow(c, [['← →', 'CATEGORY'], ['↑ ↓', 'ENTRY'], ['CLICK', 'SELECT'], ['J', 'CLOSE JOURNAL']], 30, 768, 17, 26);
  drawText(c, 'CREW', 860, 768, 17, PALETTE.muted, 800);
  s.crew.forEach((member, i) => drawCrewPortrait(c, member, 940 + i * 50, 762, 19));
  drawText(c, `MORALE ${averageMorale(s)}`, 1250, 768, 18, PALETTE.green, 850, 'right');
}
