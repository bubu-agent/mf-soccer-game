// LANTERN LEAGUE — entry point: the loop, the wiring, and the staged
// screenshot scenes (?shot=title|play|goal|over&seed=N). Runs the game at
// a fixed 60 Hz step so replays and screenshots are stable.
import { CONFIG } from './config.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { World } from './world.js';
import { Particles } from './particles.js';
import { drawWorld } from './render.js';
import { drawScoreboard, drawBanner, drawTitle, drawFullTime } from './hud.js';
import { stageScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CONFIG.view.width;
canvas.height = CONFIG.view.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261208);
const shot = params.get('shot');

const world = new World(seed);
const input = new Input(canvas);
const sound = new Sound();
const particles = new Particles();

let last = performance.now();
let time = 0;
let shotReady = false;

// Sound hooks: the world records events; the loop turns them into noise.
let eventCursor = 0;
function drainEvents() {
  for (; eventCursor < world.events.length; eventCursor++) {
    const ev = world.events[eventCursor];
    if (ev.kind === 'kick' || ev.kind === 'pass') sound.kick();
    else if (ev.kind === 'shoot') sound.kick();
    else if (ev.kind === 'goal') {
      sound.cheer();
      sound.whistle();
      particles.confetti(world.ball.x, world.ball.y);
    } else if (ev.kind === 'whistle') sound.whistle();
    else if (ev.kind === 'whistle-long') sound.whistle(true);
    else if (ev.kind === 'tackle' || ev.kind === 'loose') particles.dust(world.ball.x, world.ball.y);
  }
}

if (shot) {
  stageScene(world, particles, shot, seed);
  // Two frames so the staged state is fully painted before the capture.
  let frames = 0;
  const step = () => {
    time += 1 / 60;
    particles.update(1 / 60);
    drawWorld(ctx, world, time);
    if (world.phase !== 'title') drawScoreboard(ctx, world);
    drawBanner(ctx, world, time);
    if (world.phase === 'title') drawTitle(ctx, world, time);
    if (world.phase === 'over') drawFullTime(ctx, world);
    frames++;
    if (frames >= 2) {
      window.__shotReady = true;
      shotReady = true;
      return;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
} else {
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (input.anyKey) sound.ensure();
    world.update(dt, input);
    drainEvents();
    particles.update(dt);
    drawWorld(ctx, world, time);
    if (world.phase !== 'title') drawScoreboard(ctx, world);
    drawBanner(ctx, world, time);
    if (world.phase === 'title') drawTitle(ctx, world, time);
    if (world.phase === 'over') drawFullTime(ctx, world);
    if (world.phase === 'goal' && world.phaseT < 0.1) {
      particles.confetti(world.ball.x, world.ball.y);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Debug hooks for the local playtest only: force a goal, end the match,
// and inspect the live state. The game never calls these itself.
window.__game = world;
window.__debugGoal = (team = 'home') => {
  if (world.phase !== 'play') return false;
  world._goal(team);
  return true;
};
window.__debugEnd = () => {
  if (world.phase !== 'play') return false;
  world.clock = 0.01;
  return true;
};
window.__shotReady = shotReady;
