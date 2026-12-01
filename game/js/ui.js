// ui.js — the side panels around the beds: tools, seed shop and inventory,
// harvest basket, the season calendar and the day log.

import { BOUNTY_CROP_ID, CROP_ORDER, CROPS, SEASON_DAYS, SEASON_GOAL_COINS, sellPriceOf } from './crops.js';
import { SEASON_GOAL_COINS as GOAL } from './crops.js';
import { WEATHER_LABEL, harvestCount, seasonStars, weatherForDay } from './garden.js';

export const TOOLS = [
  { id: 'trowel', name: 'Trowel', icon: '⛏', key: '1', hint: 'Plant seeds / clear wilted plants' },
  { id: 'can', name: 'Watering Can', icon: '💧', key: '2', hint: 'Water a planted bed' },
  { id: 'harvest', name: 'Harvest Hand', icon: '✋', key: '3', hint: 'Pick crops that are Ready!' },
  { id: 'compost', name: 'Compost', icon: '🌱', key: '4', hint: 'Enrich a bed’s soil (uses 1 compost)' },
];

const WEATHER_ICON = { sun: '☀️', cloud: '☁️', rain: '🌧️' };

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function buildPanels(root, state, handlers) {
  const aside = el('aside', 'panels');
  root.appendChild(aside);

  // Tools.
  const toolsBox = el('section', 'panel');
  toolsBox.appendChild(el('h2', '', 'Tools'));
  const toolRow = el('div', 'tool-row');
  for (const tool of TOOLS) {
    const btn = el('button', 'tool-btn', `${tool.icon} ${tool.name}`);
    btn.dataset.tool = tool.id;
    btn.title = `${tool.hint}  [key ${tool.key}]`;
    btn.addEventListener('click', () => handlers.selectTool(tool.id));
    toolRow.appendChild(btn);
  }
  toolsBox.appendChild(toolRow);
  toolsBox.appendChild(el('p', 'hint', 'Click a bed with the chosen tool. Keys 1–4 switch tools.'));
  aside.appendChild(toolsBox);

  // Seed shop + seed inventory.
  const shopBox = el('section', 'panel');
  shopBox.appendChild(el('h2', '', 'Seed Shop & Seeds'));
  const seedList = el('div', 'seed-list');
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const card = el('button', 'seed-card');
    card.dataset.crop = id;
    card.addEventListener('click', () => handlers.selectSeed(id));
    const name = el('span', 'seed-name', `${crop.short} — ${crop.seedCost}🪙`);
    const count = el('span', 'seed-count', '');
    card.append(name, count);
    seedList.appendChild(card);
  }
  shopBox.appendChild(seedList);
  const buyRow = el('div', 'buy-row');
  const buyBtn = el('button', 'buy-btn', 'Buy selected seed');
  buyBtn.addEventListener('click', handlers.buySelectedSeed);
  const compostBtn = el('button', 'buy-btn', `Buy compost (5🪙)`);
  compostBtn.addEventListener('click', handlers.buyCompost);
  buyRow.append(buyBtn, compostBtn);
  shopBox.appendChild(buyRow);
  shopBox.appendChild(el('p', 'hint', 'Click a seed to choose it, then plant with the trowel.'));
  aside.appendChild(shopBox);

  // Harvest basket.
  const basketBox = el('section', 'panel');
  basketBox.appendChild(el('h2', '', 'Harvest Basket'));
  const basketList = el('div', 'basket-list');
  basketBox.appendChild(basketList);
  const sellBtn = el('button', 'sell-btn', 'Sell all harvest');
  sellBtn.addEventListener('click', handlers.sellHarvest);
  basketBox.appendChild(sellBtn);
  aside.appendChild(basketBox);

  // Season calendar.
  const calBox = el('section', 'panel');
  calBox.appendChild(el('h2', '', 'Season Calendar — Sunpetal Season'));
  const calGrid = el('div', 'calendar');
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cell = el('div', 'cal-day');
    cell.dataset.day = String(d);
    calGrid.appendChild(cell);
  }
  calBox.appendChild(calGrid);
  const bounty = el('p', 'bounty', `⭐ Bounty crop: ${CROPS[BOUNTY_CROP_ID].name} pays DOUBLE this season!`);
  calBox.appendChild(bounty);
  const goal = el('p', 'goal', '');
  calBox.appendChild(goal);
  const goalBar = el('div', 'goal-bar');
  goalBar.appendChild(el('div', 'goal-fill'));
  calBox.appendChild(goalBar);
  aside.appendChild(calBox);

  // End day + log.
  const dayBox = el('section', 'panel');
  const endBtn = el('button', 'end-day-btn', '🌙 End Day  [Enter]');
  endBtn.addEventListener('click', handlers.endDay);
  dayBox.appendChild(endBtn);
  const logList = el('ul', 'log');
  dayBox.appendChild(logList);
  aside.appendChild(dayBox);

  // Season-end overlay.
  const overlay = el('div', 'overlay hidden');
  overlay.appendChild(el('h2', '', 'Season Complete!'));
  overlay.appendChild(el('p', 'overlay-stars', ''));
  overlay.appendChild(el('p', 'overlay-text', ''));
  const againBtn = el('button', 'again-btn', '↻ Play a new season');
  againBtn.addEventListener('click', handlers.newSeason);
  overlay.appendChild(againBtn);
  root.appendChild(overlay);

  return { aside, toolRow, seedList, basketList, sellBtn, calGrid, goal, goalBar, endBtn, logList, overlay };
}

