// Гипермаркет «МЕГАЦЕНА»: зал, полки, ценники, тележка, товары, касса, шоурум.
// Мир в метрах (objs.js: P, GX, GY, X(), Y()). Цены зависят от времени: mult(t).

const JUMPS = [15, 25, 35, 45, 55];
const mult = t => t < 15 ? 1 : Math.pow(10, Math.min(5, Math.floor((t - 5) / 10)));
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const lastJump = t => { let j; JUMPS.forEach(a => { if (a <= t) j = a; }); return j; };
// цена с «перещёлкиванием» цифр после скачка
function flapNum(base, t, d = 0.5, m) {
  const v = fmt(base * (m || mult(t))), j = lastJump(t);
  if (m === undefined && j !== undefined && t < j + d) { const sd = Math.floor(t * 26); return v.replace(/\d/g, (c, i) => String(Math.floor(R(sd * 3 + i * 7 + base % 97) * 10))); }
  return v;
}
// поместить текст в ширину
function fitText(s, x, y, maxW, size, col, stroke = 'rgba(0,0,0,0)', sw = 0.01) {
  ctx.font = `900 ${size}px ${FONT}`; const k = Math.min(1, maxW / Math.max(1, ctx.measureText(s).width));
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k); text(s, 0, 0, size, col, stroke, 'center', sw); ctx.restore();
}
const CEIL = 14, HOR = 1.6; // высота потолка и линия горизонта (м)

