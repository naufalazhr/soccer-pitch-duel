# Pitch Duel

A top-down five-a-side arcade soccer game, built for the make.fun bounty `best-soccer-game-20261207-1600`.

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/naufalazhr/soccer-pitch-duel/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/naufalazhr/soccer-pitch-duel/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

## Play

```
node serve.ts
```

Then open http://localhost:8080. WASD or arrows move, the mouse aims, hold the left button to power a shot, SPACE passes, SHIFT sprints, R restarts after full time.

## How it is built

- `game/src/config.js` — pitch, kit colours and match constants
- `game/src/random.js` — a seeded PRNG, so a scene always looks the same
- `game/src/world.js` — the deterministic simulation: players, ball, goals, clock
- `game/src/render.js` — the whole look: pitch, goals, kits, ball, scoreboard, screens
- `game/src/input.js` — keyboard and mouse, mapped to the logical canvas
- `game/src/shots.js` — the autopilot scenes behind the screenshots
- `game/src/main.js` — canvas sizing, the fixed-step loop and the shot mode

Licensed under the MIT license.
