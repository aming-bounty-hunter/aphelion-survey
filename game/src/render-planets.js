// Cached procedural planet portraits with oceans, bands, relief and atmospheric light.
const cache = new Map();
const palettes = {
  ocean: [[13, 55, 72], [35, 145, 143], [196, 205, 160]],
  ice: [[29, 65, 96], [118, 182, 190], [216, 236, 222]],
  rock: [[49, 49, 54], [133, 125, 109], [193, 177, 139]],
  desert: [[88, 47, 38], [193, 112, 74], [234, 182, 119]],
  gas: [[68, 46, 68], [170, 109, 113], [231, 188, 152]],
  lava: [[54, 30, 43], [137, 57, 46], [255, 139, 59]],
  ruin: [[33, 49, 77], [93, 130, 137], [214, 193, 133]],
};
function hash(x, y) {
  const a = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return a - Math.floor(a);
}
function valueNoise(x, y) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    fx = x - ix,
    fy = y - iy,
    u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u,
    b = hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u;
  return (a * (1 - v) + b * v) * 2 - 1;
}
function noise(x, y) {
  return valueNoise(x, y) + .5 * valueNoise(x * 2.1 + 9, y * 2.1 - 3) +
    .25 * valueNoise(x * 4.3 - 7, y * 4.3 + 5);
}
export function planetSprite(type) {
  if (cache.has(type)) return cache.get(type);
  const c = document.createElement("canvas");
  c.width = c.height = 420;
  const x = c.getContext("2d"),
    img = x.createImageData(420, 420),
    pal = palettes[type] || palettes.rock;
  for (let j = 0; j < 420; j++) {
    for (let i = 0; i < 420; i++) {
      const nx = (i - 210) / 180, ny = (j - 210) / 180, d = nx * nx + ny * ny;
      if (d > 1) continue;
      const z = Math.sqrt(1 - d),
        longitude = Math.atan2(nx, z),
        latitude = Math.asin(ny),
        n = noise(longitude * 2.1, latitude * 2.1) +
          .45 * noise(longitude * 5, latitude * 5);
      let t;
      if (type === "gas") {
        t = .5 + .32 * Math.sin(latitude * 24 + n * 1.2) +
          .12 * Math.sin(latitude * 61 + n);
      } else if (type === "ocean") {
        t = n > .04
          ? .68 + Math.min(.25, n * .25)
          : .12 + Math.max(0, n + .6) * .35;
      } else if (type === "ice") t = .52 + n * .17 + Math.abs(ny) * .18;
      else if (type === "lava") t = n > .6 ? .95 : .18 + Math.abs(n) * .2;
      else t = .45 + n * .18;
      t = Math.max(0, Math.min(.999, t));
      const a = t < .5 ? pal[0] : pal[1],
        b = t < .5 ? pal[1] : pal[2],
        mix = (t % .5) * 2;
      const light = Math.max(
        .2,
        Math.min(1.15, .34 + (-nx * .55 - ny * .48 + z * .8) * .72),
      );
      const idx = (j * 420 + i) * 4;
      for (let k = 0; k < 3; k++) {
        img.data[idx + k] = (a[k] * (1 - mix) + b[k] * mix) * light;
      }
      img.data[idx + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  const shade = x.createRadialGradient(165, 145, 35, 210, 210, 185);
  shade.addColorStop(0, "rgba(255,255,240,.08)");
  shade.addColorStop(.68, "rgba(0,10,20,0)");
  shade.addColorStop(1, "rgba(0,8,20,.55)");
  x.fillStyle = shade;
  x.beginPath();
  x.arc(210, 210, 180, 0, Math.PI * 2);
  x.fill();
  cache.set(type, c);
  return c;
}
export function drawPlanet(ctx, p, x, y, scale = 1) {
  const r = p.r * scale;
  ctx.save();
  ctx.translate(x, y);
  if (p.type === "gas" || p.type === "ruin") {
    ctx.save();
    ctx.rotate(-.28);
    ctx.strokeStyle = "rgba(214,184,154,.28)";
    ctx.lineWidth = r * .17;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * .34, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const glow = ctx.createRadialGradient(0, 0, r * .8, 0, 0, r * 1.3);
  glow.addColorStop(0, "rgba(103,224,221,.22)");
  glow.addColorStop(1, "rgba(82,172,203,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.drawImage(
    planetSprite(p.type),
    -r * 1.167,
    -r * 1.167,
    r * 2.334,
    r * 2.334,
  );
  ctx.strokeStyle = "rgba(168,247,235,.48)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 3.6, 5.65);
  ctx.stroke();
  if (p.type === "gas" || p.type === "ruin") {
    ctx.save();
    ctx.rotate(-.28);
    ctx.strokeStyle = "rgba(226,194,164,.42)";
    ctx.lineWidth = r * .12;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.55, r * .34, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
