// Окружение, свет, камера с параллаксом и денежные эффекты для «1 копейка или 1 000 000 ₽?»
// Подключается после lib.js и перед scene.js.

// ---------- камера: глубина слоёв (0 — далёкий фон, 1 — герои) ----------
let CAM = { z: 1, fx: W / 2, fy: H / 2, sh: 0, rot: 0, t: 0 };
const smooth = x => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
function setCam(z, fx, fy, sh = 0, rot = 0) { CAM.z = z; CAM.fx = fx; CAM.fy = fy; CAM.sh = sh; CAM.rot = rot; }
// keys: [[время, зум, fx, fy, наклон?], …] — плавные переходы между ключами
function camK(t, keys, sh = 0) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b[0] > a[0] ? smooth((t - a[0]) / (b[0] - a[0])) : 1;
  setCam(lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k), sh, lerp(a[4] || 0, b[4] || 0, k));
}
function layer(depth, fn) {
  const t = CAM.t, z = 1 + (CAM.z - 1) * depth, fx = W / 2 + (CAM.fx - W / 2) * depth, fy = H / 2 + (CAM.fy - H / 2) * depth;
  const hx = (Math.sin(t * 90) * CAM.sh + Math.sin(t * 0.7) * 4) * depth, hy = (Math.cos(t * 77) * CAM.sh + Math.cos(t * 0.53) * 4) * depth;
  ctx.save(); ctx.translate(W / 2 + hx, H / 2 + hy); ctx.rotate(CAM.rot * depth); ctx.scale(z, z); ctx.translate(-fx, -fy);
  fn(); ctx.restore();
}
// мировые координаты → экранные (для слоя глубины 1)
function toScreen(x, y) { return [W / 2 + (x - CAM.fx) * CAM.z, H / 2 + (y - CAM.fy) * CAM.z]; }

