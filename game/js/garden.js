// garden.js — the garden's state and rules: plots, moisture and soil that
// carry between days, planting, watering, harvesting, weather and the day cycle.

import { BOUNTY_CROP_ID, COMPOST_COST, CROPS, SEASON_DAYS, SEASON_GOAL_COINS, STARTING_COINS, stageFor } from './crops.js';

export const BED_ROWS = 4;
export const BED_COLS = 6;
export const PLOT_COUNT = BED_ROWS * BED_COLS;
export const MOISTURE_DECAY = 45;
export const WILT_AFTER_READY_DAYS = 2;

// Weather is deterministic per day so a demo garden always looks the same.
export function weatherForDay(day) {
  const roll = (day * 2654435761) % 100;
  if (roll < 18) return 'rain';
  if (roll < 45) return 'cloud';
  return 'sun';
}

export const WEATHER_LABEL = { sun: 'Sunny', cloud: 'Cloudy', rain: 'Rainy' };

export function newPlot() {
  return {
    cropId: null, // crop id or null when the plot is empty
    points: 0, // watered growth points earned so far
    moisture: 0, // 0..100, carries between days, drains overnight
    fertility: 2, // 0..3 stars of soil; harvests wear it down
    readyDays: 0, // days a ready crop has waited unharvested
    wilted: false,
  };
}

export function newGarden() {
  return {
    day: 1,
    coins: STARTING_COINS,
    earned: 0, // coins earned from selling this season
    seeds: { radish: 3, moonbean: 2, carrot: 1, tomato: 0, starberry: 0, pumpkin: 0 },
    harvest: {}, // crop id -> count in the harvest basket
    compost: 1,
    plots: Array.from({ length: PLOT_COUNT }, () => newPlot()),
    log: ['Welcome to Sunpetal Acres! Plant a seed, water it, harvest it.'],
    over: false,
    lastRain: false,
  };
}

export function plotCrop(plot) {
  return plot.cropId ? CROPS[plot.cropId] : null;
}

export function plotStage(plot) {
  const crop = plotCrop(plot);
  if (!crop) return -1;
  if (plot.wilted) return 5; // wilted
  return stageFor(crop, plot.points);
}

export function canPlant(plot) {
  return !plot.cropId && !plot.wilted;
}

export function plantSeed(garden, plotIndex, cropId) {
  const plot = garden.plots[plotIndex];
  const crop = CROPS[cropId];
  if (!plot || !crop || !canPlant(plot)) return false;
  if ((garden.seeds[cropId] || 0) < 1) return false;
  garden.seeds[cropId] -= 1;
  plot.cropId = cropId;
  plot.points = 0;
  plot.readyDays = 0;
  plot.wilted = false;
  garden.log.unshift(`Planted ${crop.name}.`);
  return true;
}

export function waterPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.cropId || plot.wilted) return false;
  if (plot.moisture >= 100) return false;
  plot.moisture = 100;
  garden.log.unshift(`Watered the ${CROPS[plot.cropId].name}.`);
  return true;
}

export function harvestPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || !plot.cropId || plot.wilted) return false;
  if (plotStage(plot) !== 4) return false;
  const crop = CROPS[plot.cropId];
  garden.harvest[plot.cropId] = (garden.harvest[plot.cropId] || 0) + 1;
  garden.log.unshift(`Harvested a ${crop.name}!`);
  plot.cropId = null;
  plot.points = 0;
  plot.readyDays = 0;
  plot.fertility = Math.max(0, plot.fertility - 1); // harvests wear the soil down
  return true;
}

export function clearPlot(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot) return false;
  if (plot.wilted) {
    garden.log.unshift('Cleared a wilted plant. The soil rests.');
    plot.cropId = null;
    plot.points = 0;
    plot.readyDays = 0;
    plot.wilted = false;
    plot.fertility = Math.min(3, plot.fertility + 1); // clearing rests the soil
    return true;
  }
  if (plot.cropId) {
    garden.log.unshift(`Pulled up the ${CROPS[plot.cropId].name} early.`);
    plot.cropId = null;
    plot.points = 0;
    plot.readyDays = 0;
    return true;
  }
  return false;
}

