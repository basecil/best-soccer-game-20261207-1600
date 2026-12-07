[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/basecil/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/basecil/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Tidewater Derby — 5v5 full match, 90-minute clock, charged shots, pressing AI

A complete soccer game for the [make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600): harbour rivals Tidewater (teal) and Emberfall (red) under floodlights, in front of a crowd that erupts when the ball crosses the line.

**10 numbered players** (5v5 with diving goalkeepers), a **marked striped pitch** with penalty boxes, centre circle and corner arcs, **2 netted goals**, a broadcast **scoreboard and 90-minute clock**, and a match that ends at full time with a result panel and rematch. Depth: travelling **passes**, **through balls** into space, **charged shots that rise** over the keeper, **stamina sprint**, **pressing and marking AI**, teammate runs, interceptions, post rebounds, throw-ins, goal celebrations with confetti, **3 difficulties**, pause, and synthesized whistle/kick/post/crowd audio — no files, no network.

Play it: serve `game/` with any static server (`node serve.ts`, then http://localhost:8080) in a desktop browser. WASD/arrows move, Shift sprint, Space pass, Q through ball, hold K to charge a shot, E switch/tackle, mouse aims and click passes, 1/2/3 difficulty, P pause, M mute, R restart.

`main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library.
