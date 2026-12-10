// «1 копейка или 1 000 000 рублей?» — 85 с, 9:16. render(t) рисует кадр в момент t (сек).
// Использует функции из lib.js (hero, text, rr, ol, ell, line, thick, camera, puffs, mixC, seg, R …).

// ---------- деньги и формат ----------
const DAY_VAL = d => Math.round(Math.pow(2, d - 1)) / 100; // 0,01 ₽ · 2^(d-1)
function fmt(v) {
  const s = v.toFixed(2); let [i, d] = s.split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return i + ',' + d;
}
const NOTE = { 5000: ['#ec7a3c', '#a9441b', '#ffd2b0'], 1000: ['#4fae8c', '#2a6b55', '#c9f0e0'], 100: ['#c39a62', '#7d5a2c', '#f3e2c2'], 50: ['#7aa0d4', '#3f659c', '#d7e5fa'] };
function note(x, y, w, rot, den = 5000, alpha = 1) {
  const h = w * 0.46, [c0, c1, c2] = NOTE[den];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = alpha;
  rr(-w / 2, -h / 2, w, h, w * 0.04); ol(c0, Math.max(2, w * 0.025));
  rr(-w / 2 + w * 0.05, -h / 2 + h * 0.1, w * 0.9, h * 0.8, w * 0.03); ctx.lineWidth = Math.max(1, w * 0.012); ctx.strokeStyle = c1; ctx.stroke();
  ell(-w * 0.24, 0, h * 0.28, h * 0.28); ctx.fillStyle = c2; ctx.fill(); ctx.strokeStyle = c1; ctx.stroke();
  if (w > 40) {
    text(String(den), w * 0.18, -h * 0.08, h * 0.38, '#ffffff', c1, 'center', h * 0.06);
    text('РУБЛЕЙ', w * 0.18, h * 0.24, h * 0.14, c1, 'rgba(0,0,0,0)', 'center', 0.01);
    text('₽', -w * 0.24, 0, h * 0.32, c1, 'rgba(0,0,0,0)', 'center', 0.01);
  }
  ctx.restore();
}
function bundle(x, y, w, den = 5000, rot = 0) { // пачка
  const h = w * 0.46, d = w * 0.1, [c0, c1] = NOTE[den];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rr(-w / 2, -h / 2 + d * 0.4, w, h + d * 0.6, w * 0.04); ol(c1, Math.max(2, w * 0.03));
  for (let i = 1; i < 4; i++) line([-w / 2 + 3, h / 2 + d * i * 0.22, w / 2 - 3, h / 2 + d * i * 0.22], 1, 'rgba(255,255,255,.5)');
  rr(-w / 2, -h / 2, w, h, w * 0.04); ol(c0, Math.max(2, w * 0.03));
  ell(-w * 0.26, 0, h * 0.24, h * 0.24); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
  rr(-w * 0.07, -h / 2 - 2, w * 0.14, h + d + 4, 2); ctx.fillStyle = '#f6f0dd'; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.015); ctx.strokeStyle = INK; ctx.stroke();
  if (w > 60) text(String(den), w * 0.26, 0, h * 0.3, '#ffffff', c1, 'center', h * 0.05);
  ctx.restore();
}
function coin(x, y, r, label = '1 коп.', rot = 0, spin = 0, gold = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.08, Math.abs(Math.cos(spin))), 1);
  const base = gold ? '#ffcf3a' : '#e3a548', dark = gold ? '#c98d0b' : '#a86a1c';
  ell(0, 0, r, r); ol(base, Math.max(2.5, r * 0.09));
  ell(0, 0, r * 0.78, r * 0.78); ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.strokeStyle = dark; ctx.stroke();
  if (r > 14) text(label, 0, 2, r * (label.length > 3 ? 0.42 : 0.7), dark, 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.88, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = r * 0.1; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
  ctx.restore();
}
function suitcase(x, y, s, open, t, glow = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (open > 0 && glow) { const g = ctx.createRadialGradient(0, -40, 10, 0, -40, 260); g.addColorStop(0, `rgba(255,230,120,${0.55 * open})`); g.addColorStop(1, 'rgba(255,230,120,0)'); ctx.fillStyle = g; ctx.fillRect(-300, -320, 600, 500); }
  if (open > 0) {
    ctx.save(); ctx.scale(1, open); rr(-150, -200, 300, 190, 16); ol('#4a2c1a'); rr(-136, -186, 272, 162, 10); ol('#6b3f24', 4); ctx.restore();
    rr(-150, -10, 300, 30, 6); ol('#3a2214');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) bundle(-108 + c * 72, 4 - r * 32 + 22, 66, 5000);
  }
  rr(-150, 10, 300, 150, 18); ol('#5a351f');
  rr(-150, 10, 300, 150, 18); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.stroke();
  rr(-40, open > 0 ? 150 : -10, 80, 24, 8); ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
  rr(-110, 60, 40, 22, 4); ol('#d9b23c', 4); rr(70, 60, 40, 22, 4); ol('#d9b23c', 4);
  ctx.restore();
}
function dealer(t, x, y, s, p = {}) { // богач: y — таз
  ctx.save(); ctx.translate(x + (p.shake ? Math.sin(t * 50) * 3 : 0), y); ctx.rotate(p.rot || 0); ctx.scale(s, s);
  thick([-30, 0, -34, 190], 40, '#1d1d26'); thick([30, 0, 34, 190], 40, '#1d1d26');
  ell(-40, 204, 38, 16); ol('#0d0d12'); ell(40, 204, 38, 16); ol('#0d0d12');
  ell(0, -90, 115, 125); ol('#22222c');
  ctx.beginPath(); ctx.moveTo(-34, -205); ctx.lineTo(34, -205); ctx.lineTo(0, -60); ctx.closePath(); ol('#f7f3ea', 4);
  ctx.beginPath(); ctx.moveTo(0, -192); ctx.lineTo(-30, -210); ctx.lineTo(-30, -176); ctx.closePath(); ctx.moveTo(0, -192); ctx.lineTo(30, -210); ctx.lineTo(30, -176); ctx.closePath(); ol('#d3242c', 4);
  ctx.beginPath(); ctx.arc(-50, -100, 40, 0.2, 2.4); ctx.lineWidth = 5; ctx.strokeStyle = '#f2c12e'; ctx.stroke();
  const hy = -270;
  ell(0, hy, 70, 66); ol('#f4b99a');
  ell(-34, hy + 20, 13, 8); ctx.fillStyle = 'rgba(230,90,80,.5)'; ctx.fill(); ell(34, hy + 20, 13, 8); ctx.fill();
  // глаза и монокль
  const big = p.eyeBig || 1;
  [-1, 1].forEach(k => {
    if (p.closed) { line([k * 22 - 10, hy - 12, k * 22 + 10, hy - 12], 5, INK); return; }
    if (p.laugh) { line([k * 22 - 10, hy - 8, k * 22, hy - 16, k * 22 + 10, hy - 8], 5, INK); return; }
    ell(k * 22, hy - 12, 8 * big, 9 * big); ol('#fff', 3); ell(k * 22, hy - 12, 3.5, 3.5); ctx.fillStyle = INK; ctx.fill();
  });
  if (!p.laugh && !p.closed) { ell(22, hy - 12, 15, 15); ctx.lineWidth = 3; ctx.strokeStyle = '#d9b23c'; ctx.stroke(); line([36, hy - 6, 44, hy + 30], 2, '#d9b23c'); }
  // усы
  ctx.beginPath(); ctx.moveTo(0, hy + 14); ctx.quadraticCurveTo(-30, hy + 2, -52, hy + 22); ctx.quadraticCurveTo(-36, hy + 12, -20, hy + 24); ctx.quadraticCurveTo(-6, hy + 26, 0, hy + 20);
  ctx.quadraticCurveTo(6, hy + 26, 20, hy + 24); ctx.quadraticCurveTo(36, hy + 12, 52, hy + 22); ctx.quadraticCurveTo(30, hy + 2, 0, hy + 14); ol('#5b3a22', 3);
  const my = hy + 38;
  if (p.mouth === 'laugh') { ctx.beginPath(); ctx.moveTo(-24, my - 4); ctx.quadraticCurveTo(0, my + 34, 24, my - 4); ctx.closePath(); ol('#5a1a1a', 4); }
  else if (p.mouth === 'shock') { ell(0, my + 8, 13, 18); ol('#5a1a1a', 4); }
  else if (p.mouth === 'wavy') { const q = []; for (let i = 0; i <= 8; i++) q.push(-16 + i * 4, my + Math.sin(i * 1.6) * 3); line(q, 4, INK); }
  else { ctx.beginPath(); ctx.arc(0, my - 6, 14, 0.3, Math.PI - 0.3); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke(); }
  // цилиндр
  rr(-80, hy - 66, 160, 18, 8); ol('#15151c'); rr(-52, hy - 160, 104, 100, 8); ol('#15151c'); rr(-52, hy - 84, 104, 16, 0); ctx.fillStyle = '#c62a2a'; ctx.fill();
  if (p.sweat) for (let i = 0; i < 3; i++) { const ph = (t * 1.2 + i / 3) % 1; ctx.beginPath(); const sx = [-74, 70, -60][i], sy = hy - 30 + ph * 60; ctx.moveTo(sx, sy - 12); ctx.quadraticCurveTo(sx + 9, sy + 6, sx, sy + 8); ctx.quadraticCurveTo(sx - 9, sy + 6, sx, sy - 12); ctx.globalAlpha = 1 - ph; ol('#8fd3ff', 2.5); ctx.globalAlpha = 1; }
  // руки
  (p.hands || [[-130, -40], [130, -40]]).forEach((h, k) => { const sx = k ? 100 : -100; thick([sx, -150, (sx + h[0]) / 2 + (k ? 20 : -20), (-150 + h[1]) / 2, h[0], h[1]], 30, '#22222c'); ell(h[0], h[1], 18, 18); ol('#f8f6f0', 4); });
  ctx.restore();
}
function shawarma(x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rr(-28, -70, 56, 140, 26); ol('#e8c58a');
  ctx.save(); rr(-28, -70, 56, 140, 26); ctx.clip(); [['#5bb04a', -62], ['#d9442c', -48], ['#f4f0e0', -36]].forEach(([c, yy]) => { ell(0, yy, 30, 9); ctx.fillStyle = c; ctx.fill(); }); ctx.restore();
  rr(-32, 0, 64, 76, 10); ol('#f8f8f8', 5); line([-26, 26, 26, 26], 3, '#c8c8c8');
  ctx.restore();
}
function gum(x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-70, -40, 140, 80, 12); ol('#ff7ab8'); text('ЖВАЧКА', 0, -6, 24, '#ffffff', '#c23a7a', 'center', 5);
  rr(20, 22, 80, 40, 8); ol('#fff6c8', 4); text('50 ₽', 60, 42, 22, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
}
function moon(x, y, r, label) {
  const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2); g.addColorStop(0, 'rgba(255,250,210,.35)'); g.addColorStop(1, 'rgba(255,250,210,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
  ell(x, y, r, r); ol('#f4efcf');
  [[-0.3, -0.2, 0.22], [0.35, 0.1, 0.16], [-0.05, 0.4, 0.12]].forEach(([a, b, c]) => { ell(x + a * r, y + b * r, c * r, c * r); ctx.fillStyle = '#d8d1a8'; ctx.fill(); });
  if (label) { rr(x - 110, y + r + 14, 220, 50, 14); ol('#1d2b45', 5); text(label, x, y + r + 40, 30, '#7dff9a', INK, 'center', 6); }
}
function cloud(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 10; i++) { const ph = (t * 1.6 + R(i)) % 1; line([-60 + R(i * 3) * 120, 30 + ph * 140, -64 + R(i * 3) * 120, 46 + ph * 140], 4, '#7fb6ff'); }
  ctx.beginPath(); ctx.arc(-50, 10, 34, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(-10, -18, 44, Math.PI, Math.PI * 1.9); ctx.arc(40, 0, 36, Math.PI * 1.3, Math.PI * 0.5); ctx.closePath(); ol('#8c97a8');
  ctx.restore();
}
function bubble(x, y, s, txt, rot = 0, col = '#ffffff') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.font = `900 30px ${FONT}`; const w = ctx.measureText(txt).width + 40;
  rr(-w / 2, -32, w, 64, 26); ol(col, 5); ctx.beginPath(); ctx.moveTo(-10, 30); ctx.lineTo(-24, 52); ctx.lineTo(8, 30); ctx.closePath(); ol(col, 5); rr(-w / 2 + 3, -29, w - 6, 58, 24); ctx.fillStyle = col; ctx.fill();
  text(txt, 0, 1, 30, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
}
function sparkle(x, y, r, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * 0.3 : r, an = i * Math.PI / 4; ctx.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2); }
  ctx.closePath(); ctx.fillStyle = '#fff6b0'; ctx.fill(); ctx.restore();
}
function graphPanel(x, y, w, h, upto, t, flash = 0) {
  rr(x, y, w, h, 18); ol('#13203a', 6);
  for (let i = 1; i < 4; i++) line([x + 14, y + h * i / 4, x + w - 14, y + h * i / 4], 1.5, 'rgba(120,170,255,.25)');
  const pts = []; const N = 60;
  for (let i = 0; i <= N; i++) { const d = 1 + i / N * (upto - 1); pts.push(x + 20 + (w - 40) * (d - 1) / 29, y + h - 18 - (h - 40) * Math.pow(2, d - 1) / Math.pow(2, upto - 1)); }
  if (pts.length > 3) { line(pts, 10, INK); line(pts, 5, flash > 0 && Math.sin(t * 30) > 0 ? '#ffffff' : '#5dff8a'); ell(pts[pts.length - 2], pts[pts.length - 1], 9, 9); ol('#5dff8a', 4); }
  text('ДНИ →', x + w - 60, y + h - 4 + 14, 18, '#9fc0ff', 'rgba(0,0,0,0)', 'center', 0.01);
}
function moneyRain(t, n, seed = 1, speed = 260, alpha = 1) {
  for (let i = 0; i < n; i++) {
    const ph = (t * speed / 1500 + R(i + seed)) % 1; const x = R(i * 7 + seed) * W + Math.sin(t * 2 + i) * 30, y = -80 + ph * (H + 160);
    note(x, y, 70 + R(i) * 30, Math.sin(t * 3 + i) * 0.8, [5000, 1000, 5000, 100][i % 4], alpha);
  }
}
function studio(t, mood = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mixC('#25185a', '#5a3208', mood)); g.addColorStop(1, mixC('#7a2f8f', '#c9861c', mood));
  ctx.fillStyle = g; ctx.fillRect(-W, -H, W * 3, H * 3);
  ctx.save(); ctx.translate(W / 2, 420); ctx.rotate(t * 0.12);
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1600, i * Math.PI / 9, i * Math.PI / 9 + Math.PI / 18); ctx.closePath(); ctx.fillStyle = `rgba(255,255,255,${0.045 + mood * 0.03})`; ctx.fill(); }
  ctx.restore();
  // сцена-подиум
  ell(W / 2, 1150, 440, 96); ol(mixC('#2b1747', '#6a3c0c', mood));
  ell(W / 2, 1138, 400, 76); ctx.fillStyle = mixC('#40246a', '#8a5414', mood); ctx.fill();
  ell(W / 2, 1132, 300, 40); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
  // огоньки по краю
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; ell(W / 2 + Math.cos(a) * 420, 1150 + Math.sin(a) * 88, 6, 6); ctx.fillStyle = (Math.floor(t * 6) + i) % 2 ? '#ffe27a' : '#ff7ab8'; ctx.fill(); }
}
function counter(val, y, size, pop = 0, col = '#ffffff', str) {
  const s = str || (fmt(val) + ' ₽');
  ctx.font = `900 ${size}px ${FONT}`; const w = ctx.measureText(s).width; const k = Math.min(1, 650 / w);
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(k * (1 + pop * 0.3), k * (1 + pop * 0.3));
  text(s, 0, 0, size, col, INK, 'center', size * 0.2);
  ctx.restore();
}
function dayBadge(t, d, t0) {
  const k = clamp((t - t0) / 0.25), s = 0.5 + 0.5 * (1 - Math.pow(1 - k, 3)) + Math.sin(clamp((t - t0) / .45) * Math.PI) * 0.15;
  ctx.save(); ctx.translate(W / 2, 176); ctx.scale(s, s); ctx.rotate(-0.03); ctx.globalAlpha = k;
  rr(-150, -46, 300, 92, 22); ol('#ffffff', 7);
  rr(-150, -46, 300, 30, [22, 22, 0, 0]); ctx.fillStyle = '#e3352a'; ctx.fill(); rr(-150, -46, 300, 92, 22); ol(null, 7);
  text('ДЕНЬ ' + d, 0, 14, 48, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
}
function cracks(x, y, k, seed = 3) {
  for (let j = 0; j < 9; j++) {
    let px = x, py = y, an = j * 0.7 + R(seed + j); const pts = [px, py];
    for (let s = 0; s < 9 * k; s++) { an += (R(seed * 10 + j * 13 + s) - .5) * 0.8; px += Math.cos(an) * 60; py += Math.sin(an) * 60; pts.push(px, py); }
    line(pts, 6, 'rgba(20,20,30,.8)'); line(pts, 2, '#ffffff');
  }
}

// ---------- озвучка, титры, склейки ----------
// [начало, конец, текст] — конец берётся из длительности реплики
const SUBS = window.SUBS_OVERRIDE || [
  [0.46, 1.45, 'Миллион рублей'],
  [1.50, 3.11, 'прямо сейчас…'],
  [3.00, 4.27, '…или одна копейка,'],
  [4.32, 5.51, 'которая удваивается'],
  [5.56, 7.73, 'каждый день 30 дней?'],
  [7.50, 9.13, 'Все берут миллион.'],
  [9.18, 11.03, 'А я выбрал копейку.'],
  [11.80, 14.39, 'Богач рассмеялся мне в лицо.'],
  [14.44, 15.35, 'Ладно…'],
  [15.40, 16.69, 'посмотрим.'],
  [16.80, 18.03, 'День первый.'],
  [18.08, 19.39, 'Одна копейка.'],
  [19.44, 21.45, 'Даже на жвачку не хватит.'],
  [22.70, 23.93, 'День пятый.'],
  [23.98, 25.61, 'Шестнадцать копеек.'],
  [25.66, 27.51, 'Кажется, я ошибся.'],
  [27.40, 28.71, 'День десятый.'],
  [28.76, 30.87, '5 рублей 12 копеек.'],
  [30.92, 32.53, 'Друзья смеются.'],
  [33.30, 34.69, 'День пятнадцатый.'],
  [34.74, 36.45, '163 рубля.'],
  [36.50, 38.13, 'Хватит на шаурму!'],
  [38.18, 39.38, 'Но до миллиона —'],
  [39.43, 40.75, 'как до Луны.'],
  [41.30, 42.77, 'День двадцатый.'],
  [42.82, 45.45, '5 242 рубля.'],
  [45.50, 46.13, 'Стоп…'],
  [46.18, 48.19, 'оно растёт всё быстрее!'],
  [49.30, 51.01, 'День двадцать пятый.'],
  [51.06, 53.41, '167 тысяч!'],
  [53.46, 55.95, 'А богач начинает потеть.'],
  [56.28, 57.67, 'И наконец…'],
  [57.72, 59.57, 'день тридцатый!'],
  [61.28, 64.99, '5 миллионов 368 тысяч рублей!'],
  [65.04, 67.77, 'Это в 5 раз больше миллиона!'],
  [71.56, 72.55, 'А если бы был'],
  [72.60, 74.45, '31-й день?'],
  [78.60, 79.99, 'А ты бы что выбрал —'],
  [80.04, 81.67, 'копейку или миллион?'],
  [81.72, 83.25, 'Пиши в комментариях!'],
];
function captions(t) {
  const s = SUBS.find(q => t >= q[0] && t < q[1]); if (!s) return;
  const a = clamp(Math.min((t - s[0]) / 0.12, (s[1] - t) / 0.08));
  const lines = wrap(s[2], 620, 52);
  ctx.save(); ctx.globalAlpha = a;
  const pop = 1 + 0.12 * (1 - clamp((t - s[0]) / 0.15));
  ctx.translate(W / 2, 1000); ctx.scale(pop, pop);
  lines.forEach((l, i) => text(l, 0, (i - (lines.length - 1) / 2) * 62, 52, '#ffffff', INK, 'center', 12));
  ctx.restore();
}
function wrap(s, maxW, size) {
  ctx.font = `900 ${size}px ${FONT}`; const words = s.split(' '), out = []; let cur = '';
  words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > maxW && cur) { out.push(cur); cur = w; } else cur = tst; });
  if (cur) out.push(cur); return out;
}
const CUTS = [7, 11.5, 16.5, 21.5, 27, 33, 41, 49, 56, 61, 71, 78];

