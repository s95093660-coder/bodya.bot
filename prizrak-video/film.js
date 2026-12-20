// «Призрак на съёмной» — 2D-мультфильм на canvas. window.frame(T) → JPEG 1080×1920.
const C = document.getElementById('c'), X = C.getContext('2d');
const TL = window.TIMELINE, ENV = window.ENV;
const SH = Object.fromEntries(TL.shots.map(s => [s.id, s]));
const LN = Object.fromEntries(TL.lines.map(l => [l.id, l]));
const lay = document.createElement('canvas'); lay.width = 1080; lay.height = 1920; const LX = lay.getContext('2d');
const tmp = document.createElement('canvas'); tmp.width = 1080; tmp.height = 1920; const TX = tmp.getContext('2d');

// ---------- утилиты ----------
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = k => (k = cl(k), k * k * (3 - 2 * k));
const n1 = x => Math.sin(x * 12.9898) * 43758.5453 % 1;
let Z = 1; // текущий зум камеры — для толщины контура
const LW = px => px * Math.pow(Z, 0.5) / Z;
const OUT = '#16131f';
function sh(ctx, fill, stroke = OUT, w = 4) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = LW(w); ctx.lineJoin = ctx.lineCap = 'round'; ctx.stroke(); } }
function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function limb(ctx, pts, w, col) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = w + LW(8); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
function arm(sx, sy, a1, a2, l1, l2) { const ex = sx + Math.sin(a1) * l1, ey = sy + Math.cos(a1) * l1; return [[sx, sy], [ex, ey], [ex + Math.sin(a1 + a2) * l2, ey + Math.cos(a1 + a2) * l2]]; }
function hand(ctx, p, r, col) { ell(ctx, p[0], p[1], r, r * 0.9); sh(ctx, col); }
// моргание: 0 открыт .. 1 закрыт
function blink(T, seed) { const p = 3.1 + seed * 0.7, u = (T + seed * 1.37) % p; return u < 0.13 ? Math.sin(u / 0.13 * Math.PI) : 0; }
// липсинк
function mouth(who, T) { for (const l of TL.lines) if (l.who === who && T >= l.t0 && T < l.t1) { const e = ENV[l.id]; return cl((e[Math.floor((T - l.t0) * 60)] || 0) * 1.25); } return 0; }
function speaking(who, T) { return TL.lines.some(l => l.who === who && T >= l.t0 - 0.05 && T < l.t1 + 0.05); }

// ---------- глаза/рот общие ----------
function eye(ctx, x, y, rx, ry, st, skin, pr = 7) {
  ell(ctx, x, y, rx, ry); sh(ctx, st.white || '#fff', OUT, 4);
  ctx.save(); ell(ctx, x, y, rx, ry); ctx.clip();
  if (st.tear) { ctx.fillStyle = 'rgba(120,200,255,.55)'; ctx.fillRect(x - rx, y + ry * 0.25, rx * 2, ry); }
  ell(ctx, x + (st.dx || 0) * rx * 0.45, y + (st.dy || 0) * ry * 0.45, pr * (st.big || 1), pr * (st.big || 1)); ctx.fillStyle = '#111'; ctx.fill();
  if (st.tear) { ell(ctx, x + (st.dx || 0) * rx * 0.45 + pr * .8, y - pr * .8 + (st.dy || 0) * ry * 0.45, pr * .7, pr * .7); ctx.fillStyle = '#fff'; ctx.fill(); }
  const lid = cl(st.lid || 0);
  if (lid > 0.02) { ctx.fillStyle = skin; ctx.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, ry * 2 * lid + 2); ctx.beginPath(); ctx.moveTo(x - rx, y - ry + ry * 2 * lid); ctx.lineTo(x + rx, y - ry + ry * 2 * lid); ctx.strokeStyle = OUT; ctx.lineWidth = LW(4); ctx.stroke(); }
  ctx.restore();
  if (st.crease) { ctx.beginPath(); ctx.ellipse(x, y - ry * 0.15, rx * 1.08, ry * 1.12, 0, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = OUT; ctx.lineWidth = LW(3); ctx.stroke(); }
}
function mouthShape(ctx, x, y, w, st, lip = OUT) {
  const o = st.o || 0, t = st.type || 'talk';
  ctx.lineCap = 'round';
  if (t === 'grin') {
    ctx.beginPath(); ctx.moveTo(x - w, y - 8); ctx.quadraticCurveTo(x, y + 45, x + w, y - 8); ctx.quadraticCurveTo(x, y + 12, x - w, y - 8); sh(ctx, '#fff', OUT, 4);
    ctx.strokeStyle = OUT; ctx.lineWidth = LW(2); for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * w / 3, y + 2); ctx.lineTo(x + i * w / 3, y + 22 - Math.abs(i) * 6); ctx.stroke(); }
    return;
  }
  if (t === 'smile' && o < 0.15) { ctx.beginPath(); ctx.moveTo(x - w * .7, y - 4); ctx.quadraticCurveTo(x, y + 16, x + w * .7, y - 4); sh(ctx, null, OUT, 5); return; }
  if (t === 'frown' && o < 0.15) { ctx.beginPath(); ctx.moveTo(x - w * .6, y + 8); ctx.quadraticCurveTo(x, y - 10, x + w * .6, y + 8); sh(ctx, null, OUT, 5); return; }
  if (t === 'wavy' && o < 0.15) { ctx.beginPath(); ctx.moveTo(x - w * .6, y); for (let i = 1; i <= 6; i++) ctx.lineTo(x - w * .6 + i * w * .2, y + (i % 2 ? -5 : 5)); sh(ctx, null, OUT, 4); return; }
  if (t === 'flat' && o < 0.12) { ctx.beginPath(); ctx.moveTo(x - w * .45, y); ctx.lineTo(x + w * .45, y); sh(ctx, null, OUT, 4); return; }
  const oo = t === 'O' ? Math.max(o, 0.6) : o;
  const mw = t === 'O' ? w * (0.45 + oo * 0.25) : w * (0.55 + oo * 0.35), mh = 4 + oo * w * (t === 'O' ? 1.0 : 0.75);
  ctx.beginPath(); ctx.ellipse(x, y + mh * 0.3, mw, mh, 0, 0, Math.PI * 2); sh(ctx, '#3a0f1c', lip, 4);
  if (oo > 0.25) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y + mh * 0.3, mw, mh, 0, 0, Math.PI * 2); ctx.clip(); ell(ctx, x, y + mh * 1.1, mw * 0.7, mh * 0.6); ctx.fillStyle = '#e0607e'; ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x - mw, y + mh * 0.3 - mh - 2, mw * 2, mh * 0.35); ctx.restore(); }
  if (st.gold && oo > 0.2) { ctx.fillStyle = '#ffd34a'; ctx.fillRect(x + mw * 0.35, y + mh * 0.3 - mh * 0.9, mw * 0.25, mh * 0.35); }
}

