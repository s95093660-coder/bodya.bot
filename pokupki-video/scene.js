// «Я получил 1 000 000 рублей, но каждая моя покупка увеличивается в 100 раз!» — 73.3 с, 9:16.
// render(t) рисует кадр в момент t. Использует lib.js, env.js, chars.js, objs.js.

const TOTAL = 73.3;
const VO = [['01', 0.3], ['02', 6.1], ['03', 7.5], ['04', 14.2], ['05', 17.4], ['06', 25.8], ['07', 28.5], ['08', 37.1], ['09', 42.1], ['10', 45.6], ['11', 51.8], ['12', 54.1], ['13', 63.5], ['14', 65.3], ['15', 71.4]];
const N = s => s.replace(/(\d) (\d)/g, '$1 $2');
const SUBS = [
  [0.3, 1.75, 'Я получил миллион рублей.'], [1.95, 3.1, 'Но каждая моя покупка'], [3.1, 4.1, 'через 5 секунд'], [4.1, 5.85, N('становится в 100 раз больше!')],
  [6.1, 7.45, 'Кофе с собой, пожалуйста!'], [7.5, 8.4, N('300 рублей.')],
  [14.2, 15.7, 'Так… это даже круче,'], [15.7, 17.25, 'чем я думал!'],
  [17.4, 19.25, 'Самый дорогой телефон, пожалуйста!'],
  [25.8, 26.8, 'Теперь у меня'], [26.8, 28.4, 'самый большой экран в мире!'],
  [28.5, 30.4, 'О-о-о, мягенький…'], [30.55, 31.1, 'Беру!'],
  [37.1, 37.8, 'Ладно!'], [37.95, 38.85, 'Зато теперь'], [38.9, 40.3, 'мне точно не нужна мебель!'],
  [42.1, 42.75, 'Спорткар?'], [42.95, 44.0, N('800 000?')], [44.15, 44.7, 'Беру!'],
  [45.6, 46.4, 'Ну всё.'], [46.5, 48.3, 'Теперь я точно живу красиво!'],
  [51.8, 52.4, 'Кажется…'], [52.65, 53.9, 'я немного переборщил.'],
  [54.1, 54.62, 'Ничего!'], [54.72, 55.85, 'Сейчас всё уберу.'], [55.98, 57.15, 'Веник, пожалуйста!'],
  [63.5, 65.0, 'А-А-А-А!'],
  [65.3, 66.85, 'Он хотел купить себе всё.'], [67.1, 68.65, 'А на склад для всего этого'], [68.7, 71.2, N('у него осталось 19 600 ₽.')],
];
const BAL = [[0, 1000000], [8.05, 999700], [19.0, 899700], [30.6, 819700], [44.5, 19700], [56.7, 19600]];
const TIMERS = [8.5, 19.5, 31.0, 44.7, 57.2];
const WHIPS = [6.0, 17.3, 28.4, 42.0, 54.0];
const fmt = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
let CAP_Y = 1110, SHAKE = 0, TIMER_Y = 365, HUD_ON = true;

// ---------- помощники ----------
const zP = (t, a, b, p0, p1) => p0 * Math.pow(p1 / p0, smooth(clamp((t - a) / (b - a))));
function growK(t, t0, dur) { const k = clamp((t - t0) / dur); return clamp(smooth(k) + 0.035 * Math.sin(k * Math.PI * 6) * (1 - k) * (k > 0 ? 1 : 0)); }
const hop = (t, t0, h = 40, d = 0.4) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
const wig = (t, f = 3, a = 1, ph = 0) => Math.sin(t * f + ph) * a;
function flash(t, t0, d = 0.18, col = '255,255,255') { if (t > t0 && t < t0 + d) { ctx.fillStyle = `rgba(${col},${1 - (t - t0) / d})`; ctx.fillRect(0, 0, W, H); } }
function bubble(x, y, w, h, tx, ty) { // облачко мысли
  for (let i = 0; i < 3; i++) { ell(lerp(tx, x, i / 3), lerp(ty, y + h / 2, i / 3), 8 + i * 6, 7 + i * 5); ol('#ffffff', 4); }
  ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ctx.ellipse(x + Math.cos(a) * w * 0.42, y + Math.sin(a) * h * 0.38, w * 0.2, h * 0.22, 0, 0, Math.PI * 2); } ctx.fillStyle = '#ffffff'; ctx.fill();
  ell(x, y, w * 0.5, h * 0.45); ctx.fill();
}
function qr(x, y, s) { rr(x - s / 2, y - s / 2, s, s, 2); ol('#ffffff', 2); ctx.fillStyle = INK; for (let i = 0; i < 25; i++) if (R(i * 3 + 1) > 0.45) ctx.fillRect(x - s / 2 + 2 + (i % 5) * (s - 4) / 5, y - s / 2 + 2 + Math.floor(i / 5) * (s - 4) / 5, (s - 4) / 5, (s - 4) / 5); }
function priceTag(x, y, s, price, sub) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(CAM.t * 2) * 0.05);
  line([0, -40, 0, 0], 2, '#888'); rr(-62, 0, 124, sub ? 92 : 70, 10); ol('#ffffff', 4);
  text(price, 0, 24, 26, '#e3352a', 'rgba(0,0,0,0)', 'center', 0.01); if (sub) text(sub, 0, 52, 14, INK, 'rgba(0,0,0,0)', 'center', 0.01);
  qr(0, sub ? 76 : 52, 0, 0); ctx.restore();
}
function moneyRain(t, t0, n, col = 5000) { const k = t - t0; if (k < 0 || k > 1.6) return; for (let i = 0; i < n; i++) note(R(i) * W, -60 + k * (500 + R(i * 3) * 600), 70, k * 4 + i, col, clamp(1.6 - k)); }

// ---------- баланс, таймер, титры ----------
function balAt(t) { let i = 0; while (i < BAL.length - 1 && t >= BAL[i + 1][0]) i++; if (i === 0) return [BAL[0][1], 0, -9]; const v0 = BAL[i - 1][1], v1 = BAL[i][1], t1 = BAL[i][0], k = clamp((t - t1) / 0.7); return [k < 1 ? Math.round(lerp(v0, v1, smooth(k)) / 100) * 100 : v1, v0 - v1, t1]; }
function hud(t) {
  if (!HUD_ON || t < 6.05) return;
  const [v, d, t1] = balAt(t), pop = pulse(t, t1, 0.35), red = t - t1 < 0.9 && t >= t1;
  ctx.save(); ctx.translate(W / 2, 146); ctx.scale(1 + pop * 0.12, 1 + pop * 0.12);
  rr(-200, -50, 400, 100, 28); ctx.fillStyle = 'rgba(14,18,32,.9)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#f2c14e'; ctx.stroke();
  rr(-190, -40, 380, 80, 22); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(242,193,78,.6)'; ctx.stroke();
  text('БАЛАНС', 0, -24, 18, '#f2c14e', 'rgba(0,0,0,0)', 'center', 0.01);
  text(fmt(v) + ' ₽', 0, 14, 46, red ? '#ff8a7a' : '#ffffff', INK, 'center', 6);
  ctx.restore();
  const k = (t - t1) / 1.1;
  if (k >= 0 && k < 1) { ctx.save(); ctx.globalAlpha = clamp(Math.min(k * 6, (1 - k) * 3)); plate('−' + fmt(d) + ' ₽', W / 2, 236 - k * 16, d > 50000 ? 40 : 30, '#e3352a', '#ffffff', -0.03, 1 + pulse(t, t1, 0.3) * 0.3); ctx.restore(); }
}
function countdown(t) {
  const t0 = TIMERS.find(a => t >= a && t < a + 5.55); if (t0 === undefined) return;
  const e = t - t0, y = TIMER_Y;
  ctx.save(); ctx.translate(W / 2, y);
  if (e < 5) {
    const n = 5 - Math.floor(e), f = e % 1, pop = 1 + 0.35 * Math.max(0, 1 - f / 0.18);
    ell(0, 0, 82, 82); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 70, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)); ctx.lineWidth = 13; ctx.strokeStyle = n <= 2 ? '#ff3b3b' : '#ffb020'; ctx.lineCap = 'round'; ctx.stroke();
    ctx.scale(pop, pop); text(String(n), 0, 6, 104, n <= 2 ? '#ff3b3b' : '#1d2b45', '#ffffff', 'center', 8);
  } else {
    const k = (e - 5) / 0.55, pop = 1 + 0.5 * (1 - k);
    ctx.globalAlpha = clamp((1 - k) * 3); ctx.scale(pop, pop);
    ell(0, 0, 82, 82); ol('#ff3b3b', 7); text('0', 0, 6, 104, '#ffffff', INK, 'center', 10);
    plate('×100', 0, 120, 44, '#ffd23a', INK, -0.05);
  }
  ctx.restore();
}
function wrap(s, maxW, size) {
  ctx.font = `900 ${size}px ${FONT}`; const words = s.split(' '), out = []; let cur = '';
  words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > maxW && cur) { out.push(cur); cur = w; } else cur = tst; });
  if (cur) out.push(cur); return out;
}
function captions(t) {
  const s = SUBS.find(q => t >= q[0] && t < q[1]); if (!s) return;
  const a = clamp(Math.min((t - s[0]) / 0.1, (s[1] - t) / 0.08)), size = 48;
  const lines = wrap(s[2], 600, size);
  ctx.save(); ctx.globalAlpha = a; const pop = 1 + 0.12 * (1 - clamp((t - s[0]) / 0.15));
  ctx.translate(W / 2, CAP_Y); ctx.scale(pop, pop);
  lines.forEach((l, i) => { ctx.font = `900 ${size}px ${FONT}`; const k = Math.min(1, 640 / ctx.measureText(l).width); ctx.save(); ctx.translate(0, (i - (lines.length - 1) / 2) * 58); ctx.scale(k, k); text(l, 0, 0, size, /\d|₽/.test(l) ? '#ffe14d' : '#ffffff', INK, 'center', 12); ctx.restore(); });
  ctx.restore();
}

