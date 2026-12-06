"""Play complete and careless expeditions with real keyboard and mouse input in headless Chrome.

Usage: python3 tools/playtest.py [--port 8123] [--seeds 1,2,3]
Each winning run exercises the title screen, scans, salvage, the station (upgrade + contracts by key and
click), the journal, a landing with drone, sampling and ascent, an anomaly choice, crew dilemmas, a solar
flare, branching jumps, fragment triangulation and the final signal. A careless run must strand.
"""
import argparse
from statistics import median
from playwright.sync_api import sync_playwright
from survey_state import STATE_JS, wait_ready

ROUTE = (1, 2, 1, 5, 4, 8, 12, 13, 14, 15)


SNAP_DIR = None


class Pilot:
    def __init__(self, page):
        self.page = page
        self.events = {'crew_events': 0, 'flares': 0}

    def snap(self, name):
        """Save a review capture of the current screen when --snap is given (never the entry's screenshots)."""
        if SNAP_DIR:
            self.page.screenshot(path=f'{SNAP_DIR}/{self.state()["seed"]}-{name}.jpg', type='jpeg', quality=80)

    def advance(self, ms):
        self.page.clock.run_for(ms)

    def key(self, k):
        self.page.keyboard.press(k)

    def hold(self, k, ms):
        self.page.keyboard.down(k)
        self.advance(ms)
        self.page.keyboard.up(k)

    def state(self):
        return self.page.evaluate(STATE_JS)

    def screen_of(self, x, y):
        return self.page.evaluate(f'window.surveyScreenOf({x}, {y})')

    def click_hotspot(self, action, arg=None, clicks=1):
        st = self.state()
        spot = next(h for h in st['hotspots'] if h['action'] == action and (arg is None or h.get('arg') == arg))
        x, y = spot['x'] + spot['w'] / 2, spot['y'] + spot['h'] / 2
        if clicks == 2:
            self.page.mouse.dblclick(x, y, delay=60)
        else:
            self.page.mouse.click(x, y)

    def scan(self):
        self.key('Space')
        self.advance(1100)

    def settle_crew_event(self, choice='1'):
        if self.state()['mode'] == 'crew':
            self.events['crew_events'] += 1
            self.snap(f'crew-{self.events["crew_events"]}')
            if self.events['crew_events'] % 2:
                self.key(choice)
            else:
                self.click_hotspot('crewChoice', 2)
            assert self.state()['mode'] == 'flight', self.state()['mode']

    def jump(self, destination):
        self.key('m')
        assert self.state()['mode'] == 'map'
        node = self.state()['systems'][destination]
        self.page.mouse.click(node['x'], node['y'])
        self.key('Enter')
        self.advance(100)
        st = self.state()
        assert st['system'] == destination, (destination, st['mode'], st['fuel'], st['log'][:2])
        self.settle_crew_event()

    def autopilot_to(self, x, y, wait_ms=10000):
        pos = self.screen_of(x, y)
        self.page.mouse.dblclick(pos['x'], pos['y'], delay=60)
        st = self.state()
        assert st['target'] and st['autopilot'], st['target']
        self.advance(wait_ms)

    def salvage_and_refine(self):
        self.scan()
        self.key('e')
        assert any(e['kind'] == 'SALVAGE' for e in self.state()['log'][:3]), self.state()['log'][:3]
        self.key('c')
        self.key('c')


