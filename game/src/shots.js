// Staged scenes for the entry's screenshots: each ?shot= scene drives the
// world into a fixed, readable state and then raises window.__shotReady.
// The scenes are real renders of the game's own code, never edited frames.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';

function drive(world, seconds, script) {
  const dt = 1 / 60;
  const steps = Math.round(seconds / dt);
  const input = {
    moveVector: () => script.move,
    sprint: false,
    passPressed: false,
    shootPressed: false,
    restartPressed: false,
    consumeClick: () => null,
    anyKey: false,
  };
  for (let i = 0; i < steps; i++) {
    if (script.at && script.at(i * dt, world)) break;
    world.update(dt, input);
    if (world.phase === 'over') break;
  }
}

export function stageScene(world, particles, name, seed) {
  const rng = makeRng(seed);
  const p = CONFIG.pitch;
  if (name === 'title') {
    world.phase = 'title';
    world.phaseT = 0;
    return;
  }
  world.startMatch();
  world.phase = 'play';
  world.phaseT = 0;
  if (name === 'play') {
    // Six seconds of scripted play: Ember push up the right wing, Tide
    // pressing, ball loose near the edge of the box.
    drive(world, 6, {
      move: { x: 0.8, y: -0.3 },
      at: (t, w) => t > 2 && w.ball.holder && w.ball.holder.team === 'home' && w.ball.x > p.x + p.width * 0.62,
    });
    // Force a midfield duel frame: ball loose, both teams converging.
    world.ball.holder = null;
    world.ball.x = p.x + p.width * 0.66;
    world.ball.y = p.y + p.height * 0.42;
    world.ball.vx = -120;
    world.ball.vy = 60;
    for (const pl of world.players) {
      pl.x = p.x + p.width * (0.35 + rng() * 0.45);
      pl.y = p.y + p.height * (0.15 + rng() * 0.7);
    }
    return;
  }
  if (name === 'goal') {
    // Ember have just scored: ball in the net, banner up, confetti falling.
    world.score = { home: 2, away: 1 };
    world.clock = 47;
    world.phase = 'goal';
    world.phaseT = 0.9;
    world.lastScorer = 'home';
    world.banner = 'GOAL! EMBER SCORE!';
    world.cheer = 1;
    world.ball.holder = null;
    world.ball.x = p.x + p.width + 12;
    world.ball.y = p.y + p.height / 2 - 10;
    world.ball.vx = 0;
    world.ball.vy = 0;
    const scorer = world.players.find((pl) => pl.team === 'home' && pl.role === 'FW');
    scorer.x = p.x + p.width - 190;
    scorer.y = p.y + p.height / 2 - 40;
    particles.confetti(p.x + p.width - 60, p.y + p.height / 2 - 60);
    particles.confetti(p.x + p.width - 60, p.y + p.height / 2 + 60);
    return;
  }
  if (name === 'over') {
    world.score = { home: 3, away: 2 };
    world.clock = 0;
    world.phase = 'over';
    world.phaseT = 0;
    world.banner = 'FULL TIME — EMBER WIN THE EMBER CUP!';
    world.stats.home = { shots: 9, passes: 24, goals: 3 };
    world.stats.away = { shots: 7, passes: 19, goals: 2 };
    world.stats.possession = { home: 68, away: 52 };
    return;
  }
  // Unknown scene: plain kickoff.
  world.phase = 'play';
  world.phaseT = 0;
}
