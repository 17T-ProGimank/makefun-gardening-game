/* Sunrise Terraces — crop definitions.
   12 crops on 2-6 day schedules. Each crop has a distinct silhouette
   (shape) and a distinct colour at every growth stage:
   stage 0 sprout, 1 leafy, 2 flowering, 3 fruiting/ready. */
(function (global) {
  'use strict';

  var CROPS = [
    {
      id: 'radish', name: 'Sunrise Radish', days: 2, seedPrice: 2, sellPrice: 6,
      beauty: 0, flower: false, shape: 'root',
      desc: 'Fast & cheap · 2 days',
      stages: { sprout: '#7cb342', leafy: '#558b2f', flower: '#8bc34a', fruit: '#e53935' }
    },
    {
      id: 'daisy', name: 'Hill Daisy', days: 2, seedPrice: 2, sellPrice: 5,
      beauty: 2, flower: true, shape: 'bloom',
      desc: 'Flower · +2 beauty',
      stages: { sprout: '#81c784', leafy: '#66bb6a', flower: '#ffffff', fruit: '#fff176' }
    },
    {
      id: 'carrot', name: 'Golden Carrot', days: 3, seedPrice: 3, sellPrice: 9,
      beauty: 0, flower: false, shape: 'root',
      desc: 'Steady 3-day earner',
      stages: { sprout: '#66bb6a', leafy: '#43a047', flower: '#7cb342', fruit: '#fb8c00' }
    },
    {
      id: 'bean', name: 'Terrace Bean', days: 3, seedPrice: 3, sellPrice: 10,
      beauty: 0, flower: false, shape: 'vine',
      desc: 'Two pods per plant',
      stages: { sprout: '#9ccc65', leafy: '#558b2f', flower: '#ba68c8', fruit: '#7e57c2' }
    },
    {
      id: 'tulip', name: 'Ember Tulip', days: 3, seedPrice: 4, sellPrice: 11,
      beauty: 3, flower: true, shape: 'bloom',
      desc: 'Flower · +3 beauty',
      stages: { sprout: '#81c784', leafy: '#43a047', flower: '#ec407a', fruit: '#f06292' }
    },
    {
      id: 'tomato', name: 'Sunset Tomato', days: 4, seedPrice: 5, sellPrice: 16,
      beauty: 0, flower: false, shape: 'round',
      desc: 'SEASON BOUNTY · pays double',
      stages: { sprout: '#66bb6a', leafy: '#388e3c', flower: '#ffee58', fruit: '#d32f2f' }
    },
    {
      id: 'berry', name: 'Dewberry Bush', days: 4, seedPrice: 5, sellPrice: 15,
      beauty: 1, flower: true, shape: 'bush',
      desc: 'Sweet berries · +1 beauty',
      stages: { sprout: '#66bb6a', leafy: '#2e7d32', flower: '#f48fb1', fruit: '#ad1457' }
    },
    {
      id: 'corn', name: 'Golden Corn', days: 5, seedPrice: 6, sellPrice: 20,
      beauty: 0, flower: false, shape: 'tall',
      desc: 'Tall · two ears',
      stages: { sprout: '#9ccc65', leafy: '#558b2f', flower: '#ffee58', fruit: '#fdd835' }
    },
    {
      id: 'sunflower', name: 'Dawn Sunflower', days: 5, seedPrice: 5, sellPrice: 18,
      beauty: 5, flower: true, shape: 'tallbloom',
      desc: 'Flower · +5 beauty',
      stages: { sprout: '#81c784', leafy: '#43a047', flower: '#ffb300', fruit: '#ff8f00' }
    },
    {
      id: 'pumpkin', name: 'Terrace Pumpkin', days: 6, seedPrice: 8, sellPrice: 26,
      beauty: 0, flower: false, shape: 'biground',
      desc: 'Slow giant · 26 coins',
      stages: { sprout: '#9ccc65', leafy: '#33691e', flower: '#ffb300', fruit: '#ef6c00' }
    },
    {
      id: 'pepper', name: 'Chili Pepper', days: 4, seedPrice: 4, sellPrice: 14,
      beauty: 0, flower: false, shape: 'bush',
      desc: 'Spicy · 4 days',
      stages: { sprout: '#66bb6a', leafy: '#2e7d32', flower: '#e1bee7', fruit: '#c62828' }
    },
    {
      id: 'lavender', name: 'Hill Lavender', days: 5, seedPrice: 6, sellPrice: 17,
      beauty: 4, flower: true, shape: 'spike',
      desc: 'Flower · +4 beauty',
      stages: { sprout: '#a5d6a7', leafy: '#66bb6a', flower: '#7e57c2', fruit: '#9575cd' }
    }
  ];

  function getCrop(id) {
    for (var i = 0; i < CROPS.length; i++) {
      if (CROPS[i].id === id) return CROPS[i];
    }
    return null;
  }

  // Growth stage 0..3 from age in days (0=sprout, 1=leafy, 2=flowering, 3=fruiting/ready)
  function stageOf(crop, age) {
    if (age >= crop.days) return 3;
    var frac = age / crop.days;
    if (frac < 0.34) return 0;
    if (frac < 0.67) return 1;
    return 2;
  }

  global.CROPS = CROPS;
  global.getCrop = getCrop;
  global.cropStageOf = stageOf;
})(window);
