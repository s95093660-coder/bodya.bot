// Квартира Миши: бежевая стена, торшер слева, серый диван справа, фикус, часы, рамки, выключатель.
// Координаты комнаты: стена до WALLY, пол ниже. Камера — layer(1, …).
const WALLY = 1000, LAMPX = 110, SWX = 200, SWY = 640, SOFAX = 900;

// ---------- силуэты: рисуем fn() во внешний холст и заливаем одним цветом ----------
const SC = document.createElement('canvas'); SC.width = W; SC.height = H; const SCX = SC.getContext('2d');
const SC2 = document.createElement('canvas'); SC2.width = W; SC2.height = H; const SCX2 = SC2.getContext('2d');
function silh(fn, fill, o = {}) {
  const main = ctx, m = main.getTransform();
  SCX.setTransform(1, 0, 0, 1, 0, 0); SCX.clearRect(0, 0, W, H); SCX.setTransform(m); SCX.fillStyle = '#000'; SCX.strokeStyle = '#000'; SCX.globalAlpha = 1; SCX.filter = 'none';
  ctx = SCX; try { fn(); } finally { ctx = main; }
  SCX.setTransform(1, 0, 0, 1, 0, 0); SCX.globalCompositeOperation = 'source-in'; SCX.fillStyle = fill; SCX.fillRect(0, 0, W, H); SCX.globalCompositeOperation = 'source-over';
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0);
  const a = o.a === undefined ? 1 : o.a;
  if (o.ripple) { // рябь стены: горизонтальные полосы со сдвигом
    for (let y = 0; y < H; y += 6) { const dx = Math.sin(y * 0.035 + CAM.t * 14) * o.ripple + Math.sin(y * 0.11 - CAM.t * 9) * o.ripple * 0.4; main.globalAlpha = a; main.drawImage(SC, 0, y, W, 6, dx, y, W, 6); }
  } else {
    if (o.soft) { main.globalAlpha = a * 0.45; main.filter = `blur(${o.soft}px)`; main.drawImage(SC, 0, 0); main.filter = 'none'; }
    main.globalAlpha = a * (o.core === undefined ? 1 : o.core); if (o.blur) main.filter = `blur(${o.blur}px)`; main.drawImage(SC, 0, 0);
  }
  main.restore();
}
// точка из текущей системы координат → экран
function scr(x, y) { const p = ctx.getTransform().transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; }

