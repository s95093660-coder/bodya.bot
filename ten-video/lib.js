// Общие функции рисования (из ice-room-video/scene.html): утилиты, герой, частицы, камера

// «30 дней в ледяной комнате» — 85 с, 9:16, плоский 2D-мульт. render(t) рисует кадр в момент t (сек).
const W = 720, H = 1280, LW = 6, INK = '#1d1612';
const cv = document.getElementById("c"); let ctx = cv.getContext("2d");
const FONT = '"DejaVu Sans", "Liberation Sans", sans-serif';

// ---------- утилиты ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => ease((t - a) / (b - a));
const R = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
function mixC(c1, c2, k) {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const a = p(c1), b = p(c2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], clamp(k))).toString(16).padStart(2, '0')).join('');
}
function ol(fill, lw = LW) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function ell(x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); }
function line(pts, w, col) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
function thick(pts, w, col) { line(pts, w + LW * 2, INK); line(pts, w, col); }
function text(s, x, y, size, fill = '#fff', stroke = INK, align = 'center', sw = 0) {
  ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = sw || size * 0.22; ctx.strokeStyle = stroke; ctx.strokeText(s, x, y);
  ctx.fillStyle = fill; ctx.fillText(s, x, y);
}

// ---------- комната ----------
const ROOM = { therm: [360, 400], ac: [580, 200], win: [125, 430], door: [620, 790], bench: [110, 520, 860], cal: [130, 680] };

function drawRoom(t, st) {
  const fr = st.frost;
  // стены — доски
  const wall = mixC('#d08b4c', '#8fa7c0', fr * 0.55);
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, 1040);
  for (let i = 0; i < 18; i++) {
    const y = i * 62;
    ctx.fillStyle = mixC(i % 2 ? '#c7803f' : '#d69655', '#8ea6bf', fr * 0.55);
    ctx.fillRect(0, y, W, 62);
    line([0, y, W, y], 4, 'rgba(60,30,10,0.55)');
    const off = (i * 197) % 260;
    for (let x = off; x < W; x += 260) { line([x, y, x, y + 62], 3, 'rgba(60,30,10,0.4)'); ctx.fillStyle = 'rgba(50,25,10,.6)'; ctx.fillRect(x + 8, y + 10, 5, 5); ctx.fillRect(x + 8, y + 46, 5, 5); }
    // сучки
    if (R(i * 7) > 0.5) { ell(R(i) * W, y + 31, 9, 5); ctx.fillStyle = 'rgba(90,45,15,.35)'; ctx.fill(); }
  }
  // пол
  ctx.fillStyle = mixC('#8c5630', '#6f8399', fr * 0.5); ctx.fillRect(0, 1040, W, 240);
  for (let i = 0; i < 6; i++) line([0, 1040 + i * 45, W, 1040 + i * 45], 4, 'rgba(40,20,5,.5)');
  line([0, 1040, W, 1040], 8, INK);
  // снег/лёд на полу
  if (fr > 0.35) { ctx.fillStyle = 'rgba(235,245,255,.85)'; ctx.beginPath(); ctx.moveTo(0, 1280); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 1280 - (fr - .35) * 260 * (0.6 + 0.4 * Math.sin(x * .05))); ctx.lineTo(W, 1280); ctx.fill(); }

  drawWindow(t, st);
  drawDoor(t, st);
  drawCalendar(st);
  drawThermo(t, st.temp, st);
  drawAC(t, st);
  // скамья
  const [bx1, bx2, by] = ROOM.bench;
  rr(bx1 + 20, by + 20, 30, 160, 6); ol('#7a4422');
  rr(bx2 - 50, by + 20, 30, 160, 6); ol('#7a4422');
  rr(bx1, by, bx2 - bx1, 34, 8); ol(mixC('#a2602c', '#8796a8', fr * .4));
  line([bx1 + 10, by + 17, bx2 - 10, by + 17], 3, 'rgba(50,25,5,.5)');
  if (fr > 0.3) { rr(bx1 - 2, by - 8, bx2 - bx1 + 4, 14, 7); ol('#eef6ff', 4); }
}

function drawWindow(t, st) {
  const [cx, cy] = ROOM.win, w = 170, h = 200;
  ctx.save(); rr(cx - w / 2, cy - h / 2, w, h, 6); ctx.clip();
  const night = st.night || 0;
  const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  g.addColorStop(0, mixC('#9fd3f5', '#0b1a3a', night)); g.addColorStop(1, mixC('#e6f4ff', '#20365e', night));
  ctx.fillStyle = g; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  // сугробы и ёлки
  ctx.fillStyle = mixC('#ffffff', '#8aa0c8', night); ctx.beginPath(); ctx.moveTo(cx - w, cy + h / 2); ctx.quadraticCurveTo(cx - 30, cy + 20, cx + w, cy + 60); ctx.lineTo(cx + w, cy + h); ctx.fill();
  for (let i = 0; i < 3; i++) { const x = cx - 60 + i * 55, y = cy + 40 - i * 8; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.lineTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.closePath(); ctx.fillStyle = mixC('#2f6b4f', '#132a35', night); ctx.fill(); }
  snow(t, 25, cx - w / 2, cy - h / 2, w, h, 40, 3);
  // запотевание
  const fog = st.fog ?? st.frost * 0.6;
  ctx.fillStyle = `rgba(225,238,250,${0.15 + fog * 0.75})`; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  if (st.windowDraw) st.windowDraw(cx, cy);
  ctx.restore();
  // рама
  rr(cx - w / 2, cy - h / 2, w, h, 6); ctx.lineWidth = 16; ctx.strokeStyle = '#6b3a18'; ctx.stroke(); ol(null, LW);
  line([cx, cy - h / 2, cx, cy + h / 2], 10, '#6b3a18'); line([cx - w / 2, cy, cx + w / 2, cy], 10, '#6b3a18');
  rr(cx - w / 2 - 14, cy + h / 2, w + 28, 16, 4); ol('#7d4520');
  if (st.frost > 0.1) frostCorners(cx - w / 2, cy - h / 2, w, h, st.frost, 11);
}

