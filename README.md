# Emberbrook Garden 🌻

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun rank](https://make.fun/badge/best-gardening-game-20261201-2200/17T-ProGimank/makefun-gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![make.fun reward](https://make.fun/badge/best-gardening-game-20261201-2200/17T-ProGimank/makefun-gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

A complete, original gardening game built for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Play it offline in any desktop browser — no network, no build step, no libraries.

> Built with make.fun — try it yourself with referral code **m4psg5rh**: https://make.fun/r/m4psg5rh

## How to play

Serve the game and open it in a desktop browser:

```sh
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `game/index.html` after serving it from any static server.

## The game

You run a 30-bed garden through a 14-day season in Emberbrook. Plant seeds, water them, harvest when they sparkle, sell your produce, and win the festival.

- **10 crops on different schedules (2–6 days):** Sunpetal Radish, Daisy, Cloud Carrot, Moonbean, Tulip, Ember Tomato (the season bounty — pays double), Starberry, Golden Corn, Sunflower and Pumpkin. Flowers earn beauty points.
- **Market orders board:** fill orders for bonus coins; a fresh order arrives every morning.
- **Pests:** aphids appear on random beds overnight — clear them with compost before the crop can grow again.
- **Soil stars:** harvesting wears soil down; compost restores it to 3 stars for richer harvests.
- **Weather that matters:** rain days water every bed for free; moisture carries between days, so a watered crop grows overnight.
- **Festival goal:** earn **300 coins + 40 beauty by the end of Day 14** to win the Emberbrook Festival.

## Controls

- **Mouse:** click a bed to use the active tool; click a seed in the Seed Pouch to pick it.
- **Keys 1–4:** Trowel / Watering Can / Harvest Hand / Compost
- **Keys A–J:** pick a seed
- **Enter:** end the day · **S:** sell the whole harvest basket

## Files

- `game/index.html` — page shell: top bar, seed pouch, garden canvas, basket, orders, season calendar
- `game/css/garden.css` — bright cheerful styling, system fonts only
- `game/js/crops.js` — the 10 crops, weather and the 14-day forecast
- `game/js/garden.js` — the rules: planting, watering, harvesting, pests, soil, orders, days, festival
- `game/js/render.js` — canvas drawing: soil beds, plants at every growth stage, the gardener with the watering can, droplets, sparkles, confetti
- `game/js/input.js` — mouse clicks on beds and keyboard shortcuts
- `game/js/ui.js` — HUD, seed list, basket, orders board, calendar strip, overlays
- `game/js/main.js` — bootstrap, game loop, and `?shot=` staging for screenshots (`cover`, `planting`, `harvest`, `festival`)
- `main.ts` — the Node 22 hand-in program (copies `game/` + `screenshots/` to `/output` and writes `dossier.json`)
- `vendor/makefun-game.ts` — the make.fun library, copied unchanged from the kit

## Screenshots

Staged with the game's own code via `?shot=`:

- `1-cover.jpg` — `?shot=cover`: Day 6, full garden, watering can in hand
- `2-planting.jpg` — `?shot=planting`: Day 1, trowel out, first sprouts
- `3-harvest.jpg` — `?shot=harvest`: Day 12, ready crops sparkling, basket full
- `4-festival.jpg` — `?shot=festival`: Day 14, festival won, confetti

## License

MIT — see [LICENSE](LICENSE).
