// Procedural journal plates: world portraits, living specimens, relic glyphs, signal rings and phenomena.
import { drawPlanet } from './render-planets.js';
import { random } from './universe.js';

const PLATE_TINTS = {
  planet: ['#081a2c', '#0d2a3a'],
  species: ['#08201c', '#0f2e2a'],
  relic: ['#1f170e', '#2c2216'],
  signal: ['#1f1408', '#2e1f0e'],
  phenomenon: ['#150f26', '#221a38'],
};

export function drawSpecimenPlate(c, art, x, y, w, h, time = 0) {
  paintPlateBackground(c, art.kind, x, y, w, h);
  const cx = x + w / 2;
  const cy = y + h / 2 + 4;
  if (art.kind === 'planet') drawPlanet(c, { type: art.type, r: 92 }, cx, cy, 1);
  else if (art.kind === 'species') drawSpecimen(c, art, cx, cy, time);
  else if (art.kind === 'relic') drawRelicGlyph(c, art.glyph, cx, cy, time);
  else if (art.kind === 'signal') drawSignalRings(c, art.rings || 1, cx, cy, time);
  else if (art.kind === 'phenomenon') drawPhenomenon(c, art.type, cx, cy, time);
  else drawEmptyPlate(c, cx, cy);
  c.strokeStyle = 'rgba(244, 203, 142, 0.55)';
  c.lineWidth = 2;
  const t = 18;
  for (const [px, py, dx, dy] of [[x + 8, y + 8, 1, 1], [x + w - 8, y + 8, -1, 1], [x + 8, y + h - 8, 1, -1], [x + w - 8, y + h - 8, -1, -1]]) {
    c.beginPath();
    c.moveTo(px, py + dy * t);
    c.lineTo(px, py);
    c.lineTo(px + dx * t, py);
    c.stroke();
  }
}

function paintPlateBackground(c, kind, x, y, w, h) {
  const [top, bottom] = PLATE_TINTS[kind] || PLATE_TINTS.planet;
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  const r = random(Math.floor(x + y + w));
  for (let i = 0; i < 70; i++) {
    c.fillStyle = `rgba(230, 240, 235, ${0.15 + r() * 0.45})`;
    c.fillRect(x + r() * w, y + r() * h, 1.4, 1.4);
  }
  c.strokeStyle = 'rgba(143, 214, 206, 0.08)';
  c.lineWidth = 1;
  for (let gx = x + 30; gx < x + w; gx += 30) {
    c.beginPath();
    c.moveTo(gx, y);
    c.lineTo(gx, y + h);
    c.stroke();
  }
}

