// Предметы, мир в метрах, второстепенные персонажи и окружения.

// ---------- деньги и эффекты ----------
const NOTE = { 100: ['#c3cf8e', '#66783a', '#eef3d6'], 1000: ['#4cb6c8', '#21707e', '#d0f1f6'], 5000: ['#ec6a3c', '#a33a17', '#ffd2b0'] };
function note(x, y, w, rot, den = 100, alpha = 1) {
  const h = w * 0.46, [c0, c1, c2] = NOTE[den] || NOTE[100];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (alpha < 1) ctx.globalAlpha *= alpha;
  rr(-w / 2, -h / 2, w, h, w * 0.04); ol(c0, Math.max(2, w * 0.025));
  ell(-w * 0.24, 0, h * 0.28, h * 0.28); ctx.fillStyle = c2; ctx.fill();
  if (w > 46) text(String(den), w * 0.18, 0, h * 0.38, '#ffffff', c1, 'center', h * 0.06);
  ctx.restore();
}
function bundle(x, y, w, den = 5000, rot = 0) { note(x, y, w, rot, den); }
function coin(x, y, r, label = '₽', rot = 0, spin = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.08, Math.abs(Math.cos(spin))), 1);
  ell(0, 0, r, r); ol('#ffcf3a', Math.max(2.5, r * 0.09));
  if (r > 14) text(label, 0, 2, r * 0.8, '#c98d0b', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
}
function sparkle(x, y, r, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = Math.min(1, a); ctx.beginPath();
  for (let i = 0; i < 8; i++) { const r2 = i % 2 ? r * 0.3 : r, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * r2, Math.sin(an) * r2); }
  ctx.closePath(); ctx.fillStyle = '#fff6b0'; ctx.fill(); ctx.restore();
}
function plate(s, x, y, size, bg = '#e3352a', fg = '#ffffff', rot = 0, sc = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(s).width + size;
  rr(-w / 2, -size * 0.75, w, size * 1.5, size * 0.4); ol(bg, 6);
  text(s, 0, 2, size, fg, 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
}
function shockRings(t, t0, x, y, col = 'rgba(255,240,200,', big = 1) {
  const k = (t - t0) / 0.6; if (k < 0 || k > 1) return;
  for (let i = 0; i < 2; i++) { const kk = clamp(k - i * 0.2); ell(x, y, (40 + kk * 500) * big, (14 + kk * 120) * big); ctx.lineWidth = 12 * (1 - kk); ctx.strokeStyle = col + (0.85 * (1 - kk)) + ')'; ctx.stroke(); }
}
const pulse = (t, t0, d = 0.35) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) : 0;
function talk(t, a, b, rest = 'smile', loud = false) {
  if (t < a || t > b) return rest;
  const f = Math.floor(t * 11 + a * 7) % 4;
  return loud ? ['scream', 'open', 'laugh', 'o'][f] : ['open', 'o', rest, 'open'][f];
}
function debris(t, t0, n, x, y, spread, col, seed = 1, size = 14, dur = 1.4) {
  const k = t - t0; if (k < 0 || k > dur) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (R(i + seed) - 0.5) * 2.4, v = spread * (0.5 + R(i * 3 + seed));
    const px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 900 * k * k;
    ctx.save(); ctx.translate(px, py); ctx.rotate(k * (4 + R(i) * 6)); ctx.globalAlpha = clamp(1.4 - k / dur * 1.4);
    const s = size * (0.5 + R(i * 7 + seed));
    ctx.beginPath(); ctx.moveTo(-s, -s * 0.4); ctx.lineTo(s * 0.8, -s * 0.6); ctx.lineTo(s * 0.4, s * 0.7); ctx.closePath(); ol(Array.isArray(col) ? col[i % col.length] : col, 2.5);
    ctx.restore();
  }
}
function dustCloud(t, t0, x, y, r, dur = 1.6, col = '220,205,180') {
  const k = (t - t0) / dur; if (k < 0 || k > 1) return;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI + Math.PI, d = r * (0.2 + k) * (0.7 + R(i) * 0.6);
    ell(x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * 0.5 - k * r * 0.3, r * (0.35 + k * 0.4), r * (0.28 + k * 0.3));
    ctx.fillStyle = `rgba(${col},${0.85 * (1 - k)})`; ctx.fill();
  }
}

