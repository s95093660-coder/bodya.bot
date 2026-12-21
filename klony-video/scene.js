// «Что будет, если каждый твой клон приносит тебе 100 000 ₽ в день?» — 74.8 с, 9:16.
// render(t) рисует кадр в момент t (сек). Использует lib.js, env.js, chars.js.

// «1 000 ₽ в час, но проверка баланса делит деньги пополам» — 66.5 с, 9:16.
// render(t) рисует кадр в момент t (сек). Использует lib.js, env.js, chars.js.

// ---------- деньги ----------
const NOTE = { 100: ['#c3cf8e', '#66783a', '#eef3d6'], 1000: ['#4cb6c8', '#21707e', '#d0f1f6'], 5000: ['#ec6a3c', '#a33a17', '#ffd2b0'] };
function note(x, y, w, rot, den = 100, alpha = 1) {
  const h = w * 0.46, [c0, c1, c2] = NOTE[den] || NOTE[100];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (alpha < 1) ctx.globalAlpha *= alpha;
  rr(-w / 2, -h / 2, w, h, w * 0.04); ol(c0, Math.max(2, w * 0.025));
  rr(-w / 2 + w * 0.05, -h / 2 + h * 0.1, w * 0.9, h * 0.8, w * 0.03); ctx.lineWidth = Math.max(1, w * 0.012); ctx.strokeStyle = c1; ctx.stroke();
  ell(-w * 0.24, 0, h * 0.28, h * 0.28); ctx.fillStyle = c2; ctx.fill(); ctx.strokeStyle = c1; ctx.stroke();
  if (w > 46) {
    text(String(den), w * 0.18, -h * 0.08, h * 0.38, '#ffffff', c1, 'center', h * 0.06);
    text('РУБЛЕЙ', w * 0.18, h * 0.24, h * 0.14, c1, 'rgba(0,0,0,0)', 'center', 0.01);
    text('₽', -w * 0.24, 0, h * 0.32, c1, 'rgba(0,0,0,0)', 'center', 0.01);
  } else { ell(w * 0.18, 0, h * 0.18, h * 0.12); ctx.fillStyle = c1; ctx.fill(); }
  ctx.restore();
}
function bundle(x, y, w, den = 5000, rot = 0) {
  const h = w * 0.46, d = w * 0.1, [c0, c1] = NOTE[den];
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rr(-w / 2, -h / 2 + d * 0.4, w, h + d * 0.6, w * 0.04); ol(c1, Math.max(2, w * 0.03));
  rr(-w / 2, -h / 2, w, h, w * 0.04); ol(c0, Math.max(2, w * 0.03));
  ell(-w * 0.26, 0, h * 0.24, h * 0.24); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill();
  rr(-w * 0.07, -h / 2 - 2, w * 0.14, h + d + 4, 2); ctx.fillStyle = '#f6f0dd'; ctx.fill(); ctx.lineWidth = Math.max(1.5, w * 0.015); ctx.strokeStyle = INK; ctx.stroke();
  if (w > 60) text(String(den), w * 0.26, 0, h * 0.3, '#ffffff', c1, 'center', h * 0.05);
  ctx.restore();
}
function coin(x, y, r, label = '₽', rot = 0, spin = 0, gold = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(Math.max(0.08, Math.abs(Math.cos(spin))), 1);
  ell(0, 0, r, r); ol('#ffcf3a', Math.max(2.5, r * 0.09));
  ell(0, 0, r * 0.78, r * 0.78); ctx.lineWidth = Math.max(1.5, r * 0.06); ctx.strokeStyle = '#c98d0b'; ctx.stroke();
  if (r > 14) text(label, 0, 2, r * 0.8, '#c98d0b', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.88, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = r * 0.1; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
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
function shockRings(t, t0, x, y, col = 'rgba(255,240,200,') {
  const k = (t - t0) / 0.6; if (k < 0 || k > 1) return;
  for (let i = 0; i < 2; i++) { const kk = clamp(k - i * 0.2); ell(x, y, 60 + kk * 700, 40 + kk * 500); ctx.lineWidth = 18 * (1 - kk); ctx.strokeStyle = col + (0.8 * (1 - kk)) + ')'; ctx.stroke(); }
}


// ---------- мелкие помощники ----------
const pulse = (t, t0, d = 0.35) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) : 0;
const hopY = (t, t0, h = 40, d = 0.45) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
// рот «говорит» в интервале [a, b]
function talk(t, a, b, rest = 'smile', loud = false) {
  if (t < a || t > b) return rest;
  const f = Math.floor(t * 11 + a * 7) % 4;
  return loud ? ['shout', 'open', 'shout', 'o'][f] : ['open', 'o', rest, 'open'][f];
}
function poof(t, t0, x, y, r = 120) {
  const k = (t - t0) / 0.55; if (k < 0 || k > 1) return;
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + R(i) * 0.5, d = r * (0.3 + k); ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, r * 0.35 * (1 - k * 0.6), r * 0.3 * (1 - k * 0.6)); ctx.fillStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; ctx.fill(); }
  for (let i = 0; i < 6; i++) sparkle(x + Math.cos(i * 1.1) * r * 1.2 * k, y + Math.sin(i * 1.1) * r * k, 16 * (1 - k), 1 - k);
}
// затылок клона (толпа спиной к камере): (x, y) — плечи
function cloneBack(t, x, y, s, seed = 0, armUp = 0, sign = null) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 3.4 + seed) * 4 * s); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-95, 200); ctx.quadraticCurveTo(-100, -10, 0, -20); ctx.quadraticCurveTo(100, -10, 95, 200); ctx.closePath(); ol(KS.bomb);
  line([0, -14, 0, 200], 5, KS.bombD);
  if (armUp) { thick([60, 10, 90 + armUp * 10, -120 * armUp, 80, -230 * armUp], 32, KS.bomb); ell(80, -240 * armUp, 18, 18); ol(KS.skin, 5); if (sign) kProp(t, 'sign', [80, -240 * armUp + 30], { signText: sign, seed }); }
  thick([0, -20, 0, -60], 26, KS.skin);
  ell(-64, -100, 14, 20); ol(KS.skin, 4); ell(64, -100, 14, 20); ol(KS.skin, 4);
  [[-52, -120, 34], [-20, -150, 38], [20, -150, 38], [52, -120, 34], [-40, -86, 30], [0, -96, 40], [40, -86, 30], [0, -176, 30]].forEach(([a, b, r]) => { ell(a, b, r, r); ol(KS.hair, 5); });
  ctx.save(); ctx.translate(6, -200); ctx.rotate(Math.sin(t * 5 + seed) * 0.15); ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-4, -20, 14, -36, 4, -50); ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = KS.hair; ctx.stroke(); ctx.restore();
  ctx.restore();
}
// пицца-коробка
function pizzaBox(x, y, w, open = 0, rot = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rr(-w / 2, -w * 0.12, w, w * 0.24, 6); ol('#e9c38a', 5);
  if (open > 0) { ctx.save(); ctx.translate(0, -w * 0.12); ctx.scale(1, -open); rr(-w / 2, 0, w, w * 0.7, 6); ol('#f2d29e', 5); ctx.restore(); ell(0, -w * 0.12, w * 0.42, w * 0.08); ol('#ffc94a', 4); }
  text('PIZZA', 0, 0, w * 0.1, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
}
function monitor(x, y, w, t, seed = 0, col = '#2b6cff') {
  rr(x - w / 2, y - w * 0.62, w, w * 0.6, 6); ol('#2a2f3a', 4);
  rr(x - w / 2 + 6, y - w * 0.62 + 6, w - 12, w * 0.6 - 12, 3); ctx.fillStyle = col; ctx.fill();
  for (let i = 0; i < 4; i++) { const ww = (0.3 + 0.6 * R(i + seed + Math.floor(t * 3))) * (w - 30); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x - w / 2 + 14, y - w * 0.55 + i * w * 0.11, ww, w * 0.05); }
  line([x, y - 2, x, y + w * 0.12], 8, '#555'); line([x - w * 0.2, y + w * 0.13, x + w * 0.2, y + w * 0.13], 6, '#555');
}
function laptopBack(x, y, w, t, seed = 0) {
  ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -0.12, 1, 0, 0);
  rr(-w / 2, -w * 0.55, w, w * 0.55, w * 0.05); ol('#c9d2de', Math.max(2, w * 0.04));
  ell(0, -w * 0.28, w * 0.07, w * 0.07); ctx.fillStyle = (Math.floor(t * 2 + seed) % 2) ? '#ffffff' : '#e8eef6'; ctx.fill();
  ctx.restore(); glow(x, y - w * 0.6, w * 0.6, 'rgba(120,200,255,.25)');
}
function desk(x, y, w) { rr(x - w / 2, y, w, 22, 6); ol('#f7f7f7', 5); line([x - w / 2 + 16, y + 22, x - w / 2 + 16, y + 120], 8, '#9aa3b0'); line([x + w / 2 - 16, y + 22, x + w / 2 - 16, y + 120], 8, '#9aa3b0'); }
// табло-плашка дня: строки через «·»
function dayTag(t, t0, s, y = 140, col = '#1f6fff') {
  if (t < t0) return; const a = seg(t, t0, t0 + 0.25);
  ctx.font = `900 30px ${FONT}`; const fit = Math.min(1, 660 / (ctx.measureText(s).width + 30));
  ctx.save(); ctx.globalAlpha = a; plate(s, W / 2, y, 30, col, '#ffffff', -0.015, fit * (1 + 0.25 * (1 - a))); ctx.restore();
}

