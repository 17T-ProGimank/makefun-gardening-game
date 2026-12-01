// main.js — boots Sunpetal Acres: builds the garden state, wires the tools,
// the seed shop and the day cycle together, and paints the beds every frame.

import { BOUNTY_CROP_ID, CROPS } from './crops.js';
import {
  buyCompost,
  buySeed,
  clearPlot,
  endDay,
  harvestPlot,
  newGarden,
  plantSeed,
  sellHarvest,
  spreadCompost,
  waterPlot,
} from './garden.js';
import { attachInput } from './input.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, drawGarden } from './render.js';
import { buildPanels, refreshHeader, refreshPanels } from './ui.js';

const params = new URLSearchParams(window.location.search);
const demo = params.get('demo') || '';

// A showcase garden, planted ahead so screenshots show every growth stage
// at once. Deterministic: the same URL always shows the same garden.
function applyDemo(garden, mode) {
  if (mode === '1') {
    // Mid-season cover shot: day 5, every stage on show, can in hand.
    garden.day = 5;
    garden.coins = 128;
    garden.earned = 96;
    garden.seeds = { radish: 4, moonbean: 3, carrot: 2, tomato: 2, starberry: 1, pumpkin: 1 };
    garden.harvest = { radish: 3, carrot: 2 };
    garden.compost = 2;
    const plan = [
      ['radish', 2], ['radish', 2], ['moonbean', 1], ['moonbean', 2], ['carrot', 0], ['carrot', 3],
      ['tomato', 1], ['tomato', 2], ['tomato', 4], ['starberry', 2], ['starberry', 3], ['pumpkin', 1],
      ['radish', 1], ['carrot', 2], ['moonbean', 3], ['tomato', 3], ['starberry', 4], ['pumpkin', 2],
      ['pumpkin', 4], ['pumpkin', 6], ['tomato', 4], ['starberry', 5], ['carrot', 3], ['moonbean', 3],
    ];
    plan.forEach(([cropId, points], i) => {
      const plot = garden.plots[i];
      plot.cropId = cropId;
      plot.points = points;
      plot.moisture = i % 3 === 0 ? 100 : 55;
      plot.fertility = 2 + (i % 2);
    });
    garden.log.unshift('Day 5 — the beds are bursting. Water, harvest, and keep the season going!');
  } else if (mode === '2') {
    // Late season: day 11, pumpkins and starberries ready, basket full.
    garden.day = 11;
    garden.coins = 214;
    garden.earned = 208;
    garden.seeds = { radish: 6, moonbean: 2, carrot: 2, tomato: 3, starberry: 1, pumpkin: 0 };
    garden.harvest = { tomato: 4, starberry: 2, pumpkin: 1, radish: 5 };
    garden.compost = 1;
    const plan = [
      ['pumpkin', 6], ['pumpkin', 6], ['starberry', 5], ['starberry', 5], ['tomato', 4], ['tomato', 4],
      ['tomato', 3], ['carrot', 3], ['carrot', 2], ['moonbean', 3], ['moonbean', 2], ['radish', 2],
      ['pumpkin', 5], ['starberry', 4], ['tomato', 4], ['carrot', 3], ['moonbean', 1], ['radish', 1],
      ['radish', 2], ['radish', 0], ['carrot', 0], ['tomato', 2], ['starberry', 3], ['pumpkin', 3],
    ];
    plan.forEach(([cropId, points], i) => {
      const plot = garden.plots[i];
      plot.cropId = cropId;
      plot.points = points;
      plot.moisture = i % 2 === 0 ? 80 : 40;
      plot.fertility = 1 + (i % 3);
    });
    garden.log.unshift('Day 11 — the bounty tomatoes are ready! Sell the basket before the season ends.');
  } else if (mode === '3') {
    // Fresh morning: day 1, first seeds just planted, can in hand.
    garden.seeds = { radish: 2, moonbean: 1, carrot: 1, tomato: 1, starberry: 0, pumpkin: 0 };
    const plan = [
      ['radish', 0], ['radish', 0], ['moonbean', 0], ['carrot', 0], ['tomato', 0], null,
      null, null, null, null, null, null,
      null, null, null, null, null, null,
      null, null, null, null, null, null,
    ];
    plan.forEach((entry, i) => {
      if (!entry) return;
      const [cropId, points] = entry;
      garden.plots[i].cropId = cropId;
      garden.plots[i].points = points;
      garden.plots[i].moisture = 100;
    });
    garden.log.unshift('Day 1 — first seeds in the soil. Water them and watch them grow!');
  } else if (mode === '4') {
    // Season's end: the overlay with the star rating.
    garden.day = 15;
    garden.over = true;
    garden.coins = 312;
    garden.earned = 268;
    garden.seeds = { radish: 2, moonbean: 1, carrot: 0, tomato: 1, starberry: 0, pumpkin: 0 };
    garden.harvest = { tomato: 2, pumpkin: 1 };
    const plan = [
      ['pumpkin', 6], ['starberry', 5], ['tomato', 4], ['carrot', 3], ['moonbean', 3], ['radish', 2],
      ['tomato', 4], ['starberry', 4], ['pumpkin', 3], ['carrot', 2], ['moonbean', 1], ['radish', 0],
      null, null, null, null, null, null,
      null, null, null, null, null, null,
    ];
    plan.forEach((entry, i) => {
      if (!entry) return;
      const [cropId, points] = entry;
      garden.plots[i].cropId = cropId;
      garden.plots[i].points = points;
      garden.plots[i].moisture = 30;
    });
    garden.log.unshift('Season complete! You earned 268 coins — the Sunpetal Star is yours!');
  }
}

