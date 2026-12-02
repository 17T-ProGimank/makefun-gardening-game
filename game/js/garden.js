/* Sunrise Terraces — game state + rules.
   6x6 = 36 plots on terraces. Moisture, soil quality, pests, orders,
   coins, beauty, day/season/weather progression, festival goal. */
(function (global) {
  'use strict';

  var TOTAL_DAYS = 14;
  var COIN_GOAL = 300;
  var BEAUTY_GOAL = 40;
  var COLS = 6, ROWS = 6;

  // Fixed 14-day weather forecast (deterministic): rain waters every bed free.
  var WEATHER = [
    'sunny', 'sunny', 'rain', 'cloudy', 'sunny', 'rain',
    'sunny', 'sunny', 'cloudy', 'rain', 'sunny', 'sunny',
    'rain', 'sunny'
  ];
  var WEATHER_LABEL = { sunny: 'Sunny', rain: 'Rain', cloudy: 'Cloudy' };
  var WEATHER_ICON = { sunny: '\u2600', rain: '\u2614', cloudy: '\u2601' };

  function emptyPlot() {
    return { cropId: null, age: 0, moisture: 55, soil: 100, pest: false };
  }

  function newGame() {
    var plots = [];
    for (var i = 0; i < COLS * ROWS; i++) plots.push(emptyPlot());
    var game = {
      day: 1, totalDays: TOTAL_DAYS, coinGoal: COIN_GOAL, beautyGoal: BEAUTY_GOAL,
      coins: 120, earned: 0, beauty: 0,
      plots: plots,
      seeds: {},
      basket: {},           // cropId -> count
      basketValue: 0,
      orders: [],
      compost: 4,
      selectedSeed: 'radish',
      tool: 'trowel',       // trowel | water | harvest | compost
      weather: WEATHER[0],
      festivalWon: false,
      gameOver: false,
      log: [],
      stats: { planted: 0, watered: 0, harvested: 0, ordersFilled: 0, pestsShooed: 0 },
      // animation hooks (filled by render/main)
      floaters: [],         // {x,y,text,color,life}
      sparkles: [],
      droplets: [],
      confetti: [],
      gardener: { col: 2, row: 3, watering: true },
      rainDrops: []
    };
    for (var j = 0; j < CROPS.length; j++) game.seeds[CROPS[j].id] = 0;
    game.seeds.radish = 3; game.seeds.daisy = 2; game.seeds.carrot = 2;
    game.seeds.bean = 1; game.seeds.tulip = 1;
    game.orders = [makeOrder(1), makeOrder(2), makeOrder(3)];
    game.weather = WEATHER[game.day - 1];
    return game;
  }

  function makeOrder(slot) {
    var pool = ['tomato', 'carrot', 'tulip', 'corn', 'berry', 'pumpkin', 'sunflower', 'bean'];
    var seed = global.__orderSeed || 0;
    var id = pool[(slot - 1 + seed) % pool.length];
    var crop = getCrop(id);
    var qty = 2 + (slot % 2);
    return { cropId: id, qty: qty, have: 0, pay: crop.sellPrice * qty + 12 + slot * 5, filled: false };
  }

  function weatherFor(day) { return WEATHER[(day - 1) % WEATHER.length]; }

  function plotAt(game, col, row) { return game.plots[row * COLS + col]; }

  function isReady(game, plot) {
    if (!plot.cropId) return false;
    return plot.age >= getCrop(plot.cropId).days;
  }

  function buySeed(game, cropId) {
    var crop = getCrop(cropId);
    if (!crop || game.coins < crop.seedPrice) return false;
    game.coins -= crop.seedPrice;
    game.seeds[cropId]++;
    game.selectedSeed = cropId;
    return true;
  }

  function plant(game, col, row) {
    var plot = plotAt(game, col, row);
    if (plot.cropId) return 'occupied';
    var id = game.selectedSeed;
    if (!id || game.seeds[id] <= 0) return 'noseed';
    game.seeds[id]--;
    plot.cropId = id; plot.age = 0;
    plot.moisture = Math.max(plot.moisture, 40);
    plot.soil = Math.max(plot.soil, 20);
    game.stats.planted++;
    addFloater(game, col, row, 'Planted!', '#2e7d32');
    return 'ok';
  }

  function water(game, col, row) {
    var plot = plotAt(game, col, row);
    if (!plot.cropId) return 'empty';
    plot.moisture = 100;
    game.stats.watered++;
    spawnDroplets(game, col, row);
    return 'ok';
  }

  function harvest(game, col, row) {
    var plot = plotAt(game, col, row);
    if (!plot.cropId) return 'empty';
    if (!isReady(game, plot)) return 'notready';
    var crop = getCrop(plot.cropId);
    var value = crop.sellPrice;
    if (crop.id === 'tomato') value *= 2; // season bounty
    game.basket[crop.id] = (game.basket[crop.id] || 0) + 1;
    game.basketValue += value;
    if (crop.flower) game.beauty += crop.beauty;
    game.stats.harvested++;
    plot.soil = Math.max(10, plot.soil - 25); // soil wears down on harvest
    plot.moisture = Math.max(15, plot.moisture - 20);
    addFloater(game, col, row, '+' + value + ' in basket', '#e65100');
    spawnSparkle(game, col, row, 8);
    plot.cropId = null; plot.age = 0; plot.pest = false;
    return 'ok';
  }

  function compost(game, col, row) {
    var plot = plotAt(game, col, row);
    if (game.compost <= 0) return 'nocompost';
    if (plot.soil >= 100 && !plot.pest) return 'fine';
    game.compost--;
    plot.soil = 100;
    if (plot.pest) { plot.pest = false; game.stats.pestsShooed++; }
    addFloater(game, col, row, 'Soil restored', '#6d4c41');
    return 'ok';
  }

  function shooPest(game, col, row) {
    var plot = plotAt(game, col, row);
    if (!plot.pest) return false;
    plot.pest = false;
    game.stats.pestsShooed++;
    addFloater(game, col, row, 'Pests shooed!', '#33691e');
    return true;
  }

  function sellBasket(game) {
    if (game.basketValue <= 0) return 0;
    var total = game.basketValue;
    game.coins += total;
    game.earned += total;
    // orders progress from what was sold
    for (var i = 0; i < game.orders.length; i++) {
      var o = game.orders[i];
      if (!o.filled) o.have = Math.min(o.qty, (game.basket[o.cropId] || 0) + o.have);
    }
    game.basket = {};
    game.basketValue = 0;
    return total;
  }

  function fillOrder(game, idx) {
    var o = game.orders[idx];
    if (!o || o.filled) return false;
    if ((game.basket[o.cropId] || 0) < o.qty) return false;
    game.basket[o.cropId] -= o.qty;
    game.basketValue -= getCrop(o.cropId).sellPrice * o.qty;
    if (game.basketValue < 0) game.basketValue = 0;
    o.filled = true;
    o.have = o.qty;
    game.coins += o.pay;
    game.earned += o.pay;
    game.stats.ordersFilled++;
    return true;
  }

  function endDay(game) {
    var summary = { grown: 0, withered: 0, pests: 0, rained: false, harvested: game.stats.harvested };
    var weather = weatherFor(game.day);
    if (weather === 'rain') {
      summary.rained = true;
      for (var i = 0; i < game.plots.length; i++) game.plots[i].moisture = 100;
    }
    for (var p = 0; p < game.plots.length; p++) {
      var plot = game.plots[p];
      if (!plot.cropId) continue;
      var crop = getCrop(plot.cropId);
      var thirsty = plot.moisture < 30;
      var poorSoil = plot.soil < 30;
      var pestHit = plot.pest;
      // watered / moist beds grow; thirsty or pest-ridden beds stall
      if (!thirsty && !pestHit) { plot.age += 1; summary.grown++; }
      // moisture carries between days but dries out
      plot.moisture = Math.max(0, plot.moisture - (weather === 'sunny' ? 35 : 20));
      if (plot.soil < 100) plot.soil = Math.min(100, plot.soil + 5); // slow natural recovery
      if (pestHit) { plot.age = Math.max(0, plot.age - 1); summary.withered++; }
      if (poorSoil && plot.age > 0) plot.age = Math.max(0, plot.age - 0); // poor soil only slows, never kills
    }
    // aphids appear on random planted beds (deterministic-ish by day)
    var plantedIdx = [];
    for (var q = 0; q < game.plots.length; q++) if (game.plots[q].cropId) plantedIdx.push(q);
    if (plantedIdx.length > 0) {
      var n = 1 + (game.day % 2);
      for (var k = 0; k < n; k++) {
        var idx = plantedIdx[(game.day * 7 + k * 11) % plantedIdx.length];
        if (!game.plots[idx].pest) { game.plots[idx].pest = true; summary.pests++; }
      }
    }
    // a fresh order arrives each morning
    var open = game.orders.filter(function (o) { return !o.filled; });
    if (open.length < 3) {
      global.__orderSeed = (global.__orderSeed || 0) + 1;
      game.orders.push(makeOrder(game.day + 3));
      if (game.orders.length > 3) game.orders = game.orders.slice(-3);
    }
    game.day++;
    if (game.day > TOTAL_DAYS) {
      game.day = TOTAL_DAYS;
      game.gameOver = true;
    }
    game.weather = weatherFor(game.day);
    game.gardener.watering = true;
    // festival judgement
    if (game.day === TOTAL_DAYS) {
      game.festivalWon = (game.earned >= COIN_GOAL && game.beauty >= BEAUTY_GOAL);
    }
    return summary;
  }

  /* ---- animation helpers (positions in plot coords) ---- */
  function addFloater(game, col, row, text, color) {
    game.floaters.push({ col: col, row: row, text: text, color: color, life: 1 });
  }
  function spawnSparkle(game, col, row, n) {
    for (var i = 0; i < n; i++) game.sparkles.push({ col: col, row: row, dx: (Math.random() - 0.5) * 70, dy: (Math.random() - 0.5) * 50, life: 1 });
  }
  function spawnDroplets(game, col, row) {
    for (var i = 0; i < 10; i++) game.droplets.push({ col: col, row: row, dx: (Math.random() - 0.5) * 60, y: -10 - Math.random() * 30, life: 1 });
  }

  global.GardenGame = {
    newGame: newGame, weatherFor: weatherFor, WEATHER_LABEL: WEATHER_LABEL,
    WEATHER_ICON: WEATHER_ICON, plotAt: plotAt, isReady: isReady,
    buySeed: buySeed, plant: plant, water: water, harvest: harvest,
    compost: compost, shooPest: shooPest, sellBasket: sellBasket,
    fillOrder: fillOrder, endDay: endDay,
    addFloater: addFloater, spawnSparkle: spawnSparkle, spawnDroplets: spawnDroplets,
    COLS: COLS, ROWS: ROWS, TOTAL_DAYS: TOTAL_DAYS
  };
})(window);
