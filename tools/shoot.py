"""Capture the deterministic in-game screenshot voyages listed in shots.json at 1280 x 800.

Usage: python3 tools/shoot.py [--port 8123] [--out screenshots] [--only cover,map]
Each scene runs the real game rules (see game/src/screenshot-scenes.js); nothing is edited afterwards.
"""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
from survey_state import STATE_JS, wait_ready

ROOT = Path(__file__).resolve().parents[1]
MAX_BYTES = 262144


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8123)
    parser.add_argument('--out', default=str(ROOT / 'screenshots'))
    parser.add_argument('--only', default='')
    parser.add_argument('--quality', type=int, default=84)
    args = parser.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    wanted = [w for w in args.only.split(',') if w]
    shots = json.loads((ROOT / 'shots.json').read_text())
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/google-chrome',
                                    args=['--use-gl=swiftshader', '--no-sandbox'])
        page = browser.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
        errors, failed = [], []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('requestfailed', lambda r: failed.append(r.url))
        for shot in shots:
            if wanted and not any(w in shot['name'] for w in wanted):
                continue
            page.goto(f'http://127.0.0.1:{args.port}/' + shot['query'], wait_until='networkidle')
            wait_ready(page)
            page.wait_for_timeout(400)
            state = page.evaluate(STATE_JS)
            summary = {k: state[k] for k in ('mode', 'system', 'fuel', 'hull', 'fragments', 'days')}
            summary['journal'] = len(state['journal'])
            path = out / shot['name']
            quality = args.quality
            while True:
                page.screenshot(path=str(path), type='jpeg', quality=quality)
                if path.stat().st_size <= MAX_BYTES or quality <= 60:
                    break
                quality -= 4
            print(shot['name'], path.stat().st_size, 'bytes q', quality, summary)
        print('CONSOLE / PAGE ERRORS:', len(errors), 'FAILED REQUESTS:', len(failed))
        for e in errors[:10]:
            print('  ERROR', e)
        browser.close()
        assert not errors, errors
        assert not failed, failed


if __name__ == '__main__':
    main()
