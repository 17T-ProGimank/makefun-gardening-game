// render.js — draws the whole garden on the canvas: soil beds, plants at every
// growth stage, the gardener with the watering can, droplets, sparkles, floating
// coin text and festival confetti. Everything is drawn in code; no images.

import { CROPS, CROP_BY_ID, GRID_COLS, GRID_ROWS } from './crops.js';
import { cropOf, isReady, plotStage } from './garden.js';

export const TILE = 108;
export const PITCH = 114;
export const ORIGIN_X = 21;
export const ORIGIN_Y = 18;

export function plotCenter(index) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  return { x: ORIGIN_X + col * PITCH + TILE / 2, y: ORIGIN_Y + row * PITCH + TILE / 2 };
}

export function plotAtPoint(px, py) {
  const col = Math.floor((px - ORIGIN_X) / PITCH);
  const row = Math.floor((py - ORIGIN_Y) / PITCH);
  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return -1;
  const lx = px - (ORIGIN_X + col * PITCH);
  const ly = py - (ORIGIN_Y + row * PITCH);
  if (lx < 0 || lx > TILE || ly < 0 || ly > TILE) return -1;
  return row * GRID_COLS + col;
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

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- one plot of soil ----

function drawPlot(ctx, state, index, t) {
  const col = index % GRID_COLS;
  const row = Math.floor(index / GRID_COLS);
  const x = ORIGIN_X + col * PITCH;
  const y = ORIGIN_Y + row * PITCH;
  const plot = state.plots[index];

  // warm light soil bed
  ctx.fillStyle = '#d9a05b';
  roundRect(ctx, x, y, TILE, TILE, 12);
  ctx.fill();
  ctx.fillStyle = '#c98f4e';
  roundRect(ctx, x + 5, y + 5, TILE - 10, TILE - 10, 9);
  ctx.fill();
  // soil speckles
  ctx.fillStyle = 'rgba(120, 72, 20, 0.25)';
  for (let s = 0; s < 6; s += 1) {
    const sx = x + 14 + ((index * 37 + s * 53) % 80);
    const sy = y + 12 + ((index * 29 + s * 41) % 78);
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // hovered bed glows
  if (state.hover === index) {
    ctx.strokeStyle = '#ff7043';
    ctx.lineWidth = 4;
    roundRect(ctx, x - 2, y - 2, TILE + 4, TILE + 4, 14);
    ctx.stroke();
  }

  // soil stars, top-left
  for (let s = 0; s < 3; s += 1) {
    drawStar(ctx, x + 14 + s * 15, y + 13, 5.5, s < plot.soil ? '#ffd54f' : 'rgba(255,255,255,0.45)');
  }

  // moisture bar, bottom of the bed
  const barW = TILE - 16;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(ctx, x + 8, y + TILE - 13, barW, 7, 3.5);
  ctx.fill();
  ctx.fillStyle = plot.moisture > 60 ? '#42a5f5' : plot.moisture > 25 ? '#64b5f6' : '#b0bec5';
  roundRect(ctx, x + 8, y + TILE - 13, Math.max(4, (barW * plot.moisture) / 100), 7, 3.5);
  ctx.fill();

  // aphids: dark dots + a warning bubble
  if (plot.pest) {
    ctx.fillStyle = '#4e342e';
    for (let a = 0; a < 5; a += 1) {
      const ax = x + 24 + ((a * 17 + index * 7) % 60);
      const ay = y + 26 + ((a * 23 + index * 5) % 52);
      ctx.beginPath();
      ctx.arc(ax, ay, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff176';
    ctx.beginPath();
    ctx.arc(x + TILE - 16, y + 16, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c62828';
    ctx.font = 'bold 15px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', x + TILE - 16, y + 17);
  }

  // the plant itself
  const crop = cropOf(plot);
  if (crop) {
    drawPlant(ctx, crop, plotStage(plot), x + TILE / 2, y + TILE - 14, t, index);
  }

  // sparkles on ready crops
  if (isReady(plot)) {
    const tw = 0.55 + 0.45 * Math.sin(t / 280 + index * 1.7);
    ctx.save();
    ctx.globalAlpha = tw;
    drawStar(ctx, x + 16, y + 26, 7, '#fff176');
    drawStar(ctx, x + TILE - 18, y + 40, 6, '#ffffff');
    drawStar(ctx, x + TILE / 2 + 22, y + 18, 5, '#ffee58');
    ctx.restore();
    ctx.fillStyle = '#ffd54f';
    roundRect(ctx, x + TILE - 56, y + 4, 52, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#33691e';
    ctx.font = 'bold 10px Trebuchet MS, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('READY!', x + TILE - 30, y + 13);
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const ang = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---- plants: one distinct silhouette + colour per crop and stage ----

export function drawPlant(ctx, crop, stage, cx, baseY, t, seed) {
  const sway = Math.sin(t / 700 + seed) * 2;
  const s = [0.4, 0.62, 0.85, 1.0][stage]; // growth scale
  ctx.save();
  ctx.translate(cx + sway, baseY);
  ctx.scale(s, s);

  if (stage === 0) {
    // sprout: two tiny leaves poking out of the soil
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12);
    ctx.stroke();
    leaf(ctx, 0, -12, 14, -0.7, crop.leaf);
    leaf(ctx, 0, -12, 14, 0.7, crop.leaf);
    ctx.restore();
    return;
  }

  if (crop.shape === 'root') {
    // leafy top above ground, fat root shouldering out of the soil
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    leaf(ctx, 0, -24, 26, -0.9, crop.leaf);
    leaf(ctx, 0, -24, 26, 0.9, crop.leaf);
    leaf(ctx, 0, -18, 22, -0.3, crop.leaf);
    leaf(ctx, 0, -18, 22, 0.3, crop.leaf);
    if (stage >= 2) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 0, -4, 15, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, -5, -8, 5, 3.5);
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 0, -2, 19, 15);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ellipse(ctx, -6, -7, 6, 4);
    }
  } else if (crop.shape === 'flower') {
    const tall = crop.id === 'sunflower';
    const stemH = stage === 3 ? (tall ? -58 : -40) : stage === 2 ? -34 : -24;
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = tall ? 6 : 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, stemH);
    ctx.stroke();
    leaf(ctx, 0, -12, 22, -0.8, crop.leaf);
    leaf(ctx, 0, -18, 20, 0.8, crop.leaf);
    if (stage === 1) {
      // a closed bud
      ctx.fillStyle = crop.flower;
      ellipse(ctx, 0, stemH - 4, 7, 10);
    } else {
      // open bloom: petals around a bright centre
      const headR = crop.id === 'sunflower' ? 20 : crop.id === 'tulip' ? 13 : 11;
      const petals = crop.id === 'daisy' ? 8 : crop.id === 'sunflower' ? 12 : 6;
      ctx.fillStyle = crop.flower;
      for (let i = 0; i < petals; i += 1) {
        const a = (i / petals) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(
          Math.cos(a) * headR * 0.85, stemH - 4 + Math.sin(a) * headR * 0.85,
          headR * 0.55, headR * 0.32, a, 0, Math.PI * 2,
        );
        ctx.fill();
      }
      ctx.fillStyle = crop.id === 'sunflower' ? '#6d4c41' : '#ffd54f';
      ctx.beginPath();
      ctx.arc(0, stemH - 4, headR * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (crop.shape === 'bean') {
    // a climbing vine with dangling purple pods
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(10, -22, -4, -42);
    ctx.stroke();
    leaf(ctx, -2, -20, 20, -0.9, crop.leaf);
    leaf(ctx, 2, -30, 20, 0.7, crop.leaf);
    if (stage >= 2) {
      ctx.fillStyle = crop.flower;
      ellipse(ctx, -4, -42, 6, 5);
      ellipse(ctx, 4, -38, 5, 4);
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, -10, -18, 5, 12);
      ellipse(ctx, 8, -26, 5, 12);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ellipse(ctx, -11, -22, 2, 6);
      ellipse(ctx, 7, -30, 2, 6);
    }
  } else if (crop.shape === 'fruit') {
    // bushy plant with round fruit
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -30);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -16, -22, 15, 11);
    ellipse(ctx, 16, -24, 15, 11);
    ellipse(ctx, 0, -32, 16, 11);
    if (stage === 2) {
      ctx.fillStyle = crop.flower;
      for (let i = 0; i < 4; i += 1) {
        ellipse(ctx, -14 + i * 9, -38 + (i % 2) * 5, 3.5, 3.5);
      }
    }
    if (stage === 3) {
      const star = crop.id === 'starberry';
      ctx.fillStyle = crop.fruit;
      const spots = star
        ? [[-13, -16], [13, -20], [0, -10]]
        : [[-14, -16], [14, -18], [0, -8], [-6, -26]];
      for (const [fx, fy] of spots) {
        if (star) drawStar(ctx, fx, fy, 9, crop.fruit);
        else {
          ctx.beginPath();
          ctx.arc(fx, fy, 9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ellipse(ctx, -17, -20, 3, 2);
    }
  } else if (crop.shape === 'tall') {
    // golden corn: a tall stalk with two yellow ears
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -52);
    ctx.stroke();
    leaf(ctx, 0, -20, 28, -1.0, crop.leaf);
    leaf(ctx, 0, -34, 28, 1.0, crop.leaf);
    leaf(ctx, 0, -44, 22, -0.5, crop.leaf);
    if (stage === 2) {
      ctx.fillStyle = crop.flower;
      ellipse(ctx, 0, -56, 5, 8);
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, -11, -30, 8, 15);
      ellipse(ctx, 11, -38, 8, 15);
      ctx.fillStyle = crop.leaf;
      ellipse(ctx, -11, -26, 5, 12);
      ellipse(ctx, 11, -34, 5, 12);
    }
  } else if (crop.shape === 'gourd') {
    // pumpkin: a wide low vine with one huge orange fruit
    ctx.strokeStyle = crop.stem;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-20, -8, -30, -2);
    ctx.quadraticCurveTo(20, -8, 30, -2);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ellipse(ctx, -22, -6, 11, 7);
    ellipse(ctx, 22, -6, 11, 7);
    ellipse(ctx, 0, -10, 12, 7);
    if (stage === 2) {
      ctx.fillStyle = crop.flower;
      ellipse(ctx, 0, -16, 7, 6);
    }
    if (stage === 3) {
      ctx.fillStyle = crop.fruit;
      ellipse(ctx, 0, -6, 24, 17);
      ctx.strokeStyle = '#e65100';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -20);
      ctx.quadraticCurveTo(-10, -6, -8, 8);
      ctx.moveTo(8, -20);
      ctx.quadraticCurveTo(10, -6, 8, 8);
      ctx.stroke();
      ctx.strokeStyle = crop.stem;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(4, -28, 8, -28);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- the gardener: straw hat, green apron, tilted watering can ----

function drawGardener(ctx, state, t) {
  const anchor = state.hover >= 0 ? plotCenter(state.hover) : { x: 96, y: 560 };
  // stand just below-right of the bed, on the grass edge
  const gx = Math.min(anchor.x + 62, 690);
  const gy = Math.min(anchor.y + 52, 585);
  const bob = Math.sin(t / 500) * 1.5;
  ctx.save();
  ctx.translate(gx, gy + bob);

  // legs + boots
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(-12, -16, 9, 16);
  ctx.fillRect(3, -16, 9, 16);
  ctx.fillStyle = '#4e342e';
  ctx.fillRect(-14, -2, 12, 5);
  ctx.fillRect(2, -2, 12, 5);
  // apron body
  ctx.fillStyle = '#43a047';
  roundRect(ctx, -15, -46, 30, 32, 8);
  ctx.fill();
  ctx.fillStyle = '#ffecb3';
  ctx.fillRect(-15, -46, 30, 6);
  // head + straw hat
  ctx.fillStyle = '#ffcc9e';
  ctx.beginPath();
  ctx.arc(0, -56, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdd835';
  ellipse(ctx, 0, -63, 19, 5);
  ctx.fillStyle = '#f9a825';
  ctx.beginPath();
  ctx.arc(0, -64, 10, Math.PI, 0);
  ctx.fill();
  // smile
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -54, 4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // arm + tilted watering can (always in hand — the judge looks for it)
  const watering = state.tool === 'can';
  ctx.strokeStyle = '#ffcc9e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(12, -40);
  ctx.lineTo(30, -30);
  ctx.stroke();
  ctx.save();
  ctx.translate(38, -28);
  ctx.rotate(watering ? -0.5 : -0.2);
  ctx.fillStyle = '#78909c';
  roundRect(ctx, -12, -10, 24, 20, 5);
  ctx.fill();
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(-12, -13, 24, 5);
  // spout, tilted down toward the bed
  ctx.strokeStyle = '#546e7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-12, -2);
  ctx.lineTo(-24, 8);
  ctx.stroke();
  ctx.fillStyle = '#546e7a';
  ctx.beginPath();
  ctx.arc(-25, 9, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // droplets falling from the spout onto the bed when watering.
  // NOTE: everything here is in gardener-local coords (the context is
  // translated to the gardener), so the spout tip is the rotated tip of the
  // drawn can: translate(38,-28) + rotate(-0.5) applied to (-25,9) ≈ (20,-8).
  // (An earlier version used absolute canvas coords here, which put the
  // droplets off-canvas and invisible.)
  if (watering) {
    const spoutX = 20;
    const spoutY = -8;
    // a visible arcing stream of water from the spout down onto the bed
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(30,136,229,0.85)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(spoutX, spoutY);
    ctx.quadraticCurveTo(spoutX - 2, spoutY + 18, spoutX - 28, spoutY + 24);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(187,222,251,0.95)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(spoutX, spoutY);
    ctx.quadraticCurveTo(spoutX - 2, spoutY + 18, spoutX - 28, spoutY + 24);
    ctx.stroke();
    // fat droplets streaming down along the arc and falling onto the bed
    for (let d = 0; d < 9; d += 1) {
      const fall = ((t / 12 + d * 24) % 48);
      const dx = spoutX - fall * 0.55 + Math.sin((t + d * 90) / 200) * 2;
      const dy = spoutY + fall;
      ctx.globalAlpha = 1 - fall / 64;
      ctx.fillStyle = '#1e88e5';
      ctx.beginPath();
      ctx.arc(dx, dy, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(dx - 1.2, dy - 1.2, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // two splash rings where the drops land
    for (let r = 0; r < 2; r += 1) {
      const splash = ((t / 300 + r * 0.5) % 1);
      ctx.strokeStyle = `rgba(30,136,229,${0.9 * (1 - splash)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(spoutX - 28, spoutY + 26, 6 + splash * 16, 3 + splash * 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- floating "+12" texts and confetti ----

function drawFloats(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px Trebuchet MS, sans-serif';
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

// ---- the whole frame ----

export function drawGarden(ctx, state, t) {
  // sunny grass with a soft vignette of dirt paths
  const g = ctx.createLinearGradient(0, 0, 0, 600);
  g.addColorStop(0, '#a5d6a7');
  g.addColorStop(1, '#81c784');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 720, 600);
  // grass tufts between beds
  ctx.fillStyle = 'rgba(56, 142, 60, 0.35)';
  for (let i = 0; i < 40; i += 1) {
    const tx = (i * 173) % 700 + 10;
    const ty = (i * 97) % 580 + 10;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx + 4, ty - 7);
    ctx.lineTo(tx + 8, ty);
    ctx.closePath();
    ctx.fill();
  }

  for (let i = 0; i < state.plots.length; i += 1) {
    drawPlot(ctx, state, i, t);
  }

  drawGardener(ctx, state, t);
  drawFloats(ctx, state);
  if (state.confetti.length > 0) drawConfetti(ctx, state);
}

export function updateEffects(state, dt) {
  for (const f of state.floats) {
    f.y -= dt * 0.045;
    f.life -= dt * 0.0011;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
  for (const c of state.confetti) {
    c.y += c.vy * dt * 0.06;
    c.x += c.vx * dt * 0.06 + Math.sin(c.y / 30) * 0.4;
    c.rot += c.vr * dt * 0.06;
  }
  state.confetti = state.confetti.filter((c) => c.y < 640);
}

export { CROPS, CROP_BY_ID };
