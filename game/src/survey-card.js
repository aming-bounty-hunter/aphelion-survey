// Planetary readings from a survey scan, and the survey plate that lists them under the system name.
import { random } from './universe.js';
import { INK, drawText, drawLabel, withHalo, edgeShade, drawTickGauge, line } from './draw-kit.js';

const AIR = {
  ocean: 'Nitrogen, water', desert: 'Carbon dioxide', ice: 'Nitrogen, methane', lava: 'Sulphur dioxide',
  rock: 'Trace argon', gas: 'Hydrogen, helium', ruin: 'Oxygen, nitrogen',
};

export function planetReadings(s, p) {
  const r = random(s.seed * 821 + s.system * 41 + p.id * 313 + 17);
  const base = { lava: 260, ice: -130, desert: 35 }[p.type] ?? -25;
  return {
    radius: Math.round(2400 + r() * 6800),
    gravity: (0.35 + r() * 1.45).toFixed(2),
    temperature: Math.round(base + r() * 70),
    life: p.type === 'ocean' ? 'Microbial traces' : p.type === 'ruin' ? 'Indirect signs' : 'None',
    atmosphere: AIR[p.type],
    minerals: 0.35 + r() * 0.6,
    volatiles: 0.2 + r() * 0.75,
    anomaly: p.type === 'ruin' || (s.system + p.id) % 3 === 0,
  };
}

export function drawSurveyCard(c, s, p) {
  if (!p || p.level < 2) return;
  const v = planetReadings(s, p);
  c.save();
  c.globalAlpha = Math.min(1, s.surveyCardTime, (12 - s.surveyCardTime) * 3);
  edgeShade(c, 0, 140, 400, 250, 'left', 0.65);
  const rows = [['Radius', `${v.radius.toLocaleString('en')} km`], ['Gravity', `${v.gravity} g`], ['Air', v.atmosphere],
    ['Surface', `${v.temperature} °C`], ['Life', v.life]];
  withHalo(c, () => {
    drawLabel(c, 'Survey return', 40, 170, INK.ash);
    drawText(c, p.name, 40, 204, 34, INK.bone, 'italic');
    rows.forEach(([label, value], i) => {
      drawText(c, label, 40, 234 + i * 22, 16, INK.ash);
      drawText(c, value, 140, 234 + i * 22, 16, label === 'Life' && v.life !== 'None' ? INK.signal : INK.bone);
    });
    drawText(c, 'Minerals', 40, 360, 16, INK.ash);
    drawText(c, 'Ices', 210, 360, 16, INK.ash);
  });
  drawTickGauge(c, 40, 380, 140, v.minerals, INK.bone, 14);
  drawTickGauge(c, 210, 380, 140, v.volatiles, INK.bone, 14);
  line(c, 40, 214, 340, 214, 'rgba(239, 230, 208, 0.3)');
  c.restore();
}
