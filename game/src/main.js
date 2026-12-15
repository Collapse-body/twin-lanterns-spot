// Twin Lanterns — a spot-the-difference game in a lantern-lit harbor.
// Two near-identical pictures; click every difference before the
// lanterns burn down. Mouse, touch, or keyboard crosshair (arrows + Enter).

import { W, H, PANEL, LEVELS, SCORE } from './config.js';
import { buildScene } from './scene.js';
import { drawPanel } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = Number(params.get('seed') || 7);

let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
addEventListener('resize', resize);
resize();

// ---------------------------------------------------------------- audio
let audio = null;
function beep(freq, dur, type = 'sine', gain = 0.16, when = 0) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(audio.destination);
    o.start(t); o.stop(t + dur);
  } catch { /* sound is a garnish, never a blocker */ }
}
const sfx = {
  find: (combo) => { beep(660 + combo * 60, 0.16); beep(990 + combo * 60, 0.22, 'sine', 0.14, 0.07); },
  miss: () => beep(150, 0.22, 'sawtooth', 0.08),
  hint: () => { beep(880, 0.14, 'triangle'); beep(1174, 0.2, 'triangle', 0.12, 0.1); },
  win: () => [523, 659, 784, 1046].forEach((f, i) => beep(f, 0.34, 'triangle', 0.16, i * 0.13)),
  lose: () => [392, 330, 262].forEach((f, i) => beep(f, 0.36, 'triangle', 0.14, i * 0.18)),
  click: () => beep(520, 0.07, 'triangle', 0.08),
};

// ---------------------------------------------------------------- state
const G = {
  screen: 'title',          // title | play | win | lose
  levelIdx: 0,
  scene: null,
  found: new Set(),
  score: 0,
  totalScore: 0,
  combo: 0,
  bestCombo: 0,
  misses: 0,
  hintsLeft: 0,
  timeLeft: 0,
  hintId: null,
  hintUntil: 0,
  marks: [],                // floating feedback {x,y,text,color,born}
  ripples: [],              // expanding rings on finds
  shakeUntil: 0,
  paused: false,
  cross: { x: 640, y: 400, on: false },
  stars: 0,
  lastLabel: '',
};

function startLevel(idx, keepScore = true) {
  G.levelIdx = idx;
  const level = LEVELS[idx];
  G.scene = buildScene(level, SEED + idx * 101);
  G.found = new Set();
  G.combo = 0; G.misses = 0;
  G.hintsLeft = level.hints;
  G.timeLeft = level.time;
  G.hintId = null;
  G.marks = []; G.ripples = [];
  G.paused = false;
  G.screen = 'play';
  if (!keepScore) { G.score = 0; G.totalScore = 0; }
  announce(`${level.name}: find ${level.diffs} differences.`);
}

function announce(msg) { statusEl.textContent = msg; }
const level = () => LEVELS[G.levelIdx];
const remaining = () => G.scene.diffs.length - G.found.size;
const hitX = (d) => d.hx ?? d.x;   // click centre (a lamp's head, not its pole)
const hitY = (d) => d.hy ?? d.y;

// ---------------------------------------------------------------- input
function toGame(e) {
  const r = canvas.getBoundingClientRect();
  const cx = (e.clientX - r.left) * (canvas.width / r.width);
  const cy = (e.clientY - r.top) * (canvas.height / r.height);
  return { x: (cx - view.ox) / view.scale, y: (cy - view.oy) / view.scale };
}

const buttons = [];
function button(id, x, y, w, h, label, opts = {}) {
  buttons.push({ id, x, y, w, h, label, ...opts });
}

canvas.addEventListener('pointerdown', (e) => {
  const p = toGame(e);
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      sfx.click();
      onButton(b.id);
      return;
    }
  }
  if (G.screen === 'play' && !G.paused) guess(p.x, p.y);
});

