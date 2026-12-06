// Story screens: animated title, anomaly and crew dilemmas, victory and stranded endings, pause and help.
import { PALETTE, drawText, drawPanel, drawWrapped, drawKeyHint, drawRingGauge, drawSparkle, formatDay,
  roundRectPath, setFont } from './ui-kit.js';
import { drawPlanet } from './render-planets.js';
import { drawLanternShip } from './render-ship.js';
import { drawCrewPortrait } from './render-hud.js';
import { anomalyProfiles } from './discoveries.js';
import { activeCrewEvent } from './crew-events.js';
import { crewMember, crewMood, averageMorale } from './crew.js';
import { rateExpedition, journalCompletion } from './journal.js';
import { random } from './universe.js';

const starRand = random(8081);
const TITLE_STARS = Array.from({ length: 260 }, () => ({
  x: starRand() * 1280,
  y: starRand() * 800,
  speed: 6 + starRand() * 40,
  size: 0.6 + starRand() * 1.8,
  phase: starRand() * 6.28,
}));
const TITLE_GIANT = { type: 'gas', r: 250 };
const TITLE_MOON = { type: 'ice', r: 46 };

export function renderTitleScreen(c, s, time) {
  const bg = c.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, '#050a18');
  bg.addColorStop(0.55, '#0c2433');
  bg.addColorStop(1, '#1a1028');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1280, 800);
  const haze = c.createRadialGradient(900, 360, 40, 900, 360, 620);
  haze.addColorStop(0, 'rgba(60, 150, 160, 0.28)');
  haze.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = haze;
  c.fillRect(0, 0, 1280, 800);
  for (const star of TITLE_STARS) {
    const x = (((star.x - time * star.speed) % 1280) + 1280) % 1280;
    const twinkle = 0.45 + Math.sin(time * 2 + star.phase) * 0.3;
    c.fillStyle = `rgba(225, 242, 238, ${twinkle})`;
    c.fillRect(x, star.y, star.size, star.size);
  }
  drawPlanet(c, TITLE_GIANT, 1060, 600, 1);
  drawPlanet(c, TITLE_MOON, 760, 250, 1);
  const shipX = 760 + Math.sin(time * 0.4) * 30;
  const shipY = 470 + Math.sin(time * 0.9) * 10;
  drawLanternShip(c, shipX, shipY, -0.18, 2.3, { thrust: true, time });
  drawText(c, 'A LANTERN IN THE DARK', 84, 150, 18, PALETTE.teal, 800);
  drawText(c, 'APHELION SURVEY', 80, 222, 66, PALETTE.ink, 850);
  drawText(c, 'A forgotten signal is calling from beyond the chart.', 84, 266, 21, PALETTE.muted, 600);
  drawPanel(c, 80, 300, 560, 330, PALETTE.teal);
  drawText(c, 'FLIGHT', 104, 336, 17, PALETTE.gold, 850);
  drawText(c, 'ROVER & SCREENS', 372, 336, 17, PALETTE.gold, 850);
  const flight = [['W', 'THRUST'], ['A D', 'TURN'], ['S', 'BRAKE'], ['SPACE', 'SCAN'], ['E', 'INTERACT'],
    ['HOLD E', 'LAND'], ['CLICK', 'TARGET'], ['Q', 'AUTOPILOT']];
  const other = [['A D', 'DRIVE'], ['HOLD E', 'SAMPLE'], ['Q', 'DRONE'], ['M', 'CHART'], ['J', 'JOURNAL'],
    ['F', 'STATION'], ['C', 'REFINE'], ['P', 'PAUSE']];
  flight.forEach(([key, action], i) => drawKeyHint(c, key, action, 104, 372 + i * 30, 16));
  other.forEach(([key, action], i) => drawKeyHint(c, key, action, 372, 372 + i * 30, 16));
  drawText(c, 'FIND 3 SIGNAL FRAGMENTS  ·  TRIANGULATE THE ORIGIN  ·  BRING THE CREW HOME', 84, 668, 17, PALETTE.gold, 800);
  const pulse = 0.6 + Math.sin(time * 3) * 0.4;
  c.globalAlpha = pulse;
  drawText(c, 'PRESS ENTER TO LAUNCH', 84, 724, 26, PALETTE.ink, 850);
  c.globalAlpha = 1;
  drawText(c, `SECTOR SEED ${s.seed}  ·  N MUTE`, 84, 756, 16, PALETTE.muted, 700);
}

function dimPlayfield(c) {
  c.fillStyle = 'rgba(2, 10, 19, 0.74)';
  c.fillRect(0, 64, 1280, 698);
}