// ---------- свет и цвет ----------
function vgrad(y0, y1, stops) { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function fillAll(style) { ctx.fillStyle = style; ctx.fillRect(-3000, -3000, 6720, 7280); }
function glow(x, y, r, col, a = 1) {
  if (r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function beam(x, y, ang, len, w0, w1, col, a) { // световой конус, ang = 0 — вниз
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
  const g = ctx.createLinearGradient(0, 0, 0, len); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.beginPath(); ctx.moveTo(-w0 / 2, 0); ctx.lineTo(w0 / 2, 0); ctx.lineTo(w1 / 2, len); ctx.lineTo(-w1 / 2, len); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
  ctx.restore();
}
function bokeh(t, n, seed, cols, a, x0, y0, w, h, rmin, rmax) {
  for (let i = 0; i < n; i++) {
    const x = x0 + R(i * 3 + seed) * w + Math.sin(t * 0.3 + i) * 20;
    const y = y0 + (((R(i * 5 + seed) * h - t * 14 * (0.5 + R(i))) % h) + h) % h;
    glow(x, y, rmin + R(i * 7 + seed) * (rmax - rmin), cols[i % cols.length], a * (0.55 + 0.45 * Math.sin(t * 1.5 + i)));
  }
}
function dust(t, n, seed, x0, y0, w, h, a, col = '#fff6dc') {
  ctx.save(); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const x = x0 + R(i + seed) * w + Math.sin(t * 0.4 + i) * 30, y = y0 + ((R(i * 3 + seed) * h + t * 10 * (0.4 + R(i * 5))) % h);
    ctx.globalAlpha = a * (0.3 + 0.7 * R(i * 9)) * (0.5 + 0.5 * Math.sin(t * 2 + i)); ctx.fillRect(x, y, 3, 3);
  }
  ctx.restore();
}
function shadow(x, y, w, a = 0.4) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.2);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(-w, -w, 2 * w, 2 * w); ctx.restore();
}
function vignette(a = 0.55, col = '0,0,0') {
  const g = ctx.createRadialGradient(W / 2, H * 0.47, H * 0.28, W / 2, H * 0.5, H * 0.8);
  g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(1, `rgba(${col},${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function grade(col, a, op = 'soft-light') { if (a <= 0) return; ctx.save(); ctx.globalCompositeOperation = op; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore(); }
function sunburst(x, y, r, t, col, a, n = 16) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.4); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g;
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, i * 2 * Math.PI / n, i * 2 * Math.PI / n + Math.PI / n); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

// ---------- 1. ТВ-студия (хук и концовка) ----------
function envShow(t, pal = 0) {
  layer(0.25, () => {
    fillAll(vgrad(-500, 1400, [[0, mixC('#070820', '#140a1a', pal)], [0.55, mixC('#2a0f55', '#5a1d3a', pal)], [1, mixC('#12061f', '#1c0a14', pal)]]));
    for (let r = 0; r < 9; r++) for (let c = -2; c < 12; c++) {
      const x = c * 80, y = r * 80 + 60, v = 0.5 + 0.5 * Math.sin(t * 2.2 + c * 0.6 - r * 0.45 + pal * 2);
      rr(x + 5, y + 5, 70, 70, 10); ctx.fillStyle = pal ? `rgba(255,140,70,${0.07 + 0.16 * v})` : `rgba(110,80,255,${0.07 + 0.16 * v})`; ctx.fill();
    }
    ctx.save(); ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 3); text('₽', W / 2, 430, 440, pal ? '#ffb347' : '#9a8dff', 'rgba(0,0,0,0)', 'center', 0.01); ctx.restore();
    glow(W / 2, 430, 460, pal ? 'rgba(255,150,60,.35)' : 'rgba(120,90,255,.35)');
    bokeh(t, 20, 3 + pal, pal ? ['rgba(255,190,90,.55)', 'rgba(255,90,140,.45)'] : ['rgba(120,150,255,.55)', 'rgba(255,90,210,.45)'], 0.7, -200, -100, 1120, 1000, 10, 36);
  });
  layer(0.5, () => { // ферма с прожекторами
    line([-400, 50, 1120, 50], 18, '#1a1426'); line([-400, 92, 1120, 92], 10, '#1a1426');
    for (let i = -8; i < 22; i++) line([i * 60, 50, i * 60 + 30, 92, i * 60 + 60, 50], 4, '#2c243c');
    for (let i = -1; i < 7; i++) { const x = 40 + i * 128; rr(x - 18, 92, 36, 40, 8); ol('#2a2238', 3); ell(x, 134, 14, 8); ctx.fillStyle = '#fff6d0'; ctx.fill(); glow(x, 136, 46, 'rgba(255,240,200,.8)'); }
  });
  layer(0.7, () => {
    const cs = pal ? ['rgba(255,200,120,.6)', 'rgba(255,120,160,.5)'] : ['rgba(150,170,255,.6)', 'rgba(255,120,230,.5)'];
    beam(60, 120, -0.38 + Math.sin(t * 0.9) * 0.3, 1400, 30, 460, cs[0], 0.45);
    beam(660, 120, 0.38 + Math.sin(t * 0.8 + 2) * 0.3, 1400, 30, 460, cs[1], 0.45);
    beam(W / 2, 100, Math.sin(t * 0.5) * 0.06, 1150, 40, 400, 'rgba(255,250,230,.6)', 0.35);
    dust(t, 40, 7, 100, 150, 520, 900, 0.5);
  });
  layer(1, () => {
    ctx.fillStyle = vgrad(1030, 1600, [[0, mixC('#2b1650', '#3a1a1a', pal)], [1, '#05030a']]); ctx.fillRect(-3000, 1030, 6720, 2000);
    for (let i = 0; i < 9; i++) line([-1000, 1050 + i * i * 9, 1720, 1050 + i * i * 9], 2, 'rgba(255,255,255,.05)');
    ell(W / 2, 1162, 440, 102); ol(mixC('#1b1030', '#2a1208', pal));
    ell(W / 2, 1148, 405, 84); ctx.fillStyle = vgrad(1064, 1232, [[0, mixC('#6a48b0', '#b0702e', pal)], [1, mixC('#26164a', '#4a2410', pal)]]); ctx.fill();
    ell(W / 2, 1140, 300, 50); ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
    for (let i = 0; i < 30; i++) {
      const a = i / 30 * Math.PI * 2, x = W / 2 + Math.cos(a) * 422, y = 1162 + Math.sin(a) * 96, on = (Math.floor(t * 8) + i) % 3 === 0;
      ell(x, y, 5, 5); ctx.fillStyle = on ? '#fff3a0' : (pal ? '#ff8a3a' : '#ff5ad0'); ctx.fill(); if (on) glow(x, y, 22, 'rgba(255,240,160,.7)');
    }
    glow(W / 2, 1110, 280, pal ? 'rgba(255,170,80,.22)' : 'rgba(170,120,255,.22)');
  });
}
function audience(t, pal = 0, a = 1) { // силуэты зрителей на переднем плане
  layer(1.25, () => {
    ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < 9; i++) {
      const x = -60 + i * 105 + R(i) * 30, y = 1330 + R(i * 3) * 30 + Math.abs(Math.sin(t * 5 + i)) * -8;
      ell(x, y, 62, 70); ctx.fillStyle = '#07050d'; ctx.fill(); ell(x, y - 92, 36, 40); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 92, 38, Math.PI * 1.1, Math.PI * 1.6); ctx.lineWidth = 3; ctx.strokeStyle = pal ? 'rgba(255,170,90,.6)' : 'rgba(170,150,255,.6)'; ctx.stroke();
      if (i % 3 === 1) { const px = x + 40, py = y - 150 + Math.sin(t * 2 + i) * 6; rr(px - 13, py - 22, 26, 44, 5); ctx.fillStyle = '#0a0a12'; ctx.fill(); rr(px - 10, py - 18, 20, 34, 3); ctx.fillStyle = '#bfe6ff'; ctx.fill(); glow(px, py, 50, 'rgba(190,230,255,.45)'); }
    }
    ctx.restore();
  });
}

// ---------- 2. Особняк богача ----------
function envMansion(t) {
  const arch = () => { ctx.beginPath(); ctx.moveTo(210, 540); ctx.lineTo(210, 280); ctx.arc(360, 280, 150, Math.PI, 0); ctx.lineTo(510, 540); ctx.closePath(); };
  layer(0.3, () => {
    fillAll(vgrad(-300, 1100, [[0, '#2a1208'], [1, '#6b3818']]));
    for (let i = -10; i < 18; i++) { const x = i * 110; rr(x + 10, 580, 90, 380, 6); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,200,120,.14)'; ctx.stroke(); }
    line([-1000, 570, 1720, 570], 10, '#3a1a0a');
    ctx.save(); arch(); ctx.fillStyle = vgrad(130, 540, [[0, '#08123a'], [1, '#3b2a6e']]); ctx.fill(); ctx.clip();
    for (let i = 0; i < 26; i++) { ell(200 + R(i) * 320, 140 + R(i * 4) * 200, 1.5, 1.5); ctx.fillStyle = '#fff'; ctx.fill(); }
    ell(450, 210, 28, 28); ctx.fillStyle = '#fff6d8'; ctx.fill(); glow(450, 210, 110, 'rgba(210,220,255,.5)');
    for (let i = 0; i < 15; i++) {
      const bx = 196 + i * 23, bh = 60 + R(i * 3) * 170; ctx.fillStyle = '#0a0c1c'; ctx.fillRect(bx, 540 - bh, 21, bh);
      for (let w = 0; w < 10; w++) if (R(i * 31 + w) > 0.5) { ctx.fillStyle = 'rgba(255,215,120,.85)'; ctx.fillRect(bx + 4 + (w % 2) * 9, 540 - bh + 8 + Math.floor(w / 2) * 14, 5, 6); }
    }
    ctx.restore();
    arch(); ctx.lineWidth = 16; ctx.strokeStyle = '#2a1208'; ctx.stroke(); line([360, 130, 360, 540], 8, '#2a1208'); line([210, 350, 510, 350], 8, '#2a1208');
    // картины в золотых рамах
    rr(30, 310, 130, 170, 6); ol('#d9a531', 5); rr(44, 324, 102, 142, 4); ctx.fillStyle = '#21463a'; ctx.fill(); text('₽', 95, 395, 84, '#e8bd45', 'rgba(0,0,0,0)', 'center', 0.01);
    rr(560, 310, 130, 170, 6); ol('#d9a531', 5); rr(574, 324, 102, 142, 4); ctx.fillStyle = '#4a2438'; ctx.fill();
    ell(625, 420, 34, 36); ctx.fillStyle = '#f4b99a'; ctx.fill(); rr(598, 350, 54, 46, 4); ctx.fillStyle = '#15151c'; ctx.fill(); rr(588, 390, 74, 9, 4); ctx.fill();
    ell(625, 480, 44, 30); ctx.fillStyle = '#22222c'; ctx.fill();
    glow(95, 300, 120, 'rgba(255,200,110,.35)'); glow(625, 300, 120, 'rgba(255,200,110,.35)');
  });
  layer(0.55, () => { // люстра
    line([W / 2, -400, W / 2, 80], 4, '#c9a040');
    ell(W / 2, 104, 124, 22); ol('#d9b23c', 4);
    for (let i = 0; i < 7; i++) { const x = W / 2 - 105 + i * 35, y = 152 - Math.abs(i - 3) * 6; line([x, 106, x, y], 2, '#e8d48a'); ell(x, y + 7, 6, 11); ctx.fillStyle = 'rgba(220,240,255,.95)'; ctx.fill(); }
    for (let i = 0; i < 5; i++) { const x = W / 2 - 80 + i * 40, fl = 0.85 + 0.15 * Math.sin(t * 13 + i * 2); ell(x, 84, 5, 12); ctx.fillStyle = '#fff8d8'; ctx.fill(); glow(x, 78, 34 * fl, 'rgba(255,220,140,.85)'); }
    glow(W / 2, 110, 420, 'rgba(255,190,90,.35)');
    dust(t, 30, 11, 120, 160, 480, 700, 0.35);
  });
  layer(1, () => {
    ctx.fillStyle = '#2a1208'; ctx.fillRect(-3000, 955, 6720, 40);
    ctx.fillStyle = vgrad(990, 1500, [[0, '#6a3418'], [1, '#1a0a04']]); ctx.fillRect(-3000, 992, 6720, 2000);
    for (let i = -14; i < 26; i++) line([W / 2 + (i - 5) * 60, 992, W / 2 + (i - 5) * 210, 1700], 2, 'rgba(0,0,0,.2)');
    ctx.beginPath(); ctx.moveTo(W / 2 - 150, 992); ctx.lineTo(W / 2 + 150, 992); ctx.lineTo(W / 2 + 460, 1700); ctx.lineTo(W / 2 - 460, 1700); ctx.closePath();
    ctx.fillStyle = vgrad(992, 1600, [[0, '#9a1c26'], [1, '#4a0a10']]); ctx.fill();
    line([W / 2 - 150, 992, W / 2 - 460, 1700], 6, '#d9a531'); line([W / 2 + 150, 992, W / 2 + 460, 1700], 6, '#d9a531');
    glow(W / 2, 1050, 380, 'rgba(255,170,80,.18)');
  });
}

// ---------- 3. Комната героя: рассвет / дождь / ночь ----------
function envRoom(t, mode) {
  const P = {
    dawn: { wall: ['#f3c99c', '#c9785c'], sky: ['#ff9f6a', '#ffe3a8'], light: 'rgba(255,205,140,.6)', floor: ['#b0703a', '#4a2a14'] },
    rain: { wall: ['#6f8098', '#3c4760'], sky: ['#4a566c', '#8a97aa'], light: 'rgba(170,200,255,.3)', floor: ['#5a5060', '#22202c'] },
    night: { wall: ['#1e2650', '#0c1030'], sky: ['#040820', '#1a2350'], light: 'rgba(90,255,170,.35)', floor: ['#2a2244', '#0a0814'] },
  }[mode];
  layer(0.35, () => {
    fillAll(vgrad(-300, 1100, [[0, P.wall[0]], [1, P.wall[1]]]));
    for (let i = -14; i < 24; i++) { ctx.fillStyle = 'rgba(255,255,255,.045)'; ctx.fillRect(i * 70, -2000, 30, 4000); }
    const wx = 70, wy = 220, ww = 260, wh = 320;
    rr(wx - 16, wy - 16, ww + 32, wh + 32, 10); ol('#f6efe4', 5);
    ctx.save(); rr(wx, wy, ww, wh, 4); ctx.fillStyle = vgrad(wy, wy + wh, [[0, P.sky[0]], [1, P.sky[1]]]); ctx.fill(); ctx.clip();
    if (mode === 'dawn') { glow(wx + 180, wy + wh - 30, 200, 'rgba(255,230,150,.8)'); ell(wx + 180, wy + wh - 30, 50, 50); ctx.fillStyle = '#fff3c0'; ctx.fill(); }
    if (mode === 'night') for (let i = 0; i < 24; i++) { ell(wx + R(i) * ww, wy + R(i * 2) * wh * 0.55, 1.6, 1.6); ctx.fillStyle = '#fff'; ctx.fill(); }
    for (let i = 0; i < 8; i++) {
      const bh = 60 + R(i * 7 + 1) * 100, bx = wx - 10 + i * 36; ctx.fillStyle = mode === 'night' ? '#0a0f26' : mode === 'rain' ? '#3a4458' : 'rgba(110,60,80,.55)'; ctx.fillRect(bx, wy + wh - bh, 34, bh);
      for (let w = 0; w < 4; w++) if (R(i * 13 + w) > (mode === 'night' ? 0.35 : 0.75)) { ctx.fillStyle = 'rgba(255,220,120,.85)'; ctx.fillRect(bx + 6 + (w % 2) * 12, wy + wh - bh + 10 + Math.floor(w / 2) * 16, 6, 7); }
    }
    if (mode === 'rain') for (let i = 0; i < 46; i++) { const ph = (t * 2.4 + R(i)) % 1; line([wx + R(i * 3) * ww, wy - 20 + ph * (wh + 40), wx + R(i * 3) * ww - 7, wy + ph * (wh + 40)], 2, 'rgba(225,238,255,.65)'); }
    ctx.restore();
    if (mode === 'rain') for (let i = 0; i < 9; i++) { const ph = (t * 0.25 + R(i * 9)) % 1; ell(wx + R(i * 5) * ww, wy + ph * wh, 4, 6); ctx.fillStyle = 'rgba(230,240,255,.55)'; ctx.fill(); }
    line([wx + ww / 2, wy, wx + ww / 2, wy + wh], 10, '#f6efe4'); line([wx, wy + wh / 2, wx + ww, wy + wh / 2], 10, '#f6efe4');
    ctx.fillStyle = mode === 'night' ? '#3a2a5a' : mode === 'rain' ? '#4a5a7a' : '#c0504a';
    ctx.beginPath(); ctx.moveTo(wx - 46, wy - 30); ctx.quadraticCurveTo(wx + 14, wy + wh / 2, wx - 20, wy + wh + 50); ctx.lineTo(wx - 66, wy + wh + 50); ctx.lineTo(wx - 66, wy - 30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx + ww + 46, wy - 30); ctx.quadraticCurveTo(wx + ww - 14, wy + wh / 2, wx + ww + 20, wy + wh + 50); ctx.lineTo(wx + ww + 66, wy + wh + 50); ctx.lineTo(wx + ww + 66, wy - 30); ctx.fill();
    line([wx - 80, wy - 34, wx + ww + 80, wy - 34], 8, '#5a3a22');
    rr(430, 300, 230, 14, 4); ol('#8a5a32', 3);
    for (let i = 0; i < 6; i++) { rr(440 + i * 22, 232 + (i % 3) * 8, 18, 68 - (i % 3) * 8, 3); ol(['#e05a4a', '#4a8ae0', '#f0c040', '#5ab06a', '#a060d0', '#e08a3a'][i], 2.5); }
    rr(594, 252, 40, 48, 6); ol('#c0704a', 3); ell(614, 238, 28, 20); ol('#4aa05a', 3);
    rr(470, 380, 160, 200, 6); ol(mode === 'night' ? '#26346e' : '#fff3d8', 4);
    text('ЦЕЛЬ:', 550, 428, 26, '#e3352a', 'rgba(0,0,0,0)', 'center', 0.01); text('1 000 000', 550, 476, 27, mode === 'night' ? '#cfe0ff' : '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01); text('₽', 550, 530, 46, '#3fae6a', 'rgba(0,0,0,0)', 'center', 0.01);
  });
  layer(0.6, () => {
    if (mode === 'dawn') { beam(190, 380, -0.62, 1200, 260, 700, P.light, 0.5); dust(t, 50, 3, 150, 380, 520, 700, 0.6); }
    if (mode === 'rain') beam(190, 380, -0.5, 1000, 260, 560, P.light, 0.25);
    if (mode === 'night') { // настольная лампа
      line([660, 980, 660, 820, 610, 780], 6, '#2a2a3a'); ctx.beginPath(); ctx.moveTo(570, 760); ctx.lineTo(640, 760); ctx.lineTo(630, 800); ctx.lineTo(580, 800); ctx.closePath(); ol('#e0b040', 3);
      beam(605, 800, 0.15, 400, 50, 300, 'rgba(255,220,140,.6)', 0.4); glow(605, 800, 90, 'rgba(255,220,140,.6)');
    }
  });
  layer(1, () => {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-3000, 972, 6720, 22);
    ctx.fillStyle = vgrad(990, 1500, [[0, P.floor[0]], [1, P.floor[1]]]); ctx.fillRect(-3000, 992, 6720, 2000);
    for (let i = 0; i < 16; i++) line([-2000, 1000 + i * i * 5, 2720, 1000 + i * i * 5], 2, 'rgba(0,0,0,.15)');
    ell(W / 2, 1150, 340, 72); ctx.fillStyle = mode === 'night' ? '#3a2a6a' : mode === 'rain' ? '#4a5a6a' : '#3a7a8a'; ctx.fill();
    ell(W / 2, 1150, 296, 58); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.stroke();
    if (mode === 'dawn') glow(400, 1100, 320, 'rgba(255,200,120,.28)');
  });
}

// ---------- 4. Улица: день / вечер ----------
function envStreet(t, mode) {
  const dusk = mode === 'dusk';
  layer(0.12, () => {
    fillAll(vgrad(-300, 1000, dusk ? [[0, '#0a0e30'], [0.55, '#3d2a6c'], [1, '#f07a5a']] : [[0, '#3f9ef0'], [1, '#c4e8ff']]));
    if (dusk) for (let i = 0; i < 60; i++) { ell(R(i) * 1100 - 190, R(i * 3) * 600 - 200, 1.6, 1.6); ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.65 * Math.pow(Math.sin(t * 3 + i), 2)})`; ctx.fill(); }
    else {
      glow(620, 40, 300, 'rgba(255,250,210,.75)');
      for (let i = 0; i < 5; i++) { const x = ((i * 260 + t * 14) % 1300) - 300, y = 110 + i * 55; ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(x, y, 72, 26); ctx.fill(); ell(x + 40, y - 16, 46, 26); ctx.fill(); ell(x - 42, y - 6, 40, 20); ctx.fill(); }
    }
  });
  layer(0.35, () => {
    for (let i = 0; i < 14; i++) {
      const bx = -300 + i * 92, bh = 320 + R(i * 5) * 320, top = 950 - bh;
      ctx.fillStyle = dusk ? mixC('#1a1640', '#2c2254', R(i)) : mixC('#87a8cc', '#a8c4dc', R(i)); ctx.fillRect(bx, top, 86, bh + 200);
      for (let r = 0; r < bh / 40 - 1; r++) for (let c = 0; c < 3; c++) {
        const lit = dusk && R(i * 100 + r * 7 + c) > 0.45; ctx.fillStyle = lit ? 'rgba(255,214,120,.9)' : (dusk ? 'rgba(10,10,30,.5)' : 'rgba(255,255,255,.38)');
        ctx.fillRect(bx + 10 + c * 24, top + 16 + r * 40, 14, 20);
      }
    }
    if (!dusk) glow(W / 2, 400, 600, 'rgba(255,250,220,.15)');
  });
  layer(0.6, () => {
    if (dusk) {
      rr(-10, 560, 250, 400, 10); ol('#2a2a3a', 5); rr(6, 640, 218, 180, 6); ctx.fillStyle = 'rgba(255,200,120,.8)'; ctx.fill();
      for (let i = 0; i < 3; i++) { rr(20 + i * 70, 760, 50, 60, 6); ctx.fillStyle = 'rgba(160,90,40,.6)'; ctx.fill(); }
      rr(-10, 518, 250, 72, 10); ol('#c0303a', 5);
      const fl = Math.sin(t * 23) > -0.85 ? 1 : 0.25;
      text('ШАУРМА', 115, 555, 38, fl > 0.5 ? '#ffe0ec' : '#a05070', '#ff3a7a', 'center', 4);
      glow(115, 555, 230, `rgba(255,70,140,${0.4 * fl})`); glow(115, 720, 180, 'rgba(255,190,110,.35)');
      line([640, 1000, 640, 430], 12, '#1a1a26'); line([640, 430, 590, 410], 10, '#1a1a26');
      ell(580, 418, 24, 12); ctx.fillStyle = '#fff3c0'; ctx.fill(); glow(580, 426, 170, 'rgba(255,220,140,.65)'); beam(580, 426, 0, 640, 40, 360, 'rgba(255,220,140,.5)', 0.32);
    } else {
      ctx.fillStyle = '#b5523a'; ctx.fillRect(-600, 620, 1920, 400);
      for (let r = 0; r < 10; r++) for (let c = -8; c < 18; c++) { rr(c * 80 + (r % 2) * 40, 622 + r * 38, 76, 34, 3); ctx.fillStyle = mixC('#c96a4c', '#94402c', R(r * 30 + c)); ctx.fill(); }
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(-600, 620, 1920, 14);
      ctx.save(); ctx.globalAlpha = 0.75; text('₽!', 120, 760, 110, '#ffd24d', '#2a6bd0', 'center', 10); ctx.restore();
      line([660, 1000, 668, 560], 28, '#5a3a22');
      [[668, 520, 110], [600, 566, 80], [736, 566, 80]].forEach(([x, y, r]) => { ell(x, y + Math.sin(t * 1.3 + x) * 3, r, r * 0.85); ol('#3f9a4a', 5); });
    }
  });
  layer(1, () => {
    ctx.fillStyle = dusk ? '#55506a' : '#e8e2d6'; ctx.fillRect(-3000, 975, 6720, 22);
    ctx.fillStyle = vgrad(995, 1500, dusk ? [[0, '#3a3450'], [1, '#100e1c']] : [[0, '#cbc5ba'], [1, '#86806f']]); ctx.fillRect(-3000, 995, 6720, 2000);
    for (let i = -14; i < 24; i++) line([i * 120 + 40, 995, i * 210 - 340, 1700], 3, 'rgba(0,0,0,.12)');
    if (dusk) { glow(580, 1060, 260, 'rgba(255,210,130,.25)'); glow(115, 1040, 220, 'rgba(255,90,150,.2)'); }
  });
}

