// Плоские графичные персонажи «Девять из десяти»: рисуются 2D-кистью в холст-спрайт.
// Единицы — сантиметры, начало координат: у профессора — между ступнями, у ученика — на сиденье. Y вверх = минус.
const INK = '#17120e';
const Rn = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const clampN = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function P_circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }
function P_fillStroke(c, fill, lw) { if (fill) { c.fillStyle = fill; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); } }
function P_line(c, pts, w, col = INK) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.lineWidth = w; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); }

// Голова: белый круг, одна плоская серая тень-полумесяц справа-снизу, жирный контур.
function P_head(c, x, y, r, lw) {
  P_circ(c, x, y, r); c.fillStyle = '#d9d3c8'; c.fill();
  c.save(); P_circ(c, x, y, r); c.clip(); P_circ(c, x - r * 0.13, y - r * 0.1, r * 0.97); c.fillStyle = '#f4f1ea'; c.fill(); c.restore();
  P_circ(c, x, y, r); P_fillStroke(c, null, lw);
}
// Рука-палка: плечо → кисть (лёгкий изгиб), белая варежка с большим пальцем.
function P_arm(c, sx, sy, hx, hy, lw, bend = 0, chalk = false) {
  const mx = (sx + hx) / 2 + (hy - sy) * bend * 0.15, my = (sy + hy) / 2 - (hx - sx) * bend * 0.15;
  c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(mx, my, hx, hy); c.lineWidth = lw * 1.45; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
  const a = Math.atan2(hy - my, hx - mx), hr = lw * 2.4;
  if (chalk) { c.save(); c.translate(hx + Math.cos(a) * hr * 0.9, hy + Math.sin(a) * hr * 0.9); c.rotate(a); c.beginPath(); c.roundRect(-hr * 0.2, -hr * 0.35, hr * 1.5, hr * 0.7, hr * 0.2); P_fillStroke(c, '#fbfbf6', lw * 0.55); c.restore(); }
  P_circ(c, hx + Math.cos(a + 1.3) * hr * 0.75, hy + Math.sin(a + 1.3) * hr * 0.75, hr * 0.45); P_fillStroke(c, '#fbfaf5', lw * 0.7);
  P_circ(c, hx, hy, hr); P_fillStroke(c, '#fbfaf5', lw * 0.8);
}
function P_cloud(c, x, y, s, dir = 1) { // бровь-облако
  c.beginPath();
  [[-1, 0.2, .55], [-0.35, -0.25, .7], [0.35, -0.2, .66], [1, 0.25, .5]].forEach(([dx, dy, r]) => { c.moveTo(x + dx * s * dir + r * s, y + dy * s); c.arc(x + dx * s * dir, y + dy * s, r * s, 0, Math.PI * 2); });
  c.fillStyle = '#fbfaf7'; c.fill(); c.lineWidth = s * 0.28; c.strokeStyle = '#7d7871'; c.stroke();
  c.beginPath(); [[-1, 0.2, .55], [-0.35, -0.25, .7], [0.35, -0.2, .66], [1, 0.25, .5]].forEach(([dx, dy, r]) => { c.moveTo(x + dx * s * dir + r * s * 0.7, y + dy * s); c.arc(x + dx * s * dir, y + dy * s, r * s * 0.7, 0, Math.PI * 2); }); c.fillStyle = '#fbfaf7'; c.fill();
}

