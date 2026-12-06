"""The JSON-safe view of the running expedition that the playtest and screenshot tools read, and how they open it."""
import time
from pathlib import Path

STATE_JS = '''() => {
  const { world: s, frames } = window.surveyWorld();
  const pick = (keys) => Object.fromEntries(keys.map((k) => [k, s[k]]));
  return {
    ...pick(['mode', 'seed', 'system', 'fuel', 'maxFuel', 'hull', 'data', 'cargo', 'fragments', 'days', 'jumps', 'zoom',
      'autopilot', 'crewEvent', 'originFixed', 'log', 'vault', 'flare', 'hotspots']),
    labelBoxes: (s.labelBoxes || []).map(({ x, y, w, h }) => ({ x, y, w, h })),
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


SCENES_JS = (Path(__file__).with_name('scenes.js')).read_text()


def wait_ready(page, seconds=10):
    """The game starts once its fonts load; wait in real time for its hooks (works under a fake page clock)."""
    deadline = time.time() + seconds
    while not page.evaluate('() => Boolean(window.surveyWorld)'):
        assert time.time() < deadline, 'game never became ready'
        time.sleep(0.05)


def open_game(page, url):
    """Load the game; for a ?shot= query, inject tools/scenes.js to play the staged voyage through the real rules."""
    page.goto(url, wait_until='load')
    wait_ready(page)
    if 'shot=' in url:
        page.add_script_tag(content=SCENES_JS, type='module')
        page.wait_for_function('() => window.shotStaged === true', timeout=60000)
        # Worlds are painted one every other frame; give every portrait time to finish before a capture.
        page.wait_for_timeout(1500)