// ---------- 5. Пентхаус на закате ----------
function envPenthouse(t) {
  layer(0.12, () => {
    fillAll(vgrad(-300, 1000, [[0, '#2a2a6a'], [0.5, '#f0884a'], [1, '#ffd27a']]));
    glow(180, 800, 340, 'rgba(255,230,150,.85)'); ell(180, 800, 70, 70); ctx.fillStyle = '#fff2c0'; ctx.fill();
    for (let i = 0; i < 12; i++) beam(180, 800, Math.PI + (i - 5.5) * 0.28 + Math.sin(t * 0.3) * 0.05, 1400, 8, 240, 'rgba(255,225,150,.35)', 0.18);
  });
  layer(0.3, () => {
    for (let i = 0; i < 16; i++) {
      const bx = -300 + i * 80, bh = 200 + R(i * 9) * 440; ctx.fillStyle = mixC('#3a1d3a', '#5a2a40', R(i)); ctx.fillRect(bx, 1000 - bh, 70, bh + 100);
      for (let r = 0; r < bh / 36 - 1; r++) for (let c = 0; c < 2; c++) if (R(i * 50 + r * 3 + c) > 0.55) { ctx.fillStyle = 'rgba(255,200,110,.75)'; ctx.fillRect(bx + 12 + c * 28, 1000 - bh + 14 + r * 36, 14, 16); }
    }
  });
  layer(0.6, () => {
    for (let i = -4; i < 11; i++) line([i * 130, -600, i * 130, 990], 14, '#1a1020');
    line([-600, 300, 1320, 300], 10, '#1a1020');
    ctx.save(); ctx.globalAlpha = 0.1; ctx.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 170 - 300, -300); ctx.lineTo(i * 170 - 220, -300); ctx.lineTo(i * 170 - 520, 990); ctx.lineTo(i * 170 - 600, 990); ctx.fill(); } ctx.restore();
    rr(-120, 820, 300, 150, 34); ol('#7a2a3a', 5); rr(-120, 790, 300, 66, 30); ol('#8a3448', 5);
    rr(560, 860, 74, 110, 10); ol('#e8e0d0', 4);
    [[597, 800, 52], [560, 834, 38], [636, 834, 38]].forEach(([x, y, r]) => { ell(x, y + Math.sin(t + x) * 2, r, r * 0.8); ol('#3a8a4a', 4); });
  });
  layer(1, () => {
    ctx.fillStyle = vgrad(990, 1500, [[0, '#e8c8a0'], [1, '#6a4a30']]); ctx.fillRect(-3000, 990, 6720, 2000);
    for (let i = -10; i < 20; i++) line([i * 160, 990, i * 160 - 300, 1700], 2, 'rgba(255,255,255,.25)');
    ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = vgrad(990, 1400, [[0, '#ffd27a'], [1, 'rgba(255,210,120,0)']]); ctx.fillRect(-3000, 990, 6720, 400); ctx.restore();
    glow(180, 1010, 320, 'rgba(255,220,140,.35)');
  });
}

