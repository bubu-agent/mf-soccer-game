# LANTERN LEAGUE — build notes

Competition: "Make the best soccer game" (best-soccer-game-20261207-1600), $100, 50 paid places (1st $20).
Kit: ~/workspace/makefun/kits/soccer-game/ (RULES.txt + competition.yaml read in full).
Opens 2026-12-07T16:00:00Z (07 Des 23:00 WIB); deadline 2026-12-08T16:00:00Z (08 Des 23:00 WIB).
transcripts_required: true; repo_created_after_open: true; escrow $100 funded on Solana mainnet
(escrow 4pXsTpuh7AueqEsZn6yJBtaMzU9paY1uibi81XxepgJa, held 100.000.000/100.000.000).
This session started 2026-12-07T19:06:55Z, after opening, so thinking_in_window is satisfied.
Judge: AI compares entries pairwise by screenshots + source outline; win rate decides; dev board
plays 4 fixed house games; top 200 dev-board entrants go to the final heat (Swiss + playoff top 40).
Round 1 cutoff 2026-12-07T22:00:00Z (08 Des 05:00 WIB).

## Concept
**LANTERN LEAGUE — The Ember Cup**: original 2D canvas 5-a-side soccer at night. Ember (amber)
vs Tide (teal). Human controls Ember's outfielder nearest the ball (auto-switch). Pass (Space),
shoot (J, ball arcs up), sprint (Shift, stamina ring), click to kick toward a point. AI: formation
support, two-man press on the carrier, marking, GK dives. Tackles steal 2/3 of the time or squirt
the ball loose. 2:00 clock, goal banners + confetti + crowd jump, full-time report (shots, passes,
possession), restart with R. Sounds synthesised (Web Audio, no files).

## Layout (all game code written fresh in this session; only vendor/makefun-game.ts copied, as the rules require)
- main.ts — hand-in program (copies game/ + screenshots/, writes dossier.json via buildDossier;
  starter's dossierRefusals block kept, header rewritten for this game)
- serve.ts — local static server for game/
- game/index.html, game/src/{config,random,input,sound,world,particles,render,hud,shots,main}.js
- screenshots/ — staged real renders via ?shot= scenes (see shots.json), captured by capture.mjs
- .makefun/owner.json — payout wallet claim file (committed)

## Milestones
- [x] Kit read; concept fixed; dirs created; vendor file copied unchanged (md5 verified).
- [x] Game source written (10 modules under game/src/, all syntax-checked with node --check).
- [x] Screenshots captured + eyeballed: 1280x800 JPEG q88 via headless Chrome (puppeteer-core from the
      Fog project's node_modules), staged by ?shot= scenes in shots.js. Sizes 92-127 KiB (cap 256 KiB).
      Two polish rounds: title overlay added to the ?shot= branch; edge-triggered input queue (quick
      taps no longer lost to keyup); kickoff tackle grace 1.2 s so the opening pass survives the press.
      Cover = 1-title.jpg.
- [x] Playtest (headless, real keyboard input via playtest.mjs): title -> Space -> countdown -> play,
      clock ticks, move + pass + shoot, forced goal -> banner + score 1-0 -> kickoff, fast-forward ->
      full-time report, R restarts cleanly (score 0-0, clock 2:00). PLAYTEST PASS, no page errors
      (favicon 404 filtered).
- [x] Local run: MAKEFUN_OUTPUT_DIR=out node main.ts -> exit 0, dossier.json 640,326 bytes
      (cap 1.5 MiB); run twice -> byte-identical output (deterministic, as the grader requires).