// ---------- ГОША ----------
const G = { skin: '#e9b68c', tank: '#f4f1e8', pants: '#3d4a6e', dark: '#241812', hair: '#3a2a22' };
const STUB = Array.from({ length: 46 }, (_, i) => { const a = 0.35 + (i / 46) * 2.45, r = 62 + (n1(i + 3) * 30); return [Math.cos(a) * r, 20 + Math.sin(a) * r * 0.75]; }).filter(p => p[1] > 30);
function tailPts(st) {
  const P = [], N = 26;
  for (let i = 0; i <= N; i++) {
    const t = i / N, wob = Math.sin(t * 5 + (st.time || 0) * 3) * 18 * t;
    let x = wob + (st.curl || 0) * Math.sin(t * 9) * 40 * t, y = 430 + t * 270;
    if (t > 0.65) { const q = (t - 0.65) / 0.35, a = q * (2.4 + (st.cork || 0) * 6); x += (Math.sin(a) * 60 - 0) * q * (st.tailDir || 1); y -= (1 - Math.cos(a)) * 40 * q; }
    x += (st.tailX || 0) * t * t;
    P.push([x, y, lerp(90, 14, Math.pow(t, 0.8))]);
  }
  return P;
}
function slipper(ctx, x, y, rot, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  rr(ctx, -40, -14, 80, 28, 14); sh(ctx, '#b0473a', OUT, 4);
  ctx.save(); rr(ctx, -40, -14, 80, 28, 14); ctx.clip(); ctx.strokeStyle = '#ecd0a6'; ctx.lineWidth = 4;
  for (let i = -40; i < 44; i += 12) { ctx.beginPath(); ctx.moveTo(i, -14); ctx.lineTo(i, 14); ctx.stroke(); }
  for (let j = -10; j < 14; j += 10) { ctx.beginPath(); ctx.moveTo(-40, j); ctx.lineTo(40, j); ctx.stroke(); } ctx.restore();
  rr(ctx, -40, -14, 80, 28, 14); sh(ctx, null, OUT, 4);
  ctx.restore();
}
function gosha(ctx, x, y, s, st = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (st.sx || 1), s * (st.sy || 1)); if (st.rot) ctx.rotate(st.rot);
  const T = st.time || 0;
  // хвост
  if (!st.headOnly) {
    const P = tailPts(st);
    const L = [], R = [];
    for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; L.push([P[i][0] - dy / d * P[i][2], P[i][1] + dx / d * P[i][2]]); R.push([P[i][0] + dy / d * P[i][2], P[i][1] - dx / d * P[i][2]]); }
    const tip = P[P.length - 1];
    if (st.slipperBehind && !st.noSlipper) slipper(ctx, tip[0] + 10, tip[1] + 8, 0.3);
    ctx.beginPath(); ctx.moveTo(-88, 330); for (const p of L) ctx.lineTo(p[0], p[1]); for (const p of R.reverse()) ctx.lineTo(p[0], p[1]); ctx.lineTo(88, 330); ctx.closePath();
    const g = ctx.createLinearGradient(0, 330, 0, 700); g.addColorStop(0, G.pants); g.addColorStop(0.45, G.pants); g.addColorStop(0.8, 'rgba(61,74,110,.55)'); g.addColorStop(1, 'rgba(61,74,110,0.1)');
    sh(ctx, g, G.dark, 4);
    // колени-складки
    ctx.beginPath(); ctx.moveTo(-40, 400); ctx.quadraticCurveTo(-20, 410, -5, 398); ctx.moveTo(30, 404); ctx.quadraticCurveTo(45, 412, 60, 400); sh(ctx, null, G.dark, 3);
    if (!st.slipperBehind && !st.noSlipper) slipper(ctx, tip[0] + 6, tip[1] + 10, -0.25);
    // туловище (майка)
    ctx.beginPath(); ctx.moveTo(-70, 100); ctx.bezierCurveTo(-120, 150, -125, 270, -90, 335); ctx.lineTo(90, 335); ctx.bezierCurveTo(125, 270, 120, 150, 70, 100); ctx.closePath(); sh(ctx, G.skin, G.dark, 4);
    ctx.beginPath(); ctx.moveTo(-62, 112); ctx.lineTo(-52, 160); ctx.quadraticCurveTo(0, 200, 52, 160); ctx.lineTo(62, 112); ctx.lineTo(84, 125); ctx.bezierCurveTo(118, 190, 118, 280, 92, 335); ctx.lineTo(-92, 335); ctx.bezierCurveTo(-118, 280, -118, 190, -84, 125); ctx.closePath(); sh(ctx, G.tank, G.dark, 4);
    // пятна кетчупа
    ell(ctx, -38, 222, 17, 13, 0.4); ctx.fillStyle = '#e2554a'; ctx.fill(); ell(ctx, -26, 234, 6, 5); ctx.fill();
    ell(ctx, 86, 292, 10, 13); ctx.fill();
    // руки
    const aL = st.armL || [0.35, -0.5], aR = st.armR || [-0.35, 0.5];
    const pL = arm(-92, 135, aL[0], aL[1], 95, 88), pR = arm(92, 135, aR[0], aR[1], 95, 88);
    limb(ctx, pL, 36, G.skin); hand(ctx, pL[2], 23, G.skin);
    limb(ctx, pR, 36, G.skin); hand(ctx, pR[2], 23, G.skin);
    if (st.tailCover) { ell(ctx, 88, 292, 30, 22, 0.4); sh(ctx, G.skin, G.dark, 3); }
  }
  // голова (как лысый дядька из референса)
  ell(ctx, -90, 10, 15, 24); sh(ctx, G.skin, G.dark, 4); ell(ctx, 90, 10, 15, 24); sh(ctx, G.skin, G.dark, 4);
  ctx.beginPath(); ctx.moveTo(-92, -10); ctx.bezierCurveTo(-96, -120, 96, -120, 92, -10); ctx.bezierCurveTo(92, 70, 60, 118, 0, 118); ctx.bezierCurveTo(-60, 118, -92, 70, -92, -10); ctx.closePath(); sh(ctx, G.skin, G.dark, 5);
  ell(ctx, -22, -78, 34, 13, -0.25); ctx.fillStyle = 'rgba(255,240,220,.45)'; ctx.fill();
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 92, 0); ctx.quadraticCurveTo(sx * 104, -30, sx * 88, -52); ctx.quadraticCurveTo(sx * 96, -30, sx * 80, -40); ctx.quadraticCurveTo(sx * 90, -18, sx * 84, 2); ctx.closePath(); sh(ctx, G.hair, G.dark, 3); }
  ctx.beginPath(); ctx.moveTo(-40, 112); ctx.quadraticCurveTo(0, 128, 40, 112); sh(ctx, null, G.dark, 3);
  // волосинки
  const nh = st.hairs ?? 3;
  for (let i = 0; i < nh; i++) { const hx = [-16, 0, 16][i]; ctx.beginPath(); ctx.moveTo(hx, -92); ctx.bezierCurveTo(hx - 4, -124, hx + 20, -132, hx + 11, -114); ctx.bezierCurveTo(hx + 4, -106, hx, -116, hx + 6, -120); sh(ctx, null, i === 2 && st.grey ? '#b8b8b8' : G.hair, 4); }
  // щетина
  ctx.fillStyle = 'rgba(70,45,30,.55)'; for (const p of STUB) { ell(ctx, p[0] * 0.85, p[1] + 14, 2.4, 2.4); ctx.fill(); }
  if (st.blush) { ctx.fillStyle = `rgba(230,90,90,${0.45 * st.blush})`; ell(ctx, -56, 40, 20, 11); ctx.fill(); ell(ctx, 56, 40, 20, 11); ctx.fill(); }
  // глаза
  const E = st.eye || {}; const lid = Math.max(E.lid ?? 0.3, blink(T, 0.2));
  eye(ctx, -34, -6, 21, 19, { ...E, lid, crease: 1 }, G.skin, 5); eye(ctx, 34, -6, 21, 19, { ...E, lid, crease: 1 }, G.skin, 5);
  if (E.tear) { ctx.fillStyle = 'rgba(120,200,255,.95)'; for (const sx of [-1, 1]) { ell(ctx, sx * 40, 34 + (T * 60 % 30), 6, 10); ctx.fill(); } }
  if (E.hearts) for (const sx of [-1, 1]) heart(ctx, sx * 34 + 5, -9, 6, '#ff4f7a');
  // брови
  const b = st.brow || { c: 0, o: 0 };
  ctx.strokeStyle = G.hair; ctx.lineWidth = 11; ctx.lineCap = 'round';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * 60, -36 + b.o); ctx.quadraticCurveTo(sx * 38, -46 + b.o * 0.4 + b.c * 0.4, sx * 14, -36 + b.c); ctx.stroke(); }
  // нос
  ell(ctx, 0, 26, 19, 15); sh(ctx, '#e3977c', G.dark, 4); ell(ctx, -6, 21, 6, 4); ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill();
  // рот
  mouthShape(ctx, 0, 66, 38, st.mouth || { type: 'flat', o: 0 }, G.dark);
  if (st.headphones) { ctx.beginPath(); ctx.arc(0, -10, 118, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = '#222'; ctx.lineWidth = 14; ctx.stroke(); for (const sx of [-1, 1]) { rr(ctx, sx * 112 - 18, -30, 36, 60, 14); sh(ctx, '#e0405a', OUT, 4); } }
  ctx.restore();
}
function heart(ctx, x, y, r, col) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); ctx.fillStyle = col; ctx.fill(); }