def play_winning_run(page, seed):
    pilot = Pilot(page)
    pilot.advance(300)
    assert pilot.state()['mode'] == 'title'
    pilot.snap('title')
    pilot.key('Enter')
    pilot.advance(600)
    pilot.snap('tutorial')
    assert pilot.state()['mode'] == 'flight'
    pilot.scan()
    pilot.key('e')
    st = pilot.state()
    assert st['cargo'] == 10 and st['vault']['known'], (st['cargo'], st['vault'])
    pilot.hold('w', 300)
    pilot.hold('s', 900)
    # Station: drive upgrade by key, contracts by key and by mouse click.
    pilot.key('f')
    assert pilot.state()['mode'] == 'station'
    pilot.snap('station')
    pilot.key('4')
    st = pilot.state()
    assert any('Efficient drive' in e['title'] for e in st['log'])
    offers = st['contracts']['offers']['0']
    route = set(ROUTE)
    picks = [i for i, o in enumerate(offers) if o['kind'] in ('survey', 'recover') and o['system'] in route]
    picks += [i for i, o in enumerate(offers) if o['kind'] == 'sample']
    first = picks[0] if picks else 0
    pilot.key(['8', '9', '0'][first])
    second = next(i for i in range(3) if i != first)
    pilot.click_hotspot('contract', second)
    st = pilot.state()
    assert len(st['contracts']['active']) == 2, st['contracts']
    pilot.key('f')
    # Journal opens, tabs move, and it closes back to flight.
    pilot.key('j')
    assert pilot.state()['mode'] == 'journal'
    pilot.key('ArrowRight')
    pilot.click_hotspot('journalTab', 0)
    pilot.key('j')
    assert pilot.state()['mode'] == 'flight'
    pilot.scan()
    pilot.scan()
    assert len(pilot.state()['journal']) >= 4
    # Land on the primary world, fly the drone, sample a site and lift off again.
    world = pilot.state()['systems'][0]['planets'][0]
    pilot.autopilot_to(world['x'], world['y'])
    pilot.hold('e', 1500)
    st = pilot.state()
    assert st['mode'] == 'surface', st['mode']
    pilot.key('q')
    pilot.advance(700)
    pilot.snap('surface-drone')
    assert pilot.state()['rover']['drone']['active']
    sites = [s for s in pilot.state()['surface']['sites'] if not s.get('hidden')]
    wanted = [o['siteType'] for o in offers if o['kind'] == 'sample' and o['id'] in pilot.state()['contracts']['active']]
    target = next((s['x'] for s in sites if s['type'] in wanted), sites[0]['x'])
    page.keyboard.down('d')
    for _ in range(300):
        pilot.advance(100)
        if pilot.state()['rover']['x'] >= target - 20:
            break
    page.keyboard.up('d')
    pilot.advance(500)
    pilot.hold('e', 1800)
    assert len(pilot.state()['rover']['samples']) == 1, pilot.state()['rover']['samples']
    page.keyboard.down('a')
    for _ in range(300):
        pilot.advance(100)
        if pilot.state()['rover']['x'] <= 20:
            break
    page.keyboard.up('a')
    pilot.advance(500)
    pilot.hold('e', 1500)
    st = pilot.state()
    assert st['mode'] == 'flight', st['mode']
    assert any(e['title'] == 'Lab analysis' for e in st['log'][:3]), st['log'][:3]
    # Anomaly choice.
    anomaly = next(c for c in st['systems'][0]['contacts'] if c['type'] == 'anomaly')
    pilot.autopilot_to(anomaly['x'], anomaly['y'], 8000)
    pilot.key('e')
    assert pilot.state()['mode'] == 'anomaly', pilot.state()['mode']
    pilot.snap('anomaly')
    pilot.key('1')
    assert any(e['kind'] == 'ANOMALY' for e in pilot.state()['log'])
    pilot.key('c')
    pilot.key('c')
    contract_systems = {o['system'] for o in offers if o['id'] in pilot.state()['contracts']['active']}
    for dest in ROUTE:
        pilot.jump(dest)
        st = pilot.state()
        node = st['systems'][dest]
        if not node['contacts'][0]['used']:
            pilot.salvage_and_refine()
        if dest == 4:
            assert st['flare'] is not None
            pilot.advance(8000)
            pilot.snap('flare-warning')
            pilot.advance(6000)
            assert any(e['title'] in ('Flare hit the hull', 'Flare weathered') for e in pilot.state()['log'][:4])
            pilot.events['flares'] += 1
        probe = next((c for c in node['contacts'] if c['type'] == 'probe' and not c['used']), None)
        if probe:
            pilot.autopilot_to(probe['x'], probe['y'], 9000)
            pilot.key('e')
        wants_deep = (node['fragment'] and not node.get('fragmentFound')) or dest in contract_systems
        while wants_deep and (pilot.state()['systems'][dest].get('scanLevel') or 0) < 3:
            pilot.scan()
        if node['fragment']:
            assert pilot.state()['systems'][dest].get('fragmentFound'), dest
    st = pilot.state()
    assert st['fragments'] >= 3 and st['originFixed'] and st['bearings'] >= 3, (st['fragments'], st['bearings'])
    assert st['contracts']['done'], st['contracts']
    origin = st['systems'][15]['planets'][0]
    pilot.autopilot_to(origin['x'], origin['y'])
    pilot.key('e')
    st = pilot.state()
    assert st['mode'] == 'win', (st['mode'], st['log'][:3])
    pilot.snap('victory')
    summary = {k: round(st[k], 1) if isinstance(st[k], float) else st[k]
               for k in ('fuel', 'hull', 'fragments', 'days', 'jumps')}
    summary.update(journal=len(st['journal']), contracts=len(st['contracts']['done']), **pilot.events)
    print('WIN', seed, summary)
    pilot.key('j')
    assert pilot.state()['mode'] == 'journal'
    pilot.key('j')
    assert pilot.state()['mode'] == 'win'
    pilot.key('r')
    assert pilot.state()['mode'] == 'flight'
    return pilot


