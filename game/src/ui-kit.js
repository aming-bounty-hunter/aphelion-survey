// Shared canvas drawing primitives and the instrument palette every screen is painted with.

export const PALETTE = {
  ink: '#eaf7f2',
  teal: '#8fe6d6',
  muted: '#a3c2c3',
  dim: '#6f8f93',
  gold: '#f4cb8e',
  amber: '#ffb565',
  violet: '#d8bcff',
  red: '#ff8f7d',
  green: '#9ff0b4',
  panel: 'rgba(5, 19, 30, 0.86)',
  panelSolid: '#071a26',
  line: 'rgba(143, 214, 206, 0.32)',
  deep: '#051420',
};

// Kinds of log and journal entries share one colour language across HUD, journal and chart.
export const KIND_COLORS = {
  MISSION: '#f4cb8e',
  SCAN: '#8fe6d6',
  DISCOVERY: '#9ff0b4',
  SALVAGE: '#f4cb8e',
  RESOURCE: '#c8d8a8',
  HAZARD: '#ff8f7d',
  ANOMALY: '#d8bcff',
  FRAGMENT: '#ffd98a',
  ROUTE: '#9fd2ff',
  STATION: '#8fe6d6',
  SURFACE: '#ffc98f',
  CREW: '#ffb8d0',
  CONTRACT: '#ffe08a',
  RELIC: '#e9d29a',
};

export function setFont(c, size, weight = 700) {
  c.font = `${weight} ${size}px system-ui, sans-serif`;
}

export function drawText(c, text, x, y, size = 16, color = PALETTE.ink, weight = 700, align = 'left') {
  setFont(c, size, weight);
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.textAlign = 'left';
}

// Clip a string with an ellipsis so it fits the width at the font currently set.
export function fitText(c, text, maxWidth) {
  if (c.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 2 && c.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut.trimEnd() + '…';
}

export function drawFittedText(c, text, x, y, maxWidth, size = 16, color = PALETTE.ink, weight = 700) {
  setFont(c, size, weight);
  c.fillStyle = color;
  c.fillText(fitText(c, text, maxWidth), x, y);
}

// Break prose into lines no wider than maxWidth; returns at most maxLines lines.
export function wrapText(c, text, maxWidth, maxLines = 6) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? line + ' ' + word : word;
    if (c.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = fitText(c, kept[maxLines - 1] + '…', maxWidth);
    return kept;
  }
  return lines;
}

export function drawWrapped(c, text, x, y, maxWidth, lineHeight, size = 16, color = PALETTE.muted,
  weight = 500, maxLines = 6) {
  setFont(c, size, weight);
  c.fillStyle = color;
  const lines = wrapText(c, text, maxWidth, maxLines);
  lines.forEach((line, i) => c.fillText(line, x, y + i * lineHeight));
  return lines.length;
}

export function roundRectPath(c, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + radius, y);
  c.lineTo(x + w - radius, y);
  c.quadraticCurveTo(x + w, y, x + w, y + radius);
  c.lineTo(x + w, y + h - radius);
  c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  c.lineTo(x + radius, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - radius);
  c.lineTo(x, y + radius);
  c.quadraticCurveTo(x, y, x + radius, y);
  c.closePath();
}

// Dark glass instrument panel with corner brackets and an optional coloured header rule.
export function drawPanel(c, x, y, w, h, accent = null, fill = PALETTE.panel) {
  c.fillStyle = fill;
  roundRectPath(c, x, y, w, h, 6);
  c.fill();
  c.strokeStyle = PALETTE.line;
  c.lineWidth = 1;
  roundRectPath(c, x + 0.5, y + 0.5, w - 1, h - 1, 6);
  c.stroke();
  c.strokeStyle = accent || 'rgba(160, 236, 222, 0.7)';
  c.lineWidth = 2;
  const t = 12;
  c.beginPath();
  c.moveTo(x + 1, y + t);
  c.lineTo(x + 1, y + 1);
  c.lineTo(x + t, y + 1);
  c.moveTo(x + w - t, y + h - 1);
  c.lineTo(x + w - 1, y + h - 1);
  c.lineTo(x + w - 1, y + h - t);
  c.stroke();
  if (accent) {
    c.fillStyle = accent;
    c.fillRect(x + 14, y, Math.min(70, w - 28), 3);
  }
}

export function drawBar(c, x, y, w, h, value, color, back = 'rgba(64, 98, 104, 0.55)') {
  const v = Math.max(0, Math.min(1, value));
  c.fillStyle = back;
  c.fillRect(x, y, w, h);
  c.fillStyle = color;
  c.fillRect(x, y, w * v, h);
  c.fillStyle = 'rgba(255, 255, 255, 0.18)';
  c.fillRect(x, y, w * v, Math.max(1, h / 3));
}

// Segmented gauge, used where a count of discrete things matters more than a fraction.
export function drawPips(c, x, y, count, filled, color, size = 12, gap = 5) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = i < filled ? color : 'rgba(80, 112, 118, 0.6)';
    c.fillRect(x + i * (size + gap), y, size, size);
  }
}

// A keyboard key cap followed by its action, for control hints that read at a glance.
export function drawKeyHint(c, key, action, x, y, size = 16) {
  setFont(c, size, 800);
  const kw = Math.max(size * 1.5, c.measureText(key).width + 12);
  c.fillStyle = 'rgba(143, 230, 214, 0.16)';
  roundRectPath(c, x, y - size - 1, kw, size + 8, 4);
  c.fill();
  c.strokeStyle = 'rgba(143, 230, 214, 0.55)';
  c.lineWidth = 1;
  roundRectPath(c, x + 0.5, y - size - 0.5, kw - 1, size + 7, 4);
  c.stroke();
  c.fillStyle = PALETTE.teal;
  c.textAlign = 'center';
  c.fillText(key, x + kw / 2, y + 1);
  c.textAlign = 'left';
  setFont(c, size, 700);
  c.fillStyle = PALETTE.ink;
  c.fillText(action, x + kw + 7, y + 1);
  return kw + 7 + c.measureText(action).width;
}

// Lay out a row of key hints and return the total width used.
export function drawKeyHintRow(c, hints, x, y, size = 16, gap = 22) {
  let cursor = x;
  for (const [key, action] of hints) cursor += drawKeyHint(c, key, action, cursor, y, size) + gap;
  return cursor - x;
}

export function drawSparkle(c, x, y, r, alpha, color = '#fff2c8') {
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
  c.restore();
}

// Ring gauge for completion percentages on the journal and ending screens.
export function drawRingGauge(c, x, y, r, value, color, width = 10) {
  c.lineWidth = width;
  c.strokeStyle = 'rgba(70, 104, 110, 0.55)';
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, Math.min(1, value)));
  c.stroke();
  c.lineCap = 'butt';
}

export function formatDay(days) {
  return String(Math.floor(days) + 1).padStart(2, '0');
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}
