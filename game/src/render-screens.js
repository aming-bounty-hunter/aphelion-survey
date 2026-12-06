// Story screens: animated title, anomaly and crew dilemmas, victory and stranded endings, pause and help.
import { PALETTE as P, drawText, drawPanel, drawWrapped, drawKeyHint, drawRingGauge, drawSparkle, formatDay,
  roundRectPath, drawGlow } from './ui-kit.js';
import { drawPlanet } from './render-planets.js';
import { drawLanternShip } from './render-ship.js';
import { drawCrewPortrait } from './render-hud.js';
import { anomalyProfiles } from './discoveries.js';
import { activeCrewEvent } from './crew-events.js';
import { crewMember, crewMood, averageMorale } from './crew.js';
import { rateExpedition, journalCompletion } from './journal.js';
import { random } from './universe.js';

const starRand = random(8081);
const TITLE_STARS = Array.from({ length: 260 }, () => ({ x: starRand() * 1280, y: starRand() * 800, speed: 6 + starRand() * 40, size: 0.6 + starRand() * 1.8, phase: starRand() * 6.28 }));
const FLIGHT_KEYS = [['W', 'THRUST'], ['A D', 'TURN'], ['S', 'BRAKE'], ['SPACE', 'SCAN'], ['E', 'INTERACT'], ['HOLD E', 'LAND'], ['CLICK', 'TARGET'], ['Q', 'AUTOPILOT']];
const OTHER_KEYS = [['A D', 'DRIVE'], ['HOLD E', 'SAMPLE'], ['Q', 'DRONE'], ['M', 'CHART'], ['J', 'JOURNAL'], ['F', 'STATION'], ['C', 'REFINE'], ['P', 'PAUSE']];

export function renderTitleScreen(c, s, time) {
  const bg = c.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, '#050a18');
  bg.addColorStop(0.55, '#0c2433');
  bg.addColorStop(1, '#1a1028');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1280, 800);
  drawGlow(c, 900, 360, 620, 'rgba(60, 150, 160, 0.28)', 'rgba(0, 0, 0, 0)', 40);
  for (const star of TITLE_STARS) {
    c.fillStyle = `rgba(225, 242, 238, ${0.45 + Math.sin(time * 2 + star.phase) * 0.3})`;
    c.fillRect((((star.x - time * star.speed) % 1280) + 1280) % 1280, star.y, star.size, star.size);
  }
  drawPlanet(c, { type: 'gas', r: 250 }, 1060, 600, 1);
  drawPlanet(c, { type: 'ice', r: 46 }, 760, 250, 1);
  drawLanternShip(c, 760 + Math.sin(time * 0.4) * 30, 470 + Math.sin(time * 0.9) * 10, -0.18, 2.3, { thrust: true, time });
  drawText(c, 'A LANTERN IN THE DARK', 84, 150, 18, P.teal, 800);
  drawText(c, 'APHELION SURVEY', 80, 222, 66, P.ink, 850);
  drawText(c, 'A forgotten signal is calling from beyond the chart.', 84, 266, 21, P.muted, 600);
  drawPanel(c, 80, 300, 560, 330, P.teal);
  drawText(c, 'FLIGHT', 104, 336, 17, P.gold, 850);
  drawText(c, 'ROVER & SCREENS', 372, 336, 17, P.gold, 850);
  FLIGHT_KEYS.forEach(([key, action], i) => drawKeyHint(c, key, action, 104, 372 + i * 30, 16));
  OTHER_KEYS.forEach(([key, action], i) => drawKeyHint(c, key, action, 372, 372 + i * 30, 16));
  drawText(c, 'FIND 3 SIGNAL FRAGMENTS  ·  TRIANGULATE THE ORIGIN  ·  BRING THE CREW HOME', 84, 668, 17, P.gold, 800);
  c.globalAlpha = 0.6 + Math.sin(time * 3) * 0.4;
  drawText(c, 'PRESS ENTER TO LAUNCH', 84, 724, 26, P.ink, 850);
  c.globalAlpha = 1;
  drawText(c, `SECTOR SEED ${s.seed}  ·  N MUTE`, 84, 756, 16, P.muted, 700);
}

