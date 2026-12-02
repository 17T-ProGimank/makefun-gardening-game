/* Sunrise Terraces — HUD panels: seed shop, tools, harvest basket,
   market orders, season calendar, day summary. DOM panels around the canvas. */
(function (global) {
  'use strict';

  var game = null;

  function init(g) {
    game = g;
    buildSeedList();
    buildToolList();
    buildCalendar();
    var endBtn = document.getElementById('end-day-btn');
    if (endBtn) endBtn.addEventListener('click', endDay);
    var sellBtn = document.getElementById('sell-btn');
    if (sellBtn) sellBtn.addEventListener('click', sellBasket);
    var closeBtn = document.getElementById('summary-close');
    if (closeBtn) closeBtn.addEventListener('click', function () {
      document.getElementById('summary-overlay').classList.add('hidden');
    });
    refresh();
  }

  function buildSeedList() {
    var list = document.getElementById('seed-list');
    list.innerHTML = '';
    CROPS.forEach(function (crop) {
      var row = document.createElement('div');
      row.className = 'seed-row';
      row.dataset.crop = crop.id;
      row.innerHTML =
        '<span class="seed-dot" style="background:' + crop.stages.fruit + '"></span>' +
        '<span class="seed-name">' + crop.name + '<small>' + crop.days + 'd · ' + crop.desc + '</small></span>' +
        '<span class="seed-count">x<span class="cnt">0</span></span>' +
        '<button class="seed-buy" type="button">Buy ' + crop.seedPrice + '</button>';
      row.addEventListener('click', function (evt) {
        if (evt.target.classList.contains('seed-buy')) return;
        game.selectedSeed = crop.id;
        GardenInput.setTool('trowel');
        refresh();
      });
      var buyBtn = row.querySelector('.seed-buy');
      buyBtn.addEventListener('click', function (evt) {
        evt.stopPropagation();
        if (GardenGame.buySeed(game, crop.id)) {
          GardenInput.setStatus('Bought ' + crop.name + ' seeds.');
          refresh();
        } else {
          GardenInput.setStatus('Not enough coins for ' + crop.name + ' seeds.');
        }
      });
      list.appendChild(row);
    });
  }

  function buildToolList() {
    var tools = [
      { id: 'trowel', label: 'Trowel', icon: '&#9968;', key: '1' },
      { id: 'water', label: 'Watering Can', icon: '&#128167;', key: '2' },
      { id: 'harvest', label: 'Harvest Hand', icon: '&#9995;', key: '3' },
      { id: 'compost', label: 'Compost', icon: '&#127793;', key: '4' }
    ];
    var list = document.getElementById('tool-list');
    list.innerHTML = '';
    tools.forEach(function (t) {
      var b = document.createElement('button');
      b.className = 'tool-btn';
      b.dataset.tool = t.id;
      b.innerHTML = '<span class="key">' + t.key + '</span>' + t.icon + ' ' + t.label;
      b.addEventListener('click', function () { GardenInput.setTool(t.id); });
      list.appendChild(b);
    });
    var comp = document.createElement('div');
    comp.className = 'hint';
    comp.id = 'compost-count';
    list.appendChild(comp);
  }

  function buildCalendar() {
    var cal = document.getElementById('calendar');
    cal.innerHTML = '';
    for (var d = 1; d <= GardenGame.TOTAL_DAYS; d++) {
      var cell = document.createElement('div');
      cell.className = 'cal-cell';
      cell.id = 'cal-' + d;
      var w = GardenGame.weatherFor(d);
      cell.innerHTML = 'Day ' + d + '<span class="cal-w">' + GardenGame.WEATHER_ICON[w] + '</span>' + GardenGame.WEATHER_LABEL[w];
      if (d === GardenGame.TOTAL_DAYS) cell.classList.add('festival');
      cal.appendChild(cell);
    }
  }

  function refresh() {
    if (!game) return;
    // top bar
    document.getElementById('day-pill').textContent = 'Day ' + game.day + ' of ' + game.totalDays;
    document.getElementById('season-pill').textContent = 'Sunrise Season';
    document.getElementById('weather-pill').innerHTML =
      GardenGame.WEATHER_ICON[game.weather] + ' ' + GardenGame.WEATHER_LABEL[game.weather];
    document.getElementById('coins-pill').innerHTML = '&#9679; ' + game.coins;
    document.getElementById('earned-val').textContent = game.earned;
    document.getElementById('coin-goal-val').textContent = game.coinGoal;
    document.getElementById('beauty-val').textContent = game.beauty;
    document.getElementById('beauty-goal-val').textContent = game.beautyGoal;
    var pct = Math.min(100, Math.round(100 * (game.earned / game.coinGoal + game.beauty / game.beautyGoal) / 2));
    document.getElementById('goal-fill').style.width = pct + '%';
    // festival banner
    var banner = document.getElementById('festival-banner');
    if (game.day === game.totalDays || game.festivalWon) banner.classList.remove('hidden');
    else banner.classList.add('hidden');
    // seed list counts + selection
    var rows = document.querySelectorAll('.seed-row');
    rows.forEach(function (row) {
      var id = row.dataset.crop;
      var crop = getCrop(id);
      row.classList.toggle('selected', game.selectedSeed === id);
      row.querySelector('.cnt').textContent = game.seeds[id];
      var buyBtn = row.querySelector('.seed-buy');
      buyBtn.disabled = game.coins < crop.seedPrice;
    });
    // tools
    document.querySelectorAll('.tool-btn').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tool === game.tool);
    });
    var comp = document.getElementById('compost-count');
    if (comp) comp.textContent = 'Compost left: ' + game.compost + ' · Click a pest to shoo it away.';
    // basket
    var basketList = document.getElementById('basket-list');
    var names = Object.keys(game.basket).filter(function (id) { return game.basket[id] > 0; });
    if (names.length === 0) {
      basketList.innerHTML = '<p class="empty">Nothing harvested yet.</p>';
    } else {
      basketList.innerHTML = names.map(function (id) {
        var crop = getCrop(id);
        var v = crop.sellPrice * (id === 'tomato' ? 2 : 1);
        return '<div class="basket-row"><span>' + crop.name + ' x' + game.basket[id] + '</span><b>' + (v * game.basket[id]) + ' &#9679;</b></div>';
      }).join('');
    }
    document.getElementById('basket-total').textContent = 'Basket value: ' + game.basketValue + ' coins — press S to sell!';
    document.getElementById('sell-btn').disabled = game.basketValue <= 0;
    // orders
    var orderList = document.getElementById('order-list');
    orderList.innerHTML = '';
    game.orders.forEach(function (o, idx) {
      var crop = getCrop(o.cropId);
      var card = document.createElement('div');
      card.className = 'order-card' + (o.filled ? ' filled' : '');
      if (o.filled) {
        card.innerHTML = '<b>' + crop.name + ' x' + o.qty + '</b><div class="order-done">&#10003; Filled! +' + o.pay + ' coins</div>';
      } else {
        var have = game.basket[o.cropId] || 0;
        card.innerHTML = '<b>' + crop.name + ' x' + o.qty + '</b><div>Have ' + have + ' / ' + o.qty +
          ' &middot; pays <span class="order-pay">' + o.pay + ' coins</span></div>';
        var btn = document.createElement('button');
        btn.textContent = 'Fill Order';
        btn.disabled = have < o.qty;
        btn.addEventListener('click', function () {
          if (GardenGame.fillOrder(game, idx)) {
            GardenInput.setStatus('Order filled! +' + o.pay + ' coins.');
            refresh();
          }
        });
        card.appendChild(btn);
      }
      orderList.appendChild(card);
    });
    // calendar
    for (var d = 1; d <= GardenGame.TOTAL_DAYS; d++) {
      var cell = document.getElementById('cal-' + d);
      if (!cell) continue;
      cell.classList.toggle('today', d === game.day);
      cell.classList.toggle('past', d < game.day);
    }
  }

  function sellBasket() {
    if (!game) return;
    var total = GardenGame.sellBasket(game);
    if (total > 0) GardenInput.setStatus('Sold the basket for ' + total + ' coins!');
    refresh();
  }

  function endDay() {
    if (!game || game.gameOver) return;
    var summary = GardenGame.endDay(game);
    var body = document.getElementById('summary-body');
    var title = document.getElementById('summary-title');
    if (game.gameOver) {
      var won = game.earned >= game.coinGoal && game.beauty >= game.beautyGoal;
      title.textContent = won ? 'Sunrise Festival — YOU WIN!' : 'The Festival has come and gone';
      body.innerHTML =
        '<p>Final tally: <b>' + game.earned + ' / ' + game.coinGoal + ' coins</b> and <b>' +
        game.beauty + ' / ' + game.beautyGoal + ' beauty</b>.</p>' +
        '<p>Harvested ' + game.stats.harvested + ' crops, filled ' + game.stats.ordersFilled +
        ' orders, watered ' + game.stats.watered + ' beds, shooed ' + game.stats.pestsShooed + ' pests.</p>' +
        (won ? '<p>The hillside bursts into bloom — the Sunrise Festival is yours!</p>'
             : '<p>So close! Plant more flowers for beauty and fill orders for bonus coins.</p>');
    } else {
      title.textContent = 'Day ' + (game.day - 1) + ' complete — welcome to Day ' + game.day;
      body.innerHTML =
        '<p>' + (summary.rained ? '&#127783; Rain fell overnight — every bed is fully watered, free!' : '&#9728; A dry night — check the blue moisture bars.') + '</p>' +
        '<p><b>' + summary.grown + '</b> crops grew overnight.</p>' +
        (summary.pests > 0 ? '<p>&#128027; Aphids appeared on <b>' + summary.pests + '</b> bed(s) — click them to shoo them away.</p>' : '<p>No new pests today.</p>') +
        '<p>Today&rsquo;s weather: <b>' + GardenGame.WEATHER_LABEL[game.weather] + '</b>. ' +
        'Earned so far: <b>' + game.earned + ' / ' + game.coinGoal + ' coins</b>, beauty <b>' + game.beauty + ' / ' + game.beautyGoal + '</b>.</p>';
    }
    document.getElementById('summary-overlay').classList.remove('hidden');
    GardenInput.setStatus('Day ' + game.day + ' — ' + GardenGame.WEATHER_LABEL[game.weather] + '. ' +
      (summary.rained ? 'Rain watered every bed!' : 'Water the thirsty beds!'));
    refresh();
  }

  global.GardenUI = { init: init, refresh: refresh, sellBasket: sellBasket, endDay: endDay };
})(window);
