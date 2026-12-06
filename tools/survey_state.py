"""The JSON-safe view of the running expedition that the playtest and screenshot tools read."""

STATE_JS = '''() => {
  const { world: s, frames } = window.surveyWorld();
  const pick = (keys) => Object.fromEntries(keys.map((k) => [k, s[k]]));
  return {
    ...pick(['mode', 'seed', 'system', 'fuel', 'maxFuel', 'hull', 'data', 'cargo', 'fragments', 'days', 'jumps', 'zoom',
      'autopilot', 'crewEvent', 'originFixed', 'log', 'vault', 'flare', 'hotspots', 'labelBoxes']),
    frames,
    ship: { ...s.ship },
    camera: { ...s.camera },
    target: s.target ? s.target.name : null,
    bearings: s.bearings.length,
    rover: s.rover && { x: s.rover.x, battery: s.rover.battery, samples: s.rover.samples, drone: s.rover.drone },
    surface: s.surface && { planet: s.surface.planet.name, sites: s.surface.sites },
    crew: s.crew.map((m) => ({ id: m.id, morale: m.morale })),
    contracts: { offers: s.contracts.offers, active: s.contracts.active.map((c) => c.id),
      done: s.contracts.done.map((c) => c.id) },
    journal: s.journal.entries.map((e) => ({ key: e.key, category: e.category, title: e.title })),
    systems: s.systems.map((sys) => ({ ...sys,
      planets: sys.planets.map((p) => ({ id: p.id, name: p.name, x: p.x, y: p.y, r: p.r, level: p.level })) })),
  };
}'''