function onButton(id) {
  if (id === 'play') startLevel(0, false);
  else if (id.startsWith('level')) startLevel(Number(id.slice(5)), false);
  else if (id === 'hint') useHint();
  else if (id === 'pause') G.paused = !G.paused;
  else if (id === 'restart') startLevel(G.levelIdx);
  else if (id === 'menu') G.screen = 'title';
  else if (id === 'next') startLevel(Math.min(G.levelIdx + 1, LEVELS.length - 1));
  else if (id === 'again') startLevel(G.levelIdx);
}

function guess(gx, gy) {
  // which panel?
  let lx = null;
  if (gx >= PANEL.leftX && gx <= PANEL.leftX + PANEL.w) lx = gx - PANEL.leftX;
  else if (gx >= PANEL.rightX && gx <= PANEL.rightX + PANEL.w) lx = gx - PANEL.rightX;
  const ly = gy - PANEL.y;
  if (lx === null || ly < 0 || ly > PANEL.h) return;

  for (const d of G.scene.diffs) {
    if (G.found.has(d.id)) {
      // re-clicking a found difference is free, not a miss
      if (Math.hypot(hitX(d) - lx, hitY(d) - ly) <= Math.max(d.r || 30, 30)) return;
      continue;
    }
    // a moved difference can be clicked at either spot
    const spots = [{ x: hitX(d), y: hitY(d) }];
    if (d.diff.type === 'move') spots.push({ x: hitX(d) + d.diff.dx, y: hitY(d) + d.diff.dy });
    if (spots.some((s) => Math.hypot(s.x - lx, s.y - ly) <= Math.max(d.r || 30, 30))) {
      G.found.add(d.id);
      G.combo += 1;
      G.bestCombo = Math.max(G.bestCombo, G.combo);
      const pts = SCORE.find + (G.combo - 1) * SCORE.comboStep;
      G.score += pts;
      G.lastLabel = d.label;
      if (G.hintId === d.id) G.hintId = null;
      G.marks.push({ x: gx, y: gy - 14, text: `+${pts}`, color: '#ffd166', born: now });
      G.ripples.push({ id: d.id, born: now });
      sfx.find(G.combo);
      announce(`Found: ${d.label}. ${remaining()} to go.`);
      if (remaining() === 0) winLevel();
      return;
    }
  }
  // wrong click
  G.combo = 0;
  G.misses += 1;
  G.timeLeft = Math.max(0, G.timeLeft - SCORE.missTime);
  G.shakeUntil = now + 0.32;
  G.marks.push({ x: gx, y: gy - 14, text: `-${SCORE.missTime}s`, color: '#ff7b7b', born: now });
  sfx.miss();
  announce(`Not a difference. Minus ${SCORE.missTime} seconds.`);
  if (G.timeLeft <= 0) loseLevel();
}

function useHint() {
  if (G.screen !== 'play' || G.paused || G.hintsLeft <= 0) return;
  const left = G.scene.diffs.filter((d) => !G.found.has(d.id));
  if (!left.length) return;
  G.hintsLeft -= 1;
  G.score = Math.max(0, G.score - SCORE.hintCost);
  G.combo = 0;
  G.hintId = left[Math.floor(Math.random() * left.length)].id;
  G.hintUntil = now + 2.6;
  sfx.hint();
  announce('Hint: look inside the pulsing ring.');
}

function winLevel() {
  const bonus = Math.round(G.timeLeft) * SCORE.timeBonus;
  G.score += bonus;
  G.totalScore += G.score;
  G.stars = G.misses === 0 && G.hintsLeft === level().hints ? 3
    : G.misses <= 3 ? 2 : 1;
  G.screen = 'win';
  sfx.win();
  announce(`Level complete. ${G.stars} stars.`);
}

