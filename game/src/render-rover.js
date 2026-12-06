// Surface vehicles and markers: the rover with headlight and dust, the lander, the drone and site beacons.

export function drawRover(c, x, y, tilt, facing, darkness, time) {
  if (darkness > 0.05) drawHeadlight(c, x, y, tilt, facing, darkness);
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(facing, 1);
  c.fillStyle = 'rgba(1, 10, 15, 0.4)';
  c.beginPath();
  c.ellipse(0, 6, 66, 9, 0, 0, Math.PI * 2);
  c.fill();
  for (const dx of [-40, -14, 14, 40]) drawWheel(c, dx, -2, time * (facing > 0 ? 6 : -6));
  c.strokeStyle = '#c9d8d0';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(-40, -2);
  c.lineTo(-27, -16);
  c.lineTo(-14, -2);
  c.moveTo(14, -2);
  c.lineTo(27, -16);
  c.lineTo(40, -2);
  c.stroke();
  c.fillStyle = '#ddd2ad';
  c.strokeStyle = '#f4f8e0';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-56, -16);
  c.lineTo(-46, -36);
  c.lineTo(-4, -38);
  c.lineTo(10, -58);
  c.lineTo(38, -56);
  c.lineTo(52, -32);
  c.lineTo(58, -16);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#49959a';
  c.beginPath();
  c.moveTo(6, -38);
  c.lineTo(15, -52);
  c.lineTo(34, -50);
  c.lineTo(42, -38);
  c.closePath();
  c.fill();
  c.fillStyle = '#304b5a';
  c.fillRect(-48, -46, 40, 6);
  c.strokeStyle = '#8fb8c4';
  c.strokeRect(-48, -46, 40, 6);
  c.strokeStyle = '#d7ecdf';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-30, -38);
  c.lineTo(-30, -66);
  c.lineTo(-19, -74);
  c.stroke();
  c.fillStyle = Math.sin(time * 4) > 0 ? '#ffd38f' : '#c58f4d';
  c.beginPath();
  c.arc(-19, -74, 4, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#fff6d8';
  c.beginPath();
  c.arc(56, -24, 4, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function drawWheel(c, x, y, spin) {
  c.fillStyle = '#16272f';
  c.beginPath();
  c.arc(x, y, 12, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#a8c2bc';
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = '#6f8c88';
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI) / 3;
    c.beginPath();
    c.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
    c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
    c.stroke();
  }
}

function drawHeadlight(c, x, y, tilt, facing, darkness) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(facing, 1);
  const beam = c.createLinearGradient(56, -24, 420, 10);
  beam.addColorStop(0, `rgba(255, 244, 200, ${0.55 * darkness})`);
  beam.addColorStop(1, 'rgba(255, 244, 200, 0)');
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(56, -28);
  c.lineTo(430, -110);
  c.lineTo(430, 60);
  c.lineTo(56, -18);
  c.closePath();
  c.fill();
  c.globalCompositeOperation = 'source-over';
  c.restore();
}

export function drawDust(c, rover, cameraX, groundY) {
  for (const d of rover.dust) {
    const x = d.x - cameraX;
    const y = groundY(d.x) - 6 - d.lift;
    c.fillStyle = `rgba(230, 205, 170, ${Math.min(0.5, d.life * 0.45)})`;
    c.beginPath();
    c.arc(x, y, 4 + (1.4 - d.life) * 8, 0, Math.PI * 2);
    c.fill();
  }
}

export function drawLander(c, x, y, time, darkness) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = '#e9d4b2';
  c.lineWidth = 3;
  c.fillStyle = '#566b6a';
  c.beginPath();
  c.moveTo(-40, -20);
  c.lineTo(-28, -62);
  c.lineTo(26, -62);
  c.lineTo(40, -20);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = '#a5dcd0';
  c.fillRect(-20, -52, 40, 15);
  c.beginPath();
  c.moveTo(-30, -20);
  c.lineTo(-56, 0);
  c.lineTo(-72, 0);
  c.moveTo(30, -20);
  c.lineTo(56, 0);
  c.lineTo(72, 0);
  c.stroke();
  c.fillStyle = '#d7c9a9';
  c.fillRect(-48, -10, 96, 8);
  const blink = Math.sin(time * 3) > 0 ? 1 : 0.35;
  for (const side of [-1, 1]) {
    c.fillStyle = `rgba(255, 120, 100, ${blink})`;
    c.beginPath();
    c.arc(side * 68, -4, 4, 0, Math.PI * 2);
    c.fill();
  }
  if (darkness > 0.1) {
    const glow = c.createRadialGradient(0, -40, 4, 0, -40, 90);
    glow.addColorStop(0, `rgba(165, 220, 208, ${0.35 * darkness})`);
    glow.addColorStop(1, 'rgba(165, 220, 208, 0)');
    c.fillStyle = glow;
    c.fillRect(-90, -130, 180, 180);
  }
  c.restore();
}

