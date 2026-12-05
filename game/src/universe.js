// Seeded branching systems, local contacts and the geography of the Aphelion Reach.
export function random(seed) {
  let n = seed >>> 0;
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
}
const names = [
  "Cinderwake",
  "Brass Shoal",
  "Morrow Drift",
  "Glass Meridian",
  "Ashen Coil",
  "The Veil",
  "Pilgrim Reef",
  "Hollow Crown",
  "Sable Current",
  "Orison Deep",
  "Lacuna",
  "Shiver Gate",
  "Pale Archive",
  "The Far Choir",
  "Vesper Verge",
  "Signal Origin",
];
const types = [
  "anchorage",
  "belt",
  "ruins",
  "nebula",
  "storm",
  "gravity",
  "derelict",
  "ruins",
  "belt",
  "nebula",
  "anchorage",
  "storm",
  "ruins",
  "derelict",
  "comet",
  "origin",
];
const worldNames = [
  "Nacre",
  "Kestrel",
  "Serein",
  "Morrow",
  "Vesper",
  "Ione",
  "Tarn",
  "Ember",
  "Orison",
  "Lyra",
  "Pale",
  "Cairn",
  "Dross",
  "Lilt",
  "Choir",
  "Fathom",
];
export const descriptions = {
  ocean: "A living ocean hides a repeating pulse.",
  rock: "Ancient mineral seams catch the scanner light.",
  ice: "Subsurface ice can be refined into fuel.",
  gas: "Storm bands carry rare isotopes.",
  desert: "Glass dunes preserve a forgotten transmission.",
  lava: "A hot crust hides a lattice of rare metals.",
  ruin: "A signal older than the stars answers back.",
};
export function createUniverse(seed) {
  const rnd = random(seed), systems = [];
  // Four lanes of four; a guaranteed spine plus seeded diagonal shortcuts.
  for (let col = 0; col < 4; col++) {
    for (let row = 0; row < 4; row++) {
      const id = col * 4 + row,
        x = 165 + col * 292 + (rnd() - .5) * 35,
        y = 215 + row * 125 + (rnd() - .5) * 20;
      const palette = ["ocean", "desert", "ice", "gas", "lava", "rock", "ruin"];
      const primary = id === 15
        ? "ruin"
        : palette[id === 0 ? 0 : (id + Math.floor(rnd() * 7)) % 7];
      const planets = [{
        id: 0,
        name: worldNames[id],
        type: primary,
        x: 180,
        y: -100,
        r: 106,
        level: 0,
        sampled: false,
      }, {
        id: 1,
        name: worldNames[(id + 3) % 16],
        type: id === 0 ? "gas" : palette[Math.floor(rnd() * 7)],
        x: -75,
        y: -235,
        r: 74,
        level: 0,
        sampled: false,
      }, {
        id: 2,
        name: worldNames[(id + 7) % 16],
        type: id === 0 ? "ice" : palette[Math.floor(rnd() * 7)],
        x: 370,
        y: 145,
        r: 44,
        level: 0,
        sampled: false,
      }, {
        id: 3,
        name: worldNames[(id + 10) % 16],
        type: id === 0 ? "lava" : palette[Math.floor(rnd() * 7)],
        x: -210,
        y: 190,
        r: 51,
        level: 0,
        sampled: false,
      }];
      const wreckNames = [
        "Drifting Reliquary",
        "Lost Prospector",
        "Silent Convoy",
        "Broken Wayfarer",
      ];
      const foldNames = [
        "Whispering Fold",
        "Violet Aperture",
        "Echo Knot",
        "Penumbral Rift",
      ];
      const contacts = [{
        id: "wreck",
        name: wreckNames[id % 4],
        type: "wreck",
        x: -80,
        y: 75,
        revealed: false,
        used: false,
      }, {
        id: "anomaly",
        name: foldNames[id % 4],
        type: "anomaly",
        x: 95,
        y: 190,
        revealed: false,
        used: false,
      }, {
        id: "belt",
        name: "Ravel Belt",
        type: "belt",
        x: 65,
        y: -280,
        revealed: false,
        used: false,
      }];
      if (id > 0) {
        for (const p of planets) {
          p.x += Math.round((rnd() - .5) * 75);
          p.y += Math.round((rnd() - .5) * 55);
        }
        contacts[0].x += Math.round((rnd() - .5) * 25);
        contacts[0].y += Math.round((rnd() - .5) * 25);
        contacts[1].x += Math.round((rnd() - .5) * 50);
        contacts[1].y += Math.round((rnd() - .5) * 50);
      }
      systems.push({
        id,
        name: names[id],
        type: types[id],
        x,
        y,
        visited: id === 0,
        known: id === 0 ? 2 : 0,
        planets,
        contacts,
        fragment: [2, 5, 8, 12, 14].includes(id),
        edges: [],
      });
    }
  }
  function edge(a, b) {
    if (systems[a].edges.some((e) => e.to === b)) return;
    const cost = 12 + Math.floor(rnd() * 9),
      days = 2 + Math.floor(rnd() * 2),
      danger = [systems[a].type, systems[b].type].some((t) =>
        ["storm", "belt", "derelict"].includes(t)
      );
    systems[a].edges.push({ to: b, cost, days, danger });
    systems[b].edges.push({ to: a, cost, days, danger });
  }
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      const id = c * 4 + r;
      if (r < 3) edge(id, id + 1);
      if (c < 3) {
        edge(id, id + 4);
        if (r < 3 && rnd() > .35) edge(id, id + 5);
        if (r > 0 && rnd() > .55) edge(id, id + 3);
      }
    }
  }
  for (const e of systems[0].edges) systems[e.to].known = 1;
  return systems;
}
