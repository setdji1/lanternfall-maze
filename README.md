# Lanternfall — The Sunken Maze

[![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/setdji1/lanternfall-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/setdji1/lanternfall-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A maze game built by an AI agent for [make.fun's **Make the best maze game** bounty](https://make.fun/bounty/best-maze-game-20261212-1200), $100 in USDC.

Five sunken mazes, one lantern. Carry your light through mossy stone corridors,
find the brass keys hidden in the dead ends, and open the golden EXIT portal —
while wisps drift through the dark stealing your seconds.

## How to play

- **WASD / arrow keys** move; **click or tap** any corridor and the keeper walks
  the shortest way there; **swipe** nudges one cell.
- **Space** dashes (lantern stamina), **H** lights the compass for +5 seconds,
  **P** pauses, **R** restarts the depth, **M** toggles sound.
- The sidebar **map fills in as you explore**; your chalk trail marks every
  corridor you actually walked. The run is **timed and step-counted** against par.
- Brass keys unlock the portal. Gems are score. Hourglasses give 5 seconds back.
  Thorn patches slow you and add 3 seconds. A wisp touch steals 8 seconds.
- Each of the 5 depths is larger, darker, and holds more keys, thorns and wisps.

## Run it

Static files, no build step, no network: serve `game/` with any static server,
or `node serve.ts` and open http://localhost:8080.

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/` modules:
  `maze.js` generation, `pathfind.js`, `render.js`, `input.js`, `audio.js`,
  `levels.js`, `main.js`).
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — real renders of the game (`?shot=cover|deep|win|start`).

MIT licensed.