function loseLevel() {
  G.screen = 'lose';
  sfx.lose();
  announce('Time up.');
}

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'h') useHint();
  else if (k === 'p' || k === 'escape') { if (G.screen === 'play') G.paused = !G.paused; }
  else if (k === 'r' && G.screen !== 'title') startLevel(G.levelIdx);
  else if (k === 'm') G.screen = 'title';
  else if (k === 'enter' || k === ' ') {
    if (G.screen === 'title') startLevel(0, false);
    else if (G.screen === 'win') onButton(G.levelIdx < LEVELS.length - 1 ? 'next' : 'menu');
    else if (G.screen === 'lose') startLevel(G.levelIdx);
    else if (G.cross.on && !G.paused) guess(G.cross.x, G.cross.y);
    e.preventDefault();
  } else if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) {
    G.cross.on = true;
    const step = e.shiftKey ? 42 : 16;
    if (k === 'arrowleft' || k === 'a') G.cross.x -= step;
    if (k === 'arrowright' || k === 'd') G.cross.x += step;
    if (k === 'arrowup' || k === 'w') G.cross.y -= step;
    if (k === 'arrowdown' || k === 's') G.cross.y += step;
    G.cross.x = Math.max(20, Math.min(W - 20, G.cross.x));
    G.cross.y = Math.max(20, Math.min(H - 20, G.cross.y));
    e.preventDefault();
  } else if (/^[1-6]$/.test(k) && G.screen === 'title') {
    startLevel(Number(k) - 1, false);
  }
});

// ---------------------------------------------------------------- drawing
let now = 0;
let last = performance.now();

