// input.js — mouse clicks on the garden beds and keyboard shortcuts.
// One clear job: turn player gestures into game actions, nothing else.

import { CROPS } from './crops.js';
import { applyTool } from './garden.js';
import { plotAtPoint } from './render.js';

// Wire the canvas: hover tracks the gardener's bed, click uses the active tool.
export function attachCanvasInput(canvas, state, onAction) {
  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const hit = plotAtPoint(px, py);
    if (hit !== state.hover) state.hover = hit;
  });
  canvas.addEventListener('mouseleave', () => {
    state.hover = -1;
  });
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const px = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const py = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const hit = plotAtPoint(px, py);
    if (hit < 0) return;
    onAction(applyTool(state, hit));
  });
}

// Keyboard: 1–4 tools, A–J seeds, Enter ends the day, S sells the basket.
export function attachKeyboard(state, callbacks) {
  const toolKeys = { 1: 'trowel', 2: 'can', 3: 'hand', 4: 'compost' };
  window.addEventListener('keydown', (ev) => {
    if (ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'TEXTAREA')) return;
    const key = ev.key.toLowerCase();
    if (toolKeys[ev.key]) {
      state.tool = toolKeys[ev.key];
      callbacks.onToolChange(state.tool);
      ev.preventDefault();
      return;
    }
    const seed = CROPS.find((c) => c.key.toLowerCase() === key);
    if (seed) {
      callbacks.onSeedSelect(seed.id);
      ev.preventDefault();
      return;
    }
    if (ev.key === 'Enter') {
      callbacks.onEndDay();
      ev.preventDefault();
      return;
    }
    if (key === 's') {
      callbacks.onSell();
      ev.preventDefault();
    }
  });
}

// Tool buttons in the left panel: click to switch tools.
export function attachToolButtons(state, onToolChange) {
  const buttons = document.querySelectorAll('.tool-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.tool = btn.dataset.tool;
      onToolChange(state.tool);
    });
  });
}
