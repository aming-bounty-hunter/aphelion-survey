"""Capture reproducible in-game scenes at the competition's native size."""
from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--no-sandbox'])
    page = browser.new_page(viewport={'width': 1280, 'height': 800}, device_scale_factor=1)
    for shot in json.loads((ROOT / 'shots.json').read_text()):
        page.goto('http://127.0.0.1:8123/' + shot['query'], wait_until='networkidle')
        page.wait_for_timeout(250)
        print(shot['name'], page.evaluate('window.surveyState()'))
        page.screenshot(path=str(ROOT / 'screenshots' / shot['name']), type='jpeg', quality=85)
    browser.close()
