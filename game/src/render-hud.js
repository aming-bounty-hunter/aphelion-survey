// Flight instruments: resource bar, crew roster, objectives, target card, field log and alerts.
import { PALETTE, KIND_COLORS, drawText, drawPanel, drawBar, drawFittedText, drawKeyHintRow, drawSparkle,
  drawPips, formatDay, setFont, fitText } from './ui-kit.js';
import { routeCost } from './economy.js';
import { crewMood, SKILL_THRESHOLD } from './crew.js';
import { journalCompletion } from './journal.js';
import { contractTargets } from './contracts.js';
import { vaultSummary } from './vault-puzzle.js';
import { signalProgress, FRAGMENTS_NEEDED } from './triangulation.js';
import { isShelteredFromStar } from './solar-flares.js';
import { MISSION_DAYS } from './world.js';

export function drawHud(c, s) {
  drawResourceBar(c, s);
  drawCrewRoster(c, s, 14, 76);
  drawObjectives(c, s, 14, 334);
  if (s.target) drawTargetCard(c, s, 14, 520);
  drawFieldLog(c, s, 1004, 76);
  drawScanStatus(c, s, 1004, 566);
  if (s.flare) drawFlareAlert(c, s);
  if (s.showHints) drawFlightHints(c);
  if (s.message && s.message.time > 0) drawMessage(c, s.message);
}

function drawResourceBar(c, s) {
  c.fillStyle = 'rgba(3, 14, 24, 0.95)';
  c.fillRect(0, 0, 1280, 64);
  c.fillStyle = 'rgba(143, 214, 206, 0.35)';
  c.fillRect(0, 63, 1280, 1);
  drawText(c, '✦', 18, 42, 26, PALETTE.teal, 800);
  drawText(c, 'APHELION', 50, 32, 21, PALETTE.ink, 850);
  drawText(c, 'SURVEY', 51, 52, 15, PALETTE.teal, 800);
  const sys = s.systems[s.system];
  const record = Math.round(journalCompletion(s).overall * 100);
  const figures = [
    [188, 'SYSTEM', sys.name.toUpperCase(), PALETTE.ink],
    [432, 'FUEL', `${Math.ceil(s.fuel)} / ${s.maxFuel}`, s.fuel < 20 ? PALETTE.red : PALETTE.teal],
    [596, 'HULL', `${Math.ceil(s.hull)}%`, s.hull < 35 ? PALETTE.red : PALETTE.ink],
    [714, 'DATA', `${s.data} ◈`, PALETTE.gold],
    [842, 'DAY', `${formatDay(s.days)} / ${MISSION_DAYS}`, s.days > 48 ? PALETTE.red : PALETTE.ink],
    [990, 'JOURNAL', `${record}%`, PALETTE.green],
    [1124, 'CARGO', `${s.cargo} / ${s.maxCargo}`, PALETTE.ink],
  ];
  for (const [x, label, value, color] of figures) {
    drawText(c, label, x, 24, 16, PALETTE.muted, 700);
    drawText(c, value, x, 52, 23, color, 800);
  }
  drawBar(c, 432, 57, 140, 4, s.fuel / s.maxFuel, s.fuel < 20 ? PALETTE.red : PALETTE.teal);
  drawBar(c, 596, 57, 96, 4, s.hull / 100, '#e8c18c');
  if (s.journal.fresh > 0) {
    setFont(c, 23, 800);
    const at = 990 + c.measureText(`${record}%`).width + 10;
    c.fillStyle = 'rgba(244, 203, 142, 0.2)';
    c.fillRect(at - 4, 34, 46, 22);
    drawText(c, 'NEW', at + 1, 51, 16, PALETTE.gold, 850);
  }
  s.hotspots.push({ x: 980, y: 0, w: 130, h: 64, action: 'journal' });
}