// ---------- ЛИЗА ----------
const LZ = { skin: '#f6cba8', hair: '#ff8fb8', hoodie: '#9aa4b5', pants: '#3f5aa8' };
function lizaHead(ctx, st, T) {
  // пучок + карандаш
  ctx.save(); ctx.translate(18, -128); ctx.rotate(0.5); rr(ctx, -6, -55, 12, 70, 3); sh(ctx, '#ffd24a', OUT, 3); ctx.restore();
  ell(ctx, 0, -118, 44, 38); sh(ctx, LZ.hair, OUT, 4);
  ctx.beginPath(); ctx.arc(-10, -118, 22, 3.5, 5.5); sh(ctx, null, '#d96d98', 3);
  ell(ctx, -80, 8, 13, 19); sh(ctx, LZ.skin); ell(ctx, 80, 8, 13, 19); sh(ctx, LZ.skin);
  ell(ctx, 0, 0, 82, 88); sh(ctx, LZ.skin, OUT, 5);
  // чёлка/волосы
  ctx.beginPath(); ctx.moveTo(-84, 10); ctx.bezierCurveTo(-92, -70, -40, -96, 0, -92); ctx.bezierCurveTo(50, -96, 92, -70, 84, 10); ctx.lineTo(70, -30); ctx.quadraticCurveTo(40, -40, 30, -62); ctx.quadraticCurveTo(0, -36, -30, -58); ctx.quadraticCurveTo(-50, -30, -72, -28); ctx.closePath(); sh(ctx, LZ.hair, OUT, 4);
  const E = st.eye || {}; const lid = Math.max(E.lid ?? 0.42, blink(T, 0.8));
  // круги под глазами
  ctx.strokeStyle = 'rgba(120,80,150,.55)'; ctx.lineWidth = 5; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * 33, 10, 26, 0.3, Math.PI - 0.3); ctx.stroke(); }
  eye(ctx, -30, -2, 20, 19, { ...E, crease: 1, lid: st.eyeL ?? lid }, LZ.skin, 5); eye(ctx, 30, -2, 20, 19, { ...E, crease: 1, lid: st.eyeR ?? lid }, LZ.skin, 5);
  const br = st.brow || 0; ctx.strokeStyle = '#b5517a'; ctx.lineWidth = LW(5);
  ctx.beginPath(); ctx.moveTo(-52, -42); ctx.lineTo(-16, -42); ctx.stroke(); ctx.beginPath(); ctx.moveTo(16, -42 - br); ctx.lineTo(52, -44 - br * 1.2); ctx.stroke();
  ctx.fillStyle = 'rgba(190,110,70,.6)'; for (const [fx, fy] of [[-44, 30], [-36, 36], [-52, 34], [44, 30], [36, 36], [52, 34], [-6, 22], [6, 22]]) { ell(ctx, fx, fy, 2.6, 2.6); ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-3, 18); ctx.quadraticCurveTo(6, 26, -2, 30); sh(ctx, null, OUT, 3);
  mouthShape(ctx, 0, 54, 30, st.mouth || { type: 'flat', o: 0 });
}
function liza(ctx, x, y, s, st = {}) {
  const T = st.time || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.translate(0, 300); ctx.rotate(st.lie || 0); ctx.translate(0, -300);
  // корпус худи
  const sl = st.shrug || 0;
  ctx.beginPath(); ctx.moveTo(-60, 70); ctx.bezierCurveTo(-120, 90 - sl * 30, -130, 200, -125, 330); ctx.lineTo(125, 330); ctx.bezierCurveTo(130, 200, 120, 90, 60, 70); ctx.closePath(); sh(ctx, LZ.hoodie, OUT, 5);
  ctx.beginPath(); ctx.moveTo(-50, 75); ctx.quadraticCurveTo(0, 120, 50, 75); sh(ctx, '#8590a3', OUT, 4);
  ctx.fillStyle = '#4b5263'; ctx.font = '800 22px Subs'; ctx.textAlign = 'center'; ctx.fillText('НЕ БУДИТЬ', 0, 215);
  // руки
  const ph = st.phone ?? 1;
  const aL = st.armL || [0.2, -1.9], aR = st.armR || [-0.15, 1.7];
  const pL = arm(-105, 115 - sl * 30, aL[0], aL[1], 105, 95), pR = arm(105, 115, aR[0], aR[1], 105, 95);
  limb(ctx, pL, 40, LZ.hoodie); hand(ctx, pL[2], 19, LZ.skin);
  if (ph) { ctx.save(); ctx.translate(pR[2][0], pR[2][1] - 30); ctx.rotate(-0.15); rr(ctx, -28, -50, 56, 100, 10); sh(ctx, '#20222c', OUT, 4); rr(ctx, -22, -44, 44, 86, 6); ctx.fillStyle = st.screen ? '#7fb6ff' : '#2a3350'; ctx.fill(); ctx.restore(); }
  limb(ctx, pR, 40, LZ.hoodie); hand(ctx, pR[2], 19, LZ.skin);
  if (st.noodles) { ctx.save(); ctx.translate(pL[2][0] + 10, pL[2][1] - 20); rr(ctx, -30, -30, 60, 66, 10); sh(ctx, '#f2f2f2', OUT, 4); ctx.fillStyle = '#e0403a'; ctx.fillRect(-30, -10, 60, 14); ctx.strokeStyle = '#f5d27a'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 9, -30); ctx.quadraticCurveTo(-10 + i * 9, -60, 0, -90 - (T * 40 % 10)); ctx.stroke(); } ctx.restore(); }
  // голова
  ctx.save(); ctx.translate(0, -10); if (st.headRot) ctx.rotate(st.headRot); lizaHead(ctx, st, T); ctx.restore();
  ctx.restore(); ctx.restore();
}

