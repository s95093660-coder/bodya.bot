// «Я умер, но мой дом меня не узнаёт» — сцены, персонажи, логика кадров
const L = window.LIB, TL = window.TIMELINE, ENV = window.ENV;
const { X, C, P, poly, ell, rr, line, fs, st, arm, fist, cl, lerp, ease, rnd, INK } = L;
const W = 1080, H = 1920;
const easeOut = t => { t = cl(t); return 1 - (1 - t) * (1 - t); };
const back = t => { t = cl(t); const s = 1.9; return 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2); };

// ---------- время/речь ----------
function shotAt(T) { for (const s of TL.shots) if (T >= s.t0 && T < s.t1) return s; return TL.shots[TL.shots.length - 1]; }
function speak(who, T) {
  let v = 0;
  for (const l of TL.lines) if (l.who === who && T >= l.t0 - 0.02 && T <= l.t1 + 0.02) {
    const e = ENV[l.id] || []; const i = Math.floor((T - l.t0) * 60); if (i >= 0 && i < e.length) v = Math.max(v, e[i]);
  }
  return cl(v * 1.3);
}
function talking(who, T) { return TL.lines.some(l => l.who === who && T >= l.t0 && T <= l.t1); }
function lineT(id) { return TL.lines.find(l => l.id === id) || { t0: 0, t1: 0 }; }
function lineAt(T) { for (const l of TL.lines) if (T >= l.t0 - 0.05 && T <= l.t1 + 0.2) return l; return null; }
function blinkAt(T, seed) { let t = 0.7 + seed * 0.9, k = 0; while (t < T + 1) { if (T >= t && T < t + 0.13) return 1; k++; t += 2.3 + ((Math.sin(k * 12.9 + seed * 7) + 1) * 0.9); } return 0; }
const mouthFrom = v => v < 0.12 ? 0 : 0.15 + v * 0.85;

// ---------- палитра квартиры ----------
const Q = {
  mint: '#bfe6da', mintD: '#6fb7a3', mintL: '#dff3ec', tileA: '#e8d5b0', tileB: '#c9a982',
  door: '#8a4b2f', doorD: '#5a3220', doorL: '#a5603d', brass: '#e0b448',
  paper: '#7a2e3a', paperL: '#8f3c49', paperD: '#5e2029', wood: '#b9824f', woodD: '#8d5c33', woodL: '#cf9862',
  sofa: '#3f8a5a', sofaD: '#2c6842', sofaL: '#58a873', gra: '#2e3338', graL: '#454c53',
  blue: '#55c8ff', red: '#ff4b4b', green: '#45e08a', frost: '#d9f3ff',
};
const SUBCOL = { G: '#ffffff', D: '#8fe3ff', A: '#ffd84a' };

// ---------- мелочи ----------
function txt(s, x, y, size, fill = '#fff', stroke = '#000', sw = 10, align = 'center', font = 'Subs') {
  X.font = `800 ${size}px ${font}`; X.textAlign = align; X.lineJoin = 'round';
  if (sw) { X.lineWidth = sw; X.strokeStyle = stroke; X.strokeText(s, x, y); }
  X.fillStyle = fill; X.fillText(s, x, y); X.textAlign = 'left';
}
function confetti(cx, cy, t, n = 40, spread = 700, seed = 1) {
  if (t < 0 || t > 2.2) return;
  const cols = ['#ff4d6d', '#ffd84a', '#45e08a', '#55c8ff', '#b77cff', '#ff9f43'];
  for (let i = 0; i < n; i++) {
    const a = rnd(i * 3 + seed) * Math.PI * 2, v = 0.4 + rnd(i * 7 + seed) * 0.8;
    const x = cx + Math.cos(a) * v * spread * easeOut(t / 0.6), y = cy + Math.sin(a) * v * spread * 0.7 * easeOut(t / 0.6) + t * t * 260;
    X.save(); X.translate(x, y); X.rotate(t * 8 + i); X.globalAlpha = cl(2.2 - t); X.fillStyle = cols[i % cols.length]; X.fillRect(-12, -6, 24, 12); X.restore();
  }
  X.globalAlpha = 1;
}
function burst(x, y, r, word, t, col = '#ffd84a') {
  if (t < 0 || t > 0.9) return;
  const k = back(t / 0.18), a = cl((0.9 - t) / 0.2);
  X.save(); X.globalAlpha = a; X.translate(x, y); X.scale(k, k); X.rotate(-0.12);
  X.beginPath(); for (let i = 0; i < 24; i++) { const rr2 = i % 2 ? r * 0.62 : r; const an = i / 24 * Math.PI * 2; X.lineTo(Math.cos(an) * rr2 * 1.25, Math.sin(an) * rr2 * 0.8); } X.closePath();
  fs(col, 7); txt(word, 0, r * 0.18, r * 0.5, '#fff', INK, 12);
  X.restore(); X.globalAlpha = 1;
}
function ripple(x, y, t, sx = 1, sy = 1, col = 'rgba(160,225,255,') {
  for (let k = 0; k < 3; k++) { const tt = t - k * 0.12; if (tt < 0 || tt > 0.7) continue; const r = 30 + tt * 260; X.beginPath(); X.ellipse(x, y, r * sx, r * sy, 0, 0, 7); X.lineWidth = 8 * (1 - tt / 0.7); X.strokeStyle = col + (0.9 * (1 - tt / 0.7)) + ')'; X.stroke(); }
}
function dust(x, y, t, n = 7) {
  for (let i = 0; i < n; i++) { const a = rnd(i + 3) * 6.28, d = t * (120 + rnd(i) * 160); const r = 26 + rnd(i + 9) * 22; ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.6, r * (1 - t * 0.4), r * 0.8 * (1 - t * 0.4)); X.globalAlpha = cl(1 - t); fs('#b9b3a6', 4, '#7c766b'); X.globalAlpha = 1; }
}

// ---------- призрачный Гоша ----------
const GC = document.createElement('canvas'); GC.width = W; GC.height = H; const gx = GC.getContext('2d');
const BK = document.createElement('canvas'); BK.width = W; BK.height = H; const bx = BK.getContext('2d');
// s — параметры gosha(); o: {rot, stx, sty, piv, clip(fn), frost, noTail, alpha}
function ghost(s, T, o = {}) {
  const m = X.getTransform();
  bx.clearRect(0, 0, W, H); bx.drawImage(C, 0, 0);
  X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, W, H); X.restore();
  X.save();
  if (o.clip) { o.clip(); X.clip(); }
  const piv = (o.piv ?? 420) * s.sc;
  X.translate(s.x, s.y + piv); X.rotate(o.rot || 0); X.scale(o.stx || 1, o.sty || 1); X.translate(0, -piv);
  const g = { ...s, x: 0, y: 0 };
  L.gosha(g, T);
  if (o.frost) {
    X.save(); X.scale(s.sc, s.sc); X.translate(0, -(s.rise || 0) * 330 + 30 + (s.headY || 0));
    // иней на волосах и сосулька на носу
    X.globalAlpha = o.frost;
    for (const [hx, hy] of [[-62, -190], [0, -200], [64, -188], [-112, -150], [116, -150], [-128, -88], [130, -84]]) { ell(hx, hy + 14, 20, 14); fs('#ffffff', 3); }
    poly([[6, 40], [22, 40], [14, 40 + 60 * o.frost]]); fs('#e8f8ff', 3);
    X.globalAlpha = 1; X.restore();
  }
  // ноги растворяются
  X.save(); X.scale(s.sc, s.sc); X.translate(0, -(s.rise || 0) * 330);
  X.globalCompositeOperation = 'destination-out';
  const fg = X.createLinearGradient(0, 610, 0, 800); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,1)');
  X.fillStyle = fg; X.fillRect(-400, 600, 800, 900);
  X.restore();
  // хвост-дымка вместо ног
  if (!o.noTail) {
    X.globalCompositeOperation = 'source-over';
    X.save(); X.scale(s.sc, s.sc); X.translate(0, -(s.rise || 0) * 330);
    const sw = Math.sin(T * 3) * 50;
    X.beginPath(); X.moveTo(-120, 600); X.bezierCurveTo(-140, 820, -60 + sw, 900, sw * 1.6, 1080); X.bezierCurveTo(60 + sw, 930, 150, 820, 120, 600); X.closePath();
    const gr = X.createLinearGradient(0, 600, 0, 1080); gr.addColorStop(0, 'rgba(205,238,255,0.8)'); gr.addColorStop(1, 'rgba(200,236,255,0)');
    X.fillStyle = gr; X.fill();
    X.restore();
  }
  X.restore();
  // голубой оттенок
  X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'source-atop';
  X.fillStyle = o.frost ? `rgba(150,215,255,${0.22 + 0.25 * o.frost})` : 'rgba(150,215,255,0.22)'; X.fillRect(0, 0, W, H); X.restore();
  gx.clearRect(0, 0, W, H); gx.drawImage(C, 0, 0);
  X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, W, H); X.drawImage(BK, 0, 0);
  X.shadowColor = 'rgba(110,205,255,0.95)'; X.shadowBlur = 38; X.globalAlpha = o.alpha ?? 0.9; X.drawImage(GC, 0, 0);
  X.restore();
  X.setTransform(m);
}