function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(str, x, y, size, color, align = 'center', weight = 'bold', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#141b3d');
  g.addColorStop(0.6, '#1d2650');
  g.addColorStop(1, '#0b1026');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // faint backdrop stars
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 97) % 150;
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(now + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawButton(b, hover = false) {
  ctx.save();
  if (b.primary) {
    ctx.shadowColor = 'rgba(255,183,3,0.55)';
    ctx.shadowBlur = 18;
  }
  rr(b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = b.primary ? '#ffb703' : 'rgba(255,255,255,0.10)';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = b.primary ? '#ffd166' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  rr(b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, b.size || 19,
    b.primary ? '#3a2703' : '#f4f1de');
}

function drawFoundMarkers() {
  for (const d of G.scene.diffs) {
    if (!G.found.has(d.id)) continue;
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      const x = px + hitX(d), y = PANEL.y + hitY(d);
      ctx.save();
      ctx.shadowColor = 'rgba(255,209,102,0.9)';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(x, y, 27, 0, 6.2832); ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, 31, 0, 6.2832); ctx.stroke();
      // tick badge
      ctx.beginPath(); ctx.arc(x + 22, y - 22, 10, 0, 6.2832);
      ctx.fillStyle = '#06d6a0'; ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 17, y - 22); ctx.lineTo(x + 21, y - 18); ctx.lineTo(x + 28, y - 27);
      ctx.stroke();
    }
  }
  // ripples on the freshest finds
  G.ripples = G.ripples.filter((r) => now - r.born < 0.8);
  for (const r of G.ripples) {
    const d = G.scene.diffs.find((x) => x.id === r.id);
    if (!d) continue;
    const p = (now - r.born) / 0.8;
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      ctx.strokeStyle = `rgba(255,209,102,${0.75 * (1 - p)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px + hitX(d), PANEL.y + hitY(d), 27 + p * 34, 0, 6.2832);
      ctx.stroke();
    }
  }
  // hint ring
  if (G.hintId && now < G.hintUntil) {
    const d = G.scene.diffs.find((x) => x.id === G.hintId);
    if (d) {
      for (const px of [PANEL.leftX, PANEL.rightX]) {
        const rad = 40 + Math.sin(now * 7) * 7;
        ctx.strokeStyle = '#06d6a0';
        ctx.lineWidth = 3.4;
        ctx.setLineDash([9, 7]);
        ctx.beginPath(); ctx.arc(px + hitX(d), PANEL.y + hitY(d), rad, 0, 6.2832); ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }
}

function drawHUD() {
  const lv = level();
  text('TWIN LANTERNS', 40, 40, 30, '#ffd166', 'left');
  text(`Level ${G.levelIdx + 1} · ${lv.name}`, 42, 72, 19, '#cfd8ff', 'left', 'normal');

  // remaining counter — the heart of the HUD
  const cx = W / 2;
  rr(cx - 128, 16, 256, 84, 16);
  ctx.fillStyle = 'rgba(10,14,36,0.72)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)'; ctx.lineWidth = 2;
  rr(cx - 128, 16, 256, 84, 16); ctx.stroke();
  text(String(remaining()), cx - 52, 58, 56, '#ffd166');
  text(remaining() === 1 ? 'DIFFERENCE' : 'DIFFERENCES', cx + 42, 44, 17, '#f4f1de');
  text('LEFT TO FIND', cx + 42, 70, 15, '#9fb2e8');
  // progress dots
  const total = G.scene.diffs.length;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(cx - (total - 1) * 11 + i * 22, 118, 6, 0, 6.2832);
    ctx.fillStyle = i < G.found.size ? '#06d6a0' : 'rgba(255,255,255,0.28)';
    ctx.fill();
  }

  // timer bar
  const frac = Math.max(0, G.timeLeft / lv.time);
  rr(40, 128, 560, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  rr(40, 128, 560 * frac, 16, 8);
  ctx.fillStyle = frac < 0.22 ? '#ef476f' : frac < 0.45 ? '#ffb703' : '#06d6a0';
  ctx.fill();
  text(`${Math.ceil(G.timeLeft)}s`, 616, 137, 20, frac < 0.22 ? '#ff8fab' : '#f4f1de', 'left');

  // score / combo / hints
  text(`Score ${G.score}`, W - 40, 40, 26, '#f4f1de', 'right');
  if (G.combo >= 2) {
    text(`COMBO x${G.combo}`, W - 40, 72, 20, '#06d6a0', 'right');
  } else {
    text(`Best combo x${Math.max(G.bestCombo, 1)}`, W - 40, 72, 17, '#9fb2e8', 'right', 'normal');
  }
  button('hint', W - 300, 112, 118, 40, `Hint (${G.hintsLeft})`, { size: 17 });
  button('pause', W - 170, 112, 62, 40, G.paused ? '▶' : '❚❚', { size: 16 });
  button('restart', W - 96, 112, 62, 40, '↻', { size: 20 });

  // footer line
  const foot = G.lastLabel && G.found.size
    ? `Last found: ${G.lastLabel}   ·   wrong click −${SCORE.missTime}s   ·   H hint · P pause · arrows + Enter also work`
    : `Click a difference in either picture   ·   wrong click −${SCORE.missTime}s   ·   H hint · P pause · arrows + Enter also work`;
  text(foot, W / 2, 682, 17, '#aebbe8', 'center', 'normal');
}

function drawPanels(time) {
  const lv = level();
  drawPanel(ctx, lv, G.scene, PANEL.leftX, false, time);
  drawPanel(ctx, lv, G.scene, PANEL.rightX, true, time);
  drawFoundMarkers();
  // centre divider lantern
  const cx = W / 2, cy = PANEL.y + PANEL.h / 2;
  ctx.strokeStyle = 'rgba(255,209,102,0.35)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 8]);
  ctx.beginPath(); ctx.moveTo(cx, PANEL.y + 8); ctx.lineTo(cx, PANEL.y + PANEL.h - 8); ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.arc(cx, cy, 15, 0, 6.2832);
  ctx.fillStyle = '#ffd166'; ctx.fill();
  ctx.restore();
  text('VS', cx, cy + 1, 13, '#5a3d05');
}

function drawMarks() {
  G.marks = G.marks.filter((m) => now - m.born < 1.15);
  for (const m of G.marks) {
    const p = (now - m.born) / 1.15;
    ctx.globalAlpha = 1 - p * p;
    text(m.text, m.x, m.y - p * 44, 26, m.color);
    ctx.globalAlpha = 1;
  }
}

function overlayCard(w, h) {
  ctx.fillStyle = 'rgba(5,8,24,0.62)';
  ctx.fillRect(0, 0, W, H);
  const x = (W - w) / 2, y = (H - h) / 2;
  rr(x, y, w, h, 22);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#232c5c');
  g.addColorStop(1, '#141b3d');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.7)'; ctx.lineWidth = 2;
  rr(x, y, w, h, 22); ctx.stroke();
  return { x, y };
}

function drawTitle(time) {
  // live harbor backdrop: level 1 scene, twin on the right
  if (!G.scene) {
    G.scene = buildScene(LEVELS[0], SEED);
    G.found = new Set(G.scene.diffs.slice(0, 2).map((d) => d.id));
  }
  drawPanel(ctx, LEVELS[0], G.scene, PANEL.leftX, false, time);
  drawPanel(ctx, LEVELS[0], G.scene, PANEL.rightX, true, time);
  drawFoundMarkers();
  ctx.fillStyle = 'rgba(5,8,24,0.45)';
  ctx.fillRect(0, 0, W, 168);
  ctx.fillRect(0, 648, W, 72);

  text('TWIN LANTERNS', W / 2, 56, 58, '#ffd166');
  text('Spot the difference in the lantern-lit harbor', W / 2, 102, 23, '#e8ecff', 'center', 'normal');
  text('Two pictures. A handful of sneaky changes. Find them all before the light runs out.',
    W / 2, 134, 18, '#aebbe8', 'center', 'normal');

  button('play', W / 2 - 150, 586, 300, 54, '▶  Start — Level 1', { primary: true, size: 22 });
  // level chips along the bottom strip
  LEVELS.forEach((lv, i) => {
    const x = 164 + i * 160;
    button('level' + i, x, 660, 148, 42, `${i + 1}. ${lv.name.split(' ')[0]} · ${lv.diffs} 🔍`, { size: 15 });
  });
}

function drawWin() {
  drawPanels(now);
  const { x, y } = overlayCard(560, 400);
  text(G.levelIdx === LEVELS.length - 1 ? 'HARBOR MASTER!' : 'LEVEL COMPLETE!', W / 2, y + 58, 40, '#ffd166');
  // stars
  for (let i = 0; i < 3; i++) {
    const sx = W / 2 + (i - 1) * 84, sy = y + 128;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.fillStyle = i < G.stars ? '#ffd166' : 'rgba(255,255,255,0.18)';
    if (i < G.stars) { ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 18; }
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const ang = -Math.PI / 2 + (k / 10) * 6.2832;
      const rad = k % 2 ? 15 : 34;
      ctx[k ? 'lineTo' : 'moveTo'](Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  text(`Score ${G.score}    ·    misses ${G.misses}    ·    best combo x${G.bestCombo}`,
    W / 2, y + 196, 21, '#e8ecff', 'center', 'normal');
  text(`Time left ${Math.ceil(G.timeLeft)}s  →  bonus +${Math.round(G.timeLeft) * SCORE.timeBonus}`,
    W / 2, y + 232, 19, '#aebbe8', 'center', 'normal');
  if (G.levelIdx < LEVELS.length - 1) {
    button('next', W / 2 - 240, y + 282, 224, 54, `Next: ${LEVELS[G.levelIdx + 1].name}`, { primary: true, size: 18 });
  } else {
    button('menu', W / 2 - 240, y + 282, 224, 54, 'Back to menu', { primary: true, size: 19 });
  }
  button('again', W / 2 + 16, y + 282, 224, 54, 'Play again', { size: 19 });
  void x;
}

function drawLose() {
  drawPanels(now);
  // reveal the ones that got away
  for (const d of G.scene.diffs) {
    if (G.found.has(d.id)) continue;
    for (const px of [PANEL.leftX, PANEL.rightX]) {
      ctx.strokeStyle = '#ef476f'; ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(px + hitX(d), PANEL.y + hitY(d), 29, 0, 6.2832); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  const { y } = overlayCard(560, 360);
  text('THE LANTERNS WENT OUT', W / 2, y + 62, 36, '#ff8fab');
  text(`${remaining()} difference${remaining() === 1 ? '' : 's'} still hiding — circled in red.`,
    W / 2, y + 118, 21, '#e8ecff', 'center', 'normal');
  text(`Score ${G.score}    ·    found ${G.found.size} of ${G.scene.diffs.length}`,
    W / 2, y + 158, 20, '#aebbe8', 'center', 'normal');
  button('again', W / 2 - 240, y + 216, 224, 54, 'Try again', { primary: true, size: 20 });
  button('menu', W / 2 + 16, y + 216, 224, 54, 'Menu', { size: 20 });
}

function frame(tms) {
  const dt = Math.min(0.05, (tms - last) / 1000);
  last = tms;
  now = tms / 1000;
  if (G.screen === 'play' && !G.paused && !SHOT) {
    G.timeLeft -= dt;
    if (G.timeLeft <= 0) { G.timeLeft = 0; loseLevel(); }
  }

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1026';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  if (now < G.shakeUntil) {
    ctx.translate((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7);
  }
  buttons.length = 0;
  drawBackground();

  if (G.screen === 'title') {
    drawTitle(now);
  } else {
    drawHUD();
    drawPanels(now);
    drawMarks();
    if (G.paused && G.screen === 'play') {
      // hide both pictures while paused — no free studying
      ctx.fillStyle = 'rgba(5,8,24,0.94)';
      ctx.fillRect(PANEL.leftX, PANEL.y, PANEL.w, PANEL.h);
      ctx.fillRect(PANEL.rightX, PANEL.y, PANEL.w, PANEL.h);
      const { y } = overlayCard(440, 260);
      text('PAUSED', W / 2, y + 70, 40, '#ffd166');
      text('The harbor waits for you.', W / 2, y + 118, 19, '#aebbe8', 'center', 'normal');
      button('pause', W / 2 - 110, y + 156, 220, 52, 'Resume', { primary: true, size: 20 });
    }
    if (G.screen === 'win') { buttons.length = 0; drawHUD(); drawWin(); }
    if (G.screen === 'lose') { buttons.length = 0; drawHUD(); drawLose(); }
  }
  for (const b of buttons) drawButton(b);

  if (G.cross.on && G.screen === 'play') {
    ctx.strokeStyle = '#06d6a0'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(G.cross.x, G.cross.y, 16, 0, 6.2832); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(G.cross.x - 24, G.cross.y); ctx.lineTo(G.cross.x - 8, G.cross.y);
    ctx.moveTo(G.cross.x + 8, G.cross.y); ctx.lineTo(G.cross.x + 24, G.cross.y);
    ctx.moveTo(G.cross.x, G.cross.y - 24); ctx.lineTo(G.cross.x, G.cross.y - 8);
    ctx.moveTo(G.cross.x, G.cross.y + 8); ctx.lineTo(G.cross.x, G.cross.y + 24);
    ctx.stroke();
  }
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- shots
// ?shot=start|play|end&seed=N renders a representative frozen state
// for the entry screenshots (real renders of this same code).
if (SHOT === 'play' || SHOT === 'end' || SHOT === 'hint') {
  startLevel(SHOT === 'play' ? 2 : SHOT === 'hint' ? 4 : 1, false);
  const n = SHOT === 'end' ? G.scene.diffs.length : 3;
  G.found = new Set(G.scene.diffs.slice(0, n).map((d) => d.id));
  G.score = SHOT === 'end' ? 980 : 390;
  G.combo = 3; G.bestCombo = 4;
  G.timeLeft = SHOT === 'end' ? 38 : 74;
  G.lastLabel = G.scene.diffs[n - 1].label;
  if (SHOT === 'end') { G.stars = 3; G.misses = 0; G.screen = 'win'; }
  if (SHOT === 'hint') {
    G.hintId = G.scene.diffs[n].id;
    G.hintUntil = Number.MAX_SAFE_INTEGER;
    G.hintsLeft -= 1;
  }
}
requestAnimationFrame(frame);