// ---------- мир в метрах ----------
let P = 30, GX = 360, GY = 1000;
const X = m => GX + m * P, Y = m => GY - m * P;
function setWorld(p, gx, gy) { P = p; GX = gx; GY = gy; }
const LWp = px => clamp(px, 1.2, 6);
function skyFill(stops) { ctx.fillStyle = vgrad(0, H, stops); ctx.fillRect(0, 0, W, H); }
const SKY_DAY = [[0, '#5fb4ff'], [0.55, '#bfe4ff'], [1, '#fff3d6']];
const SKY_SUN = [[0, '#4b5bb8'], [0.4, '#ff8a6a'], [0.75, '#ffc27a'], [1, '#ffe7b0']];
const SKY_DUSK = [[0, '#1a1e4a'], [0.5, '#5a3e8a'], [0.85, '#ff7a6a'], [1, '#ffb27a']];
// дальний силуэт города (экранные координаты)
function skyline(seed, baseY, col, sc = 1, off = 0) {
  ctx.fillStyle = col; let x = -60 + off % 90;
  for (let i = 0; x < W + 80; i++) { const w = (40 + R(i + seed) * 70) * sc, h = (80 + R(i * 3 + seed) * 260) * sc; ctx.fillRect(x, baseY - h, w + 1, h + 400); if (R(i * 7 + seed) > 0.7) ctx.fillRect(x + w * 0.45, baseY - h - 30 * sc, 3, 30 * sc); x += w; }
}
// дом: центр xm, ширина wm, высота hm
function bld(xm, wm, hm, col, o = {}) {
  const x = X(xm - wm / 2), y = Y(hm), w = wm * P, h = hm * P;
  rr(x, y, w, h + 2, Math.min(5, P * 0.2)); ol(col, LWp(P * 0.12));
  const fl = Math.floor(hm / 3.1), nc = Math.max(1, Math.floor(wm / 3));
  if (P >= 1.6 && fl * nc < 900) {
    const ww = wm / nc, wd = Math.max(1, ww * 0.5 * P), wh = Math.max(1, 1.5 * P);
    for (let f = 0; f < fl; f++) for (let c = 0; c < nc; c++) {
      if (o.skipBelow && f < o.skipBelow) continue;
      ctx.fillStyle = o.lit && R(f * 31 + c * 7 + (o.seed || 0)) > 0.45 ? '#ffd36b' : (o.win || 'rgba(205,230,255,.9)');
      ctx.fillRect(X(xm - wm / 2 + ww * (c + 0.25)), Y(f * 3.1 + 2.3 + (o.base || 0)), wd, wh);
    }
  }
  rr(x - 2, y - Math.max(2, P * 0.4), w + 4, Math.max(3, P * 0.5), 2); ol(mixC(col, '#000', 0.25), LWp(P * 0.08));
}
function tree(xm, hm = 6) {
  line([X(xm), Y(0), X(xm), Y(hm * 0.5)], Math.max(2, P * 0.3), '#7a5232');
  ell(X(xm), Y(hm * 0.72), hm * 0.32 * P, hm * 0.36 * P); ol('#5cbf5a', LWp(P * 0.1));
  ell(X(xm) - hm * 0.1 * P, Y(hm * 0.8), hm * 0.12 * P, hm * 0.1 * P); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
}
function lamp(xm, hm = 5) {
  line([X(xm), Y(0), X(xm), Y(hm), X(xm + 0.8), Y(hm)], Math.max(2, P * 0.14), '#3b3f4a');
  ell(X(xm + 0.8), Y(hm - 0.15), Math.max(2, P * 0.3), Math.max(1.5, P * 0.15)); ol('#fff3b0', LWp(P * 0.06));
}
function busObj(x, yb, w, col = '#2f86ff') {
  const h = w * 0.27, r = w * 0.065, L = LWp(w * 0.01);
  rr(x - w / 2, yb - h, w, h - r * 0.6, h * 0.12); ol(col, L);
  for (let i = 0; i < 6; i++) { rr(x - w * 0.44 + i * w * 0.14, yb - h * 0.85, w * 0.11, h * 0.36, h * 0.04); ol('#cfe9ff', L * 0.7); }
  rr(x - w / 2, yb - h * 0.34, w, h * 0.07, 1); ctx.fillStyle = '#ffffff'; ctx.fill();
  [-0.3, 0.32].forEach(k => { ell(x + k * w, yb - r, r, r); ol('#222', L); ell(x + k * w, yb - r, r * 0.45, r * 0.45); ol('#bbb', L * 0.6); });
}
function smallCar(x, yb, w, col = '#e04848', flip = false) {
  const h = w * 0.36, r = w * 0.11, L = LWp(w * 0.02);
  ctx.save(); ctx.translate(x, yb); if (flip) ctx.scale(-1, 1);
  ctx.beginPath(); ctx.moveTo(-w / 2, -r * 0.5); ctx.lineTo(-w / 2, -h * 0.55); ctx.lineTo(-w * 0.3, -h * 0.6); ctx.lineTo(-w * 0.18, -h); ctx.lineTo(w * 0.2, -h); ctx.lineTo(w * 0.32, -h * 0.6); ctx.lineTo(w / 2, -h * 0.5); ctx.lineTo(w / 2, -r * 0.5); ctx.closePath(); ol(col, L);
  rr(-w * 0.15, -h * 0.92, w * 0.32, h * 0.3, 2); ol('#cfe9ff', L * 0.7);
  [-0.3, 0.3].forEach(k => { ell(k * w, -r, r, r); ol('#222', L); });
  ctx.restore();
}
function person(xm, hm, col, seed) { // крошечный прохожий
  const x = X(xm), y = Y(0), s = hm * P;
  ell(x, y - s * 0.88, s * 0.1, s * 0.1); ctx.fillStyle = '#f2c29a'; ctx.fill();
  rr(x - s * 0.13, y - s * 0.78, s * 0.26, s * 0.42, s * 0.06); ctx.fillStyle = col; ctx.fill();
  line([x - s * 0.06, y - s * 0.38, x - s * 0.08 + Math.sin(seed) * s * 0.05, y], Math.max(1, s * 0.08), '#333'); line([x + s * 0.06, y - s * 0.38, x + s * 0.08, y], Math.max(1, s * 0.08), '#333');
}
// Миша в мире: стоит в xm, подошвы на высоте ym
function mishaW(t, xm, o = {}, ym = 0) { const s = 1.85 * P / 640; misha(t, X(xm), Y(ym) - 226 * s, { ...o, s: s * (o.k || 1) }); return s; }

