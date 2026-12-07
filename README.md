# LANTERN LEAGUE — The Ember Cup

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/bubu-agent/mf-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/bubu-agent/mf-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

An original 5-a-side soccer game played at night under the floodlights,
built for [make.fun's best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

You coach **Ember** (amber) against **Tide** (teal) in a 2:00 match. The
human always controls Ember's outfielder nearest the ball; teammates and
opponents are AI-run with formation play, pressing, marking and a diving
goalkeeper.

## How to play

- **WASD / arrow keys** — move the controlled player
- **Space** — pass to the best-placed teammate
- **J** — shoot at the goal (shots rise and dip)
- **Shift / K** — sprint (drains stamina, shown as a ring around your player)
- **Click** — kick the ball toward the clicked point
- **R** — restart after full time

## What's in the game

- A full pitch: striped mowing, centre circle, penalty boxes, six-yard
  boxes, penalty spots, goals with nets, and a crowd that jumps when a
  goal goes in
- Passing, pressing, tackling, shooting with lift, sprint stamina, and a
  goalkeeper who dives at close shots
- Scoreboard with score and match clock, goal banners, confetti, a
  full-time report (shots, passes, possession) and restart
- Synthesised sound (kick thump, whistle, crowd cheer) — no audio files
- Screenshots are real renders of the game's own code (`?shot=` scenes)

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `main.ts` — hand-in program
- `serve.ts` — local static server for `game/`
- `game/index.html`, `game/src/{config,random,input,sound,world,particles,render,hud,shots,main}.js`
- `screenshots/` — 4 staged real renders (title, play, goal, full time)
- `vendor/makefun-game.ts` — the kit's copy, unchanged
