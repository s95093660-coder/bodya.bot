// «Над каждым человеком появился таймер»: голограмма-таймер, улица, прохожие, робот, магазин «ВОЛЬТ».
// Подключается после lib.js, env.js, chars.js, objs.js.

const MONO = '"DejaVu Sans Mono", "Liberation Mono", monospace';
const TC_LONG = '#3FE0D0', TC_MID = '#7DFFB0', TC_AMB = '#FFC14D';
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');
const fmt = v => { v = Math.max(0, v); const h = Math.floor(v / 3600), m = Math.floor(v / 60) % 60, s = v % 60; return [h, m, s].map(x => String(x).padStart(2, '0')).join(':'); };
// показание таймера с нулём в Z: цифра N горит в [Z − N; Z − N + 1)
const tval = (Z, t) => Math.ceil(Z - t - 1e-6);
const tsince = (Z, t) => tval(Z, t) - (Z - t);  // сколько прошло с последней смены цифры

// ---------- голограмма-таймер ----------
// (x, y) — центр капсулы, w — ширина. o: Z (момент нуля), t, asm (0..1 сборка), a (прозрачность), noise (цифры не читаются)
function capsule(t, x, y, w, o = {}) {
  const h = w * 0.32, a = o.a === undefined ? 1 : o.a;
  if (a <= 0.01) return;
  const Z = o.Z, popT = Z !== undefined ? t - Z : -1;
  if (popT >= 0) { capsulePop(t, x, y, w, popT, a); return; }
  const v = Z !== undefined ? tval(Z, t) : 99999, since = Z !== undefined ? tsince(Z, t) : 1;
  const col = o.col || (v > 3600 ? TC_LONG : v >= 60 ? TC_MID : TC_AMB), c = rgb(col);
  const asm = o.asm === undefined ? 1 : clamp(o.asm);
  const pulse = v <= 10 ? 1 + 0.5 * Math.pow(1 - clamp(since), 3) : 1;
  y += Math.sin(t * Math.PI + x * 0.01) * h * 0.04;
  ctx.save(); ctx.globalAlpha = a;
  // сборка: частицы слетаются к контуру
  if (asm < 1) {
    for (let i = 0; i < 26; i++) {
      const ang = R(i * 7.1) * Math.PI * 2, d = (1 - ease(asm * 1.25)) * w * (0.6 + R(i * 3.3) * 0.9);
      const px = x + Math.cos(ang) * (w * 0.45 + d), py = y + Math.sin(ang) * (h * 0.45 + d * 0.6);
      ctx.fillStyle = `rgba(${c},${0.9 * clamp(asm * 3)})`; ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    }
  }
  const fk = clamp((asm - 0.3) / 0.35); // рамка
  if (fk <= 0) { ctx.restore(); return; }
  let gx = 0; if (asm > 0.62 && asm < 0.8) gx = (R(Math.floor(t * 30)) - 0.5) * w * 0.18; // глитч
  ctx.translate(x + gx, y);
  glow(0, 0, w * 0.75, `rgba(${c},${0.35 * fk * pulse})`);
  rr(-w / 2, -h / 2, w * fk, h, h / 2); ctx.fillStyle = `rgba(8,22,34,${0.62 * fk})`; ctx.fill(); ctx.fillStyle = `rgba(${c},${0.16 * fk})`; ctx.fill();
  ctx.save(); rr(-w / 2, -h / 2, w, h, h / 2); ctx.clip();
  ctx.fillStyle = `rgba(${c},.10)`; for (let yy = -h / 2; yy < h / 2; yy += Math.max(2, h / 9)) ctx.fillRect(-w / 2, yy, w, Math.max(1, h / 40));
  const sy = ((t * 0.8) % 1) * h - h / 2; ctx.fillStyle = `rgba(${c},.18)`; ctx.fillRect(-w / 2, sy, w, h * 0.08);
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, h / 2); ctx.lineWidth = Math.max(1.5, h * 0.06); ctx.strokeStyle = `rgba(${c},${fk})`; ctx.stroke();
  ctx.lineWidth = Math.max(1, h * 0.025); ctx.strokeStyle = `rgba(255,255,255,${0.55 * fk})`; ctx.stroke();
  // искры по краям
  for (let i = 0; i < 6; i++) { const k = ((t * 0.35 + R(i * 5.7)) % 1), ang = k * Math.PI * 2; ctx.fillStyle = `rgba(${c},${0.8 * fk})`; ctx.fillRect(Math.cos(ang) * w * 0.52 - 1.5, Math.sin(ang) * h * 0.62 - 1.5, 3, 3); }
  // цифры
  if (asm > 0.7) {
    const size = h * 0.56; ctx.font = `700 ${size}px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const s = (o.noise || asm < 1) ? null : fmt(v), prev = s && v >= 0 ? fmt(v + 1) : null;
    const cw = size * 0.61, x0 = -cw * 3.5;
    ctx.save(); rr(-w / 2, -h / 2, w, h, h / 2); ctx.clip();
    ctx.shadowColor = col; ctx.shadowBlur = size * 0.5 * pulse;
    for (let i = 0; i < 8; i++) {
      let ch; if (!s) ch = o.noise ? '▮▯'[(Math.floor(t * 12 + i * 3) + i) % 2] : String(Math.floor(R(Math.floor(t * 30) + i * 13) * 10));
      else ch = s[i];
      if (o.noise) { ctx.fillStyle = `rgba(${c},${0.35 + 0.3 * R(i + Math.floor(t * 8))})`; ctx.fillRect(x0 + i * cw - cw * 0.3, -size * 0.3, cw * 0.6, size * 0.6); continue; }
      const fx = x0 + i * cw;
      const flipK = clamp(since / 0.133);
      if (s && prev && prev[i] !== s[i] && flipK < 1) {
        ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - flipK)})`; ctx.fillText(prev[i], fx, flipK * size * 0.8);
        ctx.fillStyle = mixC('#ffffff', col, 0.25); ctx.fillText(ch, fx, -(1 - flipK) * size * 0.55);
      } else { ctx.fillStyle = mixC('#ffffff', col, 0.35); ctx.fillText(ch, fx, 0); }
    }
    ctx.restore();
  }
  ctx.restore();
}
// ноль: пиксельное конфетти за 8 кадров, затем гаснет
function capsulePop(t, x, y, w, k, a = 1) {
  const h = w * 0.32; if (k > 1.2) return;
  ctx.save(); ctx.globalAlpha = a;
  if (k < 0.1) { // «00:00:00» держится 3 кадра
    ctx.translate(x, y); glow(0, 0, w * 0.9, `rgba(${rgb(TC_AMB)},.6)`); rr(-w / 2, -h / 2, w, h, h / 2); ctx.fillStyle = `rgba(${rgb(TC_AMB)},.25)`; ctx.fill(); ctx.lineWidth = h * 0.06; ctx.strokeStyle = TC_AMB; ctx.stroke();
    ctx.font = `700 ${h * 0.56}px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = TC_AMB; ctx.shadowBlur = h * 0.4; ctx.fillStyle = '#fff4d6'; ctx.fillText('00:00:00', 0, 0);
    ctx.restore(); return;
  }
  const q = (k - 0.1) / 1.1, cols = [TC_AMB, TC_LONG, TC_MID, '#ffffff', '#ff8ad8'];
  glow(x, y, w * (0.6 + q), `rgba(255,220,150,${0.5 * (1 - q)})`);
  for (let i = 0; i < 46; i++) {
    const ang = R(i * 4.3) * Math.PI * 2, sp = (0.4 + R(i * 2.1)) * w * 0.9;
    const px = x + Math.cos(ang) * sp * ease(q * 1.6), py = y + Math.sin(ang) * sp * 0.6 * ease(q * 1.6) + q * q * w * 0.5;
    const sz = Math.max(2, w * 0.035 * (1 - q * 0.6));
    ctx.fillStyle = cols[i % 5]; ctx.globalAlpha = a * (1 - q); ctx.fillRect(px - sz / 2, py - sz / 2, sz, sz);
  }
  ctx.restore();
}

// ---------- лица и люди ----------
// голова прохожего: (0,0) — центр, радиус ≈ 60
function headN(t, o = {}) {
  const skin = o.skin || '#f2c29a';
  if (o.hair === 'long') { ctx.beginPath(); ctx.moveTo(-64, -10); ctx.quadraticCurveTo(-80, 80, -50, 110); ctx.lineTo(50, 110); ctx.quadraticCurveTo(80, 80, 64, -10); ctx.closePath(); ol(o.hairCol || '#7a4a2a', 5); }
  ell(-58, 6, 11, 16); ol(skin, 4); ell(58, 6, 11, 16); ol(skin, 4);
  ell(0, 0, 58, 64); ol(skin);
  if (o.blush) { ell(-32, 26, 11, 6); ctx.fillStyle = 'rgba(255,120,120,.35)'; ctx.fill(); ell(32, 26, 11, 6); ctx.fill(); }
  // волосы
  if (o.hair !== 'none' && !o.helmet) { ctx.beginPath(); ctx.arc(0, -10, 60, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(52, -22); ctx.quadraticCurveTo(10, -44, -54, -22); ctx.closePath(); ol(o.hairCol || '#4a3020', 5); }
  if (o.hair === 'bun') { ell(0, -74, 24, 20); ol(o.hairCol || '#7a4a2a', 5); }
  if (o.cap) { ctx.beginPath(); ctx.arc(0, -20, 60, Math.PI, 0); ctx.closePath(); ol(o.cap, 5); rr(-6, -30, 90, 14, 7); ol(o.cap, 5); ell(0, -78, 7, 5); ol(o.cap, 3); }
  if (o.helmet) { ctx.beginPath(); ctx.arc(0, -14, 66, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ol(o.helmet, 5); line([-30, -60, -10, -76], 5, 'rgba(255,255,255,.6)'); }
  // глаза
  const ex = o.eyeX || 0, ey = o.eyeY || 0, big = o.eyeBig || 1, blink = !o.noBlink && ((t + (o.seed || 0) * 1.7) % 3.4) < 0.1;
  [-1, 1].forEach(k => {
    const cx = k * 22, cy = 2;
    if (o.eyes === 'happy') { ctx.beginPath(); ctx.arc(cx, cy + 6, 12, Math.PI + 0.3, -0.3); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); return; }
    if (o.eyes === 'closed' || o.eyes === 'sleepy' && blink || blink) { line([cx - 12, cy + 2, cx + 12, cy + 2], 5, INK); return; }
    ell(cx, cy, 13 * big, 15 * big); ol('#fff', 4);
    ell(cx + ex * 5, cy + ey * 6 + 1, 6.5, 6.5); ctx.fillStyle = INK; ctx.fill(); ell(cx + ex * 5 + 2, cy + ey * 6 - 2, 2, 2); ctx.fillStyle = '#fff'; ctx.fill();
    if (o.eyes === 'sleepy') { ctx.save(); ell(cx, cy, 13 * big, 15 * big); ctx.clip(); ctx.fillStyle = skin; ctx.fillRect(cx - 16, cy - 18, 32, 16); ctx.restore(); line([cx - 13, cy - 2, cx + 13, cy - 2], 4, INK); }
  });
  const br = o.brow || 0; [-1, 1].forEach(k => line([k * 34, -22 - br * 8, k * 10, -24 - br * 12 + (o.frown ? 8 * (k) * 0 + 6 : 0)], 7, o.browCol || '#3a2618'));
  ctx.beginPath(); ctx.moveTo(-2, 8); ctx.quadraticCurveTo(8, 22, -4, 24); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  if (o.mustache) { ctx.beginPath(); ctx.moveTo(-28, 36); ctx.quadraticCurveTo(-14, 22, 0, 32); ctx.quadraticCurveTo(14, 22, 28, 36); ctx.quadraticCurveTo(14, 40, 0, 36); ctx.quadraticCurveTo(-14, 40, -28, 36); ol('#3a2618', 3); }
  const m = o.mouth || 'smile', my = 40;
  if (m === 'smile') { ctx.beginPath(); ctx.arc(0, my - 14, 16, 0.35, Math.PI - 0.35); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'o') { ell(0, my, 8, 10); ol('#6a1f1f', 4); }
  else if (m === 'open') { ell(0, my, 14, 11); ol('#6a1f1f', 4); }
  else if (m === 'laugh') { ctx.beginPath(); ctx.moveTo(-22, my - 8); ctx.lineTo(22, my - 8); ctx.quadraticCurveTo(18, my + 18, 0, my + 18); ctx.quadraticCurveTo(-18, my + 18, -22, my - 8); ol('#6a1f1f', 4); }
  else if (m === 'scream') { ell(0, my + 4, 16, 20); ol('#6a1f1f', 4); }
  else if (m === 'talk') { const k = o.talk || 0; ell(0, my, 10 + k * 4, 3 + k * 10); ol('#6a1f1f', 4); }
  else line([-12, my, 12, my], 4, INK);
  if (o.sweat) { ctx.beginPath(); ctx.moveTo(56, -24); ctx.quadraticCurveTo(66, -4, 56, 0); ctx.quadraticCurveTo(46, -4, 56, -24); ol('#bfe6ff', 3); }
}
// прохожий. (x, yf) — точка между ступнями. o: coat, pants, shoes, walk (фаза), amp, hands, head (опции головы), long (длинное пальто), flip, lean, sit
function person(t, x, yf, s, o = {}) {
  const coat = o.coat || '#6a8fd0', pants = o.pants || '#2e3140';
  ctx.save(); ctx.translate(x, yf - 226 * s); ctx.scale(s * (o.flip ? -1 : 1), s); ctx.rotate(o.rot || 0);
  const wk = o.walk || 0, amp = o.amp === undefined ? (o.walk !== undefined ? 1 : 0) : o.amp;
  [-1, 1].forEach(k => {
    let fx, fy, kx, ky;
    if (o.sit) { kx = k * 26 + 76; ky = 0; fx = k * 26 + 82; fy = 120; }
    else { const sw = Math.sin(wk + (k > 0 ? Math.PI : 0)) * amp; fx = k * 24 + sw * 44; fy = 214 - Math.max(0, -Math.cos(wk + (k > 0 ? Math.PI : 0))) * 20 * amp; kx = (k * 20 + fx) / 2 + sw * 10; ky = 108; }
    if (o.legs) { const L = o.legs[k > 0 ? 1 : 0]; fx = L[0]; fy = L[1]; kx = (k * 20 + fx) / 2 + k * 8; ky = fy / 2; }
    thick([k * 20, 0, kx, ky, fx, fy - 14], 30, pants);
    ctx.save(); ctx.translate(fx, fy); if (o.slippers) { rr(-22, -12, 52, 20, 10); ol(o.slippers, 4); } else { rr(-22, -18, 54, 28, 13); ol(o.shoes || '#3a2a22', 4); } ctx.restore();
  });
  ctx.rotate(o.lean || 0); ctx.translate(0, -(Math.sin(t * 2.6 + (o.seed || 0)) * 2 + (o.bob || 0)));
  const L = o.long ? 120 : 16;
  if (o.box) { rr(-84, -250, 168, 150, 12); ol('#3fae5a', 5); rr(-60, -232, 120, 26, 6); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); }
  ctx.beginPath(); ctx.moveTo(-60 - (o.long ? 16 : 0), L); ctx.lineTo(60 + (o.long ? 16 : 0), L); ctx.lineTo(54, -158); ctx.quadraticCurveTo(0, -180, -54, -158); ctx.closePath(); ol(coat);
  if (o.stripes) for (let i = 0; i < 6; i++) line([-40 + i * 16, -110, -40 + i * 16, L - 4], 6, o.stripes);
  if (o.apron) { rr(-44, -120, 88, L + 116, 12); ol(o.apron, 4); for (let i = 0; i < 4; i++) line([-30 + i * 20, -112, -30 + i * 20, L - 6], 6, '#3c9a4a'); }
  if (o.tie) { ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(-10, -140); ctx.lineTo(0, -70); ctx.lineTo(10, -140); ctx.closePath(); ol(o.tie, 3); line([-30, -160, 0, -120, 30, -160], 4, '#ffffff'); }
  if (o.check) { ctx.save(); ctx.beginPath(); ctx.moveTo(-60, L); ctx.lineTo(60, L); ctx.lineTo(54, -158); ctx.quadraticCurveTo(0, -180, -54, -158); ctx.closePath(); ctx.clip(); for (let i = -4; i < 5; i++) { ctx.fillStyle = 'rgba(30,30,60,.25)'; ctx.fillRect(i * 28, -200, 12, 400); ctx.fillRect(-80, -180 + (i + 4) * 28, 160, 12); } ctx.restore(); }
  if (o.belt) line([-58, -30, 58, -30], 8, o.belt);
  if (o.bag) { line([-44, -150, 46, -10], 7, '#5a3a22'); rr(30, -30, 54, 46, 8); ol('#8a5a32', 4); }
  if (o.hood) { ctx.beginPath(); ctx.arc(0, -158, 40, Math.PI * 1.1, Math.PI * 1.9); ctx.lineWidth = 10; ctx.strokeStyle = mixC(coat, '#000', 0.2); ctx.stroke(); }
  const H = o.hands || [[-74, -6 + Math.sin(wk) * 20 * amp], [74, -6 - Math.sin(wk) * 20 * amp]];
  const arm = (sx, h, k) => { const mx = (sx + h[0]) / 2 + k * 16, my = (-140 + h[1]) / 2 + 10; thick([sx, -140, mx, my, h[0], h[1]], 24, o.sleeve || coat); };
  thick([0, -160, 0, -192], 18, o.head && o.head.skin || '#f2c29a');
  ctx.save(); ctx.translate(o.headDX || 0, -250); ctx.rotate(o.headRot || 0); headN(t, o.head || {}); ctx.restore();
  arm(-50, H[0], -1); arm(50, H[1], 1);
  [0, 1].forEach(i => { ell(H[i][0], H[i][1], 14, 14); ol(o.head && o.head.skin || '#f2c29a', 4); });
  if (o.watch) { rr(H[0][0] - 13, H[0][1] - 28, 26, 12, 3); ol('#d8d8d8', 3); }
  ctx.restore();
}
// мировые координаты точки тела человека (локальные hx, hy)
const pAt = (x, yf, s, hx, hy, flip) => [x + hx * s * (flip ? -1 : 1), yf - 226 * s + hy * s];
const headTop = (x, yf, s) => [x, yf - 226 * s - 320 * s];
const mHeadTop = (x, yf, s) => [x, yf - 226 * s - 430 * s];

function coffeeCup(x, y, s, o = {}) { // стакан с крышкой; (x, y) — центр
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(o.rot || 0);
  ctx.beginPath(); ctx.moveTo(-22, -34); ctx.lineTo(22, -34); ctx.lineTo(17, 36); ctx.lineTo(-17, 36); ctx.closePath(); ol(o.col || '#f4ede2', 4);
  rr(-21, -6, 42, 20, 3); ol('#b8865a', 3);
  rr(-26, -44, 52, 12, 5); ol('#ffffff', 4); rr(-16, -50, 32, 8, 4); ol('#ffffff', 3);
  ctx.restore();
  if (o.steam) for (let i = 0; i < 3; i++) { const k = ((CAM.t * (o.frozen ? 0 : 0.6) + i / 3) % 1), sx = x + (i - 1) * 12 * s + Math.sin(k * 6 + i) * 8 * s, sy = y - 60 * s - k * 70 * s; ctx.fillStyle = `rgba(255,255,255,${0.45 * (1 - k) * o.steam})`; ell(sx, sy, 9 * s * (1 + k), 12 * s * (1 + k)); ctx.fill(); }
}
function baguette(x, y, s, rot = -0.9) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); rr(-90, -14, 180, 28, 14); ol('#e2a45a', 4); for (let i = -2; i <= 2; i++) line([i * 30 - 8, -8, i * 30 + 8, 8], 4, '#b8742a'); ctx.restore(); }
function heartBalloon(t, x, y, s, hx, hy, burst = -1) {
  if (burst >= 0) return;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + x) / 2 + Math.sin(t * 3) * 14, (hy + y) / 2, x, y + 60 * s); ctx.lineWidth = 2; ctx.strokeStyle = '#555'; ctx.stroke();
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 2) * 0.08); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.bezierCurveTo(-70, 10, -60, -50, -28, -52); ctx.bezierCurveTo(-10, -54, 0, -40, 0, -30); ctx.bezierCurveTo(0, -40, 10, -54, 28, -52); ctx.bezierCurveTo(60, -50, 70, 10, 0, 58); ol('#ff3d6e', 5);
  ell(-28, -26, 12, 7, -0.6); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
  ctx.restore();
}
function confettiBurst(t, t0, x, y, r, n = 60, seed = 1, grav = 1) {
  const k = t - t0; if (k < 0 || k > 2.2) return;
  const cols = ['#ff3d6e', '#ffd23a', '#3FE0D0', '#7DFFB0', '#8c6cff', '#ffffff', '#ff8a1a'];
  for (let i = 0; i < n; i++) {
    const ang = R(i * 3.7 + seed) * Math.PI * 2, sp = (0.3 + R(i * 1.3 + seed)) * r;
    const px = x + Math.cos(ang) * sp * (1 - Math.exp(-k * 5)), py = y + Math.sin(ang) * sp * (1 - Math.exp(-k * 5)) + k * k * 160 * grav;
    ctx.save(); ctx.translate(px, py); ctx.rotate(k * 8 + i); ctx.globalAlpha = clamp(2.2 - k); ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(-7, -4, 14, 8); ctx.restore();
  }
}
function corgi(t, x, yf, s, o = {}) {
  ctx.save(); ctx.translate(x, yf); ctx.scale(s * (o.flip ? -1 : 1), s);
  const wk = o.walk || 0;
  [[-50, 0], [-28, 1], [34, 0.5], [56, 1.5]].forEach(([lx, ph]) => { const sw = Math.sin(wk + ph * Math.PI) * 10; thick([lx, -40, lx + sw, -4], 14, '#e08a3a'); ell(lx + sw, -4, 10, 6); ol('#ffffff', 3); });
  ctx.beginPath(); ctx.moveTo(-80, -60); ctx.quadraticCurveTo(-100, -80 - Math.sin(t * 12) * 8, -92, -96); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 7; ctx.strokeStyle = '#e08a3a'; ctx.stroke();
  ell(0, -56, 84, 34); ol('#e08a3a'); ell(30, -42, 40, 18); ctx.fillStyle = '#fff3e0'; ctx.fill();
  ctx.save(); ctx.translate(72, -82); ctx.rotate(o.look || 0);
  [[-16, -38], [18, -40]].forEach(([ex, ey]) => { ctx.beginPath(); ctx.moveTo(ex - 14, -14); ctx.lineTo(ex, ey - 16); ctx.lineTo(ex + 14, -14); ctx.closePath(); ol('#e08a3a', 4); });
  ell(0, 0, 40, 34); ol('#e08a3a'); ell(18, 12, 24, 16); ol('#fff3e0', 3); ell(36, 6, 7, 6); ctx.fillStyle = INK; ctx.fill();
  ell(4, -8, 6, 7); ol('#fff', 2); ell(5, -8, 3.5, 3.5); ctx.fillStyle = INK; ctx.fill();
  if (o.bark) { ell(24, 24, 9, 7); ol('#6a1f1f', 3); }
  ctx.restore();
  ctx.restore();
}
// голубь с белым пятном на левом крыле; fly — машет крыльями
function pigeonF(t, x, y, s, o = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * (o.flip ? -1 : 1), s);
  const f = o.fly ? Math.sin(t * 28) : 0;
  if (o.fly) { ctx.beginPath(); ctx.moveTo(-10, -10); ctx.quadraticCurveTo(-30, -60 * f - 10, 10, -70 * f - 20); ctx.quadraticCurveTo(10, -20, -10, -10); ol('#8f98ab', 4); }
  ell(0, 0, 44, 26); ol('#9aa3b5');
  if (!o.fly) { ell(-8, -4, 26, 15, 0.2); ol('#7d869a', 4); ell(-14, -6, 6, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  ctx.save(); ctx.translate(34, -18); ctx.rotate(o.peck ? Math.max(0, Math.sin(t * 7)) * 0.3 : 0); ell(0, 0, 17, 17); ol('#7c8aa6'); ell(6, -4, 4, 4); ctx.fillStyle = '#ff8a1a'; ctx.fill(); ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(27, 4); ctx.lineTo(15, 8); ctx.closePath(); ol('#e8b04a', 3); ctx.restore();
  ell(26, -6, 9, 6); ctx.fillStyle = 'rgba(120,200,160,.6)'; ctx.fill();
  if (o.fly) { ctx.beginPath(); ctx.moveTo(-6, -6); ctx.quadraticCurveTo(-10, -70 * f, 30, -60 * f - 10); ctx.quadraticCurveTo(20, -14, -6, -6); ol('#a4adbf', 4); ell(8, -30 * f - 4, 6, 4); ctx.fillStyle = '#ffffff'; ctx.fill(); }
  else { line([-4, 24, -4, 40], 4, '#e06a4a'); line([8, 24, 8, 40], 4, '#e06a4a'); }
  ctx.restore();
}
function scooter(x, yf, s, flip = false) {
  ctx.save(); ctx.translate(x, yf); ctx.scale(s * (flip ? -1 : 1), s);
  rr(-90, -30, 170, 16, 8); ol('#333a44', 4);
  line([70, -26, 96, -230], 10, '#555c66'); line([76, -230, 116, -230], 10, '#333');
  ell(-80, -12, 18, 18); ol('#222', 4); ell(84, -12, 18, 18); ol('#222', 4);
  ctx.restore();
}
function pizzaBox(x, y, s, rot = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); rr(-60, -12, 120, 24, 4); ol('#e9d2a8', 4); text('ПИЦЦА', 0, 0, 16, '#c0392b', 'rgba(0,0,0,0)', 'center', 0.01); ctx.restore(); }
function phoneHand(x, y, s, rot = 0, lit = 0) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s); rr(-16, -30, 32, 60, 7); ol('#20222a', 4); rr(-12, -25, 24, 48, 4); ctx.fillStyle = lit ? '#bfe8ff' : '#3a4a6a'; ctx.fill(); ctx.restore(); }

// ---------- промо-робот «ВОЛЬТ» ----------
function robot(t, x, yf, s, o = {}) {
  ctx.save(); ctx.translate(x, yf); ctx.scale(s, s);
  shadow(0, 0, 200, 0.3);
  rr(-120, -60, 240, 60, 26); ol('#d9dde6'); [-80, 80].forEach(k => { ell(k, -8, 24, 24); ol('#333', 4); });
  ctx.translate(0, -60); ctx.rotate(o.lean || 0);
  // корпус
  ctx.beginPath(); ctx.moveTo(-130, 0); ctx.lineTo(130, 0); ctx.bezierCurveTo(150, -200, 140, -420, 110, -470); ctx.lineTo(-110, -470); ctx.bezierCurveTo(-140, -420, -150, -200, -130, 0); ol('#f6f8fc');
  ctx.beginPath(); ctx.moveTo(-90, -40); ctx.bezierCurveTo(-110, -200, -100, -380, -80, -440); ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
  line([-128, -40, 128, -40], 6, '#3FE0D0');
  // табличка
  rr(-100, -330, 200, 120, 14); ol('#1f6fe0', 5);
  text('1 000 000-й', 0, -292, 30, '#ffffff', '#0d2a6a', 'center', 6); text('ПОСЕТИТЕЛЬ!', 0, -246, 30, '#ffe14d', '#0d2a6a', 'center', 6);
  // руки
  const ha = o.arms || [[-210, -160], [210, -160]];
  [[-125, -400, ha[0]], [125, -400, ha[1]]].forEach(([sx, sy, h]) => { thick([sx, sy, (sx + h[0]) / 2 + (sx < 0 ? -30 : 30), (sy + h[1]) / 2, h[0], h[1]], 34, '#e8ecf3'); ell(h[0], h[1], 28, 28); ol('#d0d6e0', 5); });
  if (o.popper) { ctx.save(); ctx.translate(ha[1][0], ha[1][1] - 10); ctx.rotate(-0.7); ctx.beginPath(); ctx.moveTo(-20, 40); ctx.lineTo(20, 40); ctx.lineTo(36, -60); ctx.lineTo(-36, -60); ctx.closePath(); ol('#ff3d6e', 5); line([-30, -40, 30, -40], 6, '#ffd23a'); ctx.restore(); }
  // голова-экран
  ctx.translate(0, -470); ctx.rotate(o.headRot || 0);
  line([0, 0, 0, -30], 14, '#c8ced8');
  rr(-150, -250, 300, 220, 50); ol('#f6f8fc'); rr(-120, -222, 240, 164, 32); ol('#10161f', 5);
  ell(0, -276, 12, 12); ol(o.bulb ? '#ffe14d' : '#3FE0D0', 4); line([0, -264, 0, -250], 6, '#888');
  const px = 11, eyesY = -170, sq = (gx, gy) => { ctx.fillStyle = '#3FE0D0'; ctx.fillRect(gx * px - px / 2, gy * px - px / 2, px - 1, px - 1); };
  ctx.save(); ctx.translate(0, 0); ctx.shadowColor = '#3FE0D0'; ctx.shadowBlur = 14;
  const blink = (t % 3.2) < 0.12;
  [-4, 4].forEach(k => { if (blink) { for (let i = -1; i <= 1; i++) sq(k + i, eyesY / px); } else for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (Math.abs(i) + Math.abs(j) < 2) sq(k + i, eyesY / px + j); });
  const mouth = o.mouth === undefined ? 1 : o.mouth; // 1 — улыбка, 0 — прямая линия
  for (let i = -5; i <= 5; i++) sq(i, Math.round(-100 / px + mouth * (2 - (i * i) * 0.09)));
  if (o.talk > 0.3) for (let i = -3; i <= 3; i++) sq(i, Math.round(-100 / px + 3));
  ctx.restore();
  ctx.restore();
}
// подарочная коробка; (x, yb) — низ, w — ширина. o: lid (0..1 приподнята), light, shake
function giftBox(t, x, yb, w, o = {}) {
  const h = w * 0.9, sh = o.shake ? Math.sin(t * 70) * o.shake * 6 : 0, sr = o.shake ? Math.sin(t * 53) * o.shake * 0.03 : 0;
  ctx.save(); ctx.translate(x + sh, yb); ctx.rotate(sr);
  rr(-w / 2, -h, w, h, 10); ol('#ff4d5e'); rr(-w * 0.08, -h, w * 0.16, h, 2); ol('#ffd23a', 4);
  rr(-w * 0.32, -h * 0.55, w * 0.64, h * 0.22, 8); ol('#ffffff', 4); text('СЮРПРИЗ ВНУТРИ', 0, -h * 0.44, w * 0.07, '#e0283a', 'rgba(0,0,0,0)', 'center', 0.01);
  const lid = (o.lid || 0) * w * 0.12;
  if (o.light > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, -h, 0, -h - w); g.addColorStop(0, `rgba(170,230,255,${0.9 * o.light})`); g.addColorStop(1, 'rgba(170,230,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-w * 0.5, -h); ctx.lineTo(w * 0.5, -h); ctx.lineTo(w * 0.9, -h - w); ctx.lineTo(-w * 0.9, -h - w); ctx.closePath(); ctx.fill(); ctx.restore(); rr(-w * 0.5, -h - lid, w, lid + 2, 2); ctx.fillStyle = `rgba(220,245,255,${o.light})`; ctx.fill(); }
  ctx.translate(0, -h - lid);
  rr(-w * 0.55, -h * 0.18, w * 1.1, h * 0.2, 8); ol('#ff6270'); rr(-w * 0.08, -h * 0.18, w * 0.16, h * 0.2, 2); ol('#ffd23a', 4);
  [-1, 1].forEach(k => { ell(k * w * 0.13, -h * 0.27, w * 0.14, w * 0.08, k * 0.5); ol('#ff2d3e', 5); });
  ell(0, -h * 0.22, w * 0.05, w * 0.05); ol('#ff2d3e', 4);
  ctx.restore();
}

// ---------- улица ----------
// мир: тротуар от y = 1000 вниз, фасады выше. Локации по x: киоск −200…150, кофейня 300…800, остановка 1000…1450, подъезд 1700…2000, «ВОЛЬТ» 2300…3000
const VOLT = { x0: 2300, x1: 3000, door: 2650, win: [2312, 500, 266, 400] };
const counterVal = t => t < 42.6 ? 999997 : t < 58.0 ? 999999 : 1000000;
const fmtCount = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function streetSky(t, o = {}) {
  layer(0.1, () => {
    fillAll(vgrad(-400, 1000, [[0, '#8fc4f0'], [0.55, '#ffd9b0'], [1, '#ffe9c8']]));
    glow(560 - CAM.fx * 0.02, 120, 380, 'rgba(255,236,180,.85)'); glow(560 - CAM.fx * 0.02, 120, 120, 'rgba(255,255,240,.9)');
    for (let i = 0; i < 4; i++) { const x = ((i * 330 + t * 10) % 1500) - 400, y = 60 + i * 70; ctx.fillStyle = 'rgba(255,245,235,.75)'; ell(x, y, 80, 24); ctx.fill(); ell(x + 46, y - 14, 50, 22); ctx.fill(); }
  });
  layer(0.35, () => {
    for (let i = -14; i < 30; i++) { const bx = i * 110, bh = 300 + R(i * 5 + 3) * 360, top = 880 - bh; ctx.fillStyle = mixC('#c9a89a', '#e0bfa6', R(i)); ctx.fillRect(bx, top, 104, bh + 300); for (let r = 0; r < bh / 46 - 1; r++) for (let c = 0; c < 3; c++) { ctx.fillStyle = 'rgba(255,240,220,.45)'; ctx.fillRect(bx + 12 + c * 30, top + 18 + r * 46, 16, 22); } }
    ctx.fillStyle = 'rgba(255,214,170,.35)'; ctx.fillRect(-2000, 300, 6000, 900);
  });
}
function facade(x0, x1, col, top, seed) {
  ctx.fillStyle = col; ctx.fillRect(x0, top, x1 - x0, 1000 - top);
  for (let r = 0; r < (700 - top) / 120; r++) for (let c = 0; c < (x1 - x0 - 40) / 110; c++) { const wx = x0 + 30 + c * 110, wy = top + 40 + r * 120; rr(wx, wy, 60, 80, 6); ol('#cfe4f4', 3); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(wx + 6, wy + 6, 16, 68); }
  line([x0, top, x1, top], 10, mixC(col, '#000', 0.25));
}
function streetMid(t, o = {}) {
  // фасады домов
  facade(-700, 260, '#e7c2a2', -200, 1); facade(260, 880, '#f1dfc6', -260, 2); facade(880, 1600, '#d9c6e6', -180, 3); facade(1600, 2200, '#efd0b2', -240, 4); facade(2200, 3100, '#cfd9ea', -300, 5); facade(3100, 3800, '#e9c7b6', -220, 6);
  // киоск с фруктами
  rr(-200, 640, 350, 360, 8); ol('#fbf3e4');
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(-210 + i * 52, 620); ctx.lineTo(-210 + (i + 1) * 52, 620); ctx.lineTo(-210 + (i + 0.5) * 52, 680); ctx.closePath(); ol(i % 2 ? '#ffffff' : '#3fae5a', 4); }
  rr(-214, 590, 378, 34, 6); ol('#3fae5a', 5); text('ФРУКТЫ', -25, 607, 26, '#ffffff', '#1e6a32', 'center', 5);
  // кофейня
  rr(300, 560, 500, 440, 6); ol('#8fe0c4'); rr(320, 600, 460, 70, 8); ol('#3b2416', 5); text('КОФЕ', 550, 636, 44, '#ffe8c4', '#3b2416', 'center', 4);
  rr(330, 700, 250, 220, 6); ol('#d8f1ff', 5); rr(620, 700, 150, 300, 6); ol('#cfeaff', 5); line([340, 712, 400, 900], 8, 'rgba(255,255,255,.6)');
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(300 + i * 55.5, 560); ctx.lineTo(300 + (i + 1) * 55.5, 560); ctx.lineTo(300 + (i + 0.5) * 55.5, 600); ctx.closePath(); ol(i % 2 ? '#ffffff' : '#5fcaa8', 4); }
  // подъезд
  rr(1760, 640, 180, 360, 10); ol('#6a4a3a'); rr(1780, 660, 140, 340, 6); ol('#8a6a52', 4); ell(1900, 840, 8, 8); ol('#ffd23a', 3);
  rr(1730, 610, 240, 30, 6); ol('#5a6a7a', 5); rr(1820, 560, 60, 40, 6); ol('#1f6fe0', 4); text('12', 1850, 580, 24, '#fff', 'rgba(0,0,0,0)', 'center', 0.01);
  // магазин «ВОЛЬТ»: вывеска, левая витрина (в ней отражение), двери со счётчиком, правая витрина с постером
  rr(2290, 380, 720, 620, 6); ol('#2c3a52');
  rr(2310, 392, 680, 84, 10); ol('#1f6fe0', 5); text('ВОЛЬТ', 2650, 435, 60, '#ffffff', '#0d2a6a', 'center', 8); glow(2650, 435, 260, 'rgba(120,180,255,.35)');
  const [wx, wy, ww, wh] = VOLT.win; rr(wx, wy, ww, wh, 6); ol('#a9d4ff', 5); rr(2722, 500, 266, 400, 6); ol('#a9d4ff', 5);
  for (let i = 0; i < 3; i++) { rr(wx + 30 + i * 80, wy + 250 + (i % 2) * 14, 62, 90, 8); ol('#20222a', 4); rr(wx + 35 + i * 80, wy + 255 + (i % 2) * 14, 52, 80, 5); ctx.fillStyle = ['#8c6cff', '#3FE0D0', '#ff8a1a'][i]; ctx.fill(); }
  const px0 = 2740; rr(px0, 540, 230, 170, 8); ol('#ffe14d', 4); text('Миллионному', px0 + 115, 580, 24, '#c0392b', 'rgba(0,0,0,0)', 'center', 0.01); text('посетителю —', px0 + 115, 612, 24, '#c0392b', 'rgba(0,0,0,0)', 'center', 0.01); text('СЮРПРИЗ!', px0 + 115, 660, 34, '#e0283a', '#ffffff', 'center', 5);
  rr(2590, 600, 120, 400, 4); ol('rgba(190,225,255,.85)', 5); line([2650, 600, 2650, 1000], 4, INK);
  rr(2582, 530, 136, 50, 8); ol('#0b0f18', 5);
  ctx.save(); ctx.shadowColor = '#ff4040'; ctx.shadowBlur = 10; ctx.font = `700 19px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff5a4a';
  ctx.fillText(fmtCount(counterVal(t)), 2650, 563); ctx.restore();
  text('ПОСЕТИТЕЛЕЙ:', 2650, 542, 13, '#ffffff', '#0b0f18', 'center', 0.01);
  // липы и фонари
  [[-330, 1], [880, 2], [1600, 3], [2160, 4], [3150, 5]].forEach(([tx, sd]) => { line([tx, 1000, tx, 600], 26, '#7a5232'); [[0, 430, 150], [-90, 500, 110], [90, 490, 120], [0, 560, 130]].forEach(([dx, dy, r], j) => { ell(tx + dx + Math.sin(t * 1.2 + j + sd) * 4, dy, r, r * 0.8); ol(j % 2 ? '#5aa84a' : '#6cbc56', 5); }); });
  [[230, 1], [1500, 2], [2250, 3]].forEach(([lx]) => { line([lx, 1000, lx, 520, lx + 50, 500], 12, '#3b3f4a'); ell(lx + 56, 512, 26, 12); ol('#fff3b0', 4); });
  // остановка
  rr(1000, 600, 470, 30, 6); ol('#5a6a7a', 5); line([1020, 630, 1020, 1000], 12, '#6a7a8a'); line([1450, 630, 1450, 1000], 12, '#6a7a8a');
  rr(1030, 640, 410, 280, 4); ctx.fillStyle = 'rgba(200,235,255,.35)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(80,100,120,.6)'; ctx.stroke();
  rr(1370, 650, 60, 90, 6); ol('#ffd23a', 4); text('А', 1400, 695, 40, '#1f2b4a', 'rgba(0,0,0,0)', 'center', 0.01);
}
function streetGround(t) {
  ctx.fillStyle = vgrad(1000, 1700, [[0, '#d8cbbb'], [1, '#a99a88']]); ctx.fillRect(-3000, 1000, 9000, 2000);
  for (let i = -30; i < 60; i++) line([i * 120, 1000, i * 150 - 300, 1700], 3, 'rgba(0,0,0,.08)');
  for (let r = 0; r < 6; r++) line([-3000, 1040 + r * r * 22 + r * 30, 6000, 1040 + r * r * 22 + r * 30], 3, 'rgba(0,0,0,.07)');
  // мокрые блики
  for (let i = 0; i < 30; i++) { const x = R(i * 3) * 4400 - 600, y = 1050 + R(i * 7) * 400; ctx.fillStyle = 'rgba(255,240,210,.22)'; ell(x, y, 60 + R(i) * 120, 6 + R(i * 2) * 6); ctx.fill(); }
  ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(-3000, 1000, 9000, 10);
}
// дальние прохожие с капсулами (цифры не читаются)
function crowd(t, x0, x1, y, s, n, seed, caps = 1, speed = 1) {
  for (let i = 0; i < n; i++) {
    const dir = R(i * 5 + seed) > 0.5 ? 1 : -1, span = x1 - x0;
    const x = x0 + ((R(i * 3 + seed) * span + dir * t * 60 * speed * (0.6 + R(i))) % span + span) % span;
    const yy = y + R(i * 11 + seed) * 50, ss = s * (0.85 + R(i * 9 + seed) * 0.3);
    const cols = ['#d85a5a', '#5a8ad8', '#e0b040', '#6ab87a', '#9a6ad8', '#e08a5a', '#4ab0c0', '#c0c0c0'];
    person(t, x, yy, ss, { coat: cols[(i + seed) % 8], walk: t * 7 + i, flip: dir < 0, seed: i, head: { hairCol: ['#4a3020', '#2a1a12', '#c9a060', '#7a4a2a'][i % 4], hair: i % 3 === 0 ? 'long' : 'short', seed: i } });
    if (caps > 0) { const [hx, hy] = headTop(x, yy, ss); capsule(t, hx, hy - 60 * ss, 190 * ss, { noise: true, a: caps, asm: caps < 1 ? caps : 1, col: [TC_LONG, TC_MID, TC_LONG, TC_AMB][i % 4] }); }
  }
}
// интерьер «ВОЛЬТ»: глянцевый пол, стеллажи, рамка-счётчик (центр gx)
function storeInterior(t, gx = 360, o = {}) {
  fillAll(vgrad(-200, 1000, [[0, '#eef3fb'], [1, '#dfe7f3']]));
  for (let i = -3; i < 12; i++) { rr(i * 170 - 80, 120, 150, 14, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); glow(i * 170, 140, 90, 'rgba(255,255,255,.6)'); }
  for (let i = -3; i < 10; i++) { const sx = i * 200 - 100; rr(sx, 380, 160, 560, 8); ol('#c9d3e2', 4); for (let r = 0; r < 4; r++) { line([sx + 6, 480 + r * 120, sx + 154, 480 + r * 120], 6, '#9aa8bc'); for (let k = 0; k < 3; k++) { rr(sx + 14 + k * 48, 420 + r * 120, 38, 56, 5); ctx.fillStyle = ['#20222a', '#1f6fe0', '#8c6cff', '#ff8a1a'][(i + r + k + 8) % 4]; ctx.fill(); } } }
  ctx.fillStyle = vgrad(940, 1500, [[0, '#f4f7fc'], [1, '#c8d2e0']]); ctx.fillRect(-2000, 940, 6000, 1000);
  for (let i = -10; i < 20; i++) line([i * 140, 940, i * 220 - 900, 1600], 3, 'rgba(120,140,170,.18)');
  for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ell(gx - 300 + i * 140, 1100 + (i % 2) * 60, 50, 8); ctx.fill(); }
  // баннер
  rr(gx - 250, 220, 500, 90, 12); ol('#1f6fe0', 5); text('1 000 000-й ПОСЕТИТЕЛЬ', gx, 252, 30, '#ffffff', '#0d2a6a', 'center', 5); text('ПОЛУЧАЕТ СЮРПРИЗ!', gx, 288, 26, '#ffe14d', '#0d2a6a', 'center', 5);
}
function sensorGate(t, gx, yf, flash = 0) {
  [-1, 1].forEach(k => { rr(gx + k * 150 - 18, yf - 420, 36, 420, 14); ol('#ffffff', 5); rr(gx + k * 150 - 6, yf - 400, 12, 380, 6); ctx.fillStyle = mixC('#5ab8ff', '#ffffff', flash); ctx.fill(); glow(gx + k * 150, yf - 210, 120 + flash * 160, `rgba(90,184,255,${0.35 + flash * 0.6})`); });
}
function counterBoard(t, x, y, s = 1, val) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-170, -40, 340, 80, 12); ol('#0b0f18', 5); text('ПОСЕТИТЕЛЕЙ:', 0, -62, 22, '#ffffff', '#0d2a6a', 'center', 5);
  ctx.shadowColor = '#ff4040'; ctx.shadowBlur = 16; ctx.font = `700 46px ${MONO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ff5a4a'; ctx.fillText(fmtCount(val), 0, 3);
  ctx.restore();
}
