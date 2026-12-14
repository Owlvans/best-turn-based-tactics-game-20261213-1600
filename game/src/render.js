// Rendering: the whole battlefield on one canvas. Terrain you can read at a
// glance, a distinct silhouette per class, and range overlays that tint the
// tile edge instead of hiding the board under them.
import { COLS, ROWS, TILE, PALETTE } from './config.js';
import { terrainKey } from './map.js';

function hash(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 974634211) >>> 0;
  h = (h ^ (h >> 13)) * 1274126177 >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function drawTerrainTile(ctx, x, y, time) {
  const px = x * TILE, py = y * TILE;
  const key = terrainKey(x, y);
  const checker = (x + y) % 2 === 0;
  if (key === '~') {
    const g = ctx.createLinearGradient(px, py, px, py + TILE);
    g.addColorStop(0, '#274b6e'); g.addColorStop(1, '#1b3857');
    ctx.fillStyle = g; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(150,205,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 24 + Math.sin(time / 700 + x + i) * 2;
      ctx.beginPath();
      for (let s = 0; s <= 4; s++) {
        const wx = px + 8 + s * 16;
        const yy = wy + (s % 2 ? -4 : 4);
        s === 0 ? ctx.moveTo(wx, yy) : ctx.lineTo(wx, yy);
      }
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = checker ? '#3d5233' : '#36492e';
  if (key === 'H') ctx.fillStyle = checker ? '#5c5a3d' : '#524f36';
  if (key === 'C') ctx.fillStyle = '#5a5f6b';
  if (key === 'B') ctx.fillStyle = '#6e5136';
  ctx.fillRect(px, py, TILE, TILE);
  // grass flecks
  ctx.strokeStyle = 'rgba(190,220,150,.16)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const gx = px + 8 + hash(x, y, i) * 64, gy = py + 10 + hash(y, x, i + 9) * 60;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 2, gy - 6); ctx.stroke();
  }
  if (key === 'F') {
    for (const [ox, oy, s] of [[24, 30, 1], [54, 24, .8], [40, 56, 1.1]]) {
      const tx = px + ox, ty = py + oy;
      ctx.fillStyle = '#4a3520'; ctx.fillRect(tx - 2.5 * s, ty + 12 * s, 5 * s, 9 * s);
      ctx.fillStyle = '#22452a';
      for (let tier = 0; tier < 3; tier++) {
        const w = (22 - tier * 5) * s, top = ty - 16 * s + tier * 10 * s;
        ctx.beginPath();
        ctx.moveTo(tx - w / 2, top + 14 * s); ctx.lineTo(tx, top); ctx.lineTo(tx + w / 2, top + 14 * s);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(140,220,160,.5)';
      ctx.beginPath(); ctx.arc(tx, ty - 16 * s, 2.2 * s, 0, 7); ctx.fill();
    }
  }
  if (key === 'H') {
    ctx.strokeStyle = 'rgba(240,220,170,.5)'; ctx.lineWidth = 2;
    for (const r of [30, 21, 12]) {
      ctx.beginPath(); ctx.arc(px + 40, py + 46, r, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
    }
    ctx.fillStyle = '#e8d9ae';
    ctx.beginPath();
    ctx.moveTo(px + 28, py + 34); ctx.lineTo(px + 40, py + 16); ctx.lineTo(px + 52, py + 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.moveTo(px + 35, py + 24); ctx.lineTo(px + 40, py + 16); ctx.lineTo(px + 45, py + 24);
    ctx.closePath(); ctx.fill();
  }
  if (key === 'B') {
    ctx.fillStyle = '#84643f';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 3, py + 4 + i * 15, TILE - 6, 11);
    ctx.fillStyle = 'rgba(0,0,0,.35)';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(px + 10, py + 9 + i * 15, 2, 0, 7); ctx.arc(px + 70, py + 9 + i * 15, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5d4326'; ctx.fillRect(px, py, 6, TILE); ctx.fillRect(px + TILE - 6, py, 6, TILE);
  }
  if (key === 'C') {
    ctx.strokeStyle = 'rgba(20,22,30,.45)'; ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(px, py + i * 20); ctx.lineTo(px + TILE, py + i * 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px + i * 20, py); ctx.lineTo(px + i * 20, py + TILE); ctx.stroke();
    }
    ctx.fillStyle = '#767d8c';
    for (const [ox, oy] of [[2, 2], [62, 2], [2, 62], [62, 62]]) ctx.fillRect(px + ox, py + oy, 16, 16);
    ctx.fillStyle = '#e8b64c'; ctx.font = 'bold 17px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('♜', px + 40, py + 20);
  }
}

function overlayTile(ctx, x, y, fill, stroke) {
  const px = x * TILE, py = y * TILE;
  ctx.fillStyle = fill; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  ctx.strokeStyle = stroke; ctx.lineWidth = 2;
  ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
}

// One figure, drawn facing right; enemies are mirrored. cx,cy = feet centre.
export function drawFigure(ctx, unit, cx, cy, scale = 1) {
  const side = unit.side;
  const main = side === 'player' ? PALETTE.player : PALETTE.enemy;
  const cloth = side === 'player' ? PALETTE.playerCloth : PALETTE.enemyCloth;
  const dark = side === 'player' ? PALETTE.playerDark : PALETTE.enemyDark;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale((side === 'player' ? 1 : -1) * scale, scale);
  if (unit.cls === 'wolf') { drawWolf(ctx, main); ctx.restore(); return; }
  const bulky = unit.cls === 'brute' || unit.cls === 'captain';
  const w = bulky ? 17 : 13;
  // cape / robe
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(-w, 0); ctx.lineTo(-w + 3, -34); ctx.lineTo(w - 3, -34); ctx.lineTo(w, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.22)';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(w - 3, -34); ctx.lineTo(w, 0); ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
  // belt + chest plate
  ctx.fillStyle = dark; ctx.fillRect(-w + 2, -20, (w - 2) * 2, 5);
  ctx.fillStyle = main; ctx.fillRect(-3, -21, 6, 7);
  if (bulky || unit.cls === 'knight') {
    ctx.fillStyle = PALETTE.steel;
    ctx.beginPath(); ctx.arc(0, -30, w - 2, Math.PI, 0); ctx.fill();
    ctx.fillStyle = PALETTE.steelDark; ctx.fillRect(-w + 2, -31, (w - 2) * 2, 4);
  }
  // head
  ctx.fillStyle = PALETTE.skin;
  ctx.beginPath(); ctx.arc(0, -42, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#2a2018';
  ctx.beginPath(); ctx.arc(3.5, -43, 1.6, 0, 7); ctx.fill();

  switch (unit.cls) {
    case 'knight': {
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath(); ctx.arc(0, -44, 10.5, Math.PI, 0); ctx.fill();
      ctx.fillRect(-10.5, -45, 21, 4);
      ctx.strokeStyle = PALETTE.player; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-2, -54); ctx.quadraticCurveTo(-12, -58, -14, -46); ctx.stroke();
      // tower shield with sun emblem
      ctx.fillStyle = '#31517d';
      ctx.beginPath();
      ctx.moveTo(9, -36); ctx.lineTo(24, -36); ctx.lineTo(24, -14);
      ctx.quadraticCurveTo(24, -4, 16.5, -1); ctx.quadraticCurveTo(9, -4, 9, -14);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = PALETTE.player; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = PALETTE.player;
      ctx.beginPath(); ctx.arc(16.5, -23, 4.6, 0, 7); ctx.fill();
      ctx.strokeStyle = PALETTE.steel; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-13, -26); ctx.lineTo(-21, -40); ctx.stroke();
      break;
    }
    case 'archer': {
      ctx.fillStyle = '#3f6b3a';
      ctx.beginPath(); ctx.arc(-1, -44, 11, Math.PI * .95, Math.PI * 2.05); ctx.lineTo(8, -36); ctx.lineTo(-10, -36); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#8a5f2e'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(13, -28, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4;
      const bx = 13 + 17 * Math.cos(1.25), by = 17 * Math.sin(1.25);
      ctx.beginPath(); ctx.moveTo(bx, -28 - by); ctx.lineTo(bx, -28 + by); ctx.stroke();
      ctx.strokeStyle = '#d9c9a0'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx - 4, -28); ctx.lineTo(bx + 13, -28); ctx.stroke();
      ctx.fillStyle = '#6e5136'; ctx.fillRect(-16, -38, 6, 16);
      ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-14, -38); ctx.lineTo(-16, -46); ctx.moveTo(-11, -38); ctx.lineTo(-11, -47); ctx.stroke();
      break;
    }
    case 'mage': {
      ctx.fillStyle = '#4a3577';
      ctx.beginPath(); ctx.moveTo(-13, -48); ctx.lineTo(2, -74); ctx.lineTo(13, -48); ctx.closePath(); ctx.fill();
      ctx.fillRect(-15, -50, 30, 5);
      ctx.fillStyle = '#ffdf8e'; ctx.font = '10px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✦', -5, -14); ctx.fillText('✦', 6, -24);
      ctx.strokeStyle = '#6e5136'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(15, -2); ctx.lineTo(19, -52); ctx.stroke();
      const glow = ctx.createRadialGradient(19, -56, 1, 19, -56, 13);
      glow.addColorStop(0, 'rgba(255,190,90,.95)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(19, -56, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(19, -56, 5, 0, 7); ctx.fill();
      break;
    }
    case 'cleric': {
      ctx.strokeStyle = '#ffdf8e'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, -56, 9, 3.4, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#e8e2d0';
      ctx.beginPath(); ctx.arc(-1, -44, 11, Math.PI * .95, Math.PI * 2.05); ctx.lineTo(8, -35); ctx.lineTo(-10, -35); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#c9a44c'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(15, -2); ctx.lineTo(15, -50); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(15, -58); ctx.lineTo(15, -44); ctx.moveTo(8, -52); ctx.lineTo(22, -52); ctx.stroke();
      ctx.fillStyle = '#4fd1c5'; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✚', 0, -24);
      break;
    }
    case 'rogue': {
      ctx.fillStyle = '#232a38';
      ctx.beginPath(); ctx.arc(-1, -44, 11, Math.PI * .9, Math.PI * 2.1); ctx.lineTo(9, -34); ctx.lineTo(-11, -34); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#141a24'; ctx.fillRect(-2, -40, 11, 6);
      ctx.strokeStyle = PALETTE.steel; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(11, -24); ctx.lineTo(23, -33); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, -22); ctx.lineTo(-21, -13); ctx.stroke();
      ctx.fillStyle = PALETTE.player;
      ctx.beginPath(); ctx.arc(0, -26, 3, 0, 7); ctx.fill();
      break;
    }
    case 'brute': {
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(-8, -50); ctx.quadraticCurveTo(-19, -56, -20, -44); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -50); ctx.quadraticCurveTo(19, -56, 20, -44); ctx.stroke();
      ctx.fillStyle = '#5d4630';
      ctx.beginPath(); ctx.arc(-13, -34, 8, 0, 7); ctx.arc(13, -34, 8, 0, 7); ctx.fill();
      ctx.strokeStyle = '#6e5136'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(14, -10); ctx.lineTo(24, -44); ctx.stroke();
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath(); ctx.moveTo(24, -46); ctx.quadraticCurveTo(38, -40, 34, -26); ctx.quadraticCurveTo(27, -32, 22, -32); ctx.closePath(); ctx.fill();
      break;
    }
    case 'spearman': {
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath(); ctx.arc(0, -44, 10.5, Math.PI, 0); ctx.fill(); ctx.fillRect(-10.5, -45, 21, 4);
      ctx.fillStyle = PALETTE.enemy; ctx.fillRect(-2.5, -60, 5, 10);
      ctx.strokeStyle = '#8a5f2e'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(15, -58); ctx.stroke();
      ctx.fillStyle = PALETTE.steel;
      ctx.beginPath(); ctx.moveTo(11, -58); ctx.lineTo(15, -72); ctx.lineTo(19, -58); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PALETTE.enemy;
      ctx.beginPath(); ctx.moveTo(15, -54); ctx.lineTo(26, -50); ctx.lineTo(15, -45); ctx.closePath(); ctx.fill();
      break;
    }
    case 'crossbow': {
      ctx.fillStyle = '#4a2b3a';
      ctx.beginPath(); ctx.arc(-1, -44, 11, Math.PI * .95, Math.PI * 2.05); ctx.lineTo(8, -36); ctx.lineTo(-10, -36); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#6e5136'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(2, -26); ctx.lineTo(27, -26); ctx.stroke();
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.arc(24, -26, 12, -1.35, 1.35); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(26.6, -37.7); ctx.lineTo(26.6, -14.3); ctx.stroke();
      break;
    }
    case 'hexer': {
      ctx.fillStyle = '#f0ead8';
      ctx.beginPath(); ctx.ellipse(1, -42, 8.5, 10.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#241a30';
      ctx.beginPath(); ctx.arc(4, -44, 2, 0, 7); ctx.arc(-3, -44, 2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5b3a8a'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(15, -2); ctx.lineTo(18, -50); ctx.stroke();
      ctx.strokeStyle = '#c9a0ff'; ctx.lineWidth = 3.6;
      ctx.beginPath(); ctx.arc(21, -57, 8, .7, 5.6); ctx.stroke();
      ctx.fillStyle = '#c9a0ff'; ctx.font = '10px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('☾', -4, -16);
      break;
    }
    case 'captain': {
      ctx.fillStyle = '#6e1f1d';
      ctx.beginPath(); ctx.moveTo(-16, -36); ctx.lineTo(-24, 0); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e8dcc0'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-8, -50); ctx.quadraticCurveTo(-18, -57, -19, -45); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(8, -50); ctx.quadraticCurveTo(18, -57, 19, -45); ctx.stroke();
      ctx.fillStyle = PALETTE.enemyDark;
      ctx.beginPath(); ctx.arc(0, -45, 11, Math.PI, 0); ctx.fill(); ctx.fillRect(-11, -46, 22, 5);
      ctx.fillStyle = '#e8b64c';
      for (const ox of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(ox - 3, -54); ctx.lineTo(ox, -64); ctx.lineTo(ox + 3, -54); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = PALETTE.steel; ctx.lineWidth = 4.4;
      ctx.beginPath(); ctx.moveTo(14, -22); ctx.lineTo(27, -48); ctx.stroke();
      ctx.strokeStyle = '#e8b64c'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, -27); ctx.lineTo(18, -19); ctx.stroke();
      ctx.fillStyle = '#f0ead8'; ctx.font = '12px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('☠', -13, -30);
      break;
    }
  }
  ctx.restore();
}