// ---------- КОФЕ: мятный стакан «ЗЁРНЫШКО» ----------
// (x, yb) — низ стакана, h — высота в пикселях. o.lid — сдвиг крышки 0..1, o.spill — кофе через край 0..1, o.steam, o.wob — дрожь
function cupObj(t, x, yb, h, o = {}) {
  const wt = h * 0.64, wb = h * 0.46, L = LWp(h * 0.03), top = yb - h * 0.9;
  ctx.save(); ctx.translate(x, yb); ctx.rotate(o.rot || 0); if (o.wob) ctx.rotate(Math.sin(t * 60) * 0.02 * o.wob); ctx.translate(-x, -yb);
  const wy = y => wb + (wt - wb) * ((yb - y) / (h * 0.9));
  ctx.beginPath(); ctx.moveTo(x - wb / 2, yb); ctx.lineTo(x + wb / 2, yb); ctx.lineTo(x + wt / 2, top); ctx.lineTo(x - wt / 2, top); ctx.closePath(); ol('#8fe3c8', L);
  ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(20,90,80,.2)'; ctx.fillRect(x + wb * 0.18, top, wt, h); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(x - wb * 0.36, top, wb * 0.08, h);
  // крафтовый рукав
  const s0 = yb - h * 0.64, s1 = yb - h * 0.28;
  ctx.beginPath(); ctx.moveTo(x - wy(s1) / 2, s1); ctx.lineTo(x + wy(s1) / 2, s1); ctx.lineTo(x + wy(s0) / 2, s0); ctx.lineTo(x - wy(s0) / 2, s0); ctx.closePath(); ctx.fillStyle = '#c99a62'; ctx.fill(); ctx.lineWidth = L * 0.7; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
  // логотип-зерно
  ctx.save(); ctx.translate(x, yb - h * 0.46); ctx.rotate(0.35); ell(0, 0, h * 0.075, h * 0.105); ol('#6b3b1c', L * 0.8);
  ctx.beginPath(); ctx.moveTo(0, -h * 0.085); ctx.bezierCurveTo(h * 0.04, -h * 0.03, -h * 0.04, h * 0.03, 0, h * 0.085); ctx.lineWidth = Math.max(1, h * 0.014); ctx.strokeStyle = '#e8c79a'; ctx.stroke(); ctx.restore();
  if (h > 110) text('ЗЁРНЫШКО', x, yb - h * 0.17, h * 0.062, '#6b3b1c', 'rgba(0,0,0,0)', 'center', 0.01);
  // крышка (может съехать)
  const lid = o.lid || 0;
  if (lid > 0) { // кофе с пенкой виден на срезе
    ell(x, top, wt / 2, h * 0.05); ol('#6b3e1f', L); ell(x - wt * 0.08, top - h * 0.005, wt * 0.32, h * 0.03); ctx.fillStyle = '#e3c39a'; ctx.fill();
  }
  ctx.save(); ctx.translate(x - wt * 0.55 * lid, top + h * 0.02 * lid); ctx.rotate(-0.5 * lid);
  rr(-wt / 2 - h * 0.03, -h * 0.07, wt + h * 0.06, h * 0.075, h * 0.03); ol('#f4efe6', L);
  rr(-wt / 2 + h * 0.03, -h * 0.12, wt - h * 0.06, h * 0.055, h * 0.03); ol('#ffffff', L);
  ell(wt * 0.2, -h * 0.12, h * 0.04, h * 0.012); ctx.fillStyle = INK; ctx.fill();
  ctx.restore();
  ctx.restore();
  // пар
  if (o.steam) { ctx.save(); ctx.globalAlpha = 0.55 * o.steam; for (let i = 0; i < 3; i++) { const sx = x + (i - 1) * wt * 0.22; ctx.beginPath(); for (let j = 0; j <= 12; j++) { const yy = top - h * 0.12 - j * h * 0.04, ph = t * 3 + i * 2 + j * 0.6; ctx.lineTo(sx + Math.sin(ph) * h * 0.04, yy); } ctx.lineWidth = Math.max(2, h * 0.03); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round'; ctx.stroke(); } ctx.restore(); }
  // водопад кофе через край
  if (o.spill > 0) {
    const sx = x + wt / 2 - h * 0.02, k = o.spill, fw = h * 0.12 * k;
    ctx.beginPath(); ctx.moveTo(sx - fw * 0.6, top); ctx.bezierCurveTo(sx + h * 0.08, top - h * 0.03, sx + h * 0.07, top + h * 0.2, sx + h * 0.06, yb);
    ctx.lineTo(sx + h * 0.06 - fw, yb); ctx.bezierCurveTo(sx - fw * 0.4, top + h * 0.3, sx - fw, top + h * 0.05, sx - fw * 1.3, top); ctx.closePath(); ol('#7a4422', L);
    ctx.save(); ctx.clip(); for (let i = 0; i < 6; i++) { const yy = top + ((t * h * 0.9 + i * h * 0.17) % (h * 1.0)); line([sx - fw * 0.6, yy, sx + h * 0.02, yy + h * 0.08], Math.max(2, h * 0.012), 'rgba(255,220,170,.55)'); } ctx.restore();
    ell(x - wt * 0.05, top - h * 0.01, wt * 0.35, h * 0.03); ctx.fillStyle = '#e3c39a'; ctx.fill();
    for (let i = 0; i < 12; i++) { const ph = (t * 1.6 + R(i)) % 1, dx = (R(i * 3) - 0.3) * h * 0.5 * ph, dy = -Math.sin(ph * Math.PI) * h * 0.18 * R(i * 5 + 1); ell(sx + h * 0.03 + dx, yb + dy, h * 0.02 * (1 - ph * 0.5), h * 0.016); ctx.fillStyle = i % 3 ? '#7a4422' : '#e3c39a'; ctx.fill(); }
    ell(sx + h * 0.08, yb, h * 0.32 * k, h * 0.03); ctx.fillStyle = 'rgba(110,60,30,.8)'; ctx.fill();
  }
}
function cupSmall(x, y, s) { cupObj(CAM.t, x, y + 40 * s, 82 * s, { steam: 0.6 }); }

// ---------- ТЕЛЕФОН: графит, тройная камера, царапина ----------
const RAINBOW = ['#ff5ea8', '#8c6cff', '#33c8ff', '#6dffb5'];
function phoneObj(t, x, y, s, o = {}) {
  const L = LWp(9 * s);
  ctx.save(); ctx.translate(x, y); ctx.rotate(o.rot || 0); if (o.wob) ctx.rotate(Math.sin(t * 60) * 0.02 * o.wob); ctx.scale(s, s);
  rr(-80, -168, 160, 336, 26); ol(o.back ? '#4a4e58' : '#33363e', L / s);
  if (o.back) {
    rr(-66, -152, 74, 92, 20); ol('#5b606b', L / s * 0.8);
    [[-44, -126], [-14, -126], [-29, -84]].forEach(([cx, cy]) => { ell(cx, cy, 15, 15); ol('#111318', L / s * 0.6); ell(cx - 4, cy - 4, 4, 4); ctx.fillStyle = '#7fb6ff'; ctx.fill(); });
    line([30, 40, 62, 8], 3, 'rgba(255,255,255,.8)'); line([36, 44, 60, 22], 1.5, 'rgba(255,255,255,.6)');
  } else {
    const g = ctx.createLinearGradient(-70, -150, 70, 150); RAINBOW.forEach((c, i) => g.addColorStop(i / 3, c));
    rr(-70, -156, 140, 312, 18); ctx.fillStyle = o.off ? '#0e0f14' : g; ctx.fill();
    if (!o.off) {
      ctx.save(); rr(-70, -156, 140, 312, 18); ctx.clip(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-70, -60); ctx.lineTo(70, -156); ctx.lineTo(70, -110); ctx.lineTo(-70, -10); ctx.fill(); ctx.restore();
      if (o.clock) text(o.clock, 0, -96, 44, '#ffffff', 'rgba(0,0,0,.25)', 'center', 4);
      (o.notes || []).forEach((n, i) => { const a = clamp(n[1]); if (a <= 0) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(0, -30 + i * 62); ctx.scale(0.9 + a * 0.1, 0.9 + a * 0.1); rr(-62, -24, 124, 50, 12); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fill(); text(n[0], -52, -8, 11, '#6a6f7c', 'rgba(0,0,0,0)', 'left', 0.01); text(n[2], -52, 10, 13, INK, 'rgba(0,0,0,0)', 'left', 0.01); ctx.restore(); });
    }
    rr(-22, -148, 44, 12, 6); ctx.fillStyle = '#0a0a0e'; ctx.fill();
    line([38, -150, 66, -122], 2.5, 'rgba(255,255,255,.85)'); line([46, -150, 66, -132], 1.2, 'rgba(255,255,255,.6)'); // царапина
  }
  ctx.restore();
}
function phoneStand(x, yb, s) { // прозрачная подставка под телефон
  ctx.save(); ctx.globalAlpha = 0.85; rr(x - 70 * s, yb - 14 * s, 140 * s, 14 * s, 4 * s); ol('rgba(210,240,255,.7)', LWp(5 * s)); ctx.restore();
}

// ---------- ДИВАН: терракотовое букле, подушка со смайлом ----------
function sofaObj(t, x, yb, w, o = {}) {
  const h = w * 0.39, L = LWp(w * 0.009), by = yb - h * 0.08;
  ctx.save(); if (o.wob) { ctx.translate(x, yb); ctx.rotate(Math.sin(t * 50) * 0.012 * o.wob); ctx.translate(-x, -yb); }
  [-0.42, 0.42].forEach(k => { ctx.beginPath(); ctx.moveTo(x + k * w - w * 0.015, by); ctx.lineTo(x + k * w + w * 0.015, by); ctx.lineTo(x + k * w + w * 0.02 * Math.sign(k), yb); ctx.lineTo(x + k * w - w * 0.005, yb); ctx.closePath(); ol('#a36a3a', L); });
  rr(x - w * 0.45, by - h * 0.97, w * 0.9, h * 0.62, h * 0.14); ol('#cf6a42', L);
  rr(x - w * 0.47, by - h * 0.44, w * 0.94, h * 0.44, h * 0.1); ol('#b85634', L);
  for (let i = 0; i < 3; i++) { rr(x - w * 0.37 + i * w * 0.247, by - h * 0.56, w * 0.245, h * 0.2, h * 0.08); ol('#da7a50', L); }
  for (let i = 0; i < 5; i++) {
    const cx = x - w * 0.32 + i * w * 0.16, cy = by - h * 0.72, cs = w * 0.07, tilt = (i - 2) * 0.06;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt); rr(-cs, -cs, cs * 2, cs * 1.9, cs * 0.45); ol(i === 2 ? '#e0855c' : (i % 2 ? '#f1d9c4' : '#c96644'), L);
    if (i === 2) { ell(0, -cs * 0.05, cs * 0.62, cs * 0.62); ctx.lineWidth = Math.max(1.5, cs * 0.12); ctx.strokeStyle = '#ffd23a'; ctx.stroke(); ell(-cs * 0.22, -cs * 0.22, cs * 0.08, cs * 0.12); ctx.fillStyle = '#ffd23a'; ctx.fill(); ell(cs * 0.22, -cs * 0.22, cs * 0.08, cs * 0.12); ctx.fill(); ctx.beginPath(); ctx.arc(0, -cs * 0.02, cs * 0.36, 0.4, Math.PI - 0.4); ctx.stroke(); }
    ctx.restore();
  }
  [-1, 1].forEach(k => { rr(x + k * w * 0.44 - w * 0.06, by - h * 0.66, w * 0.12, h * 0.66, h * 0.12); ol('#c45e3a', L); });
  if (w > 160) { ctx.fillStyle = 'rgba(255,230,210,.35)'; for (let i = 0; i < 90; i++) { const px = x + (R(i) - 0.5) * w * 0.9, py = by - R(i * 3) * h * 0.9; ell(px, py, w * 0.004 + 0.6, w * 0.004 + 0.6); ctx.fill(); } }
  ctx.restore();
}

// ---------- СПОРТКАР: оранжевое купе без логотипа, царапина на диске ----------
function carObj(t, x, yb, w, o = {}) {
  const h = w * 0.27, r = w * 0.095, L = LWp(w * 0.008);
  ctx.save(); ctx.translate(x, yb); if (o.flip) ctx.scale(-1, 1); if (o.wob) ctx.rotate(Math.sin(t * 50) * 0.01 * o.wob);
  shadowPx(0, 0, w * 0.55);
  ctx.beginPath(); ctx.moveTo(-w / 2, -r * 0.6); ctx.lineTo(-w * 0.5, -h * 0.55); ctx.quadraticCurveTo(-w * 0.44, -h * 0.66, -w * 0.34, -h * 0.68);
  ctx.quadraticCurveTo(-w * 0.16, -h * 1.0, w * 0.04, -h * 0.98); ctx.quadraticCurveTo(w * 0.2, -h * 0.94, w * 0.3, -h * 0.62);
  ctx.quadraticCurveTo(w * 0.46, -h * 0.56, w * 0.5, -h * 0.36); ctx.lineTo(w * 0.5, -r * 0.5); ctx.closePath(); ol('#ff7a1a', L);
  ctx.beginPath(); ctx.moveTo(-w * 0.27, -h * 0.68); ctx.quadraticCurveTo(-w * 0.13, -h * 0.92, w * 0.03, -h * 0.9); ctx.quadraticCurveTo(w * 0.15, -h * 0.86, w * 0.22, -h * 0.66); ctx.closePath(); ol('#26314a', L * 0.8);
  line([-w * 0.04, -h * 0.9, -w * 0.06, -h * 0.66], L, INK);
  ctx.beginPath(); ctx.moveTo(-w * 0.2, -h * 0.72); ctx.lineTo(-w * 0.1, -h * 0.86); ctx.lineWidth = Math.max(1.5, w * 0.008); ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
  line([-w * 0.48, -h * 0.4, w * 0.48, -h * 0.34], Math.max(1.5, w * 0.012), '#ff9a4a');
  line([-w * 0.06, -h * 0.64, -w * 0.08, -r * 0.8], L * 0.7, 'rgba(0,0,0,.45)');
  rr(w * 0.42, -h * 0.5, w * 0.07, h * 0.1, h * 0.04); ol('#fff6c0', L * 0.7);
  rr(-w * 0.5, -h * 0.55, w * 0.04, h * 0.1, h * 0.03); ol('#ff3030', L * 0.7);
  rr(-w * 0.2, -h * 0.4, w * 0.1, h * 0.06, h * 0.03); ctx.fillStyle = '#2a2a33'; ctx.fill();
  [-0.31, 0.31].forEach((k, j) => {
    const cx = k * w, cy = -r; ell(cx, cy, r * 1.12, r * 1.12); ctx.fillStyle = '#1a1a20'; ctx.fill();
    ell(cx, cy, r, r); ol('#202026', L); ell(cx, cy, r * 0.64, r * 0.64); ol('#d4d8e0', L * 0.8);
    for (let i = 0; i < 5; i++) { const a = (o.spin || 0) + i * Math.PI * 2 / 5; line([cx, cy, cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6], Math.max(1.5, r * 0.12), '#9aa0ac'); }
    ell(cx, cy, r * 0.14, r * 0.14); ol('#5c616c', L * 0.5);
    if (j === 1) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(o.spin || 0); line([r * 0.2, -r * 0.5, r * 0.45, -r * 0.3, r * 0.38, -r * 0.18], Math.max(1.5, r * 0.06), '#ffffff'); ctx.restore(); }
  });
  ctx.restore();
}
function shadowPx(x, y, w) { ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.12); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-w, -w, 2 * w, 2 * w); ctx.restore(); }

