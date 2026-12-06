// Shared canvas primitives (text, panels, gauges, shapes, glows) and the instrument palette.

export const TAU = Math.PI * 2;

export const PALETTE = {
  ink: '#eaf7f2', teal: '#8fe6d6', muted: '#a3c2c3', dim: '#6f8f93', gold: '#f4cb8e', amber: '#ffb565',
  violet: '#d8bcff', red: '#ff8f7d', green: '#9ff0b4', panel: 'rgba(5, 19, 30, 0.86)',
  line: 'rgba(143, 214, 206, 0.32)',
};

// One colour language for log, journal and chart entries.
export const KIND_COLORS = {
  MISSION: '#f4cb8e', SCAN: '#8fe6d6', DISCOVERY: '#9ff0b4', SALVAGE: '#f4cb8e', RESOURCE: '#c8d8a8',
  HAZARD: '#ff8f7d', ANOMALY: '#d8bcff', FRAGMENT: '#ffd98a', ROUTE: '#9fd2ff', STATION: '#8fe6d6',
  SURFACE: '#ffc98f', CREW: '#ffb8d0', CONTRACT: '#ffe08a', RELIC: '#e9d29a',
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

// Clip a string with an ellipsis so it fits the width at the current font.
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

export function drawWrapped(c, text, x, y, maxWidth, lineHeight, size = 16, color = PALETTE.muted, weight = 500, maxLines = 6) {
  setFont(c, size, weight);
  c.fillStyle = color;
  const lines = [];
  let line = '';
  for (const word of String(text).split(/\s+/)) {
    const next = line ? line + ' ' + word : word;
    if (c.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) lines.splice(maxLines - 1, lines.length, fitText(c, lines[maxLines - 1] + '…', maxWidth));
  lines.forEach((l, i) => c.fillText(l, x, y + i * lineHeight));
  return lines.length;
}

export function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

// Dark glass instrument panel with corner brackets and an optional coloured header rule.
export function drawPanel(c, x, y, w, h, accent = null, fill = PALETTE.panel) {
  c.fillStyle = fill;
  roundRectPath(c, x, y, w, h, 6);
  c.fill();
  c.strokeStyle = PALETTE.line;
  c.lineWidth = 1;
  c.stroke();
  strokeShape(c, [x + 1, y + 12, x + 1, y + 1, x + 12, y + 1], accent || 'rgba(160, 236, 222, 0.7)', 2, false);
  strokeShape(c, [x + w - 12, y + h - 1, x + w - 1, y + h - 1, x + w - 1, y + h - 12], accent || 'rgba(160, 236, 222, 0.7)', 2, false);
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
}

export function drawPips(c, x, y, count, filled, color, size = 12, gap = 5) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = i < filled ? color : 'rgba(80, 112, 118, 0.6)';
    c.fillRect(x + i * (size + gap), y, size, size);
  }
}

// A keyboard key cap followed by its action; returns the width used.
export function drawKeyHint(c, key, action, x, y, size = 16) {
  setFont(c, size, 800);
  const kw = Math.max(size * 1.5, c.measureText(key).width + 12);
  c.fillStyle = 'rgba(143, 230, 214, 0.16)';
  roundRectPath(c, x, y - size - 1, kw, size + 8, 4);
  c.fill();
  c.strokeStyle = 'rgba(143, 230, 214, 0.55)';
  c.stroke();
  drawText(c, key, x + kw / 2, y + 1, size, PALETTE.teal, 800, 'center');
  drawText(c, action, x + kw + 7, y + 1, size, PALETTE.ink, 700);
  return kw + 7 + c.measureText(action).width;
}

export function drawKeyHintRow(c, hints, x, y, size = 16, gap = 22) {
  let cursor = x;
  for (const [key, action] of hints) cursor += drawKeyHint(c, key, action, cursor, y, size) + gap;
}

export function drawSparkle(c, x, y, r, alpha, color = '#fff2c8') {
  c.globalAlpha = Math.max(0, Math.min(1, alpha));
  fillShape(c, [x, y - r, x + r * 0.25, y - r * 0.25, x + r, y, x + r * 0.25, y + r * 0.25, x, y + r,
    x - r * 0.25, y + r * 0.25, x - r, y, x - r * 0.25, y - r * 0.25], color);
  c.globalAlpha = 1;
}

export function drawRingGauge(c, x, y, r, value, color, width = 10) {
  strokeCircle(c, x, y, r, 'rgba(70, 104, 110, 0.55)', width);
  c.strokeStyle = color;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, Math.min(1, value)));
  c.stroke();
  c.lineCap = 'butt';
}

export function fillCircle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
}

export function strokeCircle(c, x, y, r, color, width = 1) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.stroke();
}

// Shapes are flat [x0, y0, x1, y1, ...] lists so sprites read as outlines rather than call chains.
export function tracePath(c, points, close = true) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  if (close) c.closePath();
}

export function fillShape(c, points, color) {
  tracePath(c, points);
  c.fillStyle = color;
  c.fill();
}

export function strokeShape(c, points, color, width = 1, close = true) {
  tracePath(c, points, close);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

// Soft radial light: used for star coronas, beacon glows and anomaly halos.
export function drawGlow(c, x, y, r, inner, outer = 'rgba(0, 0, 0, 0)', start = 0) {
  const g = c.createRadialGradient(x, y, start, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  fillCircle(c, x, y, r, g);
}

export function formatDay(days) {
  return String(Math.floor(days) + 1).padStart(2, '0');
}

export function paintRect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

// The top instrument strip: a two-line title, then labelled figures (x, label, value, colour).
export function drawFigureBar(c, title, subtitle, figures) {
  paintRect(c, 0, 0, 1280, 64, 'rgba(3, 14, 24, 0.95)');
  paintRect(c, 0, 63, 1280, 1, 'rgba(143, 214, 206, 0.35)');
  drawText(c, '✦', 18, 42, 26, PALETTE.teal, 800);
  drawText(c, title, 50, 32, 21, PALETTE.ink, 850);
  drawText(c, subtitle, 51, 52, 15, PALETTE.teal, 800);
  for (const [x, label, value, color] of figures) {
    drawText(c, label, x, 24, 16, PALETTE.muted, 700);
    drawText(c, value, x, 52, 23, color, 850);
  }
}

// A log panel: newest entries first, each with a coloured day/kind tag, a title and a detail line.
export function drawLogPanel(c, entries, x, y, h, title, accent) {
  drawPanel(c, x, y, 262, h, accent);
  drawText(c, title, x + 16, y + 30, 20, PALETTE.ink, 850);
  entries.forEach((entry, i) => {
    const row = y + 64 + i * 82;
    const color = KIND_COLORS[entry.kind] || PALETTE.teal;
    paintRect(c, x + 16, row - 12, 4, 58, color);
    drawText(c, `DAY ${String(entry.day).padStart(2, '0')}  ·  ${entry.kind}`, x + 28, row, 16, color, 800);
    drawFittedText(c, entry.title, x + 28, row + 22, 220, 18, PALETTE.ink, 800);
    drawFittedText(c, entry.detail, x + 28, row + 43, 220, 16, PALETTE.muted, 500);
  });
}

export function drawHintBar(c, hints) {
  paintRect(c, 0, 762, 1280, 38, 'rgba(3, 14, 24, 0.95)');
  drawKeyHintRow(c, hints, 16, 789, 16, 20);
}