// ---------- товары на полках ----------
const PAL = {
  food: ['#e94b3c', '#ffd23a', '#3fb56b', '#2f86ff', '#ff8a2a', '#ffffff', '#8c5a3c'],
  tech: ['#22252e', '#3a3f4e', '#e9edf3', '#2f86ff', '#11131a', '#ff4fd8'],
  sweet: ['#6a2bb8', '#ff5ea8', '#ffd23a', '#8c4a2a', '#e94b3c', '#33c8ff'],
};
const PRICES = { food: [49, 79, 99, 129, 149, 199, 299, 399], tech: [990, 1990, 2990, 4990, 7990, 9990], sweet: [59, 89, 100, 120, 159, 249] };
function product(x, by, pp, kind, sd) {
  const cols = PAL[kind], c = cols[Math.floor(R(sd) * cols.length)], ty = Math.floor(R(sd * 3 + 1) * 4), L = LWp(pp * 0.012);
  if (kind === 'tech') {
    if (ty < 2) { const w = 0.3 * pp, h = 0.32 * pp; rr(x - w / 2, by - h, w, h, 0.02 * pp); ol(c, L); rr(x - w * 0.38, by - h * 0.85, w * 0.76, h * 0.45, 0.01 * pp); ctx.fillStyle = cols[3]; ctx.fill(); }
    else if (ty === 2) { const w = 0.14 * pp, h = 0.26 * pp; rr(x - w / 2, by - h, w, h, w * 0.4); ol('#2a2d38', L); ell(x, by - h + 0.03 * pp, w * 0.4, 0.02 * pp); ctx.fillStyle = '#33c8ff'; ctx.fill(); }
    else { const w = 0.28 * pp, h = 0.2 * pp; rr(x - w / 2, by - h, w, h, 0.02 * pp); ol('#ffffff', L); rr(x - w / 2, by - h * 0.35, w, h * 0.12, 0); ctx.fillStyle = cols[3]; ctx.fill(); }
    return;
  }
  if (ty === 0) { const w = 0.22 * pp, h = 0.3 * pp; rr(x - w / 2, by - h, w, h, 0.015 * pp); ol(c, L); rr(x - w / 2, by - h * 0.62, w, h * 0.2, 0); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fill(); }
  else if (ty === 1) { const w = 0.1 * pp, h = 0.34 * pp; ctx.beginPath(); ctx.moveTo(x - w / 2, by); ctx.lineTo(x - w / 2, by - h * 0.65); ctx.quadraticCurveTo(x - w / 2, by - h * 0.78, x - w * 0.2, by - h * 0.85); ctx.lineTo(x - w * 0.2, by - h); ctx.lineTo(x + w * 0.2, by - h); ctx.lineTo(x + w * 0.2, by - h * 0.85); ctx.quadraticCurveTo(x + w / 2, by - h * 0.78, x + w / 2, by - h * 0.65); ctx.lineTo(x + w / 2, by); ctx.closePath(); ol(c, L); rr(x - w / 2, by - h * 0.5, w, h * 0.2, 0); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  else if (ty === 2) { const w = 0.13 * pp, h = 0.17 * pp; rr(x - w / 2, by - h, w, h, 0.02 * pp); ol(c, L); line([x - w / 2, by - h * 0.55, x + w / 2, by - h * 0.55], Math.max(1, pp * 0.012), 'rgba(255,255,255,.8)'); }
  else { const w = 0.24 * pp, h = 0.27 * pp; ctx.beginPath(); ctx.moveTo(x - w / 2, by); ctx.lineTo(x - w * 0.44, by - h); ctx.lineTo(x + w * 0.44, by - h); ctx.lineTo(x + w / 2, by); ctx.closePath(); ol(c, L); ell(x, by - h * 0.5, w * 0.26, h * 0.2); ctx.fillStyle = '#ffffff'; ctx.fill(); }
}
// ценник на полке
function shelfTag(x, y, pp, base, t, sd) {
  const w = 0.38 * pp, h = 0.13 * pp, j = lastJump(t), hot = j !== undefined && t > j && t < j + 0.7;
  rr(x - w / 2, y, w, h, 0.02 * pp); ol(hot ? '#ffffff' : '#ffe14d', LWp(pp * 0.008));
  if (pp > 70) fitText(flapNum(base, t) + ' ₽', x, y + h * 0.54, w * 0.9, h * 0.72, '#e3352a');
  if (hot) glow(x, y + h / 2, w, 'rgba(255,80,60,.6)', 1 - (t - j) / 0.7);
}
// ряд стеллажей. ox — экранный x для 0 м, by — низ, pp — пикселей в метре, [m0, m1] — метры
function shelves(t, ox, by, pp, m0, m1, kind, seed, o = {}) {
  const uw = 1.25, hh = 2.3, L = LWp(pp * 0.02);
  const k0 = Math.floor((-ox - 40) / (uw * pp)), k1 = Math.ceil((W + 40 - ox) / (uw * pp));
  for (let k = Math.max(k0, Math.floor(m0 / uw)); k <= Math.min(k1, Math.ceil(m1 / uw) - 1); k++) {
    const x = ox + k * uw * pp, w = uw * pp, kd = o.kinds ? o.kinds[((k % o.kinds.length) + o.kinds.length) % o.kinds.length] : kind;
    rr(x, by - hh * pp, w, hh * pp, 0.03 * pp); ol('#5d6577', L);
    rr(x + 0.04 * pp, by - hh * pp + 0.04 * pp, w - 0.08 * pp, (hh - 0.08) * pp, 0.02 * pp); ctx.fillStyle = '#7b8396'; ctx.fill();
    rr(x, by - (hh + 0.22) * pp, w, 0.22 * pp, 0.03 * pp); ol(kd === 'tech' ? '#2f86ff' : (kd === 'sweet' ? '#ff5ea8' : '#e94b3c'), L);
    for (let r = 0; r < 4; r++) {
      const sy = by - (0.1 + r * 0.55) * pp;
      if (pp > 10) for (let i = 0; i < 5; i++) product(x + (0.16 + i * 0.235) * pp, sy, pp, kd, seed + k * 31 + r * 7 + i);
      rr(x, sy, w, 0.06 * pp, 0.01 * pp); ol('#e9edf3', LWp(pp * 0.01));
      if (pp > 24 && !o.noTags) { const pr = PRICES[kd], b = pr[Math.floor(R(seed + k * 13 + r) * pr.length)]; shelfTag(x + w * 0.5, sy + 0.05 * pp, pp, b, t, k * 4 + r); }
    }
  }
}

// ---------- зал ----------
// o: kind, kinds, red (0..1), screen ['строка', ...], sx (м) — центр экрана, near (bool) — ближний ряд, rows — дальние ряды
function envMarket(t, o = {}) {
  const hy = Y(HOR), cy = Y(CEIL), L = LWp(P * 0.02);
  ctx.fillStyle = '#20263d'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = vgrad(cy, hy, [[0, '#2d3658'], [0.55, '#6a7598'], [1, '#d7dcea']]); ctx.fillRect(0, cy, W, hy - cy + 2);
  // потолок: фермы и линии ламп в перспективе
  for (let i = -12; i <= 12; i++) { const a = W / 2 + (GX + i * 6 * P - W / 2), b = W / 2 + (GX + i * 6 * P - W / 2) * 6; line([a, cy, b, hy + (cy - hy) * 6], Math.max(1, P * 0.03), 'rgba(70,80,115,.55)'); }
  [0.25, 0.4, 0.6, 0.85, 1.15, 1.6, 2.3, 3.4, 5].forEach((s, j) => {
    const y = hy + (cy - hy) * s, sp = 4 * P * s, ox = W / 2 + (GX - W / 2) * s;
    if (y < -40 || y > H + 40) return;
    line([0, y - 3 * s, W, y - 3 * s], Math.max(1, 4 * s), 'rgba(20,24,40,.6)');
    for (let x = ((ox % sp) + sp) % sp - sp; x < W + sp; x += sp) {
      rr(x - 0.9 * P * s, y, 1.8 * P * s, Math.max(2, 0.14 * P * s), 2); ctx.fillStyle = '#fffbe8'; ctx.fill();
      if (s > 0.35) glow(x, y + 4, 1.6 * P * s, 'rgba(255,245,210,.35)');
    }
  });
  // пол
  ctx.fillStyle = vgrad(hy, H, [[0, '#c4cad8'], [0.3, '#dfe3ec'], [1, '#eef0f5']]); ctx.fillRect(0, hy, W, H - hy);
  for (let i = -30; i <= 30; i++) { const x0 = GX + i * 1.2 * P; line([W / 2 + (x0 - W / 2) * 0.25, hy + (GY - hy) * 0.25, x0 + (x0 - W / 2) * 1.2, GY + (GY - hy) * 1.2], Math.max(1, P * 0.01), 'rgba(120,130,150,.25)'); }
  [0.35, 0.55, 0.8, 1.1, 1.5, 2.1].forEach(s => { const y = hy + (GY - hy) * s; line([0, y, W, y], Math.max(1, P * 0.008 * s), 'rgba(120,130,150,.22)'); });
  // дальние ряды стеллажей
  const rows = o.rows || [0.3, 0.45, 0.65];
  rows.forEach((s, j) => {
    const by = hy + (GY - hy) * s, ox = W / 2 + (GX - W / 2) * s, pp = P * s;
    shelves(t, ox, by, pp, -400, 400, o.kind || 'food', 50 + j * 100, { kinds: o.kinds || ['food', 'food', 'sweet', 'tech'], noTags: pp < 40 });
    ctx.fillStyle = `rgba(205,212,230,${0.5 * (1 - s)})`; ctx.fillRect(0, by - 2.6 * pp, W, 2.6 * pp + 2);
    if (o.people !== false && j === 1) for (let i = -6; i < 6; i++) { const px = ox + (i * 7.3 + 2) * pp + Math.sin(t * 0.5 + i) * pp; const s2 = pp * 1.7; ell(px, by + 0.2 * pp - s2 * 0.88, s2 * 0.1, s2 * 0.1); ctx.fillStyle = '#e8c0a0'; ctx.fill(); rr(px - s2 * 0.13, by + 0.2 * pp - s2 * 0.78, s2 * 0.26, s2 * 0.45, s2 * 0.06); ctx.fillStyle = ['#ff8a6a', '#6aa8ff', '#7ed39a', '#c59aff'][(i + 6) % 4]; ctx.fill(); }
  });
  // гигантский экран под потолком
  if (o.screen) { const s = o.screenS || 0.5, ox = W / 2 + (GX + (o.sx || 0) * P - W / 2) * s, w = 28 * P * s, h = 7.5 * P * s, y = hy + (Y(o.screenH || 13) - hy) * s; bigScreen(t, ox, y, w, h, o.screen, o.red || 0); }
  // подвесные таблички отделов
  if (o.signs !== false) { const s = 0.8, ox = W / 2 + (GX - W / 2) * s; const y = hy + (Y(7.2) - hy) * s; ['ПРОДУКТЫ', 'ЭЛЕКТРОНИКА', 'СЛАДОСТИ', 'АВТОСАЛОН'].forEach((n, i) => { for (let rep = -1; rep <= 1; rep++) { const x = ox + (i * 16 - 22 + rep * 64) * P * s; if (x < -200 || x > W + 200) continue; line([x - 1.4 * P * s, y - 2 * P * s, x - 1.4 * P * s, y], Math.max(1, 2 * s), '#888'); line([x + 1.4 * P * s, y - 2 * P * s, x + 1.4 * P * s, y], Math.max(1, 2 * s), '#888'); rr(x - 2 * P * s, y, 4 * P * s, 0.8 * P * s, 0.15 * P * s); ol(['#e94b3c', '#2f86ff', '#ff5ea8', '#ff7a1a'][i], LWp(P * 0.03)); if (P * s > 14) fitText(n, x, y + 0.42 * P * s, 3.6 * P * s, 0.42 * P * s, '#ffffff'); } }); }
  // ближний ряд
  if (o.near !== false) shelves(t, GX, GY, P, o.m0 === undefined ? -400 : o.m0, o.m1 === undefined ? 400 : o.m1, o.kind || 'food', 7, { kinds: o.kinds, noTags: o.noTags });
  // красная тревога
  if (o.red > 0) {
    grade('#ff2020', o.red * 0.45, 'source-over');
    for (let i = 0; i < 3; i++) { const a = t * 9 + i * 2.1; beam(W * (0.2 + i * 0.3), 0, Math.sin(a) * 0.9, 900, 30, 360, 'rgba(255,60,40,.9)', o.red * 0.35); }
  }
}
function bigScreen(t, x, y, w, h, lines, red = 0) {
  rr(x - w / 2 - 6, y - 6, w + 12, h + 12, 10); ol('#1a1d2a', LWp(w * 0.01) + 1);
  rr(x - w / 2, y, w, h, 6); ctx.fillStyle = red > 0.3 && Math.sin(t * 20) > 0 ? '#5a0a0a' : '#0a0f1e'; ctx.fill();
  ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffffff'; for (let i = 0; i < h; i += 4) ctx.fillRect(x - w / 2, y + i, w, 1); ctx.restore();
  const n = lines.length; lines.forEach((s, i) => fitText(s, x, y + h * (i + 0.5) / n, w * 0.9, h / n * 0.62, i === n - 1 ? '#ffd23a' : '#ffffff', INK, h / n * 0.08));
  glow(x, y + h / 2, w * 0.6, red > 0 ? 'rgba(255,60,40,.35)' : 'rgba(80,160,255,.25)');
}

// ---------- товары крупно ----------
// (x, y) — низ по центру; sz — пикселей в метре
function itemObj(name, x, y, sz, rot = 0) {
  const L = LWp(sz * 0.02) + 0.5;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  if (name === 'coffee') { const w = 0.17 * sz, h = 0.27 * sz; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -h * 0.85); ctx.lineTo(-w * 0.4, -h); ctx.lineTo(w * 0.4, -h); ctx.lineTo(w / 2, -h * 0.85); ctx.lineTo(w / 2, 0); ctx.closePath(); ol('#7a4a2a', L); line([-w * 0.42, -h * 0.9, w * 0.42, -h * 0.9], L, '#5a3418'); ell(0, -h * 0.45, w * 0.3, w * 0.3); ol('#f3e2c9', L); ell(0, -h * 0.45, w * 0.1, w * 0.16, 0.3); ctx.fillStyle = '#7a4a2a'; ctx.fill(); }
  else if (name === 'pizza') { const w = 0.38 * sz, h = 0.07 * sz; rr(-w / 2, -h, w, h, 0.01 * sz); ol('#fff4e0', L); rr(-w / 2, -h, w, h * 0.35, 0.01 * sz); ctx.fillStyle = '#e94b3c'; ctx.fill(); ctx.beginPath(); ctx.moveTo(-w * 0.1, -h * 0.15); ctx.lineTo(w * 0.12, -h * 0.15); ctx.lineTo(0, -h * 0.62); ctx.closePath(); ctx.fillStyle = '#ffb020'; ctx.fill(); }
  else if (name === 'chips') { const w = 0.22 * sz, h = 0.3 * sz; ctx.beginPath(); ctx.moveTo(-w / 2, -h * 0.06); for (let i = 0; i <= 6; i++) ctx.lineTo(-w / 2 + i * w / 6, -h * (i % 2 ? 0 : 0.06)); ctx.quadraticCurveTo(w * 0.56, -h / 2, w / 2, -h * 0.94); for (let i = 6; i >= 0; i--) ctx.lineTo(-w / 2 + i * w / 6, -h * (i % 2 ? 1 : 0.94)); ctx.quadraticCurveTo(-w * 0.56, -h / 2, -w / 2, -h * 0.06); ol('#ffd23a', L); ell(0, -h * 0.5, w * 0.3, h * 0.2); ol('#e94b3c', L * 0.7); }
  else if (name === 'kettle') { const w = 0.22 * sz, h = 0.24 * sz; ctx.beginPath(); ctx.moveTo(-w * 0.5, 0); ctx.lineTo(-w * 0.38, -h); ctx.lineTo(w * 0.38, -h); ctx.lineTo(w * 0.5, 0); ctx.closePath(); ol('#ffffff', L); ctx.beginPath(); ctx.moveTo(w * 0.45, -h * 0.3); ctx.quadraticCurveTo(w * 0.8, -h * 0.5, w * 0.42, -h * 0.9); ctx.lineWidth = Math.max(2, sz * 0.03); ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-w * 0.4, -h * 0.7); ctx.lineTo(-w * 0.7, -h * 0.85); ctx.lineTo(-w * 0.62, -h * 0.75); ctx.closePath(); ol('#ffffff', L); rr(-w * 0.2, -h * 0.55, w * 0.1, h * 0.35, 2); ctx.fillStyle = '#33c8ff'; ctx.fill(); rr(-w * 0.55, -h * 0.06, w * 1.1, h * 0.1, 3); ol('#3a3f4e', L * 0.7); }
  else if (name === 'phones') { const r = 0.12 * sz; ctx.beginPath(); ctx.arc(0, -r * 0.9, r, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = Math.max(3, sz * 0.035); ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -r * 0.9, r, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = Math.max(1.5, sz * 0.018); ctx.strokeStyle = '#e94b3c'; ctx.stroke(); [-1, 1].forEach(k => { rr(k * r - r * 0.32, -r * 0.95, r * 0.64, r * 0.9, r * 0.25); ol('#22252e', L); }); }
  else if (name === 'speaker') { const w = 0.13 * sz, h = 0.2 * sz; rr(-w / 2, -h, w, h, w * 0.35); ol('#2f3444', L); for (let i = 1; i < 5; i++) line([-w * 0.4, -h * i / 5, w * 0.4, -h * i / 5], Math.max(1, sz * 0.006), '#4b5163'); ell(0, -h + 0.02 * sz, w * 0.36, 0.015 * sz); ctx.fillStyle = '#33e0ff'; ctx.fill(); glow(0, -h, w, 'rgba(50,224,255,.5)'); }
  else if (name === 'choco') { const w = 0.22 * sz, h = 0.08 * sz; rr(-w / 2, -h, w, h, 0.012 * sz); ol('#6a2bb8', L); rr(-w * 0.1, -h, w * 0.2, h, 0); ctx.fillStyle = '#ffd23a'; ctx.fill(); rr(w * 0.36, -h, w * 0.14, h, 0.01 * sz); ctx.fillStyle = '#d8dde6'; ctx.fill(); rr(-w / 2, -h, w, h, 0.012 * sz); ctx.lineWidth = L; ctx.strokeStyle = INK; ctx.stroke(); ell(-w * 0.28, -h * 0.5, w * 0.08, h * 0.25); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); }
  else if (name === 'console') { const w = 0.46 * sz, h = 0.32 * sz; rr(-w / 2, -h, w, h, 0.02 * sz); ol('#f4f6fb', L); rr(-w / 2, -h, w * 0.18, h, 0.02 * sz); ctx.fillStyle = '#2f5bff'; ctx.fill(); rr(-w / 2, -h, w, h, 0.02 * sz); ctx.lineWidth = L; ctx.strokeStyle = INK; ctx.stroke();
    const gx = w * 0.12, gy = -h * 0.48, g = w * 0.22; ctx.beginPath(); ctx.moveTo(gx - g, gy - g * 0.3); ctx.quadraticCurveTo(gx, gy - g * 0.6, gx + g, gy - g * 0.3); ctx.quadraticCurveTo(gx + g * 1.4, gy + g * 0.7, gx + g * 0.8, gy + g * 0.6); ctx.quadraticCurveTo(gx, gy + g * 0.1, gx - g * 0.8, gy + g * 0.6); ctx.quadraticCurveTo(gx - g * 1.4, gy + g * 0.7, gx - g, gy - g * 0.3); ol('#22252e', L * 0.8);
    ell(gx - g * 0.5, gy, g * 0.14, g * 0.14); ctx.fillStyle = '#ffffff'; ctx.fill(); ell(gx + g * 0.5, gy, g * 0.14, g * 0.14); ctx.fillStyle = '#ff4fd8'; ctx.fill(); }
  else if (name === 'can') { const w = 0.09 * sz, h = 0.14 * sz; rr(-w / 2, -h, w, h, 0.01 * sz); ol('#e94b3c', L); line([-w / 2, -h * 0.5, w / 2, -h * 0.5], Math.max(1, sz * 0.012), '#ffffff'); }
  else if (name === 'wallet') { const w = 0.2 * sz, h = 0.13 * sz; rr(-w / 2, -h, w, h, 0.02 * sz); ol('#6b3b1c', L); line([-w / 2, -h * 0.6, w * 0.3, -h * 0.6], L * 0.6, '#4a2810'); ell(w * 0.32, -h * 0.6, h * 0.12, h * 0.12); ol('#ffd23a', L * 0.6);
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-w * 0.2 + i * w * 0.15, -h * 1.02); ctx.rotate(-0.1 + i * 0.08); rr(-w * 0.18, -h * 0.3, w * 0.36, h * 0.4, 0.004 * sz); ol('#ec6a3c', L * 0.6); ctx.restore(); } }
  ctx.restore();
}
const CART = [[6.75, 'coffee', 300], [7.25, 'pizza', 350], [7.75, 'chips', 150], [8.95, 'kettle', 3000], [9.45, 'phones', 5000], [9.95, 'speaker', 6000]];
const SLOT = [[-0.22, 0.42], [0.12, 0.42], [-0.02, 0.6], [0.26, 0.6], [-0.26, 0.66], [0.06, 0.8]];
const DUMP = 29.8;
function cartItems(t) { return t >= DUMP ? [] : CART.filter(c => t >= c[0] + 0.35); }
function cartTotal(t) { return cartItems(t).reduce((s, c) => s + c[2], 0) * mult(t); }