function start() {
  const garden = newGarden();
  if (demo) applyDemo(garden, demo);

  const ui = {
    tool: 'can', // the watering can starts in hand
    selectedSeed: 'radish',
    selectedPlot: -1,
    hoverPlot: -1,
    mouse: { x: -1, y: -1 },
  };

  // In a showcase garden the can rests over a bed, in hand, even with no mouse.
  if (demo) {
    ui.mouse = { x: 318, y: 228 };
    ui.hoverPlot = 8;
  }

  const canvas = document.getElementById('garden-canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  const layout = document.getElementById('layout');

  function refresh() {
    refreshHeader(garden);
    refreshPanels(refs, garden, ui);
  }

  const actions = {
    selectTool(tool) {
      ui.tool = tool;
      refresh();
    },
    selectSeed(cropId) {
      ui.selectedSeed = cropId;
      ui.tool = 'trowel'; // picking a seed hands you the trowel
      refresh();
    },
    buySelectedSeed() {
      if (buySeed(garden, ui.selectedSeed, 1)) refresh();
    },
    buyCompost() {
      if (buyCompost(garden)) refresh();
    },
    sellHarvest() {
      if (sellHarvest(garden) > 0) refresh();
    },
    endDay() {
      if (endDay(garden)) refresh();
    },
    newSeason() {
      const fresh = newGarden();
      Object.assign(garden, fresh);
      ui.tool = 'can';
      ui.selectedSeed = 'radish';
      ui.selectedPlot = -1;
      refresh();
    },
    useTool(plotIndex) {
      const plot = garden.plots[plotIndex];
      if (!plot || garden.over) return;
      if (ui.tool === 'trowel') {
        if (plot.wilted || plot.cropId) clearPlot(garden, plotIndex);
        else plantSeed(garden, plotIndex, ui.selectedSeed);
      } else if (ui.tool === 'can') {
        waterPlot(garden, plotIndex);
      } else if (ui.tool === 'harvest') {
        harvestPlot(garden, plotIndex);
      } else if (ui.tool === 'compost') {
        spreadCompost(garden, plotIndex);
      }
      refresh();
    },
  };

  const refs = buildPanels(layout, garden, actions);
  attachInput(canvas, garden, ui, actions);
  refresh();

  // Paint the beds every frame so plants sway and the can follows the mouse.
  function frame(time) {
    drawGarden(canvas.getContext('2d'), garden, ui, time);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);

  // A hook for screenshots and tests: the garden's state, read-only.
  window.sunpetal = { garden, ui, CROPS, BOUNTY_CROP_ID };
}

document.addEventListener('DOMContentLoaded', start);