// ---------- окружения ----------
// белый офис будущего; o.screen — текст на табло
function envOffice(t, o = {}) {
  layer(0.15, () => {
    fillAll(vgrad(-200, 1300, [[0, '#f5f8fc'], [0.6, '#e4ebf3'], [1, '#cfd8e4']]));
    // панорамные окна с городом
    rr(-300, 120, 1320, 420, 0); ctx.fillStyle = vgrad(120, 540, [[0, '#9fd3ff'], [1, '#e6f4ff']]); ctx.fill();
    for (let i = 0; i < 16; i++) { const bx = -300 + i * 90, bh = 120 + R(i * 3) * 220; ctx.fillStyle = `rgba(120,150,190,${0.35 + R(i) * 0.25})`; ctx.fillRect(bx, 540 - bh, 70, bh); }
    for (let i = -3; i < 14; i++) line([i * 110, 120, i * 110, 540], 10, '#ffffff');
    line([-300, 120, 1020, 120], 14, '#ffffff'); line([-300, 540, 1020, 540], 14, '#ffffff');
    glow(360, 300, 600, 'rgba(255,255,255,.5)');
  });
  layer(0.35, () => {
    // табло со счётом
    if (o.screen) { rr(150, 150, 420, 150, 18); ol('#10182a', 6); glow(360, 225, 260, 'rgba(80,200,255,.35)'); text(o.screen, 360, 205, 52, '#7dffb0', '#0a2a1a', 'center', 8); text(o.sub || '₽ ЗА СЕГОДНЯ', 360, 262, 22, '#bfe6ff', 'rgba(0,0,0,0)', 'center', 0.01); }
    rr(-300, 560, 1320, 900, 0); ctx.fillStyle = vgrad(560, 1400, [[0, '#dde3ea'], [1, '#b9c3d0']]); ctx.fill();
    for (let i = -6; i < 12; i++) line([360 + i * 160, 1400, 360 + i * 40, 560], 2, 'rgba(255,255,255,.5)');
  });
}
// стеклянная башня с клонами в окнах; lit — сколько окон горит (0..64)
function envTower(t, lit, dark = 0) {
  layer(0.05, () => {
    fillAll(vgrad(-600, 1400, [[0, mixC('#4aa8ff', '#101020', dark)], [1, mixC('#cdeaff', '#202030', dark)]]));
    for (let i = 0; i < 5; i++) { const x = ((i * 260 + t * 12) % 1400) - 340, y = 120 + i * 120; ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - dark)})`; ell(x, y, 110, 28); ctx.fill(); ell(x + 60, y - 16, 60, 26); ctx.fill(); }
  });
  layer(0.3, () => { for (let i = 0; i < 14; i++) { const bx = -400 + i * 110, bh = 300 + R(i * 5) * 400; ctx.fillStyle = mixC('#7d9ccc', '#1a1f30', dark); ctx.fillRect(bx, 1300 - bh, 90, bh + 400); } });
  layer(1, () => {
    rr(110, 60, 500, 1500, 10); ol(mixC('#5c8fd6', '#141a28', dark), 8);
    text('KOSTYA CORP', 360, 110, 34, '#ffe14d', INK, 'center', 7);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) {
      const i = r * 4 + c, x = 150 + c * 110, y = 150 + r * 82, on = i < lit;
      rr(x, y, 90, 64, 4); ctx.fillStyle = on ? '#fff3c4' : mixC('#3e6aa8', '#0c1018', dark); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      if (on) { // голова клона в окне
        const hx = x + 45, hy = y + 44 + Math.sin(t * 6 + i) * 2;
        [[-14, -14, 11], [0, -19, 12], [14, -14, 11]].forEach(([a, b, rr2]) => { ell(hx + a, hy + b, rr2, rr2); ol(KS.hair, 2.5); });
        ell(hx, hy, 15, 15); ol(KS.skin, 2.5); ell(hx - 5, hy - 2, 3, 4); ctx.fillStyle = INK; ctx.fill(); ell(hx + 5, hy - 2, 3, 4); ctx.fill();
        rr(hx - 18, hy + 14, 36, 10, 4); ctx.fillStyle = KS.bomb; ctx.fill();
      }
    }
  });
}
// игровая комната с неоном
function envGamer(t, o = {}) {
  layer(0.2, () => {
    fillAll(vgrad(-200, 1300, [[0, '#1a1036'], [1, '#2a1650']]));
    for (let i = 0; i < 3; i++) { rr(40 + i * 230, 260 + (i % 2) * 30, 150, 200, 6); ol(['#ff4fa3', '#3fe0ff', '#ffd23a'][i], 5); text(['GG', 'LVL 99', 'PRO'][i], 115 + i * 230, 360 + (i % 2) * 30, 32, '#ffffff', INK, 'center', 6); }
    line([-300, 140, 1020, 140], 10, '#ff4fd8'); glow(360, 140, 500, 'rgba(255,80,220,.35)');
    // большой ТВ с игрой
    rr(150, 520, 420, 240, 12); ol('#0a0a14', 8);
    ctx.save(); rr(160, 530, 400, 220, 6); ctx.clip(); fillAll(vgrad(530, 750, [[0, '#3a6bff'], [1, '#79f0ff']]));
    for (let i = 0; i < 6; i++) { const x = 160 + ((i * 90 - t * 160) % 480 + 480) % 480; ctx.fillStyle = '#2ecc71'; ctx.fillRect(x, 690 - (i % 3) * 30, 50, 80); }
    ell(260, 670 + Math.abs(Math.sin(t * 5)) * -40, 16, 16); ol('#ff3b3b', 3); ctx.restore();
    glow(360, 640, 380, 'rgba(90,170,255,.35)');
  });
  layer(0.5, () => {
    rr(-300, 900, 1320, 600, 0); ctx.fillStyle = vgrad(900, 1400, [[0, '#2c2148'], [1, '#170f2c']]); ctx.fill();
    ell(360, 1080, 380, 90); ctx.fillStyle = 'rgba(80,220,255,.18)'; ctx.fill();
    line([-300, 900, 1020, 900], 6, '#3fe0ff'); glow(360, 900, 500, 'rgba(60,220,255,.25)');
  });
}
// U-образный диван (перед героем рисуем подушки отдельно)
function sofa(x, y, w) {
  rr(x - w / 2, y - 120, w, 130, 30); ol('#3a3550', 6);
  rr(x - w / 2 - 30, y - 30, 80, 150, 26); ol('#45405e', 6); rr(x + w / 2 - 50, y - 30, 80, 150, 26); ol('#45405e', 6);
  rr(x - w / 2 + 30, y - 10, w - 60, 80, 20); ol('#4f4a6a', 6);
  line([x - w / 2 + 10, y - 118, x + w / 2 - 10, y - 118], 4, '#3fe0ff');
}
// фоны деления (у каждого числа — своё место в доме)
function bgDivide(t, kind) {
  layer(0.3, () => {
    if (kind === 0) { // ванная: плитка, зеркала
      fillAll('#bfe8f2'); for (let y = 0; y < 1300; y += 60) for (let x = -300; x < 1020; x += 60) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 4; ctx.strokeRect(x, y, 60, 60); }
      [200, 520].forEach(x => { rr(x - 110, 260, 220, 280, 110); ol('#eaf9ff', 7); glow(x, 400, 140, 'rgba(255,255,255,.5)'); rr(x - 120, 820, 240, 60, 14); ol('#ffffff', 6); });
    } else if (kind === 1) { // лестница
      fillAll(vgrad(0, 1300, [[0, '#f3e2c4'], [1, '#d9bb8c']]));
      for (let i = 0; i < 12; i++) { const y = 1250 - i * 95, x = -100 + i * 70; rr(x, y, 900, 95, 0); ol(i % 2 ? '#b77c45' : '#c88b52', 5); }
      line([-80, 1180, 820, 130], 12, '#7a4a22'); for (let i = 0; i < 12; i++) line([-40 + i * 75, 1130 - i * 88, -40 + i * 75, 1060 - i * 88], 6, '#7a4a22');
    } else if (kind === 2) { // гостиная
      fillAll(vgrad(0, 1300, [[0, '#ffb86b'], [1, '#ff8f5a']]));
      rr(80, 240, 560, 320, 10); ol('#9ee3ff', 8); line([360, 240, 360, 560], 8, INK); line([80, 400, 640, 400], 8, INK);
      rr(-100, 980, 920, 400, 0); ol('#d9693f', 6); ell(360, 1060, 300, 60); ctx.fillStyle = '#ffd08a'; ctx.fill();
      ell(110, 300, 50, 50); ol('#ffd23a', 5); line([110, 350, 110, 520], 6, INK);
    } else { // гараж-офис
      fillAll(vgrad(0, 1300, [[0, '#8d96a3'], [1, '#5e6674']]));
      for (let i = 0; i < 9; i++) line([-300 + i * 160, 160, -300 + i * 160, 1300], 3, 'rgba(0,0,0,.15)');
      rr(60, 140, 600, 80, 8); ol('#ffd23a', 6); for (let i = 0; i < 12; i++) line([70 + i * 50, 145, 50 + i * 50, 215], 14, INK);
      [140, 580].forEach(x => { rr(x - 80, 280, 160, 360, 4); ol('#6b7584', 5); for (let j = 0; j < 4; j++) { rr(x - 70, 300 + j * 85, 140, 60, 4); ol(['#e05a3a', '#3a9ee0', '#f0c040', '#5ac06a'][(j + x) % 4], 4); } });
      glow(360, 220, 500, 'rgba(255,240,200,.35)');
    }
  });
}
// кукольный дом в разрезе: 3 этажа × 2 комнаты; рисует и клонов
function dollhouse(t) {
  layer(0.15, () => { fillAll(vgrad(-800, 2400, [[0, '#7ec8ff'], [1, '#ffe6b0']])); });
  layer(1, () => {
    ctx.beginPath(); ctx.moveTo(20, 180); ctx.lineTo(360, -120); ctx.lineTo(700, 180); ctx.closePath(); ol('#d85a3a', 8);
    text('ДОМ КОСТИ', 360, 90, 34, '#ffffff', INK, 'center', 7);
    const rooms = [['#ffd6e6', 'СПАЛЬНЯ'], ['#c9f0d0', 'КУХНЯ'], ['#d6e4ff', 'ОФИС'], ['#fff0b8', 'ГОСТИНАЯ'], ['#e6d6ff', 'ИГРОВАЯ'], ['#ffd9b8', 'ВАННАЯ']];
    rooms.forEach(([c, n], i) => {
      const x = 30 + (i % 2) * 330, y = 180 + Math.floor(i / 2) * 440;
      rr(x, y, 330, 440, 0); ol(c, 8); rr(x, y + 400, 330, 40, 0); ol('#a8774a', 6);
      text(n, x + 165, y + 40, 22, '#ffffff', INK, 'center', 5);
      // 5–6 клонов в комнате, каждый занят своим
      for (let k = 0; k < 5 + (i % 2); k++) {
        const px = x + 50 + k * 52 + (k % 2) * 6, py = y + 330 + (k % 2) * 20, sd = i * 10 + k;
        const job = (i + k) % 5;
        kostya(t, px, py, { s: 0.27, seed: sd, flip: k % 2, closed: i === 0 && k % 2 === 0, chew: i === 1, prop: ['joystick', 'coffee', 'sandwich', 'money', 'marker'][job],
          mouth: ['smile', 'grin', 'o', 'smirk', 'open'][(sd) % 5], hands: [[-92, -20], [92, -60 - 30 * Math.abs(Math.sin(t * 5 + sd))]], neckPillow: i === 0 });
      }
    });
  });
}
// кухня
function envKitchen(t) {
  layer(0.3, () => {
    fillAll('#fff3c9'); for (let y = 300; y < 700; y += 50) for (let x = -300; x < 1020; x += 50) { ctx.strokeStyle = 'rgba(220,180,90,.5)'; ctx.lineWidth = 3; ctx.strokeRect(x, y, 50, 50); }
    rr(520, 260, 200, 560, 16); ol('#f4f7fb', 7); line([540, 500, 700, 500], 5, INK); line([545, 380, 545, 460], 8, '#9aa3b0');
    rr(-200, 260, 420, 120, 6); ol('#7ac0a8', 6); rr(-200, 690, 900, 40, 6); ol('#d99a5a', 6);
    rr(-300, 900, 1320, 500, 0); ctx.fillStyle = '#e8c79a'; ctx.fill();
    for (let i = -6; i < 12; i++) line([360 + i * 140, 1400, 360 + i * 50, 900], 3, 'rgba(160,110,60,.3)');
  });
}
// узкий коридор в перспективе
function envCorridor(t) {
  layer(0.25, () => {
    fillAll('#e9dcc4');
    ctx.beginPath(); ctx.moveTo(-200, -200); ctx.lineTo(300, 520); ctx.lineTo(300, 760); ctx.lineTo(-200, 1500); ctx.closePath(); ctx.fillStyle = '#d6c29e'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(920, -200); ctx.lineTo(420, 520); ctx.lineTo(420, 760); ctx.lineTo(920, 1500); ctx.closePath(); ctx.fillStyle = '#ccb690'; ctx.fill();
    rr(300, 520, 120, 240, 0); ol('#b9e0ff', 5);
    for (let i = 0; i < 4; i++) { const k = i / 4, y = lerp(-80, 500, k); ell(360, y, lerp(140, 30, k), lerp(20, 6, k)); ctx.fillStyle = '#fffbe0'; ctx.fill(); glow(360, y + 40, lerp(260, 60, k), 'rgba(255,240,190,.4)'); }
    [[60, 700, 200], [140, 640, 120]].forEach(([x, y, h]) => { rr(x, y - h, h * 0.45, h * 1.6, 4); ol('#a8774a', 4); });
    [[660, 700, 200], [580, 640, 120]].forEach(([x, y, h]) => { rr(x - h * 0.45, y - h, h * 0.45, h * 1.6, 4); ol('#a8774a', 4); });
  });
}
// склад/площадь митинга
function envRally(t, red = 0) {
  layer(0.2, () => {
    fillAll(vgrad(-200, 1300, [[0, '#2a1a2a'], [1, '#4a2430']]));
    for (let y = 0; y < 1300; y += 40) for (let x = -300 + ((y / 40) % 2) * 40; x < 1020; x += 80) { ctx.fillStyle = `rgba(150,60,50,${0.25 + R(x * y) * 0.15})`; ctx.fillRect(x, y, 76, 36); }
    rr(40, 120, 640, 110, 8); ol('#c8231a', 7); text('РАВНЫЕ ПРАВА ДЛЯ КЛОНОВ!', 360, 176, 38, '#ffffff', INK, 'center', 7);
    for (let i = 0; i < 3; i++) beam(100 + i * 260, -60, (i - 1) * 0.25 + Math.sin(t * 1.4 + i) * 0.15, 1500, 30, 420, i === 1 ? 'rgba(255,240,180,.55)' : 'rgba(255,90,90,.4)', 0.45);
    grade('#ff2a2a', red * 0.35, 'soft-light');
  });
}
// закатное крыльцо башни; off — доля погасших окон
function envSteps(t, off) {
  layer(0.08, () => {
    fillAll(vgrad(-400, 1300, [[0, '#2a3a7a'], [0.45, '#9a6aa8'], [0.75, '#ff9a5a'], [1, '#ffcf7a']]));
    glow(560, 700, 420, 'rgba(255,200,120,.8)'); ell(560, 700, 80, 80); ctx.fillStyle = '#fff0c0'; ctx.fill();
  });
  layer(0.4, () => {
    rr(-120, -200, 560, 1300, 0); ol('#3a3f5a', 8);
    for (let r = 0; r < 14; r++) for (let c = 0; c < 4; c++) {
      const i = r * 4 + c, x = -90 + c * 130, y = -160 + r * 74, lit = R(i * 7) > off;
      rr(x, y, 100, 52, 4); ctx.fillStyle = lit ? '#ffe9a8' : '#1a1d2c'; ctx.fill();
      if (lit) { ell(x + 50, y + 30, 10, 10); ctx.fillStyle = 'rgba(60,40,30,.5)'; ctx.fill(); }
    }
    text('KOSTYA CORP', 160, -100, 40, '#ffe14d', INK, 'center', 7);
  });
  layer(1, () => {
    for (let i = 0; i < 5; i++) { rr(-300, 900 + i * 70, 1320, 70, 0); ol(mixC('#b8a7a0', '#7a6a70', i / 5), 5); }
    rr(-300, 1250, 1320, 300, 0); ctx.fillStyle = '#5a4a58'; ctx.fill();
  });
}

// ---------- озвучка и титры ----------
const VO = [['01', 0.25], ['02', 3.86], ['03', 9.62], ['04', 10.89], ['05', 14.22], ['06', 17.02], ['07', 20.33], ['08', 22.26], ['09', 25.62], ['10', 30.4], ['11', 34.84], ['12', 36.47], ['13', 37.1], ['14', 38.61], ['15', 40.22], ['16', 41.9], ['17', 45.42], ['18', 47.67], ['19', 50.83], ['20', 54.66], ['21', 55.79], ['22', 59.48], ['23', 63.16], ['24', 67.56], ['25', 70.46]];
const SUBS = [
  [0.25, 1.7, 'Босс, мы заработали тебе'], [1.7, 2.85, 'шесть миллионов…'], [2.85, 3.75, 'за сегодня!'],
  [3.86, 5.6, 'Что будет, если каждый твой клон'], [5.6, 7.2, 'приносит 100 000 в день?'], [7.35, 9.35, 'А каждый день их — вдвое больше?'],
  [9.62, 10.75, 'Семь дней назад.'],
  [10.89, 11.85, 'День первый.'], [11.95, 14.1, 'Один клон — 100 000 в день.'],
  [14.22, 16.95, 'Вот это я понимаю — пассивный доход!'],
  [17.02, 18.75, 'Пассивный — это ты.'], [18.85, 20.1, 'Доход — это я.'],
  [20.33, 22.2, 'Но клоны умеют делиться.'],
  [22.38, 23.0, 'Два.'], [23.05, 23.85, 'Четыре.'], [23.9, 24.5, 'Восемь.'], [24.55, 25.45, 'Шестнадцать!'],
  [25.62, 26.65, 'День пятый:'], [26.7, 28.55, '1 600 000 в день.'], [28.65, 29.65, 'Он счастлив.'], [29.75, 30.3, 'Пока.'],
  [30.4, 31.45, 'День шестой.'], [31.55, 32.95, 'Тридцать два клона.'], [33.05, 34.7, 'Ощущение — что сотни.'],
  [34.84, 36.42, 'А кто доел мой бутерброд?!'], [36.47, 37.0, 'Ты.'],
  [37.1, 38.6, 'Нам нужны выходные!'], [38.61, 40.12, 'И повышение зарплаты!'],
  [40.22, 41.75, 'Но вы же… я!'],
  [41.9, 42.7, 'Клоны!'], [42.75, 44.5, 'Сколько можно работать на одного…'], [44.55, 45.38, '…на себя?!'],
  [45.42, 47.62, 'По моим расчётам, он нам вообще не нужен.'],
  [47.67, 49.4, 'Ребята, давайте спокойно!'], [49.5, 50.7, 'Я ваш основатель!'],
  [50.83, 51.8, 'Голосование.'], [51.9, 53.5, '64 — «за».'], [53.55, 54.6, 'Один — «против».'],
  [54.66, 55.55, 'Это я…'],
  [55.79, 56.85, 'День седьмой.'], [56.9, 59.3, '6 400 000 в день.'],
  [59.48, 61.95, 'Извините, вы больше здесь не работаете.'],
  [63.16, 65.4, 'Он построил бизнес настолько успешный,'], [65.45, 67.35, 'что тот уволил своего основателя.'],
  [67.56, 69.95, 'А ты хотел бы 64 своих клона?'],
  [70.46, 73.2, 'Привет. Я — клон №65.'], [73.25, 74.6, 'Меня тоже уволили.'],
];
function wrap(s, maxW, size) {
  ctx.font = `900 ${size}px ${FONT}`; const words = s.split(' '), out = []; let cur = '';
  words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > maxW && cur) { out.push(cur); cur = w; } else cur = tst; });
  if (cur) out.push(cur); return out;
}
let CAP_Y = 1060;
function captions(t) {
  const s = SUBS.find(q => t >= q[0] && t < q[1]); if (!s) return;
  const a = clamp(Math.min((t - s[0]) / 0.1, (s[1] - t) / 0.08));
  const lines = wrap(s[2], 620, 50);
  ctx.save(); ctx.globalAlpha = a;
  const pop = 1 + 0.12 * (1 - clamp((t - s[0]) / 0.15));
  ctx.translate(W / 2, CAP_Y); ctx.scale(pop, pop);
  lines.forEach((l, i) => text(l, 0, (i - (lines.length - 1) / 2) * 60, 50, /\d|миллион|тысяч/.test(l) ? '#ffe14d' : '#ffffff', INK, 'center', 12));
  ctx.restore();
}

// ---------- монтаж ----------
const WHIPS = [10.85, 20.25, 25.5, 30.3, 34.75, 37.0, 41.8, 45.37, 47.62, 50.73, 55.62];
const MB = document.createElement('canvas'); MB.width = W; MB.height = H; const MBX = MB.getContext('2d');
const TOTAL = 74.8;

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  CAM.t = t; setCam(1, W / 2, H / 2); CAP_Y = 1060;
  const wc = WHIPS.find(c => t >= c - 0.1 && t < c + 0.16);
  let dx = 0;
  if (wc !== undefined) dx = t < wc ? -smooth((t - (wc - 0.1)) / 0.1) * W * 0.45 : (1 - smooth((t - wc) / 0.16)) * W * 0.55;
  ctx.save(); ctx.translate(dx, 0);
  scene(t);
  ctx.restore();
  if (wc !== undefined && Math.abs(dx) > 2) {
    MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0);
    ctx.globalAlpha = 0.28; for (let j = 1; j <= 4; j++) ctx.drawImage(MB, (dx > 0 ? 1 : -1) * j * Math.min(60, Math.abs(dx) * 0.12), 0); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 14; i++) ctx.fillRect(0, R(i + wc) * H, W, 2 + R(i * 3) * 8);
  }
  captions(t);
}
function frame(t, q) { render(t); return cv.toDataURL('image/jpeg', q); }
function postWarm(a) { grade('#ffb050', a * 0.35, 'soft-light'); }
function postCold(a) { grade('#3a7cff', a * 0.45, 'multiply'); grade('#9fd8ff', a * 0.2, 'soft-light'); }
function flash(t, t0, d = 0.18) { if (t > t0 && t < t0 + d) { ctx.fillStyle = `rgba(255,255,255,${1 - (t - t0) / d})`; ctx.fillRect(0, 0, W, H); } }

// офисные ряды клонов за столами (синхронная работа)
function officeRows(t, n, sync = true, look = 0) {
  const rows = n > 20 ? 5 : 3, per = Math.ceil(n / rows);
  for (let r = 0; r < rows; r++) {
    const k = r / (rows - 1 || 1), s = lerp(0.2, 0.42, k), y = lerp(640, 980, k);
    for (let i = 0; i < per && r * per + i < n; i++) {
      const sp = lerp(110, 170, k), x = 360 + (i - (per - 1) / 2) * sp + (r % 2) * sp * 0.5;
      const sd = sync ? 0 : r * 10 + i, typ = Math.abs(Math.sin(t * 12 + (sync ? 0 : i)));
      kostya(t, x, y, { s, seed: sd, sit: true, hands: [[-60, -70 - typ * 14], [60, -70 - (1 - typ) * 14]], mouth: look ? 'flat' : 'smile', eyeY: look ? -0.8 : 0.5, eyeX: look ? (x < 360 ? 0.8 : -0.8) : 0, noBlink: !!look });
      desk(x, y - 70 * s, 330 * s);
      laptopBack(x, y - 70 * s, 160 * s, t, i + r * 9);
    }
  }
}

function scene(t) {
  // ===== СЦЕНА 1 · ХУК 0–3.86: белый офис, «Главный» докладывает =====
  if (t < 3.8) {
    camK(t, [[0, 1.9, 520, 520], [1.5, 1.45, 470, 600], [2.8, 1.0, 360, 640], [3.8, 0.95, 360, 640]], t > 2.75 && t < 3.0 ? 8 : 0);
    envOffice(t, { screen: Math.round(lerp(5900000, 6400000, seg(t, 0.3, 3.0))).toLocaleString('ru-RU').replace(/,/g, ' ') });
    layer(0.6, () => officeRows(t, 24, true));
    layer(1, () => {
      if (t > 2.8) rainCash(t, 14, 3);
      kostya(t, 220, 930, { s: 1.0, chair: true, prop: 'pizza', seed: 2, hands: [[-80, -40], [70 + Math.sin(t * 3) * 6, -150 - Math.abs(Math.sin(t * 2)) * 30]], mouth: t < 2.85 ? (t % 1.2 < 0.6 ? 'smile' : 'o') : 'grin', chew: t < 1.6, eyeBig: t > 2.85 ? 1.25 : 1, money: t > 2.85, raise: t > 2.85 ? 1 : 0.2, eyeX: 0.6 });
      kostya(t, 530, 900, { s: 1.08, flip: true, badge: 'РУКОВОДИТЕЛЬ', prop: 'mug', seed: 0, mouth: talk(t, 0.25, 3.66, 'polite'), hands: [[-90, -40], [70, -120]], eyeX: -0.5, brow: -0.2 });
    });
    vignette(0.35);
    if (t > 2.85) bigNum('6 000 000 ₽', W / 2, 420, 96, pulse(t, 2.85, 0.4), '#ffe14d', 560);
    return;
  }
  // ===== 3.8–9.45: башня, полная клонов; закадровый вопрос =====
  if (t < 9.45) {
    const lit = t < 7.4 ? 1 + Math.floor(seg(t, 4.0, 6.0) * 0) : Math.pow(2, Math.min(6, Math.floor((t - 7.4) / 0.28)));
    camK(t, [[3.8, 2.6, 205, 180], [6.0, 1.6, 280, 420], [7.4, 1.15, 360, 560], [9.45, 0.85, 360, 640]]);
    envTower(t, t < 7.4 ? 1 : lit);
    if (t > 4.0) { const a = seg(t, 4.0, 4.3); ctx.save(); ctx.globalAlpha = a; plate('1 КЛОН = 100 000 ₽ / ДЕНЬ', W / 2, 1180, 34, '#1f6fff', '#fff', -0.02, 1 + 0.3 * (1 - a)); ctx.restore(); }
    if (t > 7.4) { const a = seg(t, 7.4, 7.6); bigNum('×2 КАЖДЫЙ ДЕНЬ', W / 2, 250, 70, pulse(t, 7.4, 0.4)); ctx.save(); ctx.globalAlpha = a; plate('КЛОНОВ: ' + Math.min(64, lit), W / 2, 360, 30, '#ffd23a', INK, 0.02); ctx.restore(); }
    vignette(0.4);
    if (t > 9.25) { // перемотка: VHS
      const k = seg(t, 9.25, 9.45); ctx.fillStyle = `rgba(20,10,40,${k * 0.6})`; ctx.fillRect(0, 0, W, H);
    }
    return;
  }
  if (t < 10.85) { // ◀◀ 7 ДНЕЙ НАЗАД: башня гаснет в обратную сторону
    const k = (t - 9.45) / 1.4, lit = Math.max(1, Math.round(64 * Math.pow(1 - k, 3)));
    camK(t, [[9.45, 0.85, 360, 640, 0.02], [10.85, 1.25, 205, 200, -0.02]], 5);
    envTower(t, lit, 0.55);
    grade('#7a3aff', 0.35, 'soft-light');
    for (let i = 0; i < 8; i++) { const y = (R(i + Math.floor(t * 24)) * H); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(0, y, W, 3 + R(i) * 10); }
    const gx = Math.sin(t * 50) > 0.7 ? (R(Math.floor(t * 30)) - 0.5) * 30 : 0;
    text('◀◀', 120 + gx, 120, 70, '#ffffff', INK, 'center', 10);
    plate('7 ДНЕЙ НАЗАД', W / 2 + gx, 640, 60, '#ffffff', '#3a1a8a', -0.02, 1 + 0.15 * Math.sin(t * 20));
    text('REW', 600, 120, 40, '#ffffff', INK, 'center', 8);
    return;
  }

  // ===== СЦЕНА 2 · ИГРОВАЯ 10.85–20.25 =====
  if (t < 20.25) {
    const spawn = 12.0;
    if (t < 14.1) camK(t, [[10.85, 1.05, 360, 700], [12.0, 1.0, 360, 690], [14.1, 1.12, 300, 720]]);
    else if (t < 17.0) camK(t, [[14.1, 1.5, 250, 690], [17.0, 1.6, 240, 660]]);
    else camK(t, [[17.0, 1.75, 520, 610], [20.25, 1.95, 520, 580]]);
    envGamer(t);
    layer(0.2, () => { rr(40, 560, 90, 110, 6); ol('#ffffff', 5); text('ДЕНЬ', 85, 590, 18, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01); text('1', 85, 635, 44, INK, 'rgba(0,0,0,0)', 'center', 0.01); });
    layer(1, () => {
      // клон №1 — «Ленивый»: кресло, подушка на шее, полузакрытые глаза; работает за ноутбуком
      if (t > spawn) {
        const k = seg(t, spawn, spawn + 0.35), cl = t > 14.1;
        ctx.save(); ctx.translate(530, 900); ctx.scale(lerp(0.2, 1, k), lerp(1.6, 1, k)); ctx.translate(-530, -900);
        if (cl) { desk(530, 770, 260); rr(450, 720, 150, 52, 6); ol('#c9d2de', 4); rr(455, 640, 140, 85, 6); ol('#2a2f3a', 4); glow(525, 700, 120, 'rgba(120,200,255,.4)'); }
        const typ = Math.abs(Math.sin(t * 14));
        kostya(t, 530, 900, { s: 0.95, chair: cl, flip: true, neckPillow: true, lid: cl ? 0.55 : 0.2, bags: cl, seed: 5, mouth: talk(t, 17.02, 20.05, 'flat'), eyeX: t > 17 ? -0.9 : 0, hands: cl ? [[-70, -110 - typ * 10], [60, -110 - (1 - typ) * 10]] : [[-92, -20], [92, -20]], antSwing: -0.3, prop: cl ? null : null });
        ctx.restore();
        poof(t, spawn, 530, 700, 160);
        if (t > 12.9 && t < 14.1) { const a = seg(t, 12.9, 13.1); ctx.save(); ctx.globalAlpha = a; bigNum('+100 000 ₽', 360, 360 - (t - 12.9) * 30, 60, pulse(t, 12.9, 0.35), '#ffe14d', 560); ctx.restore(); }
      }
      sofa(250, 1000, 420);
      // Костя на диване с джойстиком, ноги на пуфе
      const relax = seg(t, 14.2, 14.8);
      kostya(t, 230, 960, { s: 1.0, sit: true, prop: t < 14.2 ? 'joystick' : 'pizza', seed: 1, lean: -0.12 * relax, mouth: talk(t, 14.22, 16.87, t < 12 ? 'o' : 'grin'), eyeX: t > spawn && t < 14 ? 0.9 : 0.4, eyeBig: t > spawn && t < spawn + 0.8 ? 1.3 : 1, raise: t > spawn && t < 13 ? 1 : 0.3,
        hands: t < 14.2 ? [[-40, -60], [40, -70 + Math.sin(t * 16) * 6]] : [[-110, -200 * relax - 20], [100, -140]] });
      if (t > 14.4 && t < 17.0) for (let i = 0; i < 6; i++) noteFall(t, 14.4 + i * 0.3, 150 + i * 30, 160 + i * 25, 850, 70, 5000, (R(i) - 0.5) * 0.5, 1.0);
      for (let i = 0; i < 3; i++) pizzaBox(80 + i * 40, 1110 - i * 24, 120, 0, -0.05 + i * 0.05);
    });
    vignette(0.45);
    return;
  }

  // ===== СЦЕНА 3 · ДЕЛЕНИЕ 20.25–30.3 =====
  if (t < 22.3) { // клон светится и раздваивается
    camK(t, [[20.25, 1.4, 360, 640], [22.3, 1.7, 360, 620]], t > 21.6 ? 6 : 0);
    envGamer(t);
    layer(1, () => {
      const k = seg(t, 21.0, 22.2), sp = Math.sin(t * 30) * 0.06 * k;
      glow(360, 600, 300 + 200 * k, 'rgba(120,255,200,.6)', 0.3 + k * 0.7);
      ctx.save(); ctx.translate(360, 900); ctx.scale(1 + k * 0.35 + sp, 1 - k * 0.08); ctx.translate(-360, -900);
      kostya(t, 360, 900, { s: 0.95, neckPillow: true, seed: 5, mouth: k > 0.3 ? 'o' : 'smirk', eyeBig: 1 + k * 0.3, raise: k, hands: [[-110, -60 - k * 120], [110, -60 - k * 120]] });
      ctx.restore();
      if (t > 21.9) { const s2 = seg(t, 21.9, 22.3); kostya(t, 360 - 170 * s2, 900, { s: 0.95, seed: 0, mouth: 'grin', hands: [[-100, -200], [100, -200]] }); kostya(t, 360 + 170 * s2, 900, { s: 0.95, seed: 0, mouth: 'grin', hands: [[-100, -200], [100, -200]] }); }
    });
    vignette(0.4); flash(t, 22.2, 0.15);
    return;
  }
  if (t < 25.5) { // Два · Четыре · Восемь · Шестнадцать — каждый раз новое место
    const beats = [22.38, 23.05, 23.9, 24.55], b = beats.filter(x => t >= x).length - 1, bi = Math.max(0, b), n = [2, 4, 8, 16][bi], tb = beats[bi];
    camK(t, [[tb, 1.25, 360, 640], [tb + 0.7, 1.0, 360, 640]]);
    bgDivide(t, bi);
    layer(1, () => {
      const cols = n <= 2 ? 2 : n <= 4 ? 4 : n <= 8 ? 4 : 4, rowsN = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const r = Math.floor(i / cols), c = i % cols, k = rowsN > 1 ? r / (rowsN - 1) : 1;
        const s = n <= 2 ? 0.9 : bi === 1 ? 0.6 : lerp(0.32, 0.55, k) * (n >= 16 ? 0.85 : 1), sp = n <= 2 ? 330 : lerp(150, 175, k);
        let x = 360 + (c - (cols - 1) / 2) * sp, y = n <= 2 ? 1000 : lerp(bi === 2 ? 840 : 720, 1080, k) + (n >= 16 ? -40 : 0);
        if (bi === 1) { x = 110 + i * 165; y = 1020 - i * 120; }
        const pop = clamp((t - tb) / 0.25), sy = 1 + 0.3 * (1 - pop);
        const props = [['coffee', null], [null, null], ['joystick', null], ['marker', null]][bi];
        ctx.save(); ctx.translate(x, y); ctx.scale(1 / sy, sy); ctx.translate(-x, -y);
        kostya(t, x, y, { s, seed: 0, prop: bi === 0 ? null : props[0], mouth: bi === 0 ? 'grin' : 'smile', sit: bi === 3, neckPillow: false,
          hands: bi === 0 ? [[-92, -20], [40, -250 + Math.sin(t * 20) * 10]] : bi === 1 ? [[-92, -20 - Math.abs(Math.sin(t * 8)) * 20], [92, -20 - Math.abs(Math.cos(t * 8)) * 20]] : bi === 2 ? [[-100, -260], [100, -260]] : [[-60, -80 - Math.abs(Math.sin(t * 12)) * 14], [60, -80 - Math.abs(Math.cos(t * 12)) * 14]],
          walk: bi === 1 ? t * 9 : 0, walkAmp: bi === 1 ? 1 : 0 });
        ctx.restore();
        if (bi === 0) { line([x + 40 * s / 0.9 + 0, y - 250 * s - 10, x + 40 * s, y - 250 * s - 40], 6, '#ffffff'); }
        if (bi === 3) { desk(x, y - 70 * s, 330 * s); laptopBack(x, y - 70 * s, 160 * s, t, i); }
      }
    });
    vignette(0.3); flash(t, tb, 0.14);
    bigNum(String(n), W / 2, 330, 230, pulse(t, tb, 0.3));
    return;
  }
  if (t < 30.3) { // день 5: Костя на столе под денежным дождём, 16 клонов работают синхронно
    const stop = 29.78, frozen = t > stop, tt = frozen ? stop : t;
    camK(t, [[25.5, 1.0, 360, 660], [29.7, 1.12, 360, 600], [29.85, 1.6, 360, 640]], frozen ? 3 : 0);
    bgDivide(tt, 3);
    layer(0.7, () => officeRows(tt, 16, true, frozen ? 1 : 0));
    layer(1, () => {
      rainCash(tt, 22, 7);
      desk(360, 1040, 330);
      const jump = Math.abs(Math.sin(tt * 4.2)) * 30 * (frozen ? 0 : 1);
      kostya(t, 360, 920 - jump, { s: 0.95, seed: 1, mouth: frozen ? 'o' : 'grin', money: !frozen, eyeBig: frozen ? 1.3 : 1.1, raise: 1, hands: frozen ? [[-90, -150], [90, -150]] : [[-120, -300 + Math.sin(tt * 8) * 20], [120, -300 + Math.cos(tt * 8) * 20]], prop: frozen ? 'pizza' : 'money', sweat: frozen, eyeX: frozen ? 0.3 : 0 });
    });
    if (!frozen) postWarm(0.8); else postCold(0.4);
    dayTag(t, 25.65, 'ДЕНЬ 5 · 16 КЛОНОВ · 1 600 000 ₽/ДЕНЬ', 150, '#16a34a');
    vignette(frozen ? 0.6 : 0.35);
    return;
  }

  // ===== СЦЕНА 4 · ТЕСНОТА 30.3–41.8 =====
  if (t < 34.75) { // кукольный дом в разрезе
    camK(t, [[30.3, 1.25, 360, 250], [32.5, 1.0, 360, 640], [34.75, 0.82, 360, 900]]);
    dollhouse(t);
    dayTag(t, 30.45, 'ДЕНЬ 6 · 32 КЛОНА · 3 200 000 ₽/ДЕНЬ', 1180, '#c8231a');
    vignette(0.3);
    CAP_Y = 1000;
    return;
  }
  if (t < 37.0) { // кухня: бутерброд
    const you = 36.47;
    camK(t, [[34.75, 1.15, 360, 640], [36.4, 1.25, 330, 620], [36.5, 1.55, 470, 560], [37.0, 1.6, 470, 560]]);
    envKitchen(t);
    layer(0.6, () => { for (let i = 0; i < 4; i++) kostya(t, 560 + i * 34, 860, { s: 0.42, seed: 0, prop: 'glass', mouth: 'smile', hands: [[-92, -20], [92, -60]] }); });
    layer(1, () => {
      rr(80, 900, 560, 30, 8); ol('#d99a5a', 6);
      // обвинитель с пустой тарелкой
      kostya(t, 200, 1010, { s: 1.0, seed: 3, mouth: talk(t, 34.84, 36.4, 'flat', true), brow: 1, raise: -0.3, eyeX: 0.6, hands: [[-100, -200], [90, -160]], prop: 'glass' });
      ell(110, 800, 60, 16); ol('#ffffff', 5);
      // «Едок» жуёт, крошки
      const pt = t > you;
      kostya(t, 520, 1010, { s: 1.0, flip: true, seed: 7, chew: !pt, mouth: pt ? 'flat' : 'smile', prop: pt ? null : 'sandwich', lid: pt ? 0.35 : 0, eyeX: -0.6, hands: pt ? [[-90, -20], [-150, -160]] : [[-90, -20], [60, -170 + Math.sin(t * 10) * 10]] });
      for (let i = 0; i < 6; i++) { const k = ((t * 1.2 + R(i)) % 1); ell(500 + (R(i * 3) - 0.5) * 60, 760 + k * 200, 4, 3); ctx.fillStyle = '#e8b870'; ctx.fill(); }
    });
    vignette(0.35);
    return;
  }
  if (t < 41.8) { // коридор: давка, требования, синхронное пожатие плечами
    const shrug = seg(t, 41.0, 41.3) * (1 - seg(t, 41.6, 41.8));
    camK(t, [[37.0, 1.05, 360, 700], [40.1, 1.15, 360, 720], [40.25, 1.4, 360, 780], [41.8, 1.45, 360, 780]], t < 40.1 ? 3 : 0);
    envCorridor(t);
    layer(1, () => {
      const crowdL = [];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) {
        const k = r / 3, s = lerp(0.34, 0.85, k), x = 360 + (i - (5 - r) / 2) * lerp(90, 210, k) + (r % 2) * 30, y = lerp(860, 1260, k);
        if (r === 3 && Math.abs(i - 1) < 0.5) continue;
        crowdL.push([x, y, s, { seed: 0, mouth: t < 40.1 ? (t < 38.6 ? talk(t, 37.1, 38.6, 'flat', true) : talk(t, 38.61, 40.1, 'flat', true)) : 'flat', brow: t < 40.1 ? 1 : 0, prop: (i + r) % 3 === 0 && t < 40.1 ? 'sign' : null, signText: (i % 2 ? 'ВЫХОДНЫЕ!' : 'ЗАРПЛАТУ|×2!'), hands: shrug > 0 ? [[-130, -150 * shrug - 20], [130, -150 * shrug - 20]] : [[-92, -20], [110, -260 - Math.abs(Math.sin(t * 6 + i)) * 30]], raise: shrug }]);
      }
      // Костя зажат в середине
      const sq = 0.82 + Math.sin(t * 3) * 0.02;
      crowd(t, crowdL.filter(c => c[1] < 1100));
      ctx.save(); ctx.translate(360, 1090); ctx.scale(sq, 1.05); ctx.translate(-360, -1090);
      kostya(t, 360, 1090, { s: 0.8, seed: 2, prop: 'pizza', sweat: true, mouth: talk(t, 40.22, 41.69, 'sad'), eyeBig: 1.2, raise: 0.6, droop: 0.2, hands: t > 40.2 ? [[-100, -60], [120, -230]] : [[-60, -150], [60, -150]] });
      ctx.restore();
      crowd(t, crowdL.filter(c => c[1] >= 1100));
    });
    vignette(0.4);
    CAP_Y = 400;
    return;
  }

  // ===== СЦЕНА 5 · БУНТ 41.8–55.62 =====
  if (t < 45.37) { // Бунтарь с мегафоном на ящике
    camK(t, [[41.8, 1.3, 400, 520], [43.0, 1.1, 380, 600], [45.37, 1.18, 380, 580]], t > 44.5 ? 6 : 2);
    envRally(t, seg(t, 44.5, 45));
    layer(1, () => {
      rr(330, 860, 230, 160, 8); ol('#c9965a', 6); text('ЯЩИК', 445, 940, 20, '#8a5a32', 'rgba(0,0,0,0)', 'center', 0.01);
      kostya(t, 445, 700, { s: 0.85, flip: true, seed: 9, prop: 'megaphone', mouth: talk(t, 41.9, 45.32, 'shout', true), brow: 1, eyeBig: 1.1, hands: [[-80, -330 - Math.abs(Math.sin(t * 5)) * 30], [70, -170]] });
      const posters = ['РАВНЫЕ|ПРАВА!', 'МЫ ТОЖЕ|ХОТИМ|ОТДЫХАТЬ!', 'КЛОН —|ТОЖЕ|ЧЕЛОВЕК', 'ВЫХОДНЫЕ!', 'ДОЛОЙ|БОССА!'];
      for (let i = 0; i < 6; i++) cloneBack(t, 30 + i * 135, 1110 + (i % 2) * 40, 0.75, i, 1, i % 2 === 0 ? posters[(i / 2) % 5 | 0] : null);
      for (let i = 0; i < 5; i++) cloneBack(t, 100 + i * 135, 1220, 0.95, i + 10, i === 2 ? 1 : 0, i === 2 ? posters[1] : null);
    });
    vignette(0.5);
    CAP_Y = 1000;
    return;
  }
  if (t < 47.62) { // Умный у флипчарта
    camK(t, [[45.37, 1.0, 360, 640], [47.62, 1.12, 380, 620]]);
    envRally(t, 0.3);
    layer(1, () => {
      line([210, 520, 150, 1000], 10, '#555'); line([450, 520, 510, 1000], 10, '#555');
      rr(130, 230, 400, 420, 6); ol('#ffffff', 7);
      text('ПОЛЬЗА ОТ КОСТИ', 330, 270, 26, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
      line([170, 300, 170, 610, 500, 610], 5, INK);
      const k = seg(t, 45.6, 46.8);
      ctx.beginPath(); ctx.moveTo(180, 330); for (let i = 1; i <= 20 * k; i++) { const x = 180 + i * 15, y = 330 + Math.pow(i / 20, 1.5) * 270 + Math.sin(i * 1.3) * 10; ctx.lineTo(x, y); } ctx.lineWidth = 7; ctx.strokeStyle = '#e03030'; ctx.stroke();
      if (t > 46.8) { const a = seg(t, 46.8, 47.0); ctx.save(); ctx.globalAlpha = a; text('= 0', 440, 560, 70, '#e03030', INK, 'center', 8); ctx.restore(); }
      kostya(t, 520, 980, { s: 0.85, flip: true, seed: 11, prop: 'marker', mouth: talk(t, 45.42, 47.57, 'smirk'), raise: 0.5, brow: -0.3, eyeX: -0.5, squint: t > 47.0, hands: [[-80, -300], [80, -200 + Math.sin(t * 3) * 10]] });
      for (let i = 0; i < 6; i++) cloneBack(t, 40 + i * 130, 1220, 0.8, i + 20, 0);
    });
    vignette(0.45);
    CAP_Y = 1080;
    return;
  }
  if (t < 50.73) { // Костя на крутящемся кресле
    camK(t, [[47.62, 1.0, 360, 620], [50.73, 1.15, 360, 580]], 2);
    envRally(t, 0.5);
    layer(1, () => {
      const roll = Math.sin(t * 2.6) * 50, wob = Math.sin(t * 7) * 0.06;
      ctx.save(); ctx.translate(roll, 0);
      rr(250, 880, 220, 30, 12); ol('#2a2a38', 5); line([360, 910, 360, 990], 10, '#555'); line([270, 1000, 450, 1000], 8, '#555'); [270, 360, 450].forEach(k => { ell(k, 1006, 10, 10); ol('#222', 3); });
      ctx.save(); ctx.translate(360, 880); ctx.rotate(wob); ctx.translate(-360, -880);
      kostya(t, 360, 690, { s: 0.85, seed: 2, mouth: talk(t, 47.67, 50.63, 'sad'), sweat: true, eyeBig: 1.2, raise: 0.8, hands: [[-150, -230 + Math.sin(t * 6) * 20], [150, -230 + Math.cos(t * 6) * 20]] });
      ctx.restore(); ctx.restore();
      for (let i = 0; i < 6; i++) cloneBack(t, 40 + i * 130, 1180 + (i % 2) * 40, 0.85, i + 30, i % 3 === 1 ? 1 : 0, i % 3 === 1 ? 'НЕТ!' : null);
    });
    vignette(0.5);
    return;
  }
  if (t < 54.6) { // голосование: лес рук и табло
    const cnt = Math.round(64 * seg(t, 51.9, 52.9));
    camK(t, [[50.73, 0.95, 360, 700], [54.6, 1.05, 360, 680]]);
    envRally(t, 0);
    layer(1, () => {
      rr(110, 150, 500, 230, 18); ol('#10182a', 7); glow(360, 265, 300, 'rgba(80,255,150,.25)');
      text('ЗА', 230, 215, 44, '#7dffb0', 'rgba(0,0,0,0)', 'center', 0.01); text(String(cnt), 230, 300, 96, '#7dffb0', '#0a2a1a', 'center', 8);
      text('ПРОТИВ', 490, 215, 40, '#ff7d7d', 'rgba(0,0,0,0)', 'center', 0.01); text(t > 53.6 ? '1' : '0', 490, 300, 96, '#ff7d7d', '#2a0a0a', 'center', 8);
      const up = seg(t, 51.0, 51.5);
      const L = [];
      for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const k = r / 3, s = lerp(0.3, 0.6, k); L.push([360 + (i - 3) * lerp(105, 175, k) + (r % 2) * 40, lerp(820, 1240, k), s, { seed: 0, mouth: 'smile', hands: [[-92, -20], [100, lerp(-20, -330, up)]] }]); }
      crowd(t, L);
    });
    vignette(0.4);
    CAP_Y = 520;
    return;
  }
  if (t < 55.62) { // «Это я…» — одинокая рука, резкий наезд
    camK(t, [[54.6, 1.0, 360, 640], [54.75, 2.0, 360, 520], [55.62, 2.1, 360, 520]]);
    layer(0, () => { fillAll('#140c18'); beam(360, -100, 0, 1400, 60, 500, 'rgba(255,240,200,.6)', 0.6); });
    layer(1, () => kostya(t, 360, 850, { s: 0.8, seed: 2, mouth: 'sad', droop: 0.6, eyeBig: 1.1, raise: 0.6, brow: -0.6, tear: (t - 54.6) % 1, hands: [[-92, -20], [100, -280]] }));
    vignette(0.7);
    CAP_Y = 1100;
    return;
  }

  // ===== СЦЕНА 6 · УВОЛЬНЕНИЕ 55.62–74.8 =====
  if (t < 59.4) { // 64 клона в белом офисе
    camK(t, [[55.62, 1.2, 360, 600], [59.4, 0.95, 360, 640]]);
    envOffice(t, { screen: '6 400 000', sub: '₽ В ДЕНЬ' });
    layer(0.7, () => officeRows(t, 40, true));
    layer(1, () => kostya(t, lerp(-120, 140, seg(t, 56.2, 58.2)), 1010, { s: 0.75, seed: 2, prop: 'pizza', walk: t * 9, walkAmp: t < 58.2 ? 1 : 0, mouth: 'grin', eyeX: 0.6 }));
    dayTag(t, 55.85, 'ДЕНЬ 7 · 64 КЛОНА', 400, '#1f6fff');
    vignette(0.3);
    return;
  }
  if (t < 62.0) { // кабинет: табличка и «Главный» с коробкой
    camK(t, [[59.4, 1.6, 360, 420], [60.2, 1.05, 360, 620], [62.0, 1.1, 360, 620]]);
    envOffice(t, {});
    layer(1, () => {
      rr(250, 240, 260, 820, 10); ol('#cfe8ff', 8); rr(470, 620, 20, 70, 8); ol('#9aa3b0', 4);
      rr(285, 330, 190, 80, 8); ol('#ffffff', 5); text('КОСТЯ', 380, 360, 34, INK, 'rgba(0,0,0,0)', 'center', 0.01);
      line([295, 360, 465, 360], 7, '#e03030'); text('КОСТЯ №37', 380, 395, 22, '#e03030', 'rgba(0,0,0,0)', 'center', 0.01);
      kostya(t, 520, 1000, { s: 0.95, flip: true, badge: 'РУКОВОДИТЕЛЬ', seed: 0, prop: 'box', mouth: talk(t, 59.48, 61.86, 'polite'), lid: 0.3, eyeX: -0.6, hands: [[-80, -40], [40, -80]] });
      kostya(t, 160, 1000, { s: 0.9, seed: 2, prop: 'pizza', mouth: t > 61 ? 'open' : 'o', eyeBig: 1.25, raise: 1, droop: seg(t, 60.5, 61.5) * 0.6, eyeX: 0.6 });
    });
    vignette(0.35);
    return;
  }
  if (t < 63.05) { // хлоп дверью. Тишина.
    const slam = 62.0;
    camK(t, [[62.0, 1.3, 360, 600], [63.05, 1.35, 360, 600]], t < 62.25 ? 18 * (1 - (t - slam) / 0.25) : 0);
    layer(0, () => { fillAll('#d8dde6'); rr(200, 180, 320, 900, 10); ol('#9fb4cc', 10); rr(480, 600, 22, 80, 8); ol('#666', 4); text('ТОЛЬКО ДЛЯ КЛОНОВ', 360, 300, 22, '#c8231a', 'rgba(0,0,0,0)', 'center', 0.01); });
    layer(1, () => {
      kostya(t, 360, 1080, { s: 0.85, seed: 2, prop: 'box', mouth: 'flat', droop: 1, eyeBig: 1.0, lid: 0.2, hands: [[-80, -60], [80, -60]] });
      if (t < 62.4) { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; line([360 + Math.cos(a) * 200, 600 + Math.sin(a) * 300, 360 + Math.cos(a) * 280, 600 + Math.sin(a) * 400], 8, INK); } }
    });
    if (t < 62.12) flash(t, 62.0, 0.12);
    grade('#3a4a7a', 0.25, 'multiply');
    vignette(0.6);
    return;
  }
  if (t < 70.3) { // закат, крыльцо, окна гаснут; финальный вопрос
    camK(t, [[63.05, 1.0, 360, 700], [67.4, 1.15, 360, 760], [70.3, 1.2, 360, 760]]);
    envSteps(t, seg(t, 63.3, 69.0));
    layer(1, () => {
      kostya(t, 360, 1010, { s: 0.75, sit: true, seed: 2, prop: 'box', mouth: 'sad', droop: 1, lid: 0.25, eyeY: 0.4, hands: [[-60, -50], [60, -50]] });
    });
    postWarm(0.6); vignette(0.5);
    if (t > 67.4) { const a = seg(t, 67.4, 67.7); ctx.save(); ctx.globalAlpha = a; plate('А ТЫ ХОТЕЛ БЫ', W / 2, 300, 48, '#ffffff', INK, -0.02, 1 + 0.2 * (1 - a)); plate('64 СВОИХ КЛОНА?', W / 2, 400, 54, '#ffd23a', INK, 0.02, 1 + 0.2 * (1 - a)); ctx.restore(); }
    CAP_Y = t > 67.4 ? 1150 : 1100;
    return;
  }
  // сцена после титров: клон №65
  camK(t, [[70.3, 1.25, 360, 800], [72.0, 1.3, 360, 790], [74.8, 1.4, 360, 790]]);
  envSteps(t, 1);
  layer(1, () => {
    const arrive = seg(t, 70.3, 70.7);
    kostya(t, lerp(900, 490, arrive), 1010, { s: 0.75, sit: arrive > 0.95, walk: t * 9, walkAmp: arrive < 0.95 ? 1 : 0, flip: true, seed: 6, badge: '№65', prop: 'pizza', mouth: talk(t, 70.46, 74.11, 'smile'), eyeX: -0.6, chew: t > 74.2, hands: [[-80, -40], [70, -160]] });
    kostya(t, 250, 1010, { s: 0.75, sit: true, seed: 2, prop: 'box', mouth: t > 72.5 ? 'o' : 'sad', droop: t > 73.5 ? 0.3 : 1, lid: t > 72.5 ? 0 : 0.25, eyeX: 0.8, eyeBig: t > 72.5 ? 1.2 : 1, raise: t > 72.5 ? 0.8 : 0, hands: [[-60, -50], [60, -50]] });
  });
  postWarm(0.6); vignette(0.5);
  CAP_Y = 1180;
}

// денежный дождь
function rainCash(t, n, seed) {
  for (let i = 0; i < n; i++) {
    const ph = (t * (0.35 + R(i * 3 + seed) * 0.3) + R(i + seed)) % 1;
    note(-40 + R(i * 7 + seed) * 800 + Math.sin(t * 2 + i) * 40, -150 + ph * 1500, 70 + R(i) * 30, Math.sin(t * 3 + i) * 0.9, [5000, 1000, 5000][i % 3]);
  }
}
