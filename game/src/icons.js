// The drawn icon set (20 px grid, one stroke weight, round caps) and the crew medallions.
import { TAU, INK } from './draw-kit.js';

// Each icon draws inside a -10..10 box with the current stroke; `dot` marks are the only fills.
const ICONS = {
  fuel: (c) => {
    c.moveTo(0, -9);
    c.bezierCurveTo(4, -3, 7, 0, 7, 3);
    c.arc(0, 3, 7, 0, Math.PI);
    c.bezierCurveTo(-7, 0, -4, -3, 0, -9);
    c.moveTo(-3, 4);
    c.lineTo(3, 4);
  },
  hull: (c) => poly(c, [0, -9, 8, -6, 7, 3, 0, 9, -7, 3, -8, -6], true),
  data: (c) => {
    poly(c, [0, -9, 8, -2, 0, 9, -8, -2], true);
    poly(c, [-8, -2, 8, -2]);
    poly(c, [-3, -2, 0, 9, 3, -2]);
  },
  day: (c) => {
    c.arc(0, 4, 6, Math.PI, TAU);
    poly(c, [-9, 4, 9, 4]);
    poly(c, [0, -9, 0, -5]);
    poly(c, [-7, -5, -5, -3]);
    poly(c, [7, -5, 5, -3]);
  },
  signal: (c) => {
    dot(c, -6, 6, 2);
    c.moveTo(-6, -1);
    c.arc(-6, 6, 7, -Math.PI / 2, 0);
    c.moveTo(-6, -7);
    c.arc(-6, 6, 13, -Math.PI / 2, 0);
  },
  scan: (c) => {
    c.arc(0, 0, 8, 0, TAU);
    poly(c, [0, 0, 6, -6]);
    dot(c, 0, 0, 1.6);
  },
  crew: (c) => {
    c.arc(0, -4, 4, 0, TAU);
    c.moveTo(-8, 9);
    c.bezierCurveTo(-8, 2, 8, 2, 8, 9);
  },
  world: (c) => {
    c.arc(0, 0, 6, 0, TAU);
    c.moveTo(9.5, -2.5);
    c.ellipse(0, 0, 10, 3.5, -0.35, 0, TAU);
  },
  life: (c) => {
    poly(c, [0, 9, 0, -2]);
    c.moveTo(0, 2);
    c.bezierCurveTo(-8, 2, -8, -6, -6, -8);
    c.bezierCurveTo(-1, -7, 0, -2, 0, 2);
    c.moveTo(0, -1);
    c.bezierCurveTo(6, -1, 8, -6, 7, -8);
    c.bezierCurveTo(3, -8, 0, -5, 0, -1);
  },
  relic: (c) => {
    c.moveTo(-7, 9);
    c.lineTo(-7, -2);
    c.arc(0, -2, 7, Math.PI, TAU);
    c.lineTo(7, 9);
    c.moveTo(-3, 9);
    c.lineTo(-3, 0);
    c.arc(0, 0, 3, Math.PI, TAU);
    c.lineTo(3, 9);
  },
  phenomenon: (c) => {
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.42;
      const r = 1 + i * 0.22;
      if (i) c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else c.moveTo(1, 0);
    }
  },
  hazard: (c) => {
    poly(c, [0, -9, 9, 8, -9, 8], true);
    poly(c, [0, -3, 0, 2]);
    dot(c, 0, 5, 1.4);
  },
  wreck: (c) => {
    poly(c, [-9, 2, -3, -4, 1, 0, 9, -6]);
    poly(c, [-6, 7, 0, 2, 3, 5, 8, 1]);
  },
  anomaly: (c) => {
    poly(c, [0, -9, 9, 0, 0, 9, -9, 0], true);
    poly(c, [-5, -5, 5, -5, 5, 5, -5, 5], true);
  },
  station: (c) => {
    c.arc(0, 0, 8, 0, TAU);
    poly(c, [0, -5, 0, 5]);
    poly(c, [-5, 0, 5, 0]);
  },
  belt: (c) => {
    dot(c, -6, 4, 2.6);
    dot(c, 0, -1, 1.8);
    dot(c, 6, -5, 2.2);
    c.moveTo(-9, 8);
    c.quadraticCurveTo(0, 2, 9, -9);
  },
  route: (c) => {
    c.moveTo(-9, 6);
    c.quadraticCurveTo(-2, -8, 8, -2);
    poly(c, [3, -6, 8, -2, 3, 2]);
  },
  journal: (c) => {
    poly(c, [0, -6, -9, -8, -9, 7, 0, 9, 9, 7, 9, -8, 0, -6, 0, 9]);
  },
  key: (c) => {
    c.arc(-4, 0, 5, 0, TAU);
    poly(c, [1, 0, 9, 0, 9, 4]);
    poly(c, [5, 0, 5, 3]);
  },
  storm: (c) => poly(c, [2, -9, -5, 1, 0, 1, -2, 9, 6, -2, 1, -2, 2, -9], true),
  nebula: (c) => {
    c.arc(-3, 1, 5, Math.PI * 0.6, Math.PI * 1.9);
    c.arc(3, -1, 5, Math.PI * 1.2, Math.PI * 0.4);
    c.arc(1, 5, 4, 0, Math.PI);
  },
  comet: (c) => {
    c.arc(5, -5, 3.5, 0, TAU);
    poly(c, [2, -2, -9, 9]);
    poly(c, [5, -1, -5, 9]);
    poly(c, [1, -6, -9, 4]);
  },
  gravity: (c) => {
    c.arc(0, 0, 3, 0, TAU);
    c.moveTo(9, 0);
    c.ellipse(0, 0, 9, 5, 0, 0, TAU);
  },
  origin: (c) => {
    poly(c, [0, -10, 2, -2, 10, 0, 2, 2, 0, 10, -2, 2, -10, 0, -2, -2], true);
  },
};

