// Плоские персонажи «Сотая шестерёнка»: большая круглая светлая голова, жирный чёрный контур,
// тонкие чёрные руки-ноги, тело-«боб». Рисуются 2D в холст-спрайт. Единицы — см, (0,0) между ступнями, Y вверх = минус.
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
function C_face(c, p, fx, fy, R, opt = {}) {
  const e = p.eyes || 'dot', b = p.brows || 'calm', es = R * 0.33, lk = (p.look || 0) * R * 0.12;
  const ex = [fx - es + lk, fx + es + lk], ey = fy + (p.eyeDy || 0);
  // брови: толстые короткие планки
  const bt = { calm: [0, 0], angry: [0.42, 2.5], up: [-0.22, -5], sad: [-0.38, -2], focus: [0.2, 1], none: null }[b];
  if (bt) ex.forEach((x, i) => { const s = i ? 1 : -1; c.save(); c.translate(x, ey - R * 0.3 + bt[1]); c.rotate(bt[0] * (i ? -1 : 1)); c.beginPath(); c.roundRect(-R * 0.17, -R * 0.045 * (opt.bushy ? 1.7 : 1.15), R * 0.34, R * 0.09 * (opt.bushy ? 1.7 : 1.15), R * 0.05); C_fs(c, opt.browCol || INK, 0); c.restore(); });
  ex.forEach((X, i) => {
    if (e === 'dot') { C_circ(c, X, ey, R * 0.085); c.fillStyle = INK; c.fill(); }
    else if (e === 'wide') { C_circ(c, X, ey, R * 0.17); C_fs(c, '#fff', 1.6); C_circ(c, X, ey, R * 0.07); c.fillStyle = INK; c.fill(); }
    else if (e === 'laugh') { const s = i ? -1 : 1; C_line(c, [X - R * 0.13 * s, ey - R * 0.11, X + R * 0.1 * s, ey, X - R * 0.13 * s, ey + R * 0.11], 2.2); }
    else if (e === 'happy') { c.beginPath(); c.arc(X, ey + R * 0.06, R * 0.12, Math.PI * 1.12, Math.PI * 1.88); c.lineWidth = 2.2; c.strokeStyle = INK; c.stroke(); }
    else if (e === 'half') { C_line(c, [X - R * 0.14, ey - 1, X + R * 0.14, ey - 1], 2); c.beginPath(); c.arc(X, ey - 0.8, R * 0.08, 0, Math.PI); c.fillStyle = INK; c.fill(); }
    else if (e === 'closed') C_line(c, [X - R * 0.12, ey, X + R * 0.12, ey], 2.2);
    else if (e === 'spiral') { c.beginPath(); for (let k = 0; k < 40; k++) { const a = k * 0.45 + (p.ph || 0) * 8, r = k * R * 0.0045; c.lineTo(X + Math.cos(a) * r, ey + Math.sin(a) * r); } c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
    else if (e === 'squint') C_line(c, [X - R * 0.13, ey - R * 0.04 * (i ? -1 : 1), X + R * 0.13, ey + R * 0.04 * (i ? -1 : 1)], 2.4);
  });
  if (opt.freckles) ex.forEach((x, i) => { for (let k = 0; k < 5; k++) { C_circ(c, x + (i ? 1 : -1) * R * 0.08 + (k % 3 - 1) * R * 0.09, ey + R * 0.22 + Math.floor(k / 3) * R * 0.08, R * 0.025); c.fillStyle = '#c97a45'; c.fill(); } });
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
function C_head(c, x, y, R, lw, tint) {
  const [b, s] = tint ? TINT[tint] : [SKIN.base, SKIN.shade];
  C_circ(c, x, y, R); c.fillStyle = s; c.fill();
  c.save(); C_circ(c, x, y, R); c.clip(); C_circ(c, x - R * 0.12, y - R * 0.1, R * 0.97); c.fillStyle = b; c.fill(); c.restore();
  C_circ(c, x, y, R); C_fs(c, null, lw);
}
// тело-«боб» (комбинезон/жилет)
function C_bean(c, x, top, bot, wT, wB) {
  c.beginPath(); c.moveTo(x - wT, top + 6); c.quadraticCurveTo(x - wT, top - 2, x, top - 2); c.quadraticCurveTo(x + wT, top - 2, x + wT, top + 6);
  c.bezierCurveTo(x + wB * 1.1, top + (bot - top) * 0.45, x + wB, bot, x, bot); c.bezierCurveTo(x - wB, bot, x - wB * 1.1, top + (bot - top) * 0.45, x - wT, top + 6); c.closePath();
}
function C_hands(pose, H) { // пресеты рук → [[lx,ly],[rx,ry]] относительно плеч
  const a = pose.arms || 'down', ph = pose.ph || 0, w = Math.sin(ph * 12);
  const P = {
    down: [[-30, -40], [30, -40]], hips: [[-36, -58], [36, -58]], belly: [[-14, -50], [14, -48]],
    up: [[-40 - w * 3, -150 + w * 6], [40 + w * 3, -150 - w * 6]], wide: [[-52, -92], [52, -92]],
    point: [[-30, -40], [56, -96]], finger: [[-30, -40], [58, -82]], cross: [[12, -70], [-12, -66]],
    crank: [[-30, -42], [54, -70 + Math.sin(ph * 2) * 2]], shield: [[-20, -150], [24, -146]], wave: [[-30, -40], [46 + w * 6, -128]],
    pat: [[-30, -40], [60, -95 + Math.abs(Math.sin(ph * 9)) * 6]], flail: [[-48 + w * 10, -130 + w * 15], [48 - w * 10, -128 - w * 15]],
  }[a] || [[-30, -40], [30, -40]];
  return pose.hR || pose.hL ? [pose.hL || P[0], pose.hR || P[1]] : P;
}

// ---------------- СЁМА ----------------
// рыжие лохматые волосы, очки-гогглы на лбу, синий комбинезон с карманом и ключом, веснушки
function drawSema(c, p) {
  const lw = 2.6, sq = p.sq || 0, hx = (p.lean || 0) * 10, R = 38, hy = -150 + sq * 6 + (p.dy || 0);
  const top = -102 + sq * 4, bot = -42;
  // ноги
  [-11, 11].forEach((lx, i) => { const st = (p.step || 0) * (i ? 1 : -1); C_line(c, [lx * 0.8, bot + 2, lx + st * 9, -6], lw * 1.5); c.beginPath(); c.ellipse(lx + st * 9 + (i ? 4 : -4), -5, 10, 5.5, 0, 0, Math.PI * 2); C_fs(c, '#2b2b30', lw * 0.8); });
  const [HL, HR] = C_hands(p);
  const shL = [hx - 24, top + 14], shR = [hx + 24, top + 14];
  const upL = HL[1] < top - 10, upR = HR[1] < top - 10;
  if (p.back) { C_arm(c, ...shL, HL[0] + hx * .3, HL[1], lw, 0.3); C_arm(c, ...shR, HR[0] + hx * .3, HR[1], lw, -0.3); }
  // тело
  C_bean(c, hx * 0.6, top, bot, 24, 30); C_fs(c, '#3f74c4', 0);
  c.save(); C_bean(c, hx * 0.6, top, bot, 24, 30); c.clip();
  c.fillStyle = 'rgba(10,20,60,.22)'; c.fillRect(hx + 8, top - 10, 40, 90);
  if (!p.back) {
    c.fillStyle = '#f3efe6'; c.beginPath(); c.moveTo(hx - 24, top - 4); c.lineTo(hx + 24, top - 4); c.lineTo(hx + 13, top + 16); c.lineTo(hx - 13, top + 16); c.closePath(); c.fill(); // рубашка в вырезе
    c.fillStyle = '#3f74c4'; c.beginPath(); c.roundRect(hx - 15, top + 12, 30, 26, 4); c.fill(); // нагрудник
  }
  for (let i = 0; i < 50; i++) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(hx - 30 + Rn(i) * 60, top + Rn(i * 3) * 60, 1.4, 1.4); }
  c.restore();
  C_bean(c, hx * 0.6, top, bot, 24, 30); C_fs(c, null, lw);
  if (!p.back) {
    c.beginPath(); c.roundRect(hx - 15, top + 12, 30, 26, 4); C_fs(c, null, lw * 0.6);
    C_line(c, [hx - 15, top + 14, hx - 21, top + 1], lw * 0.9, '#2c5596'); C_line(c, [hx + 15, top + 14, hx + 21, top + 1], lw * 0.9, '#2c5596');
    [[-11, 1], [11, 1]].forEach(([x]) => { C_circ(c, hx + x, top + 16, 2.4); C_fs(c, '#e8c25a', 1); });
    // гаечный ключ в кармане
    C_line(c, [hx + 6, top + 30, hx + 9, top + 8], 3.2, '#9aa3ad'); c.beginPath(); c.arc(hx + 9, top + 6, 4.2, Math.PI * 0.9, Math.PI * 2.4); c.lineWidth = 2.6; c.strokeStyle = '#9aa3ad'; c.stroke();
    c.beginPath(); c.roundRect(hx - 2, top + 22, 16, 13, 2); C_fs(c, '#3569b5', lw * 0.6);
    C_line(c, [hx * 0.6, top + 40, hx * 0.5, bot - 2], lw * 0.5, 'rgba(0,0,0,.35)');
  }
  if (!p.back && (upL || upR)) { if (upL) C_arm(c, ...shL, HL[0] + hx * .3, HL[1], lw, 0.3, p.fingerL); if (upR) C_arm(c, ...shR, HR[0] + hx * .3, HR[1], lw, -0.3, p.finger); }
  C_line(c, [hx, top - 1, hx, top - 6], lw * 1.5);
  // волосы сзади/контур
  const hc = '#e2742a', hcD = '#b9561a';
  C_head(c, hx, hy, R, lw, p.tint);
  if (p.back) {
    c.save(); C_circ(c, hx, hy, R); c.clip(); c.fillStyle = hc; c.fillRect(hx - R - 2, hy - R - 2, 2 * R + 4, R * 1.55); c.restore(); C_circ(c, hx, hy, R); C_fs(c, null, lw);
    c.beginPath(); c.roundRect(hx - R - 2, hy - R * 0.62, 2 * R + 4, 9, 3); C_fs(c, '#5a3a22', lw * 0.7);
  } else {
    // шапка волос с вихрами
    c.beginPath(); c.moveTo(hx - R - 2, hy - 2);
    c.quadraticCurveTo(hx - R - 6, hy - R - 8, hx - 14, hy - R - 6);
    c.lineTo(hx - 10, hy - R - 18 - (p.spring || 0) * 3); c.lineTo(hx - 2, hy - R - 6); c.lineTo(hx + 6, hy - R - 20 - (p.spring || 0) * 3); c.lineTo(hx + 12, hy - R - 5);
    c.lineTo(hx + 24, hy - R - 12); c.quadraticCurveTo(hx + R + 4, hy - R + 6, hx + R + 2, hy - 2);
    c.lineTo(hx + R * 0.82, hy - R * 0.42); c.lineTo(hx + R * 0.45, hy - R * 0.55); c.lineTo(hx + R * 0.2, hy - R * 0.38); c.lineTo(hx - R * 0.05, hy - R * 0.56); c.lineTo(hx - R * 0.35, hy - R * 0.4); c.lineTo(hx - R * 0.7, hy - R * 0.55); c.closePath();
    C_fs(c, hc, lw);
    c.beginPath(); c.arc(hx - 12, hy - R * 0.85, 10, Math.PI * 1.1, Math.PI * 1.55); c.lineWidth = 2; c.strokeStyle = 'rgba(255,230,190,.5)'; c.stroke();
    // гогглы: ремешок + две линзы (на лбу или на глазах)
    const gd = p.goggles ? R * 0.42 : 0, gy = hy - R * 0.62 + gd;
    c.beginPath(); c.roundRect(hx - R - 1, gy - 3.5, 2 * R + 2, 7, 3); C_fs(c, '#5a3a22', lw * 0.6);
    [-1, 1].forEach(s => { C_circ(c, hx + s * R * 0.33, gy, R * 0.24); C_fs(c, '#8a8f96', lw * 0.8); C_circ(c, hx + s * R * 0.33, gy, R * 0.17); C_fs(c, p.goggles ? '#2a2a2e' : '#ffbe4a', lw * 0.5); C_circ(c, hx + s * R * 0.33 - 2.5, gy - 2.5, 2.2); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); });
    const ps = Object.assign({}, p); if (p.goggles) ps.eyes = 'none';
    C_face(c, ps, hx, hy + R * 0.02, R, { freckles: true });
    if (p.sweat) C_sweat(c, hx + R * 0.75, hy - R * 0.25, 1.2);
  }
  if (p.steam) { C_steam(c, hx - R * 0.8, hy - R * 0.6, 1, p.ph || 0); C_steam(c, hx + R * 0.8, hy - R * 0.6, 1, (p.ph || 0) + 0.5); }
  if (!p.back) { if (!upL) C_arm(c, ...shL, HL[0] + hx * .3, HL[1], lw, 0.3, p.fingerL); if (!upR) C_arm(c, ...shR, HR[0] + hx * .3, HR[1], lw, -0.3, p.finger); }
}

