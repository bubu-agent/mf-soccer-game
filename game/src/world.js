// LANTERN LEAGUE — the match itself: players, ball physics, AI, goals and
// the match clock. Top-down 5-a-side soccer: the human coaches Ember
// (amber, attacking right); Tide (teal) is CPU-run. The human always
// controls Ember's outfielder nearest the ball.
import { CONFIG } from './config.js';
import { makeRng, jitter } from './random.js';

const TAU = Math.PI * 2;

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class World {
  constructor(seed = 20261208) {
    this.rng = makeRng(seed);
    this.phase = 'title'; // title | countdown | play | goal | over
    this.phaseT = 0;
    this.clock = CONFIG.matchSeconds;
    this.score = { home: 0, away: 0 };
    this.stats = {
      home: { shots: 0, passes: 0, goals: 0 },
      away: { shots: 0, passes: 0, goals: 0 },
      possession: { home: 0, away: 0 },
    };
    this.lastScorer = null;
    this.banner = '';
    this.ball = this._freshBall();
    this.players = this._freshPlayers();
    this.controlled = this.players[3]; // an Ember forward at kickoff
    this.possession = 'home';
    this.events = []; // {kind, at} — goal, whistle, kick; read by particles/sound
    this.cheer = 0; // 0..1 crowd excitement, decays
  }

  _freshBall() {
    const p = CONFIG.pitch;
    return {
      x: p.x + p.width / 2,
      y: p.y + p.height / 2,
      vx: 0,
      vy: 0,
      z: 0, // height above the pitch; shots arc up and come back down
      vz: 0,
      holder: null,
    };
  }

  _freshPlayers() {
    const p = CONFIG.pitch;
    const out = [];
    for (const [teamKey, team] of [['home', CONFIG.teams.home], ['away', CONFIG.teams.away]]) {
      CONFIG.formation.forEach((slot, i) => {
        const fx = team.attackDir === 1 ? slot.x : 1 - slot.x;
        out.push({
          team: teamKey,
          role: slot.role,
          number: CONFIG.numbers[i],
          name: CONFIG.names[teamKey][i],
          x: p.x + p.width * fx,
          y: p.y + p.height * slot.y,
          vx: 0,
          vy: 0,
          stamina: 100,
          tackleAt: -9,
          kickAt: -9,
          homeX: p.x + p.width * fx,
          homeY: p.y + p.height * slot.y,
          flash: 0,
        });
      });
    }
    return out;
  }

  get homePlayers() {
    return this.players.filter((pl) => pl.team === 'home');
  }

  get awayPlayers() {
    return this.players.filter((pl) => pl.team === 'away');
  }

  get ballHolder() {
    return this.ball.holder;
  }

  startMatch() {
    this.phase = 'countdown';
    this.phaseT = 0;
    this.clock = CONFIG.matchSeconds;
    this.score = { home: 0, away: 0 };
    this.stats = {
      home: { shots: 0, passes: 0, goals: 0 },
      away: { shots: 0, passes: 0, goals: 0 },
      possession: { home: 0, away: 0 },
    };
    this.lastScorer = null;
    this.resetKickoff('home');
    this.events.push({ kind: 'whistle', at: performance.now() });
  }

  resetKickoff(kickoffTeam) {
    const p = CONFIG.pitch;
    this.ball = this._freshBall();
    for (const pl of this.players) {
      pl.x = pl.homeX;
      pl.y = pl.homeY;
      pl.vx = 0;
      pl.vy = 0;
      pl.stamina = Math.max(pl.stamina, 60);
    }
    // The kickoff team's forwards stand by the ball; the other team waits
    // outside the centre circle.
    const kickers = this.players.filter((pl) => pl.team === kickoffTeam && pl.role === 'FW');
    kickers[0].x = p.x + p.width / 2 - 26;
    kickers[0].y = p.y + p.height / 2;
    kickers[1].x = p.x + p.width / 2 + 26;
    kickers[1].y = p.y + p.height / 2 + 12;
    this.ball.holder = kickers[0];
    this.possession = kickoffTeam;
    this.controlled = kickoffTeam === 'home' ? kickers[0] : this._nearestOutfielder('home');
    this.ball.x = kickers[0].x;
    this.ball.y = kickers[0].y;
  }

  _nearestOutfielder(team) {
    let best = null;
    let bestD = Infinity;
    for (const pl of this.players) {
      if (pl.team !== team || pl.role === 'GK') continue;
      const d = dist(pl.x, pl.y, this.ball.x, this.ball.y);
      if (d < bestD) {
        bestD = d;
        best = pl;
      }
    }
    return best;
  }

  _goalX(team) {
    const p = CONFIG.pitch;
    return team === 'home' ? p.x + p.width : p.x; // the goal a team attacks
  }

  _goalCentre(team) {
    const p = CONFIG.pitch;
    return { x: this._goalX(team), y: p.y + p.height / 2 };
  }

  kickBall(from, tx, ty, power, lift) {
    const dx = tx - from.x;
    const dy = ty - from.y;
    const d = Math.hypot(dx, dy) || 1;
    this.ball.vx = (dx / d) * power;
    this.ball.vy = (dy / d) * power;
    this.ball.vz = lift;
    this.ball.holder = null;
    from.kickAt = this.phaseT;
    this.events.push({ kind: 'kick', at: performance.now() });
  }

  pass(from) {
    // Best teammate: the one most aligned with where the passer faces,
    // weighted by openness. Falls back to the nearest teammate.
    let best = null;
    let bestScore = -Infinity;
    const facing = { x: this.ball.vx, y: this.ball.vy };
    const fx = Math.hypot(facing.x, facing.y) > 1 ? facing.x : from.vx;
    const fy = Math.hypot(facing.x, facing.y) > 1 ? facing.y : from.vy;
    const fl = Math.hypot(fx, fy) || 1;
    for (const mate of this.players) {
      if (mate.team !== from.team || mate === from) continue;
      const dx = mate.x - from.x;
      const dy = mate.y - from.y;
      const d = Math.hypot(dx, dy) || 1;
      const align = (dx * fx + dy * fy) / (d * fl);
      const open = this._nearestOpponentDist(mate.x, mate.y);
      const score = align * 2 + open / 300 - d / 900;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return;
    const lead = 0.28;
    const tx = best.x + best.vx * lead;
    const ty = best.y + best.vy * lead;
    this.kickBall(from, tx, ty, CONFIG.ball.passPower, 40);
    this.stats[from.team].passes += 1;
    this.events.push({ kind: 'pass', at: performance.now() });
  }

  shoot(from) {
    const goal = this._goalCentre(from.team);
    const gy = goal.y + jitter(this.rng, 46);
    this.kickBall(from, goal.x, gy, CONFIG.ball.shotPower, 150);
    this.stats[from.team].shots += 1;
    this.events.push({ kind: 'shoot', at: performance.now() });
  }

  _nearestOpponentDist(x, y) {
    let best = Infinity;
    for (const pl of this.players) {
      if (pl.team === this.possession) continue;
      best = Math.min(best, dist(pl.x, pl.y, x, y));
    }
    return best;
  }

  _tryTackle(defender) {
    const holder = this.ball.holder;
    if (!holder || holder.team === defender.team) return;
    // Kickoff grace: no tackle in the first 1.2 s of play, so the team
    // kicking off gets a touch before the press arrives.
    if (this.phaseT < 1.2) return;
    if (this.phaseT - defender.tackleAt < CONFIG.player.tackleCooldown) return;
    if (dist(defender.x, defender.y, holder.x, holder.y) > CONFIG.player.tackleRange + 12) return;
    defender.tackleAt = this.phaseT;
    // A tackle wins the ball cleanly about two times in three; otherwise
    // the ball squirts loose and both teams chase it.
    if (this.rng() < 0.66) {
      this.ball.holder = defender;
      this.possession = defender.team;
      this.ball.x = defender.x;
      this.ball.y = defender.y;
      this.events.push({ kind: 'tackle', at: performance.now() });
    } else {
      const a = this.rng() * TAU;
      this.ball.holder = null;
      this.ball.vx = Math.cos(a) * 260;
      this.ball.vy = Math.sin(a) * 260;
      this.events.push({ kind: 'loose', at: performance.now() });
    }
  }

  _movePlayer(pl, tx, ty, dt, sprint) {
    const dx = tx - pl.x;
    const dy = ty - pl.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) {
      pl.vx *= 0.8;
      pl.vy *= 0.8;
      return;
    }
    const wantSprint = sprint && pl.stamina > 5;
    const speed = wantSprint ? CONFIG.player.sprintSpeed : CONFIG.player.walkSpeed;
    if (wantSprint) pl.stamina = Math.max(0, pl.stamina - CONFIG.player.staminaDrain * dt);
    else pl.stamina = Math.min(100, pl.stamina + CONFIG.player.staminaRegen * dt);
    const accel = 1400;
    pl.vx += (dx / d) * accel * dt;
    pl.vy += (dy / d) * accel * dt;
    const sp = Math.hypot(pl.vx, pl.vy);
    if (sp > speed) {
      pl.vx *= speed / sp;
      pl.vy *= speed / sp;
    }
  }

  _aiTarget(pl) {
    const p = CONFIG.pitch;
    const ball = this.ball;
    const dir = CONFIG.teams[pl.team].attackDir;
    const homeX = pl.homeX + dir * (ball.x - (p.x + p.width / 2)) * 0.32;
    const homeY = pl.homeY + (ball.y - (p.y + p.height / 2)) * 0.35;
    if (pl.role === 'GK') {
      const gx = pl.team === 'home' ? p.x + 26 : p.x + p.width - 26;
      const dive = ball.holder && ball.holder.team !== pl.team && Math.abs(ball.x - gx) < 260;
      return {
        x: gx + (dive ? dir * -30 : 0),
        y: clamp(ball.y, p.y + p.height / 2 - 70, p.y + p.height / 2 + 70),
        sprint: dive,
      };
    }
    const holder = ball.holder;
    if (holder && holder.team !== pl.team) {
      // Press: the two nearest outfielders chase the carrier, the rest
      // drop back toward their own half to cut the passing lanes.
      const mates = this.players.filter((q) => q.team === pl.team && q.role !== 'GK');
      const sorted = [...mates].sort((a, b) => dist(a.x, a.y, holder.x, holder.y) - dist(b.x, b.y, holder.x, holder.y));
      if (sorted[0] === pl || sorted[1] === pl) {
        return { x: holder.x, y: holder.y, sprint: dist(pl.x, pl.y, holder.x, holder.y) > 200 };
      }
      return { x: homeX - dir * 60, y: homeY, sprint: false };
    }
    if (holder && holder.team === pl.team) {
      if (holder === pl) {
        // The carrier dribbles upfield, away from the nearest opponent.
        const opp = this._nearestOpponent(holder.x, holder.y);
        const awayX = opp ? holder.x + (holder.x - opp.x) * 0.2 : holder.x + dir * 120;
        return { x: clamp(awayX, p.x + 30, p.x + p.width - 30), y: holder.y + jitter(this.rng, 8), sprint: false };
      }
      // Support: spread out ahead of the ball, one teammate always
      // offering a passing lane upfield.
      const ahead = holder.x + dir * 130;
      return { x: clamp(homeX * 0.5 + ahead * 0.5, p.x + 30, p.x + p.width - 30), y: homeY, sprint: false };
    }
    // Loose ball: everyone converges, nearest gets there first.
    return { x: ball.x, y: ball.y, sprint: true };
  }

  _nearestOpponent(x, y) {
    let best = null;
    let bestD = Infinity;
    for (const pl of this.players) {
      const d = dist(pl.x, pl.y, x, y);
      if (d < bestD) {
        bestD = d;
        best = pl;
      }
    }
    return best;
  }

  _stepPlayers(dt, input) {
    for (const pl of this.players) {
      let target;
      let sprint = false;
      if (pl.team === 'home' && pl === this.controlled && this.phase === 'play') {
        const mv = input.moveVector();
        target = { x: pl.x + mv.x * 100, y: pl.y + mv.y * 100 };
        sprint = input.sprint;
      } else if (this.phase === 'play') {
        const t = this._aiTarget(pl);
        target = t;
        sprint = t.sprint;
      } else {
        target = { x: pl.x, y: pl.y };
      }
      this._movePlayer(pl, target.x, target.y, dt, sprint);
      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;
      const p = CONFIG.pitch;
      pl.x = clamp(pl.x, p.x - 8, p.x + p.width + 8);
      pl.y = clamp(pl.y, p.y - 8, p.y + p.height + 8);
      if (pl.flash > 0) pl.flash -= dt;
      // Tackles happen whenever a defender closes on the carrier.
      if (this.phase === 'play') this._tryTackle(pl);
    }
    // The human always controls Ember's outfielder nearest the ball.
    if (this.phase === 'play') {
      const next = this._nearestOutfielder('home');
      if (next && next !== this.controlled) this.controlled = next;
    }
  }

  _stepBall(dt) {
    const b = this.ball;
    const p = CONFIG.pitch;
    if (b.holder) {
      b.x = b.holder.x + (b.holder.vx * 0.12 || 0);
      b.y = b.holder.y + 16;
      b.vx = 0;
      b.vy = 0;
      return;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const damp = Math.exp(-CONFIG.ball.friction * dt);
    b.vx *= damp;
    b.vy *= damp;
    if (b.z > 0 || b.vz > 0) {
      b.vz -= 520 * dt; // gravity pulls the shot back down
      b.z += b.vz * dt;
      if (b.z <= 0) {
        b.z = 0;
        b.vz = 0;
      }
    }
    const r = CONFIG.ball.radius;
    const goalTop = p.y + p.height / 2 - CONFIG.goal.mouth / 2;
    const goalBot = p.y + p.height / 2 + CONFIG.goal.mouth / 2;
    const inMouth = b.y > goalTop && b.y < goalBot;
    // Goal! The ball crossed the line inside the mouth.
    if (b.x < p.x - CONFIG.goal.depth && inMouth) {
      this._goal('away');
      return;
    }
    if (b.x > p.x + p.width + CONFIG.goal.depth && inMouth) {
      this._goal('home');
      return;
    }
    // Walls everywhere else: the ball stays in play.
    if (b.x < p.x + r) {
      b.x = p.x + r;
      b.vx = Math.abs(b.vx) * 0.55;
    }
    if (b.x > p.x + p.width - r) {
      b.x = p.x + p.width - r;
      b.vx = -Math.abs(b.vx) * 0.55;
    }
    if (b.y < p.y + r) {
      b.y = p.y + r;
      b.vy = Math.abs(b.vy) * 0.55;
    }
    if (b.y > p.y + p.height - r) {
      b.y = p.y + p.height - r;
      b.vy = -Math.abs(b.vy) * 0.55;
    }
    // A loose ball rolling to a stop gets picked up by the nearest player.
    const speed = Math.hypot(b.vx, b.vy);
    if (speed < 60) {
      for (const pl of this.players) {
        if (dist(pl.x, pl.y, b.x, b.y) < CONFIG.player.radius + r + 4) {
          b.holder = pl;
          this.possession = pl.team;
          b.vx = 0;
          b.vy = 0;
          break;
        }
      }
    }
  }

  _goal(team) {
    this.score[team] += 1;
    this.stats[team].goals += 1;
    this.lastScorer = team;
    this.phase = 'goal';
    this.phaseT = 0;
    this.banner = team === 'home' ? 'GOAL! EMBER SCORE!' : 'GOAL! TIDE SCORE!';
    this.cheer = 1;
    this.events.push({ kind: 'goal', at: performance.now(), team });
    this.ball.vx = 0;
    this.ball.vy = 0;
  }

  _aiDecide(dt) {
    // CPU players with the ball: pass or shoot on a short fuse, more
    // decisive the closer they are to goal.
    const holder = this.ball.holder;
    if (!holder || this.phase !== 'play') return;
    if (holder.team === 'home') return; // the human decides for Ember
    const goal = this._goalCentre(holder.team);
    const dGoal = dist(holder.x, holder.y, goal.x, goal.y);
    const fuse = holder.role === 'GK' ? 0.4 : 1.1;
    if (this.phaseT - holder.kickAt < fuse && holder.kickAt > 0) return;
    if (dGoal < 300 && this.rng() < 0.55) {
      this.shoot(holder);
      return;
    }
    if (this.rng() < 0.35) this.pass(holder);
  }

  update(dt, input) {
    this.phaseT += dt;
    this.cheer = Math.max(0, this.cheer - dt * 0.25);
    if (this.phase === 'title') {
      if (input.anyKey || input.consumeClick()) {
        this.startMatch();
        input.anyKey = false;
        input.clearQueue();
      }
      return;
    }
    if (this.phase === 'countdown') {
      if (this.phaseT > 1.6) {
        this.phase = 'play';
        this.phaseT = 0;
        this.events.push({ kind: 'whistle', at: performance.now() });
      }
      return;
    }
    if (this.phase === 'goal') {
      this._stepPlayers(dt, input);
      this._stepBall(dt);
      if (this.phaseT > 2.6) {
        this.phase = 'play';
        this.phaseT = 0;
        this.resetKickoff(this.lastScorer === 'home' ? 'away' : 'home');
      }
      return;
    }
    if (this.phase === 'over') {
      if (input.restartPressed || input.consumeClick()) {
        this.startMatch();
        input.clearQueue();
      }
      return;
    }
    // phase === 'play'
    this.clock -= dt;
    this.stats.possession[this.possession] += dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.phase = 'over';
      this.phaseT = 0;
      this.banner =
        this.score.home > this.score.away
          ? 'FULL TIME — EMBER WIN THE EMBER CUP!'
          : this.score.home < this.score.away
            ? 'FULL TIME — TIDE TAKE IT!'
            : 'FULL TIME — ALL SQUARE!';
      this.events.push({ kind: 'whistle-long', at: performance.now() });
      return;
    }
    const holder = this.ball.holder;
    if (holder && holder.team === 'home') {
      if (input.passPressed) this.pass(holder);
      else if (input.shootPressed) this.shoot(holder);
      const click = input.consumeClick();
      if (click) {
        // Click to kick toward the clicked point: a pass when a teammate
        // is near the line, otherwise a hopeful ball forward.
        this.kickBall(holder, click.x, click.y, CONFIG.ball.passPower, 30);
        this.events.push({ kind: 'pass', at: performance.now() });
      }
    }
    this._aiDecide(dt);
    this._stepPlayers(dt, input);
    this._stepBall(dt);
  }
}
