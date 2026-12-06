// Survey-plate drawing kit: the palette, two typefaces, inked text, tick gauges, stamps, plate marks and paper.

export const TAU = Math.PI * 2;

// Bone ink on night, night ink on bone paper, and one vermilion signal for what matters.
export const INK = {
  deep: '#070910', night: '#0c101b', raised: '#161c2c', bone: '#efe6d0', ash: '#a39f92', smoke: '#62656f',
  signal: '#ff6a3d', paper: '#ebe1c9', sepia: '#2b2219', umber: '#6f604c', stamp: '#cf3f26', atlas: '#17305a',
};

const SERIF = '"Instrument Serif", Georgia, serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

// Faces: 'mono' measures things, 'serif' and 'italic' name them.
export function setFont(c, size, face = 'mono') {
  c.font = face === 'mono' ? `600 ${size}px ${MONO}` : `${face === 'italic' ? 'italic ' : ''}${size}px ${SERIF}`;
}

export function drawText(c, text, x, y, size = 16, color = INK.bone, face = 'mono', align = 'left') {
  setFont(c, size, face);
  c.textAlign = align;
  c.fillStyle = color;
  c.fillText(text, x, y);
  c.textAlign = 'left';
  return c.measureText(text).width;
}

// One- or two-word captions: tracked uppercase mono.
export function drawLabel(c, text, x, y, color = INK.ash, align = 'left', size = 16) {
  c.letterSpacing = '2px';
  const w = drawText(c, String(text).toUpperCase(), x, y, size, color, 'mono', align);
  c.letterSpacing = '0px';
  return w;
}

export function fitText(c, text, maxWidth) {
  if (c.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 2 && c.measureText(cut + '…').width > maxWidth) cut = cut.slice(0, -1);
  return cut.trimEnd() + '…';
}

export function drawFitted(c, text, x, y, maxWidth, size = 16, color = INK.bone, face = 'mono', align = 'left') {
  setFont(c, size, face);
  return drawText(c, fitText(c, String(text), maxWidth), x, y, size, color, face, align);
}

export function drawWrapped(c, text, x, y, maxWidth, lineHeight, size = 16, color = INK.ash, face = 'mono', maxLines = 6) {
  setFont(c, size, face);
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
  c.fillStyle = color;
  lines.forEach((l, i) => c.fillText(l, x, y + i * lineHeight));
  return lines.length;
}

// Ink laid over the world gets a soft night halo instead of a box.
export function withHalo(c, draw, blur = 7, color = 'rgba(7, 9, 16, 0.95)') {
  c.save();
  c.shadowColor = color;
  c.shadowBlur = blur;
  draw();
  c.restore();
}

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

export function strokeShape(c, points, color, width = 1, close = true, dash = null) {
  tracePath(c, points, close);
  c.strokeStyle = color;
  c.lineWidth = width;
  if (dash) c.setLineDash(dash);
  c.stroke();
  if (dash) c.setLineDash([]);
}

export function line(c, x1, y1, x2, y2, color = INK.bone, width = 1, dash = null) {
  strokeShape(c, [x1, y1, x2, y2], color, width, false, dash);
}

export function fillCircle(c, x, y, r, color) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.fill();
}

export function strokeCircle(c, x, y, r, color, width = 1, dash = null) {
  c.strokeStyle = color;
  c.lineWidth = width;
  if (dash) c.setLineDash(dash);
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, TAU);
  c.stroke();
  if (dash) c.setLineDash([]);
}

export function drawGlow(c, x, y, r, inner, outer = 'rgba(0, 0, 0, 0)', start = 0) {
  const g = c.createRadialGradient(x, y, start, x, y, r);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  fillCircle(c, x, y, r, g);
}

export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

export function formatDay(days) {
  return String(Math.floor(days) + 1).padStart(2, '0');
}

// A vernier rule: minor ticks, a major every fifth, the filled span inked and a pointer at the value.
export function drawTickGauge(c, x, y, w, value, color = INK.bone, ticks = 24) {
  const v = clamp01(value);
  line(c, x, y, x + w, y, INK.smoke, 1);
  for (let i = 0; i <= ticks; i++) {
    const tx = x + (w * i) / ticks;
    const lit = i / ticks <= v + 0.001;
    line(c, tx, y, tx, y - (i % 6 === 0 ? 9 : 5), lit ? color : INK.smoke, lit ? 2 : 1);
  }
  fillShape(c, [x + w * v, y + 2, x + w * v - 5, y + 9, x + w * v + 5, y + 9], color);
}

// An instrument: tracked label, a big mono figure, its unit, and a tick gauge under it.
export function drawInstrument(c, label, value, unit, x, y, gauge, color = INK.bone, width = 150) {
  drawLabel(c, label, x, y - 38, INK.ash);
  const w = drawText(c, value, x, y, 32, color);
  if (unit) drawText(c, unit, x + w + 6, y, 16, INK.ash);
  if (gauge != null) drawTickGauge(c, x, y + 16, width, gauge, color);
}

