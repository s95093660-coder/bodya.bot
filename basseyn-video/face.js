// Лицо в стиле оригинала: точки-глаза, толстые брови, рот (улыбка/решётка-оскал/говорит). Портировано из «Шестерёнок».
const INK = '#16110d';
const Rn = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
function C_circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function C_fs(c, fill, lw) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
function C_line(c, pts, w, col = INK) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }

const SKIN = { base: '#f7ead8', shade: '#e6cfb4' };
const TINT = { red: ['#ef5a3c', '#cc3f25'], blue: ['#b9c6ee', '#97a6d6'], green: ['#c4dc9a', '#a3bf75'], pink: ['#f6b9a6', '#e79d88'] };

// рука: плечо → кисть, тонкая чёрная, маленький круглый кулачок; finger — вытянутый палец
function C_arm(c, sx, sy, hx, hy, lw, bend = 0, finger = 0) {
  const mx = (sx + hx) / 2 + (hy - sy) * bend * 0.18, my = (sy + hy) / 2 - (hx - sx) * bend * 0.18;
  c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, hx, hy); c.lineWidth = lw * 1.5; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
  C_circ(c, hx, hy, lw * 2.3); c.fillStyle = INK; c.fill();
  if (finger) { const a = Math.atan2(hy - my, hx - mx); C_line(c, [hx, hy, hx + Math.cos(a) * lw * 4.5, hy + Math.sin(a) * lw * 4.5], lw * 1.6); }
}
// пар из ушей/головы (злость)
function C_steam(c, x, y, s, ph) {
  for (let k = 0; k < 3; k++) {
    const f = ((ph * 1.4 + k / 3) % 1), px = x + Math.sin(f * 6 + k) * 4 * s, py = y - f * 22 * s, r = (4 + f * 7) * s;
    c.globalAlpha = 1 - f; c.beginPath(); [[0, 0, 1], [-0.8, 0.3, .7], [0.8, 0.35, .7]].forEach(([dx, dy, rr]) => { c.moveTo(px + dx * r + rr * r, py + dy * r); c.arc(px + dx * r, py + dy * r, rr * r, 0, 7); });
    C_fs(c, '#f2f0ec', 1.4 * s); c.globalAlpha = 1;
  }
}
function C_sweat(c, x, y, s) { c.beginPath(); c.moveTo(x, y - 6 * s); c.quadraticCurveTo(x + 4.5 * s, y + 2 * s, x, y + 4 * s); c.quadraticCurveTo(x - 4.5 * s, y + 2 * s, x, y - 6 * s); C_fs(c, '#8fd3f3', 1.3); }