function drawDoor(t, st) {
  const [cx, cy] = ROOM.door, w = 170, h = 500, open = st.doorOpen || 0;
  rr(cx - w / 2 - 10, cy - h / 2 - 10, w + 20, h + 10, 6); ol('#5a3016');
  ctx.fillStyle = '#1b2633'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  if (open > 0) { ctx.fillStyle = 'rgba(200,225,255,.9)'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h); snow(t, 20, cx - w / 2, cy - h / 2, w, h, 60, 4); }
  const dw = w * (1 - open * 0.8);
  rr(cx - w / 2, cy - h / 2, dw, h, 4); ol(mixC('#9a5a2a', '#7f93a8', st.frost * .5));
  for (let i = 1; i < 4; i++) line([cx - w / 2 + dw * i / 4, cy - h / 2 + 8, cx - w / 2 + dw * i / 4, cy + h / 2 - 8], 4, 'rgba(50,25,5,.5)');
  if (open < .5) { ell(cx - w / 2 + dw - 28, cy + 10, 12, 12); ol('#d9b23c'); line([cx - w / 2 + dw - 28, cy + 10, cx - w / 2 + dw - 58, cy + 10], 10, INK); line([cx - w / 2 + dw - 28, cy + 10, cx - w / 2 + dw - 58, cy + 10], 5, '#d9b23c'); }
  if (st.frost > .2) frostCorners(cx - w / 2, cy - h / 2, dw, h, st.frost, 23);
}

function drawCalendar(st) {
  const [cx, cy] = ROOM.cal, w = 130, h = 140, n = st.crossed || 0;
  rr(cx - w / 2, cy - h / 2, w, h, 6); ol('#fbf6ea', 5);
  ctx.save(); rr(cx - w / 2, cy - h / 2, w, 30, [6, 6, 0, 0]); ctx.fillStyle = '#d9473b'; ctx.fill(); ctx.restore();
  rr(cx - w / 2, cy - h / 2, w, h, 6); ol(null, 5);
  for (let i = 0; i < 30; i++) {
    const c = i % 6, r = Math.floor(i / 6), x = cx - w / 2 + 10 + c * 18.5, y = cy - h / 2 + 40 + r * 19.5;
    ctx.strokeStyle = 'rgba(30,20,10,.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(x, y, 16, 16);
    if (i < n) { line([x + 2, y + 2, x + 14, y + 14], 3, '#c8231a'); line([x + 14, y + 2, x + 2, y + 14], 3, '#c8231a'); }
  }
  ell(cx - 30, cy - h / 2, 5, 5); ol('#444', 3); ell(cx + 30, cy - h / 2, 5, 5); ol('#444', 3);
}

function drawThermo(t, v, st, glassFrost = 0, crack = 0) {
  const [cx, cy] = ROOM.therm, r = 92;
  ell(cx, cy + 6, r + 16, r + 16); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
  ell(cx, cy, r + 14, r + 14); ol('#c9a14a');
  ell(cx, cy, r, r); ol('#fffdf6', 5);
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25; // диапазон 270°
  // цветная шкала
  for (let i = 0; i < 40; i++) {
    const a = lerp(a1, a0, i / 40), b = lerp(a1, a0, (i + 1) / 40);
    ctx.beginPath(); ctx.arc(cx, cy, r - 14, a, b, true); ctx.lineWidth = 10; ctx.strokeStyle = mixC('#2b7de0', '#e03a2b', i / 40); ctx.stroke();
  }
  for (let i = 0; i <= 12; i++) {
    const a = lerp(a0, a1, i / 12), r1 = r - 22, r2 = i % 3 ? r - 30 : r - 38;
    line([cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2], i % 3 ? 2 : 4, INK);
  }
  const labels = ['-60', '-20', '+20', '+60'];
  labels.forEach((s, i) => { const a = lerp(a0, a1, i / 3); text(s, cx + Math.cos(a) * (r - 55), cy + Math.sin(a) * (r - 55), 13, INK, 'rgba(0,0,0,0)', 'center', 0.01); });
  const a = lerp(a0, a1, clamp(v, -0.02, 1)) + Math.sin(t * 40) * 0.01 * (st.wobble || 0);
  line([cx - Math.cos(a) * 14, cy - Math.sin(a) * 14, cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20)], 6, '#d5261b');
  ell(cx, cy, 11, 11); ol('#d5261b', 4);
  const gf = Math.max(glassFrost, st.frost * 0.25);
  if (gf > 0) { ctx.save(); ell(cx, cy, r, r); ctx.clip(); ctx.fillStyle = `rgba(230,242,255,${gf * 0.85})`; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); frostCorners(cx - r, cy - r, 2 * r, 2 * r, gf, 5); ctx.restore(); }
  if (crack > 0) {
    ctx.save(); ell(cx, cy, r, r); ctx.clip();
    for (let k = 0; k < 7; k++) {
      let x = cx + 20, y = cy - 30, ang = k * 0.9 + 0.3; const pts = [x, y];
      for (let s = 0; s < 6 * crack; s++) { ang += (R(k * 10 + s) - .5) * 1.1; x += Math.cos(ang) * 22; y += Math.sin(ang) * 22; pts.push(x, y); }
      line(pts, 3.5, '#1d2a3a'); line(pts, 1.5, '#ffffff');
    }
    ctx.restore();
  }
  // блик
  ctx.beginPath(); ctx.arc(cx, cy, r - 8, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
}