// ---------- монтаж ----------
const MB = document.createElement('canvas'); MB.width = W; MB.height = H; const MBX = MB.getContext('2d');
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  CAM.t = t; setCam(1, W / 2, H / 2); CAP_Y = 1110; SHAKE = 0; TIMER_Y = 365; HUD_ON = true;
  const wc = WHIPS.find(c => t >= c - 0.1 && t < c + 0.16);
  let dx = 0;
  if (wc !== undefined) dx = t < wc ? -smooth((t - (wc - 0.1)) / 0.1) * W * 0.45 : (1 - smooth((t - wc) / 0.16)) * W * 0.55;
  ctx.save(); ctx.translate(dx, 0);
  scene(t);
  ctx.restore();
  if (SHAKE > 0) { MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(MB, Math.sin(t * 91) * SHAKE, Math.cos(t * 77) * SHAKE * 0.8); }
  if (wc !== undefined && Math.abs(dx) > 2) {
    MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0);
    ctx.globalAlpha = 0.28; for (let j = 1; j <= 4; j++) ctx.drawImage(MB, (dx > 0 ? 1 : -1) * j * Math.min(60, Math.abs(dx) * 0.12), 0); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 14; i++) ctx.fillRect(0, R(i + wc) * H, W, 2 + R(i * 3) * 8);
  }
  hud(t); countdown(t); captions(t);
}
function frame(t, q) { render(t); return cv.toDataURL('image/jpeg', q); }
function postWarm(a) { grade('#ffb050', a * 0.35, 'soft-light'); }

// ================= ОКРУЖЕНИЯ =================
function cityW(seed, x0, x1, hmin, hmax, o = {}) {
  let x = x0, i = 0;
  while (x < x1) { const w = (o.wmin || 14) + R(i + seed) * (o.wvar || 22), h = hmin + R(i * 3 + seed) * (hmax - hmin); bld(x + w / 2, w * 0.92, h, (o.cols || ['#e9c7a4', '#cfdcf0', '#f3e2c9', '#e7b7a3', '#d6e6d0'])[i % 5], { lit: o.lit, seed: i }); x += w; i++; }
}
function groundW(col = '#b9b2a6', road = true) {
  ctx.fillStyle = col; ctx.fillRect(-50, GY, W + 100, 2000); line([-50, GY, W + 50, GY], LWp(P * 0.08) + 1, INK);
  if (road) { ctx.fillStyle = '#5c5f68'; ctx.fillRect(-50, GY + Math.max(8, P * 1.5), W + 100, 2000); }
}
// магазин электроники «ГАДЖЕТ-ПЛАНЕТА» в атриуме (купол на 20 м)
function envStore(t, o = {}) {
  skyFill([[0, '#9fd6ff'], [1, '#e9f6ff']]);
  rr(X(-60), Y(21), 120 * P, 21 * P + 4, 4); ol('#f5f8fd', LWp(P * 0.08));
  for (let i = -6; i <= 6; i++) line([X(i * 10), Y(21), X(i * 10), Y(23)], LWp(P * 0.1), '#9fb4cc');
  line([X(-60), Y(21), X(60), Y(21)], LWp(P * 0.15) + 1, '#7d93ad');
  [6.5, 13].forEach(lv => { // галереи верхних этажей
    rr(X(-60), Y(lv + 0.4), 120 * P, 0.4 * P, 2); ol('#dfe6f0', LWp(P * 0.05));
    for (let i = -12; i < 12; i++) { rr(X(i * 5 + 0.4), Y(lv + 4.6), 4.2 * P, 3.8 * P, 3); ol(['#d9f1ff', '#ffe3ef', '#e8ffe9'][(i + 12) % 3], LWp(P * 0.05)); }
    line([X(-60), Y(lv + 1.4), X(60), Y(lv + 1.4)], LWp(P * 0.05), '#9aa3b0');
  });
  rr(X(-8), Y(5.8), 16 * P, 5.8 * P, 4); ol('#ffffff', LWp(P * 0.08));
  line([X(-8), Y(4.3), X(8), Y(4.3)], Math.max(2, P * 0.08), '#32e0ff'); glow(X(0), Y(4.3), 8 * P, 'rgba(50,224,255,.25)');
  if (P > 5 && P < 120) text('ГАДЖЕТ-ПЛАНЕТА', X(0), Y(5.05), Math.max(5, P * 0.62), '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
  [-1, 1].forEach(k => { for (let r = 0; r < 3; r++) { const sy = 1.2 + r * 0.6; line([X(k * 0.9), Y(sy), X(k * 7), Y(sy)], Math.max(1.5, P * 0.04), '#c8d2de'); for (let i = 0; i < 8; i++) { const px = k * (1.15 + i * 0.5); if (P > 12) { rr(X(px) - 0.06 * P, Y(sy + 0.34), 0.12 * P, 0.28 * P, 0.02 * P); ctx.fillStyle = RAINBOW[(i + r) % 4]; ctx.fill(); } } } });
  ctx.fillStyle = '#e4eaf3'; ctx.fillRect(-50, GY, W + 100, 2000); line([-50, GY, W + 50, GY], LWp(P * 0.06) + 1, INK);
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-50, GY + Math.max(4, P * 0.3), W + 100, Math.max(2, P * 0.05));
}
function storeCounter(xm) { rr(X(xm - 0.8), Y(1.05), 1.6 * P, 1.05 * P, 3); ol('#ffffff', LWp(P * 0.05)); line([X(xm - 0.8), Y(0.8), X(xm + 0.8), Y(0.8)], Math.max(2, P * 0.04), '#32e0ff'); rr(X(xm - 0.5), Y(1.17), 0.14 * P, 0.12 * P, 2); ol('#22252e', LWp(P * 0.02)); }
function glassTable(t, xm, br = 0) {
  const L = LWp(P * 0.03);
  if (br <= 0) { [-0.65, 0.65].forEach(k => line([X(xm + k), Y(0.78), X(xm + k), Y(0)], Math.max(2, P * 0.04), '#9aa3b0')); rr(X(xm - 0.8), Y(0.8), 1.6 * P, 0.05 * P, 2); ctx.fillStyle = 'rgba(170,225,255,.65)'; ctx.fill(); ctx.lineWidth = L; ctx.strokeStyle = INK; ctx.stroke(); return; }
  [-1, 1].forEach(k => { ctx.save(); ctx.translate(X(xm + k * 0.6) + k * br * 260, Y(0.4) + br * 80); ctx.rotate(k * (0.6 + br * 2)); rr(-0.4 * P, -0.03 * P, 0.8 * P, 0.05 * P, 2); ctx.fillStyle = 'rgba(170,225,255,.65)'; ctx.fill(); ctx.lineWidth = L; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); });
}
// гостиная (вырез дома), диван в xm = 0
function envLiving(t, o = {}) {
  skyFill(SKY_SUN); glow(560, 380, 300, 'rgba(255,220,150,.6)');
  skyline(11, H * 0.62, 'rgba(120,70,110,.35)', 0.9);
  if (P < 120) { bld(0, 16, 15.5, '#efe1cf', { skipBelow: 1, seed: 4 }); bld(-20, 12, 12, '#e7b7a3', { seed: 5 }); bld(20, 14, 18, '#cfdcf0', { seed: 6 }); }
  rr(X(-7), Y(2.8), 14 * P, 2.8 * P, 2); ol('#f3e6d6', LWp(P * 0.05));
  rr(X(-7.3), Y(3.1), 14.6 * P, 0.3 * P, 2); ol('#d8cbb8', LWp(P * 0.05));
  rr(X(1.5), Y(2.45), 2.0 * P, 1.55 * P, 3); ctx.fillStyle = vgrad(Y(2.45), Y(0.9), [[0, '#ff9a7a'], [1, '#ffe0a0']]); ctx.fill(); ctx.lineWidth = LWp(P * 0.04); ctx.strokeStyle = INK; ctx.stroke();
  line([X(2.5), Y(2.45), X(2.5), Y(0.9)], Math.max(2, P * 0.04), '#ffffff'); rr(X(1.4), Y(0.95), 2.2 * P, 0.1 * P, 2); ol('#ffffff', LWp(P * 0.03));
  rr(X(-0.6), Y(2.25), 1.2 * P, 0.7 * P, 2); ol('#ffffff', LWp(P * 0.04)); ell(X(-0.25), Y(1.85), 0.2 * P, 0.2 * P); ctx.fillStyle = '#ff8a5a'; ctx.fill(); rr(X(0.0), Y(2.05), 0.4 * P, 0.4 * P, 2); ctx.fillStyle = '#5fcaa8'; ctx.fill();
  line([X(-1.7), Y(0), X(-1.7), Y(1.7)], Math.max(2, P * 0.03), '#333'); ctx.beginPath(); ctx.moveTo(X(-2.0), Y(1.6)); ctx.lineTo(X(-1.4), Y(1.6)); ctx.lineTo(X(-1.55), Y(1.9)); ctx.lineTo(X(-1.85), Y(1.9)); ctx.closePath(); ol('#fff3d0', LWp(P * 0.03)); glow(X(-1.7), Y(1.6), 1.2 * P, 'rgba(255,220,150,.3)');
  rr(X(3.7), Y(0.5), 0.6 * P, 0.5 * P, 0.1 * P); ol('#e8e0d4', LWp(P * 0.03)); for (let i = 0; i < 6; i++) { ell(X(4.0 + (i - 2.5) * 0.15), Y(0.9 + R(i) * 0.4), 0.15 * P, 0.4 * P, (i - 2.5) * 0.3); ol('#5cbf5a', LWp(P * 0.025)); }
  ctx.fillStyle = '#c99a6a'; ctx.fillRect(X(-7), GY, 14 * P, 0.25 * P + 1);
  for (let i = 0; i < 14; i++) line([X(-7 + i), GY, X(-7 + i), GY + 0.25 * P], 1, 'rgba(90,50,20,.35)');
  ctx.fillStyle = '#8a6a50'; ctx.fillRect(-50, GY + 0.25 * P, W + 100, 2000);
  line([X(-7), GY, X(7), GY], LWp(P * 0.04), INK);
}
// автосалон ночью, машина в xm = 0
function envShowroom(t, o = {}) {
  skyFill([[0, '#0b0e24'], [1, '#2a1846']]);
  skyline(21, GY - 2 * P, 'rgba(60,40,110,.8)', 1.1); for (let i = 0; i < 60; i++) { ctx.fillStyle = R(i) > 0.5 ? 'rgba(255,210,120,.7)' : 'rgba(140,200,255,.6)'; ctx.fillRect(R(i * 3) * W, GY - 2 * P - R(i * 7) * 300, 3, 4); }
  rr(X(-14), Y(6.5), 28 * P, 6.5 * P, 3); ctx.fillStyle = 'rgba(120,180,255,.08)'; ctx.fill(); ctx.lineWidth = LWp(P * 0.05); ctx.strokeStyle = '#7d93ad'; ctx.stroke();
  for (let i = -3; i <= 3; i++) line([X(i * 4), Y(6.5), X(i * 4), Y(0)], Math.max(1.5, P * 0.03), 'rgba(170,190,220,.6)');
  line([X(-14), Y(6.0), X(14), Y(6.0)], Math.max(2, P * 0.06), '#ff4fd8'); line([X(-14), Y(5.6), X(14), Y(5.6)], Math.max(2, P * 0.04), '#32e0ff');
  glow(X(0), Y(6), 10 * P, 'rgba(255,79,216,.18)');
  if (o.beams !== false) [-3, 3].forEach(k => beam(X(k), Y(6.4), -k * 0.08, 6.4 * P, 0.3 * P, 4 * P, 'rgba(255,240,210,.55)', 0.35 + 0.05 * Math.sin(t * 9)));
  ctx.fillStyle = '#14172a'; ctx.fillRect(-50, GY, W + 100, 2000); line([-50, GY, W + 50, GY], LWp(P * 0.05), '#7d93ad');
  for (let i = 0; i < 8; i++) { ctx.fillStyle = `rgba(255,79,216,${0.05 + 0.04 * (i % 2)})`; ctx.fillRect(-50, GY + i * 0.3 * P, W + 100, 0.12 * P); }
}
function signStand(xm) {
  line([X(xm), Y(0), X(xm), Y(1.0)], Math.max(2, P * 0.04), '#bbb'); rr(X(xm - 0.55), Y(1.65), 1.1 * P, 0.75 * P, 0.06 * P); ol('#ffffff', LWp(P * 0.03));
  if (P > 30) { text('800 000 ₽', X(xm), Y(1.45), P * 0.2, '#e3352a', 'rgba(0,0,0,0)', 'center', 0.01); text('С ПРОБЕГОМ', X(xm), Y(1.22), P * 0.1, INK, 'rgba(0,0,0,0)', 'center', 0.01); qr(X(xm + 0.38), Y(1.05), 0.16 * P); }
}
// киоск «ХОЗТОВАРЫ» (экранные координаты)
function kiosk(x, y, s, hand = 0, broomOut = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-150, -420, 300, 420, 10); ol('#f7f1e4');
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-170 + i * 57, -420); ctx.lineTo(-170 + (i + 1) * 57, -420); ctx.lineTo(-170 + (i + 0.5) * 57, -380); ctx.closePath(); ol(i % 2 ? '#ffffff' : '#e3352a', 4); }
  rr(-170, -470, 340, 56, 8); ol('#2f86ff'); text('ХОЗТОВАРЫ', 0, -442, 34, '#ffffff', 'rgba(0,0,0,0)', 'center', 0.01);
  rr(-120, -340, 240, 170, 8); ol('#3a3020', 5);
  for (let i = 0; i < 4; i++) { rr(-104 + i * 56, -230, 40, 50, 6); ol(['#ff7a1a', '#2f86ff', '#5fcaa8', '#ffd23a'][i], 3); }
  for (let i = 0; i < 3; i++) broomObj(0, -80 + i * 22, -250, 0.22, -0.1 + i * 0.05);
  rr(-130, -172, 260, 20, 4); ol('#c8a47a', 4);
  if (hand > 0) { const hx = lerp(-20, 120, hand); thick([-40, -200, hx, -190], 26, '#e8e8e8'); ell(hx, -190, 16, 16); ol('#f2c29a', 4); if (broomOut > 0) broomObj(0, hx + 14, -60, 0.42, -0.05); }
  ctx.restore();
}