// лицо: глаза, брови, рот. fx — центр лица, fy — уровень глаз
export function C_face(c, p, fx, fy, R, opt = {}) {
  const e = p.eyes || 'dot', b = p.brows || 'calm', es = R * 0.33, lk = (p.look || 0) * R * 0.12;
  const ex = [fx - es + lk, fx + es + lk], ey = fy + (p.eyeDy || 0);
  // брови: толстые короткие планки
  const bt = { calm: [0, 0], angry: [0.42, 2.5], up: [-0.22, -5], sad: [-0.38, -2], focus: [0.2, 1], none: null }[b];
  if (bt) ex.forEach((x, i) => { const s = i ? 1 : -1; c.save(); c.translate(x, ey - R * 0.3 + bt[1]); c.rotate(bt[0] * (i ? -1 : 1)); c.beginPath(); c.roundRect(-R * 0.17, -R * 0.045 * (opt.bushy ? 1.7 : 1.15), R * 0.34, R * 0.09 * (opt.bushy ? 1.7 : 1.15), R * 0.05); C_fs(c, opt.browCol || INK, 0); c.restore(); });
  if (opt.mask) { c.beginPath(); c.roundRect(fx - R * 0.78, ey - R * 0.27, R * 1.56, R * 0.5, R * 0.22); C_fs(c, opt.mask, 1.6); ex.forEach(X => { c.beginPath(); c.ellipse(X, ey, R * 0.2, R * 0.23, 0, 0, Math.PI * 2); C_fs(c, '#fff', 0); }); }
  ex.forEach((X, i) => {
    if (e === 'big' || e === 'bigwide') { const k = e === 'bigwide' ? 1.25 : 1; c.beginPath(); c.ellipse(X, ey, R * 0.17 * k, R * 0.21 * k, 0, 0, Math.PI * 2); C_fs(c, '#fff', 1.7); const px = X + (p.px || 0) * R * 0.07, py = ey + (p.py || 0) * R * 0.08 + R * 0.02; C_circ(c, px, py, R * (e === 'bigwide' ? 0.075 : 0.095)); c.fillStyle = INK; c.fill(); C_circ(c, px - R * 0.03, py - R * 0.035, R * 0.028); c.fillStyle = '#fff'; c.fill(); if (p.lid) { c.save(); c.beginPath(); c.ellipse(X, ey, R * 0.17 * k, R * 0.21 * k, 0, 0, Math.PI * 2); c.clip(); c.fillStyle = opt.skin || '#E8B98A'; c.fillRect(X - R * 0.2, ey - R * 0.25, R * 0.4, R * 0.42 * p.lid); c.restore(); C_line(c, [X - R * 0.17, ey - R * 0.25 + R * 0.42 * p.lid, X + R * 0.17, ey - R * 0.25 + R * 0.42 * p.lid], 1.8); } }
    else if (e === 'dot') { C_circ(c, X, ey, R * 0.085); c.fillStyle = INK; c.fill(); }
    else if (e === 'wide') { C_circ(c, X, ey, R * 0.17); C_fs(c, '#fff', 1.6); C_circ(c, X, ey, R * 0.07); c.fillStyle = INK; c.fill(); }
    else if (e === 'laugh') { const s = i ? -1 : 1; C_line(c, [X - R * 0.13 * s, ey - R * 0.11, X + R * 0.1 * s, ey, X - R * 0.13 * s, ey + R * 0.11], 2.2); }
    else if (e === 'happy') { c.beginPath(); c.arc(X, ey + R * 0.06, R * 0.12, Math.PI * 1.12, Math.PI * 1.88); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); }
    else if (e === 'half') { C_line(c, [X - R * 0.14, ey - 1, X + R * 0.14, ey - 1], 2); c.beginPath(); c.arc(X, ey - 0.8, R * 0.08, 0, Math.PI); c.fillStyle = INK; c.fill(); }
    else if (e === 'closed') C_line(c, [X - R * 0.12, ey, X + R * 0.12, ey], 2.2);
    else if (e === 'spiral') { c.beginPath(); for (let k = 0; k < 40; k++) { const a = k * 0.45 + (p.ph || 0) * 8, r = k * R * 0.0045; c.lineTo(X + Math.cos(a) * r, ey + Math.sin(a) * r); } c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
    else if (e === 'squint') C_line(c, [X - R * 0.13, ey - R * 0.04 * (i ? -1 : 1), X + R * 0.13, ey + R * 0.04 * (i ? -1 : 1)], 2.4);
  });
  if (opt.freckles) ex.forEach((x, i) => { for (let k = 0; k < 5; k++) { C_circ(c, x + (i ? 1 : -1) * R * 0.08 + (k % 3 - 1) * R * 0.09, ey + R * 0.22 + Math.floor(k / 3) * R * 0.08, R * 0.025); c.fillStyle = '#c97a45'; c.fill(); } });
  if (opt.nose) { c.beginPath(); c.ellipse(fx + lk, ey + R * 0.27, R * 0.07, R * 0.055, 0, 0, Math.PI * 2); C_fs(c, opt.noseCol || 'rgba(120,60,30,0.35)', 0); }
  if (opt.glasses) ex.forEach(X => { C_circ(c, X, ey, R * 0.25); c.lineWidth = 2.6; c.strokeStyle = '#2A2018'; c.stroke(); }), C_line(c, [ex[0] + R * 0.25, ey, ex[1] - R * 0.25, ey], 2.4, '#2A2018');
  if (opt.sun) { ex.forEach((X, i) => { c.beginPath(); c.roundRect(X - R * 0.27, ey - R * 0.2, R * 0.54, R * 0.4, R * 0.16); C_fs(c, '#141418', 2.2); c.beginPath(); c.ellipse(X - R * 0.1, ey - R * 0.08, R * 0.08, R * 0.04, -0.5, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill(); }); C_line(c, [ex[0] + R * 0.27, ey - R * 0.08, ex[1] - R * 0.27, ey - R * 0.08], 3, '#C8A030'); }
  if (opt.beard) { c.beginPath(); c.moveTo(fx - R * 0.62, ey + R * 0.55); c.quadraticCurveTo(fx - R * 0.55, ey + R * 1.2, fx, ey + R * 1.22); c.quadraticCurveTo(fx + R * 0.55, ey + R * 1.2, fx + R * 0.62, ey + R * 0.55); c.quadraticCurveTo(fx + R * 0.3, ey + R * 0.66, fx, ey + R * 0.7); c.quadraticCurveTo(fx - R * 0.3, ey + R * 0.66, fx - R * 0.62, ey + R * 0.55); C_fs(c, opt.beard, 1.4); }
  if (opt.mustache) opt.mustache(fx, ey + R * 0.36);
  // рот
  const m = p.mouth || 'smile', my = ey + R * (opt.mustache ? 0.56 : 0.44), tk = p.talk || 0, w0 = R * 0.24;
  if (m === 'smile') { c.beginPath(); c.arc(fx + lk, my - R * 0.15, R * 0.18, Math.PI * 0.2, Math.PI * 0.8); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
  else if (m === 'grin') { c.beginPath(); c.arc(fx + lk, my - R * 0.26, R * 0.3, Math.PI * 0.18, Math.PI * 0.82); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); }
  else if (m === 'flat') C_line(c, [fx - R * 0.12 + lk, my, fx + R * 0.12 + lk, my], 2);
  else if (m === 'frown') { c.beginPath(); c.arc(fx + lk, my + R * 0.14, R * 0.15, Math.PI * 1.2, Math.PI * 1.8); c.lineWidth = 2; c.strokeStyle = INK; c.stroke(); }
  else if (m === 'o') { c.beginPath(); c.ellipse(fx + lk, my, R * 0.08 + tk * 2, R * 0.11 + tk * 3, 0, 0, Math.PI * 2); C_fs(c, '#3a1410', 1.6); }
  else if (m === 'grille' || (m === 'talk' && p.shout)) { // крик: тёмный прямоугольник с зубами-решёткой
    const w = R * 0.3, h = R * (0.17 + tk * 0.1);
    c.beginPath(); c.roundRect(fx - w + lk, my - h * 0.6, 2 * w, h * 1.4, R * 0.06); C_fs(c, INK, 0);
    c.fillStyle = '#f3efe6'; for (let k = 0; k < 4; k++) { c.fillRect(fx - w * 0.78 + lk + k * w * 0.42, my - h * 0.42, w * 0.3, h * 0.38); c.fillRect(fx - w * 0.78 + lk + k * w * 0.42, my + h * 0.22, w * 0.3, h * 0.38); }
  } else if (m === 'D' || m === 'talk') {
    const op = m === 'D' ? 0.75 + 0.25 * Math.abs(Math.sin((p.ph || 0) * 14)) : tk, w = m === 'D' ? R * 0.34 : R * (0.16 + tk * 0.08);
    c.beginPath(); c.moveTo(fx - w + lk, my - 2); c.lineTo(fx + w + lk, my - 2); c.quadraticCurveTo(fx + w + lk, my + 2 + op * R * 0.4, fx + lk, my + 2 + op * R * 0.4); c.quadraticCurveTo(fx - w + lk, my + 2 + op * R * 0.4, fx - w + lk, my - 2); c.closePath();
    C_fs(c, '#4a1712', 1.8);
    if (op > 0.35) { c.save(); c.clip(); c.beginPath(); c.ellipse(fx + lk, my + 2 + op * R * 0.4, w * 0.6, R * 0.14, 0, 0, Math.PI * 2); c.fillStyle = '#e0685f'; c.fill(); c.restore(); }
  }
}
