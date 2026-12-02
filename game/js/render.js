/* Sunrise Terraces — all canvas drawing.
   Sunrise sky, 3 stone terraces with terracotta walls, 6x6 plots,
   plants at 4 stages (distinct silhouette + colour per crop AND stage),
   gardener with watering can + droplets, sparkles, floaters, weather. */
(function (global) {
  'use strict';

  var COLS = 6, ROWS = 6, TERRACES = 3;
  var SKY_H = 64;

  var geom = { plots: [], terraceY: [], W: 0, H: 0 };

  function computeGeometry(W, H) {
    geom.W = W; geom.H = H;
    geom.plots = [];
    var plotW = 125, plotH = 70, gapX = 7, gapY = 8;
    var totalW = COLS * plotW + (COLS - 1) * gapX;
    var x0 = (W - totalW) / 2;
    var terraceH = (H - SKY_H) / TERRACES;
    geom.terraceY = [];
    for (var t = 0; t < TERRACES; t++) geom.terraceY.push(SKY_H + t * terraceH);
    for (var row = 0; row < ROWS; row++) {
      var tIdx = Math.floor(row / 2);
      var ty = geom.terraceY[tIdx];
      var y = ty + 8 + (row % 2) * (plotH + gapY);
      for (var col = 0; col < COLS; col++) {
        geom.plots.push({ x: x0 + col * (plotW + gapX), y: y, w: plotW, h: plotH, col: col, row: row });
      }
    }
  }

  function plotRect(col, row) { return geom.plots[row * COLS + col]; }

  function pickPlotAt(x, y) {
    for (var i = 0; i < geom.plots.length; i++) {
      var p = geom.plots[i];
      if (x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) return { col: p.col, row: p.row };
    }
    return null;
  }

  /* ---------------- plant drawing ---------------- */
  function drawPlant(ctx, crop, stage, cx, baseY, w, h, time) {
    var c = crop.stages;
    var sway = Math.sin(time / 700 + cx * 0.05) * 2;
    ctx.save();
    ctx.translate(cx + sway, baseY);
    var s = Math.min(w, h) / 100; // scale
    ctx.scale(s, s);
    if (stage === 0) {
      // sprout: two small leaves
      ctx.fillStyle = c.sprout;
      ctx.beginPath(); ctx.ellipse(-8, -8, 10, 5, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8, -8, 10, 5, 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#558b2f'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -6); ctx.stroke();
    } else if (stage === 1) {
      // leafy: bushy leaves, no fruit yet
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(-14, -10, 16, 9, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(14, -10, 16, 9, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -18, 17, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#33691e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -12); ctx.stroke();
    } else if (stage === 2) {
      // flowering
      drawStemLeaves(ctx, c);
      drawBloom(ctx, crop, 0, -34, 13, c.flower);
    } else {
      // fruiting / ready
      drawFruiting(ctx, crop, c);
    }
    ctx.restore();
  }

  function drawStemLeaves(ctx, c) {
    ctx.strokeStyle = '#388e3c'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -20, 0, -32); ctx.stroke();
    ctx.fillStyle = c.leafy;
    ctx.beginPath(); ctx.ellipse(-12, -16, 13, 7, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(12, -14, 13, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  }

  function drawBloom(ctx, crop, x, y, r, color) {
    ctx.save(); ctx.translate(x, y);
    if (crop.shape === 'tallbloom') {
      // big sunflower face
      ctx.fillStyle = '#ff8f00';
      for (var i = 0; i < 12; i++) {
        var a = i * Math.PI / 6;
        ctx.beginPath(); ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, r * 0.55, r * 0.28, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#6d4c41';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3e2723';
      ctx.beginPath(); ctx.arc(-3, -2, 2, 0, Math.PI * 2); ctx.arc(4, 3, 2, 0, Math.PI * 2); ctx.arc(2, -4, 1.5, 0, Math.PI * 2); ctx.fill();
    } else if (crop.shape === 'spike') {
      // lavender spike: column of purple dots
      ctx.fillStyle = color;
      for (var k = 0; k < 5; k++) {
        ctx.beginPath(); ctx.arc(0, -k * 7, 6 - k * 0.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // 5-petal flower
      ctx.fillStyle = color;
      for (var p = 0; p < 5; p++) {
        var ang = p * Math.PI * 2 / 5 - Math.PI / 2;
        ctx.beginPath(); ctx.ellipse(Math.cos(ang) * r * 0.7, Math.sin(ang) * r * 0.7, r * 0.55, r * 0.38, ang, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawFruiting(ctx, crop, c) {
    var shape = crop.shape;
    if (shape === 'root') {
      // leaves + round root poking out of the soil
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(-10, -14, 13, 6, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -14, 13, 6, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -18, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(0, -2, 15, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)';
      ctx.beginPath(); ctx.arc(-5, -7, 4, 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'tall' || shape === 'tallbloom') {
      // tall stalk + ears / bloom
      ctx.strokeStyle = '#558b2f'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -52); ctx.stroke();
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(-13, -22, 15, 6, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(13, -30, 15, 6, 0.5, 0, Math.PI * 2); ctx.fill();
      if (shape === 'tall') {
        ctx.fillStyle = c.fruit;
        ctx.beginPath(); ctx.ellipse(-9, -38, 8, 13, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(10, -44, 8, 13, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff176';
        ctx.beginPath(); ctx.arc(-9, -46, 2, 0, Math.PI * 2); ctx.arc(10, -52, 2, 0, Math.PI * 2); ctx.fill();
      } else {
        drawBloom(ctx, crop, 0, -52, 16, c.flower);
      }
    } else if (shape === 'biground') {
      // giant pumpkin on the ground
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(-16, -8, 16, 7, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(16, -8, 16, 7, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.ellipse(0, -4, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#bf360c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-10, -20); ctx.quadraticCurveTo(-8, -4, -10, 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -20); ctx.quadraticCurveTo(8, -4, 10, 10); ctx.stroke();
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(-2, -24, 5, 8);
    } else if (shape === 'vine') {
      // curling vine + purple pods
      ctx.strokeStyle = '#33691e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-14, -22, 2, -46); ctx.stroke();
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(-12, -14, 12, 7, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -26, 12, 7, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.ellipse(-4, -30, 5, 11, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -40, 5, 11, -0.3, 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'bush') {
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(0, -14, 24, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-16, -8, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(16, -8, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c.fruit;
      ctx.beginPath(); ctx.arc(-12, -12, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(6, -20, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -8, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-2, -6, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.4)';
      ctx.beginPath(); ctx.arc(-14, -14, 2, 0, Math.PI * 2); ctx.arc(4, -22, 2, 0, Math.PI * 2); ctx.fill();
    } else if (shape === 'spike') {
      drawStemLeaves(ctx, c);
      drawBloom(ctx, crop, 0, -30, 10, c.flower);
      drawBloom(ctx, crop, -12, -22, 8, c.flower);
      drawBloom(ctx, crop, 12, -22, 8, c.flower);
    } else {
      // round (tomato) / bloom: bush + fruits or blooms
      ctx.fillStyle = c.leafy;
      ctx.beginPath(); ctx.ellipse(0, -14, 22, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(-15, -8, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(15, -8, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
      if (crop.flower) {
        drawBloom(ctx, crop, -10, -22, 9, c.flower);
        drawBloom(ctx, crop, 10, -24, 9, c.flower);
        drawBloom(ctx, crop, 0, -30, 9, c.flower);
      } else {
        ctx.fillStyle = c.fruit;
        ctx.beginPath(); ctx.arc(-11, -12, 8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(8, -20, 8, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(13, -6, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-2, -24, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.35)';
        ctx.beginPath(); ctx.arc(-13, -14, 2.5, 0, Math.PI * 2); ctx.arc(6, -22, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  /* ---------------- gardener with watering can ---------------- */
  function drawGardener(ctx, game, time) {
    var g = game.gardener;
    var rect = plotRect(g.col, g.row);
    var x = rect.x + 26;
    var feetY = rect.y + rect.h - 4;
    ctx.save();
    ctx.translate(x, feetY);
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.ellipse(14, 2, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
    // legs
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-4, -26, 9, 26);
    ctx.fillRect(8, -26, 9, 26);
    // boots
    ctx.fillStyle = '#4e342e';
    ctx.fillRect(-6, -5, 12, 6);
    ctx.fillRect(6, -5, 12, 6);
    // body: green apron over shirt
    ctx.fillStyle = '#43a047';
    ctx.beginPath(); ctx.roundRect(-12, -58, 36, 34, 8); ctx.fill();
    ctx.fillStyle = '#fdd835';
    ctx.fillRect(-12, -58, 36, 6);
    // arms reaching right, holding the can
    ctx.strokeStyle = '#ffcc80'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(16, -50); ctx.lineTo(38, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -44); ctx.lineTo(34, -32); ctx.stroke();
    // head + straw hat
    ctx.fillStyle = '#ffcc9e';
    ctx.beginPath(); ctx.arc(6, -68, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffb300';
    ctx.beginPath(); ctx.ellipse(6, -76, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8f00';
    ctx.beginPath(); ctx.ellipse(6, -79, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    // smile + eye
    ctx.fillStyle = '#3e2723';
    ctx.beginPath(); ctx.arc(11, -70, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3e2723'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(9, -64, 4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // WATERING CAN — big, tilted, unmistakable
    ctx.save();
    ctx.translate(46, -38);
    ctx.rotate(0.5); // tilted spout-down
    ctx.fillStyle = '#42a5f5';
    ctx.beginPath(); ctx.roundRect(-14, -12, 30, 24, 6); ctx.fill();
    ctx.fillStyle = '#1e88e5';
    ctx.fillRect(-14, -12, 30, 6);
    // spout
    ctx.strokeStyle = '#1e88e5'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(14, 2); ctx.lineTo(30, 10); ctx.stroke();
    // rose head
    ctx.fillStyle = '#1565c0';
    ctx.beginPath(); ctx.arc(32, 11, 6, 0, Math.PI * 2); ctx.fill();
    // handle
    ctx.strokeStyle = '#1565c0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-14, 0, 9, Math.PI * 0.6, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
    ctx.restore();
    // droplets falling from the can onto the bed
    if (game.gardener.watering) {
      var dropX = x + 82, dropTop = feetY - 26;
      for (var i = 0; i < 7; i++) {
        var phase = ((time / 260 + i * 0.16) % 1);
        var dx = dropX + Math.sin(i * 2.3) * 7;
        var dy = dropTop + phase * 34;
        ctx.fillStyle = 'rgba(33,150,243,' + (1 - phase * 0.5) + ')';
        ctx.beginPath(); ctx.ellipse(dx, dy, 2.6, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      // splash
      ctx.fillStyle = 'rgba(33,150,243,.5)';
      ctx.beginPath(); ctx.ellipse(dropX, feetY - 2, 16, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ---------------- main draw ---------------- */
  function draw(ctx, game, hover, time) {
    var W = ctx.canvas.width, H = ctx.canvas.height;
    if (geom.W !== W || geom.H !== H) computeGeometry(W, H);

    // --- sunrise sky ---
    var sky = ctx.createLinearGradient(0, 0, 0, SKY_H + 40);
    sky.addColorStop(0, '#ff9a3d');
    sky.addColorStop(0.55, '#ffb74d');
    sky.addColorStop(1, '#ffe082');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, SKY_H + 40);
    // sun with rays
    var sunX = W - 110, sunY = 34;
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.fillStyle = 'rgba(255,213,74,.45)';
    for (var r = 0; r < 8; r++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3, -34, 6, 12);
    }
    ctx.restore();
    ctx.fillStyle = '#fff176';
    ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffca28';
    ctx.beginPath(); ctx.arc(sunX, sunY, 18, 0, Math.PI * 2); ctx.fill();
    // clouds
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    cloud(ctx, 90, 26, 1);
    cloud(ctx, 300, 16, 0.7);
    cloud(ctx, 480, 30, 0.85);
    // distant hills
    ctx.fillStyle = '#a1887f';
    ctx.beginPath(); ctx.moveTo(0, SKY_H + 6);
    ctx.quadraticCurveTo(W * 0.25, SKY_H - 26, W * 0.5, SKY_H + 4);
    ctx.quadraticCurveTo(W * 0.75, SKY_H - 18, W, SKY_H + 6);
    ctx.lineTo(W, SKY_H + 40); ctx.lineTo(0, SKY_H + 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.moveTo(0, SKY_H + 14);
    ctx.quadraticCurveTo(W * 0.3, SKY_H - 6, W * 0.62, SKY_H + 12);
    ctx.quadraticCurveTo(W * 0.85, SKY_H - 2, W, SKY_H + 12);
    ctx.lineTo(W, SKY_H + 40); ctx.lineTo(0, SKY_H + 40); ctx.closePath(); ctx.fill();

    // --- terraces ---
    for (var t = 0; t < TERRACES; t++) {
      var ty = geom.terraceY[t];
      var th = (H - SKY_H) / TERRACES;
      // grass lip above the terrace
      ctx.fillStyle = t === 0 ? '#aed581' : '#9ccc65';
      ctx.fillRect(0, ty, W, 10);
      // soil band
      var soilGrad = ctx.createLinearGradient(0, ty + 10, 0, ty + th);
      soilGrad.addColorStop(0, '#d7a86a');
      soilGrad.addColorStop(1, '#c08a4e');
      ctx.fillStyle = soilGrad;
      ctx.fillRect(0, ty + 10, W, th - 10);
      // terracotta retaining wall at the front of each terrace
      var wallY = ty + th - 15;
      ctx.fillStyle = '#b5651d';
      ctx.fillRect(0, wallY, W, 15);
      ctx.fillStyle = '#c97b33';
      for (var bx = 0; bx < W; bx += 34) ctx.fillRect(bx + 2, wallY + 2, 30, 11);
      ctx.fillStyle = 'rgba(0,0,0,.15)';
      ctx.fillRect(0, wallY + 13, W, 2);
      // terrace label
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.font = 'bold 11px Trebuchet MS, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('TERRACE ' + (t + 1), 8, ty + 8);
    }

    // --- plots ---
    for (var i = 0; i < geom.plots.length; i++) {
      var p = geom.plots[i];
      var plot = GardenGame.plotAt(game, p.col, p.row);
      // soil tile: warm light soil, edge-to-edge plant space
      var g2 = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
      g2.addColorStop(0, '#e8b877');
      g2.addColorStop(1, '#d29a5b');
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 8); ctx.fill();
      ctx.strokeStyle = plot.soil < 40 ? '#8d6e63' : '#a06a35';
      ctx.lineWidth = 2;
      ctx.stroke();
      // soil speckles
      ctx.fillStyle = 'rgba(120,72,20,.25)';
      for (var s = 0; s < 6; s++) {
        ctx.beginPath();
        ctx.arc(p.x + 12 + ((s * 37 + p.col * 13) % (p.w - 24)), p.y + 10 + ((s * 23 + p.row * 17) % (p.h - 20)), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      // soil quality tint (worn soil looks pale/dusty)
      if (plot.soil < 50) {
        ctx.fillStyle = 'rgba(220,200,160,' + (0.45 - plot.soil / 220) + ')';
        ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 8); ctx.fill();
      }
      // plant
      if (plot.cropId) {
        var crop = getCrop(plot.cropId);
        var stage = cropStageOf(crop, plot.age);
        drawPlant(ctx, crop, stage, p.x + p.w / 2, p.y + p.h - 12, p.w, p.h - 8, time);
      }
      // moisture bar (blue = full)
      ctx.fillStyle = 'rgba(0,0,0,.25)';
      ctx.fillRect(p.x + 8, p.y + p.h - 9, p.w - 16, 5);
      ctx.fillStyle = plot.moisture > 60 ? '#29b6f6' : plot.moisture > 30 ? '#ffb300' : '#e53935';
      ctx.fillRect(p.x + 8, p.y + p.h - 9, (p.w - 16) * plot.moisture / 100, 5);
      // READY tag + sparkles
      if (plot.cropId && GardenGame.isReady(game, plot)) {
        ctx.fillStyle = '#ffd54a';
        ctx.strokeStyle = '#e65100'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(p.x + p.w / 2 - 30, p.y - 2, 60, 16, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7a3b00';
        ctx.font = 'bold 10px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('READY!', p.x + p.w / 2, p.y + 10);
        drawSparkle(ctx, p.x + 14, p.y + 14, time);
        drawSparkle(ctx, p.x + p.w - 14, p.y + 22, time + 300);
      }
      // pest: aphids + warning badge
      if (plot.pest) {
        ctx.fillStyle = '#3e2723';
        ctx.beginPath(); ctx.arc(p.x + p.w - 20, p.y + 26, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x + p.w - 28, p.y + 32, 3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(p.x + p.w - 14, p.y + 34, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffeb3b';
        ctx.beginPath(); ctx.arc(p.x + p.w - 12, p.y + 12, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3e2723';
        ctx.font = 'bold 13px Trebuchet MS, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('!', p.x + p.w - 12, p.y + 17);
      }
      // hover highlight
      if (hover && hover.col === p.col && hover.row === p.row) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(p.x - 1, p.y - 1, p.w + 2, p.h + 2, 9); ctx.stroke();
      }
    }

    // --- gardener watering a bed ---
    drawGardener(ctx, game, time);

    // --- rain weather ---
    if (game.weather === 'rain') {
      ctx.strokeStyle = 'rgba(100,181,246,.7)';
      ctx.lineWidth = 2;
      for (var d = 0; d < 40; d++) {
        var rx = (d * 53 + (time / 12) % 60) % W;
        var ry = (d * 97 + (time / 6)) % H;
        ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke();
      }
    }

    // --- extra droplets from watering actions ---
    for (var di = 0; di < game.droplets.length; di++) {
      var dr = game.droplets[di];
      var rp = plotRect(dr.col, dr.row);
      ctx.fillStyle = 'rgba(33,150,243,.85)';
      ctx.beginPath();
      ctx.ellipse(rp.x + rp.w / 2 + dr.dx, rp.y + rp.h / 2 + dr.y, 2.5, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- burst sparkles ---
    for (var si = 0; si < game.sparkles.length; si++) {
      var sp = game.sparkles[si];
      var spRect = plotRect(sp.col, sp.row);
      drawSparkle(ctx, spRect.x + spRect.w / 2 + sp.dx, spRect.y + spRect.h / 2 + sp.dy, time);
    }

    // --- floating texts ---
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px Trebuchet MS, sans-serif';
    for (var fi = 0; fi < game.floaters.length; fi++) {
      var f = game.floaters[fi];
      var fr = plotRect(f.col, f.row);
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, fr.x + fr.w / 2, fr.y + 8 - (1 - f.life) * 26);
      ctx.globalAlpha = 1;
    }

    // --- confetti (festival) ---
    for (var ci = 0; ci < game.confetti.length; ci++) {
      var cf = game.confetti[ci];
      ctx.fillStyle = cf.color;
      ctx.fillRect(cf.x, cf.y, 7, 10);
    }
  }

  function cloud(ctx, x, y, scale) {
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.arc(14, -6, 12, 0, Math.PI * 2);
    ctx.arc(28, 0, 13, 0, Math.PI * 2);
    ctx.arc(14, 4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSparkle(ctx, x, y, time) {
    var tw = 0.6 + 0.4 * Math.sin(time / 200 + x);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(tw, tw);
    ctx.fillStyle = '#fff59d';
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.quadraticCurveTo(2, -2, 7, 0); ctx.quadraticCurveTo(2, 2, 0, 7);
    ctx.quadraticCurveTo(-2, 2, -7, 0); ctx.quadraticCurveTo(-2, -2, 0, -7);
    ctx.fill();
    ctx.restore();
  }

  global.GardenRender = {
    draw: draw, computeGeometry: computeGeometry, plotRect: plotRect, pickPlotAt: pickPlotAt
  };
})(window);
