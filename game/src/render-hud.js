// Flight instruments: the place, the mission, the instrument rail, crew, field notes, alerts and the discovery plate.
import { INK, drawText, drawLabel, drawFitted, drawWrapped, drawInstrument, drawStamp, drawKeyRow, withHalo, edgeShade, line, easeOut,
  clamp01, formatDay, drawGlow, setFont, fillShape } from './draw-kit.js';
import { drawIcon, drawCrewMedallion, TYPE_ICONS } from './icons.js';
import { SYSTEM_NOTES } from './universe.js';
import { routeCost } from './economy.js';
import { SKILL_THRESHOLD, averageMorale } from './crew.js';
import { journalCompletion } from './journal.js';
import { vaultSummary } from './vault-puzzle.js';
import { signalProgress, FRAGMENTS_NEEDED } from './triangulation.js';
import { shelteringWorld } from './solar-flares.js';
import { MISSION_DAYS } from './world.js';

export function drawHud(c, s) {
  const sys = s.systems[s.system];
  edgeShade(c, 0, 0, 1280, 160, 'up', 0.7);
  edgeShade(c, 0, 630, 1280, 170, 'down', 0.88);
  edgeShade(c, 900, 0, 380, 800, 'right', 0.6);
  withHalo(c, () => {
    drawIcon(c, TYPE_ICONS[sys.type], 52, 101, 18, INK.ash);
    drawText(c, sys.name, 40, 76, 52, INK.bone, 'italic');
    drawText(c, SYSTEM_NOTES[sys.type], 70, 107, 16, INK.ash);
  });
  drawMission(c, s);
  drawFieldNotes(c, s, s.log.slice(0, 5), 950, 202, `journal ${Math.round(journalCompletion(s).overall * 100)}%`);
  s.hotspots.push({ x: 942, y: 170, w: 310, h: 44, action: 'journal' });
  drawRail(c, s, sys);
  if (s.flare && (s.flare.countdown <= 11 || s.flare.flash > 0)) drawFlareAlert(c, s);
  if (s.showHints) drawKeyRow(c, [['W', 'thrust'], ['A D', 'turn'], ['SPACE', 'scan'], ['E', 'interact'], ['M', 'chart'], ['J', 'journal'], ['H', 'help']], 40, 786, INK.bone, INK.ash, 22);
  if (s.message && s.message.time > 0) drawMessage(c, s.message);
}

const KIND_ICONS = {
  MISSION: 'route', SCAN: 'scan', DISCOVERY: 'world', SALVAGE: 'wreck', RESOURCE: 'belt', HAZARD: 'hazard', ANOMALY: 'anomaly',
  FRAGMENT: 'signal', ROUTE: 'route', STATION: 'station', SURFACE: 'life', CREW: 'crew', CONTRACT: 'journal', RELIC: 'key',
};

// The mission, top right: bearings toward the origin, then the next lead, the vault and a contract.
function drawMission(c, s) {
  const found = signalProgress(s);
  const job = s.contracts.active[0];
  const vault = vaultSummary(s);
  const lines = [
    [s.originFixed ? `Course for ${s.systems[15].name}` : s.rumour ? `Rumour: deep scan ${s.rumour}` : 'Deep scan systems for fragments', INK.bone],
    vault && [`Vault · ${vault}`, INK.ash],
    job ? [`Contract · ${job.short}${job.system != null ? ' · ' + s.systems[job.system].name : ''}`, INK.ash]
      : s.systems[s.system].type === 'anchorage' && ['F · station contracts', INK.ash],
  ].filter(Boolean);
  withHalo(c, () => {
    drawText(c, s.originFixed ? 'Origin fixed' : 'Signal bearings', 1150, 58, 16, INK.ash, 'mono', 'right');
    for (let i = 0; i < FRAGMENTS_NEEDED; i++) {
      const x = 1176 + i * 26;
      const diamond = [x, 44, x + 9, 53, x, 62, x - 9, 53];
      if (i < found) fillShape(c, diamond, INK.signal);
      else fillShape(c, diamond, 'rgba(98, 101, 111, 0.35)');
    }
    lines.forEach(([text, color], i) => drawFitted(c, text, 1240, 88 + i * 22, 380, 16, color, 'mono', 'right'));
  });
}

