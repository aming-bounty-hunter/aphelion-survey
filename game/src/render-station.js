// Anchorage screen: refuel, repair, drive upgrades and the contract board that pulls routes outward.
import { PALETTE, KIND_COLORS, drawText, drawPanel, drawFittedText, drawWrapped, drawKeyHint, drawBar,
  roundRectPath } from './ui-kit.js';
import { upgrades } from './upgrades.js';
import { repairCost } from './economy.js';
import { offerStationContracts, MAX_ACTIVE_CONTRACTS } from './contracts.js';
import { drawMessage } from './render-hud.js';

const KIND_ICONS = { survey: '◎', recover: '⌖', courier: '⬡', sample: '❦' };

export function renderStationServices(c, s) {
  c.fillStyle = 'rgba(2, 10, 19, 0.8)';
  c.fillRect(0, 64, 1280, 698);
  const x = 120;
  const y = 84;
  const w = 1040;
  const h = 660;
  drawPanel(c, x, y, w, h, PALETTE.teal, 'rgba(6, 20, 32, 0.97)');
  const sys = s.systems[s.system];
  drawText(c, sys.name.toUpperCase() + '  ANCHORAGE', x + 36, y + 44, 16, PALETTE.teal, 800);
  drawText(c, 'STATION SERVICES', x + 36, y + 86, 34, PALETTE.ink, 850);
  drawText(c, `${s.data} ◈ DATA`, x + w - 36, y + 50, 26, PALETTE.gold, 850, 'right');
  drawText(c, `FUEL ${Math.ceil(s.fuel)}/${s.maxFuel}  ·  HULL ${Math.ceil(s.hull)}%  ·  CARGO ${s.cargo}`, x + w - 36, y + 82, 16,
    PALETTE.muted, 700, 'right');
  drawServiceColumn(c, s, x + 36, y + 120);
  drawContractBoard(c, s, x + 540, y + 120);
  drawKeyHint(c, '1–7', 'BUY', x + 36, y + h - 26, 16);
  drawKeyHint(c, '8 9 0', 'ACCEPT CONTRACT', x + 170, y + h - 26, 16);
  drawKeyHint(c, 'F', 'LEAVE STATION', x + 420, y + h - 26, 16);
  if (s.message && s.message.time > 0) drawMessage(c, s.message);
}

function drawServiceColumn(c, s, x, y) {
  drawText(c, 'SERVICES', x, y + 18, 18, PALETTE.gold, 850);
  const services = [
    ['1', 'REFUEL TANK', 'Fill the drive reserves', '15 DATA', s.fuel >= s.maxFuel - 1, 'service', 'refuel'],
    ['2', 'REPAIR HULL', repairCost(s) < 12 ? 'Mira halves the yard bill' : 'Yard crews restore plating',
      `${repairCost(s)} DATA`, s.hull >= 100, 'service', 'repair'],
  ];
  services.forEach((row, i) => drawShopRow(c, s, x, y + 34 + i * 62, row));
  drawText(c, 'UPGRADES', x, y + 176, 18, PALETTE.gold, 850);
  upgrades.forEach((u, i) => {
    drawShopRow(c, s, x, y + 192 + i * 62, [String(i + 3), u.name, u.detail, `${u.cost} DATA`, Boolean(s[u.key]), 'upgrade', i]);
  });
}

function drawShopRow(c, s, x, y, [key, name, detail, cost, done, action, arg]) {
  const w = 470;
  c.fillStyle = done ? 'rgba(80, 110, 110, 0.12)' : 'rgba(143, 230, 214, 0.07)';
  roundRectPath(c, x, y, w, 54, 6);
  c.fill();
  drawKeyHint(c, key, '', x + 10, y + 34, 18);
  drawText(c, name, x + 52, y + 24, 18, done ? PALETTE.dim : PALETTE.ink, 800);
  drawFittedText(c, detail, x + 52, y + 45, 300, 16, PALETTE.muted, 600);
  drawText(c, done ? 'DONE' : cost, x + w - 14, y + 34, 17, done ? PALETTE.dim : PALETTE.gold, 850, 'right');
  if (!done) s.hotspots.push({ x, y, w, h: 54, action, arg });
}

function drawContractBoard(c, s, x, y) {
  const offers = offerStationContracts(s, s.system);
  drawText(c, 'CONTRACT BOARD', x, y + 18, 18, KIND_COLORS.CONTRACT, 850);
  drawText(c, `${s.contracts.active.length} / ${MAX_ACTIVE_CONTRACTS} ACTIVE`, x + 460, y + 18, 16, PALETTE.muted, 800, 'right');
  offers.forEach((contract, i) => {
    const top = y + 34 + i * 150;
    const status = contract.status;
    c.fillStyle = status === 'active' ? 'rgba(255, 224, 138, 0.12)' : 'rgba(143, 230, 214, 0.06)';
    roundRectPath(c, x, top, 460, 138, 8);
    c.fill();
    c.strokeStyle = status === 'active' ? KIND_COLORS.CONTRACT : PALETTE.line;
    c.lineWidth = 1.5;
    roundRectPath(c, x + 0.5, top + 0.5, 459, 137, 8);
    c.stroke();
    drawText(c, KIND_ICONS[contract.kind] || '✦', x + 22, top + 40, 30, KIND_COLORS.CONTRACT, 800);
    drawFittedText(c, contract.title, x + 58, top + 30, 380, 18, PALETTE.ink, 850);
    drawWrapped(c, contract.text, x + 58, top + 54, 386, 21, 16, PALETTE.muted, 500, 2);
    const fuel = contract.reward.fuel ? `  ·  +${contract.reward.fuel} FUEL` : '';
    drawText(c, `+${contract.reward.data} DATA${fuel}`, x + 58, top + 120, 17, PALETTE.gold, 850);
    const label = status === 'offered' ? '' : status === 'active' ? 'ACTIVE' : 'PAID';
    if (status === 'offered') {
      drawKeyHint(c, i === 2 ? '0' : String(8 + i), 'ACCEPT', x + 340, top + 120, 16);
      s.hotspots.push({ x, y: top, w: 460, h: 138, action: 'contract', arg: i });
    } else {
      drawText(c, label, x + 440, top + 120, 17, status === 'active' ? KIND_COLORS.CONTRACT : PALETTE.green, 850, 'right');
    }
  });
  const morale = s.crew.reduce((sum, m) => sum + m.morale, 0) / s.crew.length;
  drawText(c, 'CREW SHORE LEAVE', x, y + 500, 16, PALETTE.muted, 800);
  drawBar(c, x + 170, y + 489, 290, 8, morale / 100, PALETTE.green);
}
