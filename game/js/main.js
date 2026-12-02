// main.js — boots Emberbrook Garden: builds the game state, wires input and UI,
// runs the animation loop, and stages deterministic states for screenshots
// (?shot=cover | planting | harvest | festival). No ?shot= means a fresh Day 1 game.

import { CROPS, CROP_BY_ID, SEASON_DAYS } from './crops.js';
import {
  checkFestival, createGame, endDay, makeOrder, selectSeed, spawnConfetti,
  stagePlot,
} from './garden.js';
import { drawGarden, updateEffects } from './render.js';
import { attachCanvasInput, attachKeyboard, attachToolButtons } from './input.js';
import { initUI, refreshAll, refreshTools, setStatus, showDaySummary, showFestival } from './ui.js';

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const state = createGame();

initUI(state, { onEndDay });
attachCanvasInput(canvas, state, (message) => {
  setStatus(message);
  refreshAll(state);
});
attachKeyboard(state, {
  onToolChange: (tool) => {
    refreshTools(state);
    setStatus(`${tool === 'can' ? 'Watering Can' : tool === 'trowel' ? 'Trowel' : tool === 'hand' ? 'Harvest Hand' : 'Compost'} selected.`);
  },
  onSeedSelect: (cropId) => {
    selectSeed(state, cropId);
    setStatus(`${CROP_BY_ID[cropId].name} selected — plant it with the trowel.`);
    refreshAll(state);
  },
  onEndDay,
  onSell: () => {
    import('./garden.js').then(({ sellBasket }) => {
      setStatus(sellBasket(state));
      refreshAll(state);
    });
  },
});
attachToolButtons(state, (tool) => {
  refreshTools(state);
  setStatus(`${tool} selected.`);
});

function onEndDay() {
  if (state.seasonOver) {
    showFestival(state);
    return;
  }
  const summary = endDay(state);
  refreshAll(state);
  showDaySummary(state, summary);
  if (state.festivalMet && state.day <= SEASON_DAYS) {
    spawnConfetti(state, 60);
  }
}

