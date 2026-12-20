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
const LW = px => px * 1.15 / Z;
const OUT = '#1c130f';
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
const STUB = Array.from({ length: 46 }, (_, i) => { const a = 0.35 + (i / 46) * 2.45, r = 62 + (n1(i + 3) * 30); return [Math.cos(a) * r, 20 + Math.sin(a) * r * 0.75]; }).filter(p => p[1] > 30);
function tailPts(st) {
  const P = [], N = 26;
  for (let i = 0; i <= N; i++) {
    const t = i / N, wob = Math.sin(t * 5 + (st.time || 0) * 3) * 18 * t;
    let x = wob + (st.curl || 0) * Math.sin(t * 9) * 40 * t, y = 470 + t * 300;
    if (t > 0.65) { const q = (t - 0.65) / 0.35, a = q * (2.4 + (st.cork || 0) * 6); x += (Math.sin(a) * 60 - 0) * q * (st.tailDir || 1); y -= (1 - Math.cos(a)) * 40 * q; }
    x += (st.tailX || 0) * t * t;
    P.push([x, y, lerp(84, 14, Math.pow(t, 0.8))]);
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
// ---------- ОБЩЕЕ ЛИЦО В СТИЛЕ РЕФЕРЕНСА ----------
const INK = '#1c130f';
function headPath(ctx, o) {
  const c = o.cheek, j = o.jaw, ch = o.chin, top = o.top || -150;
  ctx.beginPath(); ctx.moveTo(0, top);
  ctx.bezierCurveTo(c * 0.75, top, c, top + 40, c, -55); ctx.lineTo(c * 0.99, 25);
  ctx.quadraticCurveTo(c * 0.97, 70, j, 95); ctx.quadraticCurveTo(j * 0.75, 128, ch, 134); ctx.lineTo(-ch, 134);
  ctx.quadraticCurveTo(-j * 0.75, 128, -j, 95); ctx.quadraticCurveTo(-c * 0.97, 70, -c * 0.99, 25); ctx.lineTo(-c, -55);
  ctx.bezierCurveTo(-c, top + 40, -c * 0.75, top, 0, top); ctx.closePath();
}
function almond(ctx, cx, cy, w, h, E, skin, side) {
  const P = () => { ctx.beginPath(); ctx.moveTo(cx - w / 2, cy + 3); ctx.bezierCurveTo(cx - w / 4, cy - h, cx + w / 4, cy - h, cx + w / 2, cy - 1); ctx.bezierCurveTo(cx + w / 4, cy + h * 0.62, cx - w / 4, cy + h * 0.62, cx - w / 2, cy + 3); };
  const lid = cl(E.lid ?? 0.3);
  P(); ctx.fillStyle = '#fffdf6'; ctx.fill();
  ctx.save(); P(); ctx.clip();
  if (E.tear) { ctx.fillStyle = 'rgba(110,190,255,.6)'; ctx.fillRect(cx - w, cy + h * 0.05, w * 2, h); }
  const px = cx + (E.dx || 0) * w * 0.27, py = cy - h * 0.08 + (E.dy || 0) * h * 0.25, pr = h * 0.52 * (E.big || 1);
  ell(ctx, px, py, pr, pr); ctx.fillStyle = '#3a2414'; ctx.fill(); ell(ctx, px, py, pr * 0.55, pr * 0.55); ctx.fillStyle = '#0c0705'; ctx.fill();
  ell(ctx, px - pr * 0.35, py - pr * 0.4, pr * 0.28, pr * 0.28); ctx.fillStyle = '#fff'; ctx.fill();
  if (E.hearts) heart(ctx, px, py, pr * 0.8, '#ff4f7a');
  if (lid > 0.02) { const d = lid * h * 1.7; ctx.fillStyle = skin; ctx.fillRect(cx - w, cy - h * 1.2, w * 2, h * 0.2 + d); ctx.save(); ctx.translate(0, d); ctx.beginPath(); ctx.moveTo(cx - w / 2, cy + 3); ctx.bezierCurveTo(cx - w / 4, cy - h, cx + w / 4, cy - h, cx + w / 2, cy - 1); ctx.strokeStyle = INK; ctx.lineWidth = LW(5); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  P(); ctx.strokeStyle = INK; ctx.lineWidth = LW(3); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - w / 2 - 2, cy + 3); ctx.bezierCurveTo(cx - w / 4, cy - h, cx + w / 4, cy - h, cx + w / 2 + 2, cy - 1); ctx.lineWidth = LW(6); ctx.lineCap = 'round'; ctx.stroke();
  if (E.lash) { ctx.lineWidth = LW(4); const ox = cx + side * w / 2; ctx.beginPath(); ctx.moveTo(ox, cy - 1); ctx.lineTo(ox + side * 9, cy - 9); ctx.moveTo(ox - side * 5, cy - h * 0.55); ctx.lineTo(ox + side * 2, cy - h * 0.95); ctx.stroke(); }
}
function face(ctx, o, st, T) {
  const E = { ...(st.eye || {}) }; E.lid = Math.max(E.lid ?? o.lid ?? 0.3, blink(T, o.seed || 0));
  // уши
  for (const sx of [-1, 1]) { const c = o.cheek; ctx.beginPath(); ctx.moveTo(sx * (c - 2), -28); ctx.quadraticCurveTo(sx * (c + 20), -34, sx * (c + 16), -2); ctx.quadraticCurveTo(sx * (c + 14), 22, sx * (c - 2), 18); sh(ctx, o.skin, INK, 4); ctx.beginPath(); ctx.moveTo(sx * (c + 2), -16); ctx.quadraticCurveTo(sx * (c + 10), -10, sx * (c + 4), 8); sh(ctx, null, INK, 3); }
  if (o.backHair) o.backHair(ctx);
  headPath(ctx, o); ctx.fillStyle = o.skin; ctx.fill();
  ctx.save(); headPath(ctx, o); ctx.clip(); ctx.beginPath(); ctx.moveTo(o.cheek * 0.5, -170); ctx.quadraticCurveTo(o.cheek * 0.85, 10, o.chin * 0.3, 150); ctx.lineTo(300, 150); ctx.lineTo(300, -170); ctx.fillStyle = o.shade; ctx.fill();
  if (st.blush) { ctx.fillStyle = `rgba(225,80,80,${0.4 * st.blush})`; ell(ctx, -48, 42, 22, 12); ctx.fill(); ell(ctx, 48, 42, 22, 12); ctx.fill(); }
  ctx.restore();
  headPath(ctx, o); sh(ctx, null, INK, 4);
  // веснушки/щетина
  if (o.dots) { ctx.fillStyle = o.dots; for (const [dx, dy] of (o.fem ? DOTS.slice(0, 4).concat(DOTS.slice(7, 11)) : DOTS)) { ell(ctx, dx * o.cheek / 70, dy, 2.6, 2.6); ctx.fill(); } }
  // глаза
  const ew = o.ew || 46, eh = o.eh || 20;
  almond(ctx, -o.eyeX, -8, ew, eh, { ...E, lash: o.fem }, o.skin, -1); almond(ctx, o.eyeX, -8, ew, eh, { ...E, lash: o.fem }, o.skin, 1);
  if (E.tear && E.drops !== false) { ctx.fillStyle = 'rgba(120,200,255,.95)'; for (const sx of [-1, 1]) { const k = (T * 1.6 + (sx > 0 ? .5 : 0)) % 1; ell(ctx, sx * (o.eyeX + 8), 14 + k * 60, 6, 9); ctx.fill(); } }
  // брови
  const b = st.brow || { c: 0, o: 0 };
  ctx.strokeStyle = o.browCol || INK; ctx.lineWidth = LW(o.browW || 6); ctx.lineCap = 'round';
  for (const sx of [-1, 1]) { const x0 = sx * (o.eyeX + ew * 0.62), x1 = sx * (o.eyeX - ew * 0.5); ctx.beginPath(); ctx.moveTo(x0, -34 + b.o); ctx.quadraticCurveTo(sx * o.eyeX, -50 + (b.o + b.c) * 0.5, x1, -38 + b.c); ctx.stroke(); }
  // нос
  if (o.nose === 'round') { ell(ctx, 0, 34, 24, 20); sh(ctx, o.noseCol, INK, 4); ell(ctx, -7, 28, 7, 5); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); }
  else { ctx.beginPath(); ctx.moveTo(6, -6); ctx.quadraticCurveTo(15, 28, 17, 40); ctx.quadraticCurveTo(12, 49, -1, 47); sh(ctx, null, INK, 4); }
  mouthShape(ctx, 0, o.mouthY || 82, o.mouthW || 26, { ...(st.mouth || { type: 'flat', o: 0 }), gold: o.gold }, o.lip || INK);
  if (o.front) o.front(ctx);
}
const DOTS = [[-58, 46], [-50, 54], [-62, 60], [-44, 64], [-54, 70], [-40, 48], [-66, 38], [58, 46], [50, 54], [62, 60], [44, 64], [54, 70], [40, 48], [66, 38], [-14, 112], [0, 116], [14, 112], [-30, 100], [30, 100]];
function mitt(ctx, p, r, col) { ell(ctx, p[0], p[1], r * 1.1, r); sh(ctx, col, INK, 4); ctx.beginPath(); ctx.moveTo(p[0] - r * 0.4, p[1] - r * 0.2); ctx.lineTo(p[0] + r * 0.3, p[1] - r * 0.2); sh(ctx, null, INK, 3); }

// ---------- ГОША: мужик как в референсе (торчащие волосы, щетина), полупрозрачный ----------
const G = { skin: '#c99062', shade: '#ae764b', tank: '#f1eee6', tankSh: '#d9d4c8', pants: '#3a4566', dark: INK, hair: '#2a1b15' };
const SPIKES = [[-90, -40, -116, -96], [-84, -76, -110, -136], [-66, -108, -84, -176], [-42, -128, -54, -196], [-14, -138, -16, -206], [14, -138, 20, -204], [42, -128, 58, -192], [66, -108, 90, -168], [84, -76, 114, -128], [90, -40, 118, -88]];
function goshaHair(ctx, st) {
  ctx.beginPath(); ctx.moveTo(-96, -20); for (let i = 0; i < SPIKES.length; i++) { const [bx, by, tx, ty] = SPIKES[i]; const nx = SPIKES[i + 1]; ctx.lineTo(tx + (st.hairUp || 0) * tx * 0.1, ty - (st.hairUp || 0) * 30); ctx.lineTo(nx ? (bx + nx[0]) / 2 : 96, nx ? (by + nx[1]) / 2 : -20); }
  ctx.quadraticCurveTo(70, -100, 40, -92); ctx.quadraticCurveTo(10, -78, -10, -96); ctx.quadraticCurveTo(-50, -84, -70, -70); ctx.quadraticCurveTo(-90, -50, -96, -20); ctx.closePath();
  sh(ctx, G.hair, INK, 4);
  ctx.strokeStyle = '#4a352a'; ctx.lineWidth = LW(3); for (const [bx, by, tx, ty] of SPIKES.slice(1, -1)) { ctx.beginPath(); ctx.moveTo(bx * 0.8, by * 0.85); ctx.lineTo(tx * 0.85, ty * 0.82); ctx.stroke(); }
  if (st.grey) { const [bx, by, tx, ty] = SPIKES[4]; ctx.beginPath(); ctx.moveTo(bx - 16, by + 10); ctx.lineTo(tx, ty); ctx.lineTo(bx + 16, by + 10); ctx.closePath(); sh(ctx, '#d8d8d8', INK, 3); }
  if (st.lostSpike) { ctx.save(); headPath(ctx, { cheek: 92, jaw: 74, chin: 32 }); ctx.restore(); }
}
function gosha(ctx, x, y, s, st = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (st.sx || 1), s * (st.sy || 1)); if (st.rot) ctx.rotate(st.rot);
  const T = st.time || 0;
  if (!st.headOnly) {
    // хвост-ноги
    const P = tailPts(st), L = [], R = [];
    for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; L.push([P[i][0] - dy / d * P[i][2], P[i][1] + dx / d * P[i][2]]); R.push([P[i][0] + dy / d * P[i][2], P[i][1] - dx / d * P[i][2]]); }
    const tip = P[P.length - 1];
    if (st.slipperBehind && !st.noSlipper) slipper(ctx, tip[0] + 10, tip[1] + 8, 0.3);
    ctx.beginPath(); ctx.moveTo(-82, 460); for (const p of L) ctx.lineTo(p[0], p[1]); for (const p of R.reverse()) ctx.lineTo(p[0], p[1]); ctx.lineTo(82, 460); ctx.closePath();
    const g = ctx.createLinearGradient(0, 460, 0, 860); g.addColorStop(0, G.pants); g.addColorStop(0.5, G.pants); g.addColorStop(0.85, 'rgba(58,69,102,.5)'); g.addColorStop(1, 'rgba(58,69,102,.08)');
    sh(ctx, g, INK, 4);
    ctx.beginPath(); ctx.moveTo(0, 470); ctx.lineTo(0, 560); ctx.moveTo(-50, 530); ctx.quadraticCurveTo(-30, 540, -15, 528); sh(ctx, null, INK, 3);
    if (!st.slipperBehind && !st.noSlipper) slipper(ctx, tip[0] + 6, tip[1] + 10, -0.25);
    // шея
    rr(ctx, -24, 100, 48, 110, 10); sh(ctx, G.skin, INK, 4); ctx.fillStyle = G.shade; ctx.fillRect(-22, 112, 44, 26);
    // майка-алкоголичка
    ctx.beginPath(); ctx.moveTo(-60, 192); ctx.bezierCurveTo(-112, 196, -118, 230, -112, 300); ctx.bezierCurveTo(-110, 380, -96, 430, -88, 470); ctx.lineTo(88, 470); ctx.bezierCurveTo(96, 430, 110, 380, 112, 300); ctx.bezierCurveTo(118, 230, 112, 196, 60, 192); ctx.closePath(); sh(ctx, G.skin, INK, 4);
    ctx.beginPath(); ctx.moveTo(-54, 196); ctx.lineTo(-48, 248); ctx.quadraticCurveTo(0, 290, 48, 248); ctx.lineTo(54, 196); ctx.lineTo(80, 198); ctx.bezierCurveTo(86, 240, 100, 260, 108, 290); ctx.bezierCurveTo(108, 380, 96, 430, 88, 470); ctx.lineTo(-88, 470); ctx.bezierCurveTo(-96, 430, -108, 380, -108, 290); ctx.bezierCurveTo(-100, 260, -86, 240, -80, 198); ctx.closePath(); sh(ctx, G.tank, INK, 4);
    ctx.save(); ctx.clip(); ctx.fillStyle = G.tankSh; ctx.beginPath(); ctx.moveTo(40, 190); ctx.quadraticCurveTo(70, 330, 50, 480); ctx.lineTo(200, 480); ctx.lineTo(200, 190); ctx.fill(); ctx.restore();
    ell(ctx, -40, 330, 17, 12, 0.4); ctx.fillStyle = '#d64a3c'; ctx.fill(); ell(ctx, -26, 342, 6, 5); ctx.fill(); ell(ctx, 86, 410, 9, 12); ctx.fill();
    // руки
    const aL = st.armL || [0.2, -0.3], aR = st.armR || [-0.2, 0.3];
    const pL = arm(-100, 215, aL[0], aL[1], 135, 125), pR = arm(100, 215, aR[0], aR[1], 135, 125);
    limb(ctx, pL, 42, G.skin); mitt(ctx, pL[2], 25, G.skin); limb(ctx, pR, 42, G.skin); mitt(ctx, pR[2], 25, G.skin);
    if (st.tailCover) { ell(ctx, 88, 410, 30, 22, 0.4); sh(ctx, G.pants, INK, 3); }
  }
  face(ctx, { skin: G.skin, shade: G.shade, cheek: 78, jaw: 66, chin: 30, eyeX: 34, dots: 'rgba(60,30,15,.7)', seed: 0.2, lid: 0.3 }, st, T);
  goshaHair(ctx, st);
  if (st.headphones) { ctx.beginPath(); ctx.arc(0, -40, 112, Math.PI * 1.05, Math.PI * 1.95); ctx.strokeStyle = '#222'; ctx.lineWidth = 14; ctx.stroke(); for (const sx of [-1, 1]) { rr(ctx, sx * 96 - 20, -40, 40, 66, 14); sh(ctx, '#d8364c', INK, 4); } }
  ctx.restore();
}
function heart(ctx, x, y, r, col) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.9); ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.4, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); ctx.fillStyle = col; ctx.fill(); }

