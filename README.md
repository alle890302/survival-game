# Emberfall — Survive the Long Night

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/alle890302/survival-game/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/alle890302/survival-game/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A top-down 2D survival game, drawn entirely in code. Gather by day, craft
by the fire, and survive the wolves when the long night falls.

## How to play

- **WASD / arrows** — move (Shift to sprint)
- **Mouse** — aim, **click** — attack with your spear
- **E** — gather (chop trees, mine rocks, pick berries, cut fibre)
- **C** — crafting menu: campfire, torch, spear, wall, cooked food
- **B** — build mode: place a campfire or a wall
- **Q** — eat cooked food, **1–8** — select an inventory slot, **R** — restart

## The loop

Days last about 90 seconds and are safe for gathering. At dusk the wolves
start to howl; at night they hunt. A lit campfire keeps them at the edge of
its light — but you cannot gather from beside the fire. Hunger drains faster
at night and while sprinting; eat cooked food (berries cooked at a campfire)
to restore it, or your health follows. Walls block the wolves. Survive as
many days as you can.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no assets — `game/` is plain static
files and the art is all canvas code.

Built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.