function poly(c, p, close = false) {
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  if (close) c.closePath();
}

const fills = [];

function dot(c, x, y, r) {
  fills.push([x, y, r]);
}

export function drawIcon(c, name, x, y, size = 20, color = INK.bone, weight = 2) {
  const icon = ICONS[name] || ICONS.signal;
  c.save();
  c.translate(x, y);
  c.scale(size / 20, size / 20);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = weight;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  fills.length = 0;
  icon(c);
  c.stroke();
  for (const [dx, dy, r] of fills) {
    c.beginPath();
    c.arc(dx, dy, r, 0, TAU);
    c.fill();
  }
  c.restore();
}

// System types and journal categories each have one icon.
export const TYPE_ICONS = {
  anchorage: 'station', belt: 'belt', ruins: 'relic', nebula: 'nebula', storm: 'storm', gravity: 'gravity',
  derelict: 'wreck', comet: 'comet', origin: 'origin',
};

// A crew medallion: an inked bust with the crewmate's hair shape, ringed by a morale arc.
export function drawCrewMedallion(c, member, x, y, r, online = true, paper = false) {
  const look = member.look;
  c.save();
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = paper ? '#d9cdb2' : INK.raised;
  c.fill();
  c.clip();
  c.fillStyle = look.suit;
  c.beginPath();
  c.ellipse(x, y + r * 0.98, r * 0.86, r * 0.55, 0, 0, TAU);
  c.fill();
  c.fillStyle = look.skin;
  c.beginPath();
  c.ellipse(x, y - r * 0.08, r * 0.36, r * 0.44, 0, 0, TAU);
  c.fill();
  c.fillStyle = look.hair;
  c.beginPath();
  HAIR[member.id](c, x, y, r);
  c.fill();
  c.restore();
  const ring = online ? (paper ? INK.sepia : INK.bone) : paper ? INK.stamp : INK.signal;
  c.strokeStyle = paper ? 'rgba(43, 34, 25, 0.25)' : 'rgba(239, 230, 208, 0.18)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(x, y, r + 4, 0, TAU);
  c.stroke();
  c.strokeStyle = ring;
  c.beginPath();
  c.arc(x, y, r + 4, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, member.morale / 100));
  c.stroke();
}

const HAIR = {
  pilot: (c, x, y, r) => c.ellipse(x, y - r * 0.4, r * 0.38, r * 0.2, 0, Math.PI, TAU),
  engineer: (c, x, y, r) => {
    c.ellipse(x, y - r * 0.36, r * 0.42, r * 0.26, 0, Math.PI, TAU);
    c.moveTo(x + r * 0.5, y - r * 0.5);
    c.arc(x + r * 0.36, y - r * 0.55, r * 0.16, 0, TAU);
  },
  xeno: (c, x, y, r) => {
    c.ellipse(x, y - r * 0.3, r * 0.44, r * 0.3, 0, Math.PI, TAU);
    c.rect(x - r * 0.44, y - r * 0.32, r * 0.14, r * 0.6);
    c.rect(x + r * 0.3, y - r * 0.32, r * 0.14, r * 0.6);
  },
  medic: (c, x, y, r) => c.ellipse(x, y - r * 0.32, r * 0.48, r * 0.34, 0, Math.PI * 0.9, Math.PI * 2.1),
};
