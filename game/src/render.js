// LANTERN LEAGUE — the pitch, the players and the ball, drawn on canvas.
// Night match under floodlights: striped mowing, glowing line paint,
// numbered kits, a ball with a real shadow that shrinks as a shot rises.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export function drawCrowd(ctx, time, cheer) {
  const p = CONFIG.pitch;
  const rows = 3;
  const gap = 14;
  const colors = ['#f59e0b', '#f8fafc', '#14b8a6', '#fb7185', '#a78bfa'];
  ctx.save();
  for (let side = 0; side < 2; side++) {
    const top = side === 0 ? p.y - 46 : p.y + p.height + 10;
    for (let r = 0; r < rows; r++) {
      for (let x = p.x + 8; x < p.x + p.width - 8; x += gap) {
        const n = Math.sin(x * 12.9898 + r * 78.233 + side * 37.7);
        const jump = cheer > 0.05 ? Math.abs(Math.sin(time * 9 + x * 0.05)) * cheer * 7 : 0;
        ctx.fillStyle = colors[Math.abs(Math.floor(n * 997)) % colors.length];
        ctx.beginPath();
        ctx.arc(x, top + r * 13 - jump, 4.4, 0, TAU);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawPitch(ctx) {
  const p = CONFIG.pitch;
  // Mowing stripes.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
    ctx.fillRect(p.x + (p.width / 12) * i, p.y, p.width / 12, p.height);
  }
  // Floodlight glow at the corners.
  const glow = ctx.createRadialGradient(
    p.x + p.width / 2, p.y + p.height / 2, 100,
    p.x + p.width / 2, p.y + p.height / 2, 720,
  );
  glow.addColorStop(0, 'rgba(254, 243, 199, 0.10)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x, p.y, p.width, p.height);
  // Touchline + halfway line.
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(p.x, p.y, p.width, p.height);
  ctx.beginPath();
  ctx.moveTo(p.x + p.width / 2, p.y);
  ctx.lineTo(p.x + p.width / 2, p.y + p.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 78, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(p.x + p.width / 2, p.y + p.height / 2, 4, 0, TAU);
  ctx.fill();
  // Penalty boxes + six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? p.x : p.x + p.width;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(x0, p.y + p.height / 2 - 130, 150 * dir, 260);
    ctx.strokeRect(x0, p.y + p.height / 2 - 70, 62 * dir, 140);
    const spotX = x0 + dir * 108;
    ctx.beginPath();
    ctx.arc(spotX, p.y + p.height / 2, 4, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x0 + dir * 150, p.y + p.height / 2 - 130, 60, side === 0 ? -Math.PI / 2.4 : Math.PI * 0.6, side === 0 ? Math.PI / 2.4 : Math.PI * 1.4);
    ctx.stroke();
  }
  // Goals: white posts and a net behind the line.
  const goalTop = p.y + p.height / 2 - CONFIG.goal.mouth / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? p.x : p.x + p.width;
    const out = side === 0 ? -CONFIG.goal.depth : CONFIG.goal.depth;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(gx, gx + out), goalTop, CONFIG.goal.depth, CONFIG.goal.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (out / 4) * i, goalTop);
      ctx.lineTo(gx + (out / 4) * i, goalTop + CONFIG.goal.mouth);
      ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, goalTop + (CONFIG.goal.mouth / 5) * i);
      ctx.lineTo(gx + out, goalTop + (CONFIG.goal.mouth / 5) * i);
      ctx.stroke();
    }
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(gx - 3, goalTop - 4, 6, 8);
    ctx.fillRect(gx - 3, goalTop + CONFIG.goal.mouth - 4, 6, 8);
  }
}

function drawPlayer(ctx, pl, controlled, time) {
  const team = CONFIG.teams[pl.team];
  const r = CONFIG.player.radius;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(pl.x + 3, pl.y + r * 0.72, r * 0.9, r * 0.38, 0, 0, TAU);
  ctx.fill();
  // Body: shirt circle with a darker ring, shorts arc, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = team.shirtDark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y + r * 0.42, r * 0.62, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = team.skin;
  ctx.beginPath();
  ctx.arc(pl.x, pl.y - r * 0.28, r * 0.42, 0, TAU);
  ctx.fill();
  // Facing tick: the direction the player runs.
  const sp = Math.hypot(pl.vx, pl.vy);
  if (sp > 20) {
    const nx = pl.vx / sp;
    const ny = pl.vy / sp;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pl.x + nx * r * 0.4, pl.y + ny * r * 0.4);
    ctx.lineTo(pl.x + nx * (r + 7), pl.y + ny * (r + 7));
    ctx.stroke();
  }
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(pl.number), pl.x, pl.y + 1);
  // The controlled player gets a pulsing ring + stamina arc.
  if (controlled) {
    const pulse = 1 + Math.sin(time * 5) * 0.08;
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, (r + 7) * pulse, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = pl.stamina > 30 ? '#4ade80' : '#f87171';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, r + 13, -Math.PI / 2, -Math.PI / 2 + (pl.stamina / 100) * TAU);
    ctx.stroke();
  }
  if (pl.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, pl.flash)})`;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, r, 0, TAU);
    ctx.fill();
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z;
  const scale = 1 + lift / 420;
  const sx = ball.x;
  const sy = ball.y - lift;
  // Shadow shrinks as the ball rises.
  const shadowR = CONFIG.ball.radius * (1 - Math.min(0.45, lift / 500));
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 5, shadowR, shadowR * 0.45, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx, sy, CONFIG.ball.radius * scale, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(sx - 2, sy - 1, 2.4 * scale, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(sx + 3.5, sy + 2.5, 1.6 * scale, 0, TAU);
  ctx.fill();
}

export function drawWorld(ctx, world, time) {
  ctx.clearRect(0, 0, CONFIG.view.width, CONFIG.view.height);
  // Night sky above the stands.
  const sky = ctx.createLinearGradient(0, 0, 0, CONFIG.view.height);
  sky.addColorStop(0, '#0f172a');
  sky.addColorStop(0.12, '#1e293b');
  sky.addColorStop(1, '#0b1220');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CONFIG.view.width, CONFIG.view.height);
  drawCrowd(ctx, time, world.cheer);
  drawPitch(ctx);
  // Centre-circle kickoff marker while the match waits.
  for (const pl of world.players) {
    drawPlayer(ctx, pl, pl === world.controlled && world.phase === 'play', time);
  }
  drawBall(ctx, world.ball);
}
