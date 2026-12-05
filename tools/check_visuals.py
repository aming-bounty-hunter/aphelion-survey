"""Check packaged screenshot bounds and real-browser frame pacing."""
from pathlib import Path
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
from statistics import median

root = Path(__file__).resolve().parents[1]
for path in sorted((root / 'screenshots').glob('*.jpg')):
    image = Image.open(path).convert('RGB')
    assert image.size == (1280, 800) and path.stat().st_size <= 262144
    colors = len(image.resize((160, 100)).getcolors(16000) or [])
    deviation = ImageStat.Stat(image).stddev
    assert colors > 1000 and min(deviation) > 10, (path, colors, deviation)
    print(path.name, 'bytes', path.stat().st_size, 'colors', colors)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--no-sandbox'])
    for scene in ('cover', 'surface', 'map', 'survey'):
        page = browser.new_page(viewport={'width': 1280, 'height': 800})
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://127.0.0.1:8123/?shot='+scene+'&seed=1', wait_until='load')
        intervals = page.evaluate('''() => new Promise(resolve => {let a=[],last;function f(t){if(last)a.push(t-last);last=t;if(a.length===120)resolve(a);else requestAnimationFrame(f)}requestAnimationFrame(f)})''')
        intervals.sort()
        print(scene, 'fps', round(1000/median(intervals), 1), 'p95 ms', round(intervals[int(len(intervals)*.95)], 1))
        assert not errors, errors
        page.close()
    browser.close()
