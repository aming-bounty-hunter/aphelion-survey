// Flight instruments: resource bar, crew roster, objectives, target card, field log, alerts and banners.
import { PALETTE as P, KIND_COLORS, drawText, drawPanel, drawBar, drawFittedText, drawSparkle, drawPips, formatDay,
  setFont, fitText, fillCircle, strokeCircle, paintRect, drawFigureBar, drawLogPanel, drawHintBar } from './ui-kit.js';
import { routeCost } from './economy.js';
import { crewMood, SKILL_THRESHOLD } from './crew.js';
import { journalCompletion } from './journal.js';
import { vaultSummary } from './vault-puzzle.js';
import { signalProgress, FRAGMENTS_NEEDED } from './triangulation.js';
import { isShelteredFromStar } from './solar-flares.js';
import { MISSION_DAYS } from './world.js';

export function drawHud(c, s) {
  const record = `${Math.round(journalCompletion(s).overall * 100)}%`;
  drawFigureBar(c, 'APHELION', 'SURVEY', [
    [188, 'SYSTEM', s.systems[s.system].name.toUpperCase(), P.ink],
    [432, 'FUEL', `${Math.ceil(s.fuel)} / ${s.maxFuel}`, s.fuel < 20 ? P.red : P.teal],
    [596, 'HULL', `${Math.ceil(s.hull)}%`, s.hull < 35 ? P.red : P.ink],
    [714, 'DATA', `${s.data} ◈`, P.gold],
    [842, 'DAY', `${formatDay(s.days)} / ${MISSION_DAYS}`, s.days > 48 ? P.red : P.ink],
    [990, 'JOURNAL', record, P.green],
    [1124, 'CARGO', `${s.cargo} / ${s.maxCargo}`, P.ink],
  ]);
  drawBar(c, 432, 57, 140, 4, s.fuel / s.maxFuel, s.fuel < 20 ? P.red : P.teal);
  drawBar(c, 596, 57, 96, 4, s.hull / 100, '#e8c18c');
  if (s.journal.fresh > 0) {
    setFont(c, 23, 850);
    const x = 1000 + c.measureText(record).width;
    paintRect(c, x - 4, 34, 46, 22, 'rgba(244, 203, 142, 0.2)');
    drawText(c, 'NEW', x + 1, 51, 16, P.gold, 850);
  }
  s.hotspots.push({ x: 980, y: 0, w: 130, h: 64, action: 'journal' });
  drawCrewRoster(c, s);
  drawObjectives(c, s);
  if (s.target) drawTargetCard(c, s);
  drawLogPanel(c, s.log.slice(0, 5), 1004, 76, 480, 'FIELD LOG', P.teal);
  drawScanStatus(c, s);
  if (s.flare && (s.flare.countdown <= 11 || s.flare.flash > 0)) drawFlareAlert(c, s);
  if (s.showHints) drawHintBar(c, [['W', 'THRUST'], ['A D', 'TURN'], ['SPACE', 'SCAN'], ['E', 'INTERACT'], ['M', 'CHART'], ['J', 'JOURNAL'], ['F', 'STATION'], ['C', 'REFINE'], ['H', 'HELP']]);
  if (s.message && s.message.time > 0) drawMessage(c, s.message);
}

export function drawCrewPortrait(c, member, x, y, r) {
  const look = member.look;
  const oval = (dy, rx, ry, color, start = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y + r * dy, r * rx, r * ry, 0, start, Math.PI * 2);
    c.fill();
  };
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  fillCircle(c, x, y, r, '#10232e');
  oval(0.95, 0.95, 0.55, look.suit);
  oval(-0.05, 0.42, 0.5, look.skin);
  oval(-0.38, 0.46, 0.26, look.hair, Math.PI);
  c.restore();
  strokeCircle(c, x, y, r - 1, member.morale >= SKILL_THRESHOLD ? look.visor : P.red, 2.5);
}