// ---------- 6. Тёмная сцена (барабанная дробь) ----------
function envDark(t, k = 1) {
  layer(0.3, () => {
    fillAll('#05030a');
    ctx.fillStyle = '#0e0a16'; ctx.beginPath(); ctx.moveTo(-300, 1000); ctx.lineTo(W / 2, 360); ctx.lineTo(1020, 1000); ctx.fill();
    for (let i = 0; i < 26; i++) { const yy = 1000 - R(i * 2) * 600, half = (1000 - yy) / 640 * 660; const x = W / 2 + (R(i) - 0.5) * 2 * (660 - half); sparkle(x, yy, 7, Math.max(0, Math.sin(t * 3 + i * 1.3)) * 0.7 * k); }
  });
  layer(1, () => {
    ctx.fillStyle = vgrad(990, 1500, [[0, '#14101e'], [1, '#020104']]); ctx.fillRect(-3000, 990, 6720, 2000);
    const fl = 0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 11);
    [[250, 1], [560, 0.6]].forEach(([x, a]) => {
      beam(x, -200, 0, 1400, 70, 420, 'rgba(255,245,220,.7)', 0.42 * a * fl * k);
      ell(x, 1140, 210, 46); ctx.fillStyle = `rgba(255,240,210,${0.18 * a * k})`; ctx.fill();
      dust(t, 26, x, x - 150, 200, 300, 900, 0.45 * a * k);
    });
  });
}

