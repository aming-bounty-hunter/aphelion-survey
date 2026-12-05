// Star-lit systems, orbit paths, scanner returns, contacts and the Lantern in flight.
import { random } from "./universe.js";
import { drawPlanet } from "./render-planets.js";
import { placeLabels } from "./label-layout.js";
const rand = random(49591),
  stars = Array.from(
    { length: 360 },
    () => ({
      x: rand() * 1280,
      y: rand() * 800,
      r: rand() * 1.7 + .3,
      a: rand() * .7 + .2,
    }),
  ),
  rocks = Array.from(
    { length: 70 },
    () => ({ a: rand() * 6.283, r: 160 + rand() * 55, size: 2 + rand() * 6 }),
  );
export function background(c, s) {
  const bg = c.createLinearGradient(0, 0, 1280, 800);
  bg.addColorStop(0, "#080e20");
  bg.addColorStop(.5, "#102b39");
  bg.addColorStop(1, "#171025");
  c.fillStyle = bg;
  c.fillRect(0, 0, 1280, 800);
  for (
    const [x, y, r, col] of [[700, 250, 520, "rgba(39,143,151,.22)"], [
      250,
      650,
      470,
      "rgba(93,64,139,.22)",
    ], [1050, 620, 440, "rgba(184,91,86,.14)"]]
  ) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(0, 0, 1280, 800);
  }
  if (s.systems[s.system].type === "storm") {
    const g = c.createRadialGradient(850, 250, 5, 850, 250, 500);
    g.addColorStop(0, "rgba(207,98,94,.24)");
    g.addColorStop(1, "transparent");
    c.fillStyle = g;
    c.fillRect(0, 75, 1280, 725);
  }
  for (const a of stars) {
    const x = (a.x - s.camera.x * .025 + 12800) % 1280,
      y = (a.y - s.camera.y * .025 + 8000) % 800;
    c.fillStyle = `rgba(218,238,235,${a.a})`;
    c.fillRect(x, y, a.r, a.r);
  }
}
function drawStar(c, x, y, z, id, time) {
  const colors = [["#fff1bf", "255,183,99"], ["#ffe3d0", "244,111,91"], [
      "#f6f9ff",
      "175,210,255",
    ], ["#e3f5ff", "112,181,255"]][id % 4],
    r = 37 * z;
  const glow = c.createRadialGradient(x, y, 0, x, y, 240 * z);
  glow.addColorStop(0, colors[0]);
  glow.addColorStop(.14, `rgba(${colors[1]},.8)`);
  glow.addColorStop(.34, `rgba(${colors[1]},.2)`);
  glow.addColorStop(1, `rgba(${colors[1]},0)`);
  c.fillStyle = glow;
  c.beginPath();
  c.arc(x, y, 240 * z, 0, 7);
  c.fill();
  c.fillStyle = colors[0];
  c.shadowColor = colors[0];
  c.shadowBlur = 25 * z;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = `rgba(${colors[1]},.35)`;
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(x, y, r * (1.3 + i * .25) + Math.sin(time + i) * 2, 0, 7);
    c.stroke();
  }
  c.strokeStyle = `rgba(${colors[1]},.28)`;
  c.beginPath();
  c.moveTo(x - 150 * z, y);
  c.lineTo(x + 150 * z, y);
  c.moveTo(x, y - 100 * z);
  c.lineTo(x, y + 100 * z);
  c.stroke();
}
function drawWreck(c, x, y, z) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.rotate(-.4);
  c.strokeStyle = "#e4be86";
  c.fillStyle = "#665c57";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-24, -8);
  c.lineTo(3, -11);
  c.lineTo(23, 0);
  c.lineTo(4, 9);
  c.lineTo(-25, 6);
  c.closePath();
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-8, -10);
  c.lineTo(-14, -23);
  c.lineTo(2, -11);
  c.moveTo(-9, 8);
  c.lineTo(-16, 20);
  c.lineTo(4, 9);
  c.stroke();
  c.restore();
}
function drawContact(c, p, x, y, z) {
  if (p.type === "wreck") drawWreck(c, x, y, z);
  else if (p.type === "anomaly") {
    c.save();
    c.translate(x, y);
    c.rotate(.5);
    c.strokeStyle = "#d2a6ff";
    c.shadowColor = "#b38cff";
    c.shadowBlur = 15;
    for (let i = 0; i < 3; i++) {
      const r = (12 + i * 5) * z;
      c.strokeRect(-r, -r, r * 2, r * 2);
    }
    c.restore();
  } else {
    c.strokeStyle = "#e7c292";
    c.beginPath();
    c.arc(x, y, 11 * z, 0, 7);
    c.stroke();
  }
}
export function drawSpace(c, s) {
  background(c, s);
  const z = s.zoom || 1,
    ox = 485 - s.camera.x * z,
    oy = 430 - s.camera.y * z,
    sys = s.systems[s.system],
    sx = (x) => x * z + ox,
    sy = (y) => y * z + oy;
  const labels = [], obstacles = [];
  if (s.message && s.message.time > 0) {
    obstacles.push({ x: 300, y: 675, w: 610, h: 70 });
  }
  if (s.surveyCardTime > 0 && s.target?.level >= 2) {
    obstacles.push({ x: 273, y: 90, w: 410, h: 288 });
  }
  c.save();
  c.beginPath();
  c.rect(0, 75, 1280, 687);
  c.clip();
  const sunX = sx(-320), sunY = sy(-260);
  drawStar(c, sunX, sunY, z, s.system, s.elapsed);
  if (sys.type === "gravity") {
    const gx = sx(400), gy = sy(-260);
    const lens = c.createRadialGradient(gx, gy, 8 * z, gx, gy, 120 * z);
    lens.addColorStop(0, "rgba(0,0,0,1)");
    lens.addColorStop(.3, "rgba(1,5,14,.98)");
    lens.addColorStop(.36, "rgba(255,194,120,.9)");
    lens.addColorStop(.47, "rgba(112,175,222,.28)");
    lens.addColorStop(1, "rgba(76,120,175,0)");
    c.fillStyle = lens;
    c.beginPath();
    c.arc(gx, gy, 120 * z, 0, 7);
    c.fill();
    c.strokeStyle = "rgba(227,210,180,.8)";
    c.beginPath();
    c.ellipse(gx, gy, 85 * z, 20 * z, -.2, 0, 7);
    c.stroke();
  }
  c.strokeStyle = "rgba(145,206,209,.19)";
  c.lineWidth = 1;
  for (const r of [235, 360, 490, 620]) {
    c.beginPath();
    c.ellipse(sunX, sunY, r * 1.5 * z, r * .72 * z, -.22, 0, 7);
    c.stroke();
  }
  const belt = sys.contacts[2];
  for (const a of rocks) {
    const x = sx(belt.x + Math.cos(a.a) * a.r * 1.2),
      y = sy(belt.y + Math.sin(a.a) * a.r * .32);
    c.fillStyle = "rgba(190,171,153,.65)";
    c.beginPath();
    c.ellipse(x, y, a.size * z, a.size * .65 * z, a.a, 0, 7);
    c.fill();
  }
  for (const p of sys.planets) {
    const x = sx(p.x), y = sy(p.y), r = p.r * z;
    drawPlanet(c, p, x, y, z);
    obstacles.push({
      x: x - r - 5,
      y: y - r - 5,
      w: 2 * r + 10,
      h: 2 * r + 10,
    });
    if (p.id === 0) {
      const a = .5 + s.elapsed * .08;
      c.fillStyle = "#b7c9c5";
      c.beginPath();
      c.arc(
        x + Math.cos(a) * (r + 35 * z),
        y + Math.sin(a) * (r + 35 * z) * .5,
        6 * z,
        0,
        7,
      );
      c.fill();
    }
    if (p.level) {
      labels.push({
        x,
        y,
        radius: r,
        title: p.name,
        sub: `${p.type} / ${["", "PING", "SURVEY", "DEEP"][p.level]}`,
      });
    }
  }
  for (const p of sys.contacts) {
    const x = sx(p.x), y = sy(p.y);
    drawContact(c, p, x, y, z);
    obstacles.push({ x: x - 24 * z, y: y - 24 * z, w: 48 * z, h: 48 * z });
    if (p.revealed) {
      labels.push({
        x,
        y,
        radius: 25 * z,
        title: p.name,
        sub: p.used ? "EXHAUSTED" : p.type + " / CONTACT",
        color: p.type === "anomaly" ? "#dec8ff" : "#ffda9c",
      });
    }
  }
  for (const p of s.particles) {
    c.fillStyle = `rgba(255,${Math.floor(145 + p.life * 90)},94,${
      Math.min(1, p.life)
    })`;
    c.beginPath();
    c.arc(sx(p.x), sy(p.y), (2 + p.life * 3) * z, 0, 7);
    c.fill();
  }
  const x = sx(s.ship.x), y = sy(s.ship.y);
  if (s.ring > 0) {
    c.strokeStyle = `rgba(119,255,230,${Math.max(0, 1 - s.ring / 700) * .75})`;
    c.lineWidth = 3;
    c.shadowColor = "#73f4db";
    c.shadowBlur = 16;
    c.beginPath();
    c.arc(x, y, s.ring * z, 0, 7);
    c.stroke();
    c.shadowBlur = 0;
  }
  if (s.target) {
    const tx = sx(s.target.x), ty = sy(s.target.y);
    c.strokeStyle = "rgba(255,211,142,.6)";
    c.setLineDash([5, 7]);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(tx, ty);
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.arc(tx, ty, ((s.target.r || 20) + 14) * z, 0, 7);
    c.stroke();
  }
  c.strokeStyle = "#9de3e0";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + s.ship.vx * .45 * z, y + s.ship.vy * .45 * z);
  c.stroke();
  c.save();
  c.translate(x, y);
  c.rotate(s.ship.angle);
  c.scale(z, z);
  if (s.ship.thrust) {
    const flame = c.createLinearGradient(-12, 0, -90, 0);
    flame.addColorStop(0, "#fff6c7");
    flame.addColorStop(.35, "#ffac62");
    flame.addColorStop(1, "transparent");
    c.fillStyle = flame;
    c.beginPath();
    c.moveTo(-15, -9);
    c.lineTo(-88 - Math.sin(s.elapsed * 31) * 8, 0);
    c.lineTo(-15, 9);
    c.fill();
  }
  c.shadowColor = "#8dece1";
  c.shadowBlur = 15;
  c.fillStyle = "#e8f4e5";
  c.beginPath();
  c.moveTo(29, 0);
  c.lineTo(-15, -16);
  c.lineTo(-8, -5);
  c.lineTo(-23, 0);
  c.lineTo(-8, 5);
  c.lineTo(-15, 16);
  c.closePath();
  c.fill();
  c.shadowBlur = 0;
  c.fillStyle = "#477f83";
  c.beginPath();
  c.moveTo(12, 0);
  c.lineTo(-7, -4);
  c.lineTo(-7, 4);
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(155,232,218,.6)";
  c.beginPath();
  c.arc(x, y, 35 * z, 0, 7);
  c.stroke();
  obstacles.push({ x: x - 48 * z, y: y - 48 * z, w: 96 * z, h: 96 * z });
  labels.unshift({
    x,
    y,
    radius: 40 * z,
    title: "LANTERN",
    sub: s.autopilot ? "AUTOPILOT ACTIVE" : "SURVEY VESSEL",
  });
  s.labelBoxes = placeLabels(c, labels, obstacles);
  s.bodyBoxes = obstacles;
  c.restore();
}