// A rubber stamp: double rule, tracked capitals, a slight tilt; `slam` (0..1) scales it in on arrival.
export function drawStamp(c, text, x, y, color = INK.signal, angle = -0.07, size = 16, slam = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const k = 1 + (1 - easeOut(slam)) * 0.6;
  c.scale(k, k);
  c.globalAlpha *= clamp01(slam * 3) * 0.92;
  c.letterSpacing = '3px';
  setFont(c, size);
  const w = c.measureText(text).width + 18;
  const h = size + 14;
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.strokeRect(-w / 2, -h / 2, w, h);
  c.lineWidth = 1;
  c.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
  c.fillStyle = color;
  c.textAlign = 'center';
  c.fillText(text, 1.5, size * 0.36);
  c.restore();
  return w;
}

// A key cap followed by its action; returns the width used.
export function drawKey(c, key, action, x, y, color = INK.bone, cap = INK.ash) {
  setFont(c, 16);
  const kw = Math.max(26, c.measureText(key).width + 14);
  c.strokeStyle = cap;
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(x + 0.5, y - 17.5, kw, 24, 3);
  c.stroke();
  drawText(c, key, x + kw / 2, y, 16, color, 'mono', 'center');
  const aw = action ? drawText(c, action, x + kw + 8, y, 16, cap) : 0;
  return kw + (action ? 8 + aw : 0);
}

export function drawKeyRow(c, pairs, x, y, color = INK.bone, cap = INK.ash, gap = 26) {
  let cursor = x;
  for (const [key, action] of pairs) cursor += drawKey(c, key, action, cursor, y, color, cap) + gap;
  return cursor - x - gap;
}

// Registration cross with a ring, as printed in the corners of a survey plate.
export function drawRegistration(c, x, y, color = INK.smoke, r = 7) {
  strokeCircle(c, x, y, r, color, 1);
  line(c, x - r - 5, y, x + r + 5, y, color, 1);
  line(c, x, y - r - 5, x, y + r + 5, color, 1);
}

export function drawPlateMarks(c, caption, color = INK.smoke, ink = INK.ash) {
  for (const [x, y] of [[20, 20], [1260, 20], [20, 780], [1260, 780]]) drawRegistration(c, x, y, color);
  if (caption) drawLabel(c, caption, 1240, 26, ink, 'right');
}

// Darkens the frame edges so ink stays legible over a bright world.
export function drawVignette(c, strength = 0.75) {
  const g = c.createRadialGradient(640, 400, 260, 640, 400, 860);
  g.addColorStop(0, 'rgba(7, 9, 16, 0)');
  g.addColorStop(1, `rgba(7, 9, 16, ${strength})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 800);
}

export function edgeShade(c, x, y, w, h, toward, alpha = 0.8) {
  const g = toward === 'left' ? c.createLinearGradient(x + w, 0, x, 0) : toward === 'right' ? c.createLinearGradient(x, 0, x + w, 0)
    : toward === 'up' ? c.createLinearGradient(0, y + h, 0, y) : c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(7, 9, 16, 0)');
  g.addColorStop(1, `rgba(7, 9, 16, ${alpha})`);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
}

// Seeded grain for paper and atlas plates, painted once per size and tone.
const papers = new Map();

export function paperSheet(w, h, tone = 'paper') {
  const key = `${w}x${h}-${tone}`;
  if (papers.has(key)) return papers.get(key);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  const [base, grain] = tone === 'atlas' ? [[23, 48, 90], 9] : [[235, 225, 201], 11];
  const img = g.createImageData(w, h);
  let n = 90210 + w * 7 + h;
  for (let i = 0; i < w * h; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const d = ((n >>> 24) / 255 - 0.5) * grain;
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = base[k] + d;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const fibre = tone === 'atlas' ? 'rgba(200, 220, 255, 0.05)' : 'rgba(110, 90, 60, 0.07)';
  for (let i = 0; i < w * h / 900; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    const x = (n >>> 8) % w;
    const y = (n >>> 4) % h;
    line(g, x, y, x + ((n >>> 20) % 24) - 12, y + ((n >>> 14) % 9) - 4, fibre, 1);
  }
  const edge = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  edge.addColorStop(0, 'rgba(60, 40, 20, 0)');
  edge.addColorStop(1, tone === 'atlas' ? 'rgba(4, 10, 24, 0.55)' : 'rgba(120, 90, 50, 0.28)');
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);
  papers.set(key, canvas);
  return canvas;
}

// A sheet of paper laid on the scene with a soft drop shadow.
export function drawPaper(c, x, y, w, h, angle = 0) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate(angle);
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 28;
  c.shadowOffsetY = 10;
  c.drawImage(paperSheet(w, h), -w / 2, -h / 2);
  c.restore();
}