def chart_route(st, start, goal):
    """Breadth-first path over the chart's real jump lanes."""
    previous, queue = {start: None}, [start]
    while queue:
        node = queue.pop(0)
        for edge in st['systems'][node]['edges']:
            if edge['to'] not in previous:
                previous[edge['to']] = node
                queue.append(edge['to'])
    path, node = [], goal
    while node != start:
        path.append(node)
        node = previous[node]
    return path[::-1]


def land_and_sample(pilot, site_type):
    """Survey the primary world, land, drive to a site of the given type, sample it and lift off."""
    page = pilot.page
    while (pilot.state()['systems'][pilot.state()['system']].get('scanLevel') or 0) < 2:
        pilot.scan()
    st = pilot.state()
    world = st['systems'][st['system']]['planets'][0]
    pilot.autopilot_to(world['x'], world['y'])
    pilot.hold('e', 1500)
    assert pilot.state()['mode'] == 'surface', pilot.state()['mode']
    site = next(s for s in pilot.state()['surface']['sites'] if s['type'] == site_type)
    page.keyboard.down('d')
    for _ in range(400):
        pilot.advance(100)
        if pilot.state()['rover']['x'] >= site['x'] - 20:
            break
    page.keyboard.up('d')
    pilot.advance(600)
    pilot.hold('e', 1800)
    pilot.snap('vault-' + site_type)
    page.keyboard.down('a')
    for _ in range(400):
        pilot.advance(100)
        if pilot.state()['rover']['x'] <= 20:
            break
    page.keyboard.up('a')
    pilot.advance(600)
    pilot.hold('e', 1500)
    assert pilot.state()['mode'] == 'flight', pilot.state()['mode']


def play_vault_run(page, seed):
    """Two glyph keys from two systems open the sealed vault, whose lens counts as a fragment."""
    pilot = Pilot(page)
    pilot.key('Enter')
    pilot.scan()
    pilot.key('e')
    pilot.key('c')
    pilot.key('c')
    pilot.key('f')
    pilot.key('4')
    pilot.key('f')
    vault = pilot.state()['vault']
    assert vault['known'], vault
    stops = list(vault['keySystems']) + [vault['system']]
    for stop in stops:
        for hop in chart_route(pilot.state(), pilot.state()['system'], stop):
            pilot.jump(hop)
            if not pilot.state()['systems'][hop]['contacts'][0]['used']:
                pilot.salvage_and_refine()
        land_and_sample(pilot, 'vault' if stop == vault['system'] else 'glyph')
    st = pilot.state()
    assert st['vault']['opened'] and len(st['vault']['keys']) == 2, st['vault']
    assert any(e['title'] == 'The vault opens' for e in st['log']), st['log'][:4]
    assert st['bearings'] >= 1 and st['fragments'] >= 1, (st['bearings'], st['fragments'])
    print('VAULT', seed, {'keys': st['vault']['keySystems'], 'vault': st['vault']['system'], 'fuel': round(st['fuel'], 1),
                          'days': round(st['days'], 1), 'bearings': st['bearings']})