function drawWolf(ctx, main) {
  ctx.fillStyle = '#3a3230';
  ctx.beginPath(); ctx.ellipse(-2, -20, 21, 11, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#4a403c';
  ctx.beginPath(); ctx.ellipse(16, -28, 10, 8, .3, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(22, -26); ctx.lineTo(32, -21); ctx.lineTo(22, -18); ctx.closePath(); ctx.fill();
  for (const ox of [8, 18]) {
    ctx.beginPath(); ctx.moveTo(ox, -34); ctx.lineTo(ox + 3, -44); ctx.lineTo(ox + 7, -34); ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#3a3230'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-21, -24); ctx.quadraticCurveTo(-32, -30, -30, -16); ctx.stroke();
  ctx.lineWidth = 4.4;
  for (const ox of [-15, -7, 8, 15]) { ctx.beginPath(); ctx.moveTo(ox, -12); ctx.lineTo(ox, 0); ctx.stroke(); }
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.arc(19, -30, 2.2, 0, 7); ctx.fill();
  ctx.fillStyle = main;
  ctx.fillRect(-8, -32, 12, 4);
}

export function drawPortrait(canvas, unit) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!unit) return;
  ctx.save();
  ctx.globalAlpha = unit.dead ? .35 : 1;
  drawFigure(ctx, unit, canvas.width / 2, canvas.height - 8, 1.18);
  ctx.restore();
}

export function drawBoard(ctx, state, view) {
  const { time } = view;
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, x, y, time);
  ctx.strokeStyle = 'rgba(10,14,10,.4)'; ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(x * TILE, 0); ctx.lineTo(x * TILE, ROWS * TILE); ctx.stroke(); }
  for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(0, y * TILE); ctx.lineTo(COLS * TILE, y * TILE); ctx.stroke(); }

  for (const t of view.moveTiles) overlayTile(ctx, t.x, t.y, 'rgba(70,150,255,.24)', 'rgba(140,195,255,.9)');
  for (const t of view.attackTiles) overlayTile(ctx, t.x, t.y, 'rgba(224,60,55,.22)', 'rgba(255,130,120,.95)');
  for (const t of view.healTiles) overlayTile(ctx, t.x, t.y, 'rgba(60,210,190,.30)', 'rgba(120,240,220,.95)');

  if (view.path && view.path.length > 1) {
    ctx.strokeStyle = 'rgba(255,223,142,.95)'; ctx.lineWidth = 4; ctx.setLineDash([2, 9]); ctx.lineCap = 'round';
    ctx.beginPath();
    view.path.forEach(([x, y], i) => {
      const cx = x * TILE + 40, cy = y * TILE + 40;
      i === 0 ? ctx.moveTo(cx, cy) : ctx.lineTo(cx, cy);
    });
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (view.hover) {
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.4;
    ctx.strokeRect(view.hover.x * TILE + 2, view.hover.y * TILE + 2, TILE - 4, TILE - 4);
  }
  if (view.cursor) {
    const px = view.cursor.x * TILE, py = view.cursor.y * TILE;
    ctx.strokeStyle = '#ffdf8e'; ctx.lineWidth = 3.4;
    for (const [ox, oy, dx, dy] of [[4, 4, 1, 1], [76, 4, -1, 1], [4, 76, 1, -1], [76, 76, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(px + ox + dx * 15, py + oy); ctx.lineTo(px + ox, py + oy); ctx.lineTo(px + ox, py + oy + dy * 15);
      ctx.stroke();
    }
  }
  if (view.forecastTarget) {
    const t = view.forecastTarget;
    const cx = t.x * TILE + 40, cy = t.y * TILE + 40;
    ctx.strokeStyle = '#ff5048'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 31 + Math.sin(time / 180) * 2.5, 0, 7); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
      ctx.lineTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
      ctx.stroke();
    }
  }

  const sorted = state.units.slice().sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    if (unit.dead && unit.deathT > 1) continue;
    const cx = unit.px * TILE + 40 + (unit.lungeDx * unit.lunge * 20);
    const cy = unit.py * TILE + 68 + (unit.lungeDy * unit.lunge * 20);
    ctx.fillStyle = 'rgba(0,0,0,.38)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 2, 24, 7, 0, 0, 7); ctx.fill();
    const isSelected = view.selected && view.selected.id === unit.id;
    const isActive = view.activeEnemy && view.activeEnemy.id === unit.id;
    if (isSelected || isActive) {
      ctx.strokeStyle = isSelected ? '#ffdf8e' : '#ff5048';
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 29 + Math.sin(time / 200) * 2, 10, 0, 0, 7); ctx.stroke();
    } else {
      ctx.strokeStyle = unit.side === 'player' ? 'rgba(232,182,76,.75)' : 'rgba(224,82,77,.8)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 25, 8.5, 0, 0, 7); ctx.stroke();
    }
    ctx.save();
    if (unit.dead) ctx.globalAlpha = Math.max(0, 1 - unit.deathT);
    else if (unit.acted && state.phase === 'player' && unit.side === 'player') ctx.globalAlpha = .55;
    drawFigure(ctx, unit, cx, cy, unit.cls === 'captain' || unit.cls === 'brute' ? 1.14 : 1.08);
    if (unit.flash > 0) {
      ctx.globalAlpha = unit.flash * .55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.ellipse(cx, cy - 30, 22, 34, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (unit.dead) continue;
    // HP bar + number
    const bw = 52, bx = cx - bw / 2, by = unit.py * TILE + 3;
    ctx.fillStyle = 'rgba(8,10,14,.78)';
    ctx.beginPath(); ctx.roundRect(bx - 2, by - 2, bw + 26, 15, 5); ctx.fill();
    ctx.fillStyle = '#3a1420'; ctx.fillRect(bx, by + 3, bw, 6);
    const frac = unit.hp / unit.maxHp;
    ctx.fillStyle = unit.side === 'player' ? (frac > .35 ? '#7ed957' : '#ffb347') : '#ff6b63';
    ctx.fillRect(bx, by + 3, bw * frac, 6);
    ctx.fillStyle = '#fff7e6'; ctx.font = 'bold 11.5px Georgia'; ctx.textAlign = 'left';
    ctx.fillText(String(unit.hp), bx + bw + 4, by + 10);
    if (unit.acted && unit.side === 'player' && state.phase === 'player') {
      ctx.fillStyle = '#ffdf8e'; ctx.font = 'bold 15px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('✓', cx + 27, cy - 42);
    }
    if (unit.shielded > 0) {
      ctx.fillStyle = '#9fd8ff'; ctx.font = 'bold 14px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('🛡', cx - 27, cy - 42);
    }
  }

  for (const p of state.projectiles) {
    const t = p.t;
    const x = (p.x1 + (p.x2 - p.x1) * t) * TILE + 40;
    const y = (p.y1 + (p.y2 - p.y1) * t - Math.sin(t * Math.PI) * .45) * TILE + 34;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(x, y, p.radius, 0, 7); ctx.fill();
    ctx.strokeStyle = p.color; ctx.globalAlpha = .5; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - (p.x2 - p.x1) * 9, y - (p.y2 - p.y1) * 9 + 5); ctx.lineTo(x, y); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  for (const f of state.floaters) {
    const x = f.x * TILE + 40, y = f.y * TILE + 6 - f.t * 44;
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.font = `bold ${f.big ? 27 : 20}px Georgia`; ctx.textAlign = 'center';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,10,14,.85)';
    ctx.strokeText(f.text, x, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, x, y);
    ctx.globalAlpha = 1;
  }
  if (state.phase === 'enemy') {
    ctx.fillStyle = 'rgba(120,20,20,.10)';
    ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
  }
}