// ---------------- ПРОФЕССОР ----------------
// pose: view 'front'|'tq'|'side'|'back', dir ±1 (куда смотрит в 3/4 и профиль), hR/hL [x,y] кисти (см), chalk,
// brows 'calm'|'focus'|'stern'|'up'|'roof', eyes 'dot'|'half'|'line'|'closed', talk 0..1, smile 0..1, sq (squash), lean
function drawProf(c, p) {
  const v = p.view || 'front', d = p.dir || 1, lw = 2.3, sq = p.sq || 0;
  const hy = -140 + sq * 6, hx = (p.lean || 0) * 10, R = 35;
  c.save();
  // ноги и ботинки
  const legX = v === 'side' ? [-4, 5] : [-9, 9];
  legX.forEach((lx, i) => { const st = (p.step || 0) * (i ? 1 : -1); P_line(c, [lx * 0.8, -40, lx + st * 8, -5], lw * 1.45); c.beginPath(); c.ellipse(lx + st * 8 + (v === 'side' || v === 'tq' ? d * 5 : 0), -4, 9, 5, 0, 0, Math.PI * 2); P_fillStroke(c, '#3b2414', lw * 0.8); });
  // руки за пальто (дальняя рука в профиль) — рисуем после, если впереди
  const shR = [hx + (v === 'side' ? d * 4 : 21), -101 + sq * 4], shL = [hx + (v === 'side' ? -d * 2 : -21), -101 + sq * 4];
  const armR = p.hR || (v === 'side' ? [hx + d * 10, -56] : [hx + 26, -58]), armL = p.hL || (v === 'side' ? [hx - d * 3, -58] : [hx - 26, -58]);
  if (v === 'back') { P_arm(c, ...shR, ...armR, lw, p.bendR || 0, p.chalk); P_arm(c, ...shL, ...armL, lw, p.bendL || 0, false); }
  // пальто
  c.beginPath();
  const w0 = v === 'side' ? 15 : 22, w1 = v === 'side' ? 20 : 31;
  c.moveTo(hx - w0, -103 + sq * 4); c.quadraticCurveTo(hx - w0 - 6, -70, -w1, -38); c.lineTo(w1, -38); c.quadraticCurveTo(hx + w0 + 6, -70, hx + w0, -103 + sq * 4); c.closePath();
  P_fillStroke(c, '#8a5a2e', 0);
  // твидовый крап (детерминированный)
  c.save(); c.clip(); c.fillStyle = 'rgba(52,30,12,.45)';
  for (let i = 0; i < 140; i++) { c.fillRect(-32 + Rn(i) * 64, -104 + Rn(i * 3 + 1) * 66, 1.3, 1.3); }
  c.fillStyle = 'rgba(205,160,110,.35)'; for (let i = 0; i < 90; i++) c.fillRect(-32 + Rn(i * 7 + 5) * 64, -104 + Rn(i * 11 + 2) * 66, 1.2, 1.2);
  c.fillStyle = 'rgba(60,32,12,.22)'; c.fillRect(v === 'side' ? -d * 30 : 6, -110, 40, 80);
  c.restore();
  c.beginPath(); c.moveTo(hx - w0, -103 + sq * 4); c.quadraticCurveTo(hx - w0 - 6, -70, -w1, -38); c.lineTo(w1, -38); c.quadraticCurveTo(hx + w0 + 6, -70, hx + w0, -103 + sq * 4); c.closePath(); P_fillStroke(c, null, lw);
  if (v === 'front' || v === 'tq') {
    const o = v === 'tq' ? d * 7 : 0;
    // воротник, галстук, лацканы
    c.beginPath(); c.moveTo(hx + o - 10, -104); c.lineTo(hx + o, -86); c.lineTo(hx + o + 10, -104); c.closePath(); P_fillStroke(c, '#f6f3ec', lw * 0.7);
    c.beginPath(); c.moveTo(hx + o - 2.6, -100); c.lineTo(hx + o + 2.6, -100); c.lineTo(hx + o + 3.4, -80); c.lineTo(hx + o, -76); c.lineTo(hx + o - 3.4, -80); c.closePath(); P_fillStroke(c, '#b33a2a', lw * 0.55);
    P_line(c, [hx + o - 10, -104, hx + o - 3, -72, hx + o + 1, -40], lw * 0.6); P_line(c, [hx + o + 10, -104, hx + o + 4, -74], lw * 0.6);
    [-68, -60, -52, -44].forEach(y => { P_circ(c, hx + o + 5, y + 3, 1.9); P_fillStroke(c, '#5a3a20', lw * 0.4); });
    [[-24, 1], [8, 1]].forEach(([px]) => { if (v === 'tq' && px * d < 0 && Math.abs(px) > 20) return; c.beginPath(); c.rect(hx + px + o * 0.6, -63, 16, 14); P_fillStroke(c, '#7c4f27', lw * 0.6); P_line(c, [hx + px + o * 0.6, -63, hx + px + 16 + o * 0.6, -63], lw * 1.1, '#4a2e18'); });
  } else if (v === 'back') {
    P_line(c, [hx, -96, 0, -40], lw * 0.5, 'rgba(40,20,8,.6)'); P_line(c, [hx - 14, -72, hx + 14, -72], lw * 0.5, 'rgba(40,20,8,.5)');
  } else { // профиль
    P_line(c, [hx + d * 12, -102, hx + d * 15, -40], lw * 0.6); c.beginPath(); c.rect(hx + d * 2 - 7, -63, 14, 14); P_fillStroke(c, '#7c4f27', lw * 0.6);
  }
  // поднятые руки — за головой (выходят из-за неё, как в референсе)
  const upR = armR[1] < -112, upL = armL[1] < -112;
  if (v !== 'back') { if (upL) P_arm(c, ...shL, ...armL, lw, p.bendL || 0, !!p.chalkL); if (upR) P_arm(c, ...shR, ...armR, lw, p.bendR || 0, !p.chalkL && p.chalk); }
  // шея
  P_line(c, [hx, -104, hx, -110], lw * 1.4);
  // волосы-шипы (за головой)
  const N = 14; c.beginPath();
  for (let i = 0; i <= N; i++) {
    const a0 = v === 'side' ? (d < 0 ? Math.PI * 1.36 : Math.PI * 0.92) : v === 'back' ? Math.PI * 0.95 : Math.PI * 1.02, span = v === 'side' ? Math.PI * 0.72 : v === 'back' ? Math.PI * 1.1 : Math.PI * 0.96;
    const a = a0 + span * i / N, L = R + 9 + (i % 2 ? 2 : 10) + Rn(i + 3) * 4 + (p.spring || 0) * Math.sin(i * 1.7) * 3;
    const ab = a - span / N * 0.5, ae = a + span / N * 0.5;
    c.lineTo(hx + Math.cos(ab) * (R - 2), hy + Math.sin(ab) * (R - 2)); c.lineTo(hx + Math.cos(a) * L, hy + Math.sin(a) * L); c.lineTo(hx + Math.cos(ae) * (R - 2), hy + Math.sin(ae) * (R - 2));
  }
  c.closePath(); P_fillStroke(c, '#eceef0', lw);
  // голова
  if (v === 'back') {
    P_head(c, hx, hy, R, lw);
    c.save(); P_circ(c, hx, hy, R); c.clip(); c.fillStyle = '#eceef0'; c.fillRect(hx - R, hy - R, 2 * R, 2 * R * 0.78);
    for (let i = 0; i < 9; i++) { const x = hx - 28 + i * 7; P_line(c, [x, hy - 30, x + (i - 4) * 2.2, hy + 4], 1.1, 'rgba(120,124,128,.8)'); }
    c.restore(); P_circ(c, hx, hy, R); P_fillStroke(c, null, lw);
  } else {
    P_head(c, hx, hy, R, lw);
    const fo = v === 'tq' ? d * 11 : v === 'side' ? d * 22 : 0, es = v === 'side' ? 0 : v === 'tq' ? 10 : 12.5;
    // морщины
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(hx + fo * 0.7, hy - 16 + i * 4.5 + 30, 30 - i * 2, Math.PI * 1.36, Math.PI * 1.64); c.lineWidth = 0.9; c.strokeStyle = 'rgba(120,115,108,.7)'; c.stroke(); }
    // брови
    const bt = { calm: [0, 0], focus: [0.22, 1.5], stern: [0.38, 3], up: [-0.12, -3.5], roof: [-0.35, -2] }[p.brows || 'calm'];
    const eyes = v === 'side' ? [[hx + fo, 1]] : [[hx + fo - es, -1], [hx + fo + es, 1]];
    eyes.forEach(([ex, s]) => { c.save(); c.translate(ex, hy - 11 + bt[1]); c.rotate(bt[0] * s * (v === 'side' ? -d : 1)); P_cloud(c, 0, 0, 4.4, s); c.restore(); });
    eyes.forEach(([ex]) => {
      const ey = hy - 2.5, e = p.eyes || 'dot';
      if (e === 'dot') { P_circ(c, ex, ey, 2.5); c.fillStyle = INK; c.fill(); P_circ(c, ex - 0.8, ey - 0.9, 0.7); c.fillStyle = '#fff'; c.fill(); }
      else if (e === 'half') { P_line(c, [ex - 4, ey - 0.5, ex + 4, ey - 0.5], 1.4); c.beginPath(); c.arc(ex, ey - 0.4, 2.4, 0, Math.PI); c.fillStyle = INK; c.fill(); }
      else if (e === 'line') P_line(c, [ex - 3.5, ey, ex + 3.5, ey], 1.8);
      else { c.beginPath(); c.arc(ex, ey - 1.5, 3.4, 0.15 * Math.PI, 0.85 * Math.PI); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
    });
    // нос — крошечная дуга
    c.beginPath(); c.arc(hx + fo + (v === 'side' ? d * 9 : 0), hy + 5, 2.4, Math.PI * 0.1, Math.PI * 0.9); c.lineWidth = 1; c.strokeStyle = 'rgba(70,60,50,.8)'; c.stroke();
    // рот (под усами)
    const tk = p.talk || 0;
    if (tk > 0.02) { c.beginPath(); c.ellipse(hx + fo + (v === 'side' ? d * 6 : 0), hy + 17 + tk * 2, 4.2 * (0.6 + tk * 0.5), 1.5 + tk * 4, 0, 0, Math.PI * 2); P_fillStroke(c, '#3a1a14', 1); }
    // усы-морж
    const mx = hx + fo + (v === 'side' ? d * 9 : 0), my = hy + 11 - (p.smile || 0) * 1.5, mw = v === 'side' ? 11 : 15, up = (p.smile || 0) * 3 + (p.twitch || 0);
    const blobs = [];
    for (let i = 0; i < 7; i++) { const k = i / 6, x = mx - mw + k * 2 * mw, y = my + 1 - Math.sin(k * Math.PI) * 2.5 - (Math.abs(k - 0.5) > 0.3 ? up * 0.8 : 0); blobs.push([x, y, (i === 0 || i === 6) ? 4.2 : 5.6]); }
    c.beginPath(); blobs.forEach(([x, y, r]) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }); c.fillStyle = '#fbfaf7'; c.fill(); c.lineWidth = lw * 1.1; c.strokeStyle = '#3d3934'; c.stroke();
    c.beginPath(); blobs.forEach(([x, y, r]) => { c.moveTo(x + r - 1, y); c.arc(x, y, r - 1.1, 0, Math.PI * 2); }); c.fillStyle = '#fbfaf7'; c.fill();
    c.beginPath(); blobs.forEach(([x, y, r], i) => { if (i % 2) { c.moveTo(x - 2, y + 2.5); c.quadraticCurveTo(x, y + 4, x + 2, y + 2.5); } }); c.lineWidth = 0.8; c.strokeStyle = 'rgba(120,115,108,.8)'; c.stroke();
  }
  if (v !== 'back') { if (!upR) P_arm(c, ...shR, ...armR, lw, p.bendR || 0, !p.chalkL && p.chalk); if (!upL) P_arm(c, ...shL, ...armL, lw, p.bendL || 0, !!p.chalkL); }
  c.restore();
}