def play_careless_run(pilot, seed):
    while True:
        st = pilot.state()
        destination = 1 if st['system'] == 0 else 0
        edge = next(e for e in st['systems'][st['system']]['edges'] if e['to'] == destination)
        if st['fuel'] < edge['cost'] * 0.6:
            break
        before = st['system']
        pilot.key('m')
        node = st['systems'][destination]
        pilot.page.mouse.click(node['x'], node['y'])
        pilot.key('Enter')
        pilot.advance(100)
        pilot.settle_crew_event()
        if pilot.state()['system'] == before:
            pilot.key('Escape')
            break
    if pilot.state()['mode'] == 'map':
        pilot.key('m')
    pilot.page.keyboard.down('w')
    pilot.advance(int((pilot.state()['fuel'] / 2.1 + 5) * 1000))
    pilot.page.keyboard.up('w')
    pilot.advance(11000)
    st = pilot.state()
    assert st['mode'] == 'stranded', (st['mode'], st['fuel'])
    pilot.snap('stranded')
    pilot.key('r')
    assert pilot.state()['mode'] == 'flight' and pilot.state()['fuel'] == 100
    print('STRANDED AND RESTART', seed, 'passed')


def measure_fps(browser, port, query, setup_keys):
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.goto(f'http://127.0.0.1:{port}/{query}', wait_until='load')
    wait_ready(page)
    for k in setup_keys:
        page.keyboard.press(k)
    page.wait_for_timeout(400)
    intervals = page.evaluate('''() => new Promise(resolve => { let t = [], last = 0;
      function f(n) { if (last) t.push(n - last); last = n; if (t.length < 150) requestAnimationFrame(f); else resolve(t); }
      requestAnimationFrame(f); })''')
    page.close()
    intervals.sort()
    return round(1000 / median(intervals), 1), round(intervals[int(len(intervals) * 0.95)], 1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8123)
    parser.add_argument('--seeds', default='1,2,3')
    parser.add_argument('--snap', default='', help='folder for review captures of each screen reached')
    args = parser.parse_args()
    global SNAP_DIR
    SNAP_DIR = args.snap or None
    url = f'http://127.0.0.1:{args.port}/'
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                                    args=['--use-gl=swiftshader', '--no-sandbox'])
        errors, failed = [], []
        for seed in [int(s) for s in args.seeds.split(',')]:
            page = browser.new_page(viewport={'width': 1280, 'height': 800})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.on('requestfailed', lambda req: failed.append(req.url))
            page.clock.install()
            page.goto(url + f'?seed={seed}', wait_until='load')
            wait_ready(page)
            pilot = play_winning_run(page, seed)
            play_careless_run(pilot, seed)
            page.close()
            page = browser.new_page(viewport={'width': 1280, 'height': 800})
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            page.clock.install()
            page.goto(url + f'?seed={seed}', wait_until='load')
            wait_ready(page)
            page.clock.run_for(300)
            play_vault_run(page, seed)
            page.close()
        for name, query, keys in [('flight', '?seed=1', ['Enter']), ('cover scene', '?shot=cover&seed=1', []),
                                  ('surface scene', '?shot=surface&seed=1', []), ('chart', '?shot=map&seed=1', []),
                                  ('journal', '?shot=journal&seed=1', []), ('title', '?seed=1', [])]:
            fps, p95 = measure_fps(browser, args.port, query, keys)
            print(f'FPS {name}: {fps} median, p95 {p95} ms')
        print('CONSOLE / PAGE ERRORS', len(errors), 'FAILED REQUESTS', len(failed))
        for e in errors[:8]:
            print('  ERROR', e)
        assert not errors, errors
        assert not failed, failed
        browser.close()


if __name__ == '__main__':
    main()
