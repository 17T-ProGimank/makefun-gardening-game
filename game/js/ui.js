// ui.js — every DOM panel around the canvas: the top bar, seed pouch, harvest
// basket, market orders and the 14-day season calendar, plus the day-summary
// and festival overlays. The canvas itself is render.js's job.

import {
  CROPS, CROP_BY_ID, FESTIVAL_BEAUTY_GOAL, FESTIVAL_COIN_GOAL,
  FORECAST, SEASON_DAYS, WEATHER,
} from './crops.js';
import {
  TOOLS, basketValue, buySeed, fillOrder, isReady, selectSeed, sellBasket,
} from './garden.js';

let els = null;

function $(id) {
  return document.getElementById(id);
}

export function initUI(state, callbacks) {
  els = {
    day: $('stat-day'),
    weather: $('stat-weather'),
    coins: $('stat-coins'),
    goalCoins: $('goal-coins'),
    goalBeauty: $('goal-beauty'),
    goalFill: $('goal-fill'),
    seedList: $('seed-list'),
    compostCount: $('compost-count'),
    toolHint: $('tool-hint'),
    status: $('stage-status'),
    basketList: $('basket-list'),
    basketTotal: $('basket-total'),
    sellBtn: $('sell-btn'),
    ordersBoard: $('orders-board'),
    calendar: $('calendar-strip'),
    summaryOverlay: $('summary-overlay'),
    summaryTitle: $('summary-title'),
    summaryLines: $('summary-lines'),
    summaryContinue: $('summary-continue'),
    festivalOverlay: $('festival-overlay'),
    festivalTitle: $('festival-title'),
    festivalText: $('festival-text'),
    festivalStats: $('festival-stats'),
    festivalContinue: $('festival-continue'),
    endDayBtn: $('end-day-btn'),
  };
  buildCalendar();
  els.endDayBtn.addEventListener('click', callbacks.onEndDay);
  els.sellBtn.addEventListener('click', () => {
    setStatus(sellBasket(state));
    refreshAll(state);
  });
  els.summaryContinue.addEventListener('click', () => {
    els.summaryOverlay.classList.add('hidden');
    if (state.seasonOver) showFestival(state);
  });
  els.festivalContinue.addEventListener('click', () => {
    els.festivalOverlay.classList.add('hidden');
  });
  refreshAll(state);
}

export function setStatus(text) {
  if (els && text) els.status.textContent = text;
}

export function refreshAll(state) {
  if (!els) return;
  refreshTopBar(state);
  refreshSeedList(state);
  refreshBasket(state);
  refreshOrders(state);
  refreshCalendar(state);
  refreshTools(state);
}

function refreshTopBar(state) {
  els.day.textContent = `Day ${Math.min(state.day, SEASON_DAYS)} of ${SEASON_DAYS}`;
  const w = WEATHER[state.weather];
  els.weather.textContent = `${w.icon} ${w.label}`;
  els.coins.textContent = `\u{1FA99} ${state.coins}`;
  els.goalCoins.textContent = `Earned ${state.earned} / ${FESTIVAL_COIN_GOAL} \u{1FA99}`;
  els.goalBeauty.textContent = `Beauty ${state.beauty} / ${FESTIVAL_BEAUTY_GOAL} \u{1F33F}`;
  const coinPart = Math.min(1, state.earned / FESTIVAL_COIN_GOAL);
  const beautyPart = Math.min(1, state.beauty / FESTIVAL_BEAUTY_GOAL);
  els.goalFill.style.width = `${Math.round(((coinPart + beautyPart) / 2) * 100)}%`;
}

function refreshSeedList(state) {
  els.seedList.innerHTML = '';
  for (const crop of CROPS) {
    const count = state.seeds[crop.id] || 0;
    const li = document.createElement('li');
    if (state.selectedSeed === crop.id) li.classList.add('selected');
    if (count === 0) li.classList.add('empty');
    const dot = document.createElement('span');
    dot.className = 'seed-dot';
    dot.style.background = crop.fruit;
    const mid = document.createElement('span');
    const name = document.createElement('span');
    name.className = 'seed-name';
    name.textContent = crop.name;
    const sub = document.createElement('div');
    sub.className = 'seed-sub';
    const keyBadge = document.createElement('span');
    keyBadge.className = 'seed-key';
    keyBadge.textContent = crop.key;
    sub.append(keyBadge, document.createTextNode(`${crop.days}d · ${crop.blurb}`));
    mid.append(name, sub);
    const countEl = document.createElement('span');
    countEl.className = 'seed-count';
    countEl.textContent = `×${count}`;
    const buy = document.createElement('button');
    buy.className = 'seed-buy';
    buy.textContent = `Buy ${crop.cost}🪙`;
    buy.title = `Buy one ${crop.name} seed for ${crop.cost} coins`;
    buy.addEventListener('click', (ev) => {
      ev.stopPropagation();
      setStatus(buySeed(state, crop.id));
      refreshAll(state);
    });
    li.append(dot, mid, countEl, buy);
    li.addEventListener('click', () => {
      selectSeed(state, crop.id);
      setStatus(`${crop.name} selected — plant it with the trowel.`);
      refreshAll(state);
    });
    els.seedList.append(li);
  }
  els.compostCount.textContent = state.compost;
}