// ---- game loop: animate sparkles, droplets, floats and confetti ----
let lastT = 0;
function frame(now) {
  const dt = Math.min(50, now - lastT);
  lastT = now;
  updateEffects(state, dt);
  drawGarden(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- screenshot staging: deterministic states built with the game's own code ----

function plantRow(state, row, plan) {
  plan.forEach(([cropId, age, moisture, soil, pest], col) => {
    stagePlot(state, row * 6 + col, cropId, age, moisture, soil, pest);
  });
}

function stageCover() {
  // Day 6, mid-season: all 30 beds planted at mixed stages, watering can in
  // hand, gardener watering a bed with droplets, rain in the forecast.
  state.day = 6;
  state.weather = 'rain';
  state.coins = 187;
  state.earned = 187;
  state.beauty = 24;
  state.tool = 'can';
  state.selectedSeed = 'tomato';
  state.hover = 14;
  state.compost = 6;
  state.seeds = { radish: 3, daisy: 2, carrot: 4, moonbean: 3, tulip: 2, tomato: 2, starberry: 1, corn: 2, sunflower: 1, pumpkin: 1 };
  state.basket = { radish: 3, carrot: 2, tomato: 1 };
  state.orders = [
    { cropId: 'tomato', qty: 2, reward: 48, filled: false },
    { cropId: 'carrot', qty: 3, reward: 45, filled: true },
    { cropId: 'tulip', qty: 2, reward: 27, filled: false },
  ];
  plantRow(state, 0, [
    ['radish', 2, 95, 3, false], ['daisy', 2, 90, 3, false], ['carrot', 2, 85, 2, false],
    ['moonbean', 3, 95, 3, false], ['tulip', 2, 80, 3, false], ['tomato', 3, 90, 3, false],
  ]);
  plantRow(state, 1, [
    ['carrot', 1, 70, 3, false], ['radish', 0, 60, 3, false], ['starberry', 4, 95, 3, false],
    ['corn', 3, 85, 2, false], ['sunflower', 2, 75, 3, false], ['pumpkin', 4, 90, 3, false],
  ]);
  plantRow(state, 2, [
    ['tomato', 1, 65, 3, false], ['moonbean', 1, 70, 3, false], ['daisy', 1, 100, 3, false],
    ['carrot', 3, 95, 3, false], ['radish', 2, 55, 2, true], ['tulip', 3, 90, 3, false],
  ]);
  plantRow(state, 3, [
    ['sunflower', 4, 90, 3, false], ['corn', 2, 80, 3, false], ['starberry', 2, 85, 3, false],
    ['pumpkin', 2, 75, 2, false], ['tomato', 4, 100, 3, false], ['moonbean', 2, 70, 3, false],
  ]);
  plantRow(state, 4, [
    ['radish', 1, 60, 3, false], ['carrot', 0, 55, 3, false], ['daisy', 0, 65, 3, false],
    ['tulip', 1, 70, 3, false], ['corn', 4, 90, 3, false], ['sunflower', 5, 95, 3, false],
  ]);
}

function stagePlanting() {
  // Day 1: trowel selected, seed pouch full, mostly fresh beds, a few sprouts.
  state.tool = 'trowel';
  state.selectedSeed = 'radish';
  state.hover = 7;
  state.seeds = { radish: 6, daisy: 4, carrot: 4, moonbean: 2, tulip: 3, tomato: 2, starberry: 1, corn: 2, sunflower: 2, pumpkin: 1 };
  stagePlot(state, 0, 'radish', 0, 80, 3);
  stagePlot(state, 1, 'daisy', 0, 80, 3);
  stagePlot(state, 6, 'carrot', 0, 75, 3);
  stagePlot(state, 7, 'radish', 0, 85, 3);
}

function stageHarvest() {
  // Day 12: many ready crops sparkling, basket full, two orders fulfilled.
  state.day = 12;
  state.weather = 'sunny';
  state.coins = 260;
  state.earned = 260;
  state.beauty = 38;
  state.tool = 'hand';
  state.selectedSeed = 'pumpkin';
  state.hover = 16;
  state.compost = 4;
  state.seeds = { radish: 2, daisy: 1, carrot: 2, moonbean: 1, tulip: 1, tomato: 1, starberry: 0, corn: 1, sunflower: 1, pumpkin: 0 };
  state.basket = { radish: 6, carrot: 5, tomato: 4, moonbean: 4, tulip: 3, starberry: 2, corn: 2 };
  state.orders = [
    { cropId: 'pumpkin', qty: 2, reward: 72, filled: true },
    { cropId: 'tomato', qty: 3, reward: 72, filled: true },
    { cropId: 'sunflower', qty: 2, reward: 36, filled: false },
  ];
  plantRow(state, 0, [
    ['radish', 2, 70, 2, false], ['daisy', 2, 65, 2, false], ['carrot', 3, 80, 2, false],
    ['moonbean', 3, 75, 3, false], ['tulip', 3, 70, 2, false], ['tomato', 4, 85, 2, false],
  ]);
  plantRow(state, 1, [
    ['starberry', 4, 80, 3, false], ['corn', 5, 85, 2, false], ['sunflower', 5, 90, 3, false],
    ['pumpkin', 6, 95, 3, false], ['radish', 1, 60, 3, false], ['carrot', 2, 65, 3, false],
  ]);
  plantRow(state, 2, [
    ['tomato', 4, 90, 2, false], ['moonbean', 2, 60, 3, false], ['daisy', 1, 55, 3, false],
    ['tulip', 2, 70, 3, false], ['corn', 3, 75, 3, false], ['pumpkin', 3, 70, 2, false],
  ]);
  plantRow(state, 3, [
    ['carrot', 3, 80, 2, false], ['radish', 2, 70, 2, false], ['starberry', 3, 75, 3, false],
    ['sunflower', 4, 85, 3, false], ['tomato', 2, 65, 3, false], ['moonbean', 3, 80, 2, false],
  ]);
  plantRow(state, 4, [
    ['pumpkin', 5, 90, 3, false], ['corn', 4, 80, 2, false], ['tulip', 3, 75, 2, false],
    ['daisy', 2, 65, 3, false], ['carrot', 1, 55, 3, false], ['radish', 0, 50, 3, false],
  ]);
}

function stageFestival() {
  // Day 14: goal met, festival banner up, confetti falling, garden in full bloom.
  state.day = 14;
  state.weather = 'sunny';
  state.coins = 320;
  state.earned = 320;
  state.beauty = 45;
  state.tool = 'hand';
  state.selectedSeed = 'sunflower';
  state.hover = 10;
  state.compost = 7;
  state.seeds = { radish: 2, daisy: 3, carrot: 2, moonbean: 2, tulip: 2, tomato: 1, starberry: 1, corn: 1, sunflower: 2, pumpkin: 1 };
  state.basket = { sunflower: 4, tulip: 3, daisy: 5, tomato: 2, starberry: 2 };
  state.orders = [
    { cropId: 'sunflower', qty: 2, reward: 36, filled: true },
    { cropId: 'tulip', qty: 3, reward: 40, filled: true },
    { cropId: 'daisy', qty: 4, reward: 30, filled: true },
  ];
  plantRow(state, 0, [
    ['sunflower', 5, 95, 3, false], ['tulip', 3, 90, 3, false], ['daisy', 2, 85, 3, false],
    ['sunflower', 4, 90, 3, false], ['tulip', 2, 80, 3, false], ['daisy', 1, 75, 3, false],
  ]);
  plantRow(state, 1, [
    ['tomato', 4, 90, 2, false], ['starberry', 4, 85, 3, false], ['sunflower', 5, 95, 3, false],
    ['tulip', 3, 90, 3, false], ['daisy', 2, 80, 3, false], ['corn', 5, 85, 2, false],
  ]);
  plantRow(state, 2, [
    ['pumpkin', 6, 95, 3, false], ['sunflower', 3, 85, 3, false], ['tomato', 3, 80, 3, false],
    ['daisy', 2, 75, 3, false], ['tulip', 1, 70, 3, false], ['starberry', 2, 80, 3, false],
  ]);
  plantRow(state, 3, [
    ['carrot', 3, 85, 2, false], ['radish', 2, 80, 2, false], ['moonbean', 3, 85, 3, false],
    ['sunflower', 5, 95, 3, false], ['tulip', 3, 90, 3, false], ['daisy', 2, 80, 3, false],
  ]);
  plantRow(state, 4, [
    ['sunflower', 4, 90, 3, false], ['pumpkin', 4, 85, 2, false], ['corn', 4, 80, 2, false],
    ['tomato', 4, 90, 2, false], ['starberry', 3, 85, 3, false], ['daisy', 1, 75, 3, false],
  ]);
  checkFestival(state);
  spawnConfetti(state, 140);
  showFestival(state);
}

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot === 'cover') stageCover();
else if (shot === 'planting') stagePlanting();
else if (shot === 'harvest') stageHarvest();
else if (shot === 'festival') stageFestival();
refreshAll(state);
if (shot) {
  setStatus(
    shot === 'cover' ? 'Day 6 — the garden is in full swing. Water the thirsty beds!'
      : shot === 'planting' ? 'Day 1 — pick a seed and plant your first bed.'
      : shot === 'harvest' ? 'Day 12 — so many ready crops! Harvest them, then sell.'
      : 'Day 14 — the Emberbrook Festival is here!',
  );
}

// Handy for Builder 2's smoke test and debugging.
window.Emberbrook = { state, CROPS, SEASON_DAYS };