// Anomalies and crew events share one dilemma card: a portrait, a situation and two costed answers.
export function renderChoiceDialog(c, s) {
  dimPlayfield(c);
  const x = 250;
  const y = 150;
  const w = 780;
  const h = 470;
  drawPanel(c, x, y, w, h, s.mode === 'crew' ? '#ffb8d0' : PALETTE.violet, 'rgba(6, 20, 32, 0.97)');
  if (s.mode === 'crew') drawCrewDilemma(c, s, x, y, w);
  else drawAnomalyDilemma(c, s, x, y, w);
}

function drawAnomalyDilemma(c, s, x, y, w) {
  const contact = s.systems[s.system].contacts.find((p) => p.type === 'anomaly');
  const profile = anomalyProfiles[s.system % anomalyProfiles.length];
  drawAnomalyGlyph(c, x + 120, y + 150, s.elapsed);
  drawText(c, 'CONTACT  ·  ' + (contact ? contact.name.toUpperCase() : 'ANOMALY'), x + 240, y + 46, 16, PALETTE.violet, 800);
  drawText(c, profile.name, x + 240, y + 92, 34, PALETTE.ink, 850);
  drawWrapped(c, profile.intro, x + 240, y + 128, w - 270, 24, 18, PALETTE.muted, 500, 3);
  drawChoiceOption(c, s, x + 40, y + 250, w - 80, 1, 'DIVE INTO THE FOLD', profile.risk, PALETTE.gold, 'choice');
  drawChoiceOption(c, s, x + 40, y + 340, w - 80, 2, 'OBSERVE FROM A DISTANCE', profile.safe, PALETTE.teal, 'choice');
}

function drawCrewDilemma(c, s, x, y, w) {
  const event = activeCrewEvent(s);
  if (!event) return;
  const member = crewMember(s, event.crew);
  drawCrewPortrait(c, member, x + 120, y + 130, 74);
  drawText(c, member.role, x + 120, y + 236, 18, member.color, 850, 'center');
  drawText(c, member.name, x + 120, y + 260, 16, PALETTE.ink, 700, 'center');
  drawText(c, `${crewMood(member)} · ${member.morale}`, x + 120, y + 282, 16, PALETTE.muted, 700, 'center');
  drawText(c, 'CREW DILEMMA', x + 240, y + 46, 16, '#ffb8d0', 800);
  drawText(c, event.title, x + 240, y + 92, 34, PALETTE.ink, 850);
  drawWrapped(c, event.text, x + 240, y + 128, w - 270, 24, 18, PALETTE.muted, 500, 4);
  const [a, b] = event.options;
  drawChoiceOption(c, s, x + 240, y + 250, w - 280, 1, a.label, a.detail, PALETTE.gold, 'crewChoice');
  drawChoiceOption(c, s, x + 240, y + 340, w - 280, 2, b.label, b.detail, PALETTE.teal, 'crewChoice');
}

function drawChoiceOption(c, s, x, y, w, number, label, detail, color, action) {
  c.fillStyle = 'rgba(143, 230, 214, 0.08)';
  roundRectPath(c, x, y, w, 76, 8);
  c.fill();
  c.strokeStyle = color;
  c.lineWidth = 1.5;
  roundRectPath(c, x + 0.5, y + 0.5, w - 1, 75, 8);
  c.stroke();
  drawKeyHint(c, String(number), '', x + 18, y + 46, 22);
  drawText(c, label, x + 70, y + 32, 21, color, 850);
  drawWrapped(c, detail, x + 70, y + 58, w - 90, 20, 16, PALETTE.ink, 600, 1);
  s.hotspots.push({ x, y, w, h: 76, action, arg: number });
}

function drawAnomalyGlyph(c, x, y, time) {
  const glow = c.createRadialGradient(x, y, 0, x, y, 110);
  glow.addColorStop(0, 'rgba(210, 170, 255, 0.55)');
  glow.addColorStop(1, 'rgba(120, 80, 220, 0)');
  c.fillStyle = glow;
  c.beginPath();
  c.arc(x, y, 110, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#e2c4ff';
  c.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(x, y);
    c.rotate(time * (0.4 + i * 0.2) * (i % 2 ? -1 : 1) + i);
    const r = 24 + i * 15;
    c.strokeRect(-r, -r, r * 2, r * 2);
    c.restore();
  }
}