// ---------- 7. Золотое хранилище (финал) ----------
function envVault(t, bright = 1) {
  layer(0.2, () => {
    fillAll(vgrad(-800, 1500, [[0, mixC('#0e0618', '#2a1400', bright)], [0.5, mixC('#1e1430', '#8a5208', bright)], [1, mixC('#0a0612', '#3a1a00', bright)]]));
    const vx = W / 2, vy = 360;
    ell(vx, vy, 340, 340); ctx.fillStyle = vgrad(20, 700, [[0, mixC('#4a4058', '#f0c868', bright)], [1, mixC('#2a2234', '#7a5420', bright)]]); ctx.fill(); ctx.lineWidth = 16; ctx.strokeStyle = '#3a2408'; ctx.stroke();
    ell(vx, vy, 280, 280); ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(255,240,180,.35)'; ctx.stroke();
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + t * 0.05; ell(vx + Math.cos(a) * 312, vy + Math.sin(a) * 312, 15, 15); ctx.fillStyle = mixC('#6a6070', '#ffe08a', bright); ctx.fill(); }
    ctx.save(); ctx.translate(vx, vy); ctx.rotate(t * 0.25); for (let i = 0; i < 3; i++) { ctx.rotate(Math.PI / 3); line([-170, 0, 170, 0], 20, '#5a3a10'); } ctx.restore();
    ell(vx, vy, 70, 70); ol(mixC('#6a6070', '#ffd04a', bright), 6);
    text('₽', vx, vy + 4, 92, '#fff4c0', '#6a4a10', 'center', 8);
    glow(vx, vy, 520, `rgba(255,200,90,${0.35 * bright})`);
  });
  layer(0.4, () => {
    for (let i = 0; i < 7; i++) beam(W / 2 + (i - 3) * 100, -500, (i - 3) * 0.12 + Math.sin(t * 0.6 + i) * 0.04, 2200, 40, 300, 'rgba(255,220,130,.5)', 0.22 * bright);
    bokeh(t, 30, 11, ['rgba(255,210,110,.6)', 'rgba(255,240,180,.5)'], 0.75 * bright, -500, -400, 1720, 1900, 8, 34);
  });
  layer(1, () => {
    ctx.fillStyle = vgrad(1000, 1800, [[0, mixC('#2a2030', '#a06a18', bright)], [1, '#1a0c00']]); ctx.fillRect(-3000, 1000, 6720, 3000);
    for (let i = 0; i < 12; i++) line([-3000, 1010 + i * i * 9, 3720, 1010 + i * i * 9], 2, 'rgba(255,230,160,.08)');
    glow(W / 2, 1100, 700, `rgba(255,200,90,${0.28 * bright})`);
  });
}