// ---------- ФИЛЯ ----------
const FUR = Array.from({ length: 64 }, (_, i) => { const a = i / 64 * Math.PI * 2; return [a, (i % 2 ? 92 : 80) + Math.sin(a * 5) * 4]; });
function sushka(ctx, x, y, r = 26) { ell(ctx, x, y, r, r * 0.92); sh(ctx, '#d9a256', OUT, 4); ell(ctx, x, y, r * 0.42, r * 0.38); ctx.fillStyle = '#2a1d18'; ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = LW(3); ctx.stroke(); ctx.fillStyle = '#f2d39a'; for (let i = 0; i < 6; i++) { const a = i + 0.5; ell(ctx, x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .66, 2.2, 2.2); ctx.fill(); } }
function filya(ctx, x, y, s, st = {}) {
  // чёрный худой монстр с белыми глазами (как друг в референсе), сидит на серванте, ноги свисают
  const T = st.time || 0, K = '#0d0b10', RIB = '#2a2532';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const sw = Math.sin(T * 1.7) * 0.06;
  // ноги
  for (const sx of [-1, 1]) { limb(ctx, [[sx * 22, 200], [sx * 34, 330 + sx * 6], [sx * 30 + Math.sin(T * 2 + sx) * 8, 470]], 22, K); rr(ctx, sx * 30 - 26 + Math.sin(T * 2 + sx) * 8, 450, 52, 44, 14); sh(ctx, '#7d7f86', OUT, 3); }
  // туловище
  ctx.beginPath(); ctx.moveTo(-34, 50); ctx.bezierCurveTo(-58, 90, -52, 170, -40, 215); ctx.lineTo(40, 215); ctx.bezierCurveTo(52, 170, 58, 90, 34, 50); ctx.closePath(); sh(ctx, K, OUT, 3);
  ctx.strokeStyle = RIB; ctx.lineWidth = LW(3); ctx.beginPath(); ctx.moveTo(0, 80); ctx.lineTo(0, 200); ctx.stroke();
  for (let i = 0; i < 6; i++) { const yy = 95 + i * 18, w = 34 - i * 2; ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(-w * 0.6, yy - 8, -w, yy + 4); ctx.moveTo(0, yy); ctx.quadraticCurveTo(w * 0.6, yy - 8, w, yy + 4); ctx.stroke(); }
  // руки (длинные, тонкие)
  const pose = st.pose || 'hold';
  const A = { hold: [[0.9, -2.3], [-0.9, 2.3]], clap: [[0.7 - Math.abs(Math.sin(T * 12)) * 0.25, -2.0], [-0.7 + Math.abs(Math.sin(T * 12)) * 0.25, 2.0]], mouth: [[0.9, -2.4], [-0.9, 2.4]], ring: [[1.4, -2.9], [-0.4, 0.3]], idle: [[0.3, -0.2], [-0.3, 0.2]], pull: [[0.3, -0.2], [-0.2, 1.9]] }[pose] || [[0.3, -0.2], [-0.3, 0.2]];
  const pL = arm(-38, 70, A[0][0], A[0][1], 115, 110), pR = arm(38, 70, A[1][0], A[1][1], 115, 110);
  const fingers = (p, dir) => { ctx.strokeStyle = K; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + dir * 14 + i * 9, p[1] + 20 - Math.abs(i) * 4); ctx.stroke(); } };
  limb(ctx, pL, 15, K); limb(ctx, pR, 15, K);
  if (st.sushka !== false && pose !== 'ring' && pose !== 'idle') { const sp = pose === 'mouth' ? [0, 62] : [(pL[2][0] + pR[2][0]) / 2, (pL[2][1] + pR[2][1]) / 2]; sushka(ctx, sp[0], sp[1], 22); }
  if (st.falling !== undefined) sushka(ctx, 30, 100 + st.falling * 600, 22);
  fingers(pL, 1); fingers(pR, -1);
  // голова-капюшон
  ctx.save(); ctx.rotate(sw); ctx.translate(0, -14); ctx.scale(1.22, 1.22);
  ctx.beginPath(); ctx.moveTo(-40, 70); ctx.bezierCurveTo(-78, 40, -76, -84, 0, -86); ctx.bezierCurveTo(76, -84, 78, 40, 40, 70); ctx.closePath(); sh(ctx, K, OUT, 3);
  // глаза (белые, без белков-контуров, как в референсе)
  const E = st.eye || {}; const lid = Math.max(E.lid ?? 0.12, blink(T, 0.5)), tw = st.twitch ? Math.abs(Math.sin(T * 40)) * 0.4 : 0;
  for (const [sx, l] of [[-1, lid + tw], [1, lid]]) { ctx.save(); ell(ctx, sx * 25, -18, 19, 20); ctx.fillStyle = '#fbfbf6'; ctx.fill(); ctx.clip(); ell(ctx, sx * 24 + (E.dx || 0) * 8, -16 + (E.dy || 0) * 8, 6, 6); ctx.fillStyle = '#000'; ctx.fill(); if (E.tear) { ctx.fillStyle = 'rgba(120,200,255,.6)'; ctx.fillRect(sx * 24 - 17, -10, 34, 14); } ctx.fillStyle = K; ctx.fillRect(sx * 24 - 18, -35, 36, 36 * cl(l)); ctx.restore(); }
  if (E.tear) { ctx.fillStyle = 'rgba(140,210,255,.9)'; ell(ctx, -30, 8 + (T * 50 % 24), 5, 8); ctx.fill(); }
  // рот: красные губы
  const m = (st.mouth || {}).o || 0, ch = st.chew ? (Math.sin(T * 14) * 0.5 + 0.5) * 0.3 : 0, o = Math.max(m, ch);
  if (o > 0.08) { ell(ctx, 0, 30, 14 + o * 6, 3 + o * 14); ctx.fillStyle = '#c8202c'; ctx.fill(); ell(ctx, 0, 30, 8 + o * 4, 1 + o * 9); ctx.fillStyle = '#3a0508'; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(-12, 30); ctx.quadraticCurveTo(0, 26, 12, 29); ctx.strokeStyle = '#c8202c'; ctx.lineWidth = LW(4); ctx.stroke(); }
  // шапка-носок домового
  const hd = st.hatDown || 0;
  ctx.save(); ctx.translate(0, hd * 56);
  const hat = () => { ctx.beginPath(); ctx.moveTo(-60, -60); ctx.bezierCurveTo(-62, -120, 10, -160, 64, -142); ctx.bezierCurveTo(84, -132, 76, -112, 60, -114); ctx.bezierCurveTo(28, -120, 40, -84, 60, -60); ctx.closePath(); };
  hat(); ctx.save(); ctx.clip(); for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#f4f0e6' : '#c8323b'; ctx.fillRect(-80, -170 + i * 15, 200, 15); } ctx.restore(); hat(); sh(ctx, null, OUT, 3);
  rr(ctx, -66, -70, 132, 20, 9); sh(ctx, '#f4f0e6', OUT, 3);
  ctx.restore();
  ctx.restore();
  // бабочка
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(-13, 54); ctx.lineTo(-13, 70); ctx.closePath(); ctx.moveTo(0, 62); ctx.lineTo(13, 54); ctx.lineTo(13, 70); ctx.closePath(); ctx.fillStyle = '#7a1b26'; ctx.fill(); ell(ctx, 0, 62, 4, 4); ctx.fill();
  ctx.restore();
}
// ---------- ТАМАРА ----------
const TM = { skin: '#efb995', hair: '#8a5bc7', coat: '#d9913a' };
const SPOTS = Array.from({ length: 40 }, (_, i) => [(n1(i + 1) - 0.5) * 300, 110 + n1(i + 50) * 300]);
const CURLS = Array.from({ length: 22 }, (_, i) => { const a = Math.PI * (0.95 + i / 21 * 1.1); return [Math.cos(a) * 92, Math.sin(a) * 86 - 6]; });
function tamara(ctx, x, y, s, st = {}) {
  const T = st.time || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (!st.headOnly) {
    // шуба
    ctx.beginPath(); ctx.moveTo(-80, 80); ctx.bezierCurveTo(-170, 100, -190, 300, -175, 430); ctx.lineTo(175, 430); ctx.bezierCurveTo(190, 300, 170, 100, 80, 80); ctx.closePath(); sh(ctx, TM.coat, OUT, 5);
    ctx.save(); ctx.clip(); for (const [sx, sy] of SPOTS) { ell(ctx, sx, sy, 13, 10, sx); ctx.strokeStyle = '#3a220e'; ctx.lineWidth = 6; ctx.stroke(); ell(ctx, sx, sy, 5, 4); ctx.fillStyle = '#7a4a1c'; ctx.fill(); } ctx.restore();
    // халат в цветочек
    ctx.beginPath(); ctx.moveTo(-36, 90); ctx.lineTo(-48, 430); ctx.lineTo(48, 430); ctx.lineTo(36, 90); ctx.closePath(); sh(ctx, '#f3a6c2', OUT, 4);
    ctx.save(); ctx.clip(); ctx.fillStyle = '#fff6a0'; for (let i = 0; i < 12; i++) { ell(ctx, -30 + (i % 3) * 30, 110 + Math.floor(i / 3) * 80, 8, 8); ctx.fill(); } ctx.restore();
    // тетрадь под левой рукой
    if (st.book !== false) { ctx.save(); ctx.translate(-150, 250); ctx.rotate(-0.1); rr(ctx, -60, -80, 120, 160, 8); sh(ctx, '#2f5bbf', OUT, 5); ctx.fillStyle = '#fff'; ctx.font = '800 30px Subs'; ctx.textAlign = 'center'; ctx.fillText('ДОЛГИ', 0, 8); ctx.restore(); }
    const pL = arm(-140, 120, 0.15, -0.9, 110, 100); limb(ctx, pL, 52, TM.coat); hand(ctx, pL[2], 22, TM.skin);
    const aR = st.armR || [-0.3, 0.6]; const pR = arm(140, 120, aR[0], aR[1], 110, 100);
    if (st.open) { ctx.save(); ctx.translate(pR[2][0] - 40, pR[2][1] - 10); rr(ctx, -80, -50, 160, 100, 6); sh(ctx, '#fffdf2', OUT, 4); ctx.strokeStyle = '#7aa0d8'; ctx.lineWidth = 2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-70, -36 + i * 15); ctx.lineTo(70, -36 + i * 15); ctx.stroke(); } ctx.fillStyle = '#c22'; ctx.font = '800 16px Subs'; ctx.fillText('ГОША — 2019', -60, -10); ctx.restore(); }
    limb(ctx, pR, 52, TM.coat); hand(ctx, pR[2], 22, TM.skin);
    if (st.point) { ctx.beginPath(); ctx.moveTo(pR[2][0], pR[2][1]); ctx.lineTo(pR[2][0] + Math.sin(aR[0] + aR[1]) * 40, pR[2][1] + Math.cos(aR[0] + aR[1]) * 40); ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 16; ctx.stroke(); ctx.strokeStyle = TM.skin; ctx.lineWidth = 10; ctx.stroke(); }
    if (st.torch) { ctx.save(); ctx.translate(pR[2][0], pR[2][1] - 18); rr(ctx, -10, -24, 20, 40, 5); sh(ctx, '#333', OUT, 3); ctx.restore(); }
    if (st.pencil) { ctx.save(); ctx.translate(pR[2][0], pR[2][1]); ctx.rotate(-0.8 + Math.sin(T * 10) * 0.2); rr(ctx, -5, -60, 10, 60, 2); sh(ctx, '#ffd24a', OUT, 3); ctx.restore(); }
  }
  // голова
  for (const [cx, cy] of CURLS) { ell(ctx, cx, cy, 30, 30); sh(ctx, TM.hair, OUT, 4); }
  ell(ctx, 0, 6, 92, 96); sh(ctx, TM.skin, OUT, 5);
  for (const [cx, cy] of CURLS.filter((_, i) => i % 2 === 0 && i > 3 && i < 18)) { ell(ctx, cx * 0.75, cy * 0.75 - 12, 26, 24); sh(ctx, TM.hair, OUT, 4); }
  // карандаш за ухом
  if (!st.pencil) { ctx.save(); ctx.translate(90, -30); ctx.rotate(0.9); rr(ctx, -5, -40, 10, 70, 2); sh(ctx, '#ffd24a', OUT, 3); ctx.restore(); }
  const E = st.eye || {}; const lid = Math.max(E.lid ?? 0.15, blink(T, 1.4));
  eye(ctx, -34, 0, 18, 17, { ...E, lid, crease: 1 }, TM.skin, 5); eye(ctx, 34, 0, 18, 17, { ...E, lid, crease: 1 }, TM.skin, 5);
  const gd = st.glasses || 0;
  ctx.strokeStyle = '#5a2a6a'; ctx.lineWidth = LW(6);
  for (const sx of [-1, 1]) { ell(ctx, sx * 34, gd * 36, 30, 26); ctx.fillStyle = 'rgba(220,240,255,.25)'; ctx.fill(); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-4, gd * 36); ctx.lineTo(4, gd * 36); ctx.stroke();
  ctx.strokeStyle = '#d4af37'; ctx.lineWidth = LW(3); ctx.beginPath(); ctx.moveTo(-64, gd * 36); ctx.quadraticCurveTo(-90, 120, -50, 150); ctx.moveTo(64, gd * 36); ctx.quadraticCurveTo(90, 120, 50, 150); ctx.stroke();
  const an = st.angry || 0;
  ctx.strokeStyle = '#4a2050'; ctx.lineWidth = LW(6);
  ctx.beginPath(); ctx.moveTo(-60, -38 - an * 4); ctx.quadraticCurveTo(-36, -54 + an * 6, -12, -36 + an * 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(60, -38 - an * 4); ctx.quadraticCurveTo(36, -54 + an * 6, 12, -36 + an * 12); ctx.stroke();
  ell(ctx, 0, 34, 18, 16); sh(ctx, '#e3a07f', OUT, 4);
  ctx.fillStyle = 'rgba(230,90,110,.35)'; ell(ctx, -58, 40, 18, 10); ctx.fill(); ell(ctx, 58, 40, 18, 10); ctx.fill();
  mouthShape(ctx, 0, 70, 34, { ...(st.mouth || { type: 'talk', o: 0 }), gold: 1 }, '#c4162a');
  ctx.restore();
}
function tamaraFeet(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (const sx of [-1, 1]) { limb(ctx, [[sx * 50, -260], [sx * 55, -40]], 52, '#f3a6c2'); }
  ell(ctx, -60, 0, 62, 30); sh(ctx, '#ffb3d1', OUT, 5); ctx.fillStyle = '#ffd6e8'; for (let i = 0; i < 9; i++) { ell(ctx, -100 + i * 10, -20 + (i % 2) * 6, 10, 10); ctx.fill(); }
  slipper(ctx, 62, 0, 0, 1.4);
  ctx.restore();
}