// ---------- Домик (колонка) ----------
function speaker(x, y, sc, ring, amp, T) {
  X.save(); X.translate(x, y); X.scale(sc, sc);
  rr(-70, -100, 140, 200, 30); fs(Q.gra, 6);
  X.fillStyle = Q.graL; for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) { ell(-44 + c * 22 + (r % 2) * 11, -50 + r * 22, 4, 4); X.fill(); }
  X.save(); X.shadowColor = ring; X.shadowBlur = 25 + amp * 50;
  ell(0, -100, 70, 18); X.fillStyle = '#1b1f23'; X.fill(); X.lineWidth = 9 + amp * 6; X.strokeStyle = ring; X.stroke();
  X.restore(); ell(0, -100, 70, 18); st(INK, 4);
  X.restore();
}
// ---------- Артём ----------
function artem(s, T) {
  X.save(); X.translate(s.x, s.y); X.scale(s.sc, s.sc);
  const skin = '#f3c9a8', skinD = '#dca883', beard = '#c8642a', beardD = '#9c4a1c', jacket = '#6b7a3a', jacketD = '#55622c';
  // ноги
  for (const sx of [-1, 1]) { poly([[sx * 12, 680], [sx * 128, 680], [sx * 120, 960], [sx * 22, 960]]); fs('#3d5a80', 6); rr(sx * 70 - 62, 950, 124, 58, 26); fs('#f4f4f4', 6); line(sx * 70 - 50, 990, sx * 70 + 50, 990, '#c9c9c9', 4); }
  // туловище-куртка
  X.beginPath(); X.moveTo(-165, 250); X.quadraticCurveTo(-170, 200, -100, 195); X.lineTo(100, 195); X.quadraticCurveTo(170, 200, 165, 250); X.lineTo(150, 720); X.lineTo(-150, 720); X.closePath(); fs(jacket, 6);
  line(0, 220, 0, 715, INK, 4); line(8, 230, 8, 700, '#c7c7c7', 3);
  rr(-130, 520, 80, 20, 6); fs(jacketD, 4); rr(50, 520, 80, 20, 6); fs(jacketD, 4);
  // капюшон-ворот
  X.beginPath(); X.moveTo(-95, 195); X.quadraticCurveTo(0, 290, 95, 195); X.quadraticCurveTo(0, 240, -95, 195); fs('#9aa0a6', 5);
  // левая рука вниз
  const sw = Math.sin(T * 1.4) * 8;
  arm(-158, 270, -190, 470, -175 + sw, 640, 50, jacket); ell(-175 + sw, 665, 28, 30); fs(skin, 5);
  // правая рука с кофе
  const pose = s.cup || 'hold', k = s.cupK ?? 1;
  let hx = 120, hy = 470, ex = 210, ey = 430;
  if (pose === 'sip') { hx = lerp(120, 70, k); hy = lerp(470, 120, k); ex = lerp(210, 230, k); ey = lerp(430, 330, k); }
  if (pose === 'toast') { hx = lerp(120, 230, k); hy = lerp(470, 60, k); ex = lerp(210, 260, k); ey = lerp(430, 300, k); }
  arm(158, 270, ex, ey, hx + 20, hy + 20, 50, jacket);
  // голова
  X.save(); X.translate(s.headX || 0, 30); X.rotate(s.headTilt || 0);
  for (const sx of [-1, 1]) { ell(sx * 92, 15, 20, 30); fs(skin, 5); ell(sx * 104, 28, 10, 12); fs('#ffffff', 4); rr(sx * 104 - 4, 34, 8, 34, 4); fs('#ffffff', 3); }
  X.beginPath(); X.moveTo(-86, -80); X.lineTo(86, -80); X.lineTo(88, 30); X.quadraticCurveTo(80, 110, 0, 128); X.quadraticCurveTo(-80, 110, -88, 30); X.closePath(); fs(skin, 5);
  // борода
  X.beginPath(); X.moveTo(-88, 10); X.quadraticCurveTo(-92, 150, 0, 175); X.quadraticCurveTo(92, 150, 88, 10); X.quadraticCurveTo(60, 60, 30, 52); X.quadraticCurveTo(0, 44, -30, 52); X.quadraticCurveTo(-60, 60, -88, 10); X.closePath(); fs(beard, 5);
  for (let i = 0; i < 9; i++) { const bx2 = -60 + i * 15; line(bx2, 100 + rnd(i) * 30, bx2 + 4, 130 + rnd(i + 3) * 25, beardD, 3); }
  // рот
  const m = s.mouth || 0;
  ell(0, 92, 24 + m * 4, 5 + m * 18); fs('#5b1219', 4);
  // усы
  X.beginPath(); X.moveTo(-46, 78); X.quadraticCurveTo(-20, 56, 0, 70); X.quadraticCurveTo(20, 56, 46, 78); X.quadraticCurveTo(20, 74, 0, 80); X.quadraticCurveTo(-20, 74, -46, 78); fs(beard, 4);
  // нос
  X.beginPath(); X.moveTo(-4, -4); X.quadraticCurveTo(22, 40, 6, 50); X.quadraticCurveTo(-8, 52, -14, 44); st(INK, 4.5);
  // глаза — спокойные
  [[-40, -12], [40, -12]].forEach(([ex2, ey2]) => {
    ell(ex2, ey2, 22, 16); fs('#fffdf4', 4);
    const lid = s.blink ? 1 : (s.lid ?? 0.4);
    X.save(); ell(ex2, ey2, 22, 16); X.clip(); ell(ex2 + (s.lookX || 0) * 9, ey2 + 2 + (s.lookY || 0) * 5, 8, 8); X.fillStyle = '#2b1a10'; X.fill();
    X.fillStyle = skin; X.fillRect(ex2 - 26, ey2 - 20, 52, lid * 36); X.restore();
    line(ex2 - 22, ey2 - 16 + lid * 32, ex2 + 22, ey2 - 16 + lid * 32, INK, 4.5);
    X.beginPath(); X.moveTo(ex2 - 24, ey2 - 30 - (s.brow || 0) * 10); X.quadraticCurveTo(ex2, ey2 - 40 - (s.brow || 0) * 10, ex2 + 24, ey2 - 30 - (s.brow || 0) * 10); st(beard, 8);
  });
  // шапка
  X.beginPath(); X.moveTo(-100, -40); X.quadraticCurveTo(-108, -210, 0, -215); X.quadraticCurveTo(108, -210, 100, -40); X.closePath(); fs('#f2c230', 6);
  for (let i = -3; i <= 3; i++) line(i * 26, -195 + Math.abs(i) * 4, i * 28, -80, '#d4a51e', 4);
  rr(-106, -95, 212, 60, 18); fs('#e9b51f', 6);
  for (let i = -4; i <= 4; i++) line(i * 22, -88, i * 22, -42, '#c99a14', 3.5);
  X.restore();
  // стакан кофе
  X.save(); X.translate(hx, hy);
  poly([[-36, -70], [36, -70], [28, 40], [-28, 40]]); fs('#ffffff', 5);
  poly([[-33, -30], [33, -30], [30, 8], [-30, 8]]); fs('#9b6a3f', 4);
  rr(-42, -88, 84, 22, 8); fs('#3a2a22', 5);
  if (s.steam !== 0) for (let i = 0; i < 3; i++) { X.beginPath(); const sx2 = -16 + i * 16; X.moveTo(sx2, -96); X.bezierCurveTo(sx2 + 14 * Math.sin(T * 3 + i), -130, sx2 - 14, -150, sx2 + 6 * Math.sin(T * 2 + i), -180); X.lineWidth = 6; X.strokeStyle = 'rgba(255,255,255,0.55)'; X.stroke(); }
  X.restore();
  ell(hx + 34, hy, 26, 30); fs(skin, 5);
  X.restore();
}

// ---------- робот-пылесос ----------
function vacuum(x, y, sc, T, o = {}) {
  X.save(); X.translate(x, y); X.scale(sc * (o.bx || 1), sc * (o.by || 1)); X.rotate(o.rot || 0);
  rr(-150, -70, 300, 70, 30); fs('#eef1f3', 6);
  rr(-150, -18, 300, 18, 8); fs('#9aa4ab', 5);
  ell(0, -70, 120, 22); fs('#d7dde1', 5);
  ell(60, -40, 16, 12); X.save(); X.shadowColor = o.led || Q.blue; X.shadowBlur = 20; X.fillStyle = o.led || Q.blue; X.fill(); X.restore(); st(INK, 4);
  // глаза-сенсор
  rr(-90, -52, 70, 20, 10); fs('#1b1f23', 4);
  ell(-70 + Math.sin(T * 4) * 8, -42, 5, 5); X.fillStyle = o.led || Q.blue; X.fill(); ell(-40 + Math.sin(T * 4) * 8, -42, 5, 5); X.fill();
  // щётки
  for (const sx of [-1, 1]) { X.save(); X.translate(sx * 125, 2); X.rotate(T * 20 * sx); for (let i = 0; i < 3; i++) { X.rotate(2.09); line(0, 0, 32, 0, '#555', 4); } X.restore(); }
  X.restore();
}

