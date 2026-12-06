"""Check the entry's screenshots: size limits, the smallest text each scene draws, and how distinct they are.

Usage: python3 tools/check_visuals.py [--port 8123]
Fonts are measured by wrapping CanvasRenderingContext2D.fillText while each shots.json scene renders.
"""
import argparse
import json
from itertools import combinations
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright
from survey_state import open_game

ROOT = Path(__file__).resolve().parents[1]
FONT_PROBE = '''(() => {
  const draw = CanvasRenderingContext2D.prototype.fillText;
  window.fontSizes = {};
  CanvasRenderingContext2D.prototype.fillText = function (text, x, y, ...rest) {
    const size = parseFloat((this.font.match(/(\\d+(?:\\.\\d+)?)px/) || [0, 0])[1]);
    if (String(text).trim() && this.canvas.width === 1280) window.fontSizes[size] = (window.fontSizes[size] || 0) + 1;
    return draw.call(this, text, x, y, ...rest);
  };
})();'''


def check_files(shots):
    images = {}
    for shot in shots:
        path = ROOT / 'screenshots' / shot['name']
        image = Image.open(path).convert('RGB')
        assert image.size == (1280, 800), (path, image.size)
        assert path.stat().st_size <= 262144, (path, path.stat().st_size)
        images[shot['name']] = image
        print(f"{shot['name']}: {path.stat().st_size} bytes, mean colour {[round(v) for v in ImageStat.Stat(image).mean]}")
    for a, b in combinations(images, 2):
        thumb = lambda name: images[name].resize((256, 160))
        difference = sum(ImageStat.Stat(ImageChops.difference(thumb(a), thumb(b))).mean) / 3
        print(f'thumbnail difference {a} vs {b}: {difference:.1f}')
        assert difference > 12, (a, b, difference)


def check_fonts(shots, port):
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=swiftshader', '--no-sandbox'])
        page = browser.new_page(viewport={'width': 1280, 'height': 800})
        page.add_init_script(FONT_PROBE)
        for shot in shots:
            open_game(page, f'http://127.0.0.1:{port}/' + shot['query'])
            page.wait_for_timeout(300)
            sizes = {float(k): v for k, v in page.evaluate('window.fontSizes').items()}
            small = {k: v for k, v in sizes.items() if k < 16}
            print(f"{shot['name']}: smallest text {min(sizes)}px, sizes {sorted(sizes)}")
            assert not small, (shot['name'], small)
        browser.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8123)
    args = parser.parse_args()
    shots = json.loads((ROOT / 'shots.json').read_text())
    check_files(shots)
    check_fonts(shots, args.port)
    print('visual checks passed')


if __name__ == '__main__':
    main()
