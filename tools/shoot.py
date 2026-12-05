"""Capture deterministic in-game voyages at the competition's native size."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--no-sandbox'])
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
    errors, failed = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('requestfailed', lambda r: failed.append(r.url))
    for shot in json.loads((ROOT / 'shots.json').read_text()):
        page.goto('http://127.0.0.1:8123/' + shot['query'], wait_until='networkidle')
        page.wait_for_timeout(250)
        state = page.evaluate('window.surveyState()')
        def overlaps(a, b):
            return a['x'] < b['x'] + b['w'] and a['x'] + a['w'] > b['x'] and a['y'] < b['y'] + b['h'] and a['y'] + a['h'] > b['y']
        boxes = state['labelBoxes'] if state['mode'] == 'flight' else state['chartCostBoxes']
        for i, box in enumerate(boxes):
            assert all(not overlaps(box, other) for other in boxes[i+1:]), (shot['name'], box, boxes)
            if state['mode'] == 'flight':
                assert box['x'] >= 262 and box['x'] + box['w'] <= 976 and box['y'] >= 83 and box['y'] + box['h'] <= 748, box
        print('  placement boxes:', len(boxes), 'non-overlapping')
        print(shot['name'], {k: state[k] for k in ('mode', 'system', 'fuel', 'hull', 'fragments', 'days')})
        page.screenshot(path=str(ROOT / 'screenshots' / shot['name']), type='jpeg', quality=85)
    assert not errors, errors
    assert not failed, failed
    print('CONSOLE / PAGE ERRORS:', len(errors), 'FAILED REQUESTS:', len(failed))
    browser.close()