const MOOD_COLORS = { INSPIRED: P.green, STEADY: P.teal, UNEASY: P.gold, SHAKEN: P.red };

function drawCrewRoster(c, s) {
  drawPanel(c, 14, 76, 262, 248, '#ffb8d0');
  drawText(c, 'CREW', 28, 104, 18, P.ink, 850);
  drawText(c, 'MORALE', 262, 104, 16, P.muted, 700, 'right');
  s.crew.forEach((member, i) => {
    const top = 116 + i * 51;
    const online = member.morale >= SKILL_THRESHOLD;
    drawCrewPortrait(c, member, 44, top + 22, 18);
    drawText(c, member.role, 70, top + 16, 16, member.color, 800);
    const roleWidth = c.measureText(member.role).width;
    drawFittedText(c, member.name.split(' ')[0], 76 + roleWidth, top + 16, 150 - roleWidth, 16, P.ink, 600);
    drawText(c, String(member.morale), 262, top + 16, 16, online ? P.ink : P.red, 800, 'right');
    drawText(c, online ? member.effect : 'SKILL OFFLINE', 70, top + 37, 16, online ? P.muted : P.red, 600);
    drawBar(c, 70, top + 43, 192, 4, member.morale / 100, MOOD_COLORS[crewMood(member)]);
  });
}

function drawObjectives(c, s) {
  drawPanel(c, 14, 334, 262, 176, P.amber);
  drawText(c, 'SIGNAL ORIGIN', 28, 362, 18, P.ink, 850);
  const found = signalProgress(s);
  drawText(c, `${found} / ${FRAGMENTS_NEEDED}`, 28, 400, 32, s.originFixed ? P.gold : P.ink, 850);
  drawText(c, s.originFixed ? 'ORIGIN FIXED' : 'BEARINGS', 110, 386, 16, P.amber, 800);
  drawPips(c, 111, 393, FRAGMENTS_NEEDED, found, P.amber, 14, 6);
  const active = s.contracts.active[0];
  let line = 432;
  if (active) {
    drawText(c, 'CONTRACT', 28, line, 16, KIND_COLORS.CONTRACT, 800);
    drawFittedText(c, `${active.short} · ${active.system != null ? s.systems[active.system].name.toUpperCase() : 'ANY WORLD'}`, 28, line + 21, 236, 16, P.ink, 600);
    line += 46;
  } else if (s.systems[s.system].type === 'anchorage') {
    drawText(c, 'F  STATION CONTRACTS', 28, line, 16, KIND_COLORS.CONTRACT, 800);
    s.hotspots.push({ x: 14, y: line - 18, w: 262, h: 26, action: 'station' });
    line += 26;
  }
  const vault = vaultSummary(s);
  if (vault) {
    drawText(c, 'VAULT', 28, line, 16, KIND_COLORS.RELIC, 800);
    drawFittedText(c, vault, 90, line, 174, 16, P.ink, 600);
  } else if (!active) drawFittedText(c, s.rumour ? `RUMOUR · ${s.rumour.toUpperCase()}` : 'DEEP SCAN TO FIND FRAGMENTS', 28, line, 236, 16, P.muted, 700);
}

function drawTargetCard(c, s) {
  const t = s.target;
  const dist = Math.max(0, Math.hypot(t.x - s.ship.x, t.y - s.ship.y) - (t.r || 0));
  const canLand = t.r && t.level >= 2 && s.system !== 15;
  drawPanel(c, 14, 520, 262, canLand ? 150 : 112, P.gold);
  drawText(c, 'TARGET LOCK', 28, 546, 16, P.muted, 800);
  drawFittedText(c, t.name.toUpperCase(), 28, 572, 236, 21, P.gold, 850);
  drawText(c, `${Math.round(dist)} KM  ·  EST ${Math.ceil(dist / 50)} FUEL`, 28, 597, 16, P.ink, 700);
  drawText(c, s.autopilot ? 'AUTOPILOT ENGAGED' : 'Q  AUTOPILOT', 28, 620, 16, P.teal, 800);
  if (!canLand) return;
  const near = dist < 190;
  paintRect(c, 28, 632, 234, 30, near ? 'rgba(244, 203, 142, 0.22)' : 'rgba(120, 140, 140, 0.18)');
  paintRect(c, 28, 632, 234 * Math.min(1, s.landHold / 1.2), 30, 'rgba(244, 203, 142, 0.55)');
  drawText(c, near ? 'HOLD E  /  CLICK TO LAND' : 'APPROACH TO LAND', 145, 653, 16, near ? P.gold : P.muted, 850, 'center');
  s.hotspots.push({ x: 28, y: 632, w: 234, h: 30, action: 'land' });
}

