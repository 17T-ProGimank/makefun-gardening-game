// garden.js — the rules of Emberbrook Garden: planting, watering, harvesting,
// pests, soil, orders, the day cycle and the festival goal. No drawing here.

import {
  CROPS, CROP_BY_ID, FESTIVAL_COIN_GOAL, FESTIVAL_BEAUTY_GOAL,
  PLOT_COUNT, SEASON_DAYS, growthStage, orderReward, pickOrderCrop,
  weatherForDay,
} from './crops.js';

export const TOOLS = {
  trowel: { name: 'Trowel', hint: 'Click an empty bed to plant the selected seed.' },
  can: { name: 'Watering Can', hint: 'Click a bed to water it — watered crops grow overnight.' },
  hand: { name: 'Harvest Hand', hint: 'Click a sparkling ready crop to harvest it.' },
  compost: { name: 'Compost', hint: 'Click a pest to clear it, or any bed to restore its soil to 3 stars.' },
};

function emptyPlot() {
  return { crop: null, age: 0, moisture: 25, soil: 3, pest: false };
}

export function createGame() {
  const state = {
    day: 1,
    seasonDays: SEASON_DAYS,
    coins: 40,
    earned: 0,
    beauty: 0,
    seeds: {
      radish: 4, daisy: 3, carrot: 3, moonbean: 0, tulip: 2,
      tomato: 0, starberry: 0, corn: 0, sunflower: 0, pumpkin: 0,
    },
    basket: {},
    plots: Array.from({ length: PLOT_COUNT }, emptyPlot),
    orders: [makeOrder(1, 0), makeOrder(1, 1), makeOrder(1, 2)],
    tool: 'trowel',
    selectedSeed: 'radish',
    hover: -1,
    compost: 5,
    weather: weatherForDay(1),
    festivalMet: false,
    seasonOver: false,
    floats: [],
    confetti: [],
    log: [],
    lastSummary: null,
  };
  return state;
}

export function makeOrder(day, slot) {
  const crop = pickOrderCrop(day, slot);
  const qty = 2 + ((day + slot) % 3); // 2–4 of one crop
  return { cropId: crop.id, qty, reward: orderReward(crop, qty), filled: false };
}

export function cropOf(plot) {
  return plot.crop ? CROP_BY_ID[plot.crop] : null;
}

export function isReady(plot) {
  const crop = cropOf(plot);
  return !!crop && plot.age >= crop.days && !plot.pest;
}

export function plotStage(plot) {
  const crop = cropOf(plot);
  return crop ? growthStage(crop, plot.age) : -1;
}

// ---- actions: each returns a short message for the status bar ----

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop) return 'No such seed.';
  if (state.coins < crop.cost) return `Need ${crop.cost} coins for ${crop.name}.`;
  state.coins -= crop.cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
  return `Bought 1 ${crop.name} seed for ${crop.cost} coins.`;
}

export function selectSeed(state, cropId) {
  if (!CROP_BY_ID[cropId]) return;
  state.selectedSeed = cropId;
  state.tool = 'trowel';
}

export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (plot.crop) return 'That bed is already planted.';
  const cropId = state.selectedSeed;
  if ((state.seeds[cropId] || 0) <= 0) {
    return `No ${CROP_BY_ID[cropId].name} seeds left — buy more in the Seed Pouch.`;
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.age = 0;
  plot.pest = false;
  addFloat(state, index, `Planted ${CROP_BY_ID[cropId].name}`, '#2e7d32');
  return `Planted ${CROP_BY_ID[cropId].name} — ready in ${CROP_BY_ID[cropId].days} days.`;
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (!plot.crop) return 'Nothing planted here to water.';
  plot.moisture = 100;
  addFloat(state, index, 'Watered!', '#1565c0');
  return `${CROP_BY_ID[plot.crop].name} watered — it will grow tonight.`;
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (!plot.crop) return 'Nothing to harvest here.';
  if (plot.pest) return 'Aphids! Clear them with compost first.';
  const crop = CROP_BY_ID[plot.crop];
  if (plot.age < crop.days) {
    return `${crop.name} is not ready yet — ${crop.days - plot.age} day(s) to go.`;
  }
  let count = crop.yield;
  if (plot.soil >= 3) count += 1; // rich soil gives a bonus crop
  state.basket[crop.id] = (state.basket[crop.id] || 0) + count;
  if (crop.beauty > 0) state.beauty += crop.beauty * count;
  plot.soil = Math.max(0, plot.soil - 1); // harvest wears the soil down
  plot.crop = null;
  plot.age = 0;
  plot.moisture = 25;
  addFloat(state, index, `+${count} ${crop.name}`, '#e65100');
  checkFestival(state);
  return `Harvested ${count} ${crop.name}${crop.beauty ? ` (+${crop.beauty * count} beauty)` : ''}!`;
}

export function compostPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'No bed there.';
  if (state.compost <= 0) return 'Out of compost — you get +2 every morning.';
  if (plot.pest) {
    plot.pest = false;
    state.compost -= 1;
    addFloat(state, index, 'Pests cleared!', '#6a1b9a');
    return 'Aphids cleared — the crop can grow again.';
  }
  if (plot.soil >= 3) return 'This soil is already at 3 stars.';
  plot.soil = 3;
  state.compost -= 1;
  addFloat(state, index, 'Soil restored!', '#6a1b9a');
  return 'Soil restored to 3 stars — richer harvests here.';
}