// ---------- ЛИЗА ----------
const LZ = { skin: '#e9b48c', shade: '#d39a72', hair: '#f28fb3', hairSh: '#d9719a', hoodie: '#8e98ab', hoodSh: '#78839a' };
function lizaFace(ctx, st, T) {
  face(ctx, { skin: LZ.skin, shade: LZ.shade, cheek: 68, jaw: 50, chin: 20, eyeX: 30, ew: 42, eh: 19, fem: 1, seed: 0.8, lid: 0.42, dots: 'rgba(160,80,50,.55)', mouthW: 22, mouthY: 84,
    backHair: c => { c.beginPath(); c.moveTo(-82, -40); c.quadraticCurveTo(-96, 60, -70, 120); c.lineTo(70, 120); c.quadraticCurveTo(96, 60, 82, -40); c.closePath(); sh(c, LZ.hairSh, INK, 4); },
    front: c => {
      // круги под глазами
      c.strokeStyle = 'rgba(110,60,120,.5)'; c.lineWidth = LW(4); for (const sx of [-1, 1]) { c.beginPath(); c.arc(sx * 30, 2, 24, 0.5, Math.PI - 0.5); c.stroke(); }
      // волосы: шапка + чёлка + пучок с карандашом
      c.save(); c.translate(20, -200); c.rotate(0.45); rr(c, -6, -50, 12, 72, 3); sh(c, '#f2c94c', INK, 3); c.fillStyle = '#f4a3a3'; c.fillRect(-6, -50, 12, 10); c.restore();
      ell(c, 0, -190, 46, 38); sh(c, LZ.hair, INK, 4); c.beginPath(); c.arc(-8, -192, 24, 3.4, 5.6); sh(c, null, LZ.hairSh, 3);
      c.beginPath(); c.moveTo(-74, 10); c.bezierCurveTo(-84, -110, -40, -158, 0, -156); c.bezierCurveTo(50, -158, 86, -110, 74, 10); c.quadraticCurveTo(68, -50, 40, -80); c.quadraticCurveTo(10, -60, -30, -96); c.quadraticCurveTo(-50, -60, -74, 10); c.closePath(); sh(c, LZ.hair, INK, 4);
      c.beginPath(); c.moveTo(-30, -96); c.quadraticCurveTo(-46, -66, -62, -40); c.moveTo(40, -80); c.quadraticCurveTo(56, -56, 62, -30); sh(c, null, LZ.hairSh, 3);
    } }, st, T);
}
function liza(ctx, x, y, s, st = {}) {
  const T = st.time || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.save(); ctx.translate(0, 420); ctx.rotate(st.lie || 0); ctx.translate(0, -420);
  const sl = st.shrug || 0;
  rr(ctx, -20, 100, 40, 100, 8); sh(ctx, LZ.skin, INK, 4);
  // капюшон и худи
  ctx.beginPath(); ctx.moveTo(-70, 190); ctx.quadraticCurveTo(0, 150, 70, 190); ctx.quadraticCurveTo(0, 250, -70, 190); sh(ctx, LZ.hoodSh, INK, 4);
  ctx.beginPath(); ctx.moveTo(-60, 192 - sl * 25); ctx.bezierCurveTo(-118, 198 - sl * 30, -124, 300, -120, 470); ctx.lineTo(120, 470); ctx.bezierCurveTo(124, 300, 118, 198, 60, 192); ctx.closePath(); sh(ctx, LZ.hoodie, INK, 4);
  ctx.save(); ctx.clip(); ctx.fillStyle = LZ.hoodSh; ctx.beginPath(); ctx.moveTo(50, 190); ctx.quadraticCurveTo(80, 330, 60, 480); ctx.lineTo(200, 480); ctx.lineTo(200, 190); ctx.fill(); ctx.restore();
  ctx.beginPath(); ctx.moveTo(-18, 210); ctx.lineTo(-22, 270); ctx.moveTo(18, 210); ctx.lineTo(22, 270); sh(ctx, null, INK, 3);
  ctx.fillStyle = '#3d4352'; ctx.font = '800 22px Subs'; ctx.textAlign = 'center'; ctx.fillText('НЕ БУДИТЬ', 0, 330);
  const aL = st.armL || [0.25, -1.9], aR = st.armR || [-0.2, 1.75];
  const pL = arm(-104, 225 - sl * 25, aL[0], aL[1], 130, 115), pR = arm(104, 225, aR[0], aR[1], 130, 115);
  limb(ctx, pL, 48, LZ.hoodie); mitt(ctx, pL[2], 22, LZ.skin);
  if (st.phone ?? 1) { ctx.save(); ctx.translate(pR[2][0] - 6, pR[2][1] - 34); ctx.rotate(-0.12); rr(ctx, -27, -50, 54, 98, 9); sh(ctx, '#1d1f27', INK, 4); rr(ctx, -21, -44, 42, 84, 5); ctx.fillStyle = st.screen ? '#86b8ff' : '#28304a'; ctx.fill(); ctx.restore(); }
  limb(ctx, pR, 48, LZ.hoodie); mitt(ctx, pR[2], 22, LZ.skin);
  if (st.noodles) { ctx.save(); ctx.translate(pL[2][0] + 10, pL[2][1] - 20); rr(ctx, -30, -30, 60, 66, 10); sh(ctx, '#f2f2f2', INK, 4); ctx.fillStyle = '#e0403a'; ctx.fillRect(-30, -10, 60, 14); ctx.strokeStyle = '#f5d27a'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 9, -30); ctx.quadraticCurveTo(-10 + i * 9, -60, 0, -90 - (T * 40 % 10)); ctx.stroke(); } ctx.restore(); }
  ctx.save(); if (st.headRot) ctx.rotate(st.headRot); lizaFace(ctx, st, T); ctx.restore();
  ctx.restore(); ctx.restore();
}

