// Scene builder: one harbor, described as a table of drawable items.
// Every item knows how it could differ on the twin picture:
//   hide   — it vanishes
//   color  — it changes colour (alt)
//   move   — it shifts by (dx, dy)
//   detail — a small detail appears / disappears
//   flip   — it mirrors
// A level picks N items (seeded) and applies their difference to the
// right-hand picture only. Coordinates are panel-local: 572 x 468.

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FLAG_COLORS = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f78c6b', '#c77dff'];
const SIGN_WORDS = ['TEA', 'FISH', 'INN', 'PIE', 'MAPS'];
const SIGN_ALT = ['TEA!', 'F1SH', 'INN?', 'PIE!', 'MAP'];

export function buildScene(level, seed) {
  const rand = rng(seed * 7919 + level.diffs * 131);
  const items = [];
  const add = (it) => { items.push(it); return it; };

  // --- sky ---------------------------------------------------------------
  for (let i = 0; i < level.stars; i++) {
    add({ id: 'star' + i, kind: 'star', x: 8 + rand() * 556, y: 8 + rand() * 170,
      s: 1 + rand() * 2.2, tw: rand() * 6.28, deco: true });
  }
  add({ id: 'moon', kind: 'moon', x: 74, y: 62, s: 30, r: 40,
    diff: { type: 'detail' }, label: 'a crater appears on the moon' });
  add({ id: 'bigstar', kind: 'bigstar', x: 196, y: 44, s: 9, r: 30,
    diff: { type: 'hide' }, label: 'the brightest star is gone' });
  add({ id: 'cloud1', kind: 'cloud', x: 300, y: 52, s: 1, r: 44,
    diff: { type: 'move', dx: 46, dy: 10 }, label: 'a cloud drifted' });
  add({ id: 'cloud2', kind: 'cloud', x: 452, y: 96, s: 0.7, r: 36, deco: true });
  add({ id: 'cloud3', kind: 'cloud', x: 140, y: 118, s: 0.55, r: 30, deco: true });
  for (let i = 0; i < 5; i++) {
    add({ id: 'bird' + i, kind: 'bird', x: 150 + i * 52 + rand() * 18, y: 84 + (i % 3) * 22,
      s: 9 + rand() * 4, flap: rand() * 6.28,
      diff: i === 2 ? { type: 'hide' } : null, r: 28,
      label: 'one gull flew away' });
  }

  // --- lighthouse (right) --------------------------------------------------
  add({ id: 'beam', kind: 'beam', x: 508, y: 108, deco: true });
  add({ id: 'lighthouse', kind: 'lighthouse', x: 508, y: 330, deco: true });
  add({ id: 'lhStripe', kind: 'lhStripe', x: 508, y: 238, r: 34,
    diff: { type: 'color', alt: '#118ab2' }, label: 'a lighthouse stripe changed colour' });
  add({ id: 'lhLamp', kind: 'lhLamp', x: 508, y: 108, r: 32,
    diff: { type: 'color', alt: '#8ecae6' }, label: 'the lighthouse lamp turned blue' });
  add({ id: 'lhFlag', kind: 'flag', x: 508, y: 66, s: 16, color: '#ef476f', r: 30,
    diff: { type: 'flip' }, label: 'the lighthouse flag flipped' });
  add({ id: 'lhWindow', kind: 'window', x: 508, y: 282, w: 14, h: 20, lit: true, r: 28,
    diff: { type: 'detail' }, label: 'the lighthouse window went dark' });

  // --- town row ------------------------------------------------------------
  const houseX = [18, 104, 190, 276, 362];
  const houseW = [80, 80, 80, 80, 78];
  const houseH = [118, 142, 104, 132, 112];
  const baseY = 330;
  for (let i = 0; i < 5; i++) {
    const x = houseX[i], w = houseW[i], h = houseH[i], top = baseY - h;
    add({ id: 'house' + i, kind: 'house', x, y: top, w, h, i, deco: true });
    // chimney + smoke on two houses
    if (i === 1 || i === 3) {
      add({ id: 'smoke' + i, kind: 'smoke', x: x + w - 18, y: top - 26, r: 34,
        diff: { type: 'hide' }, label: 'the chimney smoke stopped' });
    }
    // windows: 2 cols x rows
    const rows = h > 125 ? 3 : 2;
    for (let rI = 0; rI < rows; rI++) {
      for (let cI = 0; cI < 2; cI++) {
        const lit = rand() > 0.35;
        add({ id: `win${i}_${rI}_${cI}`, kind: 'window',
          x: x + 20 + cI * 38, y: top + 34 + rI * 34, w: 18, h: 24, lit, r: 26,
          diff: { type: 'detail' }, label: 'a window light changed' });
      }
    }
    // door
    add({ id: 'door' + i, kind: 'door', x: x + w / 2, y: baseY, i, r: 30,
      diff: { type: 'color', alt: '#06d6a0' }, label: 'a door changed colour' });
    // sign
    add({ id: 'sign' + i, kind: 'sign', x: x + w / 2, y: top + 16,
      word: SIGN_WORDS[i], altWord: SIGN_ALT[i], r: 34,
      diff: { type: 'detail' }, label: 'a shop sign changed' });
    // awning on ground floor for two shops
    if (i === 0 || i === 2 || i === 4) {
      add({ id: 'awn' + i, kind: 'awning', x: x + w / 2, y: baseY - 44, w: w - 14, i, r: 32,
        diff: { type: 'color', alt: '#ffd166' }, label: 'an awning changed colour' });
    }
    // flower pot by the door
    add({ id: 'pot' + i, kind: 'pot', x: x + 12, y: baseY, r: 26,
      diff: { type: 'hide' }, label: 'a flower pot vanished' });
  }

  // clock on the middle house
  add({ id: 'clock', kind: 'clock', x: 230, y: 196, s: 17, r: 32,
    diff: { type: 'detail' }, label: 'the clock shows a different time' });

  // string of festival flags / lanterns across the street
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    add({ id: 'bunting' + i, kind: 'bunting',
      x: 30 + t * 400, y: 168 + Math.sin(t * Math.PI) * 26,
      color: FLAG_COLORS[i % FLAG_COLORS.length], r: 26,
      diff: { type: 'color', alt: '#ffffff' }, label: 'a bunting flag changed colour' });
  }

  // street lamps
  [64, 232, 400].forEach((x, i) => {
    add({ id: 'lamp' + i, kind: 'lamp', x, y: 330, hx: x + 14, hy: 262, r: 32,
      diff: { type: 'color', alt: '#c77dff' }, label: 'a street lamp changed colour' });
  });

  // dock props
  add({ id: 'crates', kind: 'crates', x: 96, y: 352, r: 36,
    diff: { type: 'detail' }, label: 'a crate is missing from the stack' });
  add({ id: 'barrels', kind: 'barrels', x: 318, y: 352, r: 36,
    diff: { type: 'detail' }, label: 'a barrel is missing' });
  add({ id: 'cat', kind: 'cat', x: 178, y: 348, r: 32,
    diff: { type: 'flip' }, label: 'the dock cat turned around' });
  add({ id: 'anchor', kind: 'anchor', x: 428, y: 346, r: 30,
    diff: { type: 'hide' }, label: 'the anchor is gone' });
  add({ id: 'rope', kind: 'rope', x: 262, y: 356, r: 28, deco: true });

  // --- water ---------------------------------------------------------------
  add({ id: 'boat1', kind: 'boat', x: 120, y: 404, s: 1, color: '#c1666b', sail: '#f4f1de', r: 44,
    diff: { type: 'detail' }, label: 'a stripe vanished from the sail' });
  add({ id: 'boat2', kind: 'boat', x: 300, y: 428, s: 0.78, color: '#577590', sail: '#ffd166', r: 40,
    diff: { type: 'flip' }, label: 'a boat turned around' });
  add({ id: 'boat3', kind: 'boat', x: 452, y: 398, s: 0.62, color: '#4f772d', sail: '#ffffff', r: 36,
    diff: { type: 'color', alt: '#ef476f' }, label: 'a boat hull changed colour' });
  add({ id: 'buoy1', kind: 'buoy', x: 210, y: 442, color: '#ef476f', r: 28,
    diff: { type: 'color', alt: '#06d6a0' }, label: 'a buoy changed colour' });
  add({ id: 'buoy2', kind: 'buoy', x: 392, y: 448, color: '#ffd166', r: 28,
    diff: { type: 'move', dx: -38, dy: -6 }, label: 'a buoy drifted' });
  add({ id: 'fish', kind: 'fish', x: 520, y: 440, r: 30,
    diff: { type: 'hide' }, label: 'the jumping fish is gone' });
  for (let i = 0; i < 26; i++) {
    add({ id: 'spark' + i, kind: 'spark', x: 10 + rand() * 552, y: 366 + rand() * 92,
      s: 6 + rand() * 16, ph: rand() * 6.28, deco: true });
  }

  // --- choose this level's differences (seeded, spread out) ----------------
  const candidates = items.filter((it) => it.diff);
  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const picked = [];
  for (const c of shuffled) {
    if (picked.length >= level.diffs) break;
    // keep differences from crowding each other
    if (picked.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 62)) continue;
    picked.push(c);
  }
  for (const c of shuffled) {           // top up if spacing starved us
    if (picked.length >= level.diffs) break;
    if (!picked.includes(c)) picked.push(c);
  }
  const diffIds = new Set(picked.map((p) => p.id));
  return { items, diffs: picked, diffIds };
}
