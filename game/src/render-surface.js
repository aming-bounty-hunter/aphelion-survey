// Painterly alien horizons, survey sites, rover instruments and surface discovery cards.
import { random } from "./universe.js";
function text(c, t, x, y, size = 16, color = "#e9f6ef", weight = 700) {
  c.font = `${weight} ${size}px system-ui`;
  c.fillStyle = color;
  c.fillText(t, x, y);
}
function panel(c, x, y, w, h) {
  c.fillStyle = "rgba(5,20,30,.91)";
  c.fillRect(x, y, w, h);
  c.strokeStyle = "rgba(160,222,211,.44)";
  c.strokeRect(x + .5, y + .5, w - 1, h - 1);
}
function mountainLayer(
  c,
  palette,
  seed,
  camera,
  base,
  amplitude,
  step,
  parallax,
  color,
) {
  const r = random(Math.floor(seed) + step),
    peaks = Array.from({ length: 90 }, () => r());
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 800);
  c.lineTo(0, base);
  const offset = ((camera * parallax) % step + step) % step,
    index = Math.floor(camera * parallax / step);
  for (let i = -1; i < Math.ceil(1280 / step) + 2; i++) {
    const n = peaks[((i + index) % peaks.length + peaks.length) % peaks.length];
    c.lineTo(i * step - offset, base - n * amplitude);
  }
  c.lineTo(1280, 800);
  c.closePath();
  c.fill();
}
function drawSky(c, s, camera) {
  const p = s.surface.palette, g = c.createLinearGradient(0, 0, 0, 700);
  g.addColorStop(0, p.sky[0]);
  g.addColorStop(.55, p.sky[1]);
  g.addColorStop(1, p.sky[2]);
  c.fillStyle = g;
  c.fillRect(0, 0, 1280, 800);
  const px = 900 - camera * .025,
    py = 222,
    rg = c.createRadialGradient(px, py, 80, px, py, 350);
  rg.addColorStop(0, "rgba(255,232,184,.34)");
  rg.addColorStop(1, "rgba(255,223,172,0)");
  c.fillStyle = rg;
  c.fillRect(px - 350, py - 350, 700, 700);
  c.save();
  c.beginPath();
  c.arc(px, py, 145, 0, Math.PI * 2);
  c.clip();
  const disk = c.createLinearGradient(px - 140, py - 140, px + 130, py + 140);
  disk.addColorStop(0, "#fff1ca");
  disk.addColorStop(.5, "#e3b994");
  disk.addColorStop(1, "#8c6a74");
  c.fillStyle = disk;
  c.fillRect(px - 150, py - 150, 300, 300);
  c.strokeStyle = "rgba(108,91,101,.18)";
  c.lineWidth = 9;
  for (let i = 0; i < 6; i++) {
    c.beginPath();
    c.ellipse(px, py - 100 + i * 39, 155, 16, -.13, 0, 7);
    c.stroke();
  }
  c.restore();
  c.save();
  c.translate(px, py);
  c.rotate(-.18);
  c.strokeStyle = "rgba(255,224,195,.3)";
  c.lineWidth = 9;
  c.beginPath();
  c.ellipse(0, 0, 225, 43, 0, Math.PI * .04, Math.PI * .94);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, 0, 239, 49, 0, Math.PI * .04, Math.PI * .94);
  c.stroke();
  c.restore();
  c.strokeStyle = "rgba(255,236,202,.55)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(px, py, 145, 3.7, 5.7);
  c.stroke();
  const r = random(Math.floor(s.surface.seed));
  for (let i = 0; i < 60; i++) {
    const x = r() * 1280, y = r() * 260;
    c.fillStyle = `rgba(255,255,235,${.2 + r() * .5})`;
    c.fillRect(x, y, 1.5, 1.5);
  }
  // Long atmospheric streaks and distant haze give the horizon depth.
  c.strokeStyle = "rgba(255,230,196,.13)";
  c.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const yy = 315 + i * 13;
    c.beginPath();
    c.moveTo((i * 113) % 500, yy);
    c.bezierCurveTo(400, yy - 8, 800, yy + 8, 1280, yy - 2);
    c.stroke();
  }
  mountainLayer(c, p, s.surface.seed, camera, 520, 145, 175, .08, p.far);
  c.strokeStyle = "rgba(241,216,188,.19)";
  c.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const xx = ((i * 163 - camera * .08) % 1500 + 1500) % 1500 - 100;
    c.beginPath();
    c.moveTo(xx, 478);
    c.lineTo(xx + 50, 425 + (i % 3) * 14);
    c.lineTo(xx + 75, 468);
    c.stroke();
  }
  mountainLayer(c, p, s.surface.seed + 15, camera, 595, 145, 125, .22, p.mid);
  if (s.surface.planet.type === "ocean") {
    const water = c.createLinearGradient(0, 560, 0, 625);
    water.addColorStop(0, "rgba(160,210,198,.62)");
    water.addColorStop(1, "rgba(47,106,110,.3)");
    c.fillStyle = water;
    c.fillRect(0, 572, 1280, 55);
    c.strokeStyle = "rgba(241,224,192,.23)";
    for (let i = 0; i < 9; i++) {
      const y = 579 + i * 5;
      c.beginPath();
      c.moveTo((i * 173) % 350, y);
      c.lineTo(1280 - (i * 93) % 320, y);
      c.stroke();
    }
  }
  c.fillStyle = p.ground;
  c.beginPath();
  c.moveTo(0, 615);
  for (let x = 0; x <= 1280; x += 20) {
    c.lineTo(
      x,
      615 + Math.sin((x + camera) * .006) * 13 +
        Math.sin((x + camera) * .017) * 4,
    );
  }
  c.lineTo(1280, 800);
  c.lineTo(0, 800);
  c.fill();
  c.strokeStyle = "rgba(255,220,182,.14)";
  c.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    c.beginPath();
    const yy = 635 + i * 25;
    c.moveTo(0, yy + Math.sin(camera * .003 + i) * 9);
    c.bezierCurveTo(380, yy - 18, 850, yy + 23, 1280, yy - 5);
    c.stroke();
  }
  const gravel = random(Math.floor(s.surface.seed) + 99);
  for (let i = 0; i < 150; i++) {
    const wx = gravel() * 2200,
      gy = 635 + gravel() * 155,
      scale = .5 + (gy - 635) / 90,
      x = ((wx - camera) % 2200 + 2200) % 2200 - 150;
    if (x > 1280) continue;
    c.fillStyle = i % 3 ? "rgba(228,207,174,.18)" : "rgba(8,27,35,.3)";
    c.beginPath();
    c.ellipse(
      x,
      gy,
      scale * (2 + gravel() * 4),
      scale * (1 + gravel() * 2),
      0,
      0,
      7,
    );
    c.fill();
  }
  if (s.surface.planet.type === "desert") {
    c.strokeStyle = "rgba(255,211,171,.25)";
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(0, 660 + i * 23);
      c.quadraticCurveTo(640, 620 + i * 25, 1280, 665 + i * 19);
      c.stroke();
    }
  }
  if (s.surface.planet.type === "ice") {
    c.strokeStyle = "rgba(193,244,237,.6)";
    c.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const x = ((i * 127 - camera * .65) % 1600 + 1600) % 1600 - 100;
      c.beginPath();
      c.moveTo(x, 595);
      c.lineTo(x + 12, 545 - i % 3 * 13);
      c.lineTo(x + 22, 595);
      c.stroke();
    }
  }
  if (s.surface.planet.type === "lava") {
    c.strokeStyle = "#ff8c54";
    c.lineWidth = 4;
    c.shadowColor = "#ff762c";
    c.shadowBlur = 15;
    c.beginPath();
    c.moveTo(0, 720);
    c.bezierCurveTo(250, 675, 400, 765, 700, 705);
    c.bezierCurveTo(970, 660, 1110, 735, 1280, 690);
    c.stroke();
    c.shadowBlur = 0;
  }
}
function drawLander(c, x, y) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = "#e9d4b2";
  c.lineWidth = 3;
  c.fillStyle = "#566b6a";
  c.beginPath();
  c.moveTo(-38, -18);
  c.lineTo(-27, -57);
  c.lineTo(25, -57);
  c.lineTo(38, -18);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#a5dcd0";
  c.fillRect(-20, -48, 38, 14);
  c.beginPath();
  c.moveTo(-29, -18);
  c.lineTo(-53, 0);
  c.lineTo(-68, 0);
  c.moveTo(29, -18);
  c.lineTo(53, 0);
  c.lineTo(68, 0);
  c.stroke();
  c.fillStyle = "#d7c9a9";
  c.fillRect(-46, -8, 92, 7);
  c.restore();
}
function drawSite(c, site, x, y, accent) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = site.sampled ? "#81908b" : accent;
  c.fillStyle = site.sampled ? "#566862" : accent;
  c.lineWidth = 3;
  if (site.type === "vein") {
    for (let i = 0; i < 5; i++) {
      const xx = (i - 2) * 13, h = 24 + (i % 3) * 15;
      c.beginPath();
      c.moveTo(xx - 6, 0);
      c.lineTo(xx - 4, -h * .6);
      c.lineTo(xx, -h);
      c.lineTo(xx + 7, -h * .55);
      c.lineTo(xx + 7, 0);
      c.closePath();
      c.globalAlpha = .8;
      c.fill();
      c.globalAlpha = 1;
      c.stroke();
    }
  } else if (site.type === "ruin") {
    c.strokeRect(-30, -65, 60, 65);
    c.beginPath();
    c.moveTo(-42, 0);
    c.lineTo(-42, -40);
    c.lineTo(-30, -49);
    c.moveTo(42, 0);
    c.lineTo(42, -40);
    c.lineTo(30, -49);
    c.moveTo(0, -65);
    c.lineTo(0, 0);
    c.stroke();
  } else if (site.type === "fossil") {
    c.beginPath();
    for (let i = 0; i < 100; i++) {
      const a = i * .17, r = i * .34;
      c.lineTo(Math.cos(a) * r, -20 + Math.sin(a) * r * .65);
    }
    c.stroke();
  } else if (site.type === "probe") {
    c.rotate(-.3);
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
  } else {
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -65);
    c.moveTo(-18, -62);
    c.lineTo(18, -62);
    c.lineTo(0, -85);
    c.closePath();
    c.stroke();
  }
  if (!site.sampled) {
    c.globalAlpha = .3;
    c.beginPath();
    c.arc(0, -50, 36 + Math.sin(x * .01) * 3, 0, 7);
    c.stroke();
  }
  c.restore();
}
function drawRover(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(1,10,15,.35)";
  c.beginPath();
  c.ellipse(0, 4, 64, 10, 0, 0, 7);
  c.fill();
  c.fillStyle = "#182d36";
  for (const dx of [-38, -13, 19, 43]) {
    c.beginPath();
    c.arc(dx, 0, 12, 0, 7);
    c.fill();
    c.strokeStyle = "#a4bfba";
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.arc(dx, 0, 4, 0, 7);
    c.fillStyle = "#c7ddd2";
    c.fill();
    c.fillStyle = "#182d36";
  }
  c.fillStyle = "#d8cfac";
  c.strokeStyle = "#eff6dc";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(-52, -13);
  c.lineTo(-43, -33);
  c.lineTo(-5, -36);
  c.lineTo(9, -54);
  c.lineTo(36, -52);
  c.lineTo(49, -27);
  c.lineTo(55, -13);
  c.closePath();
  c.fill();
  c.stroke();
  c.fillStyle = "#4d9195";
  c.beginPath();
  c.moveTo(5, -36);
  c.lineTo(14, -49);
  c.lineTo(32, -47);
  c.lineTo(39, -36);
  c.closePath();
  c.fill();
  c.strokeStyle = "#d7ecdf";
  c.beginPath();
  c.moveTo(-28, -34);
  c.lineTo(-28, -60);
  c.lineTo(-17, -68);
  c.stroke();
  c.fillStyle = "#f4d39c";
  c.beginPath();
  c.arc(-17, -68, 4, 0, 7);
  c.fill();
  c.restore();
}
export function drawSurface(c, s) {
  const rover = s.rover, camera = rover.x - 440, ground = 616;
  drawSky(c, s, camera);
  const landerX = -camera;
  drawLander(c, landerX, ground + 5);
  if (landerX > 0 && landerX < 1280) {
    text(c, "LANDER", landerX - 35, ground - 84, 15, "#e9e2c8");
    text(c, "HOLD E TO LIFT OFF", landerX - 85, ground - 65, 12, "#b3ddd3");
  }
  for (const site of s.surface.sites) {
    const x = site.x - camera;
    if (x < -100 || x > 1380) continue;
    drawSite(c, site, x, ground + 3, s.surface.palette.accent);
    text(
      c,
      site.name,
      x - 55,
      ground - 105,
      15,
      site.sampled ? "#a6b4ad" : "#fff1d7",
    );
    text(
      c,
      site.sampled ? "SAMPLED" : "SURFACE SITE",
      x - 48,
      ground - 85,
      12,
      "#c0dfd4",
    );
  }
  drawRover(c, 440, ground + 4, s);
  if (s.surfaceSpark && s.surfaceSpark.time > 0) {
    const age = 2 - s.surfaceSpark.time, x = s.surfaceSpark.x - camera;
    for (let i = 0; i < 24; i++) {
      const a = i * 2.399, dist = 14 + age * (25 + (i % 5) * 8);
      c.fillStyle = `rgba(255,232,173,${Math.max(0, 1 - age / 2)})`;
      c.beginPath();
      c.arc(
        x + Math.cos(a) * dist,
        ground - 30 + Math.sin(a) * dist - age * 24,
        1.5 + (i % 3),
        0,
        7,
      );
      c.fill();
    }
  }
  if (rover.progress > 0) {
    c.strokeStyle = "#90ead6";
    c.lineWidth = 5;
    c.beginPath();
    c.arc(
      440,
      ground - 39,
      62,
      -Math.PI / 2,
      -Math.PI / 2 + Math.PI * 2 * Math.min(1, rover.progress / 1.5),
    );
    c.stroke();
  }
  c.fillStyle = "rgba(3,17,27,.92)";
  c.fillRect(0, 0, 1280, 73);
  text(c, "✦  APHELION  /  SURFACE EXPEDITION", 25, 43, 20, "#eaf8f1", 800);
  text(
    c,
    s.surface.planet.name.toUpperCase() + "  /  " +
      s.surface.planet.type.toUpperCase(),
    560,
    43,
    19,
    "#f1d1a3",
    800,
  );
  text(c, `DAY ${Math.floor(s.days) + 1} / 60`, 990, 43, 18, "#eaf8f1");
  text(c, `${s.data} DATA`, 1130, 43, 18, "#97e6d6");
  panel(c, 20, 92, 249, 128);
  text(c, "ROVER BATTERY", 35, 121, 15, "#a1d9d0");
  text(c, `${Math.ceil(rover.battery)}%`, 35, 155, 28, "#f5f7e7", 800);
  c.fillStyle = "#3c6263";
  c.fillRect(35, 169, 215, 8);
  c.fillStyle = "#9de8d5";
  c.fillRect(35, 169, 215 * rover.battery / 100, 8);
  text(
    c,
    `${s.surface.palette.hazard.toUpperCase()}  /  HULL ${Math.ceil(s.hull)}%`,
    35,
    204,
    12,
    "#eacb9e",
  );
  panel(c, 20, 232, 249, 105);
  text(c, "EXPEDITION", 35, 258, 15, "#9ee0d4");
  text(
    c,
    `${
      s.surface.sites.filter((a) => a.sampled).length
    } / ${s.surface.sites.length} SITES SAMPLED`,
    35,
    286,
    18,
    "#f1f6e9",
  );
  text(c, "Return to lander for ascent", 35, 313, 13, "#b7d1c9");
  panel(c, 990, 92, 270, 238);
  text(c, "SURFACE LOG", 1007, 120, 18, "#f3f7e9");
  text(c, "FIELD NOTES  /  LATEST FINDS", 1007, 141, 11, "#90ded0");
  let y = 171;
  for (
    const e of s.log.filter((e) => e.kind === "SURFACE" || e.kind === "HAZARD")
      .slice(0, 3)
  ) {
    text(c, e.title.slice(0, 23), 1007, y, 15, "#f2f5e8");
    text(c, e.detail.slice(0, 29), 1007, y + 19, 12, "#a8c5bf", 500);
    y += 56;
  }
  if (s.event && s.event.time > 0) {
    panel(c, 330, 96, 610, 145);
    text(c, "✦  SURFACE DISCOVERY", 354, 126, 15, "#a4ead8");
    text(c, s.event.title, 354, 163, 27, "#fff3dc", 800);
    text(c, s.event.detail.slice(0, 58), 354, 190, 15, "#d6e5dc", 500);
    text(c, s.event.reward, 354, 220, 15, "#f2ca91", 800);
  }
  panel(c, 293, 681, 694, 56);
  const nearby = rover.site
    ? `HOLD E  /  SAMPLE ${rover.site.name}`
    : Math.abs(rover.x) < 85
    ? "HOLD E  /  RETURN TO ORBIT"
    : "DRIVE TO A MARKED SITE  /  HOLD E TO SAMPLE";
  text(c, nearby, 315, 716, 16, "#ecf5e8", 800);
  c.fillStyle = "rgba(3,17,27,.92)";
  c.fillRect(0, 762, 1280, 38);
  text(
    c,
    "A / D DRIVE     HOLD E SAMPLE OR LIFT OFF     MOUSE CLICK A SITE TO DRIVE",
    25,
    786,
    13,
    "#dcebe5",
  );
  text(
    c,
    `${Math.ceil(s.fuel)} FUEL  /  ${s.cargo} MINERALS`,
    1010,
    786,
    13,
    "#a0e0d3",
  );
}
