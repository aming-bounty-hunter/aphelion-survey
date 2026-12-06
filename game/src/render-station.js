// Anchorage ledger: refuel, repair, drive upgrades and the guild contract board that pulls routes outward.
import { INK, drawText, drawLabel, drawFitted, drawWrapped, drawKey, drawKeyRow, drawStamp, drawPaper, drawTickGauge, line,
  fillCircle, setFont } from './draw-kit.js';
import { upgrades, repairCost } from './economy.js';
import { offerStationContracts, MAX_ACTIVE_CONTRACTS } from './contracts.js';
import { averageMorale } from './crew.js';
import { drawMessage } from './render-hud.js';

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
  drawLedgerRow(c, s, 268, ['1', 'Refuel the tank', 15, s.fuel >= s.maxFuel - 1, 'service', 'refuel']);
  drawLedgerRow(c, s, 314, ['2', repair < 12 ? 'Repair hull (Mira helps)' : 'Repair the hull', repair, s.hull >= 100, 'service', 'repair']);
  drawText(c, 'Drive upgrades', 146, 398, 28, SEPIA, 'italic');
  upgrades.forEach((u, i) => drawLedgerRow(c, s, 418 + i * 46, [String(i + 3), u.name, u.cost, Boolean(s[u.key]), 'upgrade', i, u.detail]));
  drawContractBoard(c, s, 680, 228);
  drawKeyRow(c, [['1–7', 'buy'], ['8 9 0', 'take a contract'], ['F', 'undock']], 146, 716, SEPIA, UMBER);
  if (s.message && s.message.time > 0) drawMessage(c, s.message, 772);
}

const SEPIA = INK.sepia;
const UMBER = INK.umber;

// One ledger line: key, item and detail, dot leaders, then the price (or "fitted" once bought).
function drawLedgerRow(c, s, y, [key, name, cost, done, action, arg, detail]) {
  drawKey(c, key, '', 146, y + 24, done ? UMBER : SEPIA, UMBER);
  const nameWidth = drawText(c, name, 190, y + 24, 18, done ? UMBER : SEPIA);
  if (done) line(c, 190, y + 18, 190 + nameWidth, y + 18, UMBER, 1.5);
  if (detail) drawText(c, detail, 190, y + 44 - 2, 16, UMBER);
  setFont(c, 16);
  for (let x = 198 + nameWidth; x < 540; x += 9) fillCircle(c, x, y + 20, 1, 'rgba(43, 34, 25, 0.35)');
  drawText(c, done ? 'fitted' : `${cost} data`, 620, y + 24, 18, done ? UMBER : s.data >= cost ? SEPIA : INK.stamp, 'mono', 'right');
  if (!done) s.hotspots.push({ x: 140, y, w: 490, h: 44, action, arg });
}

function drawContractBoard(c, s, x, y) {
  drawText(c, 'Guild contracts', x, y + 20, 28, SEPIA, 'italic');
  drawText(c, `${s.contracts.active.length} of ${MAX_ACTIVE_CONTRACTS} active`, x + 450, y + 18, 16, UMBER, 'mono', 'right');
  offerStationContracts(s, s.system).forEach((contract, i) => {
    const top = y + 40 + i * 136;
    c.fillStyle = 'rgba(120, 95, 60, 0.12)';
    c.fillRect(x, top, 450, 124);
    line(c, x, top, x + 450, top, 'rgba(43, 34, 25, 0.35)');
    drawFitted(c, contract.title, x + 16, top + 34, 300, 24, SEPIA, 'italic');
    drawWrapped(c, contract.text, x + 16, top + 60, 418, 21, 16, UMBER, 'mono', 2);
    drawText(c, `pays ${contract.reward.data} data${contract.reward.fuel ? ` + ${contract.reward.fuel} fuel` : ''}`, x + 16, top + 110, 16, INK.stamp);
    if (contract.status === 'offered') {
      drawKey(c, i === 2 ? '0' : String(8 + i), 'take', x + 350, top + 110, SEPIA, UMBER);
      s.hotspots.push({ x, y: top, w: 450, h: 124, action: 'contract', arg: i });
    } else drawStamp(c, contract.status === 'active' ? 'TAKEN' : 'PAID', x + 380, top + 40, INK.stamp, -0.12, 18);
  });
  drawText(c, 'Crew morale', x, y + 470, 16, UMBER);
  drawTickGauge(c, x + 140, y + 470, 230, averageMorale(s) / 100, SEPIA, 20);
  drawText(c, String(averageMorale(s)), x + 450, y + 470, 18, SEPIA, 'mono', 'right');
}