// ---------- комната ----------
function drawWall(t, o = {}) {
  ctx.fillStyle = vgrad(-400, WALLY, [[0, '#e2cfb2'], [0.6, '#ead9bd'], [1, '#dcc4a0']]); ctx.fillRect(-900, -600, 2600, WALLY + 600);
  ctx.fillStyle = 'rgba(255,255,255,.10)'; for (let x = -900; x < 1700; x += 48) ctx.fillRect(x, -600, 14, WALLY + 600);
  // тёплое пятно света от торшера
  const lp = o.lamp === undefined ? 1 : o.lamp;
  if (lp > 0) { glow(LAMPX + (o.swing || 0) * 400, 470, 760, 'rgba(255,196,120,.42)', lp); glow(LAMPX, 470, 260, 'rgba(255,226,170,.5)', lp); }
  // плинтус
  ctx.fillStyle = '#f6ecdc'; ctx.fillRect(-900, WALLY - 16, 2600, 26); line([-900, WALLY - 16, 1700, WALLY - 16], 3, 'rgba(29,22,18,.5)'); line([-900, WALLY + 10, 1700, WALLY + 10], 4, INK);
}
function drawFloor(t, o = {}) {
  ctx.fillStyle = vgrad(WALLY, 1700, [[0, '#a8724a'], [0.4, '#b98455'], [1, '#c99566']]); ctx.fillRect(-900, WALLY + 10, 2600, 900);
  ctx.save(); ctx.globalAlpha = 0.35; for (let i = -16; i <= 30; i++) { const x0 = 360 + i * 60, x1 = 360 + i * 150; line([x0, WALLY + 10, x1, 1700], 2.5, '#6e4528'); } ctx.restore();
  for (let k = 0; k < 6; k++) { const y = WALLY + 10 + Math.pow(k / 6, 1.6) * 690; ctx.globalAlpha = 0.18; line([-900, y, 1700, y], 2, '#6e4528'); ctx.globalAlpha = 1; }
  // ковёр
  ell(420, 1175, 330, 66); ol('#8c6fbf', 5); ell(420, 1175, 280, 50); ctx.lineWidth = 6; ctx.strokeStyle = '#b9a0e8'; ctx.stroke(); ell(420, 1175, 220, 36); ctx.strokeStyle = '#6f56a0'; ctx.lineWidth = 4; ctx.stroke();
}
function drawWindow(t, o = {}) {
  const x = -460, y = 170, w = 250, h = 430;
  rr(x - 16, y - 16, w + 32, h + 32, 10); ol('#f6f1e8', 5);
  ctx.fillStyle = vgrad(y, y + h, [[0, '#0e1638'], [1, '#2a3a74']]); ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.5 * R(i * 7)})`; ctx.fillRect(x + R(i) * w, y + R(i * 3) * h * 0.6, 2.5, 2.5); }
  if (o.moon) { glow(x + 170, y + 110, 160, 'rgba(200,220,255,.7)', o.moon); ell(x + 170, y + 110, 36, 36); ctx.fillStyle = `rgba(240,246,255,${o.moon})`; ctx.fill(); }
  // дома за окном
  ctx.fillStyle = '#0a0f26'; for (let i = 0; i < 5; i++) { const bw = 40 + R(i * 5) * 30, bh = 80 + R(i * 9) * 140; ctx.fillRect(x + i * 52, y + h - bh, bw, bh); for (let j = 0; j < 6; j++) if (R(i * 13 + j) > 0.5) { ctx.fillStyle = '#ffd27a'; ctx.fillRect(x + i * 52 + 8 + (j % 2) * 16, y + h - bh + 14 + Math.floor(j / 2) * 26, 8, 10); ctx.fillStyle = '#0a0f26'; } }
  line([x + w / 2, y, x + w / 2, y + h], 8, '#f6f1e8'); line([x, y + h * 0.45, x + w, y + h * 0.45], 8, '#f6f1e8');
  rr(x - 16, y - 16, w + 32, h + 32, 10); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
  // шторы
  [[x - 70, -1], [x + w + 30, 1]].forEach(([cx, k]) => { ctx.beginPath(); ctx.moveTo(cx - 34, y - 40); ctx.lineTo(cx + 34, y - 40); ctx.quadraticCurveTo(cx + 20 + k * 10, y + h * 0.6, cx + 40, y + h + 120); ctx.lineTo(cx - 40, y + h + 120); ctx.quadraticCurveTo(cx - 20, y + h * 0.6, cx - 34, y - 40); ol('#7a5ab0'); });
  // гирлянда
  ctx.beginPath(); ctx.moveTo(x - 90, y - 30); for (let i = 0; i <= 20; i++) { const xx = x - 90 + i * (w + 180) / 20; ctx.lineTo(xx, y - 30 + Math.sin(i / 20 * Math.PI) * 50 + (i % 2) * 6); } ctx.lineWidth = 2; ctx.strokeStyle = '#3a3a3a'; ctx.stroke();
  const cols = ['#ff5a6a', '#ffd23a', '#5ad1ff', '#7dff8a'];
  for (let i = 0; i <= 20; i++) { const xx = x - 90 + i * (w + 180) / 20, yy = y - 22 + Math.sin(i / 20 * Math.PI) * 50 + (i % 2) * 6, on = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7); glow(xx, yy, 22, cols[i % 4], on * 0.7 * (o.lights === undefined ? 1 : o.lights)); ell(xx, yy, 5, 7); ctx.fillStyle = cols[i % 4]; ctx.fill(); }
}
function drawFicus(t, x, yb, s, dance = 0) {
  ctx.save(); ctx.translate(x, yb); ctx.scale(s, s);
  rr(-50, -90, 100, 90, 14); ol('#c9673f');
  for (let i = 0; i < 13; i++) {
    const a = -Math.PI / 2 + (R(i * 5) - 0.5) * 2.2 + Math.sin(t * 6 + i) * 0.12 * dance, len = 120 + R(i * 3) * 140;
    const bx = Math.cos(a) * len * 0.55, by = -90 + Math.sin(a) * len * 0.55;
    line([0, -90, bx, by], 6, '#5b3a22');
    ctx.save(); ctx.translate(bx + Math.cos(a) * 30, by + Math.sin(a) * 30); ctx.rotate(a + Math.PI / 2 + Math.sin(t * 5 + i) * 0.2 * dance);
    ell(0, 0, 22, 40); ol(i % 3 ? '#3f9a54' : '#57b86a', 4); line([0, -34, 0, 34], 2, '#2b6b3a'); ctx.restore();
  }
  ctx.restore();
}
function drawLamp(t, o = {}) {
  const sw = o.swing || 0, lp = o.lamp === undefined ? 1 : o.lamp;
  ctx.save(); ctx.translate(LAMPX, 1080); ctx.rotate(sw);
  ell(0, 0, 60, 14); ol('#2a2a30', 5);
  line([0, 0, 0, -560], 14, INK); line([0, 0, 0, -560], 7, '#3a3a44');
  ctx.beginPath(); ctx.moveTo(-50, -660); ctx.lineTo(50, -660); ctx.lineTo(86, -560); ctx.lineTo(-86, -560); ctx.closePath(); ol(lp > 0.3 ? '#ffe7b0' : '#cdbb94');
  if (lp > 0) { glow(0, -570, 120, 'rgba(255,230,160,.9)', lp); beam(0, -556, 0, 380, 150, 380, 'rgba(255,220,150,.35)', 0.5 * lp); }
  ctx.restore();
}
function drawFrames(t) {
  rr(210, 280, 120, 96, 6); ol('#3b2a22', 5); ctx.fillStyle = '#9fd7ff'; ctx.fillRect(220, 290, 100, 76); ctx.fillStyle = '#ffe27a'; ell(300, 304, 10, 10); ctx.fill();
  ctx.fillStyle = '#e9c27a'; ctx.fillRect(220, 350, 100, 16);
  ctx.save(); ctx.translate(262, 334); ctx.scale(0.13, 0.13); mishaHead(t, { mouth: 'grin', noBlink: true }); ctx.restore(); // фото без тени
  rr(352, 250, 84, 108, 6); ol('#3b2a22', 5); ctx.fillStyle = '#ffd1dc'; ctx.fillRect(362, 260, 64, 88);
  ctx.save(); ctx.translate(394, 296); ctx.scale(0.5, 0.5); cat(t, 0, 70, 0.6); ctx.restore();
}
function drawClock(t, o = {}) {
  const cx = 640, cy = 200, r = 46;
  // тень часов: стрелки идут назад
  ctx.save(); ctx.globalAlpha = 0.3 * (o.lamp === undefined ? 1 : o.lamp); ell(cx + 34, cy + 20, r, r); ctx.fillStyle = '#2b2233'; ctx.fill();
  const back = -t * 1.2; line([cx + 34, cy + 20, cx + 34 + Math.sin(back) * 34, cy + 20 - Math.cos(back) * 34], 6, '#2b2233'); ctx.restore();
  ell(cx, cy, r, r); ol('#fffaf0', 6);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; line([cx + Math.sin(a) * 34, cy - Math.cos(a) * 34, cx + Math.sin(a) * 40, cy - Math.cos(a) * 40], 3, INK); }
  const m = t * 0.4; line([cx, cy, cx + Math.sin(m) * 32, cy - Math.cos(m) * 32], 4, INK); line([cx, cy, cx + Math.sin(m / 12 + 2) * 20, cy - Math.cos(m / 12 + 2) * 20], 6, INK);
}
function drawSwitch(t, off = 0) {
  rr(SWX - 22, SWY - 34, 44, 68, 8); ol('#fbf6ee', 4); rr(SWX - 9, SWY - 18, 18, 36, 4); ol('#e9e2d4', 3);
  line([SWX - 6, SWY + (off ? 8 : -8), SWX + 6, SWY + (off ? 8 : -8)], 6, '#bcb2a0');
}
function drawSofa(t, x = SOFAX, yb = 1110, w = 440, o = {}) {
  const h = w * 0.42;
  rr(x - w * 0.47, yb - h * 1.05, w * 0.94, h * 0.62, 26); ol('#8d95a3');
  rr(x - w * 0.5, yb - h * 0.5, w, h * 0.42, 20); ol('#7c8492');
  for (let i = 0; i < 2; i++) { rr(x - w * 0.4 + i * w * 0.4, yb - h * 0.62, w * 0.4, h * 0.2, 14); ol('#9aa2b0', 4); }
  [-1, 1].forEach(k => { rr(x + k * w * 0.47 - 34, yb - h * 0.82, 68, h * 0.74, 24); ol('#737b89'); });
  [-0.32, 0.32].forEach(k => { ctx.beginPath(); ctx.moveTo(x + k * w - 8, yb - h * 0.08); ctx.lineTo(x + k * w + 8, yb - h * 0.08); ctx.lineTo(x + k * w + 6, yb + 6); ctx.lineTo(x + k * w - 6, yb + 6); ctx.closePath(); ol('#5b3a22', 3); });
  // клетчатый плед на подлокотнике
  if (!o.noThrow) { ctx.save(); ctx.translate(x + w * 0.36, yb - h * 0.86); ctx.rotate(0.08); rr(-46, 0, 92, h * 0.7, 10); ol('#d0504a', 4); ctx.save(); rr(-46, 0, 92, h * 0.7, 10); ctx.clip(); ctx.globalAlpha = 0.35; for (let i = -3; i < 6; i++) { ctx.fillStyle = '#fff'; ctx.fillRect(-46 + i * 22, 0, 6, h); ctx.fillRect(-46, i * 22, 92, 6); } ctx.restore(); ctx.restore(); }
  // подушка
  ctx.save(); ctx.translate(x - w * 0.3, yb - h * 0.82); ctx.rotate(-0.15); rr(-40, -34, 80, 68, 18); ol('#e6b42e', 4); ctx.restore();
}
function drawTable(t, x, yb, o = {}) {
  rr(x - 150, yb - 70, 300, 22, 8); ol('#a36a3a'); [-120, 120].forEach(k => { rr(x + k - 8, yb - 50, 16, 52, 4); ol('#7a4a26', 4); });
  // чипсы
  if (!o.noChips) { ell(x - 70, yb - 76, 48, 14); ol('#f4f1ea', 4); for (let i = 0; i < 7; i++) { ell(x - 100 + i * 10, yb - 86 - (i % 2) * 6, 12, 7, i); ol('#ffcf4a', 2.5); } }
  // какао
  if (!o.noMug) { rr(x + 20, yb - 118, 40, 48, 8); ol('#4ac0b0', 4); ctx.beginPath(); ctx.arc(x + 62, yb - 96, 12, -1.2, 1.2); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); if (!o.noSteam) for (let i = 0; i < 2; i++) { ctx.globalAlpha = 0.4; line([x + 32 + i * 14, yb - 126, x + 28 + i * 14 + Math.sin(t * 3 + i) * 6, yb - 150, x + 34 + i * 14, yb - 172], 3, '#fff'); ctx.globalAlpha = 1; } }
  // пульт
  if (!o.noRemote) { ctx.save(); ctx.translate(x + 100, yb - 74); ctx.rotate(0.2); rr(-26, -7, 52, 14, 5); ol('#2a2a30', 3); ell(-14, 0, 3, 3); ctx.fillStyle = '#ff4a4a'; ctx.fill(); ctx.restore(); }
}
// тень фикуса на стене (лампа справа от фикуса → тень влево)
function ficusShadow(t, dance, a) {
  silh(() => drawFicus(t * (1 + dance), -300, WALLY - 6, 1.35, 0.3 + dance * 2.2), '#2b2233', { a: a * 0.5, soft: 8 });
}
function drawRoom(t, o = {}) {
  drawWall(t, o);
  drawWindow(t, o);
  if ((o.lamp ?? 1) > 0.05) ficusShadow(t, o.ficusDance || 0, o.lamp ?? 1);
  drawFrames(t); drawClock(t, o); drawSwitch(t, o.switchOff);
  if (o.mark) silh(() => o.markFn(), 'rgba(255,248,232,1)', { a: o.mark * 0.5, soft: 6 });
}
function lightOverlay(o = {}) {
  const dark = o.dark || 0;
  if (dark > 0) { ctx.fillStyle = `rgba(4,3,10,${dark})`; ctx.fillRect(0, 0, W, H); }
  if (o.moon) { grade('rgba(40,60,140,1)', 0.6 * o.moon, 'multiply'); }
}