export function drawDrone(c, x, y, groundY, time) {
  c.save();
  const beam = c.createLinearGradient(x, y, x, groundY);
  beam.addColorStop(0, 'rgba(143, 230, 214, 0.45)');
  beam.addColorStop(1, 'rgba(143, 230, 214, 0.04)');
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(x - 6, y + 6);
  c.lineTo(x - 90, groundY);
  c.lineTo(x + 90, groundY);
  c.lineTo(x + 6, y + 6);
  c.closePath();
  c.fill();
  c.translate(x, y + Math.sin(time * 5) * 3);
  c.fillStyle = '#d6e6df';
  c.fillRect(-14, -5, 28, 10);
  c.strokeStyle = '#8fe6d6';
  c.lineWidth = 2;
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(side * 14, -2);
    c.lineTo(side * 24, -8);
    c.stroke();
    c.beginPath();
    c.ellipse(side * 24, -10, 11, 3, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = '#8fe6d6';
  c.beginPath();
  c.arc(0, 5, 3, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

// Each site gets a glyph by type and, until sampled, a light column visible from far away.
export function drawSiteMarker(c, site, x, y, accent, time) {
  const done = site.sampled;
  const color = done ? '#7f908a' : site.type === 'vault' || site.type === 'glyph' ? '#ffd98a' : accent;
  if (!done) {
    const column = c.createLinearGradient(x, y - 260, x, y);
    column.addColorStop(0, 'rgba(255, 255, 255, 0)');
    column.addColorStop(1, hexToRgba(color, 0.32 + Math.sin(time * 2 + x * 0.01) * 0.08));
    c.fillStyle = column;
    c.fillRect(x - 16, y - 260, 32, 260);
    const glow = c.createRadialGradient(x, y - 30, 4, x, y - 30, 70);
    glow.addColorStop(0, hexToRgba(color, 0.45));
    glow.addColorStop(1, hexToRgba(color, 0));
    c.fillStyle = glow;
    c.fillRect(x - 70, y - 100, 140, 140);
  }
  c.save();
  c.translate(x, y);
  c.strokeStyle = color;
  c.fillStyle = done ? '#56685f' : color;
  c.lineWidth = 3;
  SITE_GLYPHS[site.type] ? SITE_GLYPHS[site.type](c) : SITE_GLYPHS.beacon(c);
  c.restore();
}

const SITE_GLYPHS = {
  vein(c) {
    for (let i = 0; i < 5; i++) {
      const xx = (i - 2) * 13;
      const h = 26 + (i % 3) * 16;
      c.globalAlpha = 0.85;
      c.beginPath();
      c.moveTo(xx - 6, 0);
      c.lineTo(xx, -h);
      c.lineTo(xx + 7, 0);
      c.closePath();
      c.fill();
      c.globalAlpha = 1;
      c.stroke();
    }
  },
  ruin(c) {
    c.strokeRect(-30, -66, 60, 66);
    c.beginPath();
    c.moveTo(-44, 0);
    c.lineTo(-44, -42);
    c.lineTo(-30, -52);
    c.moveTo(44, 0);
    c.lineTo(44, -42);
    c.lineTo(30, -52);
    c.moveTo(0, -66);
    c.lineTo(0, 0);
    c.stroke();
  },
  fossil(c) {
    c.beginPath();
    for (let i = 0; i < 100; i++) c.lineTo(Math.cos(i * 0.17) * i * 0.34, -24 + Math.sin(i * 0.17) * i * 0.24);
    c.stroke();
  },
  probe(c) {
    c.rotate(-0.3);
    c.strokeRect(-20, -32, 40, 25);
    c.beginPath();
    c.moveTo(-20, -20);
    c.lineTo(-44, -30);
    c.lineTo(-44, -10);
    c.lineTo(-20, -13);
    c.moveTo(20, -20);
    c.lineTo(44, -30);
    c.lineTo(44, -10);
    c.lineTo(20, -13);
    c.stroke();
  },
  beacon(c) {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -66);
    c.moveTo(-18, -62);
    c.lineTo(18, -62);
    c.lineTo(0, -86);
    c.closePath();
    c.stroke();
  },
  cache(c) {
    c.fillRect(-26, -30, 52, 30);
    c.strokeRect(-26, -30, 52, 30);
    c.beginPath();
    c.moveTo(-26, -15);
    c.lineTo(26, -15);
    c.stroke();
  },
  glyph(c) {
    c.beginPath();
    c.moveTo(-22, 0);
    c.lineTo(-16, -70);
    c.lineTo(16, -70);
    c.lineTo(22, 0);
    c.closePath();
    c.stroke();
    c.beginPath();
    for (let i = 0; i < 50; i++) c.lineTo(Math.cos(i * 0.3) * i * 0.3, -36 + Math.sin(i * 0.3) * i * 0.3);
    c.stroke();
  },
  vault(c) {
    c.beginPath();
    c.moveTo(-58, 0);
    c.lineTo(-58, -70);
    c.quadraticCurveTo(0, -130, 58, -70);
    c.lineTo(58, 0);
    c.stroke();
    c.beginPath();
    c.arc(0, -52, 22, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(0, -30);
    c.lineTo(0, 0);
    c.stroke();
  },
};

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${Math.max(0, Math.min(1, alpha))})`;
}