// ---------------- МАСТЕР ГВОЗДЕВ ----------------
// плоская кепка, пышные седые усы и брови, коричневый жилет поверх белой рубашки, часы на цепочке, круглое пузо
function drawMaster(c, p) {
  const lw = 2.7, sq = p.sq || 0, hx = (p.lean || 0) * 10, R = 40, hy = -160 + sq * 6 + (p.dy || 0);
  const top = -112 + sq * 4, bot = -42;
  [-13, 13].forEach((lx, i) => { const st = (p.step || 0) * (i ? 1 : -1); C_line(c, [lx * 0.8, bot + 2, lx + st * 9, -6], lw * 1.5); c.beginPath(); c.ellipse(lx + st * 9 + (i ? 5 : -5), -5, 12, 6, 0, 0, Math.PI * 2); C_fs(c, '#3b2414', lw * 0.8); });
  const [HL, HR] = C_hands(p);
  const shL = [hx - 28, top + 14], shR = [hx + 28, top + 14];
  const upL = HL[1] < top - 10, upR = HR[1] < top - 10;
  if (p.back) { C_arm(c, ...shL, HL[0] + hx * .3, HL[1], lw, 0.3); C_arm(c, ...shR, HR[0] + hx * .3, HR[1], lw, -0.3); }
  C_bean(c, hx * 0.6, top, bot, 28, 40); C_fs(c, '#f2ede3', 0); // рубашка
  c.save(); C_bean(c, hx * 0.6, top, bot, 28, 40); c.clip();
  if (!p.back) { // жилет: две полы
    c.fillStyle = '#7b4a28'; c.beginPath(); c.moveTo(hx - 40, top - 4); c.lineTo(hx - 8, top - 4); c.lineTo(hx - 2, bot + 6); c.lineTo(hx - 50, bot + 6); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(hx + 40, top - 4); c.lineTo(hx + 8, top - 4); c.lineTo(hx + 2, bot + 6); c.lineTo(hx + 50, bot + 6); c.closePath(); c.fill();
    for (let i = 0; i < 90; i++) { c.fillStyle = 'rgba(40,20,8,.25)'; c.fillRect(hx - 44 + Rn(i * 3) * 88, top + Rn(i * 7) * 70, 1.4, 1.4); }
  } else { c.fillStyle = '#7b4a28'; c.fillRect(hx - 60, top - 10, 120, 100); }
  c.fillStyle = 'rgba(30,15,5,.2)'; c.fillRect(hx + 12, top - 10, 50, 100);
  c.restore();
  C_bean(c, hx * 0.6, top, bot, 28, 40); C_fs(c, null, lw);
  if (!p.back) {
    C_line(c, [hx - 8, top - 2, hx - 2, bot + 4], lw * 0.7); C_line(c, [hx + 8, top - 2, hx + 2, bot + 4], lw * 0.7);
    [-26, -16, -6].forEach(y => { C_circ(c, hx - 9, bot + y - 10, 2.2); C_fs(c, '#e2c06a', 0.9); });
    c.beginPath(); c.moveTo(hx - 9, bot - 30); c.quadraticCurveTo(hx - 22, bot - 16, hx - 28, bot - 26); c.lineWidth = 1.6; c.strokeStyle = '#e2b84a'; c.stroke(); // цепочка часов
    // бабочка
    c.beginPath(); c.moveTo(hx, top + 2); c.lineTo(hx - 8, top - 3); c.lineTo(hx - 8, top + 7); c.closePath(); c.moveTo(hx, top + 2); c.lineTo(hx + 8, top - 3); c.lineTo(hx + 8, top + 7); c.closePath(); C_fs(c, '#2f3b52', lw * 0.5);
  }
  if (!p.back && (upL || upR)) { if (upL) C_arm(c, ...shL, HL[0] + hx * .3, HL[1], lw, 0.3); if (upR) C_arm(c, ...shR, HR[0] + hx * .3, HR[1], lw, -0.3, p.finger); }
  C_line(c, [hx, top - 1, hx, top - 6], lw * 1.5);
  // седые бакенбарды
  [-1, 1].forEach(s => { c.beginPath(); c.ellipse(hx + s * R * 0.9, hy + 4, 7, 14, 0, 0, 7); C_fs(c, '#d9d9d6', lw * 0.7); });
  C_head(c, hx, hy, R, lw, p.tint);
  // кепка (может слететь: capOff 0..1)
  const co = p.capOff || 0;
  if (co < 1) {
    c.save(); c.translate(hx + co * 70, hy - R * 0.45 - co * 120); c.rotate(-0.08 + co * 3);
    c.beginPath(); c.moveTo(-R - 3, 6); c.quadraticCurveTo(-R - 2, -R * 0.75, 0, -R * 0.78); c.quadraticCurveTo(R + 2, -R * 0.75, R + 3, 6); c.closePath(); C_fs(c, '#4b524a', lw);
    c.beginPath(); c.ellipse(R * 0.15, 6, R * 1.05, 6, 0, 0, Math.PI * 2); C_fs(c, '#3c423b', lw);
    C_circ(c, 0, -R * 0.74, 3.5); C_fs(c, '#3c423b', 1.2);
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(-R + Rn(i) * 2 * R, -R * 0.6 + Rn(i * 5) * R * 0.6, 1.5, 1.5); }
    c.restore();
  } else { // лысина + пушок
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(hx + i * 5, hy - R + 1); c.quadraticCurveTo(hx + i * 6 + 3, hy - R - 9, hx + i * 7 + 6, hy - R - 6); c.lineWidth = 1.4; c.strokeStyle = '#9a9a96'; c.stroke(); }
  }
  if (!p.back) {
    const mustache = (mx, my) => {
      const up = (p.smile || 0) * 4, blobs = []; for (let i = 0; i < 7; i++) { const k = i / 6; blobs.push([mx - R * 0.42 + k * R * 0.84, my - Math.sin(k * Math.PI) * 3 - (Math.abs(k - 0.5) > 0.3 ? up : 0), (i === 0 || i === 6) ? 6 : 8]); }
      c.beginPath(); blobs.forEach(([x, y, r]) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); }); c.fillStyle = '#eeeeec'; c.fill(); c.lineWidth = lw * 1.1; c.strokeStyle = INK; c.stroke();
      c.beginPath(); blobs.forEach(([x, y, r]) => { c.moveTo(x + r - 1.4, y); c.arc(x, y, r - 1.4, 0, 7); }); c.fillStyle = '#eeeeec'; c.fill();
    };
    C_face(c, p, hx, hy + R * 0.0, R, { bushy: true, browCol: '#9b9b98', mustache });
    if (p.sweat) C_sweat(c, hx + R * 0.78, hy - R * 0.2, 1.2);
  }
  if (p.steam) { C_steam(c, hx - R * 0.9, hy - R * 0.5, 1.1, p.ph || 0); C_steam(c, hx + R * 0.9, hy - R * 0.5, 1.1, (p.ph || 0) + 0.5); }
  if (!p.back) { if (!upL) C_arm(c, ...shL, HL[0] + hx * .3, HL[1], lw, 0.3); if (!upR) C_arm(c, ...shR, HR[0] + hx * .3, HR[1], lw, -0.3, p.finger); }
}

// крупная рука Сёмы с вытянутым пальцем (для сверхкрупного плана нажатия): кисть в начале координат, палец вправо
function drawFingerHand(c, press = 0) {
  const lw = 3;
  C_line(c, [-160, 40, -40, 6], 18); // предплечье-палка (толстая на крупном плане)
  c.beginPath(); c.ellipse(-10, 0, 34, 28, -0.15, 0, 7); C_fs(c, INK, 0);
  c.beginPath(); c.roundRect(10, -12 + press * 2, 62, 20, 10); C_fs(c, INK, 0); // указательный палец
  c.beginPath(); c.ellipse(-4, 22, 16, 9, 0.3, 0, 7); C_fs(c, INK, 0); // большой
  c.beginPath(); c.arc(-14, -10, 14, Math.PI * 1.1, Math.PI * 1.5); c.lineWidth = lw; c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke();
}