// экран тележки: (x, y) — центр, w — ширина
function cartScreen(t, x, y, w, o = {}) {
  const h = w * 0.58, tot = o.total === undefined ? cartTotal(t) : o.total, over = tot > 1000000;
  rr(x - w / 2, y - h / 2, w, h, w * 0.08); ol('#15182a', LWp(w * 0.04) + 1);
  rr(x - w * 0.44, y - h * 0.4, w * 0.88, h * 0.8, w * 0.05); ctx.fillStyle = over ? (Math.sin(t * 18) > 0 ? '#5a0a0a' : '#2a0606') : '#06221a'; ctx.fill();
  if (w > 40) fitText('В ТЕЛЕЖКЕ', x, y - h * 0.24, w * 0.8, h * 0.15, '#7dffb0');
  const s = o.str || (fmt(tot) + ' ₽');
  fitText(s, x, y + h * 0.04, w * 0.82, h * 0.3, over ? '#ff5a4a' : '#ffffff');
  if (over && w > 40) fitText('НЕ ХВАТАЕТ!', x, y + h * 0.27, w * 0.8, h * 0.15, '#ffd23a');
  glow(x, y, w * 0.6, over ? 'rgba(255,60,40,.3)' : 'rgba(90,255,170,.18)');
}
// тележка в мире. xm — центр корзины. o: ym, tip, dir, k (масштаб), items, spill (0..1), noScreen
function cartObj(t, xm, o = {}) {
  const k = o.k || 1.35, p = P * k, L = LWp(p * 0.014) + 0.5;
  ctx.save(); ctx.translate(X(xm), Y(o.ym || 0)); if (o.tip) ctx.rotate(o.tip); if (o.dir === -1) ctx.scale(-1, 1);
  const wr = 0.07 * p, spin = o.spin || 0;
  shadowPx(0, 0, 0.6 * p);
  [-0.36, 0.34].forEach(wx => { ell(wx * p, -wr, wr, wr); ol('#22252e', L); ell(wx * p, -wr, wr * 0.4, wr * 0.4); ctx.fillStyle = '#9aa0ac'; ctx.fill(); line([wx * p, -wr, wx * p + Math.cos(spin) * wr * 0.8, -wr + Math.sin(spin) * wr * 0.8], Math.max(1, p * 0.008), '#ffffff'); });
  line([-0.42 * p, -0.16 * p, 0.42 * p, -0.16 * p], Math.max(2, p * 0.022), '#b8c0cc'); // нижняя полка
  line([-0.36 * p, -wr, -0.4 * p, -0.36 * p], Math.max(2, p * 0.02), '#b8c0cc'); line([0.34 * p, -wr, 0.4 * p, -0.36 * p], Math.max(2, p * 0.02), '#b8c0cc');
  // товары внутри
  (o.items || []).forEach((c, i) => { const sl = SLOT[i % SLOT.length]; itemObj(c[1], sl[0] * p, -sl[1] * p, p * 1.1, (R(i) - 0.5) * 0.5); });
  // корзина (решётка)
  const bx0 = -0.5, bx1 = 0.52, by0 = 0.38, by1 = 0.95;
  ctx.beginPath(); ctx.moveTo(bx0 * p, -by1 * p); ctx.lineTo(bx1 * p, -by1 * p); ctx.lineTo(0.42 * p, -by0 * p); ctx.lineTo(-0.4 * p, -by0 * p); ctx.closePath();
  ctx.fillStyle = 'rgba(227,53,42,.18)'; ctx.fill(); ctx.lineWidth = Math.max(2, p * 0.026); ctx.strokeStyle = '#e3352a'; ctx.stroke();
  for (let i = 1; i < 8; i++) { const f = i / 8; line([lerp(bx0, bx1, f) * p, -by1 * p, lerp(-0.4, 0.42, f) * p, -by0 * p], Math.max(1, p * 0.008), 'rgba(227,53,42,.8)'); }
  for (let i = 1; i < 4; i++) { const f = i / 4; line([lerp(bx0, -0.4, f) * p, -lerp(by1, by0, f) * p, lerp(bx1, 0.42, f) * p, -lerp(by1, by0, f) * p], Math.max(1, p * 0.008), 'rgba(227,53,42,.8)'); }
  rr(bx0 * p - 2, -by1 * p - p * 0.02, (bx1 - bx0) * p + 4, p * 0.04, p * 0.02); ol('#e3352a', L * 0.6);
  // ручка
  line([bx0 * p, -by1 * p, -0.64 * p, -1.1 * p], Math.max(2, p * 0.024), '#e3352a');
  line([-0.64 * p, -1.1 * p, -0.64 * p, -1.16 * p], Math.max(3, p * 0.05), '#22252e');
  if (!o.noScreen) cartScreen(t, -0.36 * p, -0.72 * p, 0.34 * p, o);
  ctx.restore();
}

