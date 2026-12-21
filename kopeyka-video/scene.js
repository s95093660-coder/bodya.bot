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
  ctx.rotate(p.lean || 0); ctx.translate(0, -Math.sin(t * 2.3) * 2.5 - (p.bob || 0));
  ell(0, -90, 115, 125); ol('#22222c');
  ctx.beginPath(); ctx.moveTo(-34, -205); ctx.lineTo(34, -205); ctx.lineTo(0, -60); ctx.closePath(); ol('#f7f3ea', 4);
  ctx.beginPath(); ctx.moveTo(0, -192); ctx.lineTo(-30, -210); ctx.lineTo(-30, -176); ctx.closePath(); ctx.moveTo(0, -192); ctx.lineTo(30, -210); ctx.lineTo(30, -176); ctx.closePath(); ol('#d3242c', 4);
  ctx.beginPath(); ctx.arc(-50, -100, 40, 0.2, 2.4); ctx.lineWidth = 5; ctx.strokeStyle = '#f2c12e'; ctx.stroke();
  const hy = -270;
  ctx.save(); ctx.translate(0, -200); ctx.rotate(p.headRot || 0); ctx.translate(0, 200);
  ell(0, hy, 70, 66); ol('#f4b99a');
  ell(-34, hy + 20, 13, 8); ctx.fillStyle = 'rgba(230,90,80,.5)'; ctx.fill(); ell(34, hy + 20, 13, 8); ctx.fill();
  // глаза и монокль
  const big = p.eyeBig || 1;
  [-1, 1].forEach(k => {
    if (p.closed || (!p.eyeBig && !p.laugh && ((t + 0.7) % 2.9) < 0.11)) { line([k * 22 - 10, hy - 12, k * 22 + 10, hy - 12], 5, INK); return; }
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
  ctx.restore();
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
function counter(val, y, size, pop = 0, col = '#ffe14d', str) {
  bigNum(str || (fmt(val) + ' ₽'), W / 2, y, size, pop, col, 660);
}
function badgeCard(d) {
  rr(-150, -46, 300, 92, 22); ol('#ffffff', 7);
  rr(-150, -46, 300, 30, [22, 22, 0, 0]); ctx.fillStyle = '#e3352a'; ctx.fill(); rr(-150, -46, 300, 92, 22); ol(null, 7);
  for (let i = 0; i < 6; i++) { ell(-110 + i * 44, -46, 6, 9); ctx.fillStyle = '#2a2a3a'; ctx.fill(); }
  text('ДЕНЬ ' + d, 0, 14, 48, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
}
function dayBadge(t, d, t0) { // календарь: старый листок улетает, новый выпрыгивает
  const k = clamp((t - t0) / 0.25), s = 0.5 + 0.5 * (1 - Math.pow(1 - k, 3)) + Math.sin(clamp((t - t0) / .45) * Math.PI) * 0.15;
  ctx.save(); ctx.translate(W / 2, 176); ctx.scale(s, s); ctx.rotate(-0.03); ctx.globalAlpha = k; badgeCard(d); ctx.restore();
  const pd = PREV_DAY[d], f = (t - t0) / 0.6;
  if (pd && f > 0 && f < 1) { ctx.save(); ctx.translate(W / 2 + f * 420, 176 - f * 260 + f * f * 200); ctx.rotate(f * 2.2); ctx.globalAlpha = 1 - f * f; badgeCard(pd); ctx.restore(); }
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
  [61.34, 63.86, '5 миллионов 368 тысяч'],
  [63.87, 66.50, '709 рублей 12 копеек!'],
  [66.56, 69.70, 'Это в 5 с лишним раз больше миллиона!'],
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
const HY = 925; // таз героя
const hp = (x, y, s, h, lean = 0) => [x + (h[0] * Math.cos(lean) - h[1] * Math.sin(lean)) * s, y + (h[0] * Math.sin(lean) + h[1] * Math.cos(lean)) * s];
const pulse = (t, t0, d = 0.35) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) : 0;
const jump = (t, t0, h = 40, d = 0.45) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
const PREV_DAY = { 5: 1, 10: 5, 15: 10, 20: 15, 25: 20, 30: 25 };

function dayHUD(t, t0, d, prevVal, extraPop = 0) {
  const val = DAY_VAL(d), roll = seg(t, t0 + 0.25, t0 + 1.0), v = lerp(prevVal, val, roll);
  const pop = (t > t0 + 1.0 ? Math.max(0, 1 - (t - t0 - 1.0) / 0.35) : 0) + extraPop;
  dayBadge(t, d, t0);
  if (t > t0 + 1.0 && t < t0 + 1.7) sunburst(W / 2, 330, 420, t, 'rgba(255,220,120,.55)', 1 - (t - t0 - 1.0) / 0.7);
  counter(v, 330, 96, pop, t > t0 + 1.0 ? '#ffe14d' : '#ffffff');
  if (pop > 0) for (let i = 0; i < 12; i++) sparkle(W / 2 + Math.cos(i * 0.52) * 330 * (1.4 - pop * 0.6), 330 + Math.sin(i * 0.52) * 110 * (1.4 - pop * 0.6), 18, Math.min(1, pop));
}

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  CAM.t = t; setCam(1, W / 2, H / 2);
  // склейка «вжух»: сцена уезжает влево и приезжает справа
  const wc = WHIPS.find(c => t >= c - 0.1 && t < c + 0.16);
  let dx = 0;
  if (wc !== undefined) dx = t < wc ? -smooth((t - (wc - 0.1)) / 0.1) * W * 0.45 : (1 - smooth((t - wc) / 0.16)) * W * 0.55;
  ctx.save(); ctx.translate(dx, 0);
  scene(t);
  ctx.restore();
  if (wc !== undefined && Math.abs(dx) > 2) { // смаз движения
    MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0);
    ctx.globalAlpha = 0.28; for (let j = 1; j <= 4; j++) ctx.drawImage(MB, (dx > 0 ? 1 : -1) * j * Math.min(60, Math.abs(dx) * 0.12), 0); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 14; i++) ctx.fillRect(0, R(i + wc) * H, W, 2 + R(i * 3) * 8);
  }
  captions(t);
  if (t >= 61 && t < 61.35) { ctx.fillStyle = `rgba(255,250,230,${0.95 * (1 - (t - 61) / 0.35)})`; ctx.fillRect(0, 0, W, H); }
  if (t > 84.6) { ctx.fillStyle = `rgba(0,0,0,${clamp((t - 84.6) / 0.4)})`; ctx.fillRect(0, 0, W, H); }
}
const WHIPS = [7, 11.5, 16.5, 21.5, 27, 33, 41, 49, 56, 78];
const MB = document.createElement('canvas'); MB.width = W; MB.height = H; const MBX = MB.getContext('2d');