export function buySeed(garden, cropId, count = 1) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  const cost = crop.seedCost * count;
  if (garden.coins < cost) return false;
  garden.coins -= cost;
  garden.seeds[cropId] = (garden.seeds[cropId] || 0) + count;
  garden.log.unshift(`Bought ${count} × ${crop.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`);
  return true;
}

export function buyCompost(garden) {
  if (garden.coins < COMPOST_COST) return false;
  garden.coins -= COMPOST_COST;
  garden.compost += 1;
  garden.log.unshift('Bought a bag of compost.');
  return true;
}

export function spreadCompost(garden, plotIndex) {
  const plot = garden.plots[plotIndex];
  if (!plot || garden.compost < 1 || plot.fertility >= 3) return false;
  garden.compost -= 1;
  plot.fertility = Math.min(3, plot.fertility + 1);
  garden.log.unshift('Spread compost. The soil is richer now.');
  return true;
}

export function sellHarvest(garden) {
  let gained = 0;
  let sold = 0;
  for (const [cropId, count] of Object.entries(garden.harvest)) {
    if (!count) continue;
    const crop = CROPS[cropId];
    const price = cropId === BOUNTY_CROP_ID ? crop.sellPrice * 2 : crop.sellPrice;
    gained += price * count;
    sold += count;
    garden.harvest[cropId] = 0;
  }
  if (sold === 0) return 0;
  garden.coins += gained;
  garden.earned += gained;
  garden.log.unshift(`Sold ${sold} harvest for ${gained} coins${gained > 0 ? '!' : '.'}`);
  return gained;
}

export function harvestCount(garden) {
  return Object.values(garden.harvest).reduce((sum, n) => sum + n, 0);
}

// One night passes: watered crops grow, moisture drains, rain waters free,
// ready crops age toward wilting, and the day advances.
export function endDay(garden) {
  if (garden.over) return false;
  const weather = weatherForDay(garden.day + 1);
  garden.lastRain = weather === 'rain';
  for (const plot of garden.plots) {
    if (!plot.cropId) continue;
    if (weather === 'rain') plot.moisture = 100;
    if (plot.moisture > 0 && !plot.wilted) {
      const bonus = plot.fertility >= 3 ? 1 : 0; // rich soil grows a bonus point
      plot.points += 1 + bonus;
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DECAY);
    if (plotStage(plot) === 4) {
      plot.readyDays += 1;
      if (plot.readyDays > WILT_AFTER_READY_DAYS) {
        plot.wilted = true;
        garden.log.unshift(`A ${CROPS[plot.cropId].name} wilted — clear it with the trowel.`);
      }
    }
  }
  garden.day += 1;
  if (weather === 'rain') garden.log.unshift('Rain overnight! Every bed is soaked.');
  else garden.log.unshift(`Day ${garden.day} dawns — ${WEATHER_LABEL[weather].toLowerCase()}.`);
  if (garden.day > SEASON_DAYS) {
    garden.over = true;
    garden.log.unshift(seasonVerdict(garden));
  }
  garden.log = garden.log.slice(0, 8);
  return true;
}

export function seasonVerdict(garden) {
  const goal = garden.earned >= SEASON_GOAL_COINS;
  if (goal) return `Season complete! You earned ${garden.earned} coins — the Sunpetal Star is yours!`;
  return `Season complete! You earned ${garden.earned} of ${SEASON_GOAL_COINS} coins. Plant more next season!`;
}

export function seasonStars(garden) {
  if (garden.earned >= SEASON_GOAL_COINS) return 3;
  if (garden.earned >= Math.floor(SEASON_GOAL_COINS * 0.6)) return 2;
  if (garden.earned >= Math.floor(SEASON_GOAL_COINS * 0.3)) return 1;
  return 0;
}
