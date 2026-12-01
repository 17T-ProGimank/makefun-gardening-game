// crops.js — the crops of Sunpetal Acres: what each seed grows into,
// how many watered days it needs, and what it sells for.
// Every crop is an original invention for this game.

export const CROPS = {
  radish: {
    id: 'radish',
    name: 'Sunpetal Radish',
    short: 'Radish',
    days: 2,
    seedCost: 3,
    sellPrice: 8,
    leaf: '#e85d75',
    fruit: '#ff5d73',
    blurb: 'Fast and cheap. Ready in 2 watered days.',
  },
  moonbean: {
    id: 'moonbean',
    name: 'Moonbean',
    short: 'Moonbean',
    days: 3,
    seedCost: 5,
    sellPrice: 14,
    leaf: '#7fb069',
    fruit: '#f4e285',
    blurb: 'Pale pods that glow faintly at dusk.',
  },
  carrot: {
    id: 'carrot',
    name: 'Cloud Carrot',
    short: 'Carrot',
    days: 3,
    seedCost: 6,
    sellPrice: 16,
    leaf: '#4e9b47',
    fruit: '#ff8c42',
    blurb: 'Sweet roots that love rich soil.',
  },
  tomato: {
    id: 'tomato',
    name: 'Ember Tomato',
    short: 'Tomato',
    days: 4,
    seedCost: 9,
    sellPrice: 26,
    leaf: '#3e7d32',
    fruit: '#e63946',
    blurb: 'Slow, juicy, and this season’s bounty crop.',
  },
  starberry: {
    id: 'starberry',
    name: 'Starberry',
    short: 'Starberry',
    days: 5,
    seedCost: 12,
    sellPrice: 36,
    leaf: '#2e7d5b',
    fruit: '#c77dff',
    blurb: 'Star-shaped berries worth the wait.',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Golden Pumpkin',
    short: 'Pumpkin',
    days: 6,
    seedCost: 16,
    sellPrice: 52,
    leaf: '#558b2f',
    fruit: '#ff9f1c',
    blurb: 'The season’s heavyweight. Six watered days.',
  },
};

export const CROP_ORDER = ['radish', 'moonbean', 'carrot', 'tomato', 'starberry', 'pumpkin'];

// The season's bounty crop pays double when sold. Picked once per season.
export const BOUNTY_CROP_ID = 'tomato';

export const SEASON_DAYS = 14;
export const SEASON_GOAL_COINS = 250;
export const COMPOST_COST = 5;
export const STARTING_COINS = 40;

// Growth stages shown on screen: 0 seed, 1 sprout, 2 growing, 3 mature, 4 ready.
export const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Mature', 'Ready!'];

// Stage from growth points: a crop needs `days` watered days to be ready.
export function stageFor(crop, points) {
  if (points <= 0) return 0;
  if (points >= crop.days) return 4;
  return 1 + Math.floor((points / crop.days) * 3);
}

export function sellPriceOf(crop) {
  return crop.id === BOUNTY_CROP_ID ? crop.sellPrice * 2 : crop.sellPrice;
}
