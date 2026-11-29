/* ===== walk.js: WALKING ON THE MAP (canvas). Loaded after walkmaps.js. =====
   Rick walks with the arrow keys / on-screen pad, A (Enter / Space / on-screen A button) enters the place or Morty he stands next to,
   the camera follows him and the team Mortys walk behind him. The page (index.html) only calls:
     WALK.init({...callbacks})   once
     WALK.show({dim, team(), wild(), paused})   every time the map screen is drawn (R())
     WALK.hide()                 when any other screen is shown
     WALK.arrive("portal"|"heal")   where Rick appears next time (after a portal trip / after losing a fight)
     WALK.reset()                forget the position (new account / new game)
   Map data lives in walkmaps.js. Wild Morty rules (spots, respawn, IV cap) stay in engine.js; this file only draws and reports "A pressed at spot i". ===== */
const WALK = (function () {
const TILE = 40, SPEED = 130, FOLLOW_GAP = 16, MORTY_GAP = 44;
const SOLID = new Set(['#', 't', 'u', 'w', 'B', 'S', 'x', 'f']);
let cfg = {}, root = null, cv = null, ctx = null, dlgEl = null, fadeEl = null, abtn = null, padEl = null;
let ROWS = [], POIS = [], COL = {}, DECOR = [], W = 0, H = 0, NPC = null, SPOTS = [], curDim = -1;
let player = { x: 0, y: 0 }, facing = 'down', flipSide = false, lastAxis = 'x';
let active = false, paused = false, raf = 0, pending = null, zoom = 1, DPR = 1;
let camX = 0, camY = 0, last = 0, walkingNow = false, dustT = 0, leadGap = 0;
const held = { up: false, down: false, left: false, right: false, run: false };
const trail = [], dust = [], born = [], lastId = [];
let FOLLOWERS = [], fStates = [], dlg = null;
const IMGS = {}, ICONS = {};
const $ = id => document.getElementById(id);

/* ---------- drawing (taken from the simulation) ---------- */
function drawGround(c, r, x, y) {
  if (COL.pm) return drawGroundPM(c, r, x, y);
  const ch = ROWS[r][c], P = COL, alt = (c + r) % 2;
  if (ch === 'r' || ch === 'g' || ch === 't' || ch === 'u' || ch === 'B' || ch === 'S' || ch === 'f' && false) {
    ctx.fillStyle = alt ? P.r : P.rA; ctx.fillRect(x, y, TILE, TILE);
    if (ch === 'g') {
      ctx.fillStyle = P.g;
      for (let i = 0; i < 3; i++) { const gx = x + 6 + ((c * 13 + i * 11) % 24), gy = y + 10 + ((r * 7 + i * 9) % 20); ctx.fillRect(gx, gy, 3, 9); ctx.fillRect(gx - 3, gy + 3, 3, 6); ctx.fillRect(gx + 3, gy + 3, 3, 6); }
    }
  } else if (ch === 'h') { ctx.fillStyle = alt ? P.h : P.hA; ctx.fillRect(x, y, TILE, TILE);
  } else if (ch === 'w') {
    ctx.fillStyle = P.void; ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x + 6 + (c % 3) * 4, y + 12 + (r % 2) * 6, 14, 3);
  } else if (ch === 'x') {
    ctx.fillStyle = P.void; ctx.fillRect(x, y, TILE, TILE);
    if (P.grid) { ctx.fillStyle = P.grid; ctx.fillRect(x, y, TILE, 2); ctx.fillRect(x, y, 2, TILE); }
  } else if (ch === 'o') { ctx.fillStyle = alt ? P.o : P.oA; ctx.fillRect(x, y, TILE, TILE);
  } else if (ch === 'b' || ch === 'f') {
    ctx.fillStyle = (c % 2) ? P.b : P.bA; ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x, y + TILE - 2, TILE, 2); ctx.fillRect(x + TILE - 2, y, 2, TILE);
  } else if (ch === 's') {
    ctx.fillStyle = P.stairs; ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = 'rgba(0,0,0,.22)'; for (let i = 0; i < 5; i++) ctx.fillRect(x, y + i * 8 + 5, TILE, 3);
    ctx.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 5; i++) ctx.fillRect(x, y + i * 8 + 2, TILE, 2);
  } else {
    ctx.fillStyle = alt ? P.p : P.pA; ctx.fillRect(x, y, TILE, TILE);
    if ((c * 7 + r * 3) % 9 === 0) { ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(x + 8, y + 14, 12, 4); }
  }
}