function scene(t) {
  // ========== 1. ХУК 0–7: ТВ-шоу ==========
  if (t < 7) {
    camK(t, [[0, 1.4, 360, 690, 0.05], [0.35, 1.06, 330, 680, 0.015], [2.7, 1.2, 240, 700, 0], [3.3, 1.22, 480, 690, 0], [4.3, 1.0, 360, 670, 0], [7, 1.07, 360, 660, -0.01]], t < 0.45 ? 10 * (1 - t / 0.45) : 0);
    envShow(t, 0);
    layer(1, () => {
      const bob = Math.sin(t * 3) * 8;
      shadow(180, 860, 170, 0.5); shadow(548, 860, 120, 0.4); shadow(362, 1140, 150);
      suitcase(180, 660 + bob, 0.82, 1, t);
      for (let i = 0; i < 6; i++) { const ph = ((t - 0.5) * 0.7 + i / 6) % 1; if (t > 0.5) note(180 + Math.sin(i * 2 + t * 2) * 90, 560 - ph * 380, 70, Math.sin(t * 3 + i) * 0.6, 5000, Math.sin(ph * Math.PI)); }
      text('1 000 000 ₽', 180, 470 + bob, 48, '#7dff9a', INK, 'center', 10);
      const cs = 1 + 0.22 * pulse(t, 3.0, 0.5);
      glow(548, 640 - bob, 220 * cs, 'rgba(255,200,90,.55)');
      coin(548, 640 - bob, 108 * cs, '1 коп.', 0, t * 1.4);
      text('0,01 ₽', 548, 470 - bob, 48, '#ffd24d', INK, 'center', 10);
      // удвоения монет 2→4→8→16
      [4.4, 4.9, 5.4, 5.9].forEach((ts, j) => {
        const k = seg(t, ts, ts + 0.15), n = Math.pow(2, j + 1); if (k <= 0) return;
        for (let i = 0; i < n; i++) coin(480 + (i % 8) * 22 + (j % 2) * 8, 790 + j * 30 + Math.floor(i / 8) * 12, 11 * k, '', 0, 0);
        text('×2', 660, 795 + j * 30, 30, '#ffffff', INK, 'center', 7);
      });
      const lookL = t > 0.4 && t < 2.9, lookR = t >= 2.9 && t < 4.3, think = t >= 4.3;
      const ex = lookL ? -1 : lookR ? 1 : Math.sin(t * 2.2) * 0.5;
      const hands = lookL ? [[-150, -170 + Math.sin(t * 5) * 10], [60, -30]] : lookR ? [[-60, -30], [150, -150 + Math.sin(t * 5) * 10]] : [[-60, -30], [50, -330 + Math.sin(t * 9) * 8]];
      hero(t, 362, HY + 20, { s: 0.9, eyeX: ex, eyeY: think ? -0.6 : 0, brow: 1, raise: think ? 1 : 0, mouth: lookL ? 'o' : lookR ? 'open' : 'flat', hands, headRot: lookL ? -0.12 : lookR ? 0.12 : Math.sin(t * 1.5) * 0.06, lean: lookL ? -0.05 : lookR ? 0.05 : 0, bob: jump(t, 2.9, 14, 0.3) });
      text('?', 362 + Math.sin(t * 4) * 6, 545 - pulse(t, 4.3, 0.4) * 20, 80 + pulse(t, 4.3, 0.4) * 30, '#ffffff', INK, 'center', 12);
      ctx.save(); ctx.translate(362, 650); ctx.rotate(0.15); ctx.scale(1 + pulse(t, 2.4, 0.3) * 0.5, 1 + pulse(t, 2.4, 0.3) * 0.5); glow(0, 0, 120, 'rgba(255,230,90,.6)');
      ctx.beginPath(); ctx.moveTo(-18, -90); ctx.lineTo(22, -90); ctx.lineTo(4, -12); ctx.lineTo(30, -12); ctx.lineTo(-24, 96); ctx.lineTo(-6, 14); ctx.lineTo(-30, 14); ctx.closePath(); ol('#ffe14d', 6); ctx.restore();
    });
    audience(t, 0);
    vignette(0.6);
    const smash = seg(t, 0, 0.35);
    ctx.save(); ctx.translate(W / 2, 180); const ts = lerp(2.4, 1, ease(smash)) + pulse(t, 0.45, 0.2) * 0.06 + pulse(t, 1.1, 0.2) * 0.06; ctx.scale(ts, ts); ctx.rotate(-0.04 + Math.sin(t * 2) * 0.01);
    glow(0, 0, 360, 'rgba(255,180,80,.35)');
    bigNum('1 КОПЕЙКА', 0, -50, 74, 0, '#ffd24d', 700);
    text('или', 0, 12, 38, '#ffffff', INK, 'center', 8);
    bigNum('1 000 000 ₽?', 0, 74, 74, 0, '#7dff9a', 700);
    ctx.restore();
    if (t > 4.2) { const k = seg(t, 4.2, 4.5); ctx.save(); ctx.translate(W / 2, 900); ctx.scale(k, k); rr(-230, -33, 460, 66, 20); ol('#e3352a', 6); text('×2 КАЖДЫЙ ДЕНЬ · 30 ДНЕЙ', 0, 0, 30, '#ffffff', INK, 'center', 6); ctx.restore(); }
  }
  // ========== 2. ВЫБОР 7–11.5: особняк ==========
  else if (t < 11.5) {
    camK(t, [[7, 1.0, 360, 700], [8.3, 1.1, 390, 690], [8.9, 1.28, 470, 620], [9.3, 1.25, 420, 600], [9.7, 1.6, 520, 620], [11.5, 1.68, 525, 610]], (t > 9.4 && t < 9.65) ? 7 : 0);
    envMansion(t);
    layer(1, () => {
      shadow(170, 1135, 140); shadow(540, 1140, 130);
      const fly = seg(t, 9.0, 9.4), sh = t > 9.4;
      dealer(t, 170, HY, 0.78, sh ? { mouth: 'shock', eyeBig: 1.5, lean: -0.08, headRot: -0.1, hands: [[-140, -220], [120, -220]] } : { mouth: 'smile', headRot: Math.sin(t * 2) * 0.05, hands: [[-60, -80], [80 + Math.sin(t * 3) * 20, -100 + Math.sin(t * 3) * 15]] });
      suitcase(185, 830, 0.62, 1, t);
      const point = seg(t, 8.3, 8.7), think = t < 8.3;
      const handR = think ? [40, -250] : t < 9.4 ? [lerp(40, -20, point), lerp(-250, -260, point)] : [-60, -150];
      const hL = think ? [-70, -40] : t < 9.4 ? [lerp(-70, -180, point), lerp(-40, -200, point)] : [-90, -60];
      hero(t, 540, HY, { s: 0.92, eyeX: t < 9.4 ? -0.8 : 0, eyeY: think ? -0.4 : -0.2, brow: t < 9.4 ? -0.6 : -0.2, raise: think ? 1 : 0, mouth: think ? 'flat' : t < 9.4 ? 'smile' : 'grin', headRot: think ? 0.1 + Math.sin(t * 3) * 0.03 : t < 9.4 ? -0.08 : 0.06, lean: t < 9.4 ? -0.06 * point : 0.03, hands: [hL, handR], bob: jump(t, 9.45, 24, 0.4), seed: 2 });
      const [hx, hy] = hp(540, HY, 0.92, [-60, -150]);
      const cx = lerp(360, hx, fly), cy = lerp(560 + Math.sin(t * 3) * 10, hy - 10 - jump(t, 9.45, 24, 0.4) * 0.92, fly) - Math.sin(fly * Math.PI) * 120;
      glow(cx, cy, 100, 'rgba(255,210,100,.6)');
      coin(cx, cy, lerp(46, 22, fly), '1 коп.', 0, t * 3 * (1 - fly));
      if (fly < 1) for (let i = 0; i < 5; i++) sparkle(360 + Math.cos(t * 2 + i * 1.3) * 72, 560 + Math.sin(t * 2 + i * 1.3) * 72, 12, 0.8);
    });
    vignette(0.6);
    if (t > 9.4) { const k = seg(t, 9.4, 9.6); ctx.save(); ctx.translate(W / 2, 300); ctx.scale(k, k); sunburst(0, 0, 340, t, 'rgba(255,220,120,.5)', 0.8); bigNum('КОПЕЙКУ!', 0, 0, 86, pulse(t, 9.4, 0.3), '#ffd24d', 680, -0.06); ctx.restore(); }
  }
  // ========== 3. СМЕХ БОГАЧА 11.5–16.5 ==========
  else if (t < 16.5) {
    camK(t, [[11.5, 1.5, 210, 650, -0.03], [13.6, 1.35, 230, 660, 0.02], [14.4, 1.0, 360, 680], [15.0, 1.02, 420, 680], [16.5, 1.45, 520, 620]]);
    envMansion(t);
    layer(1, () => {
      const leave = seg(t, 14.4, 16.0), dx = lerp(190, -300, leave), lau = t < 14.4;
      shadow(dx, 1135, 140); shadow(540, 1140, 130);
      dealer(t, dx, HY, 0.82, { mouth: 'laugh', laugh: true, shake: lau, lean: lau ? -0.14 + Math.sin(t * 14) * 0.05 : 0.05, headRot: lau ? -0.18 + Math.sin(t * 14) * 0.06 : 0, bob: lau ? Math.abs(Math.sin(t * 14)) * 10 : Math.abs(Math.sin(t * 10)) * 12, hands: lau ? [[-60, -140 + Math.sin(t * 14) * 12], [70, -100]] : [[-90, -60 + Math.sin(t * 10) * 20], [120, -40]] });
      suitcase(dx + 20, 840, 0.6, 1 - seg(t, 13.8, 14.05), t, 0);
      if (t < 14.6) for (let i = 0; i < 7; i++) { const ph = ((t - 11.5) * 0.9 + i / 7) % 1; ctx.save(); ctx.globalAlpha = Math.sin(ph * Math.PI); ctx.translate(dx - 110 + (i % 3) * 110 + Math.sin(i + t * 4) * 12, 520 - ph * 300); ctx.rotate(Math.sin(i * 3) * 0.3); text('ХА', 0, 0, 44 + (i % 3) * 14, ['#ffffff', '#ffd24d', '#ff8a7a'][i % 3], INK, 'center', 9); ctx.restore(); }
      const det = t > 14.6, tossK = (t - 15.2) / 0.7, toss = tossK > 0 && tossK < 1;
      hero(t, 540, HY, { s: 0.92, eyeX: det ? 0 : -0.8, eyeY: toss ? -1 : 0, brow: det ? -0.6 : 0.6, raise: det ? 0 : 1, mouth: det ? 'smile' : 'flat', headRot: det ? 0.08 : -0.05, lean: det ? 0.02 : -0.03, hands: det ? [[-60, -150], [90, -60]] : [[-30, -100], [40, -95]], seed: 2 });
      const [hx, hy] = hp(540, HY, 0.92, det ? [-60, -150] : [-30, -100], det ? 0.02 : -0.03);
      coin(hx, hy - 12 - (toss ? Math.sin(tossK * Math.PI) * 190 : 0), 20, '1 коп.', 0, toss ? tossK * 20 : 0);
    });
    vignette(0.6);
    if (t > 15.0) { const k = seg(t, 15.0, 15.25); ctx.save(); ctx.globalAlpha = k; ctx.translate(W / 2, 300); ctx.scale(0.8 + 0.2 * k, 0.8 + 0.2 * k); bigNum('ПОСМОТРИМ…', 0, 0, 68, 0, '#ffffff', 640); ctx.restore(); }
  }
  // ========== ДЕНЬ 1 16.5–21.5: комната, рассвет ==========
  else if (t < 21.5) {
    camK(t, [[16.5, 1.2, 380, 640], [17.3, 1.0, 360, 650], [18.0, 1.55, 460, 560], [19.3, 1.6, 470, 555], [19.9, 1.0, 400, 660], [21.5, 1.1, 380, 650]]);
    envRoom(t, 'dawn');
    layer(1, () => {
      shadow(300, 1135, 130);
      const sigh = t > 19.6, look = t > 17.9 && t < 19.5;
      hero(t, 300, HY, { s: 0.95, eyeX: 0.6, eyeY: -0.5, eyeBig: look ? 1.15 : 1, squint: false, brow: sigh ? 1 : 0.6, mouth: sigh ? 'wavy' : look ? 'o' : 'flat', lean: look ? 0.05 : 0, headRot: sigh && t < 20.7 ? Math.sin(t * 11) * 0.1 : look ? 0.1 : 0, headDY: sigh ? 6 : 0, hands: [[-70, -40], [120, -230]], seed: 1 });
      const [cx, cy0] = hp(300, HY, 0.95, [120, -230], look ? 0.05 : 0), cy = cy0 - 22;
      coinsDrop(t, 16.6, 0, [[cx, cy]], 14);
      if (t > 16.95) glow(cx, cy, 60 + 20 * Math.sin(t * 6), 'rgba(255,220,120,.6)');
      const mg = seg(t, 18.0, 18.3);
      if (mg > 0) { ctx.save(); ctx.globalAlpha = mg; ell(cx + 70, cy - 90, 80, 80); ctx.fillStyle = 'rgba(210,240,255,.25)'; ctx.fill(); ol(null, 10); ctx.save(); ell(cx + 70, cy - 90, 76, 76); ctx.clip(); coin(cx + 70, cy - 90, 52, '1 коп.', 0, 0); ctx.restore(); thick([cx + 126, cy - 34, cx + 170, cy + 10], 16, '#6b3a18'); ell(cx + 46, cy - 120, 14, 22, -0.6); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fill(); ctx.restore(); }
      shadow(565, 860, 90, 0.3); gum(565, 800 + Math.sin(t * 2) * 4, 1.05);
      const x = seg(t, 19.6, 19.9);
      if (x > 0) { line([500, 660, 500 + 120 * x, 660 + 120 * x], 16, '#e3241a'); line([620, 660, 620 - 120 * x, 660 + 120 * x], 16, '#e3241a'); }
    });
    grade('#ffb070', 0.18); vignette(0.5, '40,10,0');
    dayHUD(t, 16.5, 1, 0);
  }
  // ========== ДЕНЬ 5 21.5–27: комната, дождь ==========
  else if (t < 27) {
    camK(t, [[21.5, 1.2, 360, 640], [22.2, 1.05, 360, 660], [23.4, 1.05, 360, 660], [24.4, 1.45, 360, 560], [27, 1.55, 360, 540]]);
    envRoom(t, 'rain');
    const sad = t > 23.6;
    layer(1, () => {
      shadow(360, 1135, 130);
      const L = [];
      for (let i = 0; i < 16; i++) L.push([360 - 40 + (i % 6) * 16 + (Math.floor(i / 6) % 2) * 8, HY - 70 - Math.floor(i / 6) * 10 - 6]);
      hero(t, 360, HY, { s: 0.95, eyeY: 0.6, brow: 1, mouth: sad ? 'wavy' : 'flat', headRot: sad ? Math.sin(t * 1.2) * 0.04 : -0.04 + (Math.floor((t - 21.8) / 0.09) % 2) * 0.02, headDY: sad ? 10 : 0, lean: sad ? 0.03 : 0, hands: [[-40, -60], [60, -60]], seed: 3 });
      coinsDrop(t, 21.8, 0.09, L, 10);
      if (sad) { const k = seg(t, 23.6, 23.9); cloud(360, 440 + Math.sin(t * 2) * 6, 1.15 * k + 0.001, t); }
      if (sad) for (let i = 0; i < 6; i++) { const ph = (t * 1.5 + R(i)) % 1; ell(260 + R(i * 4) * 200, HY + 190 + ph * 10, 14 * ph + 4, 3 * ph + 1); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(160,200,255,${1 - ph})`; ctx.stroke(); }
    });
    grade('#4a6aa0', 0.2 + 0.2 * seg(t, 23.6, 24.4)); vignette(0.55 + 0.15 * seg(t, 23.6, 24.4), '10,20,40');
    dayHUD(t, 21.5, 5, 0.01);
  }
  // ========== ДЕНЬ 10 27–33: улица, день ==========
  else if (t < 33) {
    camK(t, [[27, 1.2, 400, 700], [27.7, 1.0, 380, 680], [29.4, 1.0, 380, 680], [29.9, 0.94, 420, 660], [31.4, 0.96, 420, 660], [31.9, 1.4, 270, 580], [33, 1.45, 265, 575]]);
    envStreet(t, 'day');
    layer(0.75, () => { // друзья смеются
      for (let i = 0; i < 3; i++) {
        const x = 560 + i * 85, lau = t > 29.4, b = lau ? Math.abs(Math.sin(t * 12 + i)) * 10 : 0;
        ctx.save(); ctx.translate(x, 980 - b); ctx.rotate(lau ? Math.sin(t * 12 + i) * 0.08 - 0.06 : 0); ctx.fillStyle = ['#3a4a6a', '#5a3a5a', '#2a5a4a'][i];
        rr(-34, -170, 68, 170, 26); ctx.fill(); ell(0, -205, 32, 34); ctx.fillStyle = '#e8b890'; ctx.fill(); ell(0, -228, 34, 18); ctx.fillStyle = ['#2a1a10', '#d0a040', '#101010'][i]; ctx.fill();
        if (lau) { ctx.beginPath(); ctx.arc(0, -198, 13, 0.1, Math.PI - 0.1); ctx.fillStyle = '#5a1a1a'; ctx.fill(); line([-14, -214, -4, -210], 3, INK); line([4, -210, 14, -214], 3, INK); }
        ctx.restore();
      }
    });
    layer(1, () => {
      shadow(250, 1135, 130); shadow(480, 1120, 140, 0.3);
      const pile = []; for (let i = 0; i < 30; i++) pile.push([470 + (R(i) - 0.5) * 180 * (1 - Math.floor(i / 10) * 0.3), 1110 - Math.floor(i / 10) * 18 - R(i * 3) * 8]);
      coinsDrop(t, 27.3, 0.045, pile, 14);
      coinsDrop(t, 28.8, 0, [[520, 1050]], 34, 1);
      if (t > 29.2) { ctx.save(); ctx.translate(520, 1050); coin(0, 0, 34, '5 ₽', 0.1, 0, 1); ctx.restore(); glow(520, 1050, 80, 'rgba(255,220,100,.5)'); }
      const ann = t > 29.6;
      hero(t, 250, HY, { s: 0.95, eyeX: ann ? 1 : 0.4, eyeY: ann ? 0 : 0.5, brow: ann ? -1 : 0.4, mouth: ann ? 'flat' : 'smile', headRot: ann ? 0.1 : -0.04, lean: ann ? -0.04 : 0, hands: t > 31.5 ? [[30, -110], [-30, -100]] : [[-20, -95], [20, -95]], bob: jump(t, 29.25, 20, 0.35), seed: 4 });
      const bl = [['АХАХА', 560, 520, 0.12], ['КОПЕЕЧНИК!', 230, 470, -0.1], ['ХА-ХА', 600, 690, -0.08], ['НУ ТЫ И…', 170, 640, 0.08]];
      bl.forEach(([s, x, y, r], i) => { const k = seg(t, 29.6 + i * 0.35, 29.85 + i * 0.35); if (k > 0) bubble(x, y + Math.sin(t * 5 + i) * 4, k * (1 + pulse(t, 29.6 + i * 0.35, 0.3) * 0.2), s, r); });
    });
    grade('#fff0c0', 0.12); vignette(0.45);
    dayHUD(t, 27, 10, 0.16);
  }
  // ========== ДЕНЬ 15 33–41: улица вечером, шаурма и Луна ==========
  else if (t < 41) {
    camK(t, [[33, 1.2, 360, 660], [33.7, 1.0, 360, 660], [36.2, 1.08, 360, 650], [37.0, 1.05, 400, 640], [37.9, 1.15, 520, 470], [39.6, 1.18, 520, 470], [40.3, 1.0, 380, 650], [41, 1.05, 370, 650]]);
    envStreet(t, 'dusk');
    const up = seg(t, 37.0, 37.4);
    layer(0.25, () => { if (up > 0) { ctx.save(); ctx.globalAlpha = up; ctx.translate(0, (1 - up) * 80); glow(580, 520, 260, 'rgba(255,250,210,.45)'); moon(580, 520, 62, '1 000 000 ₽'); ctx.restore(); } });
    layer(1, () => {
      shadow(310, 1135, 130);
      const happy = t > 36.3 && t < 37.2;
      hero(t, 310, HY, { s: 0.95, eyeY: up > 0.3 ? -1 : 0.2, eyeX: up > 0.3 ? 0.9 : 0, eyeBig: up > 0.3 ? 1.2 : 1, brow: up > 0.3 ? 1 : -0.3, raise: up > 0.3 ? 1 : 0, mouth: up > 0.3 ? 'o' : 'grin', headRot: up > 0.3 ? 0.15 : Math.sin(t * 4) * 0.05, lean: up > 0.3 ? -0.05 : 0, bob: jump(t, 36.4, 34, 0.45), hands: [[-110, -170], [110, -170]], seed: 5 });
      const [lx, ly] = hp(310, HY, 0.95, [-110, -170], up > 0.3 ? -0.05 : 0), [rx, ry] = hp(310, HY, 0.95, [110, -170], up > 0.3 ? -0.05 : 0), jb = jump(t, 36.4, 34, 0.45) * 0.95;
      if (t < 34.5) { noteFall(t, 33.4, 120, lx - 10, ly - 30, 120, 100, -0.3); noteFall(t, 33.6, 520, lx + 20, ly - 10, 110, 50, -0.1); }
      else { note(lx - 10, ly - 30 - jb, 120, -0.3, 100); note(lx + 20, ly - 10 - jb, 110, 50 === 50 ? -0.1 : 0, 50); }
      const sk = seg(t, 36.2, 36.45);
      if (sk > 0) { ctx.save(); ctx.translate(rx + 10, ry - 40 - jb); ctx.scale(sk, sk); glow(0, 0, 110, 'rgba(255,200,120,.5)'); shawarma(0, 0, 0.9, 0.25); ctx.restore(); }
      coin(190, 1100, 18, '10', 0, 0, 1); coin(222, 1106, 14, '1', 0, 0); coin(460, 1104, 18, '2', 0, 0);
      if (up > 0) for (let i = 0; i < 10; i++) { ctx.globalAlpha = up * clamp(1.2 - i * 0.08); ell(lerp(380, 540, i / 10), lerp(640, 560, i / 10) - Math.sin(i / 10 * Math.PI) * 60, 4, 4); ctx.fillStyle = '#fff'; ctx.fill(); } ctx.globalAlpha = 1;
    });
    grade('#7050c0', 0.12); vignette(0.6, '10,0,30');
    dayHUD(t, 33, 15, 5.12);
  }
  // ========== ДЕНЬ 20 41–49: ночь, монитор с графиком ==========
  else if (t < 49) {
    camK(t, [[41, 1.2, 360, 640], [41.8, 1.0, 360, 660], [45.45, 1.05, 330, 650], [45.7, 1.75, 255, 600], [46.9, 1.78, 255, 600], [47.3, 1.2, 470, 600], [49, 1.25, 480, 590]], (t > 45.6 && t < 46.0) ? 10 : 0);
    envRoom(t, 'night');
    const stop = t > 45.6;
    layer(1, () => {
      // стол и монитор
      rr(370, 750, 380, 24, 6); ol('#5a3a2a', 4); thick([410, 774, 410, 990], 14, '#4a2a1a'); thick([710, 774, 710, 990], 14, '#4a2a1a');
      rr(530, 700, 40, 50, 4); ol('#2a2a3a', 4); rr(480, 740, 140, 14, 4); ol('#2a2a3a', 4);
      glow(540, 565, 300, `rgba(80,255,160,${stop ? 0.45 + 0.2 * Math.sin(t * 20) : 0.3})`);
      graphPanel(400, 450, 280, 230, lerp(15, 20, seg(t, 42, 45.5)) + (stop ? 0 : 0), t, stop ? 1 : 0);
      shadow(250, 1135, 130);
      // купюры кружат: 5000 + мелочь
      const sw = swirl(t, 4, 250, 700, 200, 60, 3, 70, seg(t, 41.6, 42.2));
      sw.draw(0);
      hero(t, 250, HY, { s: 0.95, eyeX: stop ? 1 : 0.6, eyeY: -0.6, eyeBig: stop ? 1.4 : 1, brow: stop ? 1 : -0.3, raise: stop ? 1 : 0, mouth: stop ? 'shock' : 'grin', lean: stop ? -0.07 : 0.02, headRot: stop ? -0.06 : 0.08 + Math.sin(t * 2.5) * 0.04, bob: jump(t, 45.6, 30, 0.3), hands: stop ? [[-150, -260], [90, -250]] : [[-80, -60], [90 + Math.sin(t * 6) * 10, -250]], seed: 6 });
      const [nx, ny] = hp(250, HY, 0.95, [90, -250], stop ? -0.07 : 0.02);
      note(nx, ny - 40 - jump(t, 45.6, 30, 0.3), 160, -0.15 + Math.sin(t * 6) * 0.12, 5000);
      sw.draw(1);
      glow(400, 600, 200, 'rgba(80,255,160,.18)');
    });
    grade('#2040a0', 0.18); vignette(0.65, '0,5,30');
    if (stop) { const k = seg(t, 45.6, 45.8); ctx.save(); ctx.translate(530, 820); ctx.scale(k * (1 + pulse(t, 45.6, 0.3) * 0.3), k * (1 + pulse(t, 45.6, 0.3) * 0.3)); ctx.rotate(-0.08); bigNum('СТОП!', 0, 0, 84, 0, '#ff5a3a', 400); ctx.restore(); }
    dayHUD(t, 41, 20, 163.84);
  }
  // ========== ДЕНЬ 25 49–56: пентхаус на закате ==========
  else if (t < 56) {
    camK(t, [[49, 1.2, 420, 700], [49.8, 1.0, 380, 660], [51.3, 1.0, 380, 660], [52.0, 0.95, 430, 660], [53.0, 1.5, 600, 720], [55.0, 1.52, 600, 715], [56, 1.15, 430, 650]]);
    envPenthouse(t);
    layer(1, () => {
      shadow(250, 1135, 130); shadow(520, 1120, 140, 0.4);
      const nStack = Math.round(33 * seg(t, 49.25, 50.0));
      for (let i = 0; i < nStack; i++) note(520 + Math.sin(i) * 4, 1090 - i * 7, 190, Math.sin(i * 1.7) * 0.05, 5000);
      if (nStack > 0) glow(520, 1090 - nStack * 7, 160, 'rgba(255,220,130,.4)');
      for (let i = 0; i < 7; i++) { const ph = ((t - 50.2) * 0.35 + i / 7) % 1; if (t > 50.2) note(60 + R(i * 5) * 600 + Math.sin(t + i) * 40, -100 + ph * 1300, 80, Math.sin(t * 2 + i), i % 2 ? 1000 : 5000, Math.min(1, (1 - ph) * 3)); }
      const nod = Math.sin(t * Math.PI * 2) * 0.05;
      hero(t, 250, HY, { s: 0.95, glasses: true, eyeX: 0.4, brow: -0.4, mouth: 'grin', headRot: nod, lean: -0.05, bob: Math.abs(Math.sin(t * Math.PI * 2)) * 4, hands: [[-90, -60], [100, -200]], seed: 7 });
      const [nx, ny] = hp(250, HY, 0.95, [100, -200], -0.05);
      note(nx, ny, 150, -0.4 + Math.sin(t * 4) * 0.15, 5000); note(nx + 30, ny + 10, 150, -0.15 - Math.sin(t * 4) * 0.1, 5000);
      const peek = seg(t, 52.0, 52.6);
      dealer(t, lerp(920, 640, peek), HY + 20, 0.7, { sweat: true, mouth: 'wavy', eyeBig: 1.3, lean: -0.15 * peek, headRot: -0.1 + Math.sin(t * 6) * 0.03, hands: [[-140, -250 + Math.sin(t * 8) * 10], [100, -40]], shake: t > 53.4 });
    });
    grade('#ffa040', 0.2); vignette(0.5, '40,10,0');
    dayHUD(t, 49, 25, 5242.88);
  }
  // ========== ДЕНЬ 30 56–61: тьма и барабанная дробь ==========
  else if (t < 61) {
    const t0 = 56, k = 0.35 + 0.65 * seg(t, 56.1, 56.6);
    camK(t, [[56, 1.2, 380, 640], [56.5, 1.0, 400, 660], [57.2, 1.02, 400, 660], [60.9, 1.65, 255, 600]], t > 57.2 ? 1 + seg(t, 57.2, 61) * 6 : 0);
    envDark(t, k);
    layer(1, () => {
      shadow(250, 1135, 120, 0.6); shadow(560, 1140, 110, 0.5);
      hero(t, 250, HY, { s: 0.95, squint: t > 57.2, brow: 1, mouth: 'teeth', shiver: 0.4, headRot: Math.sin(t * 3) * 0.03, headDY: 4, hands: [[-30, -230], [30, -230]], seed: 8 });
      dealer(t, 560, HY + 20, 0.7, { sweat: true, mouth: 'shock', eyeBig: 1.4, lean: -0.05, headRot: Math.sin(t * 5) * 0.04, hands: [[-20, -250 + Math.sin(t * 30) * 4], [80, -150]] });
    });
    vignette(0.75);
    dayBadge(t, 30, t0);
    if (t < 57.2) counter(167772.16, 330, 96);
    else {
      const q = Math.floor(t * 24); const digs = [...'5368709'].map((c, i) => String(Math.floor(R(q * 7 + i) * 10))).join('');
      const s = digs.slice(0, 1) + ' ' + digs.slice(1, 4) + ' ' + digs.slice(4) + ',' + Math.floor(R(q) * 90 + 10) + ' ₽';
      ctx.save(); ctx.globalAlpha = 0.35; counter(0, 336, 90, 0, '#ffffff', s.replace(/\d/g, d => String((+d + 3) % 10))); ctx.restore();
      counter(0, 330, 90, 0.04 * Math.sin(t * 40), '#ffffff', s);
    }
  }
  // ========== ФИНАЛ 61–71: гора денег ==========
  else if (t < 71) {
    const grow = 0.2 + 0.8 * seg(t, 61.0, 62.6), k = 1, top = mountainTop(k, grow);
    const joy = t > 64.6, rub = t > 63.6 && t <= 64.6;
    const jb = joy ? Math.abs(Math.sin((t - 64.6) * 6)) * 34 : 0;
    const hy = top - 150 - jb * 0.7, headY = hy - 245 * 0.7;
    // камера: лицо крупно → отъезд на гору → облёт → богач → общий план
    if (t < 62.4) setCam(2.3, 360, headY + 30, t < 61.5 ? 9 : 2);
    else camK(t, [[62.4, 2.3, 360, headY + 30], [64.0, 0.84, 360, 520], [66.4, 0.95, 400, 540], [66.9, 1.45, 170, 900], [68.1, 1.45, 170, 900], [69.0, 0.86, 360, 520], [71, 0.95, 360, 540]], (t > 67.45 && t < 67.7) ? 6 : 0);
    envVault(t, 1);
    layer(1, () => {
      mountain(t, k, grow);
      notesBurst(t, 61.0, 46, W / 2, 900, 3, 1.1);
      hero(t, 360, hy, { s: 0.7, eyeBig: joy ? 1.1 : 1.5, squint: rub, mouth: joy ? 'grin' : 'shock', brow: 1, raise: joy ? 1 : 0, headRot: joy ? Math.sin(t * 6) * 0.1 : Math.sin(t * 20) * 0.02, lean: joy ? Math.sin(t * 6) * 0.05 : 0, hands: joy ? [[-150, -300 + Math.sin(t * 12) * 30], [150, -300 - Math.sin(t * 12) * 30]] : rub ? [[-40, -250 + Math.sin(t * 25) * 6], [40, -250 - Math.sin(t * 25) * 6]] : [[-80, -250], [80, -250]], shiver: joy ? 0 : 0.3, noBlink: true });
      if (joy) for (let i = 0; i < 8; i++) { const ph = ((t - 64.6) * 0.9 + i / 8) % 1; note(360 + (R(i) - 0.5) * 400 * ph, hy - 230 - Math.sin(ph * Math.PI) * 260, 60, t * 5 + i, 5000, 1 - ph); }
      // богач стоит и падает в обморок на 67.5
      const faint = seg(t, 67.4, 67.85);
      shadow(120, 1150, 90, 0.5);
      dealer(t, 120 - faint * 10, lerp(1000, 1080, faint), 0.5, faint > 0.5 ? { closed: true, mouth: 'shock', rot: -1.5 * faint } : { mouth: 'shock', eyeBig: 1.6, lean: -0.1 * faint, rot: -1.5 * faint, headRot: -0.2, sweat: true, hands: [[-120, -260], [120, -260]] });
      shadow(250, 1150, 60, 0.4); suitcase(250, 1100, 0.28, 0, t, 0); text('1 000 000 ₽', 250, 1166, 22, '#ffffff', INK, 'center', 5);
      if (t > 67.2 && t < 68.4) { const q = seg(t, 67.2, 67.4); ctx.save(); ctx.translate(250, 1040); ctx.scale(q, q); text('всего лишь…', 0, 0, 26, '#ffffff', INK, 'center', 6); ctx.restore(); }
    });
    rainNotes(t, Math.round(lerp(14, 40, seg(t, 62.4, 66))), 5, 320, 0.95, 1);
    grade('#ffb040', 0.18); vignette(0.5, '40,15,0');
    const slam = seg(t, 61.2, 61.55), sc = lerp(3.2, 1, slam);
    if (t > 61.2) {
      sunburst(W / 2, 170, 520, t, 'rgba(255,220,120,.6)', 0.6);
      ctx.save(); ctx.translate(W / 2, 170); ctx.scale(sc, sc); ctx.globalAlpha = slam; ctx.translate(-W / 2, -170);
      counter(5368709.12, 170, 92, pulse(t, 61.55, 0.35) * 0.6 + 0.04 * Math.sin(t * 6), '#ffe14d'); ctx.restore();
      if (t > 61.55 && t < 62.4) for (let i = 0; i < 16; i++) { const q = (t - 61.55) / 0.85; sparkle(W / 2 + Math.cos(i * 0.4) * 380 * (0.5 + q), 170 + Math.sin(i * 0.4) * 140 * (0.5 + q), 18, 1 - q); }
    }
    if (t > 67.0) { const q = seg(t, 67.0, 67.25); ctx.save(); ctx.translate(W / 2, 272); ctx.scale(q * (1 + pulse(t, 67.0, 0.3) * 0.2), q * (1 + pulse(t, 67.0, 0.3) * 0.2)); ctx.rotate(-0.05); rr(-335, -42, 670, 84, 24); ol('#e3352a', 7); text('В 5 С ЛИШНИМ РАЗ БОЛЬШЕ!', 0, 2, 35, '#ffffff', INK, 'center', 8); ctx.restore(); }
  }
  // ========== ПОВОРОТ 71–78: день 31 ==========
  else if (t < 78) {
    const grow = seg(t, 73.6, 74.6), fly = seg(t, 74.6, 75.6), slap = seg(t, 75.5, 75.65), k = 1 + grow;
    const hy = mountainTop(k, 1) - 150, headY = hy - 245 * 0.7;
    if (t < 73.6) setCam(lerp(0.95, 1.7, seg(t, 71, 73.5)), 360, lerp(620, headY + 40, seg(t, 71, 73.5)));
    else setCam(lerp(1.7, 0.5, grow), 360, lerp(headY + 40, hy + 300, grow), (grow > 0 && grow < 1) ? 9 : (t > 75.5 && t < 76.0 ? 14 : 0));
    const dim = seg(t, 71, 71.5) * (1 - grow);
    envVault(t, 1 - 0.75 * dim);
    layer(1, () => {
      mountain(t, k, 1);
      hero(t, 360, hy, { s: 0.7, eyeBig: grow > 0 ? 1.5 : 1, eyeX: 0, mouth: grow > 0 ? 'shock' : 'smile', brow: grow > 0 ? 1 : -0.4, raise: grow > 0 ? 0 : 1, headRot: grow > 0 ? 0 : 0.1, hands: grow > 0 ? [[-140, -270], [140, -270]] : [[-60, -40], [40, -250]], noBlink: true });
      if (grow > 0 && grow < 1) notesBurst(t, 73.6, 40, W / 2, 1000, 9, 1.6);
    });
    if (fly > 0) for (let i = 0; i < 20; i++) { const q = clamp(fly * 1.4 - i * 0.03); if (q <= 0) continue; const s = 0.3 + q * q * 6; ctx.save(); ctx.translate(W / 2 + (R(i) - 0.5) * 600 * q, 640 + (R(i * 3) - 0.5) * 900 * q); ctx.rotate((R(i * 5) - 0.5) * 2); bundle(0, 0, 90 * s, 5000, 0); ctx.restore(); }
    if (dim > 0) { ctx.fillStyle = `rgba(8,8,30,${0.5 * dim})`; ctx.fillRect(0, 0, W, H); }
    vignette(0.55 + 0.25 * dim);
    if (t > 72.4) { const q = seg(t, 72.4, 72.7); ctx.save(); ctx.translate(W / 2, 200); ctx.scale(q, q); bigNum('ДЕНЬ 31?', 0, 0, 100, pulse(t, 72.4, 0.3), '#ffffff', 600); ctx.restore(); }
    if (t > 73.6) { sunburst(W / 2, 330, 460, t, 'rgba(160,255,190,.5)', 0.5 * (1 - fly)); counter(10737418.24, 330, 90, Math.max(0, 1 - (t - 73.6) / 0.4), '#7dff9a'); }
    if (slap > 0) {
      ctx.save(); ctx.translate(W / 2 - 150, H / 2 + 40); ctx.rotate(0.16); note(0, 0, 1100, 0, 5000); ctx.restore();
      cracks(W / 2 + 40, H / 2 - 60, seg(t, 75.6, 75.9), 5);
      if (t < 75.8) { ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - (t - 75.5) / 0.3)})`; ctx.fillRect(0, 0, W, H); }
    }
  }
  // ========== КОНЦОВКА 78–85: вопрос зрителю ==========
  else {
    camK(t, [[78, 1.15, 360, 700], [78.5, 1.0, 360, 660], [85, 1.1, 360, 650]]);
    envShow(t, 1);
    const k = seg(t, 78, 78.4), hy = HY + 380 - 140 * k;
    const pick = t > 79.3 && t < 80.0 ? -1 : t > 80.0 && t < 81.1 ? 1 : 0, cta = t > 81.2;
    layer(1, () => {
      rainNotes(t, 12, 9, 170, 0.85, 0.8);
      hero(t, 360, hy, { s: 1.35, eyeX: pick || Math.sin(t * 2.4) * 0.4, eyeY: cta ? 0.3 : -0.2, brow: pick ? -0.3 : 1, raise: 1, mouth: cta ? 'grin' : pick ? 'smile' : 'open', headRot: pick * 0.12, lean: pick * 0.04, hands: cta ? [[-90, -40], [120 + Math.sin(t * 8) * 10, -330]] : pick ? [[pick * -40 - 60, -40], [pick * 160, -260]] : [[-80, -40], [80, -40]], seed: 9 });
      note(360 + 40 + pick * 20, hy - 330 * 1.35 - 10, 120, 0.4 + Math.sin(t * 3) * 0.05, 5000);
    });
    audience(t, 1, 0.9);
    vignette(0.55);
    ctx.save(); ctx.translate(W / 2, 170); ctx.scale(k, k);
    bigNum('А ТЫ ЧТО', 0, -40, 70, 0, '#ffffff', 620); bigNum('БЫ ВЫБРАЛ?', 0, 38, 70, 0, '#ffd24d', 620); ctx.restore();
    const b1 = seg(t, 78.6, 78.9) * (1 + (pick < 0 ? 0.12 + 0.05 * Math.sin(t * 12) : 0)), b2 = seg(t, 78.9, 79.2) * (1 + (pick > 0 ? 0.12 + 0.05 * Math.sin(t * 12) : 0)), bob = Math.sin(t * 5) * 6;
    if (pick < 0) glow(170, 400, 190, 'rgba(255,210,100,.6)'); if (pick > 0) glow(550, 400, 190, 'rgba(120,255,160,.6)');
    ctx.save(); ctx.translate(170, 400 + bob); ctx.scale(b1, b1); ctx.rotate(-0.05); rr(-130, -70, 260, 140, 30); ol('#e3a548', 8); coin(-72, 0, 38, '1 коп.'); text('1 КОП.', 38, 0, 42, '#ffffff', INK, 'center', 9); ctx.restore();
    ctx.save(); ctx.translate(550, 400 - bob); ctx.scale(b2, b2); ctx.rotate(0.05); rr(-130, -70, 260, 140, 30); ol('#3fae6a', 8); text('1 000 000 ₽', 0, 0, 34, '#ffffff', INK, 'center', 8); ctx.restore();
    if (b1 > 0.5) text('ИЛИ', W / 2, 400, 34, '#ffffff', INK, 'center', 8);
    if (cta) {
      const q = seg(t, 81.2, 81.5); ctx.save(); ctx.translate(W / 2, 556); ctx.scale(q * (1 + pulse(t, 81.2, 0.3) * 0.15), q * (1 + pulse(t, 81.2, 0.3) * 0.15));
      rr(-270, -36, 540, 72, 24); ol('#e3352a', 6); text('ПИШИ В КОММЕНТАРИЯХ!', 18, 0, 32, '#ffffff', INK, 'center', 7);
      rr(-258, -20, 40, 32, 8); ol('#ffffff', 3); ctx.beginPath(); ctx.moveTo(-248, 10); ctx.lineTo(-252, 22); ctx.lineTo(-238, 12); ctx.closePath(); ol('#ffffff', 3);
      for (let i = 0; i < 3; i++) { ell(-248 + i * 10, -4, 3, 3); ctx.fillStyle = (Math.floor(t * 4) % 3) === i ? '#e3352a' : '#888'; ctx.fill(); }
      ctx.restore();
    }
  }
}

window.render = render;
window.frame = (t, q = 0.92) => { render(t); return cv.toDataURL('image/jpeg', q); };