function drawAC(t, st) {
  const [cx, cy] = ROOM.ac, w = 230, h = 110;
  rr(cx - w / 2, cy - h / 2, w, h, 18); ol(mixC('#eef1f4', '#dbe8f5', st.frost));
  rr(cx - w / 2 + 14, cy + h / 2 - 32, w - 28, 22, 8); ol('#4b5866', 4);
  for (let i = 0; i < 6; i++) line([cx - w / 2 + 26, cy + h / 2 - 28 + i * 3.4, cx + w / 2 - 26, cy + h / 2 - 28 + i * 3.4], 1.5, '#9fb2c4');
  ell(cx + 80, cy - 25, 6, 6); ctx.fillStyle = Math.sin(t * 6) > 0 ? '#39d0ff' : '#1a7fa8'; ctx.fill();
  text('❄', cx - 85, cy - 20, 22, '#39a7e8', 'rgba(0,0,0,0)', 'center', 0.01);
  if (st.frost > 0.2) { // сосульки под кондиционером
    for (let i = 0; i < 8; i++) { const x = cx - w / 2 + 20 + i * 27, L = (10 + R(i) * 30) * (st.frost); ctx.beginPath(); ctx.moveTo(x - 7, cy + h / 2 - 2); ctx.lineTo(x, cy + h / 2 + L); ctx.lineTo(x + 7, cy + h / 2 - 2); ctx.closePath(); ol('#d8f0ff', 3); }
  }
}
const VENT = () => [ROOM.ac[0], ROOM.ac[1] + 45];

function frostCorners(x, y, w, h, f, seed) {
  ctx.save(); ctx.fillStyle = 'rgba(240,250,255,0.92)'; ctx.strokeStyle = 'rgba(150,200,240,.9)'; ctx.lineWidth = 2;
  const corners = [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]];
  corners.forEach(([cx, cy, sx, sy], k) => {
    const s = Math.min(w, h) * 0.55 * f; ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2, rr2 = s * (0.55 + 0.45 * R(seed + k * 13 + i)); ctx.lineTo(cx + sx * Math.cos(a) * rr2, cy + sy * Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  });
  ctx.restore();
}