// ---------- КОМНАТА ----------
const pat = document.createElement('canvas'); pat.width = pat.height = 90; { const p = pat.getContext('2d'); p.fillStyle = '#5a2433'; p.fillRect(0, 0, 90, 90); p.fillStyle = '#62293a'; p.fillRect(0, 0, 45, 90); for (const [x, y] of [[20, 20], [65, 65]]) { p.fillStyle = '#7d3346'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; p.beginPath(); p.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 5, 0, 0, 7); p.fill(); } p.fillStyle = '#c98a5a'; p.beginPath(); p.arc(x, y, 4, 0, 7); p.fill(); } }
const WALL = X.createPattern(pat, 'repeat');
// счётчик: фаза диска = интеграл скорости
const MSPD = T => { const s = SH;
  if (T < s['3'].t0) return 0.5; if (T < s['3'].t1) return 4 + (Math.sin(T * 9) > 0.3 ? 10 : 0); if (T < s['10a'].t0) return 2;
  if (T < s['10b'].t1) return 9; if (T < s['16'].t0) return 4; if (T < s['16'].t1) return 25; if (T < s['18a'].t0) return 5;
  if (T < s['18a'].t1) return 5 * (1 - (T - s['18a'].t0) / (s['18a'].t1 - s['18a'].t0)); if (T < s['18e'].t0) return 0; if (T < s['21'].t0) return 6; if (T < s['22'].t0) return 30; return 8 + Math.sin(T * 8) * 5; };