// Anomalies and crew events share one dilemma card: a portrait, a situation and two costed answers.
export function renderChoiceDialog(c, s) {
  c.fillStyle = 'rgba(2, 10, 19, 0.74)';
  c.fillRect(0, 64, 1280, 698);
  const crew = s.mode === 'crew';
  drawPanel(c, 250, 150, 780, 470, crew ? '#ffb8d0' : P.violet, 'rgba(6, 20, 32, 0.97)');
  let title;
  let text;
  let options;
  let action;
  let left = 290;
  if (crew) {
    const event = activeCrewEvent(s);
    if (!event) return;
    const member = crewMember(s, event.crew);
    drawCrewPortrait(c, member, 370, 280, 74);
    drawText(c, member.role, 370, 386, 18, member.color, 850, 'center');
    drawText(c, member.name, 370, 410, 16, P.ink, 700, 'center');
    drawText(c, `${crewMood(member)} · ${member.morale}`, 370, 432, 16, P.muted, 700, 'center');
    drawText(c, 'CREW DILEMMA', 490, 196, 16, '#ffb8d0', 800);
    ({ title, text } = event);
    options = event.options.map((o) => [o.label, o.detail]);
    action = 'crewChoice';
    left = 490;
  } else {
    const contact = s.systems[s.system].contacts.find((p) => p.type === 'anomaly');
    const profile = anomalyProfiles[s.system % anomalyProfiles.length];
    drawGlow(c, 370, 300, 110, 'rgba(210, 170, 255, 0.55)', 'rgba(120, 80, 220, 0)');
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(370, 300);
      c.rotate(s.elapsed * (0.4 + i * 0.2) * (i % 2 ? -1 : 1) + i);
      c.strokeStyle = '#e2c4ff';
      c.lineWidth = 3;
      c.strokeRect(-24 - i * 15, -24 - i * 15, 48 + i * 30, 48 + i * 30);
      c.restore();
    }
    drawText(c, 'CONTACT  ·  ' + (contact ? contact.name.toUpperCase() : 'ANOMALY'), 490, 196, 16, P.violet, 800);
    title = profile.name;
    text = profile.intro;
    options = [['DIVE INTO THE FOLD', profile.risk], ['OBSERVE FROM A DISTANCE', profile.safe]];
    action = 'choice';
  }
  drawText(c, title, 490, 242, 34, P.ink, 850);
  drawWrapped(c, text, 490, 278, 510, 24, 18, P.muted, 500, 4);
  options.forEach(([label, detail], i) => {
    const y = 400 + i * 90;
    const x = left;
    const w = crew ? 510 : 700;
    const color = i ? P.teal : P.gold;
    c.fillStyle = 'rgba(143, 230, 214, 0.08)';
    roundRectPath(c, x, y, w, 76, 8);
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 1.5;
    c.stroke();
    drawKeyHint(c, String(i + 1), '', x + 18, y + 46, 22);
    drawText(c, label, x + 70, y + 32, 21, color, 850);
    drawWrapped(c, detail, x + 70, y + 58, w - 90, 20, 16, P.ink, 600, 1);
    s.hotspots.push({ x, y, w, h: 76, action, arg: i + 1 });
  });
}

export function renderEndingScreen(c, s) {
  c.fillStyle = 'rgba(2, 10, 19, 0.74)';
  c.fillRect(0, 64, 1280, 698);
  const win = s.mode === 'win';
  drawPanel(c, 200, 110, 880, 590, win ? P.gold : P.red, 'rgba(6, 20, 32, 0.97)');
  drawText(c, win ? 'TRANSMISSION COMPLETE' : 'EXPEDITION LOST', 244, 164, 18, win ? P.teal : P.red, 850);
  drawText(c, win ? 'THE REACH REMEMBERS' : 'LANTERN ADRIFT', 244, 220, 44, P.ink, 850);
  drawText(c, win ? 'Your chart will guide the next explorers home.' : s.endCause || 'The expedition is over.', 244, 258, 20, P.muted, 600);
  const rating = rateExpedition(s);
  const record = journalCompletion(s);
  if (win) {
    drawRingGauge(c, 930, 260, 76, rating.score / 100, P.gold, 12);
    drawText(c, rating.letter, 930, 282, 64, P.gold, 850, 'center');
    drawText(c, rating.title, 930, 372, 20, P.gold, 850, 'center');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + s.elapsed;
      drawSparkle(c, 930 + Math.cos(a) * 104, 260 + Math.sin(a) * 104, 5, 0.8);
    }
  }
  const stats = [
    ['DAYS', `${formatDay(s.days)} / 60`], ['SYSTEMS', `${s.systems.filter((a) => a.visited).length} / 16`],
    ['JOURNAL', `${Math.round(record.overall * 100)}%  (${record.found})`], ['FRAGMENTS', `${s.fragments}`],
    ['CREW MORALE', `${averageMorale(s)}`], ['CONTRACTS', `${s.contracts.done.length}`],
    ['SURFACE FINDS', `${s.surfaceFinds}`], ['VAULT', s.vault.opened ? 'OPENED' : `${s.vault.keys.length} / 2 KEYS`],
  ];
  stats.forEach(([label, value], i) => {
    const x = 244 + (i % 2) * 300;
    const y = 330 + Math.floor(i / 2) * 64;
    drawText(c, label, x, y, 16, P.muted, 800);
    drawText(c, value, x, y + 30, 26, P.ink, 850);
  });
  drawText(c, win ? 'R  NEW EXPEDITION   ·   J  READ THE JOURNAL' : 'R  BEGIN AGAIN', 244, 660, 20, P.teal, 850);
}

export function renderPauseCard(c, s) {
  c.fillStyle = 'rgba(2, 10, 19, 0.8)';
  c.fillRect(0, 0, 1280, 800);
  drawPanel(c, 290, 150, 700, 500, P.teal, 'rgba(6, 20, 32, 0.97)');
  if (s.mode === 'paused') {
    drawText(c, 'EXPEDITION CLOCK STOPPED', 330, 200, 16, P.teal, 800);
    drawText(c, 'PAUSED', 330, 262, 48, P.ink, 850);
    [['P', 'RESUME'], ['R', 'RESTART THE EXPEDITION'], ['N', s.muted ? 'UNMUTE SOUND' : 'MUTE SOUND'], ['H', 'CONTROLS']]
      .forEach(([key, action], i) => drawKeyHint(c, key, action, 330, 330 + i * 46, 20));
    return;
  }
  drawText(c, 'FIELD MANUAL', 330, 200, 16, P.teal, 800);
  drawText(c, 'CONTROLS', 330, 248, 36, P.ink, 850);
  FLIGHT_KEYS.forEach(([key, action], i) => drawKeyHint(c, key, action, 330, 300 + i * 34, 17));
  OTHER_KEYS.forEach(([key, action], i) => drawKeyHint(c, key, action, 640, 300 + i * 34, 17));
  drawText(c, "FLARE COUNTDOWN: HIDE IN A WORLD'S SHADOW", 330, 590, 16, P.gold, 800);
  drawText(c, 'H  CLOSE', 330, 624, 18, P.teal, 850);
}
