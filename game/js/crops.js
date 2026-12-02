// crops.js — every crop, its schedule, price and look, plus the season weather.
// One clear job: the game's data. No logic about plots lives here.

export const SEASON_DAYS = 14;
export const FESTIVAL_COIN_GOAL = 300;
export const FESTIVAL_BEAUTY_GOAL = 40;
export const GRID_COLS = 6;
export const GRID_ROWS = 5;
export const PLOT_COUNT = GRID_COLS * GRID_ROWS;

// shape controls how render.js draws the plant at each growth stage:
//   root   — leafy top with a fat root poking out of the soil (radish, carrot)
//   flower — petals around a bright centre (daisy, tulip, sunflower)
//   bean   — a vine with dangling pods (moonbean)
//   fruit  — round fruit hanging on a bushy plant (tomato, starberry)
//   tall   — a tall stalk with ears / a big head (corn, sunflower)
//   gourd  — a wide low vine with one huge fruit (pumpkin)
export const CROPS = [
  {
    id: 'radish', name: 'Sunpetal Radish', key: 'A', days: 2, cost: 3, sell: 8,
    yield: 1, beauty: 0, shape: 'root', bounty: false,
    leaf: '#43a047', stem: '#2e7d32', fruit: '#ef476f', flower: '#ff8fa3',
    blurb: 'Fast & cheap — 2 days',
  },
  {
    id: 'daisy', name: 'Daisy', key: 'B', days: 2, cost: 2, sell: 5,
    yield: 1, beauty: 2, shape: 'flower', bounty: false,
    leaf: '#66bb6a', stem: '#388e3c', fruit: '#ffffff', flower: '#ffffff',
    blurb: 'Flower · +2 beauty',
  },
  {
    id: 'carrot', name: 'Cloud Carrot', key: 'C', days: 3, cost: 4, sell: 10,
    yield: 1, beauty: 0, shape: 'root', bounty: false,
    leaf: '#7cb342', stem: '#558b2f', fruit: '#fb8c00', flower: '#ffd54f',
    blurb: 'Steady 3-day earner',
  },
  {
    id: 'moonbean', name: 'Moonbean', key: 'D', days: 3, cost: 5, sell: 12,
    yield: 2, beauty: 0, shape: 'bean', bounty: false,
    leaf: '#5c6bc0', stem: '#3949ab', fruit: '#7e57c2', flower: '#b39ddb',
    blurb: 'Two pods per plant',
  },
  {
    id: 'tulip', name: 'Tulip', key: 'E', days: 3, cost: 4, sell: 9,
    yield: 1, beauty: 3, shape: 'flower', bounty: false,
    leaf: '#66bb6a', stem: '#388e3c', fruit: '#ec407a', flower: '#f06292',
    blurb: 'Flower · +3 beauty',
  },
  {
    id: 'tomato', name: 'Ember Tomato', key: 'F', days: 4, cost: 6, sell: 16,
    yield: 2, beauty: 0, shape: 'fruit', bounty: true,
    leaf: '#43a047', stem: '#2e7d32', fruit: '#e53935', flower: '#ffeb3b',
    blurb: 'SEASON BOUNTY · pays double',
  },
  {
    id: 'starberry', name: 'Starberry', key: 'G', days: 4, cost: 7, sell: 18,
    yield: 1, beauty: 0, shape: 'fruit', bounty: false,
    leaf: '#66bb6a', stem: '#388e3c', fruit: '#f48fb1', flower: '#fce4ec',
    blurb: 'Sweet star fruit',
  },
  {
    id: 'corn', name: 'Golden Corn', key: 'H', days: 5, cost: 6, sell: 15,
    yield: 2, beauty: 0, shape: 'tall', bounty: false,
    leaf: '#9ccc65', stem: '#7cb342', fruit: '#fdd835', flower: '#fff176',
    blurb: 'Tall · two ears',
  },
  {
    id: 'sunflower', name: 'Sunflower', key: 'I', days: 5, cost: 5, sell: 12,
    yield: 1, beauty: 5, shape: 'flower', bounty: false,
    leaf: '#66bb6a', stem: '#558b2f', fruit: '#ffb300', flower: '#ffca28',
    blurb: 'Flower · +5 beauty',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: 'J', days: 6, cost: 8, sell: 24,
    yield: 1, beauty: 0, shape: 'gourd', bounty: false,
    leaf: '#558b2f', stem: '#33691e', fruit: '#fb8c00', flower: '#ffcc80',
    blurb: 'Slow giant · 24 coins',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Growth stage from age: 0 sprout, 1 leafy, 2 flowering / budding, 3 ready to harvest.
export function growthStage(crop, age) {
  if (age >= crop.days) return 3;
  const p = age / crop.days;
  if (p < 0.3) return 0;
  if (p < 0.65) return 1;
  return 2;
}

export function stageName(stage) {
  return ['Sprout', 'Leafy', 'Flowering', 'Ready!'][stage];
}

// ---- weather ----
// The 14-day forecast is fixed so every playthrough (and every screenshot)
// sees the same season: rain on days 3, 6, 10 and 13 waters every bed free.
export const WEATHER = {
  sunny: { icon: '\u2600\uFE0F', label: 'Sunny', note: 'Crops thirst — water them!' },
  cloudy: { icon: '\u2601\uFE0F', label: 'Cloudy', note: 'Mild day, soil dries slowly.' },
  rain: { icon: '\u2614\uFE0F', label: 'Rain', note: 'Rain waters every bed free!' },
};

export const FORECAST = [
  'sunny', 'sunny', 'rain', 'cloudy', 'sunny', 'rain', 'sunny',
  'sunny', 'cloudy', 'rain', 'sunny', 'sunny', 'rain', 'sunny',
];

export function weatherForDay(day) {
  return FORECAST[Math.min(Math.max(day - 1, 0), FORECAST.length - 1)];
}

// ---- orders ----
// An order asks for a few of one crop and pays a bonus over the sale price.
export function orderReward(crop, qty) {
  return Math.round(qty * crop.sell * 1.5);
}

export function pickOrderCrop(day, slot) {
  // Deterministic rotation so the board always shows a fair spread.
  const pool = CROPS.filter((c) => c.days <= 4);
  return pool[(day * 3 + slot * 2) % pool.length];
}