// ---------- ФИЛЯ: чёрный монстр-друг как в референсе ----------
function sushka(ctx, x, y, r = 26) { ell(ctx, x, y, r, r * 0.92); sh(ctx, '#d9a256', INK, 4); ell(ctx, x, y, r * 0.42, r * 0.38); ctx.fillStyle = '#2a1d18'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = LW(3); ctx.stroke(); ctx.fillStyle = '#f2d39a'; for (let i = 0; i < 6; i++) { const a = i + 0.5; ell(ctx, x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .66, 2.2, 2.2); ctx.fill(); } }
function filya(ctx, x, y, s, st = {}) {
  const T = st.time || 0, K = '#0b090c', RIB = '#2c2730';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  // ноги (сидит на серванте, свисают)
  if (st.sit) for (const sx of [-1, 1]) limb(ctx, [[sx * 26, 300], [sx * 40, 330], [sx * 36 + Math.sin(T * 2 + sx) * 10, 560], [sx * 50 + Math.sin(T * 2 + sx) * 10, 575]], 20, K);
  else for (const sx of [-1, 1]) { limb(ctx, [[sx * 28, 290], [sx * 34, 470], [sx * 30, 640], [sx * 58, 640]], 22, K); }
  // тело-капюшон: голова переходит в плечи без шеи
  ctx.beginPath(); ctx.moveTo(-58, 300); ctx.bezierCurveTo(-60, 230, -96, 140, -92, 60); ctx.bezierCurveTo(-104, -40, -84, -132, 0, -134); ctx.bezierCurveTo(84, -132, 104, -40, 92, 60); ctx.bezierCurveTo(96, 140, 60, 230, 58, 300); ctx.closePath(); sh(ctx, K, INK, 3);
  ctx.strokeStyle = RIB; ctx.lineWidth = LW(3); ctx.beginPath(); ctx.moveTo(0, 120); ctx.lineTo(0, 290); ctx.stroke();
  for (let i = 0; i < 7; i++) { const yy = 135 + i * 22, w = 52 - i * 3; ctx.beginPath(); ctx.moveTo(0, yy); ctx.quadraticCurveTo(-w * 0.6, yy - 10, -w, yy + 6); ctx.moveTo(0, yy); ctx.quadraticCurveTo(w * 0.6, yy - 10, w, yy + 6); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 104); ctx.lineTo(-18, 94); ctx.lineTo(-18, 114); ctx.closePath(); ctx.moveTo(0, 104); ctx.lineTo(18, 94); ctx.lineTo(18, 114); ctx.closePath(); ctx.fillStyle = '#6e1f2a'; ctx.fill(); ell(ctx, 0, 104, 5, 5); ctx.fill();
  // глаза: маленькие белые, без обводки
  const E = st.eye || {}, bl = blink(T, 0.5), tw = st.twitch ? Math.abs(Math.sin(T * 40)) * 0.5 : 0;
  if (st.pose !== 'cover') for (const [sx, k] of [[-1, tw], [1, 0]]) { const h = 15 * (1 - cl(Math.max(bl, E.lid || 0) + k)); ell(ctx, sx * 32, -30, 14 * (E.big || 1), Math.max(1.5, h) * (E.big || 1)); ctx.fillStyle = '#f6f4ec'; ctx.fill(); if (h > 4) { ell(ctx, sx * 32 + (E.dx || 0) * 6, -30 + (E.dy || 0) * 6, 5, 5); ctx.fillStyle = '#000'; ctx.fill(); } if (E.tear) { ctx.fillStyle = 'rgba(140,210,255,.9)'; ell(ctx, sx * 34, -26 + (T * 50 % 30), 4, 7); ctx.fill(); } }
  // красный рот
  const m = (st.mouth || {}).o || 0, ch = st.chew ? (Math.sin(T * 14) * 0.5 + 0.5) * 0.3 : 0, o = Math.max(m, ch);
  if (o > 0.08) { ell(ctx, 0, 22, 16 + o * 6, 3 + o * 13); ctx.fillStyle = '#b8202a'; ctx.fill(); ell(ctx, 0, 22, 10 + o * 4, 1 + o * 8); ctx.fillStyle = '#2a0406'; ctx.fill(); ctx.fillStyle = '#f2efe6'; ctx.fillRect(-8 - o * 3, 22 - (1 + o * 8), 16 + o * 6, 3 + o * 2); }
  else { ctx.beginPath(); ctx.moveTo(-14, 22); ctx.quadraticCurveTo(0, 18, 14, 21); ctx.strokeStyle = '#b8202a'; ctx.lineWidth = LW(5); ctx.stroke(); }
  // руки: очень длинные и тонкие
  const pose = st.pose || 'hold', q = Math.abs(Math.sin(T * 12));
  const A = { hold: [[0.75, -2.1], [-0.75, 2.1]], mouth: [[0.85, -2.3], [-0.85, 2.3]], clap: [[0.55 - q * 0.2, -1.85], [-0.55 + q * 0.2, 1.85]], ring: [[1.5, -3.0], [-0.3, 0.2]], idle: [[0.25, -0.15], [-0.25, 0.15]], cover: [[1.2, -2.85], [-1.2, 2.85]], phone: [[0.9, -1.6], [-0.9, 1.6]] }[pose] || [[0.25, -0.15], [-0.25, 0.15]];
  const pL = arm(-70, 90, A[0][0], A[0][1], 160, 150), pR = arm(70, 90, A[1][0], A[1][1], 160, 150);
  limb(ctx, pL, 15, K); limb(ctx, pR, 15, K);
  const fingers = (p, dir) => { ctx.strokeStyle = K; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = -1; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + dir * (12 + i * 4) + i * 5, p[1] + 24 - Math.abs(i) * 5); ctx.stroke(); } };
  if (st.sushka !== false && (pose === 'hold' || pose === 'clap')) sushka(ctx, (pL[2][0] + pR[2][0]) / 2, (pL[2][1] + pR[2][1]) / 2 + 4, 24);
  if (st.sushka !== false && pose === 'mouth') sushka(ctx, 0, 8, 22);
  if (st.falling !== undefined) sushka(ctx, 40, 40 + st.falling * 600, 24);
  if (pose === 'phone') { const c = [(pL[2][0] + pR[2][0]) / 2, (pL[2][1] + pR[2][1]) / 2]; rr(ctx, c[0] - 40, c[1] - 26, 80, 52, 8); sh(ctx, '#1d1f27', INK, 4); ell(ctx, c[0] - 26, c[1] - 14, 5, 5); ctx.fillStyle = '#e33'; ctx.fill(); }
  fingers(pL, 1); fingers(pR, -1);
  ctx.restore();
}