export function drawCrewPortrait(c, member, x, y, r) {
  const look = member.look;
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = '#10232e';
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.fillStyle = look.suit;
  c.beginPath();
  c.ellipse(x, y + r * 0.95, r * 0.95, r * 0.55, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = look.skin;
  c.beginPath();
  c.ellipse(x, y - r * 0.05, r * 0.42, r * 0.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = look.hair;
  c.beginPath();
  c.ellipse(x, y - r * 0.38, r * 0.46, r * 0.26, 0, Math.PI, Math.PI * 2);
  c.fill();
  c.restore();
  c.strokeStyle = member.morale >= SKILL_THRESHOLD ? look.visor : PALETTE.red;
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(x, y, r - 1, 0, Math.PI * 2);
  c.stroke();
}

function drawCrewRoster(c, s, x, y) {
  const h = 248;
  drawPanel(c, x, y, 262, h, '#ffb8d0');
  drawText(c, 'CREW', x + 14, y + 28, 18, PALETTE.ink, 850);
  drawText(c, 'MORALE', x + 248, y + 28, 16, PALETTE.muted, 700, 'right');
  s.crew.forEach((member, i) => {
    const top = y + 40 + i * 51;
    const online = member.morale >= SKILL_THRESHOLD;
    drawCrewPortrait(c, member, x + 30, top + 22, 18);
    drawText(c, member.role, x + 56, top + 16, 16, member.color, 800);
    setFont(c, 16, 800);
    const roleWidth = c.measureText(member.role).width;
    drawFittedText(c, member.name.split(' ')[0], x + 62 + roleWidth, top + 16, 120 - roleWidth + 60, 16, PALETTE.ink, 600);
    drawText(c, String(member.morale), x + 248, top + 16, 16, online ? PALETTE.ink : PALETTE.red, 800, 'right');
    drawText(c, online ? member.effect : 'SKILL OFFLINE', x + 56, top + 37, 16, online ? PALETTE.muted : PALETTE.red, 600);
    drawBar(c, x + 56, top + 43, 192, 4, member.morale / 100, moodColor(member));
  });
}

function moodColor(member) {
  const mood = crewMood(member);
  if (mood === 'INSPIRED') return PALETTE.green;
  if (mood === 'STEADY') return PALETTE.teal;
  if (mood === 'UNEASY') return PALETTE.gold;
  return PALETTE.red;
}

function drawObjectives(c, s, x, y) {
  drawPanel(c, x, y, 262, 176, PALETTE.amber);
  drawText(c, 'SIGNAL ORIGIN', x + 14, y + 28, 18, PALETTE.ink, 850);
  const found = signalProgress(s);
  drawText(c, `${found} / ${FRAGMENTS_NEEDED}`, x + 14, y + 66, 32, s.originFixed ? PALETTE.gold : PALETTE.ink, 850);
  drawText(c, s.originFixed ? 'ORIGIN FIXED' : 'BEARINGS', x + 96, y + 52, 16, PALETTE.amber, 800);
  drawPips(c, x + 97, y + 59, FRAGMENTS_NEEDED, found, PALETTE.amber, 14, 6);
  const targets = contractTargets(s);
  const active = s.contracts.active[0];
  let line = y + 98;
  if (active) {
    drawText(c, 'CONTRACT', x + 14, line, 16, KIND_COLORS.CONTRACT, 800);
    const where = active.system != null ? s.systems[active.system].name.toUpperCase() : 'ANY WORLD';
    drawFittedText(c, `${active.short} · ${where}`, x + 14, line + 21, 236, 16, PALETTE.ink, 600);
    line += 46;
  } else if (s.systems[s.system].type === 'anchorage') {
    drawText(c, 'F  STATION CONTRACTS', x + 14, line, 16, KIND_COLORS.CONTRACT, 800);
    s.hotspots.push({ x, y: line - 18, w: 262, h: 26, action: 'station' });
    line += 26;
  }
  const vault = vaultSummary(s);
  if (vault && line < y + 168) {
    drawText(c, 'VAULT', x + 14, line, 16, KIND_COLORS.RELIC, 800);
    drawFittedText(c, vault, x + 76, line, 174, 16, PALETTE.ink, 600);
  } else if (!active && targets.length === 0 && line < y + 150) {
    drawFittedText(c, s.rumour ? `RUMOUR · ${s.rumour.toUpperCase()}` : 'DEEP SCAN TO FIND FRAGMENTS', x + 14, line, 236, 16, PALETTE.muted, 700);
  }
}

function drawTargetCard(c, s, x, y) {
  const t = s.target;
  const dist = Math.max(0, Math.hypot(t.x - s.ship.x, t.y - s.ship.y) - (t.r || 0));
  const canLand = t.r && t.level >= 2 && s.system !== 15;
  drawPanel(c, x, y, 262, canLand ? 150 : 112, PALETTE.gold);
  drawText(c, 'TARGET LOCK', x + 14, y + 26, 16, PALETTE.muted, 800);
  drawFittedText(c, t.name.toUpperCase(), x + 14, y + 52, 236, 21, PALETTE.gold, 850);
  drawText(c, `${Math.round(dist)} KM  ·  EST ${Math.ceil((dist / 100) * 2)} FUEL`, x + 14, y + 77, 16, PALETTE.ink, 700);
  drawText(c, s.autopilot ? 'AUTOPILOT ENGAGED' : 'Q  AUTOPILOT', x + 14, y + 100, 16, PALETTE.teal, 800);
  if (!canLand) return;
  const near = dist < 190;
  c.fillStyle = near ? 'rgba(244, 203, 142, 0.22)' : 'rgba(120, 140, 140, 0.18)';
  c.fillRect(x + 14, y + 112, 234, 30);
  if (s.landHold > 0) {
    c.fillStyle = 'rgba(244, 203, 142, 0.55)';
    c.fillRect(x + 14, y + 112, 234 * Math.min(1, s.landHold / 1.2), 30);
  }
  drawText(c, near ? 'HOLD E  /  CLICK TO LAND' : 'APPROACH TO LAND', x + 131, y + 133, 16, near ? PALETTE.gold : PALETTE.muted, 850, 'center');
  s.hotspots.push({ x: x + 14, y: y + 112, w: 234, h: 30, action: 'land' });
}

function drawFieldLog(c, s, x, y) {
  drawPanel(c, x, y, 262, 480, PALETTE.teal);
  drawText(c, 'FIELD LOG', x + 16, y + 30, 20, PALETTE.ink, 850);
  drawText(c, 'LATEST FINDS', x + 246, y + 30, 16, PALETTE.teal, 700, 'right');
  c.fillStyle = 'rgba(143, 214, 206, 0.25)';
  c.fillRect(x + 16, y + 42, 230, 1);
  let row = y + 66;
  for (const entry of s.log.slice(0, 5)) {
    const color = KIND_COLORS[entry.kind] || PALETTE.teal;
    c.fillStyle = color;
    c.fillRect(x + 16, row - 12, 4, 58);
    drawText(c, `DAY ${String(entry.day).padStart(2, '0')}  ·  ${entry.kind}`, x + 28, row, 16, color, 800);
    drawFittedText(c, entry.title, x + 28, row + 22, 220, 18, PALETTE.ink, 800);
    drawFittedText(c, entry.detail, x + 28, row + 43, 220, 16, PALETTE.muted, 500);
    row += 82;
  }
}

function drawScanStatus(c, s, x, y) {
  const sys = s.systems[s.system];
  const level = sys.scanLevel || 0;
  drawPanel(c, x, y, 262, 98, PALETTE.teal);
  drawText(c, 'SCAN ARRAY', x + 16, y + 28, 16, PALETTE.muted, 800);
  drawPips(c, x + 140, y + 15, 3, level, PALETTE.teal, 30, 6);
  const next = ['PING', 'SURVEY', 'DEEP SCAN', 'COMPLETE'][level];
  drawText(c, level >= 3 ? 'SYSTEM FULLY SCANNED' : `SPACE  ·  ${next}`, x + 16, y + 58, 18, PALETTE.ink, 800);
  const costs = sys.edges.map((e) => routeCost(s, e));
  drawText(c, `JUMPS ${Math.min(...costs)}–${Math.max(...costs)} FUEL`, x + 16, y + 84, 16, PALETTE.muted, 700);
}

function drawFlareAlert(c, s) {
  const flare = s.flare;
  if (flare.countdown > 11 && flare.flash <= 0) return;
  const sheltered = isShelteredFromStar(s);
  const x = 400;
  const y = 74;
  const pulse = 0.65 + Math.sin(s.elapsed * 8) * 0.35;
  c.fillStyle = `rgba(70, 14, 12, ${0.82 + pulse * 0.1})`;
  c.fillRect(x, y, 480, 62);
  c.strokeStyle = `rgba(255, 143, 125, ${pulse})`;
  c.lineWidth = 2;
  c.strokeRect(x + 1, y + 1, 478, 60);
  const label = flare.flash > 0.2 ? 'SOLAR FLARE ERUPTING' : `SOLAR FLARE IN ${Math.max(0, flare.countdown).toFixed(1)} S`;
  drawText(c, '⚠  ' + label, x + 18, y + 27, 20, PALETTE.red, 850);
  drawText(c, sheltered ? 'SHELTERED IN A WORLD\'S SHADOW' : 'EXPOSED  ·  HIDE BEHIND A WORLD', x + 18, y + 51, 16,
    sheltered ? PALETTE.green : PALETTE.gold, 800);
}

function drawFlightHints(c) {
  c.fillStyle = 'rgba(3, 14, 24, 0.95)';
  c.fillRect(0, 762, 1280, 38);
  drawKeyHintRow(c, [['W', 'THRUST'], ['A D', 'TURN'], ['SPACE', 'SCAN'], ['E', 'INTERACT'], ['M', 'CHART'],
    ['J', 'JOURNAL'], ['F', 'STATION'], ['C', 'REFINE'], ['H', 'HELP']], 16, 789, 16, 20);
}

export function drawMessage(c, message) {
  drawPanel(c, 340, 600, 600, 64, PALETTE.gold);
  drawText(c, message.title, 362, 627, 18, PALETTE.gold, 850);
  drawFittedText(c, message.detail, 362, 651, 560, 16, PALETTE.ink, 600);
}

// The discovery banner slides in with sparkles; it carries the newest log entry.
export function drawBanner(c, s) {
  const banner = s.banner;
  if (!banner || banner.time <= 0) return;
  const age = 5 - banner.time;
  const slide = Math.min(1, age * 3);
  const x = 340 + (1 - slide) * 90;
  const y = 678;
  const kind = s.log[0] ? s.log[0].kind : 'DISCOVERY';
  const color = KIND_COLORS[kind] || PALETTE.gold;
  c.save();
  c.globalAlpha = Math.min(1, banner.time * 2);
  drawPanel(c, x, y, 600, 70, color);
  drawText(c, '✦  ' + banner.title, x + 20, y + 30, 21, color, 850);
  setFont(c, 16, 600);
  c.fillStyle = PALETTE.ink;
  c.fillText(fitText(c, banner.detail, 560), x + 20, y + 56);
  if (age < 1.6) {
    for (let i = 0; i < 14; i++) {
      const t = (i * 0.37 + age * 0.9) % 1;
      const sx = x + 10 + ((i * 97) % 580);
      const sy = y + 35 - Math.sin(t * Math.PI) * (40 + (i % 4) * 12);
      drawSparkle(c, sx, sy, 3 + (i % 3) * 2, (1.6 - age) * (1 - t), i % 2 ? '#fff2c8' : color);
    }
  }
  c.restore();
}