export function renderEndingScreen(c, s) {
  dimPlayfield(c);
  const win = s.mode === 'win';
  const x = 200;
  const y = 110;
  const w = 880;
  const h = 590;
  drawPanel(c, x, y, w, h, win ? PALETTE.gold : PALETTE.red, 'rgba(6, 20, 32, 0.97)');
  drawText(c, win ? 'TRANSMISSION COMPLETE' : 'EXPEDITION LOST', x + 44, y + 54, 18, win ? PALETTE.teal : PALETTE.red, 850);
  drawText(c, win ? 'THE REACH REMEMBERS' : 'LANTERN ADRIFT', x + 44, y + 110, 44, PALETTE.ink, 850);
  drawText(c, win ? 'Your chart will guide the next explorers home.' : s.endCause || 'The expedition is over.',
    x + 44, y + 148, 20, PALETTE.muted, 600);
  const rating = rateExpedition(s);
  const record = journalCompletion(s);
  if (win) {
    drawRingGauge(c, x + w - 150, y + 150, 76, rating.score / 100, PALETTE.gold, 12);
    drawText(c, rating.letter, x + w - 150, y + 172, 64, PALETTE.gold, 850, 'center');
    drawText(c, rating.title, x + w - 150, y + 262, 20, PALETTE.gold, 850, 'center');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + s.elapsed;
      drawSparkle(c, x + w - 150 + Math.cos(a) * 104, y + 150 + Math.sin(a) * 104, 5, 0.8, '#fff2c8');
    }
  }
  const stats = [
    ['DAYS', `${formatDay(s.days)} / 60`],
    ['SYSTEMS', `${s.systems.filter((a) => a.visited).length} / 16`],
    ['JOURNAL', `${Math.round(record.overall * 100)}%  (${record.found})`],
    ['FRAGMENTS', `${s.fragments}`],
    ['CREW MORALE', `${averageMorale(s)}`],
    ['CONTRACTS', `${s.contracts.done.length}`],
    ['SURFACE FINDS', `${s.surfaceFinds}`],
    ['VAULT', s.vault.opened ? 'OPENED' : `${s.vault.keys.length} / 2 KEYS`],
  ];
  stats.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const sx = x + 44 + col * 300;
    const sy = y + 220 + row * 64;
    drawText(c, label, sx, sy, 16, PALETTE.muted, 800);
    drawText(c, value, sx, sy + 30, 26, PALETTE.ink, 850);
  });
  drawText(c, win ? 'R  NEW EXPEDITION   ·   J  READ THE JOURNAL' : 'R  BEGIN AGAIN', x + 44, y + h - 40, 20, PALETTE.teal, 850);
}

export function renderPauseCard(c, s) {
  c.fillStyle = 'rgba(2, 10, 19, 0.8)';
  c.fillRect(0, 0, 1280, 800);
  drawPanel(c, 290, 150, 700, 500, PALETTE.teal, 'rgba(6, 20, 32, 0.97)');
  if (s.mode === 'paused') {
    drawText(c, 'EXPEDITION CLOCK STOPPED', 330, 200, 16, PALETTE.teal, 800);
    drawText(c, 'PAUSED', 330, 262, 48, PALETTE.ink, 850);
    drawKeyHint(c, 'P', 'RESUME', 330, 330, 20);
    drawKeyHint(c, 'R', 'RESTART THE EXPEDITION', 330, 376, 20);
    drawKeyHint(c, 'N', s.muted ? 'UNMUTE SOUND' : 'MUTE SOUND', 330, 422, 20);
    drawKeyHint(c, 'H', 'CONTROLS', 330, 468, 20);
    return;
  }
  drawText(c, 'FIELD MANUAL', 330, 200, 16, PALETTE.teal, 800);
  drawText(c, 'CONTROLS', 330, 248, 36, PALETTE.ink, 850);
  const rows = [
    ['W / S', 'Thrust and brake; A / D turn; right mouse or T steers'],
    ['SPACE', 'Scan: ping, survey worlds, then deep scan for fragments'],
    ['E', 'Salvage, study anomalies, recover probes; hold E to land'],
    ['CLICK', 'Target a contact; double-click or Q engages autopilot'],
    ['M / J', 'Sector chart and expedition journal'],
    ['F / C', 'Station services and contracts; refine minerals'],
    ['ROVER', 'A / D drive, hold E to sample, Q launches the drone'],
    ['FLARES', 'When the countdown starts, hide in a world\'s shadow'],
  ];
  rows.forEach(([key, text], i) => {
    drawText(c, key, 330, 300 + i * 38, 18, PALETTE.gold, 850);
    setFont(c, 17, 600);
    c.fillStyle = PALETTE.ink;
    c.fillText(text, 450, 300 + i * 38);
  });
  drawText(c, 'H  CLOSE', 330, 620, 18, PALETTE.teal, 850);
}