// ---------- ЛЕСТНИЧНАЯ ПЛОЩАДКА ----------
function landing(T, o = {}) {
  X.fillStyle = Q.mint; X.fillRect(-300, 0, 1700, 1500);
  X.fillStyle = Q.mintD; X.fillRect(-300, 1000, 1700, 500); line(-300, 1000, 1400, 1000, INK, 5);
  X.fillStyle = Q.mintL; X.fillRect(-300, 0, 1700, 110); line(-300, 110, 1400, 110, INK, 5);
  // трещинки
  X.beginPath(); X.moveTo(120, 300); X.lineTo(150, 360); X.lineTo(130, 420); X.lineTo(160, 470); st('#8fc4b4', 4);
  X.beginPath(); X.moveTo(930, 1060); X.lineTo(960, 1120); X.lineTo(945, 1170); st('#4f9483', 4);
  // правая боковая стена (в неё ныряет Гоша)
  poly([[990, 110], [1400, 0], [1400, 1600], [990, 1500]]); fs('#a6d6c8', 5);
  poly([[990, 1000], [1400, 1040], [1400, 1600], [990, 1500]]); fs('#5ea592', 5);
  // плитка
  for (let r = 0; r < 10; r++) for (let c = -6; c < 22; c++) { X.fillStyle = (r + c) % 2 ? Q.tileA : Q.tileB; X.fillRect(c * 90 - (r % 2) * 45, 1500 + r * 60, 90, 60); }
  line(-300, 1500, 1400, 1500, INK, 6);
  // лестница слева
  for (let i = 0; i < 9; i++) { const x0 = 300 - i * 95, y0 = 1500 - i * 85; rr(x0 - 700, y0 - 85, 700, 85, 0); fs(i % 2 ? '#d9c7a4' : '#cdb994', 5); rr(x0 - 700, y0 - 85, 700, 14, 0); fs('#b59f78', 0); }
  // перила
  X.beginPath(); X.moveTo(330, 1200); X.lineTo(-480, 470); st(INK, 26); X.beginPath(); X.moveTo(330, 1200); X.lineTo(-480, 470); st('#7a4524', 16);
  for (let i = 0; i < 8; i++) { const x0 = 300 - i * 95; line(x0 - 20, 1500 - i * 85 - 85, x0 - 20, 1200 - i * 95 * 0.9 + 10, '#3a3a3a', 6); }
  // дверь 47
  const dx = 400, dw = 360, dy = 520, dh = 980, op = o.doorOpen || 0;
  rr(dx - 30, dy - 30, dw + 60, dh + 30, 6); fs(Q.doorD, 6);
  X.fillStyle = '#20130c'; X.fillRect(dx, dy, dw, dh);
  if (o.inside) o.inside(dx, dy, dw, dh);
  const ow = dw * (1 - op * 0.82);
  rr(dx, dy, ow, dh, 4); fs(Q.door, 6);
  if (op < 0.4) {
    X.save(); rr(dx, dy, ow, dh, 4); X.clip();
    for (let i = -2; i < 12; i++) { line(dx + i * 80, dy, dx + i * 80 + 700, dy + 700 * 1.4, Q.doorD, 3); line(dx + dw - i * 80, dy, dx + dw - i * 80 - 700, dy + 700 * 1.4, Q.doorD, 3); }
    for (let r = 0; r < 12; r++) for (let c = 0; c < 6; c++) { ell(dx + c * 80 - (r % 2) * 40 + 20, dy + r * 86 + 20, 6, 6); X.fillStyle = Q.brass; X.fill(); }
    X.restore();
    ell(dx + dw / 2, dy + 130, 70, 44); fs(Q.brass, 5); txt('47', dx + dw / 2, dy + 150, 56, INK, null, 0);
    ell(dx + dw / 2, dy + 260, 12, 12); fs('#cfd6da', 4);
    rr(dx + dw - 70, dy + 500, 46, 18, 8); fs(Q.brass, 5);
  }
  rr(dx, dy, ow, dh, 4); st(INK, 6);
  // коврик
  rr(dx - 10, 1520, dw + 20, 90, 14); fs('#7a5a3c', 5); txt('ДОБРО ПОЖАЛОВАТЬ', dx + dw / 2, 1580, 34, '#e9d3a7', null, 0);
  // замок-панель
  lockPanel(860, 1000, 1, o.ring || Q.blue, o.amp || 0);
  // лампа с датчиком движения
  const on = o.lamp ?? 1;
  if (on > 0) { X.save(); X.globalAlpha = 0.35 * on; const g = X.createRadialGradient(540, 150, 20, 540, 600, 900); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(1, 'rgba(255,250,210,0)'); X.fillStyle = g; poly([[470, 160], [610, 160], [1100, 1600], [-20, 1600]]); X.fill(); X.restore(); }
  X.beginPath(); X.arc(540, 110, 80, 0, Math.PI); fs(on > 0 ? '#fffbe0' : '#8a8f8c', 6);
  ell(540, 205, 12, 8); X.fillStyle = on > 0 ? '#ff4b4b' : '#4a2a2a'; X.fill();
}
function lockPanel(x, y, sc, ring, amp) {
  X.save(); X.translate(x, y); X.scale(sc, sc);
  rr(-66, -140, 132, 280, 24); fs('#23272b', 6);
  ell(0, -100, 22, 22); fs('#0c0f12', 4); ell(-6, -106, 6, 6); X.fillStyle = '#5b87a6'; X.fill();
  rr(-46, -66, 92, 56, 8); fs('#0e2730', 4);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { ell(-30 + c * 30, 10 + r * 24, 9, 9); X.fillStyle = '#4b535a'; X.fill(); }
  X.save(); X.shadowColor = ring; X.shadowBlur = 20 + amp * 40; ell(0, 118, 22, 8); X.lineWidth = 7 + amp * 4; X.strokeStyle = ring; X.stroke(); X.restore();
  X.restore();
}

