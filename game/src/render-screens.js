// Story screens: the title plate, paper dilemma cards, the survey report and adrift endings, pause and the field manual.
import { INK, drawText, drawLabel, drawWrapped, drawKey, drawKeyRow, drawStamp, drawPaper, drawPlateMarks, drawVignette,
  line, formatDay, strokeCircle, clamp01 } from './draw-kit.js';
import { drawIcon, drawCrewMedallion } from './icons.js';
import { drawPlanet, drawMoon } from './render-planets.js';
import { drawStarfield, drawLocalStar } from './render-starfield.js';
import { drawLanternShip } from './render-ship.js';
import { anomalyProfiles, ANOMALY_TERMS } from './discoveries.js';
import { activeCrewEvent } from './crew-events.js';
import { crewMember, crewMood, averageMorale, SKILL_THRESHOLD } from './crew.js';
import { rateExpedition, journalCompletion } from './journal.js';

const FLIGHT_KEYS = [['W', 'thrust'], ['S', 'brake'], ['A D', 'turn'], ['SPACE', 'scan'], ['E', 'salvage, study'], ['HOLD E', 'land'], ['CLICK', 'target'], ['Q', 'autopilot']];
const OTHER_KEYS = [['A D', 'drive rover'], ['HOLD E', 'sample'], ['Q', 'drone'], ['M', 'sector chart'], ['J', 'journal'], ['F', 'station'], ['C', 'refine fuel'], ['P', 'pause']];

// The title plate: a lit world rising, the Lantern crossing with its lamp, and the controls as two quiet columns.
export function renderTitleScreen(c, s, time) {
  drawStarfield(c, { camera: { x: time * 16, y: time * 4 }, ship: { vx: 40, vy: 10 } }, s.systems[0]);
  drawLocalStar(c, 1190, 70, 0.55, 0, time);
  drawPlanet(c, { type: 'ocean', name: 'Nacre', r: 340 }, 1010, 820, 1, -1.34, [1, 0.94, 0.84], 320);
  drawMoon(c, 700, 520, 14, -0.74);
  drawLanternShip(c, 880 + Math.sin(time * 0.3) * 18, 330 + Math.sin(time * 0.8) * 6, -0.32, 2.6, { thrust: true, time });
  drawVignette(c, 0.5);
  drawPlateMarks(c, 'Plate I · the Aphelion Reach');
  drawLabel(c, 'A survey in sixty days', 84, 150, INK.signal);
  drawText(c, 'Aphelion', 76, 262, 132, INK.bone, 'serif');
  drawText(c, 'Survey', 210, 372, 132, INK.bone, 'italic');
  drawText(c, 'Sixteen systems, a crew of four, and a signal older than the chart.', 86, 424, 18, INK.ash);
  line(c, 86, 452, 640, 452, 'rgba(239, 230, 208, 0.3)');
  FLIGHT_KEYS.forEach(([key, action], i) => drawKey(c, key, action, 86 + (i % 2) * 280, 494 + Math.floor(i / 2) * 34, INK.bone, INK.ash));
  OTHER_KEYS.slice(3).forEach(([key, action], i) => drawKey(c, key, action, 86 + (i % 3) * 190, 650 + Math.floor(i / 3) * 34, INK.bone, INK.ash));
  c.globalAlpha = 0.65 + Math.sin(time * 3) * 0.35;
  const w = drawKey(c, 'ENTER', '', 86, 752, INK.signal, INK.signal);
  drawText(c, 'launch the Lantern', 86 + w + 12, 752, 22, INK.bone, 'italic');
  c.globalAlpha = 1;
  drawText(c, `sector seed ${s.seed} · N mutes`, 1240, 772, 16, INK.ash, 'mono', 'right');
}

// Anomalies and crew dilemmas share one paper card: a sketch, the situation and two costed answers.
export function renderChoiceDialog(c, s) {
  c.fillStyle = 'rgba(7, 9, 16, 0.62)';
  c.fillRect(0, 0, 1280, 800);
  drawPaper(c, 250, 130, 780, 520, -0.008);
  const crew = s.mode === 'crew';
  let title;
  let text;
  let options;
  let action;
  if (crew) {
    const event = activeCrewEvent(s);
    if (!event) return;
    const member = crewMember(s, event.crew);
    drawCrewMedallion(c, member, 352, 250, 56, member.morale >= SKILL_THRESHOLD, true);
    drawText(c, member.name, 352, 342, 22, INK.sepia, 'italic', 'center');
    drawText(c, `${member.role.toLowerCase()} · ${crewMood(member).toLowerCase()}`, 352, 366, 16, INK.umber, 'mono', 'center');
    drawLabel(c, 'Crew matter', 460, 196, INK.stamp);
    ({ title, text } = event);
    options = event.options.map((o) => [o.label, o.detail]);
    action = 'crewChoice';
  } else {
    const contact = s.systems[s.system].contacts.find((p) => p.type === 'anomaly');
    const profile = anomalyProfiles[s.system % anomalyProfiles.length];
    for (let i = 0; i < 5; i++) {
      c.save();
      c.translate(352, 266);
      c.rotate(s.elapsed * 0.2 * (i % 2 ? -1 : 1) + i * 0.3);
      c.strokeStyle = `rgba(43, 34, 25, ${0.85 - i * 0.12})`;
      c.lineWidth = 1.5;
      c.strokeRect(-18 - i * 13, -18 - i * 13, 36 + i * 26, 36 + i * 26);
      c.restore();
    }
    strokeCircle(c, 352, 266, 10, INK.sepia, 2);
    drawLabel(c, 'Contact · ' + (contact ? contact.name : 'anomaly'), 460, 196, INK.stamp);
    title = profile.name;
    text = `${profile.intro} The crew are split: go in for what it holds, or watch from a safe distance.`;
    options = [[profile.dive, ANOMALY_TERMS[0]], [profile.watch, ANOMALY_TERMS[1]]];
    action = 'choice';
  }
  drawText(c, title, 460, 246, 42, INK.sepia, 'serif');
  drawWrapped(c, text, 462, 284, 520, 24, 17, INK.umber, 'mono', 4);
  options.forEach(([label, detail], i) => {
    const y = 420 + i * 94;
    line(c, 290, y, 990, y, 'rgba(43, 34, 25, 0.3)');
    drawKey(c, String(i + 1), '', 300, y + 42, INK.sepia, INK.umber);
    drawText(c, label, 346, y + 40, 26, INK.sepia, 'italic');
    drawText(c, detail, 346, y + 66, 16, i ? INK.umber : INK.stamp);
    s.hotspots.push({ x: 290, y: y + 4, w: 700, h: 86, action, arg: i + 1 });
  });
}

