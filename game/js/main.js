/* Sunrise Terraces — boot, game loop, and staged demo scenes.
   ?shot=cover | planting | harvest | festival sets up staged state on load.
   No ?shot= means a normal fresh day-1 game. */
(function () {
  'use strict';

  var game, canvas, ctx;
  var lastTime = 0;

  function boot() {
    game = GardenGame.newGame();
    canvas = document.getElementById('garden');
    ctx = canvas.getContext('2d');
    GardenUI.init(game);
    GardenInput.init(game, canvas, function () { GardenUI.refresh(); });

    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (shot) stageShot(shot);

    GardenUI.refresh();
    requestAnimationFrame(loop);
  }

  function loop(t) {
    var dt = Math.min(50, t - lastTime || 16);
    lastTime = t;
    updateAnims(dt);
    GardenRender.draw(ctx, game, GardenInput.getHover(), t);
    requestAnimationFrame(loop);
  }

  function updateAnims(dt) {
    // floaters rise and fade
    for (var i = game.floaters.length - 1; i >= 0; i--) {
      game.floaters[i].life -= dt / 1200;
      if (game.floaters[i].life <= 0) game.floaters.splice(i, 1);
    }
    for (var j = game.sparkles.length - 1; j >= 0; j--) {
      game.sparkles[j].life -= dt / 900;
      if (game.sparkles[j].life <= 0) game.sparkles.splice(j, 1);
    }
    for (var k = game.droplets.length - 1; k >= 0; k--) {
      game.droplets[k].y += dt / 14;
      game.droplets[k].life -= dt / 1100;
      if (game.droplets[k].life <= 0) game.droplets.splice(k, 1);
    }
    // confetti falls
    for (var c = game.confetti.length - 1; c >= 0; c--) {
      game.confetti[c].y += dt / 22;
      game.confetti[c].x += Math.sin(game.confetti[c].y / 30) * 0.8;
      if (game.confetti[c].y > 580) game.confetti.splice(c, 1);
    }
    if (game.festivalWon || (game.day === game.totalDays)) {
      if (game.confetti.length < 60 && Math.random() < 0.3) {
        var colors = ['#ff7043', '#ffb300', '#7cb342', '#42a5f5', '#ab47bc', '#ffeb3b'];
        game.confetti.push({
          x: Math.random() * 810, y: -12,
          color: colors[Math.floor(Math.random() * colors.length)]
        });
      }
    }
  }

  /* ---- staged scenes ---- */
  function setPlot(col, row, cropId, age, moisture, soil, pest) {
    var p = GardenGame.plotAt(game, col, row);
    p.cropId = cropId; p.age = age;
    p.moisture = moisture === undefined ? 100 : moisture;
    p.soil = soil === undefined ? 100 : soil;
    p.pest = !!pest;
  }

  function stageShot(shot) {
    if (shot === 'planting') {
      // Day 1: fresh empty beds, a seed selected, trowel in hand
      game.day = 1;
      game.weather = GardenGame.weatherFor(1);
      game.selectedSeed = 'tomato';
      game.seeds.tomato = 3; game.seeds.sunflower = 2; game.seeds.corn = 2;
      game.tool = 'trowel';
      game.gardener.col = 1; game.gardener.row = 4;
      setPlot(2, 2, 'radish', 0, 80, 100);
      setPlot(3, 2, 'carrot', 0, 80, 100);
      GardenInput.setStatus('Day 1 — pick a seed and plant it in a fresh bed!');
    } else if (shot === 'cover') {
      // Day ~6: full mid-season garden, gardener watering, HUD + calendar visible
      game.day = 6;
      game.coins = 187; game.earned = 187; game.beauty = 24;
      game.weather = GardenGame.weatherFor(6); // rain day
      game.selectedSeed = 'tomato';
      game.tool = 'water';
      game.gardener.col = 2; game.gardener.row = 3; game.gardener.watering = true;
      var layout = [
        ['radish', 2], ['daisy', 2], ['carrot', 2], ['bean', 2], ['tulip', 3], ['berry', 1],
        ['sunflower', 2], ['carrot', 1], ['tomato', 3], ['corn', 2], ['pumpkin', 2], ['lavender', 1],
        ['bean', 3], ['tulip', 2], ['radish', 0], ['tomato', 4], ['daisy', 1], ['berry', 3],
        ['corn', 3], ['carrot', 3], ['sunflower', 4], ['pumpkin', 3], ['bean', 1], ['lavender', 4],
        ['tomato', 2], ['radish', 1], ['tulip', 1], ['carrot', 2], ['daisy', 2], ['sunflower', 1],
        ['berry', 2], ['pumpkin', 1], ['corn', 1], ['bean', 2], ['tomato', 1], ['lavender', 2]
      ];
      for (var i = 0; i < layout.length; i++) {
        var col = i % 6, row = Math.floor(i / 6);
        setPlot(col, row, layout[i][0], layout[i][1], 100, 100, false);
      }
      // a couple of aphids to show the pest mechanic
      GardenGame.plotAt(game, 4, 1).pest = true;
      GardenGame.plotAt(game, 1, 4).pest = true;
      // basket + orders with progress
      game.basket = { radish: 3, carrot: 2, tomato: 1 };
      game.basketValue = 3 * 6 + 2 * 9 + 1 * 32;
      game.orders[0] = { cropId: 'tomato', qty: 2, have: 1, pay: 48, filled: false };
      game.orders[1] = { cropId: 'carrot', qty: 3, have: 3, pay: 45, filled: true };
      game.orders[2] = { cropId: 'tulip', qty: 2, have: 0, pay: 27, filled: false };
      GardenInput.setStatus('Day 6 — the garden is in full swing. Water the thirsty beds!');
    } else if (shot === 'harvest') {
      // Day ~12: many ready crops sparkling, basket full, fulfilled orders
      game.day = 12;
      game.coins = 264; game.earned = 264; game.beauty = 33;
      game.weather = GardenGame.weatherFor(12);
      game.tool = 'harvest';
      game.gardener.col = 3; game.gardener.row = 2; game.gardener.watering = false;
      var ready = ['tomato', 'corn', 'pumpkin', 'sunflower', 'berry', 'carrot', 'bean', 'tulip', 'radish', 'lavender', 'pepper', 'daisy'];
      for (var r = 0; r < 6; r++) {
        for (var c = 0; c < 6; c++) {
          var crop = ready[(r * 6 + c) % ready.length];
          var fullAge = getCrop(crop).days;
          setPlot(c, r, crop, fullAge, 90, 85, false);
        }
      }
      // a few still growing for contrast
      setPlot(0, 5, 'pumpkin', 3, 70, 90);
      setPlot(5, 0, 'corn', 2, 70, 90);
      game.basket = { tomato: 4, corn: 3, pumpkin: 2, sunflower: 3, berry: 2 };
      game.basketValue = 4 * 32 + 3 * 20 + 2 * 26 + 3 * 18 + 2 * 15;
      game.orders[0] = { cropId: 'tomato', qty: 2, have: 2, pay: 48, filled: true };
      game.orders[1] = { cropId: 'corn', qty: 3, have: 3, pay: 55, filled: true };
      game.orders[2] = { cropId: 'pumpkin', qty: 2, have: 2, pay: 64, filled: true };
      game.stats.harvested = 18; game.stats.ordersFilled = 3;
      GardenInput.setStatus('Day 12 — so much is READY! Harvest, then sell the basket.');
    } else if (shot === 'festival') {
      // Day 14: festival banner, goal met, confetti
      game.day = 14;
      game.coins = 342; game.earned = 312; game.beauty = 42;
      game.weather = GardenGame.weatherFor(14);
      game.festivalWon = true;
      game.tool = 'harvest';
      game.gardener.col = 2; game.gardener.row = 3; game.gardener.watering = false;
      var flowers = ['sunflower', 'tulip', 'daisy', 'lavender', 'berry', 'sunflower'];
      for (var rr = 0; rr < 6; rr++) {
        for (var cc = 0; cc < 6; cc++) {
          var pick = (rr + cc) % 3 === 0 ? flowers[(rr * 6 + cc) % flowers.length] : ['tomato', 'corn', 'pumpkin', 'carrot'][ (rr * 6 + cc) % 4];
          setPlot(cc, rr, pick, getCrop(pick).days, 100, 100, false);
        }
      }
      game.basket = { sunflower: 4, tulip: 3, tomato: 2 };
      game.basketValue = 4 * 18 + 3 * 11 + 2 * 32;
      game.orders[0] = { cropId: 'sunflower', qty: 2, have: 2, pay: 58, filled: true };
      game.orders[1] = { cropId: 'tomato', qty: 2, have: 2, pay: 48, filled: true };
      game.orders[2] = { cropId: 'tulip', qty: 2, have: 2, pay: 34, filled: true };
      GardenInput.setStatus('Day 14 — SUNRISE FESTIVAL! Goal met: 312 coins and 42 beauty!');
    }
    GardenUI.refresh();
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