function refreshBasket(state) {
  els.basketList.innerHTML = '';
  const ids = Object.keys(state.basket);
  if (ids.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty-note';
    li.textContent = 'Nothing harvested yet — ready crops sparkle!';
    els.basketList.append(li);
  }
  for (const id of ids) {
    const crop = CROP_BY_ID[id];
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.textContent = `${crop.name} ×${state.basket[id]}`;
    const value = document.createElement('span');
    value.textContent = `${crop.sell * state.basket[id] * (crop.bounty ? 2 : 1)}🪙`;
    li.append(name, value);
    els.basketList.append(li);
  }
  const total = basketValue(state);
  els.basketTotal.textContent = `Basket value: ${total} coins${total > 0 ? ' — press S to sell!' : ''}`;
  els.sellBtn.disabled = total <= 0;
}

function refreshOrders(state) {
  els.ordersBoard.innerHTML = '';
  state.orders.forEach((order, slot) => {
    const crop = CROP_BY_ID[order.cropId];
    const card = document.createElement('div');
    card.className = `order-card${order.filled ? ' filled' : ''}`;
    const title = document.createElement('div');
    title.className = 'order-title';
    title.textContent = `${crop.name} ×${order.qty}`;
    const progress = document.createElement('div');
    progress.className = 'order-progress';
    const have = state.basket[order.cropId] || 0;
    progress.textContent = order.filled
      ? `Filled! +${order.reward} coins`
      : `Have ${have}/${order.qty} · pays ${order.reward} coins`;
    card.append(title, progress);
    if (order.filled) {
      const done = document.createElement('span');
      done.className = 'order-done';
      done.textContent = '✓ Filled — a new order comes tomorrow';
      card.append(done);
    } else {
      const fill = document.createElement('button');
      fill.className = 'order-fill';
      fill.textContent = 'Fill Order';
      fill.disabled = have < order.qty;
      fill.addEventListener('click', () => {
        setStatus(fillOrder(state, slot));
        refreshAll(state);
      });
      card.append(fill);
    }
    els.ordersBoard.append(card);
  });
}

function buildCalendar() {
  els.calendar.innerHTML = '';
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const cell = document.createElement('div');
    cell.className = 'cal-cell';
    cell.id = `cal-day-${d}`;
    const w = WEATHER[FORECAST[d - 1]];
    const dayEl = document.createElement('div');
    dayEl.className = 'cal-day';
    dayEl.textContent = d === SEASON_DAYS ? `Day ${d} 🎉` : `Day ${d}`;
    const wxEl = document.createElement('div');
    wxEl.className = 'cal-wx';
    wxEl.textContent = w.icon;
    const labelEl = document.createElement('div');
    labelEl.className = 'cal-label';
    labelEl.textContent = w.label;
    cell.append(dayEl, wxEl, labelEl);
    if (d === SEASON_DAYS) cell.classList.add('festival-day');
    els.calendar.append(cell);
  }
}

function refreshCalendar(state) {
  for (let d = 1; d <= SEASON_DAYS; d += 1) {
    const cell = $(`cal-day-${d}`);
    if (!cell) continue;
    cell.classList.toggle('past', d < state.day);
    cell.classList.toggle('today', d === state.day && !state.seasonOver);
  }
}

export function refreshTools(state) {
  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === state.tool);
  });
  if (els) els.toolHint.textContent = TOOLS[state.tool].hint;
}

export function showDaySummary(state, summary) {
  const readyCount = state.plots.filter(isReady).length;
  els.summaryTitle.textContent = state.seasonOver
    ? 'The Season Ends'
    : `Day ${summary.day} ends — Day ${state.day} begins`;
  els.summaryLines.innerHTML = '';
  for (const line of summary.lines) {
    const li = document.createElement('li');
    li.textContent = `• ${line}`;
    els.summaryLines.append(li);
  }
  const extra = document.createElement('li');
  extra.textContent = `• ${readyCount} crop(s) ready to harvest now.`;
  els.summaryLines.append(extra);
  els.summaryContinue.textContent = state.seasonOver
    ? 'See the Festival Result →'
    : `Start Day ${state.day} →`;
  els.summaryOverlay.classList.remove('hidden');
}

export function showFestival(state) {
  const won = state.festivalMet;
  els.festivalTitle.textContent = won
    ? '🎉 Emberbrook Festival — You Did It!'
    : '🌻 The Season Ends';
  els.festivalText.textContent = won
    ? 'The festival crowd cheers your garden! You earned 300 coins and 40 beauty before the last day — the Emberbrook Festival is yours.'
    : 'The festival judges loved the garden, but the goal slipped away this season. Plant more flowers and fill more orders — try again for 300 coins and 40 beauty!';
  els.festivalStats.innerHTML =
    `Coins earned: ${state.earned} / ${FESTIVAL_COIN_GOAL}<br>` +
    `Beauty: ${state.beauty} / ${FESTIVAL_BEAUTY_GOAL}<br>` +
    `Coins in pocket: ${state.coins}`;
  els.festivalOverlay.classList.remove('hidden');
}
