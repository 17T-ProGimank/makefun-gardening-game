// render.js — draws the garden beds, the plants at every growth stage,
// the soil moisture and the watering can in hand, all on one 2D canvas.

import { CROPS, STAGE_NAMES } from './crops.js';
import { BED_COLS, BED_ROWS, plotStage } from './garden.js';

export const CANVAS_WIDTH = 760;
export const CANVAS_HEIGHT = 600;
const MARGIN = 16;
const GAP = 10;

export const PLOT_W = (CANVAS_WIDTH - MARGIN * 2 - GAP * (BED_COLS - 1)) / BED_COLS;
export const PLOT_H = (CANVAS_HEIGHT - MARGIN * 2 - GAP * (BED_ROWS - 1)) / BED_ROWS;

export function plotRect(row, col) {
  return {
    x: MARGIN + col * (PLOT_W + GAP),
    y: MARGIN + row * (PLOT_H + GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(x, y) {
  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      const r = plotRect(row, col);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * BED_COLS + col;
    }
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size / 3, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant, drawn for its growth stage. `t` is a slow sway for living plants.
export function drawPlant(ctx, crop, stage, cx, groundY, size, t) {
  const sway = Math.sin(t / 900 + cx) * 2;
  ctx.save();
  ctx.translate(cx + sway, groundY);
  if (stage === 0) {
    // Seeds: three little dots in the soil.
    ctx.fillStyle = '#f4e285';
    for (const dx of [-12, 0, 12]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    // Sprout: two small leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12);
    ctx.stroke();
    drawLeaf(ctx, -6, -14, 14, -0.7, crop.leaf);
    drawLeaf(ctx, 6, -14, 14, 0.7, crop.leaf);
  } else if (stage === 2) {
    // Growing: a stem with leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -18, 0, -30);
    ctx.stroke();
    drawLeaf(ctx, -8, -18, 18, -0.8, crop.leaf);
    drawLeaf(ctx, 9, -24, 18, 0.8, crop.leaf);
    drawLeaf(ctx, -4, -32, 15, -0.4, crop.leaf);
  } else if (stage === 3) {
    // Mature: a bushy plant with buds.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -24, 0, -44);
    ctx.stroke();
    drawLeaf(ctx, -14, -22, 24, -0.9, crop.leaf);
    drawLeaf(ctx, 15, -28, 24, 0.9, crop.leaf);
    drawLeaf(ctx, -10, -40, 20, -0.5, crop.leaf);
    drawLeaf(ctx, 10, -44, 20, 0.5, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(-6, -46, 4, 0, Math.PI * 2);
    ctx.arc(7, -48, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage === 4) {
    // Ready: full plant, big fruit, a sparkle so it is easy to spot.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(6, -26, 0, -48);
    ctx.stroke();
    drawLeaf(ctx, -16, -24, 26, -0.9, crop.leaf);
    drawLeaf(ctx, 17, -30, 26, 0.9, crop.leaf);
    drawLeaf(ctx, -11, -44, 22, -0.5, crop.leaf);
    drawLeaf(ctx, 12, -46, 22, 0.5, crop.leaf);
    const fruitR = crop.id === 'pumpkin' ? 17 : 11;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(-9, -52, fruitR, 0, Math.PI * 2);
    ctx.arc(10, -54, fruitR * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-12, -56, 3, 0, Math.PI * 2);
    ctx.arc(7, -58, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Sparkle.
    ctx.strokeStyle = '#fff176';
    ctx.lineWidth = 2;
    const sx = 22;
    const sy = -62;
    ctx.beginPath();
    ctx.moveTo(sx - 6, sy);
    ctx.lineTo(sx + 6, sy);
    ctx.moveTo(sx, sy - 6);
    ctx.lineTo(sx, sy + 6);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWilted(ctx, cx, groundY) {
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-10, -14, -18, -16);
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(10, -12, 16, -20);
  ctx.stroke();
  ctx.fillStyle = '#a1887f';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('wilted', 0, -26);
  ctx.restore();
}

function drawWateringCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#4fc3f7';
  roundRect(ctx, -16, -12, 34, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#0288d1';
  ctx.beginPath();
  ctx.moveTo(18, -6);
  ctx.lineTo(34, -16);
  ctx.lineTo(34, -2);
  ctx.lineTo(18, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0288d1';
  ctx.fillRect(32, -20, 6, 8);
  ctx.strokeStyle = '#01579b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-18, -2, 9, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

export function drawGarden(ctx, garden, ui, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Sky-to-grass backdrop.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, '#bfe8a8');
  sky.addColorStop(1, '#8fce7d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  for (let row = 0; row < BED_ROWS; row++) {
    for (let col = 0; col < BED_COLS; col++) {
      const i = row * BED_COLS + col;
      const plot = garden.plots[i];
      const r = plotRect(row, col);
      const hovered = ui.hoverPlot === i;
      const selected = ui.selectedPlot === i;

      // Soil bed.
      ctx.fillStyle = hovered ? '#8d6e63' : '#795548';
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      ctx.fillStyle = plot.moisture > 0 ? '#5d4037' : '#6d4c41';
      roundRect(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 9);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 2;
      for (let f = 1; f < 4; f++) {
        const fy = r.y + (r.h / 4) * f;
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }

      const cx = r.x + r.w / 2;
      const groundY = r.y + r.h - 26;
      const stage = plotStage(plot);
      if (plot.wilted) {
        drawWilted(ctx, cx, groundY);
      } else if (stage >= 0) {
        const crop = CROPS[plot.cropId];
        drawPlant(ctx, crop, stage, cx, groundY, PLOT_W, time);
      }

      // Moisture bar under the plot.
      const barW = r.w - 24;
      const barX = r.x + 12;
      const barY = r.y + r.h - 14;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      roundRect(ctx, barX, barY, barW, 7, 3.5);
      ctx.fill();
      if (plot.moisture > 0) {
        ctx.fillStyle = '#29b6f6';
        roundRect(ctx, barX, barY, barW * (plot.moisture / 100), 7, 3.5);
        ctx.fill();
      }
      // Water drop icon at the bar's left.
      ctx.fillStyle = plot.moisture > 0 ? '#4fc3f7' : 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(barX - 2, barY + 3, 3, 0, Math.PI * 2);
      ctx.fill();

      // Fertility stars, top-left of the bed.
      ctx.font = '12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffd54f';
      ctx.fillText('★'.repeat(plot.fertility) + '☆'.repeat(3 - plot.fertility), r.x + 8, r.y + 17);

      // Stage label for planted plots.
      if (stage >= 0 && !plot.wilted) {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.fillText(STAGE_NAMES[stage], r.x + r.w - 8, r.y + 17);
      }

      if (selected) {
        ctx.strokeStyle = '#fff176';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 12);
        ctx.stroke();
      }
    }
  }

  // The watering can in hand follows the mouse when that tool is chosen.
  if (ui.tool === 'can' && ui.mouse.x >= 0) {
    drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 8, 1);
    ctx.fillStyle = 'rgba(41,182,246,0.9)';
    for (let d = 0; d < 3; d++) {
      ctx.beginPath();
      ctx.arc(ui.mouse.x + 26 + d * 5, ui.mouse.y + 18 + ((time / 120 + d * 7) % 14), 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