// ================= СЦЕНЫ =================
function scene(t) { if (t < 17.3) return sceneCoffee(t); if (t < 28.4) return scenePhone(t); if (t < 42.0) return sceneSofa(t); if (t < 54.0) return sceneCar(t); return sceneBroom(t); }
function sceneCoffee(t) {
  // ===== 1 · ХУК 0–6.0 =====
  if (t < 1.4) { // ЭКП: край гигантского стакана, кофе водопадом
    const p = lerp(118, 100, t / 1.4); setWorld(p, 360 - 4 * p, 480 + 0.9 * 15 * p);
    envCafe(t, { barista: false });
    cupObj(t, X(4), GY, 15 * P, { lid: 1, spill: 1 });
    for (let i = 0; i < 10; i++) { const ph = (t * 0.9 + R(i)) % 1; ell(560 + R(i * 3) * 180, -40 + ph * 1400, 16 + R(i) * 18, 24 + R(i) * 22); ctx.fillStyle = '#7a4422'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
    vignette(0.35);
    if (t > 0.35) bigNum('1 000 000 ₽', 360, 250, 96, pulse(t, 0.35, 0.3), '#ffe14d', 620);
    CAP_Y = 1120; SHAKE = 2; return;
  }
  if (t < 3.4) { // рывок назад: стакан 15 м посреди улицы
    const k = smooth(clamp((t - 1.4) / 1.7)), p = 100 * Math.pow(26 / 100, k);
    setWorld(p, 430 - 4 * p, lerp(480 + 0.9 * 15 * 100, 1040, k));
    envCafe(t, { barista: false });
    busObj(X(17), GY, 12 * P); smallCar(X(-18), GY, 4.2 * P, '#5fcaa8'); smallCar(X(28), GY, 4.4 * P, '#ffd23a', true);
    cupObj(t, X(4), GY, 15 * P, { lid: 1, spill: 1 });
    for (let i = 0; i < 6; i++) person(-14 + i * 2.2 + (i > 3 ? 18 : 0), 1.7, ['#e04848', '#3b7bff', '#ffd23a', '#9a6bff'][i % 4], i);
    mishaW(t, -7.5, { k: 2.0, mouth: t > 2.5 ? 'o' : 'grin', eyeBig: 1.2, raise: 1, headRot: -0.25, hands: t > 2.5 ? [[-130, -300], [130, -300]] : [[-84, -10], [84, -10]] });
    vignette(0.3);
    bigNum('1 000 000 ₽', 360, 250, 96, 0, '#ffe14d', 620);
    if (t > 1.9) { const a = seg(t, 1.9, 2.1); ctx.save(); ctx.globalAlpha = a; plate('КАЖДАЯ ПОКУПКА ×100', W / 2, 360, 34, '#e3352a', '#ffffff', -0.02, 1 + 0.25 * (1 - a)); ctx.restore(); }
    CAP_Y = 1180; return;
  }
  { if (t < 6.0) { // Миша говорит на фоне стакана
    const p = lerp(40, 44, (t - 3.4) / 2.6); setWorld(p, 520 - 4 * p, 1020);
    envCafe(t, { barista: false });
    cupObj(t, X(4), GY, 15 * P, { lid: 1, spill: 1 });
    busObj(X(-14), GY, 12 * P, '#2f86ff');
    const big = t > 4.1, h = hop(t, 5.35, 50, 0.35);
    shadowPx(220, 1215, 150);
    misha(t, 220, 980 - h, { s: 0.78, mouth: talk(t, 0.3, 5.78, 'grin'), eyeX: t < 4.6 ? 0.3 : 0.9, raise: big ? 0.8 : 0.2, headRot: wig(t, 2.2, 0.08), lean: wig(t, 1.6, 0.04),
      hands: big ? [[-200, -280 + wig(t, 9, 10)], [200, -300 + wig(t, 9, 10, 1)]] : [[-90, -60], [130, -190 + wig(t, 6, 20)]], thumb: !big, eyeBig: big ? 1.2 : 1 });
    if (t > 5.3) { for (let i = 0; i < 6; i++) { const k = (t - 5.3) / 0.6; if (k < 1) { ell(260 + (i - 2.5) * 40 * k * 3, 1210 - Math.sin(k * Math.PI) * 120 * R(i), 10, 8); ctx.fillStyle = '#7a4422'; ctx.fill(); } } }
    vignette(0.35);
    plate('×100 ЧЕРЕЗ 5 СЕКУНД', W / 2, 260, 36, '#ffd23a', INK, -0.03, 1 + pulse(t, 3.4, 0.3) * 0.3);
    CAP_Y = 1100; return;
  } }

  // ===== 2 · КОФЕ 6.0–17.3 =====
  if (t < 8.45) { // окно кофейни
    const p = lerp(140, 158, (t - 6) / 2.45); setWorld(p, 210 + 9.3 * p, 1180);
    envCafe(t, { baristaMouth: talk(t, 7.5, 8.32, 'smile') });
    if (t > 7.7 && t < 8.15) cupObj(t, X(-9.0), Y(1.15), 0.15 * P * 1.6, { steam: 1 });
    const pay = t > 7.85 && t < 8.15, has = t >= 8.15;
    shadowPx(520, 1222, 120);
    misha(t, 520 + (t > 8.2 ? (t - 8.2) * 200 : 0), 1000, { s: 0.62, flip: t < 8.25, mouth: talk(t, 6.1, 7.4, 'grin'), eyeX: 0.5, raise: 0.4, headRot: wig(t, 2, 0.05), walk: t * 9, walkAmp: t > 8.2 ? 1 : 0,
      hands: pay ? [[-84, -20], [230, -170]] : (has ? [[-84, -10], [110, -120]] : [[-90, -40], [90, -60 + wig(t, 5, 8)]]), prop: pay ? 'card' : (has ? 'cup' : null) });
    if (t > 8.05 && t < 8.35) { sparkle(330, 830, 30, 1 - (t - 8.05) / 0.3); text('ПИК', 330, 780, 30, '#7dffb0', INK, 'center', 6); }
    vignette(0.3); CAP_Y = 1130; return;
  }
  if (t < 9.5) { // рука ставит стакан на столик
    setWorld(430, 400 - 4 * 430, 1160);
    envCafe(t, { barista: false }); cafeTable(t, 4);
    const down = seg(t, 8.45, 8.5);
    cupObj(t, X(4), Y(0.75) - 3 - (1 - down) * 40, 0.15 * P, { steam: 1 });
    shockRings(t, 8.5, X(4), Y(0.75), 'rgba(255,255,255,', 0.5);
    misha(t, X(3.15), GY - 226 * 1.24, { s: 1.24, mouth: 'grin', eyeX: 1, eyeY: 0.6, headRot: 0.15, lean: 0.12, hands: [[-84, -10], t < 8.75 ? [250, -60] : [100, -40]] });
    vignette(0.3); CAP_Y = 1180; return;
  }
  if (t < 10.5) { // 4: Миша склонился над стаканом
    setWorld(270, 470 - 4 * 270, 1190);
    envCafe(t, { barista: false }); cafeTable(t, 4);
    cupObj(t, X(4), Y(0.75) - 3, 0.15 * P, { steam: 1 });
    mishaW(t, 2.7, { mouth: 'smirk', eyeX: 1, eyeY: 0.7, lean: 0.22 + wig(t, 3, 0.03), headRot: 0.18, raise: 0.3, brow: 0.2, hands: [[-60, -120], [70, -250 + wig(t, 12, 6)]] });
    vignette(0.3); CAP_Y = 1180; return;
  }
  if (t < 11.5 || (t >= 12.5 && t < 13.5)) { // 3 и 1: макро стакана, голубь
    const late = t >= 12.5, p = 1300; setWorld(p, 330 - 4 * p, 960 + 0.75 * p);
    envCafe(t, { barista: false }); cafeTable(t, 4);
    const w = late ? seg(t, 12.5, 13.4) : 0;
    cupObj(t, X(4), Y(0.75) - 3, 0.15 * P, { steam: 1, wob: w * 2 });
    if (late) for (let i = 0; i < 3; i++) { const k = ((t * 2 + i / 3) % 1); ell(X(4), Y(0.75), 120 + k * 260, 20 + k * 40); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,255,255,${0.6 * (1 - k)})`; ctx.stroke(); }
    if (!late) pigeon(t, lerp(760, 560, seg(t, 10.5, 10.9)), Y(0.75) - 46, 1.3, true);
    else { const k = seg(t, 12.9, 13.4); pigeon(t, 560 + k * 300, Y(0.75) - 46 - k * 600, 1.3, false); }
    vignette(0.4); CAP_Y = 1180; SHAKE = late ? w * 5 : 0; return;
  }
  if (t < 12.5) { // 2: лицо Миши
    setWorld(90, 360, 1500); envCafe(t, { barista: false });
    grade('#000', 0.15, 'source-over');
    misha(t, 360, 1240, { s: 1.9, mouth: 'wavy', squint: false, eyeX: wig(t, 9, 1), eyeY: 0.5, sweat: true, brow: 0.6, headRot: wig(t, 4, 0.05) });
    vignette(0.5); CAP_Y = 1180; return;
  }
  if (t < 15.0) { // РОСТ кофе
    const g = growK(t, 13.5, 1.4), k = smooth(clamp((t - 13.5) / 1.4));
    const p = 1300 * Math.pow(26 / 1300, k), h = 0.15 * Math.pow(100, g), broke = h > 1.0, bk = seg(t, 13.95, 14.4);
    const cb = lerp(960, 600, k) + h * p * 0.45, lift = broke ? (1 - bk) * 0.75 * p : 0.75 * p;
    setWorld(p, lerp(330, 420, k) - 4 * p, cb + lift);
    envCafe(t, { barista: false });
    busObj(X(17), GY, 12 * P); smallCar(X(-18), GY, 4.2 * P, '#5fcaa8'); smallCar(X(28), GY, 4.4 * P, '#ffd23a', true);
    cafeTable(t, 4, broke ? bk : 0, seg(t, 13.75, 14.6));
    cupObj(t, X(4), GY - (broke ? 0 : 0.75 * P) - (1 - bk) * (broke ? 0.75 * P : 0), h * P, { lid: seg(t, 13.52, 13.8), steam: 0.5, wob: 1 - g, spill: seg(t, 14.4, 14.9) });
    debris(t, 13.95, 16, X(4), Y(0.8), 700, ['#ffffff', '#5fcaa8', '#cbc3b6'], 3, 14);
    const push = seg(t, 13.75, 14.5);
    mishaW(t, lerp(2.7, -4, push), { mouth: 'scream', eyeBig: 1.4, raise: 1, hairUp: 1, lean: -0.35 * push, rot: -0.3 * push, hands: [[-150, -320], [150, -320]] });
    pigeon(t, X(5) + (t - 13.5) * 500, Y(1) - (t - 13.5) * 900, P / 300, false);
    for (let i = 0; i < 6; i++) person(-16 + i * 2.6 + (i > 2 ? 26 : 0), 1.7, ['#e04848', '#3b7bff', '#ffd23a'][i % 3], i);
    vignette(0.35); SHAKE = 9 * (1 - k * 0.6); CAP_Y = 1180;
    flash(t, 13.5, 0.12); return;
  }
  { // реакция снизу: гигантский стакан, кофе плещет
    const p = lerp(46, 52, (t - 15) / 2.3); setWorld(p, 480 - 4 * p, lerp(990, 1030, (t - 15) / 2.3));
    envCafe(t, { barista: false });
    smallCar(X(-12), GY, 4.2 * P, '#5fcaa8');
    cupObj(t, X(4), GY, 15 * P, { lid: 1, spill: 1 });
    const wave = Math.sin(t * 5) * 0.5 + 0.5;
    for (let i = 0; i < 8; i++) { const ph = (t * 1.3 + R(i)) % 1; ell(X(4) - 200 + R(i * 5) * 420, Y(13.6) - Math.sin(ph * Math.PI) * 120 * wave - 10, 14, 12); ctx.fillStyle = i % 2 ? '#7a4422' : '#e3c39a'; ctx.fill(); }
    const jump = hop(t, 15.05, 90, 0.45), lx = t < 15.05 ? 300 : lerp(300, 200, seg(t, 15.05, 15.5));
    shadowPx(lx, 1222, 140);
    misha(t, lx, 1000 - jump, { s: 0.7, mouth: t < 15.6 ? 'scream' : talk(t, 14.2, 17.23, 'laugh'), eyeBig: t < 15.6 ? 1.4 : 1, squint: t > 16.4, raise: 0.8, headRot: -0.15 + wig(t, 3, 0.05), lean: t > 15.6 ? -0.08 + wig(t, 10, 0.04) : 0,
      hands: t < 15.6 ? [[-150, -300], [150, -300]] : [[-90, -60 + wig(t, 12, 8)], [160, -360]] });
    for (let i = 0; i < 4; i++) { const k = ((t - 15.0) * 1.2 + i * 0.25) % 1; ell(500 + i * 40, 1222, 40 + k * 120, 8 + k * 20); ctx.lineWidth = 3; ctx.strokeStyle = `rgba(122,68,34,${0.8 * (1 - k)})`; ctx.stroke(); }
    vignette(0.35); CAP_Y = 1120; return;
  }
}

// ===== 3 · ТЕЛЕФОН 17.3–28.4 =====
function phoneAt(t, xm, g, base, o = {}) { // телефон стоит на подставке; base — высота опоры (м)
  const hm = 0.16 * Math.pow(100, g), s = hm * P / 336, bottom = Y(base);
  if (base > 0.5) phoneStand(X(xm), bottom, Math.max(0.05, P / 300 * Math.pow(100, g * 0.2)));
  phoneObj(t, X(xm), bottom - 0.012 * P - 168 * s, s, o); return s;
}
function scenePhone(t) {
  if (t < 19.4) { // магазин: смотрит, берёт, платит телефоном
    setWorld(lerp(205, 222, (t - 17.3) / 2.1), 330, 1140);
    envStore(t);
    npc(t, X(1.75), Y(1.72), 0.23 * P / 120, { shirt: '#2fb7d9', hair: '#2a1a12', glasses: true, mouth: t > 18.2 && t < 18.5 ? 'open' : 'smile', eyeX: -0.7 });
    storeCounter(1.6);
    if (t < 18.3) phoneObj(t, X(1.25), Y(1.05) - 0.08 * P, 0.16 * P / 336, {});
    const hold = t >= 18.3, pay = t > 18.9 && t < 19.2;
    mishaW(t, 0.05, { mouth: talk(t, 17.4, 19.2, 'grin'), eyeX: hold && !pay ? 0.4 : 0.8, eyeY: hold ? 0.5 : 0, raise: 0.4, headRot: wig(t, 2.5, 0.06) + (hold ? 0.12 : 0), lean: pay ? 0.15 : 0,
      hands: pay ? [[-84, -20], [250, -150]] : (hold ? [[-40, -180], [90, -230 + wig(t, 6, 6)]] : [[-90, -40], [210, -260]]), prop: hold ? 'phone' : null, phoneBack: Math.floor(t * 4) % 2 === 1 });
    if (t > 19.0 && t < 19.35) { sparkle(X(1.0), Y(1.3), 30, 1 - (t - 19.0) / 0.35); text('ПИК', X(1.0), Y(1.6), 30, '#7dffb0', INK, 'center', 6); }
    vignette(0.25); CAP_Y = 1150; return;
  }
  if (t < 21.5) { // 5, 4: ставит на стол, селфи-позы
    setWorld(330, 430, 1240); envStore(t);
    npc(t, X(2.8), Y(1.72), 0.23 * P / 120, { shirt: '#2fb7d9', hair: '#2a1a12', glasses: true, mouth: 'flat', eyeX: -0.8 }); storeCounter(2.7);
    glassTable(t, 0);
    const down = seg(t, 19.4, 19.5); phoneAt(t, 0, 0, 0.82 + (1 - down) * 0.15, { clock: '12:05' });
    shockRings(t, 19.5, X(0), Y(0.82), 'rgba(120,220,255,', 0.6);
    const pose = Math.floor((t - 19.6) * 2.2) % 3;
    const H3 = [[[-150, -330], [170, -320]], [[-60, -150], [200, -380]], [[-190, -240], [120, -160]]];
    mishaW(t, -0.95, { mouth: t < 19.7 ? 'grin' : ['laugh', 'grin', 'smirk'][pose], lid: pose === 2 ? 0.5 : 0, eyeX: 0.3, lean: t < 19.6 ? 0.25 : 0.12 * (pose - 1), headRot: [0.15, -0.1, 0.2][pose],
      hands: t < 19.6 ? [[-84, -10], [260, -30]] : H3[pose], thumb: pose === 1 });
    if (t > 19.7) { const k = ((t - 19.7) * 2.2) % 1; if (k < 0.15) { ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - k / 0.15)})`; ctx.fillRect(0, 0, W, H); } }
    vignette(0.25); CAP_Y = 1150; return;
  }
  if (t < 22.5) { // 3: консультант нервничает
    setWorld(80, 360, 1500); envStore(t); grade('#000', 0.12, 'source-over');
    npc(t, 360 + wig(t, 30, 3), 640, 2.3, { shirt: '#2fb7d9', hair: '#2a1a12', glasses: true, mouth: 'flat', sweat: true, eyeX: wig(t, 8, 1) });
    vignette(0.5); return;
  }
  if (t < 23.5) { // 2: экран крупно, телефон дрожит
    setWorld(300, 360, 1700); envStore(t); grade('#000', 0.1, 'source-over');
    const w = seg(t, 22.5, 23.4);
    phoneObj(t, 360, 720, 2.0, { clock: '12:05', wob: w * 1.5 });
    for (let i = 0; i < 2; i++) { line([110 + i * 12, 500 + Math.sin(t * 40) * 6, 90 + i * 12, 560], 5, '#ffffff'); line([610 - i * 12, 500 + Math.cos(t * 40) * 6, 630 - i * 12, 560], 5, '#ffffff'); }
    vignette(0.45); SHAKE = w * 4; return;
  }
  if (t < 24.5) { // 1: Миша склоняется к телефону
    setWorld(120, 360, 1600); envStore(t); grade('#000', 0.1, 'source-over');
    const fl = t > 24.15;
    misha(t, 300 + (fl ? -30 : 0), 1250, { s: 1.75, mouth: fl ? 'o' : 'smirk', eyeX: 0.9, eyeY: 0.6, eyeBig: fl ? 1.35 : 1, raise: fl ? 1 : 0.2, lean: fl ? -0.08 : 0.12, headRot: 0.12 });
    phoneObj(t, 590, 1000, 1.0, { clock: '12:05', wob: 1 });
    vignette(0.45); return;
  }
  if (t < 26.0) { // РОСТ телефона: стол, зал, атриум
    const g = growK(t, 24.5, 1.4), k = smooth(clamp((t - 24.5) / 1.4)), p = 330 * Math.pow(26 / 330, k);
    const hp = 0.16 * Math.pow(100, g) * p, bk = seg(t, 24.85, 25.2), base = 0.82 * (1 - bk);
    setWorld(p, 400, lerp(1240, 640 + hp / 2 + base * p, k));
    envStore(t);
    npc(t, X(2.8), Y(1.72 - seg(t, 24.7, 25.0) * 0.9), 0.23 * P / 120, { shirt: '#2fb7d9', hair: '#2a1a12', glasses: true, mouth: 'o', eyeBig: 1.3 }); storeCounter(2.7);
    glassTable(t, 0, bk);
    phoneAt(t, 0, g, base, { clock: '12:05', wob: 1 - g });
    debris(t, 24.85, 18, X(0), Y(0.8), 650, ['rgba(170,225,255,.9)', '#ffffff'], 7, 12);
    const push = seg(t, 24.6, 25.3);
    mishaW(t, lerp(-0.95, -6, push), { mouth: 'scream', eyeBig: 1.4, raise: 1, hairUp: 1, rot: -0.4 * push, hands: [[-150, -330], [150, -330]] }, 0);
    vignette(0.3); SHAKE = 8 * (1 - k * 0.5); CAP_Y = 1170; flash(t, 24.5, 0.12); return;
  }
  { // крошечный Миша у гигантского экрана
    const p = lerp(52, 57, (t - 26) / 2.4); setWorld(p, 470, 1150);
    envStore(t);
    const touch = 27.0, tt = t - touch;
    const a1 = seg(t, touch + 0.1, touch + 0.35), a2 = seg(t, touch + 0.6, touch + 0.85);
    phoneAt(t, 0, 1, 0, { clock: '12:05', notes: [['БАНК', a1, 'Баланс: 899 700 ₽'], ['СООБЩЕНИЯ', a2, 'Мама: Сынок, ты где?']] });
    if (tt > 0 && tt < 1.2) for (let i = 0; i < 3; i++) { const k = clamp(tt * 1.4 - i * 0.2); ell(X(-3.6), Y(1.9), 20 + k * 300, 20 + k * 300); ctx.lineWidth = 6 * (1 - k); ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; ctx.stroke(); }
    const walkK = seg(t, 26.0, 26.9), xm = lerp(-7.5, -4.3, walkK), reach = t > 26.85 && t < 27.6;
    mishaW(t, xm, { k: 1.5, walk: t * 10, walkAmp: walkK < 1 ? 1 : 0, mouth: talk(t, 25.8, 28.33, 'laugh'), eyeX: 0.8, eyeY: -0.5, raise: 0.6, headRot: -0.2,
      hands: reach ? [[-84, -10], [190, -330]] : (t > 27.6 ? [[-200, -300 + wig(t, 9, 12)], [200, -300 + wig(t, 9, 12, 1)]] : [[-90, -10], [90, -10]]) });
    vignette(0.3); CAP_Y = 1180; return;
  }
}