// ---------- сцены ----------
const HY = 925; // таз героя на подиуме
function dayScene(t, t0, d, prevVal, mood, props) {
  const val = DAY_VAL(d), lt = t - t0;
  const roll = seg(t, t0 + 0.25, t0 + 1.0), v = lerp(prevVal, val, roll);
  const pop = Math.max(0, 1 - (t - t0 - 1.0) / 0.35) * (t > t0 + 1.0 ? 1 : 0);
  ctx.save(); camera(lerp(1.14, 1, seg(t, t0, t0 + 0.3)), W / 2, H / 2, pop * 6, t);
  studio(t, mood);
  props(t, lt, v);
  ctx.restore();
  dayBadge(t, d, t0);
  counter(v, 330, 92, pop, t > t0 + 1.0 ? '#ffe14d' : '#ffffff');
  if (pop > 0) for (let i = 0; i < 10; i++) sparkle(W / 2 + Math.cos(i) * (150 + pop * 0) * (1.6 - pop), 330 + Math.sin(i * 2.3) * 70 * (1.6 - pop), 16, pop);
}

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);

  if (t < 7) { // 1 — хук
    const smash = seg(t, 0, 0.35);
    ctx.save(); camera(lerp(1.25, 1, smash), W / 2, H / 2, t < 0.45 ? 10 * (1 - smash) : 0, t);
    studio(t, 0.35);
    // слева — чемодан с миллионом, справа — копейка
    const bob = Math.sin(t * 3) * 8;
    suitcase(180, 660 + bob, 0.82, 1, t);
    text('1 000 000 ₽', 180, 470 + bob, 48, '#7dff9a', INK, 'center', 10);
    const cs = t > 2.5 ? 1 + 0.12 * Math.sin((t - 2.5) * 9) * Math.exp(-(t - 2.5) * 1.5) : 1;
    coin(548, 640 - bob, 108 * cs, '1 коп.', 0, t * 1.4);
    text('0,01 ₽', 548, 470 - bob, 48, '#ffd24d', INK, 'center', 10);
    // молния VS
    ctx.save(); ctx.translate(362, 650); ctx.rotate(0.15); ctx.beginPath(); ctx.moveTo(-18, -90); ctx.lineTo(22, -90); ctx.lineTo(4, -12); ctx.lineTo(30, -12); ctx.lineTo(-24, 96); ctx.lineTo(-6, 14); ctx.lineTo(-30, 14); ctx.closePath(); ol('#ffe14d', 6); ctx.restore();
    // удвоения ×2
    if (t > 3.6) for (let i = 0; i < 4; i++) { const k = seg(t, 3.6 + i * 0.35, 3.9 + i * 0.35); if (k > 0) text('×2', 470 + (i % 2) * 150, 780 + Math.floor(i / 2) * 60 - k * 20, 40, '#ffffff', INK, 'center', 8 * k + 0.01); }
    const look = Math.sin(t * 2.2);
    hero(t, 362, HY + 20, { pose: 'stand', s: 0.9, eyeX: look, brow: 1, mouth: t < 2.5 ? 'o' : 'flat', raise: t > 2.5 ? 1 : 0, hands: [[-60, -30], [60, -30]] });
    text('?', 362 + Math.sin(t * 4) * 6, 545, 80, '#ffffff', INK, 'center', 12);
    ctx.restore();
    // заголовок
    ctx.save(); ctx.translate(W / 2, 180); const ts = lerp(2.2, 1, ease(smash)); ctx.scale(ts, ts); ctx.rotate(-0.04);
    text('1 КОПЕЙКА', 0, -48, 74, '#ffd24d', INK, 'center', 15);
    text('или', 0, 12, 38, '#ffffff', INK, 'center', 8);
    text('1 000 000 ₽?', 0, 72, 74, '#7dff9a', INK, 'center', 15);
    ctx.restore();
    if (t > 4.2) { const k = seg(t, 4.2, 4.5); ctx.save(); ctx.globalAlpha = k; rr(130, 846, 460, 66, 20); ol('#e3352a', 6); text('×2 КАЖДЫЙ ДЕНЬ · 30 ДНЕЙ', W / 2, 880, 30, '#ffffff', INK, 'center', 6); ctx.restore(); }
  }
  else if (t < 11.5) { // 2 — выбор
    ctx.save(); camera(1.05, W / 2, H / 2 + 20, t > 9.4 && t < 9.6 ? 6 : 0, t);
    studio(t, 0.3);
    const fly = seg(t, 9.0, 9.4);
    const dk = t > 9.4 ? { mouth: 'shock', eyeBig: 1.5 } : { mouth: 'smile' };
    dealer(t, 170, HY, 0.78, { ...dk, hands: [[-60, -80], [80, -80]] });
    suitcase(185, 830, 0.62, 1, t);
    const point = seg(t, 8.3, 8.7);
    const handR = t < 9.4 ? [lerp(70, -10, point), lerp(-60, -250, point)] : [-60, -150];
    hero(t, 540, HY, { pose: 'stand', s: 0.92, eyeX: t < 9.4 ? -0.8 : 0, eyeY: -0.3, brow: t < 9.4 ? -0.6 : -0.2, mouth: t < 9.4 ? 'flat' : 'grin', hands: [[-70, -40], handR] });
    const cx = lerp(360, 540 - 60 * 0.92, fly), cy = lerp(560 + Math.sin(t * 3) * 10, HY - 150 * 0.92 - 10, fly);
    coin(cx, cy, lerp(46, 20, fly), '1 коп.', 0, t * 3 * (1 - fly));
    if (fly < 1) for (let i = 0; i < 4; i++) sparkle(360 + Math.cos(t * 2 + i * 1.6) * 70, 560 + Math.sin(t * 2 + i * 1.6) * 70, 12, 0.8);
    ctx.restore();
    if (t > 9.4) { const k = seg(t, 9.4, 9.6); ctx.save(); ctx.translate(500, 330); ctx.scale(k, k); ctx.rotate(-0.08); text('КОПЕЙКУ!', 0, 0, 80, '#ffd24d', INK, 'center', 15); ctx.restore(); }
  }
  else if (t < 16.5) { // 3 — богач смеётся
    ctx.save(); camera(1.05, W / 2, H / 2 + 20, 0, t);
    studio(t, 0.3);
    const leave = seg(t, 14.4, 16.0);
    const dx = lerp(190, -260, leave);
    dealer(t, dx, HY, 0.82, { mouth: 'laugh', laugh: true, shake: t < 14.4, rot: Math.sin(t * 14) * 0.05, hands: [[-40, -180], [40, -180]] });
    suitcase(dx + 20, 840, 0.6, 1 - seg(t, 13.8, 14.2), t, 0);
    if (t < 14.6) for (let i = 0; i < 6; i++) { const ph = ((t - 11.5) * 0.9 + i / 6) % 1; ctx.save(); ctx.globalAlpha = Math.sin(ph * Math.PI); text('ХА', dx - 80 + (i % 3) * 80 + Math.sin(i + t * 4) * 10, 520 - ph * 260, 40 + (i % 2) * 14, '#ffffff', INK, 'center', 8); ctx.restore(); }
    hero(t, 540, HY, { pose: 'stand', s: 0.92, eyeX: -0.8, brow: t < 14.5 ? 0.4 : -0.5, raise: 1, mouth: t < 14.5 ? 'flat' : 'smile', hands: [[-60, -150], [70, -40]] });
    coin(540 - 60 * 0.92, HY - 150 * 0.92 - 10, 20, '1 коп.', 0, 0);
    ctx.restore();
    if (t > 15.0) { const k = seg(t, 15.0, 15.25); ctx.save(); ctx.globalAlpha = k; text('ПОСМОТРИМ…', W / 2, 330, 64, '#ffffff', INK, 'center', 12); ctx.restore(); }
  }
  else if (t < 21.5) { // День 1
    dayScene(t, 16.5, 1, 0, 0.05, (t, lt) => {
      const f = hero(t, 300, HY, { pose: 'stand', s: 0.95, eyeX: 0.6, eyeY: -0.5, brow: 0.8, mouth: 'flat', hands: [[-70, -40], [120, -230]] });
      const cx = 300 + 120 * 0.95, cy = HY - 230 * 0.95 - 22;
      coin(cx, cy, 14, '1', 0, 0);
      // лупа
      const mg = seg(t, 18.0, 18.3);
      if (mg > 0) { ctx.save(); ctx.globalAlpha = mg; ell(cx + 70, cy - 90, 80, 80); ol('rgba(210,240,255,.35)', 10); ctx.save(); ell(cx + 70, cy - 90, 76, 76); ctx.clip(); coin(cx + 70, cy - 90, 52, '1 коп.', 0, 0); ctx.restore(); thick([cx + 126, cy - 34, cx + 170, cy + 10], 16, '#6b3a18'); ctx.restore(); }
      gum(565, 800, 1.05);
      const x = seg(t, 19.6, 19.9);
      if (x > 0) { line([500, 660, 500 + 120 * x, 660 + 120 * x], 16, '#e3241a'); line([620, 660, 620 - 120 * x, 660 + 120 * x], 16, '#e3241a'); }
    });
  }
  else if (t < 27) { // День 5
    dayScene(t, 21.5, 5, 0.01, 0.0, (t, lt) => {
      const sad = t > 23.6;
      hero(t, 360, HY, { pose: 'stand', s: 0.95, eyeY: 0.6, brow: 1, mouth: sad ? 'wavy' : 'flat', hands: [[-40, -60], [60, -60]] });
      // ладони с 16 монетками
      for (let i = 0; i < 16; i++) coin(360 - 40 + (i % 6) * 16 + (Math.floor(i / 6) % 2) * 8, HY - 70 - Math.floor(i / 6) * 10, 10, '', 0, 0);
      if (sad) cloud(360, 450 + Math.sin(t * 2) * 6, 1.1 * seg(t, 23.6, 23.9) + 0.001, t);
    });
  }
  else if (t < 33) { // День 10
    dayScene(t, 27, 10, 0.16, 0.05, (t, lt) => {
      for (let i = 0; i < 30; i++) coin(470 + (R(i) - .5) * 180 * (1 - Math.floor(i / 10) * 0.3), 1110 - Math.floor(i / 10) * 18 - R(i * 3) * 8, 14, '', R(i) - .5, 0);
      coin(520, 1050, 34, '5 ₽', 0.1, 0, 1);
      hero(t, 250, HY, { pose: 'stand', s: 0.95, eyeX: 0.4, brow: t > 29.6 ? -1 : 0.4, mouth: 'flat', hands: [[-20, -95], [20, -95]] });
      const bl = [['АХАХА', 560, 520, 0.12], ['КОПЕЕЧНИК!', 210, 470, -0.1], ['ХА-ХА', 560, 690, -0.08], ['НУ ТЫ И…', 170, 640, 0.08]];
      bl.forEach(([s, x, y, r], i) => { const k = seg(t, 29.6 + i * 0.35, 29.85 + i * 0.35); if (k > 0) bubble(x, y + Math.sin(t * 5 + i) * 4, k, s, r); });
    });
  }
  else if (t < 41) { // День 15
    const up = seg(t, 37.0, 37.4);
    dayScene(t, 33, 15, 5.12, 0.15, (t, lt) => {
      ctx.save();
      if (up > 0) { ctx.save(); ctx.globalAlpha = up; ctx.translate(0, (1 - up) * 60); moon(580, 560, 58, '1 000 000 ₽'); for (let i = 0; i < 8; i++) { ell(400 + i * 20, 760 - i * 22, 3, 3); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(); } ctx.restore(); }
      hero(t, 330, HY, { pose: 'stand', s: 0.95, eyeY: up > 0.3 ? -1 : 0.2, eyeX: up > 0.3 ? 0.8 : 0, brow: up > 0.3 ? 1 : -0.3, mouth: up > 0.3 ? 'o' : 'grin', hands: [[-110, -170], [110, -170]] });
      note(330 - 110 * .95 - 10, HY - 170 * .95 - 30, 120, -0.3, 100);
      note(330 - 110 * .95 + 20, HY - 170 * .95 - 10, 110, -0.1, 50);
      shawarma(330 + 110 * .95 + 10, HY - 170 * .95 - 40, 0.9, 0.25);
      coin(200, 1100, 18, '10', 0, 0, 1); coin(230, 1106, 14, '1', 0, 0); coin(470, 1104, 18, '2', 0, 0);
      ctx.restore();
    });
  }
  else if (t < 49) { // День 20
    dayScene(t, 41, 20, 163.84, 0.3, (t, lt) => {
      const stop = t > 45.6;
      graphPanel(400, 450, 280, 230, lerp(15, 20, seg(t, 42, 45.5)), t, stop ? 1 : 0);
      hero(t, 250, HY, { pose: 'stand', s: 0.95, eyeX: stop ? 1 : 0.2, eyeY: stop ? -0.6 : -0.6, eyeBig: stop ? 1.35 : 1, brow: stop ? 1 : -0.3, mouth: stop ? 'shock' : 'grin', hands: [[-80, -60], [90, -250]] });
      note(250 + 90 * .95, HY - 250 * .95 - 40, 160, -0.15 + Math.sin(t * 4) * 0.05, 5000);
      if (stop) { const k = seg(t, 45.6, 45.8); text('СТОП!', 540, 760, 70 * k + 1, '#ff4a3a', INK, 'center', 12); }
    });
  }
  else if (t < 56) { // День 25
    dayScene(t, 49, 25, 5242.88, 0.5, (t, lt) => {
      graphPanel(400, 450, 280, 230, lerp(20, 25, seg(t, 49.5, 52)), t, 0);
      // 33 купюры по 5000 — стопкой
      for (let i = 0; i < 33; i++) note(520 + Math.sin(i) * 4, 1090 - i * 7, 190, Math.sin(i * 1.7) * 0.05, 5000);
      note(250 + 100 * .95, HY - 200 * .95, 150, -0.4, 5000); note(250 + 100 * .95 + 30, HY - 200 * .95 + 10, 150, -0.15, 5000);
      hero(t, 250, HY, { pose: 'stand', s: 0.95, glasses: true, eyeX: 0.4, brow: -0.4, mouth: 'grin', hands: [[-90, -60], [100, -200]] });
      const peek = seg(t, 52.0, 52.6);
      dealer(t, lerp(900, 640, peek), HY + 20, 0.7, { sweat: true, mouth: 'wavy', eyeBig: 1.3, hands: [[-120, -260], [100, -40]] });
    });
  }
  else if (t < 61) { // День 30 — барабанная дробь
    const t0 = 56;
    ctx.save(); camera(lerp(1.14, 1, seg(t, t0, t0 + 0.3)) + seg(t, 57, 61) * 0.08, W / 2, H / 2, t > 57.2 ? 2 + seg(t, 57.2, 61) * 5 : 0, t);
    studio(t, 0.6);
    hero(t, 250, HY, { pose: 'stand', s: 0.95, squint: t > 57.2, brow: 1, mouth: 'teeth', shiver: 0.4, hands: [[-30, -230], [30, -230]] });
    dealer(t, 560, HY + 20, 0.7, { sweat: true, mouth: 'shock', eyeBig: 1.4, hands: [[-60, -270], [60, -270]] });
    ctx.restore();
    dayBadge(t, 30, t0);
    if (t < 57.2) counter(167772.16, 330, 92);
    else { // случайные цифры
      const k = Math.floor(t * 24); const digs = [...'5368709'].map((c, i) => String(Math.floor(R(k * 7 + i) * 10))).join('');
      const s = digs.slice(0, 1) + ' ' + digs.slice(1, 4) + ' ' + digs.slice(4) + ',' + Math.floor(R(k) * 90 + 10) + ' ₽';
      counter(0, 330, 92, 0, '#ffffff', s);
    }
  }
  else if (t < 71) { // финал — гора денег
    const out = seg(t, 61.6, 63.2);
    ctx.save(); camera(lerp(1.3, 1, out), W / 2, lerp(500, 640, out), t < 61.5 ? 8 : 0, t);
    studio(t, 1);
    mountain(t, 1);
    // герой на вершине
    hero(t, 360, 470, { pose: 'stand', s: 0.7, eyeBig: 1.45, mouth: 'shock', brow: 1, raise: 0, hands: [[-130, -260], [130, -260]], shiver: 0.3 });
    // богач в обмороке
    dealer(t, 110, 1075, 0.5, { closed: true, mouth: 'shock', rot: -1.45 });
    suitcase(240, 1085, 0.28, 0, t, 0); text('1 000 000 ₽', 240, 1150, 22, '#ffffff', INK, 'center', 5);
    moneyRain(t, 22, 5, 300);
    ctx.restore();
    const pop = Math.max(0, 1 - (t - 61) / 0.4);
    counter(5368709.12, 210, 86, pop, '#ffe14d');
    if (pop > 0) { ctx.fillStyle = `rgba(255,255,255,${pop * 0.8})`; ctx.fillRect(0, 0, W, H); }
    if (t > 65.2) { const k = seg(t, 65.2, 65.45); ctx.save(); ctx.translate(W / 2, 330); ctx.scale(k, k); ctx.rotate(-0.05); rr(-280, -44, 560, 88, 24); ol('#e3352a', 7); text('В 5 РАЗ БОЛЬШЕ!', 0, 2, 52, '#ffffff', INK, 'center', 9); ctx.restore(); }
  }
  else if (t < 78) { // поворот — 31-й день
    const grow = seg(t, 73.6, 74.6), fly = seg(t, 74.6, 75.6), slap = seg(t, 75.5, 75.65);
    ctx.save(); camera(1 - grow * 0.5, W / 2, 640 - grow * 100, grow > 0 && grow < 1 ? 9 : (t > 75.5 && t < 76.0 ? 14 : 0), t);
    studio(t, 1 - 0.6 * seg(t, 71, 71.5) + 0.6 * grow);
    mountain(t, 1 + grow);
    hero(t, 360, 1150 - 680 * (1 + grow), { pose: 'stand', s: 0.7, eyeBig: 1.5, mouth: 'shock', brow: 1, hands: [[-130, -260], [130, -260]] });
    ctx.restore();
    // купюры летят в камеру
    if (fly > 0) for (let i = 0; i < 16; i++) { const k = clamp(fly * 1.4 - i * 0.03); if (k <= 0) continue; const s = 0.3 + k * k * 6; note(W / 2 + (R(i) - .5) * 600 * k, 640 + (R(i * 3) - .5) * 900 * k, 90 * s, (R(i * 5) - .5) * 2, 5000, 1); }
    if (t < 73.6) { ctx.fillStyle = `rgba(10,10,30,${0.45 * seg(t, 71, 71.4)})`; ctx.fillRect(0, 0, W, H); }
    if (t > 72.4) { const k = seg(t, 72.4, 72.7); ctx.save(); ctx.translate(W / 2, 200); ctx.scale(k, k); text('ДЕНЬ 31?', 0, 0, 96, '#ffffff', INK, 'center', 16); ctx.restore(); }
    if (t > 73.6) counter(10737418.24, 330, 86, Math.max(0, 1 - (t - 73.6) / 0.4), '#7dff9a');
    if (slap > 0) {
      ctx.save(); ctx.translate(W / 2 - 150, H / 2 + 40); ctx.rotate(0.16); note(0, 0, 1100, 0, 5000); ctx.restore();
      cracks(W / 2 + 40, H / 2 - 60, seg(t, 75.6, 75.9), 5);
      if (t < 75.8) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - 75.5) / 0.3)})`; ctx.fillRect(0, 0, W, H); }
    }
  }
  else { // концовка — вопрос зрителю
    ctx.save(); camera(1, W / 2, H / 2, 0, t);
    studio(t, 0.4);
    moneyRain(t, 10, 9, 160, 0.9);
    const k = seg(t, 78, 78.4);
    hero(t, 360, HY + 380 - 140 * k, { pose: 'stand', s: 1.35, eyeX: Math.sin(t * 2.4), brow: 1, raise: 1, mouth: 'flat', hands: [[-80, -40], [80, -40]] });
    note(360 + 40, HY + 380 - 140 * k - 330 * 1.35 - 10, 120, 0.4, 5000);
    ctx.restore();
    ctx.save(); ctx.translate(W / 2, 170); ctx.scale(k, k);
    text('А ТЫ ЧТО', 0, -40, 70, '#ffffff', INK, 'center', 14); text('БЫ ВЫБРАЛ?', 0, 36, 70, '#ffd24d', INK, 'center', 14); ctx.restore();
    const b1 = seg(t, 78.6, 78.9), b2 = seg(t, 78.9, 79.2), bob = Math.sin(t * 5) * 6;
    ctx.save(); ctx.translate(170, 400 + bob); ctx.scale(b1, b1); ctx.rotate(-0.05); rr(-130, -70, 260, 140, 30); ol('#e3a548', 8); coin(-72, 0, 38, '1 коп.'); text('1 КОП.', 38, 0, 42, '#ffffff', INK, 'center', 9); ctx.restore();
    ctx.save(); ctx.translate(550, 400 - bob); ctx.scale(b2, b2); ctx.rotate(0.05); rr(-130, -70, 260, 140, 30); ol('#3fae6a', 8); text('1 000 000 ₽', 0, 0, 34, '#ffffff', INK, 'center', 8); ctx.restore();
    text('ИЛИ', W / 2, 400, 34, '#ffffff', INK, 'center', 8);
    if (t > 81.2) { const q = seg(t, 81.2, 81.5); ctx.save(); ctx.globalAlpha = q; rr(110, 520, 500, 70, 24); ol('#e3352a', 6); text('ПИШИ В КОММЕНТАРИЯХ!', W / 2, 556, 34, '#ffffff', INK, 'center', 7); ctx.restore(); }
  }

  captions(t);
  // вспышка на склейках
  const cut = CUTS.find(c => t >= c && t < c + 0.12);
  if (cut !== undefined) { ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (t - cut) / 0.12)})`; ctx.fillRect(0, 0, W, H); }
  if (t > 84.6) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - 84.6) / 0.4)})`; ctx.fillRect(0, 0, W, H); }
}

// гора пачек: k — масштаб (1 — 5,37 млн, 2 — вдвое больше)
function mountain(t, k) {
  ctx.save(); ctx.translate(W / 2, 1150); ctx.scale(k, k);
  const rows = 11, bw = 92;
  for (let r = 0; r < rows; r++) {
    const n = rows - r + 1, y = -r * 52;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (bw - 10) + (R(r * 17 + i) - .5) * 14; bundle(x, y - 20, bw, R(r * 5 + i) > 0.85 ? 1000 : 5000, (R(r * 3 + i) - .5) * 0.25); }
  }
  for (let i = 0; i < 10; i++) sparkle((R(i) - .5) * 600, -60 - R(i * 3) * 560, 10 + 6 * Math.sin(t * 6 + i), 0.5 + 0.5 * Math.sin(t * 5 + i));
  ctx.restore();
}

window.render = render;
window.frame = (t, q = 0.92) => { render(t); return cv.toDataURL('image/jpeg', q); };
