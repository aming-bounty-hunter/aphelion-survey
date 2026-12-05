"""Drive a full expedition and a fuel-loss run using real browser input."""
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:8123/?seed=1'
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--no-sandbox'])
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('requestfailed', lambda req: failed.append(req.url))
    page.clock.install()
    page.goto(URL, wait_until='load')
    def advance(ms): page.clock.run_for(ms)
    def key(k): page.keyboard.press(k)
    def state(): return page.evaluate('window.surveyState()')
    def thrust(ms):
        page.keyboard.down('w'); advance(ms); page.keyboard.up('w')
    def sample():
        key('Space'); thrust(850); key('e'); advance(30)
    advance(200); key('Enter'); sample()
    assert state()['samples'] == 1, state()
    key('f'); assert state()['mode'] == 'station', state()
    key('1'); assert any('TOPPED' in e['title'] for e in state()['log']), state()
    key('2'); assert state()['upgrades'] == 1, state()
    key('f'); advance(1500)
    for destination in range(1, 5):
        key('m'); assert state()['mode']=='map', state()
        # Select the adjacent node with the mouse, then engage the jump.
        coords=[(155,430),(365,250),(590,410),(830,230),(1065,385)]
        page.mouse.click(*coords[destination]); key('Enter')
        assert state()['system']==destination, state()
        sample()
        assert state()['samples'] == destination+1, state()
        if destination<4: advance(1500)
    assert state()['mode']=='win', state()
    print('WIN:', {k:state()[k] for k in ['mode','system','fuel','samples','upgrades','days']})
    assert any('RESUPPLY' in e['title'] for e in state()['log'])
    key('r'); assert state()['mode']=='flight'
    thrust(50000); advance(11000)
    assert state()['mode']=='stranded', state()
    print('STRANDED:', {k:state()[k] for k in ['mode','fuel','days']})
    key('r'); assert state()['mode']=='flight' and state()['fuel']==100
    print('RESTART: passed')
    assert not errors, errors
    assert not failed, failed
    print('CONSOLE / PAGE ERRORS:', len(errors), 'FAILED REQUESTS:', len(failed))
    browser.close()
