# 🌻 Sunpetal Acres — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/17T-ProGimank/makefun-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/17T-ProGimank/makefun-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

[![make.fun](https://img.shields.io/badge/make.fun-bounty-7cb342)](https://make.fun/c/best-gardening-game-20261201-2200)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node 22](https://img.shields.io/badge/Node-22%2B-339933)](https://nodejs.org/)

> Built for the [best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200) on [make.fun](https://make.fun/r/m4psg5rh) — referral code `m4psg5rh`.

Plant, water, harvest — and earn the Sunpetal Star before the 14-day season ends.

## How to play

Serve `game/` with any static server (`node serve.ts`, then open
http://localhost:8080) and play with mouse and keyboard — no network, no build step.

- **Plant** with the trowel (key `1`): pick a seed in the Seed Shop, click an empty bed.
- **Water** with the watering can (key `2`): a crop only grows on days its bed stays moist.
- **Harvest** with the harvest hand (key `3`): pick crops that are Ready!, then sell the basket (`S`).
- **Compost** (key `4`): enrich a bed's soil. Harvesting wears soil down; rich soil (★★★)
  grows a bonus point each watered day.
- **End Day** (`Enter`): night passes, watered crops grow, moisture drains. Rain waters every
  bed for free.

## The season's choices

Six crops pay off on different schedules — fast cheap Sunpetal Radishes (2 watered days)
up to slow, precious Golden Pumpkins (6 days). **Ember Tomatoes are the season's bounty crop
and pay double.** Water and soil carry between days, so the real choice is what to plant now
versus what the season rewards: a quick radish for coins today, or a pumpkin that needs six
watered days before the season ends on day 14? Earn 250🪙 to win the Sunpetal Star.

## Layout

- `game/index.html` — the page; `game/css/garden.css` — the look
- `game/js/crops.js` — crop definitions, bounty crop, season rules
- `game/js/garden.js` — garden state: plots, moisture, soil, days, weather, selling
- `game/js/render.js` — canvas drawing: beds, plants at every growth stage, the watering can
- `game/js/ui.js` — side panels: tools, seed shop, harvest basket, season calendar, log
- `game/js/input.js` — mouse + keyboard play
- `game/js/main.js` — boots the game; `?demo=1..4` opens showcase gardens for screenshots
- `main.ts` — the hand-in program (Node 22, stdlib only): copies `game/` + `screenshots/`
  to `/output` and writes `/output/dossier.json`

## License

MIT — see [LICENSE](LICENSE).