export function refreshPanels(refs, garden, ui) {
  // Tools.
  for (const btn of refs.toolRow.querySelectorAll('.tool-btn')) {
    btn.classList.toggle('active', btn.dataset.tool === ui.tool);
  }
  // Seeds.
  for (const card of refs.seedList.querySelectorAll('.seed-card')) {
    const id = card.dataset.crop;
    const crop = CROPS[id];
    const owned = garden.seeds[id] || 0;
    card.querySelector('.seed-count').textContent = `own ${owned}`;
    card.classList.toggle('selected', ui.selectedSeed === id);
    card.classList.toggle('bounty', id === BOUNTY_CROP_ID);
    card.title = `${crop.name}: ${crop.blurb} Needs ${crop.days} watered days. Sells for ${sellPriceOf(crop)}🪙${id === BOUNTY_CROP_ID ? ' (bounty ×2!)' : ''}.`;
  }
  // Harvest basket.
  refs.basketList.innerHTML = '';
  const entries = Object.entries(garden.harvest).filter(([, n]) => n > 0);
  if (entries.length === 0) {
    refs.basketList.appendChild(el('p', 'empty', 'Nothing harvested yet — pick a Ready! crop.'));
  } else {
    for (const [id, n] of entries) {
      const crop = CROPS[id];
      refs.basketList.appendChild(el('p', 'basket-item', `${crop.name} × ${n} — ${sellPriceOf(crop)}🪙 each`));
    }
  }
  refs.sellBtn.disabled = harvestCount(garden) === 0;
  refs.sellBtn.textContent = `Sell all harvest (${harvestCount(garden)} items)`;
  // Calendar.
  for (const cell of refs.calGrid.querySelectorAll('.cal-day')) {
    const d = Number(cell.dataset.day);
    const weather = weatherForDay(d);
    cell.classList.toggle('past', d < garden.day);
    cell.classList.toggle('today', d === garden.day && !garden.over);
    cell.textContent = `${WEATHER_ICON[weather]} ${d}`;
    cell.title = `Day ${d}: ${WEATHER_LABEL[weather]}`;
  }
  refs.goal.textContent = `Season goal: earn ${SEASON_GOAL_COINS}🪙 — you have ${garden.earned}🪙 (${garden.day > SEASON_DAYS ? 'done' : `day ${Math.min(garden.day, SEASON_DAYS)} of ${SEASON_DAYS}`})`;
  refs.goalBar.querySelector('.goal-fill').style.width = `${Math.min(100, (garden.earned / GOAL) * 100)}%`;
  // End day + log.
  refs.endBtn.disabled = garden.over;
  refs.endBtn.textContent = garden.over ? 'Season over' : `🌙 End Day ${garden.day}  [Enter]`;
  refs.logList.innerHTML = '';
  for (const line of garden.log.slice(0, 8)) {
    refs.logList.appendChild(el('li', '', line));
  }
  // Overlay.
  if (garden.over) {
    refs.overlay.classList.remove('hidden');
    const stars = seasonStars(garden);
    refs.overlay.querySelector('.overlay-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    refs.overlay.querySelector('.overlay-text').textContent =
      `You earned ${garden.earned} coins in ${SEASON_DAYS} days. ` +
      (stars === 3 ? 'The Sunpetal Star shines on your garden!' : 'Try a new season and beat your score!');
  } else {
    refs.overlay.classList.add('hidden');
  }
}

export function refreshHeader(garden) {
  document.getElementById('coins').textContent = `🪙 ${garden.coins}`;
  document.getElementById('day-label').textContent = garden.over
    ? 'Season complete'
    : `Day ${garden.day} of ${SEASON_DAYS} — ${WEATHER_LABEL[weatherForDay(garden.day)]}`;
  document.getElementById('earned').textContent = `Earned ${garden.earned}🪙 / ${SEASON_GOAL_COINS}🪙`;
}
