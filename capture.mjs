// Capture the game's screenshots with headless Chrome: serves game/ on a
// local port, opens each ?shot= scene, waits for window.__shotReady, and
// saves a 1280x800 JPEG. Run: node capture.mjs  (reads shots.json)
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from '/home/hatch/workspace/taskmarket-fog/period-zero/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = join(here, 'game');
const shots = JSON.parse(readFileSync(join(here, 'shots.json'), 'utf8'));

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  const path = join(gameRoot, pathname === '/' ? 'index.html' : pathname);
  try {
    const data = readFileSync(path);
    res.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: '/home/hatch/.cache/puppeteer/chrome/linux-158.0.8127.88/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--window-size=1280,800', '--force-device-scale-factor=1'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
page.on('pageerror', (err) => console.error('PAGE ERROR:', err.message));
page.on('console', (msg) => {
  if (msg.type() === 'error') console.error('CONSOLE ERROR:', msg.text());
});

for (const shot of shots) {
  await page.goto(`http://127.0.0.1:${port}/${shot.query}`, { waitUntil: 'load', timeout: 30000 });
  await page.waitForFunction('window.__shotReady === true', { timeout: 60000 });
  await page.screenshot({ path: join(here, 'screenshots', shot.name), type: 'jpeg', quality: 88 });
  console.log(`captured screenshots/${shot.name}  (${shot.query})`);
}
await browser.close();
server.close();
console.log('done');