export function applyTool(state, index) {
  if (index < 0 || index >= state.plots.length) return 'Click a garden bed.';
  switch (state.tool) {
    case 'trowel': return plantSeed(state, index);
    case 'can': return waterPlot(state, index);
    case 'hand': return harvestPlot(state, index);
    case 'compost': return compostPlot(state, index);
    default: return '';
  }
}

// ---- selling & orders ----

export function basketValue(state) {
  let total = 0;
  for (const [id, count] of Object.entries(state.basket)) {
    const crop = CROP_BY_ID[id];
    total += crop.sell * count * (crop.bounty ? 2 : 1);
  }
  return total;
}

export function sellBasket(state) {
  const total = basketValue(state);
  if (total <= 0) return 'Your basket is empty — harvest something first.';
  const kinds = Object.keys(state.basket).length;
  state.coins += total;
  state.earned += total;
  state.basket = {};
  checkFestival(state);
  return `Sold ${kinds} kind(s) of produce for ${total} coins!`;
}

export function fillOrder(state, slot) {
  const order = state.orders[slot];
  if (!order || order.filled) return 'That order is already filled.';
  const have = state.basket[order.cropId] || 0;
  if (have < order.qty) {
    return `Need ${order.qty - have} more ${CROP_BY_ID[order.cropId].name} in your basket.`;
  }
  state.basket[order.cropId] -= order.qty;
  if (state.basket[order.cropId] <= 0) delete state.basket[order.cropId];
  order.filled = true;
  state.coins += order.reward;
  state.earned += order.reward;
  state.beauty += 2; // the market loves a full order
  checkFestival(state);
  return `Order filled! +${order.reward} coins, +2 beauty.`;
}

// ---- the day cycle ----

export function endDay(state) {
  const lines = [];
  const rainy = state.weather === 'rain';
  let grew = 0;
  let ready = 0;
  let newPests = 0;

  for (const plot of state.plots) {
    if (!plot.crop) continue;
    if (plot.pest) continue; // aphids stop growth
    if (rainy) plot.moisture = 100;
    if (plot.moisture > 0) {
      plot.age += 1;
      grew += 1;
    }
    plot.moisture = Math.max(0, plot.moisture - 40);
    const crop = CROP_BY_ID[plot.crop];
    if (plot.age >= crop.days) ready += 1;
  }

  // Aphids appear on a random planted bed on about a third of nights.
  const planted = state.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.crop && !p.pest);
  const activePests = state.plots.filter((p) => p.pest).length;
  if (planted.length > 0 && activePests < 3 && Math.random() < 0.35) {
    const pick = planted[Math.floor(Math.random() * planted.length)];
    pick.p.pest = true;
    newPests = 1;
    lines.push(`Aphids appeared on a ${CROP_BY_ID[pick.p.crop].name} bed — clear them with compost!`);
  }

  state.compost = Math.min(9, state.compost + 2);
  state.day += 1;
  state.weather = weatherForDay(state.day);

  // A fresh order replaces each filled one every morning.
  state.orders = state.orders.map((o, slot) =>
    (o.filled ? makeOrder(state.day, slot) : o));

  if (rainy) lines.push('Rain watered every bed for free.');
  lines.push(`${grew} crop(s) grew overnight.`);
  if (ready > 0) lines.push(`${ready} crop(s) are ready to harvest — look for the sparkles!`);
  lines.push('+2 compost delivered.');
  if (state.day > state.seasonDays) {
    state.seasonOver = true;
    lines.push('The season is over — the festival judges your garden!');
  }
  checkFestival(state);

  const summary = { day: state.day - 1, lines, rainy, grew, ready, newPests };
  state.lastSummary = summary;
  state.log.push(summary);
  return summary;
}

export function checkFestival(state) {
  if (state.earned >= FESTIVAL_COIN_GOAL && state.beauty >= FESTIVAL_BEAUTY_GOAL) {
    state.festivalMet = true;
  }
  return state.festivalMet;
}

export function festivalProgress(state) {
  const coinPart = Math.min(1, state.earned / FESTIVAL_COIN_GOAL);
  const beautyPart = Math.min(1, state.beauty / FESTIVAL_BEAUTY_GOAL);
  return (coinPart + beautyPart) / 2;
}

// ---- staging helpers: used by main.js ?shot= states ----

export function stagePlot(state, index, cropId, age, moisture = 90, soil = 3, pest = false) {
  const plot = state.plots[index];
  plot.crop = cropId;
  plot.age = age;
  plot.moisture = moisture;
  plot.soil = soil;
  plot.pest = pest;
}

export function addFloat(state, index, text, color) {
  const col = index % 6;
  const row = Math.floor(index / 6);
  state.floats.push({
    x: 21 + col * 114 + 54,
    y: 18 + row * 114 + 30,
    text, color, life: 1,
  });
  if (state.floats.length > 24) state.floats.shift();
}

export function spawnConfetti(state, count = 120) {
  const colors = ['#ff7043', '#ffd54f', '#66bb6a', '#42a5f5', '#ab47bc', '#ec407a'];
  for (let i = 0; i < count; i += 1) {
    state.confetti.push({
      x: Math.random() * 720,
      y: -20 - Math.random() * 200,
      vy: 1 + Math.random() * 2.2,
      vx: (Math.random() - 0.5) * 1.2,
      size: 5 + Math.random() * 6,
      color: colors[i % colors.length],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.1,
    });
  }
}

export { CROPS };