const MPH = []; { let p = 0; for (let i = 0; i <= 60 * 120; i++) { MPH.push(p); p += MSPD(i / 120) / 120 * 2; } }
const mphase = T => MPH[Math.min(MPH.length - 1, Math.max(0, Math.floor(T * 120)))];
function meter(ctx, T, smoke) {
  ctx.save(); ctx.translate(62, 790);
  rr(ctx, -46, -74, 92, 148, 8); sh(ctx, '#1d1d24', OUT, 4);
  rr(ctx, -34, 30, 68, 20, 3); ctx.fillStyle = '#0c0c10'; ctx.fill();
  ctx.fillStyle = '#e8e8e8'; ctx.font = '800 13px Subs'; ctx.textAlign = 'center'; ctx.fillText('0 4 7 1 9', 0, 45);
  ell(ctx, 0, -22, 32, 32); sh(ctx, '#2d3440', OUT, 4);
  ell(ctx, 0, -18, 26, 6); sh(ctx, '#c9cfd8', OUT, 2);
  const ph = mphase(T), mx = Math.cos(ph) * 24, front = Math.sin(ph) > 0;
  if (front) { ctx.fillStyle = '#e02a2a'; ctx.fillRect(mx - 3, -21, 6, 5); }
  ell(ctx, -10, -32, 10, 7, -0.6); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill();
  ctx.fillStyle = '#bbb'; ctx.font = '800 9px Subs'; ctx.fillText('СО-И446', 0, 64);
  if (smoke) for (let i = 0; i < 6; i++) { const k = ((T * 0.8 + i / 6) % 1); ctx.fillStyle = `rgba(200,200,210,${0.5 * (1 - k) * smoke})`; ell(ctx, Math.sin(k * 6 + i) * 10, -70 - k * 120, 10 + k * 26, 10 + k * 26); ctx.fill(); }
  ctx.restore();
}
function room(ctx, W) {
  const T = W.T;
  ctx.fillStyle = WALL; ctx.fillRect(-700, -500, 2500, 1880);
  // плинтус, пол
  ctx.fillStyle = '#4a2e24'; ctx.fillRect(-700, 1380, 2500, 1200); ctx.strokeStyle = '#3a2219'; ctx.lineWidth = 4; for (let y = 1420; y < 2500; y += 55) { ctx.beginPath(); ctx.moveTo(-700, y); ctx.lineTo(1800, y); ctx.stroke(); }
  ctx.fillStyle = '#4a3523'; ctx.fillRect(-700, 1360, 2500, 26);
  ell(ctx, 640, 1660, 430, 120); sh(ctx, '#7c2e3a', OUT, 4); ell(ctx, 640, 1660, 360, 92); sh(ctx, null, '#c4874a', 6); ell(ctx, 640, 1660, 200, 50); sh(ctx, '#9a3b46', '#c4874a', 4);
  // окно
  rr(ctx, 600, 210, 270, 360, 6); sh(ctx, '#d6cdec', OUT, 5);
  const sky = ctx.createLinearGradient(0, 230, 0, 550); sky.addColorStop(0, '#121a44'); sky.addColorStop(1, '#2b3a78'); rr(ctx, 618, 228, 234, 324, 3); ctx.fillStyle = sky; ctx.fill();
  ell(ctx, 790, 300, 44, 44); ctx.fillStyle = '#f3efc9'; ctx.fill(); ctx.fillStyle = '#fff'; for (const [sx, sy] of [[650, 260], [700, 330], [660, 450], [820, 470], [740, 250]]) { ell(ctx, sx, sy, 2.5, 2.5); ctx.fill(); }
  ctx.fillStyle = '#d6cdec'; ctx.fillRect(731, 228, 8, 324); ctx.fillRect(618, 380, 234, 8);
  const fl = W.curtain || 0;
  for (const sx of [0, 1]) { ctx.beginPath(); const x0 = sx ? 870 : 600, dir = sx ? 1 : -1; ctx.moveTo(x0, 190); ctx.lineTo(x0 + dir * 60, 190); ctx.quadraticCurveTo(x0 + dir * (70 + fl * 40 * Math.sin(T * 20 + sx)), 400, x0 + dir * (55 + fl * 80), 600 - fl * 120); ctx.lineTo(x0 - dir * (10 + fl * 90), 600 - fl * 160); ctx.closePath(); sh(ctx, '#7a2e4a', OUT, 4); }
  rr(ctx, 570, 180, 330, 16, 6); sh(ctx, '#c9a26a', OUT, 3);
  // батарея + носки
  rr(ctx, 630, 760, 210, 130, 8); sh(ctx, '#aeb6c8', OUT, 4); ctx.strokeStyle = '#7c8499'; ctx.lineWidth = 4; for (let x = 650; x < 830; x += 22) { ctx.beginPath(); ctx.moveTo(x, 775); ctx.lineTo(x, 875); ctx.stroke(); }
  const sk = W.socks || 0; [['#3fa86a', 660], ['#e0b13a', 720], ['#d8323b', 785]].forEach(([c, sx], i) => { ctx.save(); ctx.translate(sx + sk * (40 + i * 60), 760 - sk * (120 + i * 40)); ctx.rotate(sk * (2 + i)); rr(ctx, -12, 0, 24, 60, 8); sh(ctx, c, OUT, 3); ctx.restore(); });
  // ковёр на стене
  rr(ctx, 320, 500, 250, 450, 6); sh(ctx, '#8e2f3a', OUT, 5); rr(ctx, 340, 520, 210, 410, 4); sh(ctx, null, '#e0a55a', 5);
  for (let i = 0; i < 4; i++) { const cy = 570 + i * 100; ctx.beginPath(); ctx.moveTo(445, cy - 40); ctx.lineTo(500, cy); ctx.lineTo(445, cy + 40); ctx.lineTo(390, cy); ctx.closePath(); sh(ctx, '#c9563f', '#e0a55a', 4); ell(ctx, 445, cy, 9, 9); ctx.fillStyle = '#f0d080'; ctx.fill(); }
  if (W.paper) { ctx.save(); ctx.translate(445, 360); ctx.rotate(-0.06); rr(ctx, -95, -40, 190, 80, 2); sh(ctx, '#fafaf0', OUT, 3); ctx.fillStyle = '#222'; ctx.font = '800 26px Subs'; ctx.textAlign = 'center'; ctx.fillText('ВОЮ', 0, -6); ctx.fillText('НА ЗАКАЗ', 0, 24); ctx.restore(); }
  // дверь
  rr(ctx, 110, 545, 235, 845, 4); sh(ctx, '#4a3326', OUT, 5);
  const op = W.door || 0;
  ctx.fillStyle = '#0d0a16'; ctx.fillRect(126, 560, 203, 820);
  if (op > 0) { const g = ctx.createRadialGradient(228, 700, 20, 228, 900, 500); g.addColorStop(0, `rgba(255,220,140,${0.5 * op})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(126, 560, 203, 820); }
  { const w = 203 * (1 - op * 0.85); ctx.save(); ctx.beginPath(); ctx.rect(126, 560, w, 820); sh(ctx, '#7a5440', OUT, 4); if (w > 60) { rr(ctx, 146, 600, w - 40, 330, 6); sh(ctx, null, '#5a3c2c', 5); rr(ctx, 146, 980, w - 40, 360, 6); sh(ctx, null, '#5a3c2c', 5); ell(ctx, 126 + w - 28, 980, 12, 12); sh(ctx, '#d6b04a', OUT, 3); } ctx.restore(); }
  meter(ctx, T, W.smoke);
  // сервант (шкаф)
  rr(ctx, 860, 390, 260, 990, 6); sh(ctx, '#6a4532', OUT, 5);
  rr(ctx, 880, 420, 220, 420, 4); sh(ctx, '#38506a', OUT, 4);
  const rat = W.rattle ? Math.sin(T * 80) * 3 : 0;
  ctx.strokeStyle = '#bfe6ff'; ctx.lineWidth = 4; for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const gx = 905 + i * 52 + (i % 2 ? rat : -rat), gy = 520 + r * 120; ctx.beginPath(); ctx.moveTo(gx - 14, gy - 40); ctx.lineTo(gx - 8, gy); ctx.lineTo(gx + 8, gy); ctx.lineTo(gx + 14, gy - 40); ctx.closePath(); ctx.stroke(); }
  ctx.fillStyle = '#5a3a2a'; for (let i = 0; i < 3; i++) { rr(ctx, 880, 870 + i * 165, 220, 145, 4); sh(ctx, '#5f3d2c', OUT, 4); ell(ctx, 990, 940 + i * 165, 10, 10); sh(ctx, '#d6b04a', OUT, 3); }
  // торшер
  ctx.strokeStyle = OUT; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(820, 1380); ctx.lineTo(820, 800); ctx.stroke(); ctx.strokeStyle = '#8b6a4a'; ctx.lineWidth = 7; ctx.stroke(); ell(ctx, 820, 1382, 45, 12); sh(ctx, '#5a4030', OUT, 3);
  ctx.beginPath(); ctx.moveTo(770, 800); ctx.lineTo(870, 800); ctx.lineTo(845, 705); ctx.lineTo(795, 705); ctx.closePath(); sh(ctx, W.lamp > 0.5 ? '#ffc070' : '#a87a4a', OUT, 4);
  ctx.strokeStyle = '#c98a3a'; ctx.lineWidth = 3; for (let x = 774; x < 870; x += 9) { ctx.beginPath(); ctx.moveTo(x, 800); ctx.lineTo(x + Math.sin(T * 3 + x) * 2, 822); ctx.stroke(); }
  // диван
  rr(ctx, 290, 960, 680, 230, 30); sh(ctx, '#56688a', OUT, 5); ctx.strokeStyle = '#46587a'; ctx.lineWidth = 5; for (let x = 350; x < 960; x += 70) { ctx.beginPath(); ctx.moveTo(x, 990); ctx.lineTo(x, 1160); ctx.stroke(); }
  rr(ctx, 270, 1060, 60, 260, 20); sh(ctx, '#4d5f80', OUT, 5); rr(ctx, 930, 1060, 60, 260, 20); sh(ctx, '#4d5f80', OUT, 5);
  rr(ctx, 300, 1150, 660, 70, 14); sh(ctx, '#e9e3d6', OUT, 4); rr(ctx, 300, 1215, 660, 150, 10); sh(ctx, '#5f7193', OUT, 5);
  // тумбочка + кольцевая лампа
  rr(ctx, 205, 1225, 120, 160, 6); sh(ctx, '#6a4532', OUT, 4); rr(ctx, 218, 1250, 94, 50, 4); sh(ctx, '#5f3d2c', OUT, 3);
  ctx.strokeStyle = OUT; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(265, 1225); ctx.lineTo(265, 1145); ctx.stroke();
  ctx.beginPath(); ctx.arc(265, 1080, 62, 0, 7); ctx.strokeStyle = OUT; ctx.lineWidth = 22; ctx.stroke(); ctx.strokeStyle = W.ring ? '#ffffff' : '#555a66'; ctx.lineWidth = 14; ctx.stroke();
  // скотч
  if (W.tape) { ctx.save(); ctx.strokeStyle = '#e8d9a8'; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(360, 1385); ctx.lineTo(60, 1920); ctx.stroke(); ctx.strokeStyle = '#c9b98a'; ctx.lineWidth = 2; ctx.stroke(); ctx.translate(170, 1700); ctx.rotate(-1.05); ctx.fillStyle = '#e8d9a8'; ctx.fillRect(-70, -22, 140, 44); ctx.fillStyle = '#222'; ctx.font = '800 30px Subs'; ctx.textAlign = 'center'; ctx.fillText('ГОША', 0, 11); ctx.restore();
    ctx.strokeStyle = 'rgba(220,235,255,.5)'; ctx.lineWidth = 4; for (let i = 0; i < 3; i++) { ctx.beginPath(); const yy = 1500 + i * 60, sx = (T * 120 + i * 50) % 200; for (let k = 0; k < 6; k++) ctx.lineTo(sx + k * 20 - 30, yy + Math.sin(k + T * 6) * 8); ctx.stroke(); } }
}
function blanket(ctx, W) {
  // одеяло поверх лежащей/сидящей Лизы
  const x0 = W.lizaLie > 0.5 ? 440 : 600;
  ctx.beginPath(); ctx.moveTo(x0, 1225); ctx.bezierCurveTo(x0 - 10, 1120, x0 + 60, 1095, x0 + 160, 1105); ctx.bezierCurveTo(800, 1095, 940, 1110, 955, 1225); ctx.closePath(); sh(ctx, '#c98a5e', OUT, 5);
  ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(120,60,30,.5)'; ctx.lineWidth = 6; for (let x = 300; x < 1000; x += 40) { ctx.beginPath(); ctx.moveTo(x, 1080); ctx.lineTo(x - 60, 1240); ctx.stroke(); } ctx.restore();
}

// ---------- сцена ----------
function lights(ctx, W) {
  // ночная темнота + тёплый торшер + холодный призрак + кольцевая лампа
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(${Math.round(lerp(255, 50, W.dark))},${Math.round(lerp(225, 38, W.dark))},${Math.round(lerp(215, 60, W.dark))},1)`; ctx.fillRect(-800, -600, 2800, 3200); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (W.lamp > 0) { const g = ctx.createRadialGradient(820, 760, 10, 820, 800, 520); g.addColorStop(0, `rgba(255,170,80,${0.45 * W.lamp})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(200, 200, 1300, 1400); }
  if (W.ring) { const g = ctx.createRadialGradient(265, 1080, 20, 265, 1080, 800); g.addColorStop(0, 'rgba(240,245,255,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(-600, 200, 1800, 1800); }
  if (W.gosha && W.glow > 0) { const [gx, gy] = W.gosha; const g = ctx.createRadialGradient(gx, gy + 150, 30, gx, gy + 150, 520); g.addColorStop(0, `rgba(90,210,255,${0.35 * W.glow})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(gx - 600, gy - 500, 1200, 1300); }
  ctx.restore();
}
function drawWorld(ctx, cam, W, vp = [0, 0, 1080, 1920]) {
  const [vx, vy, vw, vh] = vp, k = vw / 1080; Z = cam.z * k;
  ctx.save(); ctx.beginPath(); ctx.rect(vx, vy, vw, vh); ctx.clip();
  ctx.setTransform(Z, 0, 0, Z, vx + vw / 2 - cam.x * Z + (cam.sx || 0), vy + vh / 2 - cam.y * Z + (cam.sy || 0));
  room(ctx, W);
  if (W.tam && W.tam.atDoor) tamara(ctx, ...W.tam.p, W.tam.st);
  if (W.liza) liza(ctx, ...W.liza.p, W.liza.st);
  blanket(ctx, W);
  if (W.lizaFront) liza(ctx, ...W.lizaFront.p, W.lizaFront.st);
  if (W.tam && !W.tam.atDoor) tamara(ctx, ...W.tam.p, W.tam.st);
  if (W.tamFeet) tamaraFeet(ctx, ...W.tamFeet);
  if (W.filya) filya(ctx, ...W.filya.p, W.filya.st);
  lights(ctx, W);
  if (W.g) { // призрак — на отдельном слое, полупрозрачный, светится
    LX.setTransform(1, 0, 0, 1, 0, 0); LX.clearRect(0, 0, 1080, 1920); LX.setTransform(ctx.getTransform());
    LX.shadowColor = '#7fe3ff'; LX.shadowBlur = 0; gosha(LX, ...W.g.p, W.g.st);
    if (W.g.clipY !== undefined) { LX.globalCompositeOperation = 'destination-out'; LX.fillStyle = '#000'; LX.fillRect(-500, W.g.clipY, 2500, 2000); LX.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = (W.g.a ?? 0.88) * 0.9; ctx.shadowColor = 'rgba(130,225,255,.95)'; ctx.shadowBlur = 40 * k; ctx.drawImage(lay, 0, 0); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.globalAlpha = (W.g.a ?? 0.88) * 0.25; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(lay, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.restore();
    if (W.g.slipperOnly) { ctx.save(); slipper(ctx, W.g.slipperOnly[0], W.g.slipperOnly[1], -0.25, W.g.p[2]); ctx.restore(); }
  }
  if (W.after) W.after(ctx);
  ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
}
window.drawWorld = drawWorld;

// ---------- субтитры ----------
function wrap(t) { const w = t.split(' '); if (t.length <= 20) return [t]; let best = [t], bd = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '); const d = Math.abs(a.length - b.length); if (d < bd) { bd = d; best = [a, b]; } } return best; }
function subs(T) {
  if (window.NOSUB) return;
  const l = TL.lines.find(l => T >= l.t0 - 0.03 && T < l.t1 + 0.12); if (!l) return;
  const L = wrap(l.text); X.font = '800 64px Subs'; X.textAlign = 'center'; X.lineJoin = 'round';
  L.forEach((s, i) => { const y = 1250 + (i - (L.length - 1) / 2) * 80; X.strokeStyle = '#000'; X.lineWidth = 12; X.strokeText(s, 540, y); X.fillStyle = '#fff'; X.fillText(s, 540, y); });
}

window.SHOT = (T) => TL.shots.find(s => T >= s.t0 && T < s.t1) || TL.shots[TL.shots.length - 1];

await import('./preview.js');
window.frame = (T, q = 0.92) => {
  X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#000'; X.fillRect(0, 0, 1080, 1920);
  if (T < 0) { const s = window.PREV[-T](3.3); drawWorld(X, s.cam, s.W); }
  const v = X.createRadialGradient(540, 960, 600, 540, 960, 1250); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  return C.toDataURL('image/jpeg', q);
};
window.ready = true;