function drawScanStatus(c, s) {
  const sys = s.systems[s.system];
  const level = sys.scanLevel || 0;
  drawPanel(c, 1004, 566, 262, 98, P.teal);
  drawText(c, 'SCAN ARRAY', 1020, 594, 16, P.muted, 800);
  drawPips(c, 1144, 581, 3, level, P.teal, 30, 6);
  drawText(c, level >= 3 ? 'SYSTEM FULLY SCANNED' : `SPACE  ·  ${['PING', 'SURVEY', 'DEEP SCAN'][level]}`, 1020, 624, 18, P.ink, 800);
  const costs = sys.edges.map((e) => routeCost(s, e));
  drawText(c, `JUMPS ${Math.min(...costs)}–${Math.max(...costs)} FUEL`, 1020, 650, 16, P.muted, 700);
}

function drawFlareAlert(c, s) {
  paintRect(c, 400, 74, 480, 62, 'rgba(70, 14, 12, 0.9)');
  c.strokeStyle = `rgba(255, 143, 125, ${0.65 + Math.sin(s.elapsed * 8) * 0.35})`;
  c.lineWidth = 2;
  c.strokeRect(401, 75, 478, 60);
  drawText(c, '⚠  ' + (s.flare.flash > 0.2 ? 'SOLAR FLARE ERUPTING' : `SOLAR FLARE IN ${Math.max(0, s.flare.countdown).toFixed(1)} S`), 418, 101, 20, P.red, 850);
  const safe = isShelteredFromStar(s);
  drawText(c, safe ? "SHELTERED IN A WORLD'S SHADOW" : 'EXPOSED  ·  HIDE BEHIND A WORLD', 418, 125, 16, safe ? P.green : P.gold, 800);
}

export function drawMessage(c, message, y = 600) {
  drawPanel(c, 340, y, 600, 64, P.gold);
  drawText(c, message.title, 362, y + 27, 18, P.gold, 850);
  drawFittedText(c, message.detail, 362, y + 51, 560, 16, P.ink, 600);
}

// The discovery banner slides in with sparkles, coloured by the kind of the newest log entry.
export function drawBanner(c, s) {
  const banner = s.banner;
  if (!banner || banner.time <= 0) return;
  const age = 5 - banner.time;
  const x = 340 + (1 - Math.min(1, age * 3)) * 90;
  const color = KIND_COLORS[s.log[0] ? s.log[0].kind : 'DISCOVERY'] || P.gold;
  c.globalAlpha = Math.min(1, banner.time * 2);
  drawPanel(c, x, 678, 600, 70, color);
  drawText(c, '✦  ' + banner.title, x + 20, 708, 21, color, 850);
  setFont(c, 16, 600);
  drawText(c, fitText(c, banner.detail, 560), x + 20, 734, 16, P.ink, 600);
  for (let i = 0; age < 1.6 && i < 14; i++) {
    const t = (i * 0.37 + age * 0.9) % 1;
    drawSparkle(c, x + 10 + ((i * 97) % 580), 713 - Math.sin(t * Math.PI) * (40 + (i % 4) * 12), 3 + (i % 3) * 2, (1.6 - age) * (1 - t), i % 2 ? '#fff2c8' : color);
  }
  c.globalAlpha = 1;
}