// края кадра в инее
function screenFrost(f, seed = 3) {
  if (f <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, 'rgba(200,230,255,0)'); g.addColorStop(1, `rgba(220,240,255,${0.65 * f})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(245,252,255,.95)'; ctx.strokeStyle = 'rgba(130,190,235,1)'; ctx.lineWidth = 3;
  const edge = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); ctx.stroke(); };
  const n = 24; let top = [0, 0], bot = [0, H], lef = [0, 0], rig = [W, 0];
  for (let i = 0; i <= n; i++) {
    const k = i / n, d = (12 + 60 * R(seed + i) * (i % 2 ? 0.5 : 1)) * f;
    top.push(k * W, d); bot.push(k * W, H - d);
  }
  top.push(W, 0); bot.push(W, H);
  for (let i = 0; i <= n * 1.6; i++) { const k = i / (n * 1.6), d = (12 + 55 * R(seed + 50 + i) * (i % 2 ? 0.5 : 1)) * f; lef.push(d, k * H); rig.push(W - d, k * H); }
  lef.push(0, H); rig.push(W, H);
  [top, bot, lef, rig].forEach(edge);
  ctx.restore();
}

// ---------- частицы ----------
function snow(t, n, x, y, w, h, speed, size, seed = 1) {
  ctx.fillStyle = '#fff';
  for (let i = 0; i < n; i++) {
    const px = x + ((R(i + seed) * w + Math.sin(t * 1.3 + i) * 12) % w + w) % w;
    const py = y + ((R(i * 3 + seed) * h + t * speed * (0.6 + R(i * 5) * 0.8)) % h);
    ell(px, py, size * (0.6 + R(i * 9) * 0.6), size * (0.6 + R(i * 9) * 0.6)); ctx.fill();
  }
}
function puffs(t, x, y, opts) {
  const { n = 10, life = 2, vx = 0, vy = 40, spread = 30, size = 26, alpha = 0.7, seed = 0, rate = 1, grow = 2.2 } = opts;
  for (let i = 0; i < n; i++) {
    const ph = ((t * rate / life) + R(i + seed)) % 1, age = ph;
    const px = x + (R(i * 3 + seed) - .5) * spread + vx * age * life + Math.sin(t * 2 + i) * 8;
    const py = y + vy * age * life;
    const s = size * (0.5 + age * grow);
    ell(px, py, s, s * 0.8); ctx.fillStyle = `rgba(235,246,255,${alpha * Math.sin(Math.PI * age)})`; ctx.fill();
  }
}
function breath(t, x, y, on, seed = 0) {
  if (on <= 0) return;
  for (let i = 0; i < 4; i++) {
    const ph = (t * 0.7 + i / 4) % 1; const k = ph;
    ell(x + 10 + k * 60, y - k * 40 + Math.sin(t * 3 + i) * 4, 10 + k * 26, 8 + k * 18);
    ctx.fillStyle = `rgba(240,248,255,${on * 0.8 * Math.sin(Math.PI * k)})`; ctx.fill();
  }
}

// ---------- герой ----------
// x,y — точка таза; p — позы. Возвращает координаты лица.
function hero(t, x, y, p = {}) {
  const s = p.s || 1, sit = p.pose !== 'stand';
  const sh = (p.shiver || 0) * Math.sin(t * 70) * 3;
  ctx.save(); ctx.translate(x + sh, y); ctx.rotate(p.rot || 0); ctx.scale(s, s);
  const blue = p.blue || 0, skin = mixC('#f3c49c', '#bcd9f2', blue), hood = '#e3962a', hoodD = '#b9701a';
  // ноги
  const legL = sit ? 150 : 200;
  [-1, 1].forEach(k => {
    const crossed = p.cross && k === 1;
    const fx = crossed ? -40 : k * 34, fy = crossed ? legL - 20 : legL;
    thick([k * 30, 0, (k * 30 + fx) / 2, fy * 0.5, fx, fy], 46, '#8e959c');
    ell(fx + k * 10, fy + 14, 34, 18); ol('#2a2a33');
  });
  // анимация тела: наклон корпуса, дыхание, подпрыгивание
  ctx.rotate(p.lean || 0);
  const br = Math.sin(t * 2.6 + (p.seed || 0)) * 2.2 + (p.bob || 0);
  ctx.translate(0, -br); ctx.scale(1, 1 + Math.sin(t * 2.6 + (p.seed || 0)) * 0.008);
  // торс
  ctx.beginPath(); ctx.moveTo(-78, 10); ctx.lineTo(78, 10); ctx.lineTo(70, -150); ctx.quadraticCurveTo(0, -185, -70, -150); ctx.closePath(); ol(hood);
  rr(-48, -72, 96, 48, 14); ol(hoodD, 4);
  line([-14, -160, -18, -110], 4, '#f7f1e6'); line([14, -160, 18, -110], 4, '#f7f1e6');
  const L = p.hands || [[-95, -20], [95, -20]];
  const arm = (sx, h, k) => {
    const mx = (sx + h[0]) / 2 + k * 26, my = (-140 + h[1]) / 2 + 10;
    thick([sx, -140, mx, my, h[0], h[1]], 32, hood);
  };
  const armsBehind = p.armsBehind;
  const drawHands = () => { L.forEach(h => { ell(h[0], h[1], 17, 17); ol(skin, 5); }); };
  if (armsBehind) { arm(-66, L[0], -1); arm(66, L[1], 1); drawHands(); }
  // голова (поворот вокруг шеи)
  const hx = 0, hy = -245;
  ctx.save(); ctx.translate(0, -170 + (p.headDY || 0)); ctx.rotate(p.headRot || 0); ctx.scale(p.headS || 1, p.headS || 1); ctx.translate(p.headDX || 0, 170);
  if (p.hood) {
    ell(hx, hy + 6, 86, 92); ol(hood);
    ell(hx, hy + 8, 50, 56); ol(skin, 4);
    ell(hx, hy + 8, 56, 62); ctx.lineWidth = 14; ctx.strokeStyle = hoodD; ctx.stroke();
    line([-12, hy + 70, -16, hy + 110], 4, '#f7f1e6'); line([12, hy + 70, 16, hy + 110], 4, '#f7f1e6');
  } else {
    ell(hx - 60, hy + 6, 14, 18); ol(skin, 4); ell(hx + 60, hy + 6, 14, 18); ol(skin, 4);
    ell(hx, hy, 62, 68); ol(skin);
    // колючие волосы
    ctx.beginPath(); ctx.moveTo(-66, hy - 2);
    const spikes = [[-74, hy - 50], [-50, hy - 46], [-52, hy - 96], [-24, hy - 66], [-8, hy - 112], [10, hy - 68], [34, hy - 104], [42, hy - 60], [74, hy - 80], [62, hy - 34], [76, hy - 20], [64, hy - 4]];
    spikes.forEach(q => ctx.lineTo(q[0], q[1] + (p.hairFrost ? 0 : 0)));
    ctx.quadraticCurveTo(30, hy - 40, 0, hy - 44); ctx.quadraticCurveTo(-40, hy - 38, -66, hy - 2); ol('#16161c');
    if (p.hairFrost) { ctx.globalAlpha = p.hairFrost; spikes.forEach((q, i) => { if (i % 2 === 0) { ell(q[0], q[1] + 6, 8, 5); ctx.fillStyle = '#eaf6ff'; ctx.fill(); } }); ctx.globalAlpha = 1; }
  }
  // щёки
  const ck = blue > 0.3 ? 'rgba(120,170,230,.55)' : 'rgba(240,120,100,.45)';
  ell(-36, hy + 26, 11, 7); ctx.fillStyle = ck; ctx.fill(); ell(36, hy + 26, 11, 7); ctx.fill();
  // глаза
  const ex = p.eyeX || 0, ey = p.eyeY || 0, big = p.eyeBig || 1;
  [-1, 1].forEach(k => {
    const cx = k * 24, cy = hy - 4;
    const autoBlink = !p.noBlink && (p.eyeBig || 1) < 1.2 && ((t + (p.seed || 0) * 1.7) % 3.1) < 0.11;
    if (p.blink || p.closed || autoBlink) { line([cx - 16, cy + 2, cx + 16, cy + 2], 6, INK); return; }
    if (p.squint) { line([cx - 16, cy - 6, cx + 12, cy + 2, cx - 16, cy + 8], 6, INK); return; }
    ell(cx, cy, 21 * big, 23 * big); ol('#ffffff', 5);
    ell(cx + ex * 9, cy + ey * 9, 8, 8); ctx.fillStyle = INK; ctx.fill();
    ell(cx + ex * 9 + 3, cy + ey * 9 - 3, 2.5, 2.5); ctx.fillStyle = '#fff'; ctx.fill();
  });
  if (p.glasses) {
    [-1, 1].forEach(k => { rr(k * 24 - 24, hy - 22, 48, 34, 12); ol('#15151b', 4); ctx.beginPath(); ctx.moveTo(k * 24 - 14, hy - 14); ctx.lineTo(k * 24 - 4, hy - 14); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke(); });
    line([-4, hy - 8, 4, hy - 8], 5, '#15151b');
  }
  // брови
  const b = p.brow || 0, raise = p.raise || 0;
  [-1, 1].forEach(k => {
    const up = k === 1 ? raise : 0;
    const pts = [k * 44, hy - 34 - up * 12 + b * 4, k * 10, hy - 34 - up * 16 - b * 10];
    line(pts, 12, '#16161c');
    if (p.browFrost) { line(pts, 5, '#eaf6ff'); for (let i = 0; i < 3; i++) { const qx = lerp(pts[0], pts[2], (i + .5) / 3), qy = lerp(pts[1], pts[3], (i + .5) / 3); ctx.beginPath(); ctx.moveTo(qx - 4, qy + 4); ctx.lineTo(qx, qy + 14); ctx.lineTo(qx + 4, qy + 4); ctx.fillStyle = '#eaf6ff'; ctx.fill(); } }
  });
  // нос и рот
  ctx.beginPath(); ctx.arc(0, hy + 14, 6, 0.2, Math.PI - 0.2); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  const my = hy + 36, m = p.mouth || 'flat';
  if (m === 'smile') { ctx.beginPath(); ctx.arc(0, my - 8, 20, 0.25, Math.PI - 0.25); ctx.lineWidth = 6; ctx.stroke(); }
  else if (m === 'grin') { ctx.beginPath(); ctx.moveTo(-22, my - 4); ctx.quadraticCurveTo(0, my + 26, 22, my - 4); ctx.closePath(); ol('#fff', 5); }
  else if (m === 'o') { ell(0, my + 2, 9, 12); ol('#5a1a1a', 5); }
  else if (m === 'open') { ell(0, my + 4, 16, 14); ol('#5a1a1a', 5); }
  else if (m === 'wavy') { const pts = []; for (let i = 0; i <= 8; i++) pts.push(-20 + i * 5, my + Math.sin(i * 1.6 + t * 30 * (p.shiver ? 1 : 0)) * 4); line(pts, 5, INK); }
  else if (m === 'shock') { ell(0, my + 14, 22, 30); ol('#5a1a1a', 5); ell(0, my + 30, 12, 8); ctx.fillStyle = '#e0605a'; ctx.fill(); }
  else if (m === 'teeth') { rr(-20, my - 8, 40, 18, 6); ol('#fff', 5); for (let i = -1; i <= 1; i++) line([i * 10, my - 8, i * 10, my + 10], 2.5, INK); line([-20, my + 1, 20, my + 1], 2.5, INK); }
  else line([-14, my, 14, my], 5, INK);
  ctx.restore();
  if (!armsBehind) { arm(-66, L[0], -1); arm(66, L[1], 1); drawHands(); }
  ctx.restore();
  return { fx: x + sh + Math.sin(p.rot || 0) * 245 * s, fy: y + (hy) * s, mx: x + sh, my: y + (hy + 36) * s, s };
}

function duck(x, y, s = 1, rot = 0, shiver = 0, t = 0, opts = {}) {
  ctx.save(); ctx.translate(x + (shiver ? Math.sin(t * 80) * 2.5 : 0), y); ctx.rotate(rot); ctx.scale(s, s);
  ell(0, 0, 44, 30); ol('#ffd22e', 5);
  ctx.beginPath(); ctx.moveTo(-40, -6); ctx.quadraticCurveTo(-62, -26, -44, -30); ctx.quadraticCurveTo(-40, -12, -30, -14); ol('#ffd22e', 5);
  ell(22, -34, 24, 23); ol('#ffd22e', 5);
  ctx.beginPath(); ctx.moveTo(40, -36); ctx.quadraticCurveTo(64, -36, 60, -26); ctx.quadraticCurveTo(52, -20, 40, -26); ctx.closePath(); ol('#ff8a1c', 4);
  if (opts.closed) line([22, -40, 34, -40], 4, INK); else { ell(28, -40, 6, 7); ol('#fff', 3); ell(30, -40, 3, 3.5); ctx.fillStyle = INK; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(8, 16, 22, -2); ctx.lineWidth = 4; ctx.strokeStyle = '#d9a514'; ctx.stroke();
  if (opts.frost) { ell(22, -54, 16, 6); ctx.fillStyle = '#eef8ff'; ctx.fill(); }
  ctx.restore();
}
function thermos(x, y, s = 1, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rr(-22, -60, 44, 110, 12); ol('#d83b30'); rr(-26, -74, 52, 22, 6); ol('#c9ccd2'); rr(-22, 10, 44, 10, 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill();
  ctx.restore();
}
function blanket(x, y, w, h, rot = 0, lump = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); ctx.quadraticCurveTo(-w / 2 - 6, -h / 2 - lump, 0, -h / 2 - lump * 1.6); ctx.quadraticCurveTo(w / 2 + 6, -h / 2 - lump, w / 2, h / 2); ctx.closePath();
  ctx.save(); ctx.fillStyle = '#2f8d8a'; ctx.fill(); ctx.clip();
  for (let i = -w; i < w; i += 26) { line([i, -h - lump * 2, i, h], 8, 'rgba(240,210,90,.7)'); }
  for (let j = -h - lump * 2; j < h; j += 26) { line([-w, j, w, j], 8, 'rgba(200,60,50,.55)'); }
  ctx.restore(); ol(null);
  ctx.restore();
}
function blanketFlat(x, y, w, h, rot = 0) { // плед в полёте
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); rr(-w / 2, -h / 2, w, h, 14); ctx.save(); ctx.fillStyle = '#2f8d8a'; ctx.fill(); ctx.clip();
  for (let i = -w; i < w; i += 26) line([i, -h, i, h], 8, 'rgba(240,210,90,.7)');
  for (let j = -h; j < h; j += 26) line([-w, j, w, j], 8, 'rgba(200,60,50,.55)');
  ctx.restore(); ol(null); ctx.restore();
}

// ---------- прочие персонажи ----------
function silhouette(x, y, s = 1, col = '#121218', lean = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(lean);
  ctx.fillStyle = col;
  ell(0, -210, 34, 38); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-50, -170); ctx.lineTo(50, -170); ctx.lineTo(40, -60); ctx.lineTo(-40, -60); ctx.closePath(); ctx.fill();
  rr(-38, -70, 30, 70, 10); ctx.fill(); rr(8, -70, 30, 70, 10); ctx.fill();
  ctx.restore();
}
function leverScene(t, pull, night = 0.6) {
  // экстерьер: хижина в снегу, тёмный силуэт и огромный рычаг
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, mixC('#6d8fc4', '#0e1834', night)); g.addColorStop(1, mixC('#c9dcf2', '#2b4570', night));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ell(560, 220, 60, 60); ctx.fillStyle = '#f4f1d8'; ctx.fill();
  // горы
  ctx.fillStyle = mixC('#9bb3d6', '#25385e', night); ctx.beginPath(); ctx.moveTo(0, 760); ctx.lineTo(160, 520); ctx.lineTo(300, 700); ctx.lineTo(470, 480); ctx.lineTo(720, 740); ctx.lineTo(720, 900); ctx.lineTo(0, 900); ctx.fill();
  ctx.fillStyle = '#eef5ff'; ctx.beginPath(); ctx.moveTo(0, 860); ctx.quadraticCurveTo(360, 760, 720, 880); ctx.lineTo(720, 1280); ctx.lineTo(0, 1280); ctx.fill(); ol(null, 5);
  // хижина
  const cx = 220, cy = 880;
  rr(cx - 120, cy - 150, 240, 160, 4); ol('#8a4f24');
  for (let i = 1; i < 5; i++) line([cx - 120, cy - 150 + i * 32, cx + 120, cy - 150 + i * 32], 4, 'rgba(40,20,5,.6)');
  ctx.beginPath(); ctx.moveTo(cx - 150, cy - 140); ctx.lineTo(cx, cy - 260); ctx.lineTo(cx + 150, cy - 140); ctx.closePath(); ol('#5b3218');
  ctx.beginPath(); ctx.moveTo(cx - 150, cy - 140); ctx.lineTo(cx, cy - 260); ctx.lineTo(cx + 150, cy - 140); ctx.lineTo(cx + 120, cy - 150); ctx.lineTo(cx, cy - 236); ctx.lineTo(cx - 120, cy - 150); ctx.closePath(); ol('#f4f9ff', 4);
  rr(cx - 40, cy - 110, 80, 70, 4); ol('#ffcf6b'); line([cx, cy - 110, cx, cy - 40], 5, INK); line([cx - 40, cy - 75, cx + 40, cy - 75], 5, INK);
  // AC блок снаружи + труба к рычагу
  rr(cx + 120, cy - 120, 60, 60, 6); ol('#cfd7df', 5);
  line([cx + 180, cy - 90, 470, cy - 90, 470, cy - 20], 14, INK); line([cx + 180, cy - 90, 470, cy - 90, 470, cy - 20], 7, '#7d8a96');
  // рычаг
  const bx = 470, by = cy - 10;
  rr(bx - 50, by - 40, 100, 70, 8); ol('#4a4f57');
  const a = lerp(-0.9, 0.9, pull);
  thick([bx, by - 20, bx + Math.sin(a) * 230, by - 20 - Math.cos(a) * 230], 16, '#9aa3ad');
  ell(bx + Math.sin(a) * 230, by - 20 - Math.cos(a) * 230, 30, 30); ol('#d5261b');
  // силуэт, держит рычаг
  const hxp = bx + Math.sin(a) * 230, hyp = by - 20 - Math.cos(a) * 230;
  silhouette(620, by + 60, 1.25, '#0d0d12');
  line([600, by - 140, hxp + 10, hyp + 10], 26, '#0d0d12');
  snow(t, 70, 0, 0, W, H, 90, 4, 7);
}
function penguin(x, y, s, t, signText, wave = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 8) * 0.06);
  ell(0, 0, 50, 70); ol('#1f2430'); ell(0, 12, 34, 54); ctx.fillStyle = '#fbfbf5'; ctx.fill();
  ell(-14, -38, 8, 9); ol('#fff', 3); ell(14, -38, 8, 9); ol('#fff', 3); ell(-12, -37, 3.5, 3.5); ctx.fillStyle = INK; ctx.fill(); ell(16, -37, 3.5, 3.5); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(10, -26); ctx.lineTo(0, -12); ctx.closePath(); ol('#ff9b1c', 4);
  ell(-20, 72, 18, 8); ol('#ff9b1c', 4); ell(20, 72, 18, 8); ol('#ff9b1c', 4);
  // табличка
  line([46, 10, 70, -80], 10, '#7a4422');
  ctx.save(); ctx.translate(70, -130); ctx.rotate(Math.sin(t * 5) * 0.05 + wave);
  rr(-95, -40, 190, 80, 10); ol('#f8f1dc'); text(signText[0], 0, -12, 24, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01); text(signText[1], 0, 18, 24, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
  ell(-46, 0, 12, 30, 0.3); ol('#1f2430', 4);
  ctx.restore();
}
function snowman(x, y, k, t, opts = {}) {
  // k: 0..3 стадии сборки
  const c = '#f8fbff';
  if (k > 0) { ell(x, y - 60 * Math.min(k, 1), 80 * Math.min(k, 1), 62 * Math.min(k, 1)); ol(c); }
  if (k > 1) { const q = Math.min(k - 1, 1); ell(x, y - 150 * q - 20 * (1 - q), 58 * q, 50 * q); ol(c); ell(x, y - 150, 6, 6); ctx.fillStyle = INK; ctx.fill(); ell(x, y - 125, 6, 6); ctx.fill(); }
  if (k > 2) {
    const q = Math.min(k - 2, 1), hx = x + (opts.turn || 0) * 10, hy = y - 230;
    ell(x, hy, 46 * q, 42 * q); ol(c);
    if (q > .9) {
      const tn = opts.turn || 0;
      [-1, 1].forEach(s => { if (opts.blink && s === 1) line([hx + s * 16 - 7, hy - 8, hx + s * 16 + 7, hy - 8], 5, INK); else { ell(hx + s * 16 + tn * 6, hy - 8, 6, 7); ctx.fillStyle = INK; ctx.fill(); } });
      ctx.beginPath(); ctx.moveTo(hx + tn * 10, hy + 2); ctx.lineTo(hx + tn * 10 + (tn < 0 ? -44 : 44), hy + 10); ctx.lineTo(hx + tn * 10, hy + 14); ctx.closePath(); ol('#ff8a1c', 4);
      for (let i = -2; i <= 2; i++) { ell(hx + i * 9 + tn * 6, hy + 24 - Math.abs(i) * -2 - Math.abs(i) * 3, 3.5, 3.5); ctx.fillStyle = INK; ctx.fill(); }
      thick([x - 52, y - 160, x - 110, y - 200], 6, '#6b3a18'); thick([x + 52, y - 160, x + 110, y - 210], 6, '#6b3a18');
    }
  }
}
function furMan(x, y, s, t, open = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // ноги
  thick([-25, 0, -28, 120], 34, '#2b2b33'); thick([25, 0, 28, 120], 34, '#2b2b33');
  // шуба
  ctx.beginPath(); ctx.moveTo(-95, 60); ctx.lineTo(95, 60); ctx.lineTo(70, -190); ctx.quadraticCurveTo(0, -225, -70, -190); ctx.closePath(); ol('#6b4228');
  for (let i = 0; i < 12; i++) { ell(-95 + i * 17, 60, 12, 10); ctx.fillStyle = '#d9c2a0'; ctx.fill(); }
  ell(0, -195, 74, 26); ol('#d9c2a0');
  line([0, -170, 0, 55], 4, '#3f2414');
  // голова
  ell(0, -258, 50, 54); ol('#f0c09a');
  rr(-60, -340, 120, 66, 20); ol('#d9c2a0');
  // усы и очки
  ctx.beginPath(); ctx.moveTo(0, -238); ctx.quadraticCurveTo(-30, -250, -46, -226); ctx.quadraticCurveTo(-20, -236, 0, -232); ctx.quadraticCurveTo(20, -236, 46, -226); ctx.quadraticCurveTo(30, -250, 0, -238); ol('#3a2414', 3);
  ell(-18, -266, 9, 9); ctx.fillStyle = INK; ctx.fill(); ell(18, -266, 9, 9); ctx.fill();
  ctx.restore();
}
function briefcase(x, y, s, open, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-120, -10, 240, 110, 10); ol('#3b2a1e');
  if (open > 0) {
    // крышка
    ctx.save(); ctx.translate(0, -10); ctx.scale(1, -open);
    rr(-120, 0, 240, 100, 10); ol('#4b3626');
    ctx.restore();
    // ледяной блок с деньгами
    rr(-105, -30 - 10, 210, 120, 12); ctx.fillStyle = 'rgba(170,220,255,.95)'; ctx.fill();
    for (let i = 0; i < 6; i++) { rr(-90 + (i % 3) * 62, -22 + Math.floor(i / 3) * 46, 52, 34, 4); ol('#6fbf73', 3); ell(-64 + (i % 3) * 62, -5 + Math.floor(i / 3) * 46, 9, 9); ol('#3f8f47', 2); }
    rr(-105, -40, 210, 120, 12); ctx.fillStyle = 'rgba(200,235,255,.45)'; ctx.fill(); ol(null, 5);
    line([-90, -30, -40, -30], 6, 'rgba(255,255,255,.8)');
    puffs(t, 0, -40, { n: 6, life: 1.6, vy: -30, spread: 160, size: 12, alpha: .5, seed: 4 });
  }
  rr(-30, -30, 60, 22, 8); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}
function sauna(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#16274d'); g.addColorStop(1, '#3a5a8c');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  snow(t, 60, 0, 0, W, H, 60, 4, 3);
  ctx.fillStyle = '#eef5ff'; ctx.fillRect(0, 900, W, 380);
  // дорога
  ctx.fillStyle = '#8796ab'; ctx.beginPath(); ctx.moveTo(0, 1010); ctx.lineTo(W, 980); ctx.lineTo(W, 1100); ctx.lineTo(0, 1140); ctx.fill();
  for (let i = 0; i < 5; i++) { ctx.fillStyle = '#e8eef5'; ctx.fillRect(40 + i * 150, 1060 - i * 5, 70, 10); }
  // баня
  const cx = 360, cy = 900;
  puffs(t, cx - 60, cy - 330, { n: 14, life: 3, vy: -70, vx: 10, spread: 60, size: 30, alpha: .8, seed: 2 });
  rr(cx - 200, cy - 230, 400, 240, 6); ol('#a2602c');
  for (let i = 1; i < 6; i++) line([cx - 200, cy - 230 + i * 40, cx + 200, cy - 230 + i * 40], 4, 'rgba(40,20,5,.5)');
  ctx.beginPath(); ctx.moveTo(cx - 240, cy - 220); ctx.lineTo(cx, cy - 380); ctx.lineTo(cx + 240, cy - 220); ctx.closePath(); ol('#6b3a18');
  rr(cx - 90, cy - 370, 40, 90, 4); ol('#6b6b73');
  rr(cx - 150, cy - 170, 110, 90, 6); ol('#ffc04d'); rr(cx + 40, cy - 170, 110, 90, 6); ol('#ffc04d');
  ctx.fillStyle = 'rgba(255,190,80,.25)'; ell(cx, cy - 120, 300, 200); ctx.fill();
  rr(cx - 130, cy - 290, 260, 64, 10); ol('#f6e3b8'); text('БАНЯ', cx, cy - 258, 46, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01);
  puffs(t, cx, cy - 120, { n: 12, life: 2.5, vy: -60, spread: 300, size: 26, alpha: .55, seed: 9 });
  // счастливые люди в бане (силуэты в окнах)
  [[cx - 95, cy - 110], [cx + 95, cy - 110]].forEach(([x, y], i) => { ell(x, y - 10 + Math.sin(t * 4 + i) * 3, 16, 16); ctx.fillStyle = '#7a3b1a'; ctx.fill(); ell(x, y + 25, 26, 20); ctx.fill(); });
}
function aurora(t, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  for (let k = 0; k < 3; k++) {
    ctx.beginPath(); ctx.moveTo(0, 0);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 60 + k * 50 + Math.sin(x * 0.012 + t * 1.5 + k) * 30);
    ctx.lineTo(W, 0); ctx.closePath();
    const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, ['rgba(60,255,170,.5)', 'rgba(150,90,255,.45)', 'rgba(60,220,255,.4)'][k]); g.addColorStop(1, ['rgba(150,90,255,.4)', 'rgba(60,255,170,.4)', 'rgba(255,80,200,.3)'][k]);
    ctx.fillStyle = g; ctx.fill();
  }
  ctx.restore();
}

// ---------- камера и свет ----------
function camera(z, fx, fy, shake = 0, t = 0) {
  ctx.translate(W / 2 + Math.sin(t * 90) * shake, H / 2 + Math.cos(t * 77) * shake); ctx.scale(z, z); ctx.translate(-fx, -fy);
}
function light(warm, night = 0) {
  // warm: 1 янтарь → 0 лёд
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = mixC('#ffe0b0', '#a9c8f0', 1 - warm); ctx.fillRect(0, 0, W, H);
  if (night) { ctx.fillStyle = `rgba(30,50,110,${night})`; ctx.fillRect(0, 0, W, H); }
  ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H / 2, H * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(10,20,40,${0.25 + night * .3})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