// ---------- ТАМАРА ----------
const TM = { skin: '#e0a47c', shade: '#c88a62', hair: '#8a5bc7', coat: '#d9913a' };
const SPOTS = Array.from({ length: 40 }, (_, i) => [(n1(i + 1) - 0.5) * 300, 110 + n1(i + 50) * 300]);
const CURLS = Array.from({ length: 22 }, (_, i) => { const a = Math.PI * (0.95 + i / 21 * 1.1); return [Math.cos(a) * 92, Math.sin(a) * 86 - 6]; });
function tamara(ctx, x, y, s, st = {}) {
  const T = st.time || 0;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (!st.headOnly) {
    ctx.save(); ctx.translate(0, 115); ctx.scale(1.12, 1.12);
    rr(ctx, -28, -30, 56, 90, 10); sh(ctx, TM.skin, INK, 4);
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
    ctx.restore();
  }
  // голова — в манере референса (крупный круглый нос, тяжёлые веки)
  const gd = st.glasses || 0, an = st.angry || 0;
  const perm = c => { for (const [cx, cy] of CURLS) { ell(c, cx * 1.05, cy * 1.25 - 40, 32, 32); sh(c, TM.hair, INK, 4); } };
  face(ctx, { skin: TM.skin, shade: TM.shade, cheek: 86, jaw: 80, chin: 44, eyeX: 36, ew: 40, eh: 18, seed: 1.4, lid: st.eye?.lid ?? 0.35, nose: 'round', noseCol: '#d9826a', lip: '#b3122a', gold: 1, mouthW: 30, mouthY: 90, fem: 1, browCol: '#4a2050', browW: 7,
    backHair: perm,
    front: c => {
      for (const [cx, cy] of CURLS.filter((_, i) => i > 2 && i < 19)) { ell(c, cx * 0.92, cy * 1.1 - 66, 28, 26); sh(c, TM.hair, INK, 4); }
      if (!st.pencil) { c.save(); c.translate(88, -70); c.rotate(0.9); rr(c, -5, -40, 10, 70, 2); sh(c, '#ffd24a', INK, 3); c.restore(); }
      c.fillStyle = 'rgba(230,90,110,.35)'; ell(c, -56, 46, 18, 10); c.fill(); ell(c, 56, 46, 18, 10); c.fill();
      c.strokeStyle = '#5a2a6a'; c.lineWidth = LW(6);
      for (const sx of [-1, 1]) { ell(c, sx * 36, -8 + gd * 40, 30, 26); c.fillStyle = 'rgba(220,240,255,.22)'; c.fill(); c.stroke(); }
      c.beginPath(); c.moveTo(-6, -8 + gd * 40); c.lineTo(6, -8 + gd * 40); c.stroke();
      c.strokeStyle = '#d4af37'; c.lineWidth = LW(3); c.beginPath(); c.moveTo(-66, -8 + gd * 40); c.quadraticCurveTo(-96, 130, -50, 170); c.moveTo(66, -8 + gd * 40); c.quadraticCurveTo(96, 130, 50, 170); c.stroke();
    } }, { ...st, brow: { c: an * 14, o: -an * 6 } }, T);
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
const pat = document.createElement('canvas'); pat.width = 120; pat.height = 160; { const p = pat.getContext('2d'); p.fillStyle = '#5c2633'; p.fillRect(0, 0, 120, 160); p.fillStyle = '#672b3a'; p.fillRect(0, 0, 60, 160); p.fillStyle = 'rgba(0,0,0,.12)'; p.fillRect(58, 0, 4, 160); p.fillRect(118, 0, 2, 160);
  const rose = (x, y) => { p.fillStyle = '#7e3446'; p.beginPath(); p.arc(x, y, 9, 0, 7); p.fill(); p.strokeStyle = '#94455a'; p.lineWidth = 2; p.beginPath(); p.arc(x, y, 5, 0, 5); p.stroke(); p.fillStyle = '#4f5a32'; p.beginPath(); p.ellipse(x - 10, y + 8, 6, 3, -0.6, 0, 7); p.fill(); }; rose(30, 40); rose(90, 120); }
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
  TX.setTransform(1, 0, 0, 1, 0, 0); TX.clearRect(0, 0, 1080, 1920); TX.setTransform(ctx.getTransform()); room(TX, W);
  { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const bl = cl((Z - 1.3) * 1.6, 0, 4) * k; if (bl > 0.3) ctx.filter = `blur(${bl}px)`; ctx.drawImage(tmp, 0, 0); ctx.restore(); }
  if (W.tam && W.tam.atDoor) tamara(ctx, ...W.tam.p, W.tam.st);
  if (W.liza) liza(ctx, ...W.liza.p, W.liza.st);
  blanket(ctx, W);
  if (W.lizaFront) liza(ctx, ...W.lizaFront.p, W.lizaFront.st);
  if (W.tam && !W.tam.atDoor) tamara(ctx, ...W.tam.p, W.tam.st);
  if (W.tamFeet) tamaraFeet(ctx, ...W.tamFeet);
  lights(ctx, W);
  if (W.filya) filya(ctx, ...W.filya.p, W.filya.st);
  if (W.g) { // призрак — на отдельном слое, полупрозрачный, светится
    LX.setTransform(1, 0, 0, 1, 0, 0); LX.clearRect(0, 0, 1080, 1920); LX.setTransform(ctx.getTransform());
    LX.shadowColor = '#7fe3ff'; LX.shadowBlur = 0; gosha(LX, ...W.g.p, W.g.st);
    if (W.g.clipY !== undefined) { LX.globalCompositeOperation = 'destination-out'; LX.fillStyle = '#000'; LX.fillRect(-500, W.g.clipY, 2500, 2000); LX.globalCompositeOperation = 'source-over'; }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = (W.g.a ?? 0.9); ctx.shadowColor = 'rgba(130,225,255,.95)'; ctx.shadowBlur = 40 * k; ctx.drawImage(lay, 0, 0); ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
    ctx.restore();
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
