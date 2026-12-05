"""Check screenshot dimensions, color diversity, HUD bounds, and browser frame pacing."""
from pathlib import Path
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright
import statistics

root = Path(__file__).resolve().parents[1]
for path in sorted((root / 'screenshots').glob('*.jpg')):
    image = Image.open(path).convert('RGB')
    assert image.size == (1280, 800) and path.stat().st_size <= 262144
    colors = len(image.resize((160, 100)).getcolors(16000) or [])
    deviation = ImageStat.Stat(image).stddev
    assert colors > 1000 and min(deviation) > 10, (path, colors, deviation)
    for box in [(24,112,259,255),(970,112,1256,482),(24,680,1256,776)]:
        assert max(ImageStat.Stat(image.crop(box)).stddev)>8
    print(path.name, 'bytes',path.stat().st_size,'colors',colors,'stddev', [round(v,1) for v in deviation])

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=swiftshader','--no-sandbox'])
    page=browser.new_page(viewport={'width':1280,'height':800})
    page.add_init_script('''(() => {const old=CanvasRenderingContext2D.prototype.fillText; window.textBoxes=[];
    CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...rest){if(window.textBoxes.length<10000)window.textBoxes.push({t,x,y,w:this.measureText(t).width,font:this.font});return old.call(this,t,x,y,...rest)};})();''')
    page.goto('http://127.0.0.1:8123/?shot=cover&seed=1',wait_until='load')
    page.wait_for_timeout(500)
    boxes=page.evaluate('window.textBoxes.slice(0,100)')
    wanted=['APHELION','CINDERWAKE','THE APHELION REACH','FIELD LOG','FUEL','NACRE SAMPLED','FLIGHT CONTROLS']
    for name in wanted:
        matches=[b for b in boxes if b['t']==name]
        assert matches, name
        b=matches[0]; assert b['x']>=0 and b['x']+b['w']<=1280 and 0<b['y']<=800, b
    log=[b for b in boxes if b['t'] in ['NACRE SAMPLED','NACRE CHARTED','SURVEY BEGINS'] and b['x']==990]
    assert len(log)>=3 and all(b['x']+b['w']<1256 for b in log)
    print('HUD key text bounds: passed')
    page.goto('http://127.0.0.1:8123/?seed=1',wait_until='load')
    page.keyboard.press('Enter')
    samples=page.evaluate('''() => new Promise(resolve => {let a=[],last;function f(t){if(last)a.push(t-last);last=t;if(a.length===180)resolve(a);else requestAnimationFrame(f)}requestAnimationFrame(f)})''')
    samples.sort()
    print('Frame intervals ms: median',round(statistics.median(samples),2),'p95',round(samples[int(len(samples)*.95)],2),'approx fps',round(1000/statistics.median(samples),1))
    browser.close()
