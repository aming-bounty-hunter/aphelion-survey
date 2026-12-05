"""Exercise complete and failed expeditions with real keyboard and mouse input."""
from collections import deque
from statistics import median
from playwright.sync_api import sync_playwright

URL = 'http://127.0.0.1:8123/'

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--no-sandbox'])
    errors, failed = [], []
    for seed in (1, 2, 3):
        page = browser.new_page(viewport={'width': 1280, 'height': 800})
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('requestfailed', lambda req: failed.append(req.url))
        page.clock.install()
        page.goto(URL + f'?seed={seed}', wait_until='load')
        def advance(ms): page.clock.run_for(ms)
        def key(k): page.keyboard.press(k)
        def state(): return page.evaluate('window.surveyState()')
        def scan(): key('Space'); advance(1100)
        def jump(destination):
            key('m'); st=state(); node=st['systems'][destination]
            page.mouse.click(node['x'],node['y']); key('Enter'); advance(100)
            assert state()['system']==destination, (destination,state())
        def target(x,y):
            st=state(); page.mouse.dblclick(485 + (x-st['camera']['x'])*st['zoom'],430 + (y-st['camera']['y'])*st['zoom'], delay=80)
            assert state()['target'] and state()['autopilot'], state()
        def salvage_and_refine():
            scan(); key('e'); assert state()['log'][0]['kind']=='SALVAGE',state()['log'][:3]
            key('c'); key('c')
        advance(200); key('Enter')
        original_zoom=state()['zoom']; page.mouse.wheel(0, -120); assert state()['zoom']>original_zoom
        key('-'); assert state()['zoom']<original_zoom*1.1
        scan(); key('e')
        assert state()['cargo']==10 and state()['log'][0]['kind']=='SALVAGE'
        key('f'); key('4'); assert any('EFFICIENT DRIVE' in e['title'] for e in state()['log']); key('f')
        # Survey, land by holding E, drive to a real site, sample, and return.
        scan(); target(180,-100); advance(11000)
        page.keyboard.down('e'); advance(1500); page.keyboard.up('e')
        assert state()['mode']=='surface',state()
        site=state()['surface']['sites'][0]
        page.mouse.click(440+site['x'],620); advance(3500)
        page.keyboard.down('e'); advance(1800); page.keyboard.up('e')
        assert state()['surface']['sites'][0]['sampled'],state()
        page.mouse.click(440-state()['rover']['x'],620); advance(3500)
        page.keyboard.down('e'); advance(1500); page.keyboard.up('e')
        assert state()['mode']=='flight',state()
        print('SURFACE SAMPLE AND ASCENT',seed,'passed')
        target(95,190); advance(8000)
        key('e'); assert state()['mode']=='anomaly',state()
        key('1'); assert any(e['kind']=='ANOMALY' for e in state()['log'])
        key('c'); key('c')
        # Visit three fragment sites, a storm, and the origin along real chart edges.
        for dest in (1,2,1,5,4,8,12,13,14,15):
            jump(dest)
            st=state(); node=st['systems'][dest]
            if dest==4:
                advance(300); assert any(e['kind']=='HAZARD' for e in state()['log'])
            if not node['contacts'][0]['used']:
                salvage_and_refine()
            if node['fragment'] and not node['fragmentFound']:
                scan(); scan(); assert state()['systems'][dest]['fragmentFound'],state()
        assert state()['fragments']>=3
        target(180,-100); advance(10000); key('e')
        assert state()['mode']=='win',state()
        print('WIN', seed, {k:state()[k] for k in ('mode','system','fuel','hull','fragments','days','frames')})
        key('r'); assert state()['mode']=='flight'
        # A careless pilot spends fuel on repeated jumps and then holds thrust.
        while True:
            st=state(); destination=1 if st['system']==0 else 0
            edge=next(e for e in st['systems'][st['system']]['edges'] if e['to']==destination)
            if st['fuel']<edge['cost']: break
            jump(destination)
        page.keyboard.down('w'); advance(int((state()['fuel']/2.1+5)*1000)); page.keyboard.up('w'); advance(11000)
        assert state()['mode']=='stranded',state()
        key('r'); assert state()['mode']=='flight' and state()['fuel']==100
        print('STRANDED AND RESTART',seed,'passed')
        page.close()
    page=browser.new_page(viewport={'width':1280,'height':800})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('requestfailed', lambda req: failed.append(req.url))
    page.goto(URL,wait_until='load');page.keyboard.press('Enter')
    intervals=page.evaluate('''() => new Promise(resolve => { let t=[], last=0; function f(n){if(last)t.push(n-last);last=n;if(t.length<120)requestAnimationFrame(f);else resolve(t)}requestAnimationFrame(f) })''')
    print('FPS',round(1000/median(intervals),1),'FRAMES',len(intervals),'P95_MS',round(sorted(intervals)[int(len(intervals)*.95)],1))
    print('CONSOLE / PAGE ERRORS',len(errors),'FAILED REQUESTS',len(failed))
    assert not errors,errors
    assert not failed,failed
    browser.close()