const hsh = (a, b) => (((a * 73856093) ^ (b * 19349663)) >>> 0);
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function txt(s, cx, cy, size, fill, stroke) {
  ctx.font = '900 ' + size + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = Math.max(2, size / 5); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, cx, cy); }
  ctx.fillStyle = fill; ctx.fillText(s, cx, cy);
}
function plus(x, y, s, col) { ctx.fillStyle = col; ctx.fillRect(x - s, y - 1, s * 2 + 1, 3); ctx.fillRect(x - 1, y - s, 3, s * 2 + 1); }
function nearWood(c, r) { return [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([a, b]) => (ROWS[r + a] || '')[c + b] === 'b'); }
function drawGroundPM(c, r, x, y) {
  const ch = ROWS[r][c], hs = hsh(c, r), alt = (c + r) % 2;
  const grass = (dark) => {
    ctx.fillStyle = dark ? '#2f8a30' : (alt ? '#44c63c' : '#3dbd36'); ctx.fillRect(x, y, TILE, TILE);
    const n = dark ? 4 : 2;
    for (let i = 0; i < n; i++) plus(x + 6 + ((hs >> (i * 4)) % 28), y + 6 + ((hs >> (i * 4 + 2)) % 28), 3, dark ? '#1f6f24' : '#2fa52b');
  };
  if (ch === 'w') {
    ctx.fillStyle = '#3f93e6'; ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#3585d8'; ctx.beginPath(); ctx.arc(x + 10 + (hs % 12), y + 12, 9, 0, 7); ctx.arc(x + 28, y + 28 - (hs % 8), 8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x + 6 + (hs % 20), y + 20, 10, 2);
  } else if (ch === 'p' || ch === 'B') {
    ctx.fillStyle = '#aeb3bb'; ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = alt ? '#bcc1c8' : '#b6bbc2'; ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + 3, y + 3, TILE - 8, 2);
    if (hs % 9 === 0) { ctx.fillStyle = '#4fbf3a'; ctx.beginPath(); ctx.arc(x + 8 + (hs % 18), y + 10 + ((hs >> 5) % 18), 3, 0, 7); ctx.arc(x + 14 + (hs % 12), y + 14 + ((hs >> 5) % 12), 2, 0, 7); ctx.arc(x + 20 + (hs % 8), y + 8 + ((hs >> 7) % 12), 2, 0, 7); ctx.fill(); }
  } else if (ch === 'k') {
    ctx.fillStyle = '#c9553e'; ctx.fillRect(x, y, TILE, TILE);
    ctx.fillStyle = '#9e3b2a';
    for (let i = 0; i < 2; i++) { const by = y + i * 20; ctx.fillRect(x, by, TILE, 2); const off = ((r * 2 + i) % 2) * 20; ctx.fillRect(x + off, by, 2, 20); ctx.fillRect(x + (off + 20) % 40, by, 2, 20); }
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x + 4, y + 4, 12, 3);
  } else if (ch === 'b') {
    ctx.fillStyle = '#7a5638'; ctx.fillRect(x, y, TILE, TILE);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = (i + c) % 2 ? '#6e4c31' : '#84603f'; ctx.fillRect(x + i * 10 + 1, y, 8, TILE); }
    ctx.fillStyle = '#4d3322'; for (let i = 0; i < 5; i++) ctx.fillRect(x + i * 10 - (i ? 0 : 0), y, 1, TILE);
  } else if (ch === 's') {
    ctx.fillStyle = '#9ea4ad'; ctx.fillRect(x, y, TILE, TILE);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = '#7e848d'; ctx.fillRect(x, y + i * 10 + 6, TILE, 3); ctx.fillStyle = '#c6cbd2'; ctx.fillRect(x, y + i * 10, TILE, 3); }
  } else if (ch === 'g') {
    grass(false); ctx.strokeStyle = '#d6b85a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) { const gx = x + 8 + i * 12 + (hs % 4), gy = y + 32 - ((hs >> (i + 2)) % 6); ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 14); ctx.moveTo(gx, gy); ctx.lineTo(gx + 3, gy - 12); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy - 18); ctx.stroke(); }
  } else if (ch === 'd') { grass(true);
  } else if (ch === 'f') {
    if (nearWood(c, r)) { ctx.fillStyle = '#7a5638'; ctx.fillRect(x, y, TILE, TILE); for (let i = 0; i < 4; i++) { ctx.fillStyle = (i + c) % 2 ? '#6e4c31' : '#84603f'; ctx.fillRect(x + i * 10 + 1, y, 8, TILE); } }
    else grass(false);
  } else grass(false);
}
function drawTallPM(c, r, x, y) {
  const ch = ROWS[r][c];
  if (ch === 't') {
    const hs = hsh(c, r), cx = x + 20 + ((hs % 5) - 2), cy = y + 4;
    ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.beginPath(); ctx.ellipse(cx, y + 30, 20, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b7a35'; ctx.beginPath(); ctx.arc(cx - 8, cy + 6, 18, 0, 7); ctx.arc(cx + 9, cy + 6, 18, 0, 7); ctx.arc(cx, cy - 6, 20, 0, 7); ctx.fill();
    ctx.fillStyle = (c + r) % 2 ? '#3fd04a' : '#36c244'; ctx.beginPath(); ctx.arc(cx - 8, cy + 6, 15, 0, 7); ctx.arc(cx + 9, cy + 6, 15, 0, 7); ctx.arc(cx, cy - 6, 17, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.arc(cx - 7, cy - 12, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#22a53a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 5, cy + 4); ctx.lineTo(cx + 5, cy + 14); ctx.moveTo(cx + 5, cy + 4); ctx.lineTo(cx - 5, cy + 14); ctx.moveTo(cx, cy + 1); ctx.lineTo(cx, cy + 17); ctx.stroke();
  } else if (ch === 'f') {
    ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x + 20, y + 34, 11, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#5a3b24'; ctx.fillRect(x + 12, y + 14, 16, 20);
    ctx.fillStyle = '#3d2716'; ctx.fillRect(x + 24, y + 14, 4, 20);
    ctx.fillStyle = '#b4875c'; ctx.beginPath(); ctx.ellipse(x + 20, y + 14, 8, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#d4a877'; ctx.beginPath(); ctx.ellipse(x + 19, y + 13, 4, 2, 0, 0, 7); ctx.fill();
  }
}
function drawDecor(d, x, y) {
  const k = d.k;
  if (k === 'skull') { ctx.fillStyle = '#efe9d6'; ctx.strokeStyle = '#6c6552'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x + 20, y + 24, 10, 9, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a3528'; ctx.fillRect(x + 14, y + 21, 4, 5); ctx.fillRect(x + 22, y + 21, 4, 5); }
  else if (k === 'cone') { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x + 8, y + 32, 24, 5); ctx.fillStyle = '#ff8a1f'; ctx.beginPath(); ctx.moveTo(x + 20, y + 8); ctx.lineTo(x + 30, y + 33); ctx.lineTo(x + 10, y + 33); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 15, y + 20, 10, 4); ctx.fillStyle = '#d96a00'; ctx.fillRect(x + 8, y + 32, 24, 4); }
  else if (k === 'shirt') { ctx.fillStyle = '#ffd33a'; ctx.strokeStyle = '#c9971a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 11, y + 14); ctx.lineTo(x + 17, y + 12); ctx.lineTo(x + 23, y + 12); ctx.lineTo(x + 29, y + 14); ctx.lineTo(x + 31, y + 21); ctx.lineTo(x + 27, y + 22); ctx.lineTo(x + 26, y + 30); ctx.lineTo(x + 14, y + 30); ctx.lineTo(x + 13, y + 22); ctx.lineTo(x + 9, y + 21); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (k === 'lamp') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(x + 12, y + 32, 16, 4); ctx.fillStyle = '#2d2d33'; ctx.fillRect(x + 17, y - 24, 6, 58); ctx.fillStyle = '#3a3a40'; rr(x + 10, y - 38, 20, 20, 4); ctx.fill(); ctx.fillStyle = '#ffe27a'; rr(x + 13, y - 35, 14, 14, 3); ctx.fill(); }
  else if (k === 'mound') { ctx.fillStyle = '#6e3f1c'; ctx.beginPath(); ctx.ellipse(x + 20, y + 24, 16, 12, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#9a5a2a'; ctx.beginPath(); ctx.ellipse(x + 20, y + 22, 13, 9, 0, 0, 7); ctx.fill(); }
  else if (k === 'flower') { ctx.fillStyle = '#2a8a2a'; ctx.fillRect(x + 19, y + 22, 3, 10); ctx.fillStyle = '#e02020'; ctx.beginPath(); ctx.arc(x + 20, y + 20, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#7a0f0f'; ctx.beginPath(); ctx.arc(x + 20, y + 20, 2, 0, 7); ctx.fill(); }
  else if (k === 'couch') { ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x, y + 30, 46, 6); ctx.fillStyle = '#c98d12'; rr(x, y + 4, 46, 28, 5); ctx.fill(); ctx.fillStyle = '#f0b21a'; rr(x + 3, y + 10, 40, 18, 4); ctx.fill(); ctx.fillStyle = '#ffd24a'; rr(x + 3, y + 3, 40, 10, 4); ctx.fill(); }
}
function drawBuilding(p) {
  const w = (p.w || 2) * TILE, h = p.h || 1, x0 = p.c * TILE, yb = (p.r + h) * TILE, cx = x0 + w / 2, k = p.k;
  ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x0 + 4, yb - 6, w - 8, 10);
  const bays = (y0, n) => { for (let i = 0; i < n; i++) { const bx = x0 + w * (i + .5) / n; ctx.fillStyle = '#7a1d17'; rr(bx - 26, y0, 52, 40, 6); ctx.fill(); ctx.fillStyle = '#d93a2e'; rr(bx - 23, y0 + 3, 46, 34, 5); ctx.fill(); ctx.fillStyle = '#333'; ctx.fillRect(bx - 12, y0 + 8, 24, 14); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(bx - 9, y0 + 11, 18, 8);
    ctx.fillStyle = '#ff9f2a'; ctx.fillRect(bx - 15, yb + 6, 30, 30); ctx.strokeStyle = '#c85d00'; ctx.lineWidth = 2; ctx.strokeRect(bx - 15, yb + 6, 30, 30); ctx.fillStyle = '#e2521a'; ctx.beginPath(); ctx.moveTo(bx, yb + 11); ctx.lineTo(bx + 9, yb + 22); ctx.lineTo(bx + 4, yb + 22); ctx.lineTo(bx + 4, yb + 31); ctx.lineTo(bx - 4, yb + 31); ctx.lineTo(bx - 4, yb + 22); ctx.lineTo(bx - 9, yb + 22); ctx.fill(); } };
  const face = (fx, fy) => { ctx.fillStyle = '#f2c79a'; ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx, fy, 14, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.arc(fx, fy - 3, 14, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#222'; ctx.fillRect(fx - 6, fy - 1, 3, 4); ctx.fillRect(fx + 3, fy - 1, 3, 4); };
  if (k === 'lab' || k === 'daycare') {
    const lab = k === 'lab';
    ctx.fillStyle = lab ? '#6f757c' : '#7a3d12'; rr(x0, yb - 150, w, 150, 22); ctx.fill();
    ctx.fillStyle = lab ? '#d3d6db' : '#e88a35'; rr(x0 + 3, yb - 147, w - 6, 144, 20); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(x0 + 12, yb - 140, w - 24, 14, 7); ctx.fill();
    ctx.fillStyle = '#c9921a'; rr(x0 + 10, yb - 112, w - 20, 42, 12); ctx.fill(); ctx.fillStyle = '#ffc61a'; rr(x0 + 13, yb - 109, w - 26, 36, 10); ctx.fill();
    face(x0 + 36, yb - 91); txt(lab ? 'MORTY LABS' : 'DAY CARE', cx + 18, yb - 91, 24, '#e0262a', '#fff'); bays(yb - 56, Math.round(w / 140) + 1 > 3 ? 3 : 3);
  } else if (k === 'heal') {
    const n = 7;
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#e03a2a' : '#f4c20d'; ctx.fillRect(x0 + 6 + i * (w - 12) / n, yb - 70, (w - 12) / n + 1, 70); }
    ctx.fillStyle = '#7a1d17'; ctx.beginPath(); ctx.moveTo(x0, yb - 66); ctx.lineTo(cx, yb - 130); ctx.lineTo(x0 + w, yb - 66); ctx.closePath(); ctx.fill();
    for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#e03a2a' : '#f4c20d'; ctx.beginPath(); ctx.moveTo(x0 + 4 + i * (w - 8) / n, yb - 68); ctx.lineTo(x0 + 4 + (i + 1) * (w - 8) / n, yb - 68); ctx.lineTo(cx, yb - 126); ctx.closePath(); ctx.fill(); }
    ctx.fillStyle = '#fff6c0'; for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.arc(x0 + 4 + i * (w - 8) / 8, yb - 68, 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#7a1d17'; rr(cx - 22, yb - 52, 44, 52, 4); ctx.fill(); ctx.fillStyle = '#2b0d0a'; ctx.fillRect(cx - 17, yb - 47, 34, 47);
    ctx.fillStyle = '#2fe03a'; ctx.fillRect(cx - 3, yb - 40, 6, 20); ctx.fillRect(cx - 10, yb - 33, 20, 6);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#222'; ctx.lineWidth = 3; rr(cx - 36, yb - 152, 72, 22, 6); ctx.fill(); ctx.stroke(); txt('HEALING', cx, yb - 141, 13, '#1a6ad8');
  } else if (k === 'shop') {
    ctx.fillStyle = '#5a3b24'; ctx.fillRect(x0 + 6, yb - 70, 6, 70); ctx.fillRect(x0 + w - 12, yb - 70, 6, 70);
    ctx.fillStyle = '#8a5a34'; ctx.fillRect(x0, yb - 34, w, 34); ctx.fillStyle = '#a8764a'; ctx.fillRect(x0, yb - 38, w, 8);
    const n = 8; for (let i = 0; i < n; i++) { ctx.fillStyle = i % 2 ? '#fff3d6' : '#ff8a1f'; ctx.fillRect(x0 + i * w / n, yb - 74, w / n + 1, 26); }
    ctx.fillStyle = '#ff8a1f'; ctx.strokeStyle = '#8a3d00'; ctx.lineWidth = 3; rr(x0 - 4, yb - 112, w + 8, 34, 6); ctx.fill(); ctx.stroke(); txt('SALESMAN RICKS', cx, yb - 95, 16, '#fff', '#8a3d00');
  } else if (k === 'portal') {
    ctx.fillStyle = '#5a3b24'; ctx.fillRect(x0 + 8, yb - 70, 8, 70); ctx.fillRect(x0 + w - 16, yb - 70, 8, 70);
    ctx.fillStyle = '#14502a'; rr(x0, yb - 78, w, 54, 6); ctx.fill(); ctx.fillStyle = '#2e9a46'; rr(x0 + 3, yb - 75, w - 6, 48, 5); ctx.fill();
    ctx.strokeStyle = '#7cf24a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x0 + 26, yb - 51, 13, .3, 5.4); ctx.stroke(); txt('PORTAL', cx + 14, yb - 51, 20, '#fff', '#14502a');
    ctx.fillStyle = '#9dff5a'; ctx.beginPath(); ctx.ellipse(cx, yb - 100, 20, 26, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#18a03a'; ctx.beginPath(); ctx.ellipse(cx, yb - 100, 12, 17, 0, 0, 7); ctx.fill();
  } else if (k === 'signboard') {
    ctx.fillStyle = '#5a3b24'; ctx.fillRect(cx - 5, yb - 130, 10, 130);
    const S = [['FIGHT PIT', '#ff8a1f'], ['PORTAL', '#2e9a46'], ['SALESMAN RICKS', '#ff8a1f'], ['HEALING CENTER', '#3a8ef0'], ['MORTY LABS', '#ff8a1f'], ['SWAP STOP', '#8a4fd0']];
    S.forEach(([t, col], i) => { const sy = yb - 134 + i * 20; ctx.fillStyle = '#222'; rr(x0 - 6, sy, w + 12, 19, 4); ctx.fill(); ctx.fillStyle = col; rr(x0 - 4, sy + 2, w + 8, 15, 3); ctx.fill(); txt(t, cx, sy + 10, 10, '#fff', '#222'); });
  } else if (k === 'statue') {
    ctx.fillStyle = '#9aa0a8'; rr(cx - 22, yb - 30, 44, 30, 4); ctx.fill(); ctx.fillStyle = '#c4c9cf'; ctx.fillRect(cx - 22, yb - 30, 44, 8);
    ctx.fillStyle = '#c99a10'; ctx.beginPath(); ctx.ellipse(cx, yb - 52, 12, 22, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.ellipse(cx - 2, yb - 54, 9, 19, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(cx, yb - 80, 10, 0, 7); ctx.fill();
  } else if (k === 'hut') {
    ctx.fillStyle = '#6a7279'; rr(x0, yb - 90, w, 90, 6); ctx.fill(); ctx.fillStyle = '#aeb4ba'; rr(x0 + 3, yb - 87, w - 6, 84, 5); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 1; i < 12; i++) ctx.fillRect(x0 + i * w / 12, yb - 87, 3, 84);
    ctx.fillStyle = '#7a4cc0'; ctx.fillRect(x0 - 4, yb - 96, w + 8, 12); ctx.fillStyle = '#3b3f55'; ctx.fillRect(cx - 16, yb - 44, 32, 44);
  } else if (k === 'craft') {
    ctx.fillStyle = '#1d4f86'; rr(cx - 28, yb - 70, 56, 70, 8); ctx.fill(); ctx.fillStyle = '#2a6fb5'; rr(cx - 25, yb - 67, 50, 64, 6); ctx.fill();
    ctx.fillStyle = '#8ff'; ctx.beginPath(); ctx.arc(cx, yb - 36, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#0a0a2a'; ctx.beginPath(); ctx.arc(cx, yb - 36, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#222'; rr(cx - 26, yb - 92, 52, 20, 4); ctx.fill(); ctx.fillStyle = '#2fe03a'; rr(cx - 23, yb - 89, 46, 14, 3); ctx.fill(); txt('CRAFT', cx, yb - 82, 12, '#fff', '#0a4a14');
  } else if (k === 'rift') {
    ctx.fillStyle = '#3a1010'; rr(x0, yb - 90, w, 90, 8); ctx.fill(); ctx.fillStyle = '#7a1d17'; rr(x0 + 3, yb - 87, w - 6, 84, 6); ctx.fill();
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#111' : '#ffd21a'; ctx.beginPath(); ctx.moveTo(x0 + i * w / 8, yb - 60); ctx.lineTo(x0 + (i + 1) * w / 8, yb - 60); ctx.lineTo(x0 + (i + 1) * w / 8 - 8, yb - 44); ctx.lineTo(x0 + i * w / 8 - 8, yb - 44); ctx.fill(); }
    ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 20, yb - 86); ctx.lineTo(cx - 6, yb - 66); ctx.lineTo(cx - 14, yb - 50); ctx.moveTo(cx + 18, yb - 86); ctx.lineTo(cx + 8, yb - 70); ctx.lineTo(cx + 16, yb - 52); ctx.stroke();
  }
}
function drawPoi(p, x, y) {
  ctx.lineWidth = 3; ctx.strokeStyle = '#111';
  if (p.k === 'portal') {
    ctx.fillStyle = '#7ddc2a'; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#f2e44a'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 12, .3, 5.2); ctx.stroke();
  } else if (p.k === 'heal') {
    ctx.fillStyle = '#2fe03a'; const t = 10, L = 28;
    ctx.beginPath(); ctx.rect(x - t, y - L, 2 * t, 2 * L); ctx.rect(x - L, y - t, 2 * L, 2 * t); ctx.fill();
    ctx.strokeRect(x - t, y - L, 2 * t, 2 * L); ctx.strokeRect(x - L, y - t, 2 * L, 2 * t);
    ctx.fillRect(x - t + 1, y - t + 1, 2 * t - 2, 2 * t - 2);
  } else if (p.k === 'shop') {
    ctx.fillStyle = '#ffe82a'; ctx.beginPath(); ctx.moveTo(x - 28, y - 24); ctx.lineTo(x - 28, y + 22); ctx.lineTo(x + 28, y + 22); ctx.lineTo(x + 28, y - 24);
    ctx.lineTo(x + 14, y - 24); ctx.lineTo(x + 14, y + 8); ctx.lineTo(x - 14, y + 8); ctx.lineTo(x - 14, y - 24); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(x - 5, y - 30, 10, 26); ctx.strokeRect(x - 5, y - 30, 10, 26);
  } else if (p.k === 'lab') {
    ctx.fillStyle = '#ffd24a'; ctx.beginPath(); ctx.moveTo(x - 8, y - 26); ctx.lineTo(x + 8, y - 26); ctx.lineTo(x + 8, y - 8); ctx.lineTo(x + 24, y + 20); ctx.lineTo(x - 24, y + 20); ctx.lineTo(x - 8, y - 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x - 16, y + 2, 4, 4);
  }
}
function drawRickIcon(x, y) {
  ctx.fillStyle = '#f5c9a0'; ctx.strokeStyle = '#111'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, 20, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#6b4a2b'; ctx.beginPath(); ctx.arc(x, y - 4, 20, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#111'; ctx.fillRect(x - 8, y - 2, 3, 5); ctx.fillRect(x + 5, y - 2, 3, 5);
  ctx.beginPath(); ctx.arc(x, y + 6, 6, .2, Math.PI - .2); ctx.stroke();
}
function drawTall(c, r, x, y) {
  if (COL.pm) return drawTallPM(c, r, x, y);
  const ch = ROWS[r][c], P = COL;
  if (ch === 'S' || ch === '#') {
    ctx.fillStyle = P.solidD; ctx.fillRect(x, y - 16, TILE, 16 + TILE);
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x, y + TILE - 4, TILE, 4);
    ctx.fillStyle = P.solid; ctx.fillRect(x, y - 16, TILE, 14);
  } else if (ch === 'f') {
    const L = ROWS[r][c - 1] === 'f', Rr = ROWS[r][c + 1] === 'f', cy = y + TILE - 8;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fillRect(x, cy + 2, TILE, 5);
    ctx.fillStyle = P.fence; ctx.fillRect(L ? x : x + 6, cy - 14, (L ? 0 : 0) + TILE - (L ? 0 : 6) - (Rr ? 0 : 6), 4); ctx.fillRect(L ? x : x + 6, cy - 6, TILE - (L ? 0 : 6) - (Rr ? 0 : 6), 3);
    for (const px of [x + 5, x + TILE - 9]) { ctx.fillStyle = P.fence; ctx.fillRect(px, cy - 18, 5, 22); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(px + 3, cy - 18, 2, 22); }
  } else if (ch === 't' || ch === 'u') {
    ctx.fillStyle = P.trunk; ctx.fillRect(x + 16, y + 14, 8, 22);
    ctx.fillStyle = ch === 'u' ? P.tree2 : P.tree; ctx.beginPath(); ctx.arc(x + 20, y + 6, 18, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x + 14, y - 2, 6, 0, Math.PI * 2); ctx.fill();
  }
}
function drawNpc(x, y) {
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x, y, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a3a48'; ctx.fillRect(x - 9, y - 20, 18, 20);
  ctx.fillStyle = '#f2c9a0'; ctx.beginPath(); ctx.arc(x, y - 30, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8d8e0'; ctx.beginPath(); ctx.arc(x, y - 36, 9, Math.PI, 0); ctx.fill();
}

/* ---------- sprites ---------- */
function sheetImg(k) { if (!IMGS[k]) { IMGS[k] = new Image(); IMGS[k].src = WALKSHEETS[k].src; } return IMGS[k]; }
function iconImg(src) { if (!ICONS[src]) { ICONS[src] = new Image(); ICONS[src].src = src; } return ICONS[src]; }
const sheetOf = sp => WALKSPECIES[sp];
function shadow(x, y) { ctx.fillStyle = 'rgba(30,30,40,.32)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 14.5, 7.5, 0, 0, Math.PI * 2); ctx.fill(); }
// Draws one walking character from its sheet (key in WALKSHEETS).
function drawSheet(key, x, y, face, flip, walk) {
  shadow(x, y);
  const im = sheetImg(key), S = WALKSHEETS[key];
  if (!im.complete || !im.naturalWidth) return;
  const CW = S.cw, CH = S.ch, h = S.h || 66, w = h * CW / CH;
  const fr = walk ? Math.floor(performance.now() / 120) % 4 : 0, row = face === 'up' ? 0 : face === 'down' ? 1 : 2, dy = y - h + 6;
  if (face === 'side' && flip) { ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(im, fr * CW, row * CH, CW, CH, -w / 2, dy, w, h); ctx.restore(); }
  else ctx.drawImage(im, fr * CW, row * CH, CW, CH, x - w / 2, dy, w, h);
}
// Placeholder for a Morty without a sheet: its normal icon, hopping a little while walking.
function drawIcon(src, x, y, walk) {
  shadow(x, y);
  const im = iconImg(src);
  if (!im.complete || !im.naturalWidth) return;
  const h = 46, w = h * im.naturalWidth / im.naturalHeight, b = walk ? Math.abs(Math.sin(performance.now() / 110)) * 3 : 0;
  ctx.drawImage(im, x - w / 2, y - h + 6 - b, w, h);
}
function drawMortyChar(sp, x, y, face, flip, walk) {
  const k = sheetOf(sp);
  if (k && WALKSHEETS[k]) drawSheet(k, x, y, face, flip, walk);
  else if (SP[sp] && SP[sp].img) drawIcon(SP[sp].img, x, y, walk);
}

/* ---------- map loading ---------- */
const tileAt = (x, y) => { const c = Math.floor(x / TILE), r = Math.floor(y / TILE); return (r < 0 || c < 0 || r >= H || c >= W) ? '#' : ROWS[r][c]; };
const poiDoor = p => ({ x: (p.c + (p.w || 2) / 2) * TILE, y: (p.r + (p.h || 1)) * TILE + 10, hw: (p.w || 2) * TILE / 2 });
const spotPos = i => ({ x: (SPOTS[i][0] + .5) * TILE, y: (SPOTS[i][1] + 1) * TILE - 4 });
const wildIds = () => (cfg.wild && cfg.wild()) || [];
function blocked(x, y, fx, fy) {
  const ids = wildIds();
  for (let i = 0; i < SPOTS.length; i++) {
    if (!(ids[i] >= 0)) continue;
    const q = spotPos(i), nd = Math.hypot(x - q.x, y - q.y);
    if (nd < 15 && nd < Math.hypot(fx - q.x, fy - q.y)) return true;   // a wild Morty is an obstacle (but you can always walk away from it)
  }
  const hw = 9, hh = 6;
  for (const [px, py] of [[x - hw, y - hh], [x + hw, y - hh], [x - hw, y + hh], [x + hw, y + hh]]) if (SOLID.has(tileAt(px, py))) return true;
  return false;
}
function place(kind) {
  const m = WALKMAPS[curDim];
  if (kind === 'heal') {
    const p = POIS.find(q => q.k === 'heal'), d = poiDoor(p);
    player = { x: d.x, y: d.y + 22 };
  } else if (kind === 'portal' || !m.start.home) {
    const p = POIS.find(q => q.k === 'portal');
    player = { x: (p.c + (p.w || 2) / 2) * TILE, y: (p.r + (p.h || 1) + 1) * TILE - 4 };
  } else player = { x: (m.start.c + .5) * TILE, y: (m.start.r + 1) * TILE - 4 };
  facing = 'down'; flipSide = false; trail.length = 0; dust.length = 0; leadGap = 0;
  const vw = innerWidth / zoom, vh = innerHeight / zoom;
  camX = player.x - vw / 2; camY = player.y - vh / 2 - 20;
}
function loadDim(d, kind) {
  const m = WALKMAPS[d];
  curDim = d; ROWS = m.rows; POIS = m.pois; COL = m.pal; DECOR = m.decor || []; SPOTS = m.spots; W = ROWS[0].length; H = ROWS.length;
  NPC = { x: (m.npc.c + .5) * TILE, y: (m.npc.r + 1) * TILE - 4, lines: m.npc.lines };
  born.length = 0; lastId.length = 0; closeDlg();
  place(kind);
  fadeEl.style.transition = 'none'; fadeEl.style.opacity = 1; void fadeEl.offsetWidth; fadeEl.style.transition = 'opacity .35s'; fadeEl.style.opacity = 0;
}
function setTeam(list) {
  FOLLOWERS = list.slice(0, 5).map(sp => ({ sp }));
  fStates = FOLLOWERS.map(() => ({ x: 0, y: 0, face: 'down', flip: false, walk: false, init: false }));
}

/* ---------- interaction ---------- */
function nearTarget() {
  if (paused) return null;
  let best = null, bd = 1e9;
  const cand = (d, t) => { if (d < bd) { bd = d; best = t; } };
  const ids = wildIds();
  for (let i = 0; i < SPOTS.length; i++) { if (!(ids[i] >= 0)) continue; const q = spotPos(i), d = Math.hypot(player.x - q.x, player.y - q.y); if (d < 54) cand(d, { kind: 'wild', i }); }
  if (NPC) { const d = Math.hypot(player.x - NPC.x, player.y - NPC.y); if (d < 58) cand(d, { kind: 'npc' }); }
  for (const p of POIS) {
    if (p.plate) { const d = Math.hypot(player.x - (p.c + .5) * TILE, player.y - (p.r + .5) * TILE - 10); if (d < 46) cand(d, { kind: 'poi', k: p.k }); continue; }
    const q = poiDoor(p), d = Math.hypot(player.x - q.x, player.y - q.y);
    if (facing === 'up' && player.y > q.y - 10 && Math.abs(player.x - q.x) < Math.max(50, q.hw) && d < 66) cand(d, { kind: 'poi', k: p.k });
  }
  return best;
}
function openDlg(lines) { dlg = { lines, idx: 0, full: lines[0], typing: 0 }; $('wdname').textContent = 'Salesman Rick'; dlgEl.style.display = 'block'; }
function closeDlg() { dlg = null; if (dlgEl) dlgEl.style.display = 'none'; }
function releaseKeys() { for (const k in held) held[k] = false; setPad(null); }
function pressA() {
  if (!active || paused) return;
  if (dlg) {
    if (dlg.typing < dlg.full.length) { dlg.typing = dlg.full.length; return; }
    if (dlg.idx < dlg.lines.length - 1) { dlg.idx++; dlg.full = dlg.lines[dlg.idx]; dlg.typing = 0; return; }
    closeDlg(); releaseKeys(); cfg.onPoi && cfg.onPoi('shop'); return;   // after his last line Salesman Rick opens the shop
  }
  const t = nearTarget(); if (!t) return;
  if (t.kind === 'npc') { releaseKeys(); openDlg(NPC.lines); return; }
  releaseKeys();
  if (t.kind === 'wild') cfg.onWild && cfg.onWild(t.i); else cfg.onPoi && cfg.onPoi(t.k);
}

/* ---------- input ---------- */
const keyMap = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
function setPad(d) {
  for (const k of ['up', 'down', 'left', 'right']) held[k] = (k === d);
  if (d) lastAxis = (d === 'left' || d === 'right') ? 'x' : 'y';
  if (padEl) padEl.querySelectorAll('[data-d]').forEach(b => b.classList.toggle('on', b.dataset.d === d));
}
function padUpdate(e) {
  const r = padEl.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
  if (Math.hypot(dx, dy) < 14) return setPad(null);
  if (Math.abs(dx) > Math.abs(dy)) setPad(dx < 0 ? 'left' : 'right'); else setPad(dy < 0 ? 'up' : 'down');
}
function bindInput() {
  addEventListener('keydown', e => {
    if (!active || paused || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const d = keyMap[e.key] || keyMap[(e.key || '').toLowerCase()];
    if (d) { held[d] = true; lastAxis = (d === 'left' || d === 'right') ? 'x' : 'y'; e.preventDefault(); }
    if (e.key === 'Enter' || e.key === ' ') { if (!e.repeat) pressA(); e.preventDefault(); }
    if (e.key === 'Shift') held.run = true;
  });
  addEventListener('keyup', e => { const d = keyMap[e.key] || keyMap[(e.key || '').toLowerCase()]; if (d) held[d] = false; if (e.key === 'Shift') held.run = false; });
  addEventListener('blur', releaseKeys);
  let ptr = null;
  padEl.addEventListener('pointerdown', e => { e.preventDefault(); ptr = e.pointerId; padEl.setPointerCapture(e.pointerId); padUpdate(e); });
  padEl.addEventListener('pointermove', e => { if (e.pointerId === ptr) { e.preventDefault(); padUpdate(e); } });
  const end = e => { if (e.pointerId === ptr) { ptr = null; setPad(null); } };
  padEl.addEventListener('pointerup', end); padEl.addEventListener('pointercancel', end);
  abtn.addEventListener('pointerdown', e => { e.preventDefault(); if (dlg || nearTarget()) pressA(); else held.run = true; });
  const rel = e => { e.preventDefault(); held.run = false; };
  abtn.addEventListener('pointerup', rel); abtn.addEventListener('pointercancel', rel); abtn.addEventListener('pointerleave', rel);
  addEventListener('resize', () => { if (active) resize(); });
}
function resize() {
  DPR = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * DPR; cv.height = innerHeight * DPR;
  zoom = Math.max(0.6, Math.min(2.2, innerWidth / (9 * TILE)));
}

/* ---------- main loop ---------- */
function frame(now) {
  if (!active) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!trail.length) trail.push({ x: player.x, y: player.y, face: facing, flip: flipSide });
  walkingNow = false;
  if (!dlg && !paused) {
    let dx = (held.right ? 1 : 0) - (held.left ? 1 : 0), dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
    if (dx && dy) { if (lastAxis === 'x') dy = 0; else dx = 0; }
    if (dy) facing = dy < 0 ? 'up' : 'down'; else if (dx) { facing = 'side'; flipSide = dx > 0; }
    const sp = SPEED * (held.run ? 1.7 : 1), mx = dx * sp * dt, my = dy * sp * dt;
    if (mx && !blocked(player.x + mx, player.y, player.x, player.y)) player.x += mx;
    if (my && !blocked(player.x, player.y + my, player.x, player.y)) player.y += my;
    walkingNow = Math.hypot(dx, dy) * sp * dt > 0;
    const l = trail[trail.length - 1];
    if (Math.hypot(player.x - l.x, player.y - l.y) >= 3) { trail.push({ x: player.x, y: player.y, face: facing, flip: flipSide }); if (trail.length > 2000) trail.splice(0, trail.length - 2000); }
  }
  if (held.run && walkingNow) {
    dustT -= dt;
    if (dustT <= 0) {
      dustT = 0.045;
      const bx = facing === 'side' ? (flipSide ? -1 : 1) : 0, by = facing === 'up' ? 1 : facing === 'down' ? -1 : 0;
      for (let n = 0; n < 2; n++) dust.push({ x: player.x + bx * (3 + Math.random() * 4) + (Math.random() - .5) * 6, y: player.y - 2 + by * (2 + Math.random() * 3), vx: bx * (6 + Math.random() * 8), vy: by * 4 + (Math.random() - .5) * 4, r: 4 + Math.random() * 3, life: .3 + Math.random() * .1, age: 0 });
    }
  }
  const leadTarget = held.run && walkingNow ? 24 : 0;
  leadGap += (leadTarget - leadGap) * Math.min(1, dt * (leadTarget ? 5 : 10));
  for (let i = 0; i < FOLLOWERS.length; i++) {
    const f = fStates[i];
    let need = FOLLOW_GAP * 3 + i * MORTY_GAP + leadGap, px = player.x, py = player.y, k = trail.length - 1, tx2 = px, ty2 = py, sm = trail[Math.max(0, k)];
    while (k >= 0) {
      const q = trail[k], seg = Math.hypot(px - q.x, py - q.y);
      if (seg >= need) { const t = seg ? need / seg : 0; tx2 = px + (q.x - px) * t; ty2 = py + (q.y - py) * t; sm = q; need = 0; break; }
      need -= seg; px = q.x; py = q.y; sm = q; k--;
    }
    if (need > 0) { tx2 = px; ty2 = py; }
    const moved = f.init ? Math.hypot(tx2 - f.x, ty2 - f.y) : 0;
    if (moved > 0.05) f.hold = 0.14;
    f.hold = Math.max(0, (f.hold || 0) - dt); f.walk = f.hold > 0;
    f.x = tx2; f.y = ty2; f.face = sm.face; f.flip = sm.flip; f.init = true;
  }
  const vw = innerWidth / zoom, vh = innerHeight / zoom, worldW = W * TILE, worldH = H * TILE;
  camX += (player.x - vw / 2 - camX) * Math.min(1, dt * 10); camY += (player.y - vh / 2 - 20 - camY) * Math.min(1, dt * 10);
  camX = Math.max(0, Math.min(worldW - vw, camX)); camY = Math.max(0, Math.min(worldH - vh, camY));
  ctx.setTransform(DPR * zoom, 0, 0, DPR * zoom, -camX * DPR * zoom, -camY * DPR * zoom);
  ctx.fillStyle = COL.void; ctx.fillRect(camX, camY, vw, vh);
  const c0 = Math.max(0, Math.floor(camX / TILE) - 1), c1 = Math.min(W - 1, Math.ceil((camX + vw) / TILE) + 1);
  const r0 = Math.max(0, Math.floor(camY / TILE) - 2), r1 = Math.min(H - 1, Math.ceil((camY + vh) / TILE) + 1);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) drawGround(c, r, c * TILE, r * TILE);
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i]; d.age += dt;
    if (d.age > d.life) { dust.splice(i, 1); continue; }
    const k = d.age / d.life;
    ctx.globalAlpha = (1 - k) * .6; ctx.fillStyle = '#d9d3c1';
    ctx.beginPath(); ctx.arc(d.x + (d.vx || 0) * d.age * (1 - k * .5), d.y + (d.vy || 0) * d.age * (1 - k * .5) - k * 6, d.r * (0.7 + k * 1.5), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const items = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const ch = ROWS[r][c];
    if (ch === '#' || ch === 't' || ch === 'u' || ch === 'S' || ch === 'f') items.push({ y: (r + 1) * TILE, draw: () => drawTall(c, r, c * TILE, r * TILE) });
  }
  for (const p of POIS) {
    if (p.plate) { if (p.r >= r0 && p.r <= r1) drawRickIcon((p.c + .5) * TILE, (p.r + .5) * TILE); continue; }
    if (p.r < r0 || p.r > r1 + 1) continue;
    const q = p.k === 'storage' ? { ...p, k: 'daycare' } : p;   // the first map draws Storage as the Day Care building
    if (COL.pm) { items.push({ y: (p.r + (p.h || 1)) * TILE, draw: () => drawBuilding(q) }); continue; }
    const wide = p.w === 2;
    items.push({ y: (p.r + 1) * TILE, draw: () => { ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.fillRect(p.c * TILE + 2, p.r * TILE + 18, TILE * (wide ? 2 : 1) - 4, 22); drawPoi(p, (p.c + (wide ? 1 : .5)) * TILE, p.r * TILE - 4); } });
  }
  if (COL.pm) for (const d of DECOR) {
    if (d.r < r0 - 1 || d.r > r1 + 1) continue;
    items.push({ y: d.k === 'shirt' ? -1 : (d.r + 1) * TILE, draw: () => drawDecor(d, d.c * TILE, d.r * TILE) });
  }
  items.push({ y: player.y, draw: () => drawSheet('rick', player.x, player.y, facing, flipSide, walkingNow) });
  for (let i = 0; i < FOLLOWERS.length; i++) { const f = fStates[i], F = FOLLOWERS[i]; items.push({ y: f.y, draw: () => drawMortyChar(F.sp, f.x, f.y, f.face, f.flip, f.walk) }); }
  if (NPC) items.push({ y: NPC.y, draw: () => drawNpc(NPC.x, NPC.y) });
  const ids = wildIds();
  for (let i = 0; i < SPOTS.length; i++) {
    const id = ids[i]; if (lastId[i] !== id) { lastId[i] = id; born[i] = now; }
    if (!(id >= 0)) continue;
    const q = spotPos(i), s = Math.min(1, (now - born[i]) / 400), bob = Math.sin(now / 350 + i * 1.7) * 1.2;
    items.push({ y: q.y, draw: () => { ctx.save(); ctx.translate(q.x, q.y); ctx.scale(s, s); ctx.translate(-q.x, -q.y - bob); drawMortyChar(id, q.x, q.y, 'down', false, false); ctx.restore(); } });
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) it.draw();
  abtn.style.boxShadow = (!dlg && nearTarget()) ? '0 0 0 4px #fff' : 'none';
  if (dlg) {
    if (dlg.typing < dlg.full.length) dlg.typing = Math.min(dlg.full.length, dlg.typing + dt * 40);
    $('wdtext').textContent = dlg.full.slice(0, Math.floor(dlg.typing));
  }
  raf = requestAnimationFrame(frame);
}

/* ---------- DOM ---------- */
function build() {
  const st = document.createElement('style');
  st.textContent = `#walk{position:fixed;inset:0;z-index:5;background:#000;overflow:hidden;display:none;touch-action:none;overscroll-behavior:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#walk canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
#walk .wpad{position:absolute;left:18px;bottom:calc(18px + env(safe-area-inset-bottom,0px));width:150px;height:150px;touch-action:none}
#walk .wpad div,#walk .wa{position:absolute;border-radius:14px;background:rgba(255,255,255,.22);color:#fff;font:26px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;touch-action:none;-webkit-tap-highlight-color:transparent}
#walk .wpad div.on,#walk .wa:active{background:rgba(255,255,255,.45)}
#walk .wu{left:50px;top:0;width:50px;height:50px}#walk .wd{left:50px;bottom:0;width:50px;height:50px}#walk .wl{left:0;top:50px;width:50px;height:50px}#walk .wr{right:0;top:50px;width:50px;height:50px}
#walk .wa{right:22px;bottom:calc(40px + env(safe-area-inset-bottom,0px));width:78px;height:78px;border-radius:50%;background:rgba(255,210,60,.55);font-weight:700}
#walk .wdlg{position:absolute;left:50%;top:calc(104px + env(safe-area-inset-top,0px));transform:translateX(-50%);width:min(92vw,560px);box-sizing:border-box;background:rgba(15,22,34,.94);color:#fff;border:3px solid #f2c230;border-radius:14px;padding:12px 16px;display:none;min-height:72px;font:16px/1.4 Fredoka,system-ui,sans-serif;line-height:1.4}
#walk .wdlg b{color:#f2c230;display:block;margin-bottom:4px}
#walk .wfade{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none}
.walkui{position:fixed;inset:0;z-index:6;pointer-events:none;line-height:normal}
.walkui .dvo{pointer-events:auto}.walkui .toast{bottom:auto;top:calc(110px + env(safe-area-inset-top,0px))}`;
  document.head.appendChild(st);
  root = document.createElement('div'); root.id = 'walk';
  root.innerHTML = `<canvas id="wcv"></canvas><div class="wpad" id="wpad"><div class="wu" data-d="up">▲</div><div class="wd" data-d="down">▼</div><div class="wl" data-d="left">◀</div><div class="wr" data-d="right">▶</div></div><div class="wa" id="wa">A</div><div class="wdlg" id="wdlg"><b id="wdname"></b><span id="wdtext"></span></div><div class="wfade" id="wfade"></div>`;
  document.body.appendChild(root);
  cv = $('wcv'); ctx = cv.getContext('2d'); dlgEl = $('wdlg'); fadeEl = $('wfade'); abtn = $('wa'); padEl = $('wpad');
  bindInput();
}

/* ---------- public ---------- */
return {
  init(c) { cfg = c || {}; if (!root) build(); },
  show(o) {
    if (!root) build();
    paused = !!o.paused; if (paused) releaseKeys();
    root.style.display = 'block';
    const wasActive = active; active = true; resize();
    if (curDim !== o.dim) loadDim(o.dim, pending || (WALKMAPS[o.dim].start.home && curDim < 0 ? 'start' : 'portal'));
    else if (pending) { place(pending); closeDlg(); }
    pending = null;
    setTeam(o.team());
    if (!wasActive) { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }
  },
  hide() { active = false; cancelAnimationFrame(raf); if (root) { root.style.display = 'none'; releaseKeys(); closeDlg(); } },
  arrive(kind) { pending = kind; },
  reset() { curDim = -1; pending = null; },
  // for tests
  _state: () => ({ x: player.x, y: player.y, facing, dim: curDim, near: nearTarget(), dlg: !!dlg, active, W, H, camX, camY, zoom }),
  _teleport: (x, y) => { player.x = x; player.y = y; trail.length = 0; },
  _press: pressA,
  _key: (k, v) => { held[k] = v; }
};
})();
