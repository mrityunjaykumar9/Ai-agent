// usage: node render.js story.json timing.json out_dir [seconds,seconds,...]
// Uses story.js next to the JSON if there is one (hand-animated), otherwise cast.js.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const [story, timingFile, out, only] = process.argv.slice(2);
const FPS = 30, WORKERS = 4, own = story.replace(/json$/, 'js');
(async () => {
  const timing = JSON.parse(fs.readFileSync(timingFile));
  fs.mkdirSync(out, { recursive: true });
  const total = Math.round(timing.duration * FPS);
  const frames = only ? only.split(',').map(s => Math.round(s * FPS)) : [...Array(total).keys()];
  const browser = await chromium.launch();
  let next = 0;
  await Promise.all([...Array(Math.min(WORKERS, frames.length))].map(async () => {
    const page = await browser.newPage();
    page.on('pageerror', e => { console.error(e); process.exit(1); });
    await page.setContent('<canvas id="c" width="1080" height="1920"></canvas>');
    await page.addScriptTag({ path: path.join(__dirname, 'engine.js') });
    await page.evaluate(([T, S, D]) => { window.T = T; window.STORY = S; window.DURATION = D; }, [timing.lines, JSON.parse(fs.readFileSync(story)), timing.duration]);
    await page.addScriptTag({ path: fs.existsSync(own) ? own : path.join(__dirname, 'cast.js') });
    while (next < frames.length) {
      const f = frames[next++];
      const b64 = await page.evaluate(t => { g.setTransform(1, 0, 0, 1, 0, 0); draw(t, window.T); return cv.toDataURL('image/jpeg', .93).slice(23); }, f / FPS);
      fs.writeFileSync(path.join(out, `f${String(f).padStart(5, '0')}.jpg`), Buffer.from(b64, 'base64'));
    }
  }));
  await browser.close();
  console.log(`rendered ${frames.length} of ${total} frames`);
})();