// ===== 4 · ДИВАН 28.4–42.0 =====
function mug(x, y, s, rip = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(46, -40, 22, -Math.PI / 2, Math.PI / 2); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  rr(-46, -90, 92, 90, 14); ol('#ffffff'); ell(0, -88, 44, 10); ol('#6b3e1f', 4);
  for (let i = 0; i < 2; i++) { const k = (rip * 2 + i / 2) % 1; if (rip > 0) { ell(0, -88, 40 * k, 9 * k); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,220,170,${1 - k})`; ctx.stroke(); } }
  ell(-14, -50, 12, 14); ctx.fillStyle = '#ffd23a'; ctx.fill();
  ctx.restore();
}
function sofaRoom(t, o = {}) { // общий план гостиной
  envLiving(t);
  sofaObj(t, X(0), GY, 2.2 * P * (o.f || 1), { wob: o.wob || 0 });
  if (!o.noTag) priceTag(X(-1.18), Y(0.62), P / 260, '80 000 ₽');
  mug(X(1.45), GY, P / 900, o.rip || 0);
}
const seatY = f => 0.55 * f; // высота сиденья (м) при масштабе f
function sceneSofa(t) {
  if (t < 31.0) { // плюх на диван, «Беру!», оплата по QR
    setWorld(lerp(172, 186, (t - 28.4) / 2.6), 300, 1110);
    sofaRoom(t); cat(t, X(2.6), Y(1.0), P / 520, { flip: true });
    const s = 1.85 * P / 640;
    if (t < 28.65) misha(t, X(lerp(-3.2, -1.2, seg(t, 28.4, 28.65))), GY - 226 * s, { s, walk: t * 10, walkAmp: 1, mouth: 'grin', eyeX: 0.5 });
    else if (t < 30.45 || t > 30.95) {
      const land = 28.85, j = t < land ? Math.sin(seg(t, 28.65, land) * Math.PI) * 0.6 * P : Math.abs(Math.sin((t - land) * 12)) * 0.12 * P * Math.exp(-(t - land) * 2.5);
      misha(t, X(-0.2), Y(seatY(1)) - 20 * s - j, { s, sit: true, mouth: t < 30.45 ? talk(t, 28.5, 30.4, 'smile') : 'grin', closed: t > 28.9 && t < 30.3, raise: 0.5, headRot: wig(t, 2, 0.08), hands: [[-120, 10 + wig(t, 6, 8)], [140, 0 + wig(t, 6, 8, 1)]] });
    } else {
      misha(t, X(-0.5), GY - 226 * s - hop(t, 30.45, 0.4 * P, 0.25), { s, mouth: 'laugh', raise: 1, eyeX: -0.8, lean: -0.15, hands: [[-84, -10], [-190, -150]], prop: 'card', flip: false });
      if (t > 30.6 && t < 30.9) { sparkle(X(-1.18), Y(0.5), 26, 1 - (t - 30.6) / 0.3); text('ПИК', X(-1.18), Y(1.0), 26, '#7dffb0', INK, 'center', 6); }
    }
    postWarm(0.5); vignette(0.35); CAP_Y = 1180; return;
  }
  if (t < 32.0) { // 5: подпрыгивает на диване
    setWorld(240, 330, 1150); sofaRoom(t, { noTag: true }); const s = 1.85 * P / 640;
    misha(t, X(-0.1), Y(seatY(1)) - 20 * s - Math.abs(Math.sin(t * 9)) * 0.25 * P, { s, sit: true, mouth: 'laugh', squint: true, raise: 0.8, hands: [[-200, -260], [200, -260]] });
    postWarm(0.5); vignette(0.35); CAP_Y = 1180; return;
  }
  if (t < 33.0) { // 4: кошка подозревает
    setWorld(700, 360 - 2.6 * 700, 1300 + 0.4 * 700); envLiving(t);
    cat(t, X(2.6), Y(1.0), P / 520, { flip: true });
    postWarm(0.5); vignette(0.45); return;
  }
  if (t < 34.0) { // 3: Миша развалился
    setWorld(230, 320, 1150); sofaRoom(t, { noTag: true }); const s = 1.85 * P / 640;
    misha(t, X(-0.1), Y(seatY(1)) - 20 * s, { s, sit: true, lean: -0.25, mouth: 'smile', closed: true, raise: 0.3, headRot: -0.15, hands: [[-70, -340], [70, -340]] });
    for (let i = 0; i < 3; i++) { const k = ((t * 0.8 + i / 3) % 1); text('z', X(0.4) + k * 60 + i * 10, Y(2.4) - k * 120, 30 + i * 8, '#ffffff', INK, 'center', 5); }
    postWarm(0.5); vignette(0.35); return;
  }
  if (t < 35.0) { // 2: кружка, ножка дивана дрожит
    setWorld(1000, 360 - 1.3 * 1000, 980);
    envLiving(t); sofaObj(t, X(0), GY, 2.2 * P, { wob: 1 }); mug(X(1.45), GY, P / 900, t);
    vignette(0.45); SHAKE = 3; return;
  }
  if (t < 36.0) { // 1: кошка в ужасе выпрыгивает в окно
    setWorld(175, 300, 1110); sofaRoom(t, { wob: seg(t, 35, 36), noTag: true });
    const k = seg(t, 35.25, 35.75); ctx.save(); ctx.globalAlpha = 1 - seg(t, 35.6, 35.75);
    cat(t, X(2.6 + k * 1.6), Y(1.0 + Math.sin(k * Math.PI) * 0.9), P / 520, { fright: 1, flip: true }); ctx.restore();
    const s = 1.85 * P / 640;
    misha(t, X(-0.1), Y(seatY(1)) - 20 * s, { s, sit: true, mouth: 'o', eyeBig: 1.3, eyeX: 0.9, raise: 1, hands: [[-90, -20], [90, -20]] });
    if (t > 35.5) text('?', X(0.3), Y(2.55), 70, '#ffd23a', INK, 'center', 8);
    postWarm(0.5); vignette(0.35); SHAKE = seg(t, 35, 36) * 3; return;
  }
  if (t < 37.2) { // РОСТ: диван распирает гостиную, стены лопаются
    const g = growK(t, 36.0, 1.15), f = Math.pow(100, 0.45 * g), p = zP(t, 36.0, 37.1, 175, 40);
    setWorld(p, lerp(300, 360, g), lerp(1120, 860, smooth(clamp((t - 36) / 1.1))));
    envLiving(t);
    sofaObj(t, X(0), GY, 2.2 * P * f, { wob: 1 - g });
    debris(t, 36.85, 22, X(-6), Y(1.6), 700, ['#f3e6d6', '#d8cbb8', '#ffffff'], 9, 22); debris(t, 36.85, 22, X(6), Y(1.6), 700, ['#f3e6d6', '#d8cbb8'], 19, 22);
    const s = 1.85 * P / 640;
    misha(t, X(-0.1 * f), Y(seatY(f)) - 20 * s - Math.abs(Math.sin(t * 13)) * 20, { s, sit: true, rot: wig(t, 10, 0.3), mouth: 'scream', eyeBig: 1.4, raise: 1, hairUp: 1, hands: [[-150, -330], [150, -330]] });
    postWarm(0.4); vignette(0.35); SHAKE = 10; flash(t, 36.9, 0.15); CAP_Y = 1180; return;
  }
  if (t < 40.3) { // Миша среди подушек-гор, подушка-смайлик перекрывает путь
    skyFill(SKY_SUN); glow(560, 300, 280, 'rgba(255,220,150,.5)');
    const cam = wig(t, 0.8, 10);
    ctx.save(); ctx.translate(cam, 0);
    const pil = (x, y, w, h, col, smile, rot = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); rr(-w / 2, -h, w, h, w * 0.2); ol(col, 8); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 40; i++) { ell(-w / 2 + R(i) * w, -h + R(i * 3) * h, 5, 5); ctx.fill(); }
      if (smile) { ctx.lineWidth = 14; ctx.strokeStyle = '#ffd23a'; ell(0, -h * 0.5, w * 0.3, w * 0.3); ctx.stroke(); ell(-w * 0.1, -h * 0.58, w * 0.04, w * 0.06); ctx.fillStyle = '#ffd23a'; ctx.fill(); ell(w * 0.1, -h * 0.58, w * 0.04, w * 0.06); ctx.fill(); ctx.beginPath(); ctx.arc(0, -h * 0.5, w * 0.18, 0.4, Math.PI - 0.4); ctx.stroke(); }
      ctx.restore(); };
    pil(-60, 900, 520, 720, '#c96644', false, -0.05); pil(700, 880, 520, 700, '#f1d9c4', false, 0.06);
    ctx.fillStyle = '#da7a50'; ctx.fillRect(-100, 880, W + 200, 600); line([-100, 880, W + 100, 880], 8, INK);
    ctx.fillStyle = 'rgba(255,230,210,.45)'; for (let i = 0; i < 26; i++) { const yy = 900 + R(i * 3) * 360; ell(R(i) * W, yy, 12 + (yy - 880) * 0.06, 8 + (yy - 880) * 0.04); ctx.fill(); }
    const fall = seg(t, 38.45, 38.85), bump = 39.0;
    const mx = t < 38.6 ? lerp(60, 300, seg(t, 37.2, 38.6)) : (t < bump ? 300 : lerp(300, 200, seg(t, bump, bump + 0.3)));
    const knock = t > bump && t < bump + 0.6;
    misha(t, mx, 1000 - (knock ? hop(t, bump, 60, 0.4) : 0), { s: 0.36, walk: t * 9, walkAmp: t < 38.6 ? 1 : 0, mouth: t > 39.3 ? talk(t, 37.1, 40.28, 'flat', true) : (knock ? 'o' : talk(t, 37.1, 40.28, 'flat')), eyeBig: knock ? 1.4 : 1, rot: knock ? -0.3 : 0, brow: t > 39.3 ? 0.8 : 0.4, raise: t < 37.8 ? 0 : 0.3,
      hands: t > 39.3 ? [[-200, -280 + wig(t, 10, 15)], [200, -280 + wig(t, 10, 15, 1)]] : (t < 37.8 ? [[-140, -120], [140, -120]] : [[-90, -10], [90, -10]]) });
    if (knock) for (let i = 0; i < 5; i++) { const a = t * 6 + i * 1.25; sparkle(mx + Math.cos(a) * 60, 820 + Math.sin(a) * 18, 14); }
    { const sq = t > 38.85 ? 1 - 0.12 * Math.exp(-(t - 38.85) * 8) * Math.cos((t - 38.85) * 30) : 1; ctx.save(); ctx.translate(lerp(700, 540, fall), 880); ctx.scale(2 - sq, sq); pil(0, 0, 480, 680, '#e0855c', true, -0.3 * Math.sin(fall * Math.PI)); ctx.restore(); }
    ctx.restore();
    dustCloud(t, 38.85, 330, 960, 110, 0.9, '240,200,180');
    postWarm(0.4); vignette(0.4); SHAKE = t > 38.85 && t < 39.2 ? 12 : 0; CAP_Y = 1180; return;
  }
  { // отъезд: диван 220 м посреди города
    const p = zP(t, 40.3, 41.9, 9, 2.0); setWorld(p, 360, lerp(1080, 1010, smooth(clamp((t - 40.3) / 1.6))));
    skyFill(SKY_SUN); glow(560, 380, 300, 'rgba(255,220,150,.55)'); skyline(13, GY - 30, 'rgba(120,70,110,.35)', 1);
    cityW(61, -420, 420, 12, 48, { wmin: 16, wvar: 20 });
    groundW('#b9b2a6');
    sofaObj(t, X(0), GY, 220 * P);
    for (let i = 0; i < 10; i++) { rr(X(-60 + i * 13), Y(seatY(100) + 3 + R(i) * 4), (5 + R(i * 3) * 5) * P, (2 + R(i) * 3) * P, 2); ol(['#f3e6d6', '#d8cbb8', '#efe1cf'][i % 3], LWp(P * 0.2)); }
    mishaW(t, -20, { k: 3, mouth: 'flat', hands: [[-120, -300], [120, -300]] }, seatY(100));
    postWarm(0.5); vignette(0.3); return;
  }
}

// ===== 5 · СПОРТКАР 42.0–54.0 =====
function carRefl(t, x, yb, w, o) { ctx.save(); ctx.translate(0, 2 * yb); ctx.scale(1, -1); ctx.globalAlpha = 0.22; carObj(t, x, yb, w, o); ctx.restore(); }
function sceneCar(t) {
  if (t < 44.7) { // автосалон: «Спорткар? 800 000? Беру!»
    setWorld(lerp(108, 118, (t - 42) / 2.7), 430, 1060);
    envShowroom(t);
    carRefl(t, X(0), GY, 4.5 * P, {}); carObj(t, X(0), GY, 4.5 * P, {});
    signStand(-2.9);
    const pay = t > 44.35 && t < 44.7, ph = t < 42.9 ? 0 : (t < 44.1 ? 1 : 2);
    mishaW(t, -1.75, { k: 1.25, flip: true, mouth: talk(t, 42.1, 44.65, ['o', 'o', 'grin'][ph]), money: ph === 1, eyeBig: ph === 1 ? 1.35 : 1.1, sweat: ph === 1, raise: [1, 0.8, 0.4][ph], eyeX: 0.2, headRot: wig(t, 3, 0.06),
      hands: pay ? [[-84, -10], [150, -140]] : (ph === 2 ? [[-84, -10], [120, -260]] : [[-130, -120], [130, -120]]), thumb: ph === 2 && !pay, prop: pay ? 'card' : null });
    if (t > 44.5 && t < 44.8) { sparkle(X(-2.5), Y(1.05), 26, 1 - (t - 44.5) / 0.3); text('ПИК', X(-2.5), Y(1.9), 26, '#7dffb0', INK, 'center', 6); }
    moneyRain(t, 44.5, 16);
    vignette(0.4); CAP_Y = 1180; return;
  }
  if (t < 46.7) { // 5, 4: «живу красиво», опёрся на капот
    setWorld(lerp(125, 133, (t - 44.7) / 2), 250, 1080); envShowroom(t);
    carRefl(t, X(0), GY, 4.5 * P, {}); carObj(t, X(0), GY, 4.5 * P, {});
    const sh = ((t - 44.7) * 0.7) % 1; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; line([X(-2.2 + sh * 4.4), Y(1.2), X(-2.6 + sh * 4.4), Y(0.3)], 0.3 * P, '#ffffff'); ctx.restore();
    mishaW(t, 2.45, { k: 1.15, flip: true, lean: 0.18, mouth: talk(t, 45.6, 48.28, 'smirk'), lid: 0.35, raise: 0.3, headRot: wig(t, 2, 0.08) - 0.05, hands: [[40, -150], [-40, -160]] });
    vignette(0.4); CAP_Y = 1180; return;
  }
  if (t < 47.7) { // 3: колесо крупно, царапина на диске
    const p = 430; setWorld(p, 360 - 0.31 * 4.5 * p, 640 + 0.095 * 4.5 * p);
    envShowroom(t, { beams: false });
    carObj(t, X(0), GY, 4.5 * P, { spin: t * 0.6 });
    sparkle(X(1.42), Y(0.6), 30 + 10 * Math.sin(t * 8), 0.9);
    vignette(0.5); return;
  }
  if (t < 48.7) { // 2: самодовольное лицо, слышит скрип
    setWorld(60, 360, 1600); envShowroom(t); grade('#000', 0.15, 'source-over');
    const hear = t > 48.15;
    misha(t, 360, 1230, { s: 1.8, mouth: hear ? 'flat' : talk(t, 45.6, 48.28, 'smirk'), lid: hear ? 0 : 0.4, raiseR: hear ? 1 : 0, eyeX: hear ? -1 : 0, headRot: hear ? -0.1 : 0.05 });
    if (hear) text('СКРИП…', 170, 380, 34, '#ffd23a', INK, 'center', 6);
    vignette(0.5); return;
  }
  if (t < 49.7) { // 1: общий, машина дрожит, свет мигает
    setWorld(105, 380, 1060); envShowroom(t);
    const w = seg(t, 48.7, 49.6);
    carRefl(t, X(0), GY, 4.5 * P, { wob: w * 2 }); carObj(t, X(0), GY, 4.5 * P, { wob: w * 2 });
    mishaW(t, lerp(2.7, 3.4, w), { k: 1.2, flip: true, mouth: 'o', eyeBig: 1.3, raise: 1, eyeX: 0.6, hands: [[-120, -200], [120, -200]] });
    if (Math.sin(t * 37) > 0.6) grade('#000', 0.35, 'source-over');
    vignette(0.45); SHAKE = w * 5; return;
  }
  if (t < 51.8) { // РОСТ: от детали к машине выше небоскрёбов
    const g = growK(t, 49.7, 1.8), k = smooth(clamp((t - 49.7) / 1.9)), p = 240 * Math.pow(1.3 / 240, k);
    const wpx = 4.5 * Math.pow(100, g) * p;
    setWorld(p, 360, lerp(1060, 960, k) + (1 - k) * 0);
    skyFill([[0, '#0b0e24'], [0.7, '#2a1846'], [1, '#5a2a6a']]);
    for (let i = 0; i < 50; i++) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(R(i) * W, R(i * 3) * 600, 2, 2); }
    cityW(71, -700, 700, 30, 105, { lit: true, wmin: 25, wvar: 40, cols: ['#3a3f66', '#2f3456', '#454a78', '#363b60', '#4a3f70'] });
    ctx.fillStyle = '#1a1d2a'; ctx.fillRect(-50, GY, W + 100, 2000); line([-50, GY, W + 50, GY], 3, '#7d93ad');
    const burst = 4.5 * Math.pow(100, g) * 0.27 > 6.5;
    if (!burst) { rr(X(-14), Y(6.5), 28 * P, 6.5 * P, 3); ctx.fillStyle = 'rgba(120,180,255,.12)'; ctx.fill(); ctx.lineWidth = LWp(P * 0.05); ctx.strokeStyle = '#7d93ad'; ctx.stroke(); line([X(-14), Y(6.0), X(14), Y(6.0)], Math.max(2, P * 0.06), '#ff4fd8'); }
    carObj(t, X(0), GY, wpx, { wob: 1 - g });
    debris(t, 50.15, 26, X(0), Y(6), 900, ['rgba(170,225,255,.9)', '#ff4fd8', '#ffffff'], 13, 16);
    vignette(0.35); SHAKE = 10 * (1 - k * 0.5); flash(t, 49.7, 0.12); flash(t, 50.15, 0.15); CAP_Y = 1180; return;
  }
  { // Миша у гигантского колеса: «Кажется… я немного переборщил»
    const p = lerp(9, 10, (t - 51.8) / 2.2); setWorld(p, 430 - 0.31 * 450 * p, 1180);
    skyFill([[0, '#0b0e24'], [0.7, '#2a1846'], [1, '#5a2a6a']]);
    cityW(81, -30, 300, 30, 100, { lit: true, wmin: 25, wvar: 40, cols: ['#3a3f66', '#2f3456', '#454a78', '#363b60', '#4a3f70'] });
    ctx.fillStyle = '#1a1d2a'; ctx.fillRect(-50, GY, W + 100, 2000);
    carObj(t, X(0), GY, 450 * P, {});
    const wipe = t > 52.9 && t < 53.5;
    shadowPx(200, 1205, 140);
    misha(t, 200, 1205 - 226 * 0.56, { s: 0.56, mouth: talk(t, 51.8, 53.86, 'sad'), eyeY: -0.9, raise: 0.6, brow: -0.3, sweat: true, headRot: -0.25 + wig(t, 1.5, 0.03), headDY: 10, hands: wipe ? [[-84, -10], [40, -340]] : [[-70, 20], [70, 20]] });
    vignette(0.45); CAP_Y = 1120; return;
  }
}

// ===== 6 · ВЕНИК И ФИНАЛ 54.0–73.3 =====
function giantsBack(t, a = 1) { // все гиганты вдали (воздушная перспектива)
  carObj(t, 540, 900, 700, {}); sofaObj(t, 150, 905, 420);
  phoneObj(t, 330, 760, 0.55, { clock: '12:05' }); rr(220, 840, 220, 70, 8); ol('#e9eef6', 5); for (let i = 0; i < 5; i++) { rr(232 + i * 42, 856, 32, 20, 3); ctx.fillStyle = '#9fd6ff'; ctx.fill(); } for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(270 + i * 22, 842); ctx.lineTo(276 + i * 22, 828); ctx.lineTo(282 + i * 22, 842); ctx.fillStyle = '#c8d2de'; ctx.fill(); }
  cupObj(t, 650, 960, 230, { lid: 1 });
  ctx.fillStyle = `rgba(255,214,190,${0.28 * a})`; ctx.fillRect(0, 0, W, 960);
}
function streetFront(t) {
  ctx.fillStyle = '#cbc3b6'; ctx.fillRect(0, 960, W, 400); line([0, 960, W, 960], 6, INK);
  ctx.fillStyle = '#5c5f68'; ctx.fillRect(0, 1180, W, 200);
}
function sceneBroom(t) {
  if (t < 57.2) { // киоск «ХОЗТОВАРЫ», на фоне все гиганты
    skyFill(SKY_SUN); glow(560, 300, 260, 'rgba(255,230,170,.5)'); skyline(17, 900, 'rgba(140,90,120,.35)', 1);
    giantsBack(t); streetFront(t);
    const hand = seg(t, 56.15, 56.5) * (t < 56.95 ? 1 : 0);
    kiosk(520, 1010, 0.92, hand, 1);
    const pay = t > 56.55 && t < 56.85, has = t >= 56.95;
    const ph = t < 54.7 ? 0 : (t < 55.9 ? 1 : 2);
    shadowPx(220, 1180, 120);
    misha(t, 220, 1180 - 226 * 0.6 - hop(t, 54.12, 30, 0.3), { s: 0.6, mouth: talk(t, 54.1, 57.1, 'grin'), brow: ph === 0 ? 0.6 : 0, raise: ph === 2 ? 0.6 : 0.2, eyeX: ph === 2 ? 0.9 : 0.2, headRot: wig(t, 2.4, 0.07),
      hands: pay ? [[-84, -10], [260, -130]] : (has ? [[-84, -10], [110, -80]] : [[[-60, -170], [60, -170]], [[-110, -150 + wig(t, 14, 18)], [110, -150 + wig(t, 14, 18, 1)]], [[-84, -10], [240, -230]]][ph]), prop: pay ? 'card' : (has ? 'broom' : null) });
    if (t > 56.7 && t < 57.0) { sparkle(440, 870, 26, 1 - (t - 56.7) / 0.3); text('ПИК', 440, 820, 26, '#7dffb0', INK, 'center', 6); }
    vignette(0.35); CAP_Y = 1110; return;
  }
  if (t < 58.2) { // 5: ставит веник, мечтает о порядке
    skyFill(SKY_SUN); skyline(17, 900, 'rgba(140,90,120,.35)', 1); giantsBack(t); streetFront(t);
    const set = seg(t, 57.1, 57.2);
    broomObj(t, 360, 1180 - (1 - set) * 30, 0.6 * 1.0, 0); shockRings(t, 57.2, 360, 1180, 'rgba(255,255,255,', 0.5);
    misha(t, 250, 1180 - 226 * 0.6, { s: 0.6, lean: 0.12, mouth: 'smile', closed: true, raise: 0.4, headRot: 0.15, hands: [[-84, -10], [170, -200]] });
    const a = seg(t, 57.3, 57.5); ctx.save(); ctx.globalAlpha = a; bubble(510, 560, 300, 220, 330, 700);
    ctx.save(); ctx.beginPath(); ell(510, 560, 140, 95); ctx.clip(); ctx.fillStyle = '#e8f6ff'; ctx.fillRect(360, 460, 300, 200);
    const sw = Math.sin(t * 8) * 0.3; broomObj(t, 450, 640, 0.32, sw); cupObj(t, 560 + Math.sin(t * 8) * 10, 630, 50, {}); sofaObj(t, 600, 640, 70);
    for (let i = 0; i < 5; i++) sparkle(420 + i * 45, 500 + Math.sin(t * 5 + i) * 10, 10);
    ctx.restore(); ctx.restore();
    vignette(0.35); return;
  }
  if (t < 59.2) { // 4: красная перевязка крупно
    skyFill(SKY_SUN); grade('#000', 0.05, 'source-over'); giantsBack(t);
    broomObj(t, 330, 1120, 3.3, 0.05 + wig(t, 30, 0.004));
    sparkle(400, 680, 18 + 8 * Math.sin(t * 9), 0.9);
    vignette(0.5); return;
  }
  if (t < 60.2) { // 3: до Миши доходит
    skyFill(SKY_SUN); giantsBack(t); grade('#000', 0.1, 'source-over');
    const look = t < 59.65;
    misha(t, 380, 1240, { s: 1.7, mouth: look ? 'o' : 'wavy', eyeBig: 1.35 + (look ? 0 : 0.1), eyeX: look ? 1 : 0, eyeY: look ? 0.2 : 0, raise: 1, sweat: !look, headRot: look ? 0.12 : 0 });
    broomObj(t, 690, 1400, 1.6, -0.05);
    vignette(0.5); return;
  }
  if (t < 62.2) { // 2: на цыпочках назад; 1: бежит со всех ног
    skyFill(SKY_SUN); skyline(17, 900, 'rgba(140,90,120,.35)', 1); giantsBack(t); streetFront(t);
    broomObj(t, 470, 1180, 0.6, 0);
    const run = t > 61.2, x = run ? lerp(250, -160, seg(t, 61.2, 62.1)) : lerp(330, 250, seg(t, 60.2, 61.2));
    misha(t, x, 1180 - 226 * 0.6 - (run ? 0 : Math.abs(Math.sin(t * 5)) * 10), { s: 0.6, flip: run, walk: t * (run ? 18 : 4), walkAmp: run ? 1.2 : 0.8, lean: run ? 0.3 : -0.05, mouth: run ? 'scream' : 'flat', eyeBig: 1.3, eyeX: run ? 1 : 0.9, hairUp: run ? 1 : 0, raise: 1,
      hands: run ? [[-160, -250 + wig(t, 18, 30)], [160, -250 + wig(t, 18, 30, 1)]] : [[-84, -10], [30, -300]] });
    if (run) for (let i = 0; i < 4; i++) { const k = ((t * 3 + i / 4) % 1); ell(x + 60 + k * 120, 1175 - k * 20, 22 * (1 - k) + 6, 14 * (1 - k) + 4); ctx.fillStyle = `rgba(230,215,190,${0.8 * (1 - k)})`; ctx.fill(); }
    vignette(0.35); return;
  }
  if (t < 63.9) { // РОСТ веника до 120 м и начало падения
    const g = growK(t, 62.2, 1.1), k = smooth(clamp((t - 62.2) / 1.1)), p = 300 * Math.pow(7 / 300, k);
    setWorld(p, lerp(470, 470, k), lerp(1180, 1160, k));
    skyFill(SKY_SUN); glow(560, 300, 260, 'rgba(255,230,170,.5)');
    cityW(91, -120, 120, 15, 60, { wmin: 14, wvar: 16 });
    groundW('#cbc3b6');
    const lenPx = 1.2 * Math.pow(100, g) * P, tip = t > 63.4 ? -Math.pow(seg(t, 63.4, 63.9), 2) * 0.9 : 0;
    broomObj(t, X(0), GY, lenPx / 400, tip + (1 - g) * wig(t, 40, 0.03));
    mishaW(t, lerp(-3, -30, seg(t, 62.2, 63.9)), { k: lerp(1, 3, k), flip: true, walk: t * 18, walkAmp: 1.2, lean: 0.3, mouth: 'scream', eyeBig: 1.3, hairUp: 1, hands: [[-160, -260], [160, -260]] });
    if (t > 63.4) { ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; ctx.beginPath(); ell(X(-40), GY + 10, 400 * seg(t, 63.4, 63.9), 20); ctx.fill(); ctx.restore(); }
    vignette(0.3); SHAKE = t < 63.3 ? 8 * (1 - k * 0.5) : 4; flash(t, 62.2, 0.12); CAP_Y = 1190; return;
  }
  if (t < 64.6) { // ВЗМАХ: стена соломы сметает Мишу из кадра
    skyFill(SKY_SUN); skyline(17, 900, 'rgba(140,90,120,.35)', 1); streetFront(t);
    const k = (t - 63.9) / 0.7, wx = lerp(1000, -900, k), hit = 63.9 + 0.7 * (1000 - 330) / 1900;
    const flyK = clamp((t - hit) / 0.35);
    if (t < hit) misha(t, 330, 1180 - 226 * 0.6, { s: 0.6, flip: true, walk: t * 18, walkAmp: 1.2, lean: 0.3, mouth: 'scream', eyeBig: 1.4, hairUp: 1, raise: 1, hands: [[-160, -260], [160, -260]] });
    else { ctx.save(); ctx.translate(330 - flyK * 700, 1000 - flyK * 900 + flyK * flyK * 200); ctx.rotate(-flyK * 9); misha(t, 0, 0, { s: 0.6, mouth: 'scream', eyeBig: 1.4, hairUp: 1, hands: [[-180, -250], [180, -250]], legs: [[-120, 160], [120, 180]] }); ctx.restore(); }
    ctx.save(); ctx.translate(wx, 0);
    ctx.beginPath(); ctx.moveTo(-60, -50); ctx.lineTo(2000, -50); ctx.lineTo(2000, 1190); ctx.quadraticCurveTo(900, 1260, 0, 1180); ctx.quadraticCurveTo(-120, 600, -60, -50); ctx.closePath(); ol('#e8c25a', 10);
    for (let i = 0; i < 26; i++) line([40 + i * 70, -50, i * 68 - 10, 1185], 8, i % 2 ? '#b8903a' : '#f3d778');
    ctx.restore();
    for (let i = 0; i < 18; i++) { const a = R(i); ell(wx - 40 - a * 260, 1150 - R(i * 3) * 500, 40 + a * 70, 30 + a * 50); ctx.fillStyle = 'rgba(230,215,190,.85)'; ctx.fill(); }
    SHAKE = 14; CAP_Y = 1110; return;
  }
  if (t < 65.3) { // пыль оседает, звёздочка в небе
    skyFill(SKY_SUN); skyline(17, 900, 'rgba(140,90,120,.35)', 1); giantsBack(t); streetFront(t);
    broomObj(t, 720, 1150, 2.2, -1.5);
    dustCloud(t, 64.4, 360, 1100, 320, 1.3);
    const s = pulse(t, 64.8, 0.4); sparkle(120, 210, 10 + s * 40, 0.4 + s);
    vignette(0.35); return;
  }
  if (t < 71.2) { // финальная панорама: всё, что он купил; Миша падает в стакан
    const pan = seg(t, 65.3, 71.2);
    skyFill([[0, '#3b3f8a'], [0.45, '#ff8a6a'], [0.8, '#ffc27a'], [1, '#ffe7b0']]); glow(360, 820, 420, 'rgba(255,220,150,.6)');
    ctx.save(); ctx.translate(360, 640); const z = lerp(1.0, 1.12, pan); ctx.scale(z, z); ctx.translate(-360 - lerp(-20, 20, pan), -640);
    skyline(17, 880, 'rgba(110,60,110,.4)', 1.1);
    giantsBack(t, 0.7);
    ctx.fillStyle = '#b9b2a6'; ctx.fillRect(-100, 960, W + 200, 400); line([-100, 960, W + 100, 960], 6, INK);
    broomObj(t, 760, 1060, 1.4, -1.48);
    cupObj(t, 520, 1160, 300, { lid: 1, steam: 0.5 });
    const fall = clamp((t - 69.75) / 0.45);
    if (fall > 0 && fall < 1) { ctx.save(); ctx.translate(lerp(380, 520, fall), lerp(-120, 900, fall * fall)); ctx.rotate(fall * 8); misha(t, 0, 0, { s: 0.3, mouth: 'scream', hairUp: 1, hands: [[-180, -250], [180, -250]] }); ctx.restore(); }
    if (t > 70.2) { for (let i = 0; i < 14; i++) { const k = (t - 70.2) / 0.8; if (k < 1) { const a = -Math.PI / 2 + (R(i) - 0.5) * 2; ell(520 + Math.cos(a) * 260 * k, 900 + Math.sin(a) * 260 * k + 300 * k * k, 10, 12); ctx.fillStyle = i % 2 ? '#7a4422' : '#e3c39a'; ctx.fill(); } } const a = seg(t, 70.2, 70.35); ctx.save(); ctx.globalAlpha = a * clamp((71.2 - t) * 4); plate('ПЛЮХ!', 520, 780, 40, '#ffffff', INK, 0.08, 1 + 0.3 * (1 - a)); ctx.restore(); }
    ctx.restore();
    if (t > 68.7) { const a = seg(t, 68.7, 68.95); ctx.save(); ctx.globalAlpha = a; bigNum('19 600 ₽', 360, 330, 92, pulse(t, 68.7, 0.4), '#ffe14d', 600); ctx.restore(); }
    vignette(0.35); CAP_Y = 1180; return;
  }
  { // Миша сидит в кофе внутри стакана; «А что купил бы ты?»
    skyFill([[0, '#3b3f8a'], [0.45, '#ff8a6a'], [0.8, '#ffc27a'], [1, '#ffe7b0']]); glow(360, 760, 400, 'rgba(255,220,150,.6)');
    skyline(17, 900, 'rgba(110,60,110,.4)', 1.1);
    ell(360, 1040, 440, 80); ol('#6b3e1f', 8); ell(250, 1030, 160, 26); ctx.fillStyle = '#e3c39a'; ctx.fill();
    for (let i = 0; i < 3; i++) { const k = ((t * 0.7 + i / 3) % 1); ell(360, 1060, 140 + k * 280, 20 + k * 50); ctx.lineWidth = 4; ctx.strokeStyle = `rgba(255,230,190,${0.7 * (1 - k)})`; ctx.stroke(); }
    const ms = 0.92, my = 1200;
    misha(t, 360, my, { s: ms, mouth: talk(t, 71.4, 72.48, 'grin'), eyeX: 0.1, raise: 0.6, headRot: wig(t, 2, 0.08), hands: [[-150, -150], [190, -380 + wig(t, 10, 25)]] });
    [[-40, -400], [20, -430], [60, -395], [-10, -440]].forEach(([dx, dy]) => { ell(360 + dx * ms, my + dy * ms, 24, 18); ol('#f4ead6', 4); });
    ell(360, 1120, 480, 50); ctx.fillStyle = '#6b3e1f'; ctx.fill(); ell(470, 1115, 120, 16); ctx.fillStyle = '#e3c39a'; ctx.fill();
    rr(-40, 1130, W + 80, 300, 0); ol('#8fe3c8', 10); rr(-40, 1112, W + 80, 36, 18); ol('#8fe3c8', 10);
    ctx.fillStyle = 'rgba(20,90,80,.2)'; ctx.fillRect(470, 1150, 400, 300);
    const a = seg(t, 71.3, 71.55); ctx.save(); ctx.globalAlpha = a;
    plate('А ЧТО КУПИЛ', W / 2, 300, 56, '#ffffff', INK, -0.03, 1 + 0.25 * (1 - a)); plate('БЫ ТЫ?', W / 2, 410, 70, '#ffd23a', INK, 0.03, 1 + 0.25 * (1 - a));
    ctx.restore();
    if (t > 72.6) { const b = seg(t, 72.6, 72.9); ctx.save(); ctx.globalAlpha = b; plate('ПИШИ В КОММЕНТАРИЯХ', W / 2, 520, 30, '#e3352a', '#ffffff', 0); ctx.restore(); }
    vignette(0.3); CAP_Y = 1180; return;
  }
}