// The field notebook: day, icon and title, the note in up to two lines, a vermilion stamp leading the big finds;
// as many entries as fit above `bottom`.
export function drawFieldNotes(c, s, entries, x, y, aside, width = 290, bottom = 600) {
  withHalo(c, () => {
    drawText(c, 'Field notes', x, y, 30, INK.bone, 'italic');
    if (aside) drawText(c, aside, x + width, y, 16, s.journal.fresh > 0 ? INK.signal : INK.ash, 'mono', 'right');
  });
  line(c, x, y + 12, x + width, y + 12, 'rgba(239, 230, 208, 0.35)');
  const fresh = s.banner && s.banner.time > 0 ? clamp01((5 - s.banner.time) * 1.6) : 1;
  let top = y + 44;
  entries.forEach((entry, i) => {
    if (top > bottom) return;
    const indent = entry.stamp ? 108 : 0;
    c.save();
    c.globalAlpha = i ? 1 : 0.25 + 0.75 * fresh;
    let lines = 1;
    withHalo(c, () => {
      drawText(c, `D${String(entry.day).padStart(2, '0')}`, x, top, 16, INK.ash);
      drawIcon(c, KIND_ICONS[entry.kind] || 'scan', x + 52, top - 6, 16, entry.kind === 'HAZARD' || entry.stamp ? INK.signal : INK.bone);
      drawFitted(c, entry.title, x + 68, top, width - 68, 17, INK.bone);
      lines = drawWrapped(c, entry.detail, x + indent, top + 23, width - indent, 20, 16, INK.ash, 'mono', 2);
    });
    if (entry.stamp) drawStamp(c, entry.stamp, x + 48, top + 18, INK.signal, -0.06, 16, i ? 1 : fresh * 1.4);
    c.restore();
    top += 48 + lines * 20;
  });
}

// The instrument rail: fuel, hull, data, day, scan and jump range as figures over tick gauges; the crew at the right.
function drawRail(c, s, sys) {
  const level = sys.scanLevel || 0;
  const costs = sys.edges.map((e) => routeCost(s, e));
  withHalo(c, () => {
    drawInstrument(c, 'Fuel', String(Math.ceil(s.fuel)), `/${s.maxFuel}`, 40, 724, s.fuel / s.maxFuel, s.fuel < 20 ? INK.signal : INK.bone);
    drawInstrument(c, 'Hull', String(Math.ceil(s.hull)), '%', 222, 724, s.hull / 100, s.hull < 35 ? INK.signal : INK.bone);
    drawInstrument(c, 'Data', String(s.data), '', 404, 724, null);
    drawIcon(c, 'data', 414, 748, 16, INK.ash);
    drawText(c, 'to spend', 430, 754, 16, INK.ash);
    drawInstrument(c, 'Day', formatDay(s.days), `/${MISSION_DAYS}`, 560, 724, s.days / MISSION_DAYS, s.days > 48 ? INK.signal : INK.bone);
    drawInstrument(c, 'Scan', `${level}/3`, '', 742, 724, null);
    drawText(c, level >= 3 ? 'all three done' : `next: ${['ping', 'survey', 'deep scan'][level]}`, 742, 754, 16, INK.ash);
    drawInstrument(c, 'Jumps', `${Math.min(...costs)}–${Math.max(...costs)}`, '', 920, 724, null);
    drawText(c, 'fuel', 920, 754, 16, INK.ash);
    drawLabel(c, `Crew ${averageMorale(s)}`, 1240, 686, INK.ash, 'right');
  });
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = i < level ? INK.bone : INK.smoke;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(822, 726, 8 + i * 9, -Math.PI / 2, 0);
    c.stroke();
  }
  s.crew.forEach((member, i) => drawCrewMedallion(c, member, 1058 + i * 56, 726, 20, member.morale >= SKILL_THRESHOLD));
}

