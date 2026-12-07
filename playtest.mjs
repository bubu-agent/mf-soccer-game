// Headless playtest with real keyboard input: title -> any key -> countdown
// -> play; move + pass + shoot; force a goal; fast-forward to full time.
// Fails (exit 1) on any page error or a broken phase transition.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from '/home/hatch/workspace/taskmarket-fog/period-zero/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const gameRoot = join(here, 'game');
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
let errors = 0;
page.on('pageerror', (err) => { errors++; console.error('PAGE ERROR:', err.message); });
page.on('console', (msg) => {
  if (msg.type() === 'error' && !msg.text().includes('Failed to load resource')) { errors++; console.error('CONSOLE ERROR:', msg.text()); }
});

const state = () => page.evaluate(() => {
  const g = window.__game;
  return { phase: g.phase, clock: Math.round(g.clock), score: [g.score.home, g.score.away], ball: [Math.round(g.ball.x), Math.round(g.ball.y)], holder: g.ball.holder ? `${g.ball.holder.team}:${g.ball.holder.role}` : null, players: g.players.length };
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'load', timeout: 30000 });
await sleep(500);
console.log('title:', JSON.stringify(await state()));
await page.keyboard.press('Space');
await sleep(2200);
console.log('after kickoff:', JSON.stringify(await state()));
const s1 = await state();
if (s1.phase !== 'play') throw new Error('expected play phase after countdown, got ' + s1.phase);
// Move + sprint for 5 seconds of real play.
await page.keyboard.down('KeyD');
await page.keyboard.down('Shift');
await sleep(2500);
await page.keyboard.up('Shift');
await page.keyboard.down('KeyW');
await sleep(2500);
await page.keyboard.up('KeyD');
await page.keyboard.up('KeyW');
console.log('after moving:', JSON.stringify(await state()));
// Pass, then shoot.
await page.keyboard.press('Space');
await sleep(700);
await page.keyboard.press('KeyJ');
await sleep(700);
console.log('after pass+shoot:', JSON.stringify(await state()));
const s2 = await state();
if (s2.clock >= s1.clock) throw new Error('clock did not tick during play');
// Force a goal and check the banner phase, then fast-forward to full time.
await page.evaluate(() => window.__debugGoal('home'));
await sleep(300);
const s3 = await state();
console.log('after forced goal:', JSON.stringify(s3));
if (s3.phase !== 'goal' || s3.score[0] !== 1) throw new Error('goal phase/score wrong: ' + JSON.stringify(s3));
await sleep(2800);
const s4 = await state();
if (s4.phase !== 'play') throw new Error('expected play after goal celebration, got ' + s4.phase);
await page.evaluate(() => window.__debugEnd());
await sleep(500);
const s5 = await state();
console.log('after fast-forward:', JSON.stringify(s5));
if (s5.phase !== 'over') throw new Error('expected over phase, got ' + s5.phase);
// Restart from full time.
await page.keyboard.press('KeyR');
await sleep(2200);
const s6 = await state();
console.log('after restart:', JSON.stringify(s6));
if (s6.phase !== 'play' || s6.score[0] !== 0 || s6.score[1] !== 0) throw new Error('restart failed: ' + JSON.stringify(s6));

await browser.close();
server.close();
if (errors > 0) { console.error(`PLAYTEST FAILED: ${errors} page/console errors`); process.exit(1); }
console.log('PLAYTEST PASS');
