// Twin Lanterns — level table and palettes.
// Six harbors, differences climb 5 -> 12 while the clock tightens.

export const W = 1280;
export const H = 720;
export const PANEL = { w: 572, h: 468, y: 168, leftX: 36, rightX: 672 };

export const LEVELS = [
  {
    name: 'Harbor Dusk', diffs: 5, time: 120, hints: 3,
    sky: ['#2b3a67', '#e88ca0'], skyLow: '#f7c59f', water: ['#274b73', '#16283f'],
    hills: '#3d4a7a', dock: '#5b4232', accent: '#ffd166',
    houses: ['#8d5a97', '#c1666b', '#4f772d', '#577590', '#bc6c25'],
    roofs: ['#5e2b3c', '#743a3a', '#33512a', '#33415c', '#7f4f24'],
    snow: false, festival: false, stars: 46,
  },
  {
    name: 'Lantern Market', diffs: 6, time: 115, hints: 3,
    sky: ['#1d2a52', '#7b4b94'], skyLow: '#e5989b', water: ['#1f3a5f', '#101f33'],
    hills: '#2e3a63', dock: '#4e382a', accent: '#ffb703',
    houses: ['#9d4edd', '#e07a5f', '#3d8b6d', '#4361ee', '#d62839'],
    roofs: ['#4a1d6b', '#7a3b2e', '#1f4d3a', '#232a5e', '#6b1d2a'],
    snow: false, festival: true, stars: 60,
  },
  {
    name: 'Lighthouse Night', diffs: 8, time: 110, hints: 2,
    sky: ['#0b1026', '#27356b'], skyLow: '#4a5a96', water: ['#14294a', '#0a1626'],
    hills: '#1d2947', dock: '#3d2c20', accent: '#ffe66d',
    houses: ['#5a4a8a', '#8a4a5e', '#2f6b4f', '#33507a', '#8a5a2b'],
    roofs: ['#322452', '#4d2733', '#1b3d2c', '#1c2c47', '#4d3319'],
    snow: false, festival: false, stars: 110,
  },
  {
    name: 'Snowy Pier', diffs: 9, time: 105, hints: 2,
    sky: ['#33415c', '#90a8c8'], skyLow: '#dbe7f5', water: ['#2c4a6e', '#182c42'],
    hills: '#5a6e96', dock: '#4a3a2e', accent: '#ffd166',
    houses: ['#7a5a96', '#b05a6b', '#4a7a5e', '#4a6a96', '#a86a35'],
    roofs: ['#eef4fb', '#eef4fb', '#eef4fb', '#eef4fb', '#eef4fb'],
    snow: true, festival: false, stars: 70,
  },
  {
    name: 'Festival Docks', diffs: 10, time: 100, hints: 2,
    sky: ['#241a4d', '#93336b'], skyLow: '#ff9e6d', water: ['#26355e', '#121e38'],
    hills: '#352a5e', dock: '#553d2c', accent: '#06d6a0',
    houses: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9d4edd'],
    roofs: ['#7a1f3d', '#8a6a1f', '#045c44', '#0a4a63', '#4a1d6b'],
    snow: false, festival: true, stars: 80,
  },
  {
    name: 'Midnight Observatory', diffs: 12, time: 95, hints: 1,
    sky: ['#050814', '#1b2450'], skyLow: '#33407a', water: ['#0e1e3a', '#060f1e'],
    hills: '#141d3a', dock: '#33261c', accent: '#8ecae6',
    houses: ['#463a75', '#6e3a52', '#265c42', '#2a4470', '#73501f'],
    roofs: ['#241c47', '#3d1f2e', '#16382a', '#16263f', '#40300f'],
    snow: false, festival: false, stars: 170,
  },
];

export const SCORE = {
  find: 100,          // base points per difference
  comboStep: 30,      // extra per combo level
  missTime: 5,        // seconds lost on a wrong click
  hintCost: 80,       // points for a hint
  timeBonus: 10,      // points per second left on a win
};