function hsl(hue, sat, light, alpha = 1) {
  return `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
}

function drawSpecimen(c, art, cx, cy, time) {
  const hue = art.hue ?? 160;
  const glow = c.createRadialGradient(cx, cy, 10, cx, cy, 130);
  glow.addColorStop(0, hsl(hue, 70, 55, 0.35));
  glow.addColorStop(1, hsl(hue, 70, 40, 0));
  c.fillStyle = glow;
  c.fillRect(cx - 200, cy - 140, 400, 280);
  if (art.fossil) return drawFossilSpiral(c, cx, cy, hue);
  const form = { ocean: drawMedusa, gas: drawMedusa, ice: drawCrystalReeds, desert: drawMoth, lava: drawMossClumps,
    rock: drawLichen, ruin: drawVines, spore: drawSporeCluster }[art.type] || drawSporeCluster;
  form(c, cx, cy, hue, time);
}

function drawMedusa(c, cx, cy, hue, time) {
  for (let i = 0; i < 9; i++) {
    const sx = cx - 52 + i * 13;
    c.strokeStyle = hsl(hue, 70, 70, 0.6);
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(sx, cy - 6);
    for (let k = 1; k <= 8; k++) c.lineTo(sx + Math.sin(time * 2 + i + k * 0.8) * 7, cy - 6 + k * 12);
    c.stroke();
  }
  const bell = c.createRadialGradient(cx, cy - 40, 6, cx, cy - 20, 80);
  bell.addColorStop(0, hsl(hue, 80, 85, 0.95));
  bell.addColorStop(1, hsl(hue, 70, 45, 0.35));
  c.fillStyle = bell;
  c.beginPath();
  c.ellipse(cx, cy - 6, 72, 64, 0, Math.PI, Math.PI * 2);
  c.fill();
  c.strokeStyle = hsl(hue, 80, 85, 0.8);
  c.stroke();
}

function drawCrystalReeds(c, cx, cy, hue) {
  for (let i = 0; i < 9; i++) {
    const bx = cx - 90 + i * 22;
    const height = 70 + ((i * 37) % 60);
    const g = c.createLinearGradient(bx, cy + 80, bx, cy + 80 - height);
    g.addColorStop(0, hsl(hue, 50, 35, 0.9));
    g.addColorStop(1, hsl(hue, 80, 88, 0.95));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(bx - 7, cy + 80);
    c.lineTo(bx, cy + 80 - height);
    c.lineTo(bx + 7, cy + 80);
    c.closePath();
    c.fill();
  }
}

function drawMoth(c, cx, cy, hue, time) {
  const flap = 0.85 + Math.sin(time * 3) * 0.1;
  for (const side of [-1, 1]) {
    c.fillStyle = hsl(hue, 60, 60, 0.85);
    c.beginPath();
    c.ellipse(cx + side * 58 * flap, cy - 22, 62 * flap, 40, side * -0.5, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = hsl(hue, 50, 40, 0.85);
    c.beginPath();
    c.ellipse(cx + side * 46 * flap, cy + 34, 40 * flap, 28, side * 0.6, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = hsl(hue + 180, 70, 80, 0.9);
    c.beginPath();
    c.arc(cx + side * 62 * flap, cy - 24, 11, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = hsl(hue, 30, 22);
  c.beginPath();
  c.ellipse(cx, cy + 4, 11, 52, 0, 0, Math.PI * 2);
  c.fill();
}

function drawMossClumps(c, cx, cy, hue) {
  const r = random(hue * 7 + 3);
  c.fillStyle = '#2b1c1c';
  c.beginPath();
  c.ellipse(cx, cy + 60, 160, 36, 0, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI;
    const d = r() * 120;
    c.fillStyle = hsl(hue + r() * 20, 85, 45 + r() * 25, 0.9);
    c.beginPath();
    c.arc(cx + Math.cos(a) * d, cy + 55 - Math.sin(a) * d * 0.45, 4 + r() * 9, 0, Math.PI * 2);
    c.fill();
  }
}

function drawLichen(c, cx, cy, hue) {
  c.fillStyle = '#3a3c42';
  c.beginPath();
  c.ellipse(cx, cy, 150, 92, 0.1, 0, Math.PI * 2);
  c.fill();
  for (let i = 0; i < 7; i++) {
    c.strokeStyle = hsl(hue + i * 6, 60, 55 + i * 4, 0.85);
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(cx - 30 + i * 4, cy - 6, 20 + i * 14, 14 + i * 9, 0.2, 0.2, Math.PI * 1.8);
    c.stroke();
  }
}

function drawVines(c, cx, cy, hue) {
  c.fillStyle = '#4a4436';
  c.fillRect(cx - 160, cy - 90, 320, 180);
  c.strokeStyle = 'rgba(30, 24, 18, 0.6)';
  for (let row = 0; row < 4; row++) c.strokeRect(cx - 160 + (row % 2) * 40, cy - 90 + row * 45, 80, 45);
  c.strokeStyle = hsl(hue, 60, 45);
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(cx - 150, cy + 80);
  c.bezierCurveTo(cx - 60, cy - 120, cx + 40, cy + 120, cx + 150, cy - 70);
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    c.fillStyle = hsl(hue + 10, 65, 55);
    c.beginPath();
    c.ellipse(cx - 140 + t * 280, cy + Math.sin(t * 6) * 50, 12, 6, t * 3, 0, Math.PI * 2);
    c.fill();
  }
}

function drawSporeCluster(c, cx, cy, hue, time) {
  for (let i = 0; i < 40; i++) {
    const a = i * 2.4;
    const d = 14 + i * 2.6 + Math.sin(time + i) * 3;
    c.fillStyle = hsl(hue + (i % 5) * 8, 70, 65, 0.85);
    c.beginPath();
    c.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 3 + (i % 4), 0, Math.PI * 2);
    c.fill();
  }
}

function drawFossilSpiral(c, cx, cy, hue) {
  c.fillStyle = '#5c5246';
  c.beginPath();
  c.ellipse(cx, cy, 160, 100, -0.1, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = hsl(hue, 30, 82, 0.9);
  c.lineWidth = 4;
  c.beginPath();
  for (let i = 0; i < 160; i++) {
    const a = i * 0.12;
    const r = 4 + i * 0.5;
    c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85);
  }
  c.stroke();
  c.lineWidth = 1.5;
  for (let i = 10; i < 160; i += 10) {
    const a = i * 0.12;
    const r = 4 + i * 0.5;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.85);
    c.lineTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9) * 0.85);
    c.stroke();
  }
}

function drawRelicGlyph(c, glyph, cx, cy, time) {
  const glow = c.createRadialGradient(cx, cy, 10, cx, cy, 140);
  glow.addColorStop(0, 'rgba(244, 203, 142, 0.3)');
  glow.addColorStop(1, 'rgba(244, 203, 142, 0)');
  c.fillStyle = glow;
  c.fillRect(cx - 220, cy - 140, 440, 280);
  c.strokeStyle = '#f2d39c';
  c.fillStyle = '#6b5a43';
  c.lineWidth = 3;
  if (glyph === 'lens') {
    for (let i = 5; i >= 1; i--) {
      c.fillStyle = `rgba(180, 220, 255, ${0.08 * i})`;
      c.beginPath();
      c.arc(cx, cy, i * 18, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.2;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 95, cy + Math.sin(a) * 95);
      c.lineTo(cx + Math.cos(a) * 125, cy + Math.sin(a) * 125);
      c.stroke();
    }
  } else if (glyph === 'key') {
    c.beginPath();
    c.moveTo(cx - 50, cy - 90);
    c.lineTo(cx + 50, cy - 90);
    c.lineTo(cx + 64, cy + 90);
    c.lineTo(cx - 64, cy + 90);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#ffe7b0';
    c.beginPath();
    for (let i = 0; i < 70; i++) c.lineTo(cx + Math.cos(i * 0.25) * i * 0.6, cy + Math.sin(i * 0.25) * i * 0.6);
    c.stroke();
  } else if (glyph === 'logbook') {
    c.fillRect(cx - 130, cy - 70, 260, 150);
    c.strokeRect(cx - 130, cy - 70, 260, 150);
    c.beginPath();
    c.moveTo(cx, cy - 70);
    c.lineTo(cx, cy + 80);
    c.stroke();
    c.strokeStyle = 'rgba(255, 231, 176, 0.6)';
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(cx - 112, cy - 44 + i * 20);
      c.lineTo(cx - 18, cy - 44 + i * 20);
      c.moveTo(cx + 18, cy - 44 + i * 20);
      c.lineTo(cx + 112 - (i % 3) * 20, cy - 44 + i * 20);
      c.stroke();
    }
  } else if (glyph === 'array' || glyph === 'probe') {
    c.beginPath();
    c.moveTo(cx, cy + 90);
    c.lineTo(cx, cy - 10);
    c.stroke();
    c.beginPath();
    c.ellipse(cx, cy - 30, 80, 34, -0.3, 0, Math.PI);
    c.fill();
    c.stroke();
    c.fillRect(cx - 120, cy - 70, 60, 26);
    c.fillRect(cx + 60, cy - 70, 60, 26);
  } else if (glyph === 'crystal') {
    for (let i = 0; i < 6; i++) {
      c.save();
      c.translate(cx - 50 + i * 20, cy + 70);
      c.rotate((i - 2.5) * 0.18);
      c.fillStyle = `rgba(200, 240, 255, ${0.5 + (i % 3) * 0.15})`;
      c.beginPath();
      c.moveTo(-12, 0);
      c.lineTo(0, -90 - (i % 3) * 25);
      c.lineTo(12, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.restore();
    }
  } else {
    c.beginPath();
    c.moveTo(cx - 100, cy - 20);
    c.lineTo(cx + 40, cy - 40);
    c.lineTo(cx + 110, cy);
    c.lineTo(cx + 30, cy + 40);
    c.lineTo(cx - 110, cy + 24);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(cx - 40, cy - 30);
    c.lineTo(cx - 70, cy - 90);
    c.lineTo(cx, cy - 34);
    c.stroke();
  }
}

function drawSignalRings(c, rings, cx, cy, time) {
  for (let i = 1; i <= 5; i++) {
    const lit = i <= rings;
    c.strokeStyle = lit ? `rgba(255, 190, 110, ${0.95 - i * 0.12})` : 'rgba(255, 190, 110, 0.12)';
    c.lineWidth = lit ? 3 : 1.5;
    c.beginPath();
    c.arc(cx, cy, 18 + i * 20 + Math.sin(time * 2 + i) * 2, 0, Math.PI * 2);
    c.stroke();
  }
  c.strokeStyle = '#ffe2a8';
  c.lineWidth = 2;
  c.beginPath();
  for (let x = -190; x <= 190; x += 4) c.lineTo(cx + x, cy + Math.sin(x * 0.07 + time * 3) * 22 * Math.exp(-(x * x) / 9000));
  c.stroke();
  c.fillStyle = '#fff1cf';
  c.beginPath();
  c.arc(cx, cy, 7, 0, Math.PI * 2);
  c.fill();
}

function drawPhenomenon(c, type, cx, cy, time) {
  if (type === 'flare') {
    const g = c.createRadialGradient(cx - 40, cy, 10, cx - 40, cy, 150);
    g.addColorStop(0, '#fff3c4');
    g.addColorStop(0.3, 'rgba(255, 160, 90, 0.8)');
    g.addColorStop(1, 'rgba(255, 120, 80, 0)');
    c.fillStyle = g;
    c.fillRect(cx - 220, cy - 140, 440, 280);
    c.strokeStyle = 'rgba(255, 200, 140, 0.8)';
    c.lineWidth = 4;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(cx - 40, cy - 30, 50 + i * 26, -1.2, 0.3 + i * 0.1);
      c.stroke();
    }
    c.fillStyle = '#10161f';
    c.beginPath();
    c.arc(cx + 120, cy + 20, 34, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'comet') {
    const tail = c.createLinearGradient(cx + 80, cy - 40, cx - 190, cy + 70);
    tail.addColorStop(0, 'rgba(200, 240, 255, 0.9)');
    tail.addColorStop(1, 'rgba(120, 180, 255, 0)');
    c.fillStyle = tail;
    c.beginPath();
    c.moveTo(cx + 80, cy - 52);
    c.lineTo(cx - 200, cy + 40);
    c.lineTo(cx - 190, cy + 100);
    c.lineTo(cx + 80, cy - 28);
    c.fill();
    c.fillStyle = '#f2fbff';
    c.beginPath();
    c.arc(cx + 84, cy - 40, 14, 0, Math.PI * 2);
    c.fill();
  } else if (type === 'debris') {
    const r = random(77);
    c.fillStyle = '#8e8a86';
    c.strokeStyle = '#d8c3a2';
    for (let i = 0; i < 26; i++) {
      c.save();
      c.translate(cx + (r() - 0.5) * 360, cy + (r() - 0.5) * 220);
      c.rotate(r() * 6 + time * 0.3);
      const size = 6 + r() * 16;
      c.fillRect(-size, -size * 0.4, size * 2, size * 0.8);
      c.strokeRect(-size, -size * 0.4, size * 2, size * 0.8);
      c.restore();
    }
  } else if (type === 'nebula') {
    for (const [dx, dy, rr, col] of [[-60, -20, 140, '80,140,240'], [70, 30, 120, '170,110,230'], [0, 50, 100, '90,200,210']]) {
      const g = c.createRadialGradient(cx + dx, cy + dy, 0, cx + dx, cy + dy, rr);
      g.addColorStop(0, `rgba(${col},0.55)`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g;
      c.fillRect(cx - 230, cy - 140, 460, 280);
    }
  } else {
    const violet = type === 'anomaly';
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(cx, cy);
      c.strokeStyle = violet ? '#e2c4ff' : `rgba(190, 210, 255, ${0.9 - i * 0.18})`;
      c.lineWidth = 3;
      c.rotate(time * (0.3 + i * 0.15) * (i % 2 ? -1 : 1) + i);
      const r = 26 + i * 22;
      if (violet) c.strokeRect(-r, -r, r * 2, r * 2);
      else {
        c.beginPath();
        c.ellipse(0, 0, r * 1.2, r, 0, 0.3, Math.PI * 1.7);
        c.stroke();
      }
      c.restore();
    }
  }
}

function drawEmptyPlate(c, cx, cy) {
  c.strokeStyle = 'rgba(143, 214, 206, 0.4)';
  c.setLineDash([6, 8]);
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, 70, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
}