// The survey report (won) is a paper sheet with a rating stamp; adrift is a dark plate with the cause.
export function renderEndingScreen(c, s) {
  const win = s.mode === 'win';
  const rating = rateExpedition(s);
  const record = journalCompletion(s);
  const stats = [
    ['Days used', `${formatDay(s.days)} of 60`], ['Systems visited', `${s.systems.filter((a) => a.visited).length} of 16`],
    ['Journal', `${Math.round(record.overall * 100)}% · ${record.found} records`], ['Signal fragments', `${s.fragments}`],
    ['Crew morale', `${averageMorale(s)}`], ['Contracts paid', `${s.contracts.done.length}`],
    ['Surface finds', `${s.surfaceFinds}`], ['Vault', s.vault.opened ? 'opened' : `${s.vault.keys.length} of 2 keys`],
  ];
  c.fillStyle = 'rgba(7, 9, 16, 0.72)';
  c.fillRect(0, 0, 1280, 800);
  const ink = win ? INK.sepia : INK.bone;
  const soft = win ? INK.umber : INK.ash;
  if (win) drawPaper(c, 190, 90, 900, 620, 0.006);
  drawLabel(c, win ? 'Survey report · filed' : 'Last log entry', 250, 160, win ? INK.stamp : INK.signal);
  drawText(c, win ? 'The Reach remembers' : 'Lantern adrift', 246, 230, 64, ink, win ? 'serif' : 'italic');
  drawText(c, win ? 'The origin answered. Your chart will guide the next crew home.' : s.endCause || 'The expedition is over.', 250, 270, 18, soft);
  stats.forEach(([label, value], i) => {
    const x = 250 + (i % 2) * 300;
    const y = 340 + Math.floor(i / 2) * 58;
    drawText(c, label, x, y, 16, soft);
    drawText(c, value, x, y + 28, 24, ink);
    line(c, x, y + 40, x + 260, y + 40, win ? 'rgba(43, 34, 25, 0.2)' : 'rgba(239, 230, 208, 0.2)');
  });
  if (win) {
    strokeCircle(c, 950, 420, 92, INK.stamp, 3);
    strokeCircle(c, 950, 420, 82, INK.stamp, 1);
    drawText(c, rating.letter, 950, 454, 108, INK.stamp, 'serif', 'center');
    drawStamp(c, rating.title, 950, 552, INK.stamp, -0.06, 18);
  }
  drawKeyRow(c, win ? [['R', 'new expedition'], ['J', 'read the journal']] : [['R', 'begin again']], 250, 674, ink, soft);
}

export function renderPauseCard(c, s) {
  c.fillStyle = 'rgba(7, 9, 16, 0.86)';
  c.fillRect(0, 0, 1280, 800);
  drawPlateMarks(c, s.mode === 'paused' ? 'Clock stopped' : 'Field manual');
  if (s.mode === 'paused') {
    drawText(c, 'Paused', 120, 250, 96, INK.bone, 'italic');
    [['P', 'resume'], ['R', 'restart the expedition'], ['N', s.muted ? 'sound on' : 'mute sound'], ['H', 'field manual']]
      .forEach(([key, action], i) => drawKey(c, key, action, 126, 340 + i * 46, INK.bone, INK.ash));
    return;
  }
  drawText(c, 'Field manual', 120, 170, 64, INK.bone, 'italic');
  drawLabel(c, 'Flight', 126, 236, INK.signal);
  drawLabel(c, 'Rover and screens', 486, 236, INK.signal);
  FLIGHT_KEYS.forEach(([key, action], i) => drawKey(c, key, action, 126, 280 + i * 40, INK.bone, INK.ash));
  OTHER_KEYS.forEach(([key, action], i) => drawKey(c, key, action, 486, 280 + i * 40, INK.bone, INK.ash));
  const rules = ['Thrust, scans and jumps burn fuel. C refines minerals into fuel.', 'Three deep-scanned fragments fix the origin on the chart.',
    "A flare countdown means: put a world between you and the star.", 'Crew below 35 morale lose their skills. Shore leave restores them.'];
  rules.forEach((rule, i) => {
    drawIcon(c, ['fuel', 'signal', 'storm', 'crew'][i], 856, 274 + i * 64, 18, INK.ash);
    drawWrapped(c, rule, 880, 280 + i * 64, 330, 21, 16, INK.bone, 'mono', 2);
  });
  drawKey(c, 'H', 'close', 126, 640, INK.bone, INK.ash);
}
