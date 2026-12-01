// input.js — mouse and keyboard play: click a bed with the chosen tool,
// number keys switch tools, Enter ends the day, S sells the harvest.

import { CROP_ORDER } from './crops.js';
import { plotAt } from './render.js';

export function attachInput(canvas, garden, ui, actions) {
  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    ui.mouse = p;
    ui.hoverPlot = plotAt(p.x, p.y);
  });

  canvas.addEventListener('mouseleave', () => {
    ui.mouse = { x: -1, y: -1 };
    ui.hoverPlot = -1;
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    const index = plotAt(p.x, p.y);
    if (index < 0) return;
    ui.selectedPlot = index;
    actions.useTool(index);
  });

  document.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    if (key === '1') actions.selectTool('trowel');
    else if (key === '2') actions.selectTool('can');
    else if (key === '3') actions.selectTool('harvest');
    else if (key === '4') actions.selectTool('compost');
    else if (key === 'enter') actions.endDay();
    else if (key === 's') actions.sellHarvest();
    else if (key >= 'a' && key <= 'f') {
      const cropId = CROP_ORDER[key.charCodeAt(0) - 97];
      if (cropId) actions.selectSeed(cropId);
    }
  });
}
