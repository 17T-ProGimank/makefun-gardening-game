/* Sunrise Terraces — mouse + keyboard input. */
(function (global) {
  'use strict';

  var game = null, canvas = null, hover = null, onChange = null;

  function init(g, c, changeCb) {
    game = g; canvas = c; onChange = changeCb;
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseleave', function () { hover = null; });
    canvas.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
  }

  function canvasPos(evt) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (evt.clientX - r.left) * (canvas.width / r.width),
      y: (evt.clientY - r.top) * (canvas.height / r.height)
    };
  }

  function onMove(evt) {
    var p = canvasPos(evt);
    hover = GardenRender.pickPlotAt(p.x, p.y);
  }

  function onClick(evt) {
    if (!game || game.gameOver) return;
    var p = canvasPos(evt);
    var hit = GardenRender.pickPlotAt(p.x, p.y);
    if (!hit) return;
    actOnPlot(hit.col, hit.row);
  }

  function actOnPlot(col, row) {
    var plot = GardenGame.plotAt(game, col, row);
    var msg = '';
    if (plot.pest) {
      GardenGame.shooPest(game, col, row);
      msg = 'Aphids shooed away!';
    } else if (game.tool === 'trowel') {
      var res = GardenGame.plant(game, col, row);
      if (res === 'ok') msg = 'Planted ' + getCrop(game.selectedSeed).name + '.';
      else if (res === 'occupied') msg = 'That bed is already planted.';
      else msg = 'No seeds of that kind — buy some in the Seed Pouch.';
    } else if (game.tool === 'water') {
      var w = GardenGame.water(game, col, row);
      msg = w === 'ok' ? 'Watered! Moisture is full.' : 'Nothing to water there yet.';
    } else if (game.tool === 'harvest') {
      var h = GardenGame.harvest(game, col, row);
      if (h === 'ok') msg = 'Harvested! It is in your basket — press S to sell.';
      else if (h === 'notready') msg = 'Not ripe yet — give it another day or two.';
      else msg = 'Nothing to harvest there.';
    } else if (game.tool === 'compost') {
      var cp = GardenGame.compost(game, col, row);
      if (cp === 'ok') msg = 'Compost worked — soil is rich again.';
      else if (cp === 'nocompost') msg = 'Out of compost!';
      else msg = 'That soil is already healthy.';
    }
    if (msg) setStatus(msg);
    if (onChange) onChange();
  }

  function setStatus(text) {
    var el = document.getElementById('status-line');
    if (el) el.textContent = text;
  }

  function onKey(evt) {
    if (!game) return;
    var k = evt.key.toLowerCase();
    var overlay = document.getElementById('summary-overlay');
    var overlayOpen = overlay && !overlay.classList.contains('hidden');
    if (k === 'escape' && overlayOpen) { overlay.classList.add('hidden'); return; }
    if (overlayOpen) return;
    if (k === '1') setTool('trowel');
    else if (k === '2') setTool('water');
    else if (k === '3') setTool('harvest');
    else if (k === '4') setTool('compost');
    else if (k === 's') { GardenUI.sellBasket(); }
    else if (k === 'enter' || k === 'e') { GardenUI.endDay(); }
  }

  function setTool(tool) {
    game.tool = tool;
    var hints = {
      trowel: 'Trowel: plant the selected seed.',
      water: 'Watering can: click a bed to water it — watered crops grow overnight.',
      harvest: 'Harvest hand: click a glowing READY crop to pick it.',
      compost: 'Compost: click a worn bed to restore its soil (and clear pests).'
    };
    var el = document.getElementById('tool-hint');
    if (el) el.textContent = hints[tool];
    if (onChange) onChange();
  }

  global.GardenInput = {
    init: init, setTool: setTool, setStatus: setStatus,
    getHover: function () { return hover; }
  };
})(window);
