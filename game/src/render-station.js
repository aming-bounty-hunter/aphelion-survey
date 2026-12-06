// Anchorage ledger: refuel, repair, drive upgrades and the guild contract board that pulls routes outward.
import { INK, drawText, drawLabel, drawFitted, drawWrapped, drawKey, drawKeyRow, drawStamp, drawPaper, drawTickGauge, line,
  fillCircle } from './draw-kit.js';
import { upgrades, repairCost } from './economy.js';
import { offerStationContracts, MAX_ACTIVE_CONTRACTS } from './contracts.js';
import { averageMorale } from './crew.js';
import { drawMessage } from './render-hud.js';

const SEPIA = INK.sepia;
const UMBER = INK.umber;

export function renderStationServices(c, s) {
  c.fillStyle = 'rgba(7, 9, 16, 0.7)';
  c.fillRect(0, 0, 1280, 800);
  drawPaper(c, 96, 60, 1088, 690, 0.003);
  drawLabel(c, `${s.systems[s.system].name} anchorage`, 146, 118, INK.stamp);
  drawText(c, 'Station ledger', 142, 168, 52, SEPIA, 'italic');
  drawText(c, String(s.data), 1130, 160, 40, SEPIA, 'mono', 'right');
  drawText(c, `data to spend · fuel ${Math.ceil(s.fuel)}/${s.maxFuel} · hull ${Math.ceil(s.hull)}%`, 1130, 186, 16, UMBER, 'mono', 'right');
  line(c, 146, 204, 1130, 204, 'rgba(43, 34, 25, 0.35)');
  drawText(c, 'Services', 146, 248, 28, SEPIA, 'italic');
  const repair = repairCost(s);
  const rows = [['1', 'Refuel the tank', 15, s.fuel >= s.maxFuel - 1, 'service', 'refuel'],
    ['2', repair < 12 ? 'Repair hull (Mira helps)' : 'Repair the hull', repair, s.hull >= 100, 'service', 'repair'],
    ...upgrades.map((u, i) => [String(i + 3), u.name, u.cost, Boolean(s[u.key]), 'upgrade', i, u.detail])];
  drawText(c, 'Drive upgrades', 146, 398, 28, SEPIA, 'italic');
  rows.forEach(([key, name, cost, done, action, arg, detail], i) => {
    // A ledger line: key, item and detail, dot leaders, then the price, or "fitted" once bought.
    const y = i < 2 ? 268 + i * 46 : 418 + (i - 2) * 46;
    drawKey(c, key, '', 146, y + 24, done ? UMBER : SEPIA, UMBER);
    const w = drawText(c, name, 190, y + 24, 18, done ? UMBER : SEPIA);
    if (done) line(c, 190, y + 18, 190 + w, y + 18, UMBER, 1.5);
    if (detail) drawText(c, detail, 190, y + 42, 16, UMBER);
    for (let x = 198 + w; x < 540; x += 9) fillCircle(c, x, y + 20, 1, 'rgba(43, 34, 25, 0.35)');
    drawText(c, done ? 'fitted' : `${cost} data`, 620, y + 24, 18, done ? UMBER : s.data >= cost ? SEPIA : INK.stamp, 'mono', 'right');
    if (!done) s.hotspots.push({ x: 140, y, w: 490, h: 44, action, arg });
  });
  drawText(c, 'Guild contracts', 680, 248, 28, SEPIA, 'italic');
  drawText(c, `${s.contracts.active.length} of ${MAX_ACTIVE_CONTRACTS} active`, 1130, 246, 16, UMBER, 'mono', 'right');
  offerStationContracts(s, s.system).forEach((contract, i) => {
    const top = 268 + i * 136;
    c.fillStyle = 'rgba(120, 95, 60, 0.12)';
    c.fillRect(680, top, 450, 124);
    line(c, 680, top, 1130, top, 'rgba(43, 34, 25, 0.35)');
    drawFitted(c, contract.title, 696, top + 34, 300, 24, SEPIA, 'italic');
    drawWrapped(c, contract.text, 696, top + 60, 418, 21, 16, UMBER, 'mono', 2);
    drawText(c, `pays ${contract.reward.data} data${contract.reward.fuel ? ` + ${contract.reward.fuel} fuel` : ''}`, 696, top + 110, 16, INK.stamp);
    if (contract.status !== 'offered') drawStamp(c, contract.status === 'active' ? 'TAKEN' : 'PAID', 1060, top + 40, INK.stamp, -0.12, 18);
    else {
      drawKey(c, i === 2 ? '0' : String(8 + i), 'take', 1030, top + 110, SEPIA, UMBER);
      s.hotspots.push({ x: 680, y: top, w: 450, h: 124, action: 'contract', arg: i });
    }
  });
  drawText(c, 'Crew morale', 680, 698, 16, UMBER);
  drawTickGauge(c, 820, 698, 230, averageMorale(s) / 100, SEPIA, 20);
  drawText(c, String(averageMorale(s)), 1130, 698, 18, SEPIA, 'mono', 'right');
  drawKeyRow(c, [['1–7', 'buy'], ['8 9 0', 'take a contract'], ['F', 'undock']], 146, 716, SEPIA, UMBER);
  if (s.message && s.message.time > 0) drawMessage(c, s.message, 772);
}
