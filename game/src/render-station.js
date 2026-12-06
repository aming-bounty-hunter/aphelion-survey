// Anchorage screen: refuel, repair, drive upgrades and the contract board that pulls routes outward.
import { PALETTE as P, KIND_COLORS, drawText, drawPanel, drawFittedText, drawWrapped, drawKeyHint, drawBar,
  roundRectPath } from './ui-kit.js';
import { upgrades, repairCost } from './economy.js';
import { offerStationContracts, MAX_ACTIVE_CONTRACTS } from './contracts.js';
import { averageMorale } from './crew.js';
import { drawMessage } from './render-hud.js';

const KIND_ICONS = { survey: '◎', recover: '⌖', courier: '⬡', sample: '❦' };

export function renderStationServices(c, s) {
  c.fillStyle = 'rgba(2, 10, 19, 0.8)';
  c.fillRect(0, 64, 1280, 698);
  drawPanel(c, 120, 84, 1040, 660, P.teal, 'rgba(6, 20, 32, 0.97)');
  drawText(c, s.systems[s.system].name.toUpperCase() + '  ANCHORAGE', 156, 128, 16, P.teal, 800);
  drawText(c, 'STATION SERVICES', 156, 170, 34, P.ink, 850);
  drawText(c, `${s.data} ◈ DATA`, 1124, 134, 26, P.gold, 850, 'right');
  drawText(c, `FUEL ${Math.ceil(s.fuel)}/${s.maxFuel}  ·  HULL ${Math.ceil(s.hull)}%  ·  CARGO ${s.cargo}`, 1124, 166, 16, P.muted, 700, 'right');
  drawText(c, 'SERVICES', 156, 222, 18, P.gold, 850);
  const repair = repairCost(s);
  drawShopRow(c, s, 238, ['1', 'REFUEL TANK', 'Fill the drive reserves', '15 DATA', s.fuel >= s.maxFuel - 1, 'service', 'refuel']);
  drawShopRow(c, s, 300, ['2', 'REPAIR HULL', repair < 12 ? 'Mira halves the yard bill' : 'Yard crews restore plating', `${repair} DATA`, s.hull >= 100, 'service', 'repair']);
  drawText(c, 'UPGRADES', 156, 380, 18, P.gold, 850);
  upgrades.forEach((u, i) => drawShopRow(c, s, 396 + i * 62, [String(i + 3), u.name, u.detail, `${u.cost} DATA`, Boolean(s[u.key]), 'upgrade', i]));
  drawContractBoard(c, s, 660, 204);
  drawKeyHint(c, '1–7', 'BUY', 156, 718, 16);
  drawKeyHint(c, '8 9 0', 'ACCEPT CONTRACT', 260, 718, 16);
  drawKeyHint(c, 'F', 'LEAVE', 480, 718, 16);
  if (s.message && s.message.time > 0) drawMessage(c, s.message);
}

function drawShopRow(c, s, y, [key, name, detail, cost, done, action, arg]) {
  c.fillStyle = done ? 'rgba(80, 110, 110, 0.12)' : 'rgba(143, 230, 214, 0.07)';
  roundRectPath(c, 156, y, 470, 54, 6);
  c.fill();
  drawKeyHint(c, key, '', 166, y + 34, 18);
  drawText(c, name, 208, y + 24, 18, done ? P.dim : P.ink, 800);
  drawFittedText(c, detail, 208, y + 45, 300, 16, P.muted, 600);
  drawText(c, done ? 'DONE' : cost, 612, y + 34, 17, done ? P.dim : P.gold, 850, 'right');
  if (!done) s.hotspots.push({ x: 156, y, w: 470, h: 54, action, arg });
}

function drawContractBoard(c, s, x, y) {
  drawText(c, 'CONTRACT BOARD', x, y + 18, 18, KIND_COLORS.CONTRACT, 850);
  drawText(c, `${s.contracts.active.length} / ${MAX_ACTIVE_CONTRACTS} ACTIVE`, x + 460, y + 18, 16, P.muted, 800, 'right');
  offerStationContracts(s, s.system).forEach((contract, i) => {
    const top = y + 34 + i * 150;
    const active = contract.status === 'active';
    c.fillStyle = active ? 'rgba(255, 224, 138, 0.12)' : 'rgba(143, 230, 214, 0.06)';
    roundRectPath(c, x, top, 460, 138, 8);
    c.fill();
    c.strokeStyle = active ? KIND_COLORS.CONTRACT : P.line;
    c.lineWidth = 1.5;
    c.stroke();
    drawText(c, KIND_ICONS[contract.kind] || '✦', x + 22, top + 40, 30, KIND_COLORS.CONTRACT, 800);
    drawFittedText(c, contract.title, x + 58, top + 30, 380, 18, P.ink, 850);
    drawWrapped(c, contract.text, x + 58, top + 54, 386, 21, 16, P.muted, 500, 2);
    drawText(c, `+${contract.reward.data} DATA${contract.reward.fuel ? `  ·  +${contract.reward.fuel} FUEL` : ''}`, x + 58, top + 120, 17, P.gold, 850);
    if (contract.status === 'offered') {
      drawKeyHint(c, i === 2 ? '0' : String(8 + i), 'ACCEPT', x + 340, top + 120, 16);
      s.hotspots.push({ x, y: top, w: 460, h: 138, action: 'contract', arg: i });
    } else drawText(c, active ? 'ACTIVE' : 'PAID', x + 440, top + 120, 17, active ? KIND_COLORS.CONTRACT : P.green, 850, 'right');
  });
  drawText(c, 'CREW SHORE LEAVE', x, y + 500, 16, P.muted, 800);
  drawBar(c, x + 170, y + 489, 290, 8, averageMorale(s) / 100, P.green);
}