// ---------- деньги ----------
function bundleS(x, y, w, den, rot, shade) { // пачка с затенением (объём горы)
  bundle(x, y, w, den, rot);
  if (shade > 0.01) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); rr(-w / 2 - 3, -w * 0.23 - 3, w + 6, w * 0.56 + 6, w * 0.05); ctx.fillStyle = `rgba(30,10,0,${shade})`; ctx.fill(); ctx.restore(); }
}
const M_ROWS = 12, M_STEP = 48;
function mountainTop(k, grow) { const rv = clamp(grow * M_ROWS * 1.15, 1, M_ROWS); return 1150 + (-(rv - 1) * M_STEP - 44) * k; }
function mountain(t, k, grow = 1) {
  ctx.save(); ctx.translate(W / 2, 1150); ctx.scale(k, k);
  shadow(0, 20, 760, 0.55);
  glow(0, -300, 650 * grow, 'rgba(255,200,90,.3)');
  for (let pass = 0; pass < 2; pass++) {
    const wid = pass ? 1 : 1.3, yoff = pass ? 0 : -34;
    for (let r = 0; r < M_ROWS; r++) {
      const vis = clamp(grow * M_ROWS * 1.15 - r); if (vis <= 0) continue;
      const n = Math.max(1, Math.round((M_ROWS - r + 1) * wid)), y = -r * M_STEP + yoff + (1 - vis) * 50;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * 80 + (R(r * 17 + i + pass * 99) - 0.5) * 16, side = n > 1 ? i / (n - 1) : 0.5;
        bundleS(x, y - 20, 92, R(r * 5 + i + pass * 7) > 0.84 ? 1000 : 5000, (R(r * 3 + i + pass) - 0.5) * 0.32, (pass ? 0 : 0.38) + side * 0.28 + r * 0.004);
      }
    }
  }
  for (let i = 0; i < 26; i++) { const r = Math.floor(R(i * 7) * M_ROWS * grow), n = M_ROWS - r + 1; coin((R(i * 11) - 0.5) * (n - 1) * 80, -r * M_STEP - 36, 13, '', 0, t * 3 + i, 1); }
  for (let i = 0; i < 12; i++) sparkle((R(i) - 0.5) * 760 * grow, -40 - R(i * 3) * 560 * grow, 10 + 7 * Math.sin(t * 6 + i), 0.5 + 0.5 * Math.sin(t * 5 + i));
  ctx.restore();
}
// разлёт купюр из точки (взрыв)
function notesBurst(t, t0, n, cx, cy, seed = 1, power = 1) {
  const dt = t - t0; if (dt < 0 || dt > 3.5) return;
  for (let i = 0; i < n; i++) {
    const a = R(i * 3 + seed) * Math.PI * 2, v = (500 + R(i * 7 + seed) * 900) * power;
    const x = cx + Math.cos(a) * v * dt, y = cy + Math.sin(a) * v * dt * 0.8 - 300 * dt + 500 * dt * dt;
    const s = 70 + R(i) * 50 + dt * 60 * R(i * 5);
    note(x, y, s, a + dt * (4 + R(i) * 6) * (i % 2 ? 1 : -1), [5000, 5000, 1000, 5000][i % 4], clamp(1.4 - dt * 0.4));
  }
}
// монеты падают по очереди и подпрыгивают на месте
function coinsDrop(t, t0, gap, list, r = 12, gold = 0) {
  list.forEach(([x, y], i) => {
    const ts = t0 + i * gap, dt = t - ts; if (dt < 0) return;
    const fall = 0.32; let yy;
    if (dt < fall) yy = lerp(y - 700, y, (dt / fall) * (dt / fall));
    else { const b = dt - fall; yy = y - Math.abs(Math.sin(b * 14)) * 30 * Math.exp(-b * 8); }
    coin(x, yy, r, '', 0, dt < fall + 0.4 ? dt * 14 : 0, gold);
    if (dt > fall && dt < fall + 0.3) sparkle(x, y - r, 10, 1 - (dt - fall) / 0.3);
  });
}
// купюры, плавно падающие «листом»
function noteFall(t, t0, x0, x1, y1, w, den, rot0 = 0, dur = 1.1) {
  const k = clamp((t - t0) / dur); if (t < t0) return;
  const e = 1 - Math.pow(1 - k, 2), sway = Math.sin(k * 9) * (1 - k);
  note(lerp(x0, x1, e) + sway * 60, lerp(-160, y1, e), w, rot0 + sway * 0.6, den);
}
// купюры по орбите вокруг героя
function swirl(t, n, cx, cy, rx, ry, seed = 1, w = 80, a = 1) {
  const back = [], front = [];
  for (let i = 0; i < n; i++) { const an = t * (1.4 + R(i + seed) * 0.6) + i * Math.PI * 2 / n; (Math.sin(an) < 0 ? back : front).push([an, i]); }
  return { draw: which => (which ? front : back).forEach(([an, i]) => note(cx + Math.cos(an) * rx, cy + Math.sin(an) * ry - Math.sin(t * 2 + i) * 30, w * (0.85 + 0.25 * Math.sin(an)), Math.cos(an) * 0.7, [5000, 1000][i % 2], a)) };
}
function rainNotes(t, n, seed, speed, alpha = 1, big = 1) {
  for (let i = 0; i < n; i++) {
    const depth = 0.6 + R(i * 13 + seed) * 0.9, ph = (t * speed * depth / 1500 + R(i + seed)) % 1;
    const x = -100 + R(i * 7 + seed) * (W + 200) + Math.sin(t * 2 + i) * 40, y = -120 + ph * (H + 240);
    note(x, y, (55 + R(i) * 35) * depth * big, Math.sin(t * 3 + i) * 0.9, [5000, 1000, 5000, 5000][i % 4], alpha * Math.min(1, depth));
  }
}
// большие 3D-цифры: выдавливание, золотой градиент, свечение
function bigNum(s, x, y, size, pop = 0, col = '#ffe14d', maxW = 650, rot = 0) {
  ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(s).width, k = Math.min(1, maxW / w);
  ctx.save(); ctx.translate(x, y); const sc = k * (1 + pop * 0.4); ctx.scale(sc, sc); ctx.rotate(rot - 0.03 * pop);
  glow(0, 0, w * 0.55, 'rgba(255,190,70,.32)');
  const dark = mixC(col, '#3a1200', 0.7);
  for (let i = 9; i > 0; i--) text(s, 0, i * 1.5, size, dark, INK, 'center', size * 0.2);
  const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.45); g.addColorStop(0, '#fffdf0'); g.addColorStop(0.42, col); g.addColorStop(1, mixC(col, '#c0400a', 0.55));
  text(s, 0, 0, size, g, INK, 'center', size * 0.2);
  ctx.save(); ctx.globalAlpha = 0.55; ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(255,255,255,.9)';
  ctx.strokeText(s, -1, -2); ctx.restore();
  ctx.restore();
}