// ---------- КВАРТИРА ----------
function room(T, o = {}) {
  // обои с ромбами
  X.fillStyle = Q.paper; X.fillRect(-300, 0, 3000, 1480);
  X.fillStyle = Q.paperL;
  for (let r = 0; r < 16; r++) for (let c = 0; c < 30; c++) { const x = c * 100 + (r % 2) * 50 - 200, y = r * 100; poly([[x, y - 26], [x + 16, y], [x, y + 26], [x - 16, y]]); X.fill(); }
  // плинтус и пол
  X.fillStyle = Q.wood; X.fillRect(-300, 1480, 3000, 600);
  for (let y = 1520, k = 0; y < 2100; y += 60 + k * 8, k++) line(-300, y, 2700, y, Q.woodD, 3);
  rr(-300, 1460, 3000, 26, 0); fs('#f0e6d2', 5);
  // левая боковая стена
  poly([[-300, -100], [130, 60], [130, 1520], [-300, 1700]]); fs(Q.paperD, 5);
  // полка с Домиком и фото
  rr(200, 940, 300, 26, 4); fs(Q.woodD, 5);
  rr(250, 400, 180, 230, 6); fs('#d9b25c', 6); rr(272, 422, 136, 186, 4); fs('#cde3f0', 4);
  X.save(); X.beginPath(); X.rect(272, 422, 136, 186); X.clip(); L.gosha({ x: 340, y: 520, sc: 0.32, lid: 0.3, smile: 1, mouth: 0, arms: 'custom' }, 0); X.restore();
  // термостат
  rr(520, 840, 110, 140, 18); fs('#f3f5f6', 5); rr(536, 860, 78, 54, 8); fs(o.thermoCold ? '#bfe9ff' : '#1d3a46', 4);
  txt(o.thermoCold ? '+4°' : '+22°', 575, 900, 34, o.thermoCold ? '#0a5c86' : '#9ff0ff', null, 0);
  ell(575, 945, 14, 14); fs('#d0d5d8', 4);
  // окно
  windowW(T, 650, 330, 350, 620, o.win || 0);
  // диван
  rr(590, 1180, 540, 120, 40); fs(Q.sofaD, 6);
  rr(570, 1260, 580, 220, 40); fs(Q.sofa, 6);
  rr(600, 1240, 250, 90, 30); fs(Q.sofaL, 5); rr(870, 1240, 250, 90, 30); fs(Q.sofaL, 5);
  rr(540, 1220, 80, 260, 36); fs(Q.sofa, 6); rr(1100, 1220, 80, 260, 36); fs(Q.sofa, 6);
  if (o.afterSofa) o.afterSofa();
  // торшер
  line(1200, 700, 1200, 1470, INK, 14); line(1200, 700, 1200, 1470, '#c9a56b', 7); ell(1200, 1470, 50, 12); fs('#8a6a3a', 5);
  poly([[1140, 560], [1260, 560], [1300, 720], [1100, 720]]); fs(o.dark ? '#c8b896' : '#fff0c0', 6);
  // ТВ
  rr(1260, 1240, 420, 240, 10); fs(Q.woodD, 6); line(1470, 1250, 1470, 1470, INK, 4);
  rr(1250, 820, 440, 270, 14); fs('#15181b', 7);
  rr(1268, 838, 404, 234, 6); X.fillStyle = '#0b0d0f'; X.fill();
  if (o.tv) o.tv(1268, 838, 404, 234);
  rr(1440, 1090, 60, 40, 4); fs('#15181b', 5); rr(1400, 1125, 140, 16, 4); fs('#15181b', 5);
  // входная дверь (изнутри)
  const op = o.doorOpen || 0, dx = 1750, dw = 300, dy = 650, dh = 830;
  rr(dx - 24, dy - 24, dw + 48, dh + 24, 6); fs('#e8e0d0', 6);
  X.fillStyle = '#1d1712'; X.fillRect(dx, dy, dw, dh);
  if (o.doorLight) { X.save(); X.globalAlpha = o.doorLight; const g = X.createLinearGradient(dx, 0, dx + dw, 0); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, '#ffe08a'); X.fillStyle = g; X.fillRect(dx, dy, dw, dh); X.restore(); }
  if (o.doorIn) o.doorIn(dx, dy, dw, dh);
  rr(dx, dy, dw * (1 - op * 0.85), dh, 4); fs('#c8ad8a', 6);
  if (op < 0.5) { rr(dx + 30, dy + 40, dw - 60, 330, 6); st('#a88d6a', 5); rr(dx + 30, dy + 420, dw - 60, 360, 6); st('#a88d6a', 5); ell(dx + dw - 40, dy + 420, 14, 14); fs(Q.brass, 4); }
  // кухня
  rr(2180, 560, 340, 920, 0); fs('#e8e2c8', 6);
  for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) { rr(2180 + c * 85, 560 + r * 103, 85, 103, 0); st('#cfc6a3', 3); }
  fridge(T, 2230, 640, 240, 840, o.fridge || 0);
  rr(2160, 540, 380, 40, 6); fs('#e8e0d0', 6); rr(2160, 540, 30, 940, 4); fs('#e8e0d0', 6); rr(2510, 540, 30, 940, 4); fs('#e8e0d0', 6);
  // Домик на полке
  speaker(350, 840, 0.95, o.ring || Q.blue, o.amp || 0, T);
  // весы
  rr(380, 1560, 220, 40, 12); fs('#f2f4f5', 6); rr(440, 1566, 100, 22, 6); fs('#1d3a46', 3);
  txt(o.scaleTxt || '', 490, 1586, 20, '#9ff0ff', null, 0);
}
function windowW(T, x, y, w, h, op) {
  rr(x - 20, y - 20, w + 40, h + 40, 6); fs('#f2efe6', 6);
  const sky = X.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#7cc4f0'); sky.addColorStop(1, '#cfeefe');
  X.fillStyle = sky; X.fillRect(x, y, w, h);
  ell(x + 90, y + 140, 60, 26); X.fillStyle = '#fff'; X.fill(); ell(x + 140, y + 125, 50, 30); X.fill();
  X.fillStyle = '#6aa080'; X.fillRect(x, y + h - 120, w, 120); for (let i = 0; i < 5; i++) { rr(x + 20 + i * 70, y + h - 240 + (i % 2) * 40, 50, 240, 2); X.fillStyle = '#93a6b3'; X.fill(); }
  // створки
  for (const s of [0, 1]) {
    const sw = (w / 2) * (1 - op * 0.75), sx = s ? x + w - sw : x;
    rr(sx, y, sw, h, 2); X.fillStyle = `rgba(210,240,255,${0.25 - op * 0.1})`; X.fill(); st('#f2efe6', 16); rr(sx, y, sw, h, 2); st(INK, 5);
  }
  // шторы
  for (const s of [-1, 1]) {
    const cx = s < 0 ? x - 30 : x + w + 30, fl = op * 120 * (1 + 0.3 * Math.sin(T * 12 + s));
    X.beginPath(); X.moveTo(cx - 50, y - 50); X.lineTo(cx + 50, y - 50); X.quadraticCurveTo(cx + 40 + (s < 0 ? fl : 0), y + h * 0.6, cx + 60 + (s < 0 ? fl * 1.6 : fl * 0.3), y + h + 80); X.lineTo(cx - 60 + (s > 0 ? -fl * 1.6 : -fl * 0.3), y + h + 80); X.quadraticCurveTo(cx - 40 - (s > 0 ? fl : 0), y + h * 0.6, cx - 50, y - 50); X.closePath(); fs('#e0b04a', 5);
    line(cx, y - 40, cx + (s < 0 ? fl : -fl) * 0.8, y + h + 60, '#b88a2a', 4);
  }
  rr(x - 100, y - 70, w + 200, 22, 8); fs('#8d5c33', 5);
}
function fridge(T, x, y, w, h, op) {
  rr(x, y, w, h, 18); fs('#f4f6f7', 6);
  if (op > 0) {
    X.save(); rr(x + 12, y + 12, w - 24, h - 24, 10); X.clip();
    X.fillStyle = '#fff8d6'; X.fillRect(x, y, w, h);
    for (let i = 1; i < 5; i++) line(x, y + i * h / 5, x + w, y + i * h / 5, '#c8d6dc', 6);
    rr(x + 30, y + h / 5 - 90, 50, 90, 8); fs('#ff6b6b', 4); txt('ЙОГ', x + 55, y + h / 5 - 40, 18, '#fff', null, 0);
    rr(x + 95, y + h / 5 - 90, 50, 90, 8); fs('#ffd84a', 4); txt('ЙОГ', x + 120, y + h / 5 - 40, 18, INK, null, 0);
    rr(x + 40, y + 2 * h / 5 - 60, 140, 60, 26); fs('#c0504d', 4);
    rr(x + 150, y + 3 * h / 5 - 110, 40, 110, 10); fs('#d63a2f', 4);
    ell(x + 80, y + 3 * h / 5 - 30, 40, 30); fs('#8bc34a', 4);
    X.restore();
    X.save(); X.globalAlpha = op * 0.6; const g = X.createRadialGradient(x + w / 2, y + h / 2, 50, x + w / 2, y + h / 2, 900); g.addColorStop(0, 'rgba(255,248,200,0.9)'); g.addColorStop(1, 'rgba(255,248,200,0)'); X.fillStyle = g; X.fillRect(x - 900, y - 600, w + 1800, h + 1200); X.restore();
  }
  // дверца
  const dw = w * (1 - op * 0.8);
  rr(x + w - dw - (op > 0 ? op * 60 : 0), y, dw + (op > 0 ? op * 60 : 0) * 0, h, 18); fs('#eef1f2', 6);
  line(x + 30 + (w - dw), y + h * 0.33, x + w - 10, y + h * 0.33, INK, 4);
  rr(x + w - dw + 20, y + 80, 16, 160, 8); fs('#c5ccd0', 4);
  rr(x + w - dw + 20, y + h * 0.4, 16, 200, 8); fs('#c5ccd0', 4);
}

// ---------- камера/кадр ----------
function camT(c) { X.translate(W / 2, H / 2); X.scale(c.z, c.z); X.translate(-c.x, -c.y); }
const ZM = (c, lt, d, z = 0.05) => ({ x: c.x, y: c.y, z: c.z * (1 + z * ease(lt / Math.max(0.1, d))) });
function G(T, o = {}) {
  const v = mouthFrom(speak('G', T));
  return Object.assign({ x: 540, y: 820, sc: 0.62, mouth: v, lid: blinkAt(T, 0.7) ? 1 : 0.25, lookX: 0, lookY: 0, brow: 0, browAng: 0, arms: 'custom', armL: [-200, 470, -150, 620], armR: [200, 470, 150, 620], headTilt: Math.sin(T * 0.8) * 0.03 }, o);
}
const bob = (T, a = 14) => Math.sin(T * 2.2) * a;
const domAmp = T => speak('D', T);
const domRing = T => talking('D', T) ? Q.blue : '#2a6f8f';