// ---------- ВЕНИК: соломенный, красная перевязка ----------
// (x, yb) — низ метёлки, s: длина 400*s, rot — наклон вокруг низа
function broomObj(t, x, yb, s, rot = 0, o = {}) {
  const L = LWp(5 * s);
  ctx.save(); ctx.translate(x, yb); ctx.rotate(rot);
  thick([0, -120 * s, 0, -400 * s], 14 * s, '#c98d4e');
  ctx.beginPath(); ctx.moveTo(-26 * s, -130 * s); ctx.lineTo(26 * s, -130 * s); ctx.lineTo(70 * s, 0); ctx.quadraticCurveTo(0, 10 * s, -70 * s, 0); ctx.closePath(); ol('#e8c25a', L);
  for (let i = 0; i < 9; i++) { const k = (i - 4) / 4; line([k * 20 * s, -118 * s, k * 62 * s, -4 * s], Math.max(1, 2.4 * s), '#b8903a'); }
  rr(-30 * s, -128 * s, 60 * s, 18 * s, 4 * s); ol('#e0302a', L);
  rr(-24 * s, -146 * s, 48 * s, 12 * s, 4 * s); ol('#c99a52', L * 0.8);
  ctx.restore();
}

// ---------- второстепенные ----------
// простой человечек: (x, y) — центр головы
function npc(t, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  if (o.body !== false) { rr(-70, 60, 140, 220, 50); ol(o.shirt || '#ffffff'); if (o.apron) { rr(-46, 90, 92, 190, 14); ol(o.apron, 5); if (o.logo) { ell(0, 140, 12, 17); ol('#6b3b1c', 3); } } if (o.badge) { rr(10, 100, 50, 22, 4); ol('#ffffff', 3); text(o.badge, 35, 111, 10, INK, 'rgba(0,0,0,0)', 'center', 0.01); } }
  ell(0, 0, 58, 64); ol(o.skin || '#f2c29a');
  ctx.beginPath(); ctx.arc(0, -10, 60, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(50, -24); ctx.quadraticCurveTo(0, -40, -54, -24); ctx.closePath(); ol(o.hair || '#4a3020', 5);
  if (o.cap) { ctx.beginPath(); ctx.arc(0, -22, 58, Math.PI, 0); ctx.closePath(); ol(o.cap, 5); rr(-10, -30, 86, 14, 7); ol(o.cap, 5); }
  const ex = o.eyeX || 0;
  [-1, 1].forEach(k => { ell(k * 22, 4, 12 * (o.eyeBig || 1), 14 * (o.eyeBig || 1)); ol('#fff', 4); ell(k * 22 + ex * 5, 6, 6, 6); ctx.fillStyle = INK; ctx.fill(); });
  if (o.glasses) { rr(-40, -10, 36, 28, 8); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); rr(4, -10, 36, 28, 8); ctx.stroke(); }
  const m = o.mouth || 'smile';
  if (m === 'smile') { ctx.beginPath(); ctx.arc(0, 26, 16, 0.3, Math.PI - 0.3); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'o') { ell(0, 38, 9, 12); ol('#6a1f1f', 4); }
  else if (m === 'open') { ell(0, 36, 14, 11); ol('#6a1f1f', 4); }
  else line([-12, 36, 12, 36], 4, INK);
  if (o.sweat) { ctx.beginPath(); ctx.moveTo(56, -20); ctx.quadraticCurveTo(66, 0, 56, 4); ctx.quadraticCurveTo(46, 0, 56, -20); ol('#bfe6ff', 3); }
  ctx.restore();
}
function pigeon(t, x, y, s, flip = false) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (flip ? -1 : 1), s); const peck = Math.max(0, Math.sin(t * 7)) * 0.3;
  ell(0, 0, 46, 30); ol('#9aa3b5'); ell(-10, -4, 26, 16, 0.2); ol('#7d869a', 4);
  ctx.save(); ctx.translate(36, -20); ctx.rotate(peck); ell(0, 0, 18, 18); ol('#7c8aa6'); ell(6, -4, 4, 4); ctx.fillStyle = '#ff8a1a'; ctx.fill(); ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(28, 4); ctx.lineTo(16, 8); ctx.closePath(); ol('#e8b04a', 3); ctx.restore();
  ell(28, -6, 10, 6); ctx.fillStyle = 'rgba(120,200,160,.6)'; ctx.fill();
  line([-6, 28, -6, 44], 4, '#e06a4a'); line([8, 28, 8, 44], 4, '#e06a4a');
  ctx.restore();
}
function cat(t, x, y, s, o = {}) { // сидящая рыжая кошка; (x, y) — низ
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const fr = o.fright || 0;
  ctx.beginPath(); ctx.moveTo(40, -10); ctx.quadraticCurveTo(90, -30 - fr * 60, 70, -90 - fr * 60); ctx.lineWidth = 16; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = '#ff9a3a'; ctx.stroke();
  ell(0, -50, 46 + fr * 8, 52 + fr * 10); ol('#ff9a3a');
  ell(0, -120, 40, 36); ol('#ff9a3a');
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(k * 34, -136); ctx.lineTo(k * 26, -172 - fr * 10); ctx.lineTo(k * 8, -150); ctx.closePath(); ol('#ff9a3a', 5); });
  [-1, 1].forEach(k => { if (fr > 0.5) { ell(k * 15, -122, 11, 12); ol('#fff', 4); ell(k * 15, -122, 3, 3); ctx.fillStyle = INK; ctx.fill(); } else { ctx.beginPath(); ctx.arc(k * 15, -122, 8, Math.PI + 0.3, -0.3); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); } });
  ell(0, -108, 4, 3); ctx.fillStyle = '#e05a7a'; ctx.fill();
  if (fr > 0.5) { ell(0, -96, 7, 9); ol('#6a1f1f', 3); }
  line([-30, -100, -60, -104], 2, INK); line([30, -100, 60, -104], 2, INK);
  ctx.restore();
}