function drawFlareAlert(c, s) {
  const shelter = shelteringWorld(s);
  withHalo(c, () => {
    const w = drawText(c, s.flare.flash > 0.2 ? 'Flare erupting' : `Flare in ${Math.max(0, s.flare.countdown).toFixed(1)} s`, 576, 204, 40, `rgba(255, 106, 61, ${0.7 + Math.sin(s.elapsed * 9) * 0.3})`, 'serif', 'center');
    drawIcon(c, 'storm', 576 - w / 2 - 24, 190, 26, INK.signal);
    drawText(c, shelter ? `Sheltered behind ${shelter.name}` : "Exposed · put a world between you and the star", 576, 234, 17, shelter ? INK.bone : INK.signal, 'mono', 'center');
  }, 16);
}

export function drawMessage(c, message, y = 640) {
  withHalo(c, () => {
    line(c, 400, y - 6, 412, y - 6, INK.signal, 3);
    drawText(c, message.title, 422, y, 18, INK.bone);
    drawFitted(c, message.detail, 422, y + 22, 460, 16, INK.ash);
  }, 10);
}

export function drawBanner(c, s) {
  const banner = s.banner;
  if (!banner || banner.time <= 0) return;
  const entry = s.log[0] || {};
  drawDiscoveryPlate(c, banner.title, banner.detail, 5 - banner.time, banner.time, KIND_ICONS[entry.kind] || 'world', entry.stamp);
}

// The discovery plate: a hairline unrolls, the serif title rises, details type in and the stamp slams down in embers.
export function drawDiscoveryPlate(c, title, detail, age, remaining, icon, stamp, extra = '', x = 600) {
  c.save();
  c.globalAlpha = clamp01(remaining * 2);
  c.translate(x, 214);
  c.scale(1, 0.3);
  drawGlow(c, 0, 0, 380, 'rgba(7, 9, 16, 0.82)', 'rgba(7, 9, 16, 0)');
  c.setTransform(1, 0, 0, 1, 0, 0);
  const open = easeOut(age * 2.6) * 300;
  line(c, x - open, 172, x + open, 172, INK.bone);
  line(c, x - open, extra ? 284 : 264, x + open, extra ? 284 : 264, 'rgba(239, 230, 208, 0.4)');
  const rise = easeOut((age - 0.15) * 2.4);
  c.globalAlpha *= rise;
  setFont(c, 40, 'serif');
  const w = c.measureText(title).width;
  const cx = x - (stamp ? 54 : 0);
  withHalo(c, () => {
    drawText(c, title, cx, 226 + (1 - rise) * 12, 40, INK.bone, 'serif', 'center');
    drawIcon(c, icon, cx - w / 2 - 26, 212, 22, stamp ? INK.signal : INK.bone);
    drawFitted(c, detail.slice(0, Math.ceil(detail.length * clamp01((age - 0.2) * 4))), x, 252, 600, 16, INK.ash, 'mono', 'center');
    if (extra) drawText(c, extra, x, 274, 16, INK.signal, 'mono', 'center');
  });
  const sx = cx + w / 2 + 64;
  if (stamp) drawStamp(c, stamp, sx, 214, INK.signal, -0.09, 18, clamp01((age - 0.35) * 6));
  c.restore();
  const t = age - 0.4;
  if (!stamp || t < 0 || t > 1.1) return;
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const a = i * 2.39996;
    const d = easeOut(t * 1.4) * (40 + (i % 5) * 18);
    drawGlow(c, sx + Math.cos(a) * d, 214 + Math.sin(a) * d * 0.7 + t * t * 30, 8 * (1 - t / 1.1), `rgba(255, ${120 + (i % 3) * 40}, 70, ${0.9 * (1 - t / 1.1)})`);
  }
  c.globalCompositeOperation = 'source-over';
}