// ============ СЦЕНЫ ============
function S_hook(T, lt, d) {
  // вид из камеры замка: Гоша влетает лицом в объектив
  X.save(); camT({ x: 300, y: 900, z: 1.35 }); landing(T); X.restore();
  X.fillStyle = 'rgba(20,60,50,0.25)'; X.fillRect(0, 0, W, H);
  const k = ease(lt / 0.32), hit = lt > 0.32;
  const sc = lerp(0.6, 2.6, k), sq = hit ? Math.max(0, 1 - (lt - 0.32) * 0.5) : 0;
  const shk = hit && lt < 0.7 ? Math.sin(lt * 90) * 14 * (0.7 - lt) : 0;
  X.save(); X.translate(shk, 0);
  const s = G(T, { x: 540, y: lerp(760, 600, k) + 30 * sq, sc, lid: hit ? 0.55 : 0.2, lookX: 0, lookY: 0, cross: hit && lt < 1.0, headSX: 1 + 0.42 * sq, headSY: 1 - 0.3 * sq, mouth: hit ? Math.max(0.3, mouthFrom(speak('G', T))) : 0.6, brow: 0.8, armL: [-260, 300, -330, 80], armR: [260, 300, 330, 80] });
  ghost(s, T, { noTail: true });
  if (hit && sq > 0.2) { X.globalAlpha = 0.5 * sq; ell(540, 650 + 30 * sq, 360, 300); X.strokeStyle = 'rgba(255,255,255,0.9)'; X.lineWidth = 10; X.stroke(); X.globalAlpha = 1; }
  X.restore();
  // интерфейс камеры
  const vg = X.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 1100); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.9)'); X.fillStyle = vg; X.fillRect(0, 0, W, H);
  X.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < H; y += 8) X.fillRect(0, y, W, 3);
  const red = talking('D', T) || lt > 0.4;
  X.strokeStyle = red ? Q.red : Q.green; X.lineWidth = 10;
  for (const [cx, cy, sx, sy] of [[160, 380, 1, 1], [920, 380, -1, 1], [160, 1500, 1, -1], [920, 1500, -1, -1]]) { X.beginPath(); X.moveTo(cx, cy + sy * 90); X.lineTo(cx, cy); X.lineTo(cx + sx * 90, cy); X.stroke(); }
  if (Math.floor(T * 2) % 2 === 0) { ell(120, 1640, 16, 16); X.fillStyle = Q.red; X.fill(); }
  txt('REC  21.12  03:14', 150, 1652, 38, '#fff', '#000', 6, 'left');
  burst(820, 560, 150, 'БОНЬК!', lt - 0.32);
  if (lt > 0.55) { const a = back((lt - 0.55) / 0.2); X.save(); X.translate(540, 1420); X.scale(a, a); rr(-400, -60, 800, 110, 26); fs(Q.red, 7); txt('ЛИЦО НЕ РАСПОЗНАНО', 0, 22, 54, '#fff', null, 0); X.restore(); }
}
function S_land(T, lt, d, kind) {
  const amp = domAmp(T);
  let cam = ZM({ x: 640, y: 1000, z: 1.0 }, lt, d), s, ring = talking('D', T) ? Q.red : Q.blue;
  if (kind === 'land_wide') {
    // показывает на своё лицо
    s = G(T, { x: 600, y: 790 + bob(T), lookX: 0.8, lookY: 0, brow: 0.9, browAng: -0.4, armL: [-230, 420, -200, 250], armR: [210, 300, 90, 120, 'point'], lid: blinkAt(T, 0.7) ? 1 : 0.05 });
    ring = Q.red;
  } else {
    cam = ZM({ x: 700, y: 840, z: 1.55 }, lt, d, 0.08);
    const sh = lt < 1.6 ? Math.sin(T * 60) * 8 : 0; cam.x += sh;
    s = G(T, { x: 620, y: 780 + bob(T, 8), lookX: 1, lookY: 0.4, brow: -0.3, browAng: 1, blush: 1, lid: 0, armL: [-260, 300, -240 + Math.sin(T * 20) * 20, 90], armR: [260, 300, 250 + Math.sin(T * 20 + 1) * 20, 90], headTilt: 0.08 });
    ring = Q.blue;
  }
  X.save(); camT(cam); landing(T, { ring, amp }); ghost(s, T); X.restore();
  if (kind === 'land_shout') { X.save(); X.globalAlpha = 0.85; for (let i = 0; i < 6; i++) { const a = -0.4 + i * 0.16; line(240 + Math.cos(a) * 470, 300 + Math.sin(a) * 470, 240 + Math.cos(a) * 560, 300 + Math.sin(a) * 560, '#fff', 8); } X.restore(); }
}
function S_scan(T, lt, d) {
  X.fillStyle = '#16191c'; X.fillRect(0, 0, W, H);
  // увеличенный экран замка
  X.save(); X.translate(540, 900);
  rr(-440, -640, 880, 1180, 70); fs('#23272b', 10);
  rr(-380, -560, 760, 900, 30); X.fillStyle = '#0e2730'; X.fill();
  X.save(); rr(-380, -560, 760, 900, 30); X.clip();
  // что «видит» камера: мятная стена, сквозь Гошу
  X.fillStyle = Q.mint; X.fillRect(-380, -560, 760, 900);
  X.fillStyle = Q.mintD; X.fillRect(-380, 140, 760, 200);
  X.save(); X.globalAlpha = 0.18; L.gosha({ x: 0, y: -330, sc: 0.62, lid: 0.3, mouth: 0.3, arms: 'custom', armL: [-200, 470, -150, 620], armR: [200, 470, 150, 620] }, T); X.restore();
  // сканирующая линия
  const sy = -560 + ((lt * 900) % 900); X.fillStyle = 'rgba(69,224,138,0.35)'; X.fillRect(-380, sy, 760, 14);
  // рамка «ОБОИ»
  const k = ease((lt - 0.3) / 0.3);
  if (k > 0) {
    X.strokeStyle = Q.green; X.lineWidth = 9; X.setLineDash([30, 16]); rr(-330, -500, 660, 620, 20); X.globalAlpha = k; X.stroke(); X.setLineDash([]);
    rr(-330, -580 + 20, 380, 86, 16); X.fillStyle = Q.green; X.fill(); txt('ОБОИ ✓ 99%', -140, -500, 52, '#08321b', null, 0);
    X.globalAlpha = 1;
  }
  X.restore();
  st('#000', 8);
  // приветствие
  const ok = lineT('D2'); const k2 = back((T - (ok.t0 + 1.45)) / 0.22);
  if (T > ok.t0 + 1.45) { X.save(); X.translate(0, -190); X.scale(k2, k2); rr(-360, -70, 720, 140, 30); fs('#ffffff', 7); txt('ДОБРО ПОЖАЛОВАТЬ,', 0, -8, 46, '#0a6b3a', null, 0); txt('ОБОИ!', 0, 50, 52, '#0a6b3a', null, 0); X.restore(); }
  X.save(); X.shadowColor = Q.green; X.shadowBlur = 30 + domAmp(T) * 40; ell(0, 600 - 40, 60, 16); X.lineWidth = 12; X.strokeStyle = Q.green; X.stroke(); X.restore();
  X.restore();
  if (T > ok.t0 + 1.45) confetti(540, 1350, T - ok.t0 - 1.45, 30, 500, 4);
}
function S_keypad(T, lt, d) {
  X.fillStyle = Q.mint; X.fillRect(0, 0, W, H);
  X.save(); X.translate(540, 820);
  rr(-360, -560, 720, 1080, 60); fs('#23272b', 10);
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const presses = [[0.15, 0], [0.95, 1]];
  keys.forEach((kk, i) => { const r = Math.floor(i / 3), c = i % 3; const x = -200 + c * 200, y = -380 + r * 220; ell(x, y, 78, 78); fs('#3a4249', 6); txt(kk, x, y + 22, 66, '#cfd6dc', null, 0); });
  // палец
  let tx = 600, ty = 900, pr = 0, idx = -1;
  for (const [t0, k] of presses) { if (lt >= t0 - 0.25 && lt < t0 + 0.6) { idx = k; const a = ease((lt - t0 + 0.25) / 0.25), b = ease((lt - t0 - 0.35) / 0.25); pr = a * (1 - b); } }
  const fistT = lt > 1.55;
  if (idx >= 0 && !fistT) { const r = Math.floor(idx / 3), c = idx % 3; tx = lerp(420, -200 + c * 200, pr); ty = lerp(700, -380 + r * 220 + 10, pr); }
  X.restore();
  // палец как призрак
  X.save(); X.translate(540, 820);
  if (!fistT) {
    if (idx >= 0) ripple(-200 + (idx % 3) * 200, -380 + Math.floor(idx / 3) * 220, lt - presses[idx][0]);
    X.save(); X.globalAlpha = 0.85; X.shadowColor = 'rgba(110,205,255,0.95)'; X.shadowBlur = 30;
    X.translate(tx, ty); X.rotate(-0.55);
    const len = 230 - pr * 120; // «проваливается» в кнопку
    rr(-44, len + 100, 120, 700, 50); fs('#c6def0', 7); ell(16, len + 80, 100, 90); fs('#c6def0', 7); line(-30, len + 40, 70, len + 40, INK, 4); line(-30, len + 90, 70, len + 90, INK, 4); rr(-34, 0, 68, len + 40, 34); fs('#c6def0', 7); rr(-24, 10, 48, 44, 18); fs('#e4f2ff', 4);
    X.restore();
  } else {
    const k = lt - 1.55, hitp = (k * 2.6) % 1, z = Math.sin(hitp * Math.PI);
    ripple(0, 40, (k * 2.6 % 1) * 0.6);
    X.save(); X.globalAlpha = 0.8; X.shadowColor = 'rgba(110,205,255,0.95)'; X.shadowBlur = 30; X.translate(60, 40 + 260 * (1 - z)); X.scale(1 + 0.2 * z, 1 + 0.2 * z);
    ell(0, 0, 150, 130); fs('#c6def0', 7); for (let i = 0; i < 3; i++) line(-90 + i * 60, -40, -90 + i * 60, 30, INK, 5); X.restore();
  }
  X.restore();
  txt(lt < 0.9 ? '1' : lt < 1.55 ? '1… 2…' : '???', 540, 260, 110, '#fff', INK, 14);
}
function S_wallDive(T, lt, d) {
  X.save(); camT({ x: 700, y: 980, z: 1.0 });
  landing(T, { ring: Q.blue });
  const k = ease(lt / 0.6);
  const s = G(T, { x: lerp(560, 1080, k) + (lt > 0.6 ? Math.sin(T * 30) * 8 : 0), y: 900, lid: 0, brow: 0.8, browAng: 0.8, mouth: 0.5, armL: [-120, 120, -40, -120], armR: [120, 120, 40, -120], lookX: 0 });
  ghost(s, T, { rot: Math.PI / 2, piv: 420, clip: () => { X.beginPath(); X.rect(-400, 0, 1390, 1600); } });
  if (lt > 0.45) ripple(990, 900, lt - 0.45, 0.35, 1.0);
  X.restore();
  if (lt > 0.5) burst(760, 520, 130, 'ВЖУХ!', lt - 0.5, '#9fe6ff');
}
function S_roomWall(T, lt, d) {
  const d4 = lineT('D4'), g5 = lineT('G5');
  const tPop = g5.t0 - 0.12, tSuck = d4.t1 - 0.55;
  X.save(); camT(ZM({ x: 560, y: 1150, z: 1.0 }, lt, d, 0.04));
  room(T, { ring: domRing(T), amp: domAmp(T) });
  const vx = T < tSuck ? lerp(1300, 820, ease(lt / 0.8)) : 820;
  const sk = cl((T - tSuck) / 0.4);
  if (T < tPop) {
    // торчит из стены, барахтается, его засасывает
    const s = G(T, { x: 130 + (1 - sk) * 0, y: 1080, lid: sk > 0 ? 0 : 0.3, brow: 0.9, browAng: -0.6, cross: sk > 0.5, mouth: sk > 0 ? 0.8 : mouthFrom(speak('G', T)),
      armL: [-260, 200 + Math.sin(T * 14) * 60, -300, 0 + Math.sin(T * 14) * 80], armR: [260, 200 + Math.cos(T * 13) * 60, 300, 0 + Math.cos(T * 13) * 80], lookX: 1, lookY: 0 });
    const stx = 1 + sk * 0.9, sc = 1 - sk * 0.85;
    ghost(s, T, { rot: Math.PI / 2 - 0.05 * Math.sin(T * 6), piv: 700, stx: sc, sty: stx * sc + (1 - sc) * 0, clip: () => { X.beginPath(); X.rect(130, 0, 2000, 1600); } });
    vacuum(vx, 1500, 1.0, T, { by: 1 + sk * 0.3 * Math.abs(Math.sin(T * 30)), bx: 1 + sk * 0.15, led: d4.t0 < T ? Q.red : Q.blue });
    if (talking('D', T)) { X.save(); X.globalAlpha = 0.35; poly([[vx - 70, 1450], [vx - 500, 1230], [vx - 500, 1520]]); X.fillStyle = Q.red; X.fill(); X.restore(); }
  } else {
    const k = T - tPop;
    vacuum(820, 1500, 1.0, T, { by: 1 + 0.4 * Math.max(0, 1 - k * 4), led: Q.red });
    const up = easeOut(k / 0.35);
    const s = G(T, { x: lerp(820, 620, up), y: lerp(1500, 860, up) + bob(T, 8), sc: 0.62 * lerp(0.3, 1, up), lid: 0, brow: -0.3, browAng: 1, blush: 1,
      armL: [-260, 300, -250 + Math.sin(T * 20) * 20, 100], armR: [260, 300, 250, 100] });
    ghost(s, T);
    dust(lerp(820, 620, up), lerp(1400, 900, up), cl(k / 0.9), 8);
  }
  X.restore();
  if (T > d4.t0 + 0.2 && T < tPop) { rr(560, 360, 460, 90, 20); fs(Q.red, 6); txt('ПЫЛЬ: КРУПНАЯ', 790, 422, 46, '#fff', null, 0); }
  if (T > tPop) burst(800, 600, 140, 'ПТЬФУ!', T - tPop, '#ffe08a');
}
function S_roomCmd(T, lt, d) {
  X.save(); camT(ZM({ x: 520, y: 1000, z: 1.25 }, lt, d, 0.05));
  room(T, { ring: domRing(T), amp: domAmp(T) });
  const s = G(T, { x: 760, y: 760 + bob(T), lookX: -1, lookY: 0.2, brow: 0.6, browAng: 0.4, armL: [-230, 330, -400, 220, 'point'], armR: [210, 470, 150, 620] });
  ghost(s, T);
  X.restore();
}
function S_fridge(T, lt, d) {
  const d5 = lineT('D5'), g7 = lineT('G7');
  const op = ease((T - d5.t0 - 0.3) / 0.4);
  X.save(); camT(ZM({ x: 2100, y: 1000, z: 1.0 }, lt, d, 0.06));
  room(T, { fridge: op, ring: domRing(T), amp: domAmp(T), dark: 1 });
  X.restore();
  // темнота в комнате, свет только из холодильника
  X.save(); X.globalCompositeOperation = 'multiply'; X.fillStyle = `rgba(40,50,90,${0.85})`; X.fillRect(0, 0, W, H); X.restore();
  if (op > 0) { X.save(); X.globalCompositeOperation = 'lighter'; const p = ((2350 - 2100) * 1.0 + 540); const g = X.createRadialGradient(p, 1060, 60, p, 1060, 700); g.addColorStop(0, `rgba(255,235,160,${0.55 * op})`); g.addColorStop(1, 'rgba(255,235,160,0)'); X.fillStyle = g; X.fillRect(0, 0, W, H); X.restore();
    X.save(); camT(ZM({ x: 2100, y: 1000, z: 1.0 }, lt, d, 0.06)); fridge(T, 2230, 640, 240, 840, op); X.restore(); }
  X.save(); camT(ZM({ x: 2100, y: 1000, z: 1.0 }, lt, d, 0.06));
  const shocked = T > g7.t0 - 0.1;
  const s = G(T, { x: 1820, y: 800 + bob(T), lookX: 1, lookY: 0, brow: shocked ? 1.2 : 0, browAng: shocked ? -0.6 : 0, lid: shocked ? 0 : (blinkAt(T, 0.7) ? 1 : 0.3),
    armL: [-230, 420, -200, 600], armR: shocked ? [260, 300, 330, 120, 'point'] : [210, 470, 150, 620] });
  ghost(s, T);
  X.restore();
  if (T > d5.t0 + 0.6) { const k = back((T - d5.t0 - 0.6) / 0.2); X.save(); X.translate(830, 470); X.scale(k, k); X.rotate(0.08); rr(-170, -50, 340, 100, 20); fs('#ffd84a', 6); txt('СВЕТ: ВКЛ ✓', 0, 18, 44, INK, null, 0); X.restore(); }
}
function S_scale(T, lt, d) {
  const d7 = lineT('D7');
  const k = ease(lt / 0.45);
  X.save(); camT({ x: 520, y: 1260, z: 1.45 });
  room(T, { ring: domRing(T), amp: domAmp(T), scaleTxt: '0.0' });
  const s = G(T, { x: 490, y: lerp(700, 960, k) + bob(T, 5), lid: 0.45, lookX: 0, lookY: 1, brow: 0.2, armL: [-210, 470, -60, 560], armR: [210, 470, 60, 560], headTilt: 0 });
  ghost(s, T);
  X.restore();
  // дисплей крупно
  const t1 = d7.t0 + 0.45;
  X.save(); X.translate(540, 1560); rr(-300, -110, 600, 200, 30); fs('#1d3a46', 8);
  txt(T > d7.t0 ? '0.0 кг' : '- - -', 0, 30 + (T > d7.t0 ? 0 : 0), 110, '#9ff0ff', null, 0); X.restore();
  const tc = d7.t0 + 1.05;
  if (T > tc) { confetti(540, 700, T - tc, 50, 700, 2); const kk = back((T - tc) / 0.2); X.save(); X.translate(540, 380); X.scale(kk, kk); X.rotate(-0.05); rr(-380, -60, 760, 110, 24); fs('#ff4d6d', 7); txt('ЦЕЛЬ ДОСТИГНУТА!', 0, 22, 58, '#fff', null, 0); X.restore(); }
}
function S_thermo(T, lt, d) {
  const g9 = lineT('G9'), d8 = lineT('D8');
  const fr = cl((T - d8.t0 - 0.2) / 1.2), shout = T > g9.t0 - 0.05;
  let cam = { x: 620, y: 860, z: 1.55 };
  if (shout) { const k = ease((T - g9.t0) / 0.2); cam = { x: lerp(620, 720, k) + Math.sin(T * 70) * 10 * (T < g9.t1 ? 1 : 0), y: lerp(860, 700, k), z: lerp(1.55, 2.1, k) }; }
  X.save(); camT(cam);
  room(T, { ring: domRing(T), amp: domAmp(T), thermoCold: T > d8.t0 + 0.3 });
  const shiv = (!shout ? Math.sin(T * 50) * 4 * fr : 0);
  const s = G(T, { x: 800 + shiv, y: 720 + bob(T, 6), lid: shout ? 0 : 0.2, brow: shout ? -0.3 : 1, browAng: shout ? 1 : -0.5, blush: shout ? 1 : 0, lookX: shout ? -0.2 : -1, lookY: shout ? 0 : 0.6,
    mouth: shout ? mouthFrom(speak('G', T)) : (T > d8.t0 ? 0.25 + 0.15 * Math.abs(Math.sin(T * 40)) : 0), armL: shout ? [-260, 300, -250, 80] : [-130, 380, 60, 380], armR: shout ? [260, 300, 250, 80] : [130, 380, -60, 380] });
  ghost(s, T, { frost: shout ? Math.max(0, fr - (T - g9.t0) * 2) : fr });
  // снежинки
  for (let i = 0; i < 26; i++) { const x = 300 + rnd(i) * 900, y = 300 + ((rnd(i + 5) * 900 + (T - d8.t0) * 160 * (0.6 + rnd(i + 2))) % 1000); if (T < d8.t0) continue; X.globalAlpha = fr * 0.9; X.save(); X.translate(x, y); X.rotate(T + i); for (let a = 0; a < 3; a++) { X.rotate(1.047); line(-12, 0, 12, 0, '#fff', 4); } X.restore(); X.globalAlpha = 1; }
  X.restore();
  if (!shout && T > d8.t0 + 0.3) { X.save(); X.translate(260, 360); rr(-200, -90, 400, 180, 30); fs('#e7f7ff', 7); txt('+4°', 0, 38, 110, '#0a5c86', null, 0); X.restore(); }
  if (shout) { burst(540, 330, 160, 'ГОША!!!', T - g9.t0, '#ff8f6b'); for (let i = 0; i < 8; i++) { const tt = T - g9.t0; if (tt > 0.6) continue; const a = rnd(i) * 6.28; X.save(); X.translate(540 + Math.cos(a) * tt * 800, 700 + Math.sin(a) * tt * 800); X.rotate(tt * 10 + i); poly([[-20, -14], [24, -6], [0, 20]]); fs('#e8f8ff', 3); X.restore(); } }
}
function S_sofa(T, lt, d) {
  const d9 = lineT('D9');
  const sink = ease(lt / 0.5);
  const tvOn = T > d9.t0 - 0.15;
  X.save(); camT(ZM({ x: 1120, y: 1060, z: 1.0 }, lt, d, 0.07));
  room(T, { ring: domRing(T), amp: domAmp(T), tv: (x, y, w, h) => {
    if (!tvOn) return; X.fillStyle = '#d93a3a'; X.fillRect(x, y, w, h);
    X.fillStyle = '#fff'; X.fillRect(x, y + h - 22, w * cl((T - d9.t0) / 3.2), 10);
    txt('КАК ВЫГНАТЬ', x + w / 2, y + 62, 40, '#fff', INK, 8); txt('ПРИВИДЕНИЕ', x + w / 2, y + 108, 40, '#ffd84a', INK, 8); txt('10 СПОСОБОВ', x + w / 2, y + 156, 34, '#fff', INK, 7);
    // значки: веник, пылесос, окно
    X.save(); X.translate(x + 70, y + 196); X.rotate(0.5); line(0, -40, 0, 10, '#c9a56b', 6); poly([[-14, 10], [14, 10], [20, 34], [-20, 34]]); fs('#e0b04a', 3); X.restore();
    ell(x + w / 2, y + 200, 30, 12); fs('#eef1f3', 3); rr(x + w - 100, y + 172, 52, 52, 4); fs('#7cc4f0', 3);
  } });
  X.restore();
  X.save(); camT(ZM({ x: 1120, y: 1060, z: 1.0 }, lt, d, 0.07));
  const s = G(T, { x: 860, y: lerp(760, 1040, sink), lid: tvOn ? 0 : 0.5, lookX: 1, lookY: tvOn ? 0 : 0.2, brow: tvOn ? 1.2 : 0.3, browAng: tvOn ? -0.7 : 0, sweat: tvOn ? 1 : 0, mouth: tvOn ? 0.15 : 0, armL: [-230, 480, -280, 560], armR: [230, 480, 280, 560] });
  // проваливается в диван — режем по сиденью
  ghost(s, T, { clip: () => { X.beginPath(); X.rect(-500, -500, 3000, 1300 + 500); } });
  X.restore();
  if (T < d9.t0 && lt > 0.35) burst(420, 1000, 110, 'ПЛЮХ', lt - 0.35, '#9fe6ff');
}
function S_artemDoor(T, lt, d) {
  const d10 = lineT('D10');
  const op = ease((lt - 0.1) / 0.4), walk = ease((lt - 0.4) / 0.6);
  X.save(); camT(ZM({ x: 1700, y: 1000, z: 1.0 }, lt, d, 0.05));
  room(T, { doorOpen: op, doorLight: op, ring: talking('D', T) ? Q.green : '#2a6f8f', amp: domAmp(T) });
  // золотые лучи
  if (op > 0) { X.save(); X.globalAlpha = 0.35 * op; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * 0.28 + Math.sin(T) * 0.05; poly([[1900, 1000], [1900 + Math.cos(a - 0.06) * 1400, 1000 + Math.sin(a - 0.06) * 1400], [1900 + Math.cos(a + 0.06) * 1400, 1000 + Math.sin(a + 0.06) * 1400]]); X.fillStyle = '#fff3b0'; X.fill(); } X.restore(); }
  artem({ x: lerp(1900, 1830, walk), y: 830, sc: 0.62 * lerp(0.92, 1, walk), mouth: 0, lid: blinkAt(T, 0.2) ? 1 : 0.4, lookX: -0.5, cup: 'hold' }, T);
  const s = G(T, { x: 1350, y: 790 + bob(T), lookX: 1, lookY: 0, lid: 0, brow: 1.1, browAng: -0.3, armL: [-210, 470, -150, 620], armR: [210, 470, 150, 620], mouth: 0.4 });
  ghost(s, T);
  X.restore();
  if (T > d10.t0 + 0.2) { const k = back((T - d10.t0 - 0.2) / 0.2); X.save(); X.translate(540, 420); X.scale(k, k); rr(-380, -60, 760, 110, 26); fs(Q.green, 7); txt('АРТЁМ РАСПОЗНАН ✓', 0, 20, 52, '#08321b', null, 0); X.restore(); }
  if (T > d10.t0 + 0.2) confetti(540, 520, T - d10.t0 - 0.2, 40, 600, 7);
  // сердечки
  if (T > d10.t0 + 1.9) for (let i = 0; i < 8; i++) { const tt = T - d10.t0 - 1.9 - i * 0.12; if (tt < 0 || tt > 1.4) continue; X.globalAlpha = 1 - tt / 1.4; const hx = 820 + Math.sin(tt * 5 + i) * 60, hy = 900 - tt * 500; X.beginPath(); X.moveTo(hx, hy + 20); X.bezierCurveTo(hx - 40, hy - 6, hx - 18, hy - 36, hx, hy - 12); X.bezierCurveTo(hx + 18, hy - 36, hx + 40, hy - 6, hx, hy + 20); fs('#ff5a7a', 4); X.globalAlpha = 1; }
}
function S_goshaCU(T, lt, d, kind) {
  let cam = ZM({ x: 1350, y: 860, z: 1.9 }, lt, d, 0.06), s;
  if (kind === 'gosha_jealous') s = G(T, { x: 1350, y: 790 + bob(T, 6), lookX: 0.9, lookY: -0.1, lid: blinkAt(T, 0.7) ? 1 : 0.05, brow: 1.1, browAng: -0.8, armL: [-260, 380, -300, 300], armR: [260, 380, 300, 300], blush: 0.4 });
  else {
    const sh = Math.sin(T * 60) * 7; cam = { x: 1050 + sh, y: 860, z: 1.9 + 0.1 * ease(lt / 0.3) };
    s = G(T, { x: 1050, y: 790 + bob(T, 6), lookX: 1, lookY: 0, lid: 0, brow: -0.3, browAng: 1, blush: 1, armL: [-250, 330, -240, 160], armR: [250, 330, 240 + Math.sin(T * 18) * 25, 160], rise: 0 });
  }
  X.save(); camT(cam); room(T, { ring: domRing(T), amp: domAmp(T), doorOpen: 1, doorLight: 1 }); ghost(s, T); X.restore();
  if (kind === 'gosha_furious') { X.save(); X.globalAlpha = 0.8; for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) { const tt = (T * 1.6 + i * 0.33) % 1; ell(540 + sx * (180 + tt * 60), 420 - tt * 260, 30 + tt * 30, 24 + tt * 20); X.fillStyle = `rgba(255,255,255,${0.8 - tt * 0.8})`; X.fill(); } X.restore(); }
}
function S_window(T, lt, d) {
  const d11 = lineT('D11');
  const op = ease((T - d11.t0 - 1.3) / 0.35), wind = op;
  X.save(); camT(ZM({ x: 800, y: 950, z: 1.0 }, lt, d, 0.04));
  room(T, { win: op, ring: talking('D', T) ? Q.red : '#2a6f8f', amp: domAmp(T) });
  const fl = Math.sin(T * 14) * 0.08 * wind;
  const gxp = lerp(560, 300, wind * ease((T - d11.t0 - 1.4) / 1.6)), gy = 740 + bob(T);
  const s = G(T, { x: gxp, y: gy, lid: wind > 0 ? 0 : 0.2, brow: wind > 0 ? 1.2 : 0.4, browAng: -0.5, lookX: wind > 0 ? 1 : 0.5, mouth: wind > 0 ? 0.7 : 0, headTilt: -0.2 * wind,
    armL: wind > 0 ? [-300, 260, -460, 240] : [-210, 470, -150, 620], armR: wind > 0 ? [-80, 200, -260, 120] : [210, 470, 150, 620] });
  ghost(s, T, { rot: -1.2 * wind + fl, stx: 1 - 0.25 * wind, sty: 1 + 0.25 * wind, piv: 300 });
  // линии ветра
  if (wind > 0) for (let i = 0; i < 9; i++) { const y = 400 + i * 110, x0 = 860 - ((T * 1400 + i * 230) % 1300); X.beginPath(); X.moveTo(x0, y); X.quadraticCurveTo(x0 - 120, y - 30, x0 - 240, y); X.lineWidth = 7; X.strokeStyle = 'rgba(255,255,255,0.75)'; X.stroke(); }
  // метка-трекер
  const bx0 = Math.max(330, gxp - 230), by0 = gy - 160;
  if (T > d11.t0 + 0.1) { X.strokeStyle = Q.red; X.lineWidth = 8; for (const [cx, cy, sx, sy] of [[bx0, by0, 1, 1], [bx0 + 460, by0, -1, 1], [bx0, by0 + 600, 1, -1], [bx0 + 460, by0 + 600, -1, -1]]) { X.beginPath(); X.moveTo(cx, cy + sy * 60); X.lineTo(cx, cy); X.lineTo(cx + sx * 60, cy); X.stroke(); }
    rr(bx0, by0 - 70, 470, 62, 12); fs(Q.red, 5); txt('ПОСТОРОННИЙ ОБЪЕКТ', bx0 + 235, by0 - 26, 36, '#fff', null, 0); }
  X.restore();
}
function S_artem(T, lt, d, kind) {
  const two = kind === 'artem_talk';
  const cam = two ? ZM({ x: 1120, y: 980, z: 1.05 }, lt, d, 0.05) : ZM({ x: 1380, y: 830, z: 1.6 }, lt, d, 0.06);
  const m = mouthFrom(speak('A', T));
  const a2 = lineT('A2');
  let cup = 'hold', cupK = 1;
  if (two) { const tS = lt > d - 0.9; if (tS) { cup = 'sip'; cupK = ease((lt - d + 0.9) / 0.3); } }
  else { const tt = T - (a2.t1 - 1.0); if (tt > 0) { cup = 'toast'; cupK = ease(tt / 0.3); } }
  X.save(); camT(cam);
  room(T, { ring: domRing(T), amp: domAmp(T) });
  const s = G(T, { x: 880, y: 800 + bob(T), lookX: 1, lookY: 0, lid: blinkAt(T, 0.7) ? 1 : 0.1, brow: two ? 0.8 : 1.2, browAng: two ? 0.6 : -0.6, mouth: mouthFrom(speak('G', T)), armL: [-210, 470, -150, 620], armR: two ? [210, 470, 150, 620] : [260, 330, 330, 200, 'point'] });
  ghost(s, T);
  artem({ x: 1400, y: 830, sc: 0.62, mouth: cup === 'sip' && cupK > 0.5 ? 0 : m, lid: blinkAt(T, 0.2) ? 1 : 0.42, lookX: -0.7, lookY: 0, cup, cupK, brow: two && lt < 1 ? 0.6 : 0 }, T);
  X.restore();
}
function S_vacPush(T, lt, d) {
  const op = ease(lt / 0.15) * (1 - ease((lt - 0.7) / 0.12));
  const push = ease((lt - 0.08) / 0.5);
  X.save(); camT({ x: 640, y: 1000, z: 1.0 });
  landing(T, { doorOpen: op, ring: Q.red, inside: (x, y, w, h) => { X.fillStyle = '#fff1c4'; X.fillRect(x, y, w, h); } });
  const vx = lerp(580, 820, push);
  if (op > 0.05) vacuum(vx, 1500, 0.95, T, { led: Q.red });
  const s = G(T, { x: lerp(560, 1000, push) + Math.sin(T * 40) * 6, y: 820, lid: 0.5, cross: true, mouth: 0.4, brow: 0.6, armL: [-280, 380, -380, 300], armR: [280, 380, 380, 300] });
  ghost(s, T, { rot: 0.25 * push, stx: 1 + 0.2 * push, sty: 1 - 0.15 * push });
  // тапок вылетает
  const tt = lt - 0.35; if (tt > 0) { X.save(); X.translate(lerp(580, 300, cl(tt / 0.5)), 1100 - Math.sin(cl(tt / 0.5) * Math.PI) * 400 + cl(tt / 0.5) * 380); X.rotate(tt * 14); ell(0, 0, 70, 34); fs('#b0322f', 5); X.restore(); }
  X.restore();
  if (lt > 0.72) burst(560, 700, 130, 'ХЛОП!', lt - 0.72, '#ffd84a');
}
function S_stairs(T, lt, d) {
  const off = d - 1.05;
  const lamp = lt < off ? 1 : (lt < off + 0.08 || (lt > off + 0.16 && lt < off + 0.2) ? 0.6 : 0);
  X.save(); camT(ZM({ x: 360, y: 1080, z: 1.25 }, lt, d, 0.08));
  landing(T, { ring: Q.blue, lamp });
  // коробка «ВЕЩИ ГОШИ»
  rr(520, 1380, 220, 150, 6); fs('#c9965b', 6); poly([[520, 1380], [580, 1330], [800, 1330], [740, 1380]]); fs('#dcae72', 5); line(740, 1380, 800, 1330, INK, 5); poly([[740, 1380], [800, 1330], [800, 1480], [740, 1530]]); fs('#b07d45', 5);
  txt('ВЕЩИ', 630, 1450, 40, INK, null, 0); txt('ГОШИ', 630, 1495, 40, INK, null, 0);
  ell(800, 1540, 60, 26); fs('#b0322f', 5);
  X.restore();
  if (lamp < 1) { X.save(); X.globalCompositeOperation = 'multiply'; X.fillStyle = `rgba(30,35,60,${1 - lamp * 0.9})`; X.fillRect(0, 0, W, H); X.restore(); }
  X.save(); camT(ZM({ x: 360, y: 1080, z: 1.25 }, lt, d, 0.08));
  const s = G(T, { x: 230, y: 880 + bob(T, 4), lookX: 0.1, lookY: 0.7, lid: blinkAt(T, 0.7) ? 1 : 0.55, brow: 1, browAng: -0.7, frown: 1, headTilt: 0.12,
    armL: [-200, 470, -60, 540], armR: [200, 470, 60, 560], slipper: [0, 560, -0.2] });
  ghost(s, T, { alpha: lamp < 1 ? 1 : 0.9 });
  X.restore();
  if (lt > off) txt('*щёлк*', 820, 300, 60, '#fff', INK, 10);
}

