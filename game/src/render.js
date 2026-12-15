// Renderer: draws one harbor picture into a panel.
// `twin` = true draws the right-hand picture with the level's
// differences applied; false draws the original.

import { PANEL } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 6.2832);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}

export function drawPanel(ctx, level, scene, px, twin, time) {
  const { w, h, y } = PANEL;
  ctx.save();
  rr(ctx, px, y, w, h, 14);
  ctx.clip();
  ctx.translate(px, y);

  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, 340);
  sky.addColorStop(0, level.sky[0]);
  sky.addColorStop(0.72, level.sky[1]);
  sky.addColorStop(1, level.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, 345);

  // distant hills
  ctx.fillStyle = level.hills;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.quadraticCurveTo(90, 238, 190, 300);
  ctx.quadraticCurveTo(300, 356, 420, 292);
  ctx.quadraticCurveTo(500, 252, w, 306);
  ctx.lineTo(w, 345); ctx.lineTo(0, 345);
  ctx.closePath(); ctx.fill();

  // water
  const water = ctx.createLinearGradient(0, 345, 0, h);
  water.addColorStop(0, level.water[0]);
  water.addColorStop(1, level.water[1]);
  ctx.fillStyle = water;
  ctx.fillRect(0, 345, w, h - 345);

  // dock
  ctx.fillStyle = level.dock;
  ctx.fillRect(0, 330, w, 26);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let x = 6; x < w; x += 34) ctx.fillRect(x, 330, 3, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(0, 330, w, 3);
  if (level.snow) { ctx.fillStyle = '#eef4fb'; ctx.fillRect(0, 328, w, 5); }

  // bunting string the flags hang from
  ctx.strokeStyle = 'rgba(20,24,48,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, 166);
  ctx.quadraticCurveTo(230, 222, 436, 166);
  ctx.stroke();

  // items in painter order (array order is back-to-front)
  for (const it of scene.items) {
    const isDiff = twin && scene.diffIds.has(it.id);
    if (isDiff && it.diff.type === 'hide') continue;
    ctx.save();
    if (isDiff && it.diff.type === 'move') ctx.translate(it.diff.dx, it.diff.dy);
    if (isDiff && it.diff.type === 'flip') {
      ctx.translate(it.x * 2, 0);
      ctx.scale(-1, 1);
    }
    drawItem(ctx, level, it, isDiff, time);
    ctx.restore();
  }

  // vignette
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,6,20,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // frame
  ctx.strokeStyle = 'rgba(255,209,102,0.55)';
  ctx.lineWidth = 2;
  rr(ctx, px, y, w, h, 14);
  ctx.stroke();
}