// ---------- окружения ----------
// улица у кофейни «ЗЁРНЫШКО» (в метрах; столик — x = 4)
function envCafe(t, o = {}) {
  skyFill(SKY_DAY); glow(560, 160, 260, 'rgba(255,240,190,.55)');
  skyline(5, 760 + (P - 30) * 0.3, 'rgba(130,160,200,.45)', 0.8, -(GX - 360) * 0.1);
  bld(-22, 13, 18, '#e9c7a4', { seed: 1 }); bld(-8, 13, 16, '#f3e2c9', { seed: 2, skipBelow: 1 }); bld(14, 16, 17, '#cfdcf0', { seed: 3, skipBelow: 1 }); bld(30, 14, 20, '#e7b7a3', { seed: 4 });
  // фасад кофейни
  rr(X(-13.5), Y(3.6), 11.5 * P, 3.6 * P, 3); ol('#7fd9bd', LWp(P * 0.1));
  rr(X(-12.5), Y(3.3), 9.5 * P, 0.9 * P, 3); ol('#3b2416', LWp(P * 0.08));
  if (P > 6) text('ЗЁРНЫШКО', X(-7.75), Y(2.85), Math.max(6, P * 0.55), '#ffe8c4', 'rgba(0,0,0,0)', 'center', 0.01);
  rr(X(-12), Y(2.2), 5 * P, 1.4 * P, 3); ol('#d8f1ff', LWp(P * 0.08)); rr(X(-6.5), Y(2.4), 3.6 * P, 2.4 * P, 3); ol('#cfeaff', LWp(P * 0.08));
  rr(X(-12.3), Y(0.95), 5.6 * P, 0.2 * P, 2); ol('#a3714a', LWp(P * 0.06)); // подоконник-стойка
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(X(-13.5 + i * 1.44), Y(3.6)); ctx.lineTo(X(-13.5 + (i + 1) * 1.44), Y(3.6)); ctx.lineTo(X(-13.5 + (i + 0.5) * 1.44), Y(3.15)); ctx.closePath(); ol(i % 2 ? '#ffffff' : '#5fcaa8', LWp(P * 0.05)); }
  if (o.barista !== false && P > 8) npc(t, X(-9.3), Y(1.75), P / 260, { shirt: '#ffffff', apron: '#5fcaa8', logo: true, hair: '#2a1a12', cap: '#5fcaa8', mouth: o.baristaMouth || 'smile', eyeX: 0.6 });
  // тротуар и дорога
  ctx.fillStyle = '#cbc3b6'; ctx.fillRect(X(-200), GY, 400 * P + 800, 40 + 1.5 * P);
  ctx.fillStyle = '#5c5f68'; ctx.fillRect(X(-200), GY + 40 + 1.5 * P, 400 * P + 800, 2000);
  line([X(-200), GY, X(200), GY], LWp(P * 0.08), INK);
  for (let i = -20; i < 20; i++) { ctx.fillStyle = '#f2f2f2'; ctx.fillRect(X(i * 6), GY + 40 + 1.5 * P + 6 * P * 0.5 + 10, 3 * P, Math.max(2, 0.2 * P)); }
  lamp(-15); lamp(10); if (P < 60) tree(-1.6, 6); tree(20, 7);
}
// столик террасы: ножка, столешница 0.75 м; br — разлом 0..1
function cafeTable(t, xm, br = 0, umbrella = 0) {
  const L = LWp(P * 0.06), x = X(xm), top = Y(0.75);
  if (umbrella < 1) { const u = umbrella, ux = x + u * 400, uy = Y(2.4) - u * 900; ctx.save(); ctx.translate(ux, uy); ctx.rotate(u * 3); line([0, 0, 0, 2.4 * P - 0.75 * P], Math.max(2, P * 0.05), '#ddd'); ctx.beginPath(); ctx.moveTo(-1.3 * P, 0.5 * P); ctx.quadraticCurveTo(0, -0.5 * P, 1.3 * P, 0.5 * P); ctx.closePath(); ol('#ffffff', L); ctx.beginPath(); ctx.moveTo(-0.45 * P, 0.15 * P); ctx.quadraticCurveTo(0, -0.4 * P, 0.45 * P, 0.15 * P); ctx.closePath(); ctx.fillStyle = '#5fcaa8'; ctx.fill(); ctx.restore(); }
  if (br <= 0) {
    line([x, top, x, Y(0)], Math.max(2, P * 0.06), '#555'); line([x - 0.3 * P, Y(0), x + 0.3 * P, Y(0)], Math.max(2, P * 0.05), '#555');
    rr(x - 0.4 * P, top - 0.05 * P, 0.8 * P, 0.07 * P, 2); ol('#ffffff', L);
    [-1, 1].forEach(k => { const cx = x + k * 0.85 * P; line([cx, Y(0.45), cx, Y(0), cx + k * 0.25 * P, Y(0)], Math.max(2, P * 0.04), '#666'); line([cx - k * 0.2 * P, Y(0.45), cx + k * 0.2 * P, Y(0.45), cx + k * 0.25 * P, Y(0.9)], Math.max(2, P * 0.04), '#666'); });
  } else {
    const k = br; ctx.save(); ctx.translate(x - 0.5 * P - k * 200, Y(0.2) + k * 30); ctx.rotate(-0.8 - k); rr(-0.4 * P, -0.04 * P, 0.4 * P, 0.07 * P, 2); ol('#ffffff', L); ctx.restore();
    ctx.save(); ctx.translate(x + 0.5 * P + k * 240, Y(0.2) + k * 30); ctx.rotate(0.9 + k); rr(0, -0.04 * P, 0.4 * P, 0.07 * P, 2); ol('#ffffff', L); ctx.restore();
  }
}