// ---------------- УЧЕНИКИ ----------------
const HAIR = {
  honey: '#d7a24a', chestnut: '#7a4a26', black: '#1b1b20', ginger: '#d9662a', lightbrown: '#a9814f', ash: '#8f9298',
  tosha: '#f08a24', savva: '#15171c'
};
// spec: {hair:'bowl'|'bun'|'side'|'knit'|'tosha'|'gosha'|'savva', hc, jacket, glasses:'thick'|'thin', freckles}
// pose: {eyes:'dot'|'up'|'laugh'|'happy'|'half'|'wide'|'side'|'closed', mouth:'smile'|'D'|'o'|'flat'|'grin'|'talk', talk, tears, arms:'down'|'up'|'point'|'slap'|'wide'|'cap'|'glasses'|'write', ph (фаза), sq}
function drawStudent(c, s, p) {
  const lw = 1.9, sq = p.sq || 0, ph = p.ph || 0;
  const hx = (p.lean || 0) * 6, hy = -86 + sq * 4 + (p.dy || 0), R = 21;
  const jc = s.jacket;
  // руки сзади тела (для 'down' кисти на парте рисуем после)
  // торс
  c.beginPath(); c.moveTo(hx - 13, -64 + sq * 3); c.quadraticCurveTo(-20, -40, -20, 0); c.lineTo(20, 0); c.quadraticCurveTo(20, -40, hx + 13, -64 + sq * 3); c.closePath();
  P_fillStroke(c, jc, 0);
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(hx + 4, -70, 30, 80); c.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < 40; i++) c.fillRect(-20 + Rn(i + 3) * 40, -66 + Rn(i * 5) * 66, 0.9, 0.9); c.restore();
  c.beginPath(); c.moveTo(hx - 13, -64 + sq * 3); c.quadraticCurveTo(-20, -40, -20, 0); c.lineTo(20, 0); c.quadraticCurveTo(20, -40, hx + 13, -64 + sq * 3); c.closePath(); P_fillStroke(c, null, lw);
  // воротник/детали
  if (!p.back) {
  c.beginPath(); c.moveTo(hx - 7, -65); c.lineTo(hx, -53); c.lineTo(hx + 7, -65); c.closePath(); P_fillStroke(c, '#f6f3ec', lw * 0.6);
  if (s.tie) { c.beginPath(); c.moveTo(hx - 1.8, -62); c.lineTo(hx + 1.8, -62); c.lineTo(hx + 2.4, -42); c.lineTo(hx, -39); c.lineTo(hx - 2.4, -42); c.closePath(); P_fillStroke(c, s.tie, lw * 0.45); P_line(c, [hx - 8, -64, hx - 4, -30], lw * 0.5); P_line(c, [hx + 8, -64, hx + 4, -30], lw * 0.5); }
  else { P_line(c, [hx, -53, hx * 0.5, 0], lw * 0.9, s.zip || 'rgba(0,0,0,.45)'); c.beginPath(); c.moveTo(hx - 13, -64); c.quadraticCurveTo(hx - 6, -58, hx - 3, -63); c.moveTo(hx + 13, -64); c.quadraticCurveTo(hx + 6, -58, hx + 3, -63); c.lineWidth = lw * 0.6; c.strokeStyle = INK; c.stroke(); }
  }
  P_line(c, [hx, -64, hx, -68], lw * 1.3);
  // волосы сзади (пучок/хохолок за головой рисуем потом поверх, т.к. наверху)
  P_head(c, hx, hy, R, lw);
  if (p.back) { drawStudentBackHair(c, s, hx, hy, R, lw); P_arms(c, p, hx, sq, ph, hy, lw); return; }
  // волосы
  c.save();
  const hc = s.hc;
  if (s.hair === 'bowl' || s.hair === 'savva' || s.hair === 'bun') {
    c.beginPath(); c.moveTo(hx - R - 1.5, hy + 1); c.arc(hx, hy, R + 1.5, Math.PI, 0); c.lineTo(hx + R + 1.5, hy + 1);
    c.lineTo(hx + R * 0.8, hy - 6); c.lineTo(hx - R * 0.8, hy - 6); c.closePath(); P_fillStroke(c, hc, lw);
    if (s.hair === 'savva') { c.beginPath(); c.arc(hx - 4, hy - 8, 12, Math.PI * 1.2, Math.PI * 1.5); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.35)'; c.stroke(); }
    if (s.hair === 'bun') { P_circ(c, hx + 2, hy - R - 6, 8); P_fillStroke(c, hc, lw); }
  } else if (s.hair === 'side') {
    c.beginPath(); c.moveTo(hx - R - 1.5, hy + 2); c.arc(hx, hy, R + 1.5, Math.PI, 0); c.lineTo(hx + R + 1, hy - 2);
    c.quadraticCurveTo(hx + 4, hy - 18, hx - 10, hy - 5); c.closePath(); P_fillStroke(c, hc, lw);
  } else if (s.hair === 'knit') {
    c.beginPath(); c.moveTo(hx - R - 2, hy - 4); c.arc(hx, hy - 4, R + 2, Math.PI, 0); c.closePath(); P_fillStroke(c, hc, lw);
    c.beginPath(); c.roundRect(hx - R - 3, hy - 8, 2 * R + 6, 7, 3); P_fillStroke(c, '#7b7e84', lw * 0.8);
    for (let i = -3; i <= 3; i++) P_line(c, [hx + i * 6, hy - 7, hx + i * 6, hy - 2], 0.8, 'rgba(0,0,0,.4)');
  } else if (s.hair === 'tosha') {
    c.beginPath(); c.moveTo(hx - R - 2, hy + 2); c.quadraticCurveTo(hx - R - 4, hy - R - 14, hx - 2, hy - R - 12); c.quadraticCurveTo(hx + R + 4, hy - R - 12, hx + R + 2, hy + 2);
    c.lineTo(hx + R * 0.7, hy - 7); c.lineTo(hx - R * 0.7, hy - 7); c.closePath(); P_fillStroke(c, hc, lw);
    c.beginPath(); c.moveTo(hx - 4, hy - R - 11); c.quadraticCurveTo(hx + 2, hy - R - 26, hx + 12, hy - R - 20); c.quadraticCurveTo(hx + 4, hy - R - 18, hx + 3, hy - R - 11); c.closePath(); P_fillStroke(c, hc, lw);
    c.beginPath(); c.arc(hx - 8, hy - R - 3, 7, Math.PI * 1.1, Math.PI * 1.5); c.lineWidth = 1.6; c.strokeStyle = 'rgba(255,255,255,.4)'; c.stroke();
  } else if (s.hair === 'gosha') {
    P_line(c, [hx - R + 1, hy - 4, hx - R + 2, hy + 4], 3.2, '#1b1b20'); P_line(c, [hx + R - 1, hy - 4, hx + R - 2, hy + 4], 3.2, '#1b1b20');
    c.beginPath(); c.ellipse(hx, hy - 11, R + 6, 10, 0, Math.PI, 0); c.lineTo(hx + R + 6, hy - 10); c.quadraticCurveTo(hx, hy - 4, hx - R - 6, hy - 10); c.closePath(); P_fillStroke(c, '#6b7340', lw);
    P_circ(c, hx, hy - 20, 1.8); c.fillStyle = INK; c.fill();
    c.beginPath(); c.moveTo(hx - 15, hy - 7); c.quadraticCurveTo(hx, hy - 1, hx + 15, hy - 7); c.quadraticCurveTo(hx, hy + 1.5, hx - 15, hy - 7); P_fillStroke(c, '#4f5530', lw * 0.8);
  }
  c.restore();
  // лицо
  const e = p.eyes || 'dot', ex = [hx - 7.5, hx + 7.5], ey = hy + 3 + (p.eyeDy || 0), lk = p.look || 0;
  ex.forEach((x, i) => {
    const X = x + lk * 3;
    if (e === 'dot' || e === 'up' || e === 'side') { P_circ(c, X + (e === 'side' ? 3 : 0), ey - (e === 'up' ? 2 : 0), 2.3); c.fillStyle = INK; c.fill(); }
    else if (e === 'wide') { P_circ(c, X, ey, 4); P_fillStroke(c, '#fff', 1.2); P_circ(c, X, ey, 1.8); c.fillStyle = INK; c.fill(); }
    else if (e === 'laugh') { const s2 = i ? -1 : 1; P_line(c, [X - 3.6 * s2, ey - 3.2, X + 2.8 * s2, ey, X - 3.6 * s2, ey + 3.2], 1.9); }
    else if (e === 'happy') { c.beginPath(); c.arc(X, ey + 1.5, 3.4, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = 1.8; c.strokeStyle = INK; c.stroke(); }
    else if (e === 'half') { P_line(c, [X - 4, ey - 1, X + 4, ey - 1], 1.4); c.beginPath(); c.arc(X + lk, ey - 0.8, 2.3, 0, Math.PI); c.fillStyle = INK; c.fill(); }
    else if (e === 'closed') P_line(c, [X - 3.5, ey + 0.5, X + 3.5, ey + 0.5], 1.6);
  });
  if (p.tears) { ex.forEach((x, i) => { const s2 = i ? 1 : -1, k = (ph * 2.3 + i * 0.5) % 1; c.beginPath(); const tx = x + s2 * 6, ty = ey + 3 + k * 6; c.moveTo(tx, ty - 3); c.quadraticCurveTo(tx + 2.4, ty + 1, tx, ty + 2.2); c.quadraticCurveTo(tx - 2.4, ty + 1, tx, ty - 3); P_fillStroke(c, '#7fd0f2', 0.8); }); }
  if (s.glasses === 'thick') ex.forEach(x => { P_circ(c, x + lk * 2, ey, 6.8); c.lineWidth = 2.4; c.strokeStyle = INK; c.stroke(); });
  if (s.glasses === 'thin') { ex.forEach(x => { P_circ(c, x + lk * 2, ey, 6.2); c.lineWidth = 1.1; c.strokeStyle = '#6d7178'; c.stroke(); }); P_line(c, [ex[0] + 6, ey, ex[1] - 6, ey], 1, '#6d7178'); if (p.glint) { c.save(); c.globalAlpha = p.glint; ex.forEach(x => { P_circ(c, x + 1, ey - 1, 5); c.fillStyle = 'rgba(255,240,190,.75)'; c.fill(); }); c.restore(); } }
  if (s.freckles) ex.forEach((x, i) => { for (let k = 0; k < 6; k++) { P_circ(c, x + (i ? 3 : -3) + (k % 3 - 1) * 2.4, ey + 7 + Math.floor(k / 3) * 2.2, 0.75); c.fillStyle = '#c0703a'; c.fill(); } });
  const m = p.mouth || 'smile', my = hy + 12, tk = p.talk || 0;
  if (m === 'smile') { c.beginPath(); c.arc(hx + lk * 2, my - 4, 5, Math.PI * 0.2, Math.PI * 0.8); c.lineWidth = 1.5; c.strokeStyle = INK; c.stroke(); }
  else if (m === 'flat') P_line(c, [hx - 4 + lk * 2, my, hx + 4 + lk * 2, my], 1.5);
  else if (m === 'o') { c.beginPath(); c.ellipse(hx, my, 2.6, 3.4, 0, 0, Math.PI * 2); P_fillStroke(c, '#5a1f1f', 1.2); }
  else if (m === 'grin') { c.beginPath(); c.arc(hx + lk * 2, my - 6, 8.5, Math.PI * 0.18, Math.PI * 0.82); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
  else if (m === 'D' || m === 'talk') {
    const op = m === 'D' ? 0.75 + 0.25 * Math.abs(Math.sin(ph * 14)) : tk, w = m === 'D' ? 9 : 5 + tk * 2;
    c.beginPath(); c.moveTo(hx - w, my - 2); c.lineTo(hx + w, my - 2); c.quadraticCurveTo(hx + w, my + 2 + op * 9, hx, my + 2 + op * 9); c.quadraticCurveTo(hx - w, my + 2 + op * 9, hx - w, my - 2); c.closePath();
    P_fillStroke(c, '#5a1f1f', 1.3);
    if (op > 0.4) { c.save(); c.clip(); c.beginPath(); c.ellipse(hx, my + 2 + op * 9, w * 0.6, 4, 0, 0, Math.PI * 2); c.fillStyle = '#e0685f'; c.fill(); c.restore(); }
  }
  P_arms(c, p, hx, sq, ph, hy, lw);
}
function P_arms(c, p, hx, sq, ph, hy, lw) {
  const sh = [[hx - 12, -60 + sq * 3], [hx + 12, -60 + sq * 3]], a = p.arms || 'down', w = Math.sin(ph * 12);
  let H;
  if (a === 'down') H = [[-19, -42], [19, -42]];
  else if (a === 'up') H = [[-33 - w * 3, -96 + w * 6], [33 + w * 3, -96 - w * 6]];
  else if (a === 'wide') H = [[-38, -72], [38, -72]];
  else if (a === 'point') H = [[-19, -42], [34 + w, -76]];
  else if (a === 'slap') H = [[-19, -42], [24, -44 - Math.max(0, Math.sin(ph * 9)) * 22]];
  else if (a === 'fist') H = [[-34 - w * 2, -90 + w * 5], [22, -44 - Math.max(0, Math.sin(ph * 10)) * 20]];
  else if (a === 'cap') H = [[-14, -98 + (p.capPull || 0) * 6], [14, -98 + (p.capPull || 0) * 6]];
  else if (a === 'glasses') H = [[-19, -42], [8, hy + 1]];
  else if (a === 'write') H = [[-14, -43], [12 + Math.sin(ph * 20) * 2, -43]];
  else if (a === 'lower') { const k = p.lowerK || 0; H = [[-19, -42], [34 - k * 15, -76 + k * 34]]; }
  else if (a === 'chin') H = [[-19, -42], [6, hy + 18]];
  else H = [[-19, -42], [19, -42]];
  P_arm(c, ...sh[0], H[0][0] + hx * 0.3, H[0][1], lw, 0.4);
  P_arm(c, ...sh[1], H[1][0] + hx * 0.3, H[1][1], lw, -0.4);
}

function drawStudentBackHair(c, s, hx, hy, R, lw) {
  const col = s.hair === 'gosha' ? '#1b1b20' : s.hc;
  c.save(); P_circ(c, hx, hy, R); c.clip();
  const cover = s.hair === 'knit' ? 0.1 : s.hair === 'side' ? 0.45 : 0.62;
  c.fillStyle = col; c.fillRect(hx - R - 2, hy - R - 2, 2 * R + 4, R * (1 + cover) + 2);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(hx + 4, hy - R, R, 2 * R);
  c.restore(); P_circ(c, hx, hy, R); P_fillStroke(c, null, lw);
  P_line(c, [hx - R * 0.93, hy + R * cover, hx + R * 0.93, hy + R * cover], lw);
  if (s.hair === 'knit') { c.beginPath(); c.moveTo(hx - R - 2, hy - 4); c.arc(hx, hy - 4, R + 2, Math.PI, 0); c.closePath(); P_fillStroke(c, s.hc, lw); c.beginPath(); c.roundRect(hx - R - 3, hy - 8, 2 * R + 6, 7, 3); P_fillStroke(c, '#7b7e84', lw * 0.8); }
  if (s.hair === 'bun') { P_circ(c, hx, hy - R - 5, 8); P_fillStroke(c, s.hc, lw); }
  if (s.hair === 'tosha') { c.beginPath(); c.moveTo(hx - R - 2, hy); c.quadraticCurveTo(hx - R - 4, hy - R - 14, hx, hy - R - 12); c.quadraticCurveTo(hx + R + 4, hy - R - 12, hx + R + 2, hy); c.closePath(); P_fillStroke(c, s.hc, lw); }
  if (s.hair === 'gosha') { c.beginPath(); c.ellipse(hx, hy - 11, R + 6, 10, 0, Math.PI, 0); c.lineTo(hx + R + 6, hy - 10); c.quadraticCurveTo(hx, hy - 4, hx - R - 6, hy - 10); c.closePath(); P_fillStroke(c, '#6b7340', lw); }
}

// Типажи массовки: только 6 причёсок и 6 цветов курток
const CROWD_HAIR = [['bowl', HAIR.honey], ['bowl', HAIR.chestnut], ['bowl', HAIR.black], ['bun', HAIR.ginger], ['side', HAIR.lightbrown], ['knit', HAIR.ash]];
const CROWD_JACKET = ['#b8933e', '#9c4f2c', '#2f3f63', '#5d6e3d', '#6b3d5c', '#6e7074'];
const SPEC = {
  tosha: { hair: 'tosha', hc: HAIR.tosha, jacket: '#e2b43a', glasses: 'thick', zip: '#9c7a1c' },
  gosha: { hair: 'gosha', hc: '#6b7340', jacket: '#1f8c8c', freckles: true, zip: '#b6e04a' },
  savva: { hair: 'savva', hc: HAIR.savva, jacket: '#4a4e55', glasses: 'thin', tie: '#1d2a4a' },
};
