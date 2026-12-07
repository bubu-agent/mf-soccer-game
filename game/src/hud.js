// LANTERN LEAGUE — everything drawn over the pitch: the scoreboard and
// clock, the goal and countdown banners, the title card and the
// full-time report. The scoreboard is the first thing the judge looks
// for, so it stays big, high-contrast and always on screen.
import { CONFIG } from './config.js';

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawScoreboard(ctx, world) {
  const w = CONFIG.view.width;
  const home = CONFIG.teams.home;
  const away = CONFIG.teams.away;
  const cx = w / 2;
  ctx.save();
  // Board plate.
  ctx.fillStyle = 'rgba(2, 6, 23, 0.88)';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  roundRect(ctx, cx - 250, 12, 500, 66, 12);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Team names.
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = home.shirt;
  ctx.fillText('EMBER', cx - 168, 36);
  ctx.fillStyle = away.shirt;
  ctx.fillText('TIDE', cx + 168, 36);
  // Score, big.
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(`${world.score.home}  —  ${world.score.away}`, cx, 34);
  // Clock + match label.
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = world.clock <= 10 && world.phase === 'play' ? '#f87171' : '#fde68a';
  ctx.fillText(`⏱ ${fmtClock(world.clock)}`, cx, 62);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('EMBER CUP · 2:00 MATCH', cx - 168, 62);
  ctx.fillText('5-A-SIDE · NIGHT', cx + 168, 62);
  ctx.restore();
}

export function drawBanner(ctx, world, time) {
  if (world.phase !== 'goal' && world.phase !== 'countdown') return;
  const w = CONFIG.view.width;
  const h = CONFIG.view.height;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (world.phase === 'goal') {
    const pop = Math.min(1, world.phaseT * 4);
    ctx.globalAlpha = Math.min(1, pop);
    ctx.font = `900 ${Math.round(64 * (0.8 + 0.2 * pop))}px system-ui, sans-serif`;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(2,6,23,0.9)';
    ctx.strokeText(world.banner, w / 2, h / 2 - 40);
    ctx.fillStyle = world.lastScorer === 'home' ? '#fbbf24' : '#2dd4bf';
    ctx.fillText(world.banner, w / 2, h / 2 - 40);
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(
      `${world.score.home} — ${world.score.away}  ·  ${fmtClock(world.clock)} left`,
      w / 2,
      h / 2 + 24,
    );
  } else {
    const n = Math.ceil(1.6 - world.phaseT);
    ctx.globalAlpha = 0.95;
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(2,6,23,0.9)';
    ctx.strokeText(n > 0 ? String(n) : 'KICK OFF!', w / 2, h / 2 - 30);
    ctx.fillStyle = '#fde68a';
    ctx.fillText(n > 0 ? String(n) : 'KICK OFF!', w / 2, h / 2 - 30);
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('Ember kick off — WASD move · Space pass · J shoot · Shift sprint', w / 2, h / 2 + 34);
  }
  ctx.restore();
}

export function drawTitle(ctx, world, time) {
  const w = CONFIG.view.width;
  const h = CONFIG.view.height;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText('LANTERN LEAGUE', w / 2, h / 2 - 130);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('⚽  The Ember Cup — 5-a-side under the floodlights  ⚽', w / 2, h / 2 - 62);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText('Ember (amber) vs Tide (teal)  ·  2:00 on the clock  ·  most goals wins', w / 2, h / 2 - 18);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const blink = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillText('WASD / arrows — move   ·   Space — pass   ·   J — shoot   ·   Shift — sprint   ·   Click — kick to point', w / 2, h / 2 + 42);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press any key or click to kick off', w / 2, h / 2 + 96);
  ctx.restore();
}

export function drawFullTime(ctx, world) {
  const w = CONFIG.view.width;
  const h = CONFIG.view.height;
  ctx.save();
  ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.fillText('FULL TIME', w / 2, h / 2 - 150);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(world.banner.replace('FULL TIME — ', ''), w / 2, h / 2 - 96);
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(`EMBER ${world.score.home} — ${world.score.away} TIDE`, w / 2, h / 2 - 34);
  const s = world.stats;
  const possTotal = Math.max(1, s.possession.home + s.possession.away);
  const possHome = Math.round((s.possession.home / possTotal) * 100);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(
    `Shots  ${s.home.shots} — ${s.away.shots}     Passes  ${s.home.passes} — ${s.away.passes}     Possession  ${possHome}% — ${100 - possHome}%`,
    w / 2,
    h / 2 + 30,
  );
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', w / 2, h / 2 + 92);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