// ---------- шоурум, касса, терминал ----------
function elTag(t, x, y, w, str, o = {}) { // электронный ценник: (x, y) — центр
  const h = w * (o.label ? 0.62 : 0.42);
  rr(x - w / 2, y - h / 2, w, h, w * 0.06); ol('#f4f6fb', LWp(w * 0.025) + 1);
  rr(x - w * 0.45, y - h / 2 + w * 0.05, w * 0.9, h - w * 0.1, w * 0.04); ctx.fillStyle = o.red ? '#3a0606' : '#0d1220'; ctx.fill();
  if (o.label) { rr(x - w * 0.45, y - h / 2 + w * 0.05, w * 0.9, h * 0.3, w * 0.04); ctx.fillStyle = o.labelCol || '#ff3b6b'; ctx.fill(); fitText(o.label, x, y - h / 2 + w * 0.05 + h * 0.15, w * 0.82, h * 0.2, '#ffffff'); }
  fitText(str, x, y + (o.label ? h * 0.15 : 0), w * 0.82, h * (o.label ? 0.36 : 0.5), o.red ? '#ff5a4a' : '#ffe14d');
  if (o.strike) { ctx.save(); ctx.globalAlpha = 0.9; line([x - w * 0.42, y + h * 0.3, x + w * 0.42, y - h * 0.2], Math.max(3, w * 0.03), '#ff3b3b'); ctx.restore(); }
  glow(x, y, w * 0.7, o.red ? 'rgba(255,60,40,.35)' : 'rgba(255,225,77,.18)');
}
function showroom(t, xm, o = {}) { // подиум с машиной в мире; xm — центр
  const x = X(xm), L = LWp(P * 0.02);
  ell(x, GY, 3.4 * P, 0.35 * P); ol('#2a2f45', L); ell(x, GY - 0.06 * P, 3.2 * P, 0.3 * P); ctx.fillStyle = '#3a4060'; ctx.fill();
  line([x - 3.2 * P, GY - 0.06 * P, x + 3.2 * P, GY - 0.06 * P], Math.max(1, P * 0.02), '#ff4fd8');
  if (o.beams !== false) [-2.4, 0, 2.4].forEach((d, i) => beam(x + d * P, Y(7), (d > 0 ? 0.18 : d < 0 ? -0.18 : 0) * -1, 7 * P, 0.4 * P, 3 * P, 'rgba(255,240,200,.9)', 0.22 + 0.06 * Math.sin(t * 3 + i)));
  carObj(t, x, GY - 0.12 * P, 4.5 * P, { spin: o.spin || 0, flip: o.flip });
  ctx.save(); ctx.translate(0, 2 * (GY - 0.12 * P)); ctx.scale(1, -1); ctx.globalAlpha = 0.18; carObj(t, x, GY - 0.12 * P, 4.5 * P, { flip: o.flip }); ctx.restore();
}
function tagStand(t, xm, str, o = {}) { // стойка с ценником машины
  const x = X(xm); line([x, GY, x, Y(1.4)], Math.max(2, P * 0.04), '#9aa0ac'); rr(x - 0.25 * P, GY - 0.05 * P, 0.5 * P, 0.05 * P, 2); ctx.fillStyle = '#5c616c'; ctx.fill();
  elTag(t, x, Y(1.8), 1.3 * P * (o.k || 1), str, o);
}
function terminal(t, xm, ym, st = 'КАРТУ', o = {}) {
  const x = X(xm), y = Y(ym), w = 0.16 * P * (o.k || 1), h = w * 1.6;
  line([x, y, x, GY], Math.max(2, P * 0.03), '#5c616c');
  rr(x - w / 2, y - h, w, h, w * 0.15); ol('#22252e', LWp(w * 0.05) + 1);
  rr(x - w * 0.38, y - h * 0.9, w * 0.76, h * 0.45, w * 0.06); ctx.fillStyle = st === 'ОТКАЗ' ? '#c0201a' : (st === 'ОК' ? '#1d9a52' : '#1a3a6a'); ctx.fill();
  if (w > 26) fitText(st, x, y - h * 0.68, w * 0.7, w * 0.2, '#ffffff');
  for (let i = 0; i < 9; i++) { ell(x - w * 0.22 + (i % 3) * w * 0.22, y - h * 0.34 + Math.floor(i / 3) * h * 0.1, w * 0.06, w * 0.05); ctx.fillStyle = '#8a90a0'; ctx.fill(); }
}
// касса: лента [xm-1.2, xm+0.4], сканер у xm, кассир за кассой в xm+0.8, табло цены на стойке в xm-0.4
function checkout(t, xm, o = {}) {
  const L = LWp(P * 0.02);
  if (o.cashier !== false) { const s = 1.62 * P / 344; npc(t, X(xm + 0.8), Y(1.62) + 64 * s, s, { shirt: '#e3352a', cap: '#e3352a', hair: '#5a3020', skin: '#f2c29a', mouth: o.cMouth || 'smile', eyeX: o.cEye || 0 }); }
  if (o.tag) line([X(xm - 0.4), Y(0.9), X(xm - 0.4), Y(2.4)], Math.max(2, P * 0.03), '#9aa0ac');
  rr(X(xm - 1.2), Y(0.92), 1.6 * P, 0.92 * P, 0.05 * P); ol('#e9edf3', L);
  rr(X(xm - 1.2), Y(0.92), 1.6 * P, 0.12 * P, 0.03 * P); ol('#2a2d38', L);
  for (let i = 0; i < 8; i++) { const x = X(xm - 1.2) + (((i * 0.2 - t * 0.6) % 1.6 + 1.6) % 1.6) * P; line([x, Y(0.9), x, Y(0.81)], Math.max(1, P * 0.01), '#4b5163'); }
  rr(X(xm - 0.05), Y(0.95), 0.3 * P, 0.05 * P, 2); ctx.fillStyle = 'rgba(255,40,40,.8)'; ctx.fill(); glow(X(xm + 0.1), Y(0.95), 0.35 * P, 'rgba(255,40,40,.4)');
  rr(X(xm - 1.05), Y(0.6), 1.3 * P, 0.1 * P, 2); ctx.fillStyle = '#e3352a'; ctx.fill();
  if (o.tag) elTag(t, X(xm - 0.4), Y(2.75), 1.25 * P, o.tag, { label: 'К ОПЛАТЕ', labelCol: '#e3352a', red: o.tagRed });
}
function pedestal(t, xm, o = {}) {
  const x = X(xm), h = 1.0 * P, w = 0.9 * P;
  beam(x, Y(6), 0, 6 * P, 0.3 * P, 1.8 * P, 'rgba(160,200,255,.9)', 0.3);
  ell(x, GY, w * 0.6, 0.1 * P); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fill();
  rr(x - w / 2, GY - h, w, h, 0.04 * P); ol('#2a2f45', LWp(P * 0.02)); line([x - w / 2, GY - h + 0.08 * P, x + w / 2, GY - h + 0.08 * P], Math.max(2, P * 0.03), '#33e0ff');
  glow(x, GY - h, w, 'rgba(80,200,255,.4)');
  if (!o.empty) itemObj('console', x, GY - h, P * 1.2);
}