const SC = { hook: S_hook, land_wide: S_land, land_shout: S_land, scan: S_scan, keypad: S_keypad, wall_dive: S_wallDive, room_wall: S_roomWall, room_cmd: S_roomCmd,
  fridge: S_fridge, scale: S_scale, thermo: S_thermo, sofa_tv: S_sofa, artem_door: S_artemDoor, gosha_jealous: S_goshaCU, gosha_furious: S_goshaCU, window: S_window,
  artem_talk: S_artem, artem_talk2: S_artem, vac_push: S_vacPush, stairs: S_stairs };

window.STATE = T => ({ sh: shotAt(T) });
window.drawScene = function (T, stt) {
  const sh = stt.sh, lt = T - sh.t0, d = sh.t1 - sh.t0;
  X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  SC[sh.kind](T, lt, d, sh.kind);
  X.restore();
  X.setTransform(1, 0, 0, 1, 0, 0);
  // заголовок-хук
  if (T < 3.4) {
    const a = cl((3.4 - T) / 0.3), k = back(T / 0.25);
    X.save(); X.globalAlpha = a; X.translate(540, 190); X.scale(k, k);
    rr(-500, -110, 1000, 220, 30); fs('rgba(0,0,0,0.0)', 0);
    txt('Я УМЕР, НО МОЙ ДОМ', 0, -20, 74, '#fff', INK, 16); txt('МЕНЯ НЕ УЗНАЁТ', 0, 70, 84, '#ffd84a', INK, 16);
    X.restore();
  }
  if (!window.NOSUB) drawSubs(T);
};
function drawSubs(T) {
  const l = lineAt(T); if (!l) return;
  X.font = '800 58px Subs'; X.textAlign = 'center'; X.lineJoin = 'round';
  const words = l.text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = (cur + ' ' + w).trim(); if (X.measureText(t).width > 860 && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  let y = 1240 - (lines.length - 1) * 36;
  for (const s of lines) { X.lineWidth = 13; X.strokeStyle = '#000'; X.strokeText(s, W / 2, y); X.fillStyle = SUBCOL[l.who] || '#fff'; X.fillText(s, W / 2, y); y += 72; }
  X.textAlign = 'left';
}
window.drawSubs = drawSubs;