function drawItem(ctx, level, it, alt, time) {
  const color = alt && it.diff.type === 'color' ? it.diff.alt : it.color;
  switch (it.kind) {
    case 'star': {
      const a = 0.45 + 0.55 * Math.abs(Math.sin(time * 1.4 + it.tw));
      ctx.globalAlpha = a;
      circle(ctx, it.x, it.y, it.s, '#ffffff');
      ctx.globalAlpha = 1;
      break;
    }
    case 'bigstar': {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.fillStyle = '#fff3b0';
      ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 14;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * 6.2832;
        const rad = i % 2 ? it.s * 0.38 : it.s;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
      break;
    }
    case 'moon': {
      ctx.save();
      ctx.shadowColor = 'rgba(255,240,190,0.8)'; ctx.shadowBlur = 26;
      circle(ctx, it.x, it.y, it.s, '#f7ead1');
      ctx.restore();
      circle(ctx, it.x - 10, it.y - 6, 6, 'rgba(200,180,150,0.55)');
      circle(ctx, it.x + 8, it.y + 12, 4.5, 'rgba(200,180,150,0.5)');
      if (alt) circle(ctx, it.x + 13, it.y - 13, 7.5, 'rgba(170,145,115,0.85)');
      break;
    }
    case 'cloud': {
      ctx.fillStyle = 'rgba(240,238,255,0.82)';
      const s = it.s;
      for (const [dx, dy, r] of [[-30, 6, 17], [-8, -4, 23], [18, 2, 19], [36, 8, 13]]) {
        circle(ctx, it.x + dx * s, it.y + dy * s, r * s, 'rgba(240,238,255,0.82)');
      }
      rr(ctx, it.x - 44 * s, it.y + 2 * s, 92 * s, 15 * s, 8 * s);
      ctx.fill();
      break;
    }
    case 'bird': {
      const f = Math.sin(time * 6 + it.flap) * 4;
      ctx.strokeStyle = 'rgba(20,24,48,0.85)';
      ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(it.x - it.s, it.y + f);
      ctx.quadraticCurveTo(it.x - it.s * 0.4, it.y - 5, it.x, it.y);
      ctx.quadraticCurveTo(it.x + it.s * 0.4, it.y - 5, it.x + it.s, it.y + f);
      ctx.stroke();
      break;
    }
    case 'beam': {
      const sway = Math.sin(time * 0.5) * 14;
      const g = ctx.createLinearGradient(it.x, it.y, 60, 300);
      g.addColorStop(0, 'rgba(255,240,170,0.34)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(it.x - 8, it.y);
      ctx.lineTo(40, 268 + sway);
      ctx.lineTo(120, 330 + sway);
      ctx.lineTo(it.x - 8, it.y + 16);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'lighthouse': {
      const x = it.x;
      // rock
      ctx.fillStyle = '#2c3550';
      ctx.beginPath();
      ctx.moveTo(x - 46, 356); ctx.lineTo(x - 30, 326); ctx.lineTo(x + 34, 326);
      ctx.lineTo(x + 50, 356); ctx.closePath(); ctx.fill();
      // tapered tower with stripes (stripe item paints the middle band)
      const bands = ['#f8f4ec', '#e63946', '#f8f4ec', '#e63946', '#f8f4ec'];
      for (let i = 0; i < 5; i++) {
        const y0 = 330 - i * 38, y1 = y0 - 38;
        const w0 = 30 - i * 2.6, w1 = 30 - (i + 1) * 2.6;
        ctx.fillStyle = i === 2 ? '#f8f4ec' : bands[i];
        ctx.beginPath();
        ctx.moveTo(x - w0, y0); ctx.lineTo(x + w0, y0);
        ctx.lineTo(x + w1, y1); ctx.lineTo(x - w1, y1);
        ctx.closePath(); ctx.fill();
      }
      // gallery + roof
      ctx.fillStyle = '#22304a';
      ctx.fillRect(x - 24, 132, 48, 8);
      ctx.beginPath();
      ctx.moveTo(x - 20, 92); ctx.lineTo(x, 64); ctx.lineTo(x + 20, 92);
      ctx.closePath(); ctx.fillStyle = '#e63946'; ctx.fill();
      ctx.strokeStyle = '#22304a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, 64); ctx.lineTo(x, 50); ctx.stroke();
      break;
    }
    case 'lhStripe': {
      const x = it.x;
      ctx.fillStyle = alt ? it.diff.alt : '#f8f4ec';
      ctx.beginPath();
      ctx.moveTo(x - 24.8, 254); ctx.lineTo(x + 24.8, 254);
      ctx.lineTo(x + 22.2, 216); ctx.lineTo(x - 22.2, 216);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'lhLamp': {
      const c = alt ? it.diff.alt : '#ffe66d';
      ctx.fillStyle = '#22304a';
      ctx.fillRect(it.x - 15, 92, 30, 42);
      ctx.save();
      ctx.shadowColor = c; ctx.shadowBlur = 30;
      rr(ctx, it.x - 11, 97, 22, 32, 4);
      ctx.fillStyle = c; ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(34,48,74,0.85)';
      ctx.fillRect(it.x - 2, 97, 4, 32);
      break;
    }
    case 'flag': {
      ctx.strokeStyle = '#22304a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(it.x, it.y + 2); ctx.lineTo(it.x, it.y - 18); ctx.stroke();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(it.x, it.y - 18);
      ctx.quadraticCurveTo(it.x + 14, it.y - 14, it.x + 26, it.y - 9);
      ctx.quadraticCurveTo(it.x + 13, it.y - 5, it.x, it.y - 2);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'house': {
      const { x, y, w, h, i } = it;
      ctx.fillStyle = level.houses[i];
      ctx.fillRect(x, y + 22, w, h - 22);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      ctx.fillRect(x + w - 10, y + 22, 10, h - 22);
      // roof
      ctx.fillStyle = level.roofs[i];
      ctx.beginPath();
      ctx.moveTo(x - 6, y + 26); ctx.lineTo(x + w / 2, y - 8); ctx.lineTo(x + w + 6, y + 26);
      ctx.closePath(); ctx.fill();
      if (level.snow) {
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - 4, y + 24); ctx.lineTo(x + w / 2, y - 8); ctx.lineTo(x + w + 4, y + 24);
        ctx.stroke();
      }
      // chimney
      ctx.fillStyle = '#6b4a3a';
      ctx.fillRect(x + w - 24, y - 4, 12, 22);
      if (level.snow) { ctx.fillStyle = '#fff'; ctx.fillRect(x + w - 25, y - 8, 14, 5); }
      break;
    }
    case 'smoke': {
      for (let i = 0; i < 4; i++) {
        const p = (time * 0.22 + i * 0.25) % 1;
        ctx.globalAlpha = 0.5 * (1 - p);
        circle(ctx, it.x + p * 20, it.y - p * 42, 6 + p * 11, '#e8e6f5');
      }
      ctx.globalAlpha = 1;
      break;
    }
    case 'window': {
      const lit = alt ? !it.lit : it.lit;
      ctx.fillStyle = '#2b2340';
      rr(ctx, it.x - it.w / 2 - 2, it.y - it.h / 2 - 2, it.w + 4, it.h + 4, 3); ctx.fill();
      ctx.fillStyle = lit ? '#ffd97a' : '#3d4a6b';
      if (lit) { ctx.save(); ctx.shadowColor = '#ffca5f'; ctx.shadowBlur = 9; }
      rr(ctx, it.x - it.w / 2, it.y - it.h / 2, it.w, it.h, 2); ctx.fill();
      if (lit) ctx.restore();
      ctx.strokeStyle = 'rgba(43,35,64,0.8)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(it.x, it.y - it.h / 2); ctx.lineTo(it.x, it.y + it.h / 2);
      ctx.moveTo(it.x - it.w / 2, it.y); ctx.lineTo(it.x + it.w / 2, it.y);
      ctx.stroke();
      break;
    }
    case 'door': {
      ctx.fillStyle = alt ? it.diff.alt : ['#7a3b2e', '#33512a', '#5e2b3c', '#274b73', '#743a3a'][it.i];
      rr(ctx, it.x - 11, it.y - 38, 22, 38, 9); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
      rr(ctx, it.x - 11, it.y - 38, 22, 38, 9); ctx.stroke();
      circle(ctx, it.x + 6, it.y - 18, 2.6, '#ffd166');
      break;
    }
    case 'sign': {
      const word = alt ? it.altWord : it.word;
      ctx.fillStyle = '#2b2340';
      rr(ctx, it.x - 27, it.y - 11, 54, 22, 5); ctx.fill();
      ctx.strokeStyle = level.accent; ctx.lineWidth = 1.6;
      rr(ctx, it.x - 27, it.y - 11, 54, 22, 5); ctx.stroke();
      ctx.fillStyle = '#ffe9b8';
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(word, it.x, it.y + 1);
      break;
    }
    case 'awning': {
      const base = alt ? it.diff.alt : ['#ef476f', '#06d6a0', '#118ab2'][it.i % 3];
      const n = 6, sw = it.w / n;
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = i % 2 ? '#f8f4ec' : base;
        ctx.beginPath();
        const x0 = it.x - it.w / 2 + i * sw;
        ctx.moveTo(x0, it.y); ctx.lineTo(x0 + sw, it.y);
        ctx.lineTo(x0 + sw - 3, it.y + 15); ctx.lineTo(x0 + 3, it.y + 15);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.arc(x0 + sw / 2, it.y + 15, sw / 2 - 2, 0, Math.PI);
        ctx.fill();
      }
      break;
    }
    case 'pot': {
      ctx.fillStyle = '#b5651d';
      ctx.beginPath();
      ctx.moveTo(it.x - 8, it.y - 12); ctx.lineTo(it.x + 8, it.y - 12);
      ctx.lineTo(it.x + 6, it.y); ctx.lineTo(it.x - 6, it.y);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#2f7a3d'; ctx.lineWidth = 2;
      for (const dx of [-5, 0, 5]) {
        ctx.beginPath(); ctx.moveTo(it.x, it.y - 11);
        ctx.quadraticCurveTo(it.x + dx, it.y - 18, it.x + dx * 1.4, it.y - 22);
        ctx.stroke();
        circle(ctx, it.x + dx * 1.4, it.y - 23, 3.6, ['#ef476f', '#ffd166', '#c77dff'][dx + 5 >> 2] || '#ef476f');
      }
      break;
    }
    case 'clock': {
      circle(ctx, it.x, it.y, it.s + 3, '#2b2340');
      circle(ctx, it.x, it.y, it.s, '#f8f4ec');
      ctx.strokeStyle = '#2b2340'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
      const hourA = alt ? 2.2 : -0.9, minA = alt ? -2.6 : 0.5;
      ctx.beginPath(); ctx.moveTo(it.x, it.y);
      ctx.lineTo(it.x + Math.sin(hourA) * 9, it.y - Math.cos(hourA) * 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(it.x, it.y);
      ctx.lineTo(it.x + Math.sin(minA) * 13, it.y - Math.cos(minA) * 13); ctx.stroke();
      circle(ctx, it.x, it.y, 2.4, '#e63946');
      break;
    }
    case 'bunting': {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(it.x - 10, it.y); ctx.lineTo(it.x + 10, it.y); ctx.lineTo(it.x, it.y + 17);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'lamp': {
      const c = alt ? it.diff.alt : '#ffd97a';
      ctx.strokeStyle = '#1d2947'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(it.x, it.y - 62); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(it.x, it.y - 62);
      ctx.quadraticCurveTo(it.x, it.y - 74, it.x + 12, it.y - 74); ctx.stroke();
      ctx.save();
      ctx.shadowColor = c; ctx.shadowBlur = 22;
      circle(ctx, it.x + 14, it.y - 68, 8, c);
      ctx.restore();
      ctx.fillStyle = '#1d2947';
      ctx.beginPath();
      ctx.moveTo(it.x + 4, it.y - 76); ctx.lineTo(it.x + 24, it.y - 76); ctx.lineTo(it.x + 14, it.y - 84);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'crates': {
      const box = (x, y, s) => {
        ctx.fillStyle = '#a9743f'; ctx.fillRect(x, y, s, s);
        ctx.strokeStyle = '#6e4520'; ctx.lineWidth = 2;
        ctx.strokeRect(x, y, s, s);
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x + s, y + s);
        ctx.moveTo(x + s, y); ctx.lineTo(x, y + s);
        ctx.stroke();
      };
      box(it.x - 26, it.y - 24, 24);
      box(it.x - 1, it.y - 24, 24);
      if (!alt) box(it.x - 14, it.y - 47, 23);
      break;
    }
    case 'barrels': {
      const barrel = (x, y) => {
        ctx.fillStyle = '#7a4a2b';
        rr(ctx, x - 11, y - 28, 22, 28, 7); ctx.fill();
        ctx.strokeStyle = '#3d2413'; ctx.lineWidth = 2.4;
        for (const dy of [-22, -14, -6]) {
          ctx.beginPath(); ctx.moveTo(x - 11, y + dy); ctx.lineTo(x + 11, y + dy); ctx.stroke();
        }
      };
      barrel(it.x - 13, it.y);
      if (!alt) barrel(it.x + 12, it.y);
      break;
    }
    case 'cat': {
      ctx.fillStyle = '#23233a';
      ctx.beginPath(); ctx.ellipse(it.x, it.y - 8, 15, 9, 0, 0, 6.2832); ctx.fill();
      circle(ctx, it.x + 14, it.y - 15, 8, '#23233a');
      for (const dx of [9, 18]) {
        ctx.beginPath();
        ctx.moveTo(it.x + dx - 4, it.y - 20); ctx.lineTo(it.x + dx, it.y - 28);
        ctx.lineTo(it.x + dx + 4, it.y - 20); ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#23233a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(it.x - 14, it.y - 10);
      ctx.quadraticCurveTo(it.x - 26, it.y - 16, it.x - 24, it.y - 30 + Math.sin(time * 2.4) * 3);
      ctx.stroke();
      circle(ctx, it.x + 17, it.y - 16, 1.7, '#ffd166');
      break;
    }
    case 'anchor': {
      ctx.strokeStyle = '#39445e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(it.x, it.y - 30); ctx.lineTo(it.x, it.y + 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(it.x - 13, it.y - 20); ctx.lineTo(it.x + 13, it.y - 20); ctx.stroke();
      ctx.beginPath(); ctx.arc(it.x, it.y - 8, 17, 0.25, Math.PI - 0.25); ctx.stroke();
      circle(ctx, it.x, it.y - 35, 6, null);
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(it.x, it.y - 35, 6, 0, 6.2832); ctx.stroke();
      break;
    }
    case 'rope': {
      ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(it.x, it.y - i * 4, 17 - i * 3, 5.5, 0, 0, 6.2832);
        ctx.stroke();
      }
      break;
    }
    case 'boat': {
      const bob = Math.sin(time * 1.3 + it.x) * 2.4;
      ctx.save();
      ctx.translate(it.x, it.y + bob);
      ctx.scale(it.s, it.s);
      // reflection
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = it.sail;
      ctx.beginPath();
      ctx.moveTo(4, 26); ctx.lineTo(4, 58); ctx.lineTo(34, 30);
      ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      // mast + sails
      ctx.strokeStyle = '#4a3220'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -58); ctx.stroke();
      ctx.fillStyle = it.sail;
      ctx.beginPath();
      ctx.moveTo(3, -56); ctx.lineTo(3, 4); ctx.lineTo(38, 4);
      ctx.closePath(); ctx.fill();
      if (!(alt && it.diff.type === 'detail')) {
        ctx.fillStyle = '#ef476f';
        ctx.beginPath();
        ctx.moveTo(3, -30); ctx.lineTo(3, -18); ctx.lineTo(21, -18);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(-3, -48); ctx.lineTo(-3, 4); ctx.lineTo(-30, 4);
      ctx.closePath(); ctx.fill();
      // pennant
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(0, -58); ctx.lineTo(16, -53); ctx.lineTo(0, -48);
      ctx.closePath(); ctx.fill();
      // hull
      ctx.fillStyle = alt && it.diff.type === 'color' ? it.diff.alt : it.color;
      ctx.beginPath();
      ctx.moveTo(-44, 8); ctx.lineTo(46, 8); ctx.lineTo(34, 26); ctx.lineTo(-30, 26);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(-44, 8, 90, 4);
      for (const dx of [-22, 0, 22]) circle(ctx, dx, 18, 3.4, '#ffe9b8');
      ctx.restore();
      break;
    }
    case 'buoy': {
      const bob = Math.sin(time * 1.8 + it.x) * 2;
      ctx.save();
      ctx.translate(it.x, it.y + bob);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-11, 8); ctx.lineTo(11, 8); ctx.lineTo(6, -14); ctx.lineTo(-6, -14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8f4ec'; ctx.fillRect(-8.6, -4, 17.2, 6);
      circle(ctx, 0, -19, 4.6, '#ffd166');
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 11, 17, 4, 0, 0, 6.2832); ctx.stroke();
      ctx.restore();
      break;
    }
    case 'fish': {
      const p = (time * 0.45) % 1;
      const fx = it.x, fy = it.y - Math.sin(p * Math.PI) * 30;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate((p - 0.5) * 1.5);
      ctx.fillStyle = '#8ecae6';
      ctx.beginPath(); ctx.ellipse(0, 0, 15, 7, 0, 0, 6.2832); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-13, 0); ctx.lineTo(-24, -8); ctx.lineTo(-24, 8);
      ctx.closePath(); ctx.fill();
      circle(ctx, 8, -2, 2, '#123');
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(fx, it.y + 6, 16 + p * 12, 4, 0, 0, 6.2832); ctx.stroke();
      break;
    }
    case 'spark': {
      const a = 0.14 + 0.3 * Math.abs(Math.sin(time * 1.7 + it.ph));
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(it.x - it.s / 2, it.y); ctx.lineTo(it.x + it.s / 2, it.y); ctx.stroke();
      ctx.globalAlpha = 1;
      break;
    }
    default:
      break;
  }
}
