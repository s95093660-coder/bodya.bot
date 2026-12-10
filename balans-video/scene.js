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
// купюра, разорванная пополам: k — насколько разлетелись половинки
function noteTorn(x, y, w, rot, den, k) {
  if (k <= 0) { note(x, y, w, rot, den); return; }
  const h = w * 0.46;
  [-1, 1].forEach(sd => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.translate(sd * k * w * 0.45, k * k * w * 0.5); ctx.rotate(sd * k * 0.8);
    ctx.beginPath(); ctx.moveTo(0, -h); for (let i = 0; i <= 6; i++) ctx.lineTo((i % 2 ? 5 : -5), -h / 2 + i * h / 6); ctx.lineTo(0, h); ctx.lineTo(sd * w, h); ctx.lineTo(sd * w, -h); ctx.closePath(); ctx.clip();
    note(0, 0, w, 0, den); ctx.restore();
  });
}
// куча купюр россыпью; k — доля (0.5 после проверки), poof — облачка исчезновения
function heap(t, x, y, w, seed, k = 1, poof = 0) {
  if (w < 10) return;
  const n = Math.round((8 + w / 9) * k), hm = w * 0.42 * Math.sqrt(k);
  const list = [];
  for (let i = 0; i < n; i++) { const u = R(i * 3 + seed) * 2 - 1, v = R(i * 7 + seed); list.push([u, v, i]); }
  list.sort((a, b) => a[1] - b[1]);
  shadow(x, y + 4, w * 0.62, 0.35);
  list.forEach(([u, v, i]) => {
    const yy = y - 8 - v * hm * (1 - u * u) - 4, xx = x + u * w * 0.46 * (1 - v * 0.35);
    note(xx, yy, clamp(w * 0.24, 34, 92), (R(i * 11 + seed) - 0.5) * 1.1, R(i * 13 + seed) > 0.86 ? 1000 : 100);
  });
  if (poof > 0 && poof < 1) for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ell(x + Math.cos(a) * w * 0.35 * (0.6 + poof), y - hm * 0.5 + Math.sin(a) * hm * 0.4 * (0.6 + poof) - poof * 40, 26 * (1 - poof * 0.5), 20 * (1 - poof * 0.5)); ctx.fillStyle = `rgba(255,255,255,${0.85 * (1 - poof)})`; ctx.fill(); }
}
// «море» купюр: верхний уровень top
function moneySea(t, top, seed = 5, x0 = -300, x1 = 1020) {
  if (top >= 1000) return;
  ctx.fillStyle = vgrad(top, 1500, [[0, '#b7c482'], [1, '#55642a']]);
  ctx.beginPath(); ctx.moveTo(x0, 1600); ctx.lineTo(x0, top + 10);
  for (let x = x0; x <= x1; x += 40) ctx.lineTo(x, top + Math.sin(x * 0.05 + seed) * 8);
  ctx.lineTo(x1, 1600); ctx.closePath(); ctx.fill();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 16; i++) {
    const x = x0 + ((i + R(r * 31 + i) * 0.8) / 16) * (x1 - x0), y = top + r * 60 + R(i * 5 + r) * 30;
    if (y > 1450) continue; note(x, y, 70 + R(i + r) * 26, (R(i * 7 + r) - 0.5) * 1.2, R(i * 13 + r * 3 + seed) > 0.85 ? 1000 : 100);
  }
}
function cracks(x, y, k, seed = 3, n = 9) {
  for (let j = 0; j < n; j++) {
    let px = x, py = y, an = j * (6.28 / n) + R(seed + j); const pts = [px, py];
    for (let s = 0; s < 9 * k; s++) { an += (R(seed * 10 + j * 13 + s) - .5) * 0.8; px += Math.cos(an) * 60; py += Math.sin(an) * 60; pts.push(px, py); }
    line(pts, 6, 'rgba(20,20,30,.8)'); line(pts, 2, '#ffffff');
  }
}
// плавающие в невесомости купюры (хук); tear — момент разрыва
function zeroG(t, n, seed, tear, dens = [5000, 1000, 5000, 100]) {
  for (let i = 0; i < n; i++) {
    const x = R(i * 3 + seed) * 820 - 50 + Math.sin(t * 0.6 + i) * 30, y = 120 + R(i * 5 + seed) * 1000 + Math.cos(t * 0.5 + i * 2) * 26 - t * 8 * R(i);
    const w = 60 + R(i * 7) * 60, rot = t * (R(i) - 0.5) * 1.5 + i;
    const k = tear ? clamp((t - tear - R(i) * 0.15) / 0.7) : 0;
    noteTorn(x, y, w, rot, dens[i % dens.length], k * 1.3);
    if (k <= 0 && Math.sin(t * 3 + i * 1.7) > 0.93) sparkle(x + w * 0.3, y - 8, 12, 1);
  }
}

// ---------- окружение ----------
function wallClock(x, y, r, h) {
  ell(x, y, r + 8, r + 8); ol('#3a2a22', 5); ell(x, y, r, r); ol('#fffaf0', 4);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line([x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8, x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92], i % 3 ? 3 : 6, INK); }
  const ah = (h % 12) / 12 * Math.PI * 2 - Math.PI / 2, am = (h % 1) * Math.PI * 2 - Math.PI / 2;
  line([x, y, x + Math.cos(ah) * r * 0.5, y + Math.sin(ah) * r * 0.5], 8, INK);
  line([x, y, x + Math.cos(am) * r * 0.78, y + Math.sin(am) * r * 0.78], 5, '#d0302a');
  ell(x, y, 6, 6); ctx.fillStyle = INK; ctx.fill();
}
function skyCol(tod) { // tod: 0 — полдень, 0.5 — полночь
  const n = (1 - Math.cos(tod * Math.PI * 2)) / 2;
  return [mixC('#7cc6ff', '#0a1238', n), mixC('#d8f0ff', '#28306a', n), n];
}
// квартира Тимы. o: tod, clock, cal, piles(fn), fridgeTop, noDesk, phoneDesk(fn)
function envFlat(t, o = {}) {
  const [s0, s1, night] = skyCol(o.tod || 0);
  layer(0.4, () => {
    fillAll(vgrad(-300, 1100, [[0, mixC('#f2d3a6', '#3a3550', night * 0.8)], [1, mixC('#d79a6a', '#24203a', night * 0.8)]]));
    for (let i = -14; i < 24; i++) { ctx.fillStyle = 'rgba(255,255,255,.05)'; ctx.fillRect(i * 64, -2000, 26, 4000); }
    // окно
    const wx = 50, wy = 200, ww = 250, wh = 330;
    rr(wx - 14, wy - 14, ww + 28, wh + 28, 10); ol('#f6efe4', 5);
    ctx.save(); rr(wx, wy, ww, wh, 4); ctx.fillStyle = vgrad(wy, wy + wh, [[0, s0], [1, s1]]); ctx.fill(); ctx.clip();
    const sa = (o.tod || 0) * Math.PI * 2; // солнце и луна бегут по небу
    ell(wx + ww / 2 + Math.sin(sa) * 120, wy + 110 - Math.cos(sa) * 80, 30, 30); ctx.fillStyle = '#fff3a0'; ctx.fill(); glow(wx + ww / 2 + Math.sin(sa) * 120, wy + 110 - Math.cos(sa) * 80, 120, 'rgba(255,240,170,.6)', 1 - night);
    ell(wx + ww / 2 - Math.sin(sa) * 120, wy + 110 + Math.cos(sa) * 80, 22, 22); ctx.fillStyle = '#e8eeff'; ctx.fill();
    for (let i = 0; i < 20; i++) { ell(wx + R(i) * ww, wy + R(i * 2) * wh * 0.5, 1.5, 1.5); ctx.fillStyle = `rgba(255,255,255,${night})`; ctx.fill(); }
    for (let i = 0; i < 8; i++) {
      const bh = 70 + R(i * 7 + 1) * 110, bx = wx - 10 + i * 34; ctx.fillStyle = mixC('#7a8ab0', '#0c1430', night); ctx.fillRect(bx, wy + wh - bh, 32, bh);
      for (let w = 0; w < 4; w++) if (R(i * 13 + w) > 1 - night * 0.6) { ctx.fillStyle = 'rgba(255,220,120,.85)'; ctx.fillRect(bx + 6 + (w % 2) * 12, wy + wh - bh + 10 + Math.floor(w / 2) * 16, 6, 7); }
    }
    ctx.restore();
    line([wx + ww / 2, wy, wx + ww / 2, wy + wh], 10, '#f6efe4'); line([wx, wy + wh / 2, wx + ww, wy + wh / 2], 10, '#f6efe4');
    ctx.fillStyle = '#5aa08a'; ctx.beginPath(); ctx.moveTo(wx - 40, wy - 30); ctx.quadraticCurveTo(wx + 14, wy + wh / 2, wx - 20, wy + wh + 40); ctx.lineTo(wx - 60, wy + wh + 40); ctx.lineTo(wx - 60, wy - 30); ctx.fill();
    ctx.beginPath(); ctx.moveTo(wx + ww + 40, wy - 30); ctx.quadraticCurveTo(wx + ww - 14, wy + wh / 2, wx + ww + 20, wy + wh + 40); ctx.lineTo(wx + ww + 60, wy + wh + 40); ctx.lineTo(wx + ww + 60, wy - 30); ctx.fill();
    // гирлянда
    ctx.beginPath(); ctx.moveTo(-40, 140); ctx.quadraticCurveTo(200, 210, 420, 140); ctx.quadraticCurveTo(600, 200, 780, 140); ctx.lineWidth = 3; ctx.strokeStyle = '#3a2a22'; ctx.stroke();
    for (let i = 0; i < 16; i++) { const u = i / 15, x = -40 + u * 820, y = 140 + Math.sin(u * Math.PI * 2) * -1 + (u < 0.56 ? Math.sin(u / 0.56 * Math.PI) * 36 : Math.sin((u - 0.56) / 0.44 * Math.PI) * 30); const on = 0.6 + 0.4 * Math.sin(t * 4 + i * 1.3); ell(x, y + 8, 6, 8); ctx.fillStyle = ['#ffd24d', '#ff7a9a', '#7affc8'][i % 3]; ctx.fill(); glow(x, y + 8, 30, 'rgba(255,220,140,.7)', on * (0.4 + night * 0.6)); }
    // часы и календарь
    wallClock(440, 260, 62, o.clock === undefined ? 13 : o.clock);
    rr(560, 360, 120, 140, 10); ol('#fff', 5); rr(560, 360, 120, 34, [10, 10, 0, 0]); ctx.fillStyle = '#e3352a'; ctx.fill(); rr(560, 360, 120, 140, 10); ol(null, 5);
    const cl = (o.cal || 'ДЕНЬ 1').split(' ');
    text(cl[0], 620, 420, 22, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01); text(cl[1] || '', 620, 462, 44, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
    // полка с растениями
    rr(350, 430, 170, 12, 4); ol('#8a5a32', 3);
    rr(370, 390, 34, 42, 6); ol('#c0704a', 3); [[387, 372, 24], [372, 384, 16], [402, 384, 16]].forEach(([x, y, r]) => { ell(x, y + Math.sin(t + x) * 2, r, r * 0.8); ol('#4aa05a', 3); });
    rr(440, 400, 26, 32, 5); ol('#e8e0d0', 3); line([453, 400, 445, 360], 4, '#3a8a4a'); line([453, 400, 462, 366], 4, '#3a8a4a');
    if (o.fridgeTop) o.fridgeTop();
  });
  layer(0.7, () => {
    // диван слева
    rr(-140, 740, 380, 150, 40); ol('#5a6fb0', 6); rr(-150, 840, 410, 120, 36); ol('#4a5e9a', 6); rr(200, 800, 70, 160, 30); ol('#5a6fb0', 6);
    rr(-60, 770, 120, 80, 20); ol('#f0c040', 4);
    // холодильник справа с магнитами
    rr(560, 460, 210, 520, 26); ol('#eef3f6', 6); line([560, 640, 770, 640], 5, INK); line([580, 560, 580, 610], 9, '#9aa6b0'); line([580, 680, 580, 760], 9, '#9aa6b0');
    [['#e05a4a', 620, 520], ['#4a8ae0', 680, 560], ['#f0c040', 640, 700], ['#5ab06a', 700, 760]].forEach(([c, x, y], i) => { rr(x - 14, y - 12, 28, 24, 6); ol(c, 3); });
    rr(610, 600, 60, 30, 4); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#999'; ctx.stroke();
  });
  layer(1, () => {
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(-3000, 972, 6720, 22);
    ctx.fillStyle = vgrad(990, 1500, [[0, mixC('#b98454', '#3a2c3a', night * 0.7)], [1, mixC('#5a3a22', '#120c18', night * 0.7)]]); ctx.fillRect(-3000, 992, 6720, 2000);
    for (let i = 0; i < 14; i++) line([-2000, 1000 + i * i * 5, 2720, 1000 + i * i * 5], 2, 'rgba(0,0,0,.14)');
    ell(330, 1120, 300, 60); ctx.fillStyle = '#c0504a'; ctx.fill(); ell(330, 1120, 260, 48); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.stroke();
    if (o.piles) o.piles();
    if (!o.noDesk) {
      // стол
      rr(450, 830, 300, 26, 6); ol('#a5703f', 5); line([475, 856, 475, 990], 14, '#7a4f2a'); line([725, 856, 725, 990], 14, '#7a4f2a');
      line([690, 830, 690, 760, 650, 730], 6, '#2a2a3a'); ctx.beginPath(); ctx.moveTo(612, 712); ctx.lineTo(672, 712); ctx.lineTo(662, 744); ctx.lineTo(622, 744); ctx.closePath(); ol('#e0b040', 3);
      if (o.deskTop) o.deskTop();
    }
    if (!night) glow(170, 1080, 320, 'rgba(255,210,140,.25)');
  });
}
// пентхаус ночью (мечта)
function envLux(t) {
  layer(0.15, () => {
    fillAll(vgrad(-300, 1200, [[0, '#120626'], [0.6, '#2c0f52'], [1, '#4a1a6a']]));
    for (let i = 0; i < 18; i++) {
      const bx = -300 + i * 80, bh = 220 + R(i * 9) * 460; ctx.fillStyle = mixC('#1a0c34', '#2a1448', R(i)); ctx.fillRect(bx, 1000 - bh, 70, bh + 100);
      for (let r = 0; r < bh / 36 - 1; r++) for (let c = 0; c < 2; c++) if (R(i * 50 + r * 3 + c) > 0.5) { ctx.fillStyle = R(i + r) > 0.5 ? 'rgba(255,200,110,.8)' : 'rgba(190,140,255,.7)'; ctx.fillRect(bx + 12 + c * 28, 1000 - bh + 14 + r * 36, 14, 16); }
    }
    bokeh(t, 18, 4, ['rgba(255,190,90,.7)', 'rgba(190,120,255,.7)'], 0.6, -100, 200, 920, 700, 20, 60);
  });
  layer(0.5, () => {
    for (let i = -4; i < 11; i++) line([i * 150, -600, i * 150, 990], 14, '#0c0618');
    ctx.save(); ctx.globalAlpha = 0.08; ctx.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 170 - 300, -300); ctx.lineTo(i * 170 - 220, -300); ctx.lineTo(i * 170 - 520, 990); ctx.lineTo(i * 170 - 600, 990); ctx.fill(); } ctx.restore();
    // люстра
    line([360, -300, 360, 90], 4, '#c9a040'); ell(360, 110, 90, 26); ol('#ffd96a', 4);
    for (let i = 0; i < 9; i++) { const x = 290 + i * 17.5; line([x, 120, x, 150 + (i % 2) * 18], 3, '#fff3c0'); ell(x, 156 + (i % 2) * 18, 4, 6); ctx.fillStyle = '#fffbe0'; ctx.fill(); }
    glow(360, 130, 260, 'rgba(255,220,140,.75)');
    for (let i = 0; i < 5; i++) beam(360, 140, (i - 2) * 0.32, 1100, 30, 300, 'rgba(255,220,150,.5)', 0.14);
  });
  layer(1, () => {
    ctx.fillStyle = vgrad(990, 1500, [[0, '#3a1a50'], [1, '#0c0418']]); ctx.fillRect(-3000, 990, 6720, 2000);
    for (let i = -10; i < 20; i++) line([i * 160, 990, i * 160 - 300, 1700], 2, 'rgba(255,255,255,.08)');
    glow(360, 1040, 400, 'rgba(255,200,120,.25)');
    // изумрудный бархатный диван
    shadow(360, 990, 380, 0.6);
    rr(40, 640, 640, 230, 70); ol('#1f7a5a', 6);
    for (let i = 0; i < 4; i++) { ell(130 + i * 150, 720, 8, 8); ctx.fillStyle = '#0f4a36'; ctx.fill(); }
    rr(20, 830, 680, 140, 50); ol('#25906a', 6); rr(0, 760, 110, 210, 50); ol('#1f7a5a', 6); rr(610, 760, 110, 210, 50); ol('#1f7a5a', 6);
    ctx.save(); ctx.globalAlpha = 0.25; line([70, 850, 650, 850], 10, '#8af0c8'); ctx.restore();
  });
}
// закатное небо для финала
function envSunset(t) {
  layer(0.1, () => {
    fillAll(vgrad(-400, 1300, [[0, '#1a6a8a'], [0.45, '#7ac0c0'], [0.7, '#ffb060'], [1, '#ff7a4a']]));
    glow(360, 900, 520, 'rgba(255,235,170,.9)'); ell(360, 900, 110, 110); ctx.fillStyle = '#fff4c8'; ctx.fill();
    for (let i = 0; i < 14; i++) beam(360, 900, Math.PI + (i - 6.5) * 0.24 + Math.sin(t * 0.3) * 0.04, 1600, 10, 260, 'rgba(255,230,160,.4)', 0.2);
    for (let i = 0; i < 4; i++) { const x = ((i * 300 + t * 10) % 1200) - 240, y = 260 + i * 90; ctx.fillStyle = 'rgba(255,220,200,.5)'; ell(x, y, 90, 22); ctx.fill(); ell(x + 50, y - 12, 50, 20); ctx.fill(); }
  });
  layer(0.4, () => { ctx.fillStyle = '#7a3a5a'; ctx.beginPath(); ctx.moveTo(-400, 1100); for (let x = -400; x <= 1120; x += 80) ctx.lineTo(x, 1000 - Math.abs(Math.sin(x * 0.006)) * 140); ctx.lineTo(1120, 1600); ctx.lineTo(-400, 1600); ctx.fill(); });
}
// одеяльный «буррито» с телефоном: n — сколько слоёв, glowK — свечение изнутри
function burrito(t, x, y, n, glowK, belt) {
  const cols = ['#e05a4a', '#4a8ae0', '#f0c040', '#5ab06a', '#a060d0'];
  ctx.save(); ctx.translate(x, y);
  if (glowK > 0) glow(0, -60, 260, 'rgba(90,200,255,.7)', glowK);
  shadow(0, 6, 220, 0.4);
  for (let i = 0; i < Math.max(1, Math.ceil(n)); i++) { const k = i < n - 1 ? 1 : (n % 1 || 1), r = 1 - i * 0.07; ctx.save(); ctx.scale(1, k); rr(-190 * r, -150 * r, 380 * r, 150 * r, 70 * r); ol(cols[i], 6); ctx.restore(); line([-150 * r, -100 * r, 150 * r, -100 * r], 3, 'rgba(255,255,255,.25)'); }
  if (n >= 1) { ell(178, -75, 30, 70); ol(cols[Math.min(4, Math.ceil(n) - 1)], 5); for (let j = 0; j < Math.ceil(n); j++) { ell(178, -75, 30 - j * 5, 70 - j * 12); ctx.lineWidth = 3; ctx.strokeStyle = cols[j]; ctx.stroke(); } }
  if (glowK > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = glowK * 0.5; ell(178, -75, 14, 30); ctx.fillStyle = '#5ac8ff'; ctx.fill(); ctx.restore(); }
  if (belt) { rr(-24, -160, 48, 170, 6); ol('#5a3a22', 5); rr(-18, -100, 36, 30, 4); ol('#d9b23c', 4); }
  ctx.restore();
}
// большая рука с указательным пальцем: tip — кончик
function fingerHand(tx, ty, ang, s, t) {
  ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang); ctx.scale(s, s);
  rr(-40, 0, 80, 300, 40); ol(TM.skin, 6); // палец
  rr(-26, 8, 52, 56, 18); ol('#ffe8e0', 4); // ноготь
  ctx.save(); ctx.globalAlpha = 0.5; rr(-16, 16, 20, 34, 8); ctx.fillStyle = '#9fe0ff'; ctx.fill(); ctx.restore();
  line([-30, 120, 30, 120], 4, 'rgba(120,60,40,.5)'); line([-30, 200, 30, 200], 4, 'rgba(120,60,40,.5)');
  ell(40, 360, 150, 120, 0.3); ol(TM.skin, 6); // кулак
  for (let i = 0; i < 3; i++) { ell(110 + i * 8, 300 + i * 60, 50, 34, 0.5); ol(TM.skin, 5); }
  rr(-120, 420, 300, 500, 60); ol(TM.hood, 6); // рукав
  ctx.restore();
}
function hologram(t, kind, x, y, a) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha = a; ctx.globalCompositeOperation = 'lighter';
  glow(0, 0, 230, 'rgba(80,220,255,.6)');
  const c = 'rgba(120,240,255,.9)';
  ctx.lineWidth = 6; ctx.strokeStyle = c; ctx.fillStyle = 'rgba(80,200,255,.25)';
  if (kind === 'car') { rr(-170, -40, 340, 80, 30); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-90, -40); ctx.lineTo(-50, -100); ctx.lineTo(60, -100); ctx.lineTo(110, -40); ctx.fill(); ctx.stroke(); [-100, 100].forEach(k => { ell(k, 44, 36, 36); ctx.fill(); ctx.stroke(); }); }
  if (kind === 'yacht') { ctx.beginPath(); ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.lineTo(150, 60); ctx.lineTo(-160, 60); ctx.closePath(); ctx.fill(); ctx.stroke(); rr(-90, -60, 180, 60, 10); ctx.fill(); ctx.stroke(); line([0, -60, 0, -200], 6, c); ctx.beginPath(); ctx.moveTo(0, -200); ctx.lineTo(110, -80); ctx.lineTo(0, -80); ctx.fill(); ctx.stroke(); }
  if (kind === 'scooter') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a; line([-120, 60, 120, 60], 16, '#ffd24d'); line([110, 60, 70, -130], 14, '#ffd24d'); line([40, -130, 100, -130], 14, '#ffd24d'); [-120, 120].forEach(k => { ell(k, 70, 34, 34); ol('#ffcf3a', 6); }); glow(0, 0, 200, 'rgba(255,210,90,.6)'); for (let i = 0; i < 6; i++) sparkle(Math.cos(t * 3 + i) * 160, Math.sin(t * 3 + i) * 90, 14, 1); }
  for (let i = 0; i < 10; i++) { ctx.globalAlpha = a * 0.25; ctx.fillStyle = c; ctx.fillRect(-220, -220 + ((i * 44 + t * 120) % 440), 440, 3); }
  ctx.restore();
}
function cat(x, y, s, crown) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ell(0, 20, 40, 30); ol('#9a9aa6', 5); ell(0, -24, 30, 26); ol('#9a9aa6', 5);
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(k * 24, -36); ctx.lineTo(k * 22, -64); ctx.lineTo(k * 6, -48); ctx.closePath(); ol('#9a9aa6', 4); });
  ell(-10, -26, 4, 5); ctx.fillStyle = INK; ctx.fill(); ell(10, -26, 4, 5); ctx.fill(); line([-6, -12, 0, -9, 6, -12], 3, INK);
  if (crown) { ctx.beginPath(); ctx.moveTo(-22, -52); ctx.lineTo(-22, -76); ctx.lineTo(-10, -64); ctx.lineTo(0, -82); ctx.lineTo(10, -64); ctx.lineTo(22, -76); ctx.lineTo(22, -52); ctx.closePath(); ol('#ffcf3a', 4); }
  ctx.restore();
}
function calCard(d, s = 1) {
  ctx.save(); ctx.scale(s, s);
  rr(-90, -110, 180, 220, 14); ol('#ffffff', 7); rr(-90, -110, 180, 52, [14, 14, 0, 0]); ctx.fillStyle = '#e3352a'; ctx.fill(); rr(-90, -110, 180, 220, 14); ol(null, 7);
  text('ДЕНЬ', 0, -84, 28, '#fff', 'rgba(0,0,0,0)', 'center', 0.01); text(String(d), 0, 20, 92, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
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

// ---------- озвучка и титры ----------
// голос: [файл, старт]
const VO = [['01', 0.3], ['02', 2.9], ['03', 7.0], ['04', 10.9], ['05', 16.3], ['06', 19.0], ['07', 23.7], ['08', 26.7], ['09', 30.4], ['10', 35.3], ['11', 38.0], ['12', 42.0], ['13', 48.3], ['14', 51.3], ['15', 53.2], ['16', 55.2], ['17', 61.0]];
const SUBS = [
  [0.3, 2.8, 'Тебе платят тысячу рублей в час.'],
  [2.9, 4.3, 'Но проверишь баланс —'],
  [4.45, 6.6, 'денег станет вдвое меньше.'],
  [7.0, 8.3, 'Час первый.'],
  [8.4, 10.45, 'Деньги падают с неба!'],
  [10.9, 13.1, 'Ещё час, и ещё.'],
  [13.4, 14.4, 'Сколько уже?'],
  [14.6, 15.9, 'Он не знает.'],
  [16.3, 18.8, 'И тут телефон начал охоту.'],
  [19.0, 20.95, 'Под диваном? Нашёл.'],
  [21.05, 23.1, 'В холодильнике? Нашёл!'],
  [23.7, 26.55, 'Пять одеял? Всё равно вибрирует.'],
  [26.7, 29.95, 'Я. Не. Буду. Смотреть.'],
  [30.4, 33.0, 'Неделя. Денег по колено.'],
  [35.3, 37.8, 'Брат, там, кажется, миллион!'],
  [38.0, 39.9, 'Там 168 тысяч.'],
  [40.0, 41.7, 'Но кто считает?'],
  [42.0, 43.5, 'День тридцатый.'],
  [43.7, 45.2, 'Палец дрожит…'],
  [48.3, 50.9, 'Семьсот двадцать тысяч!'],
  [51.3, 52.85, '…Триста шестьдесят.'],
  [53.2, 54.5, 'НЕ-Е-ЕТ!'],
  [55.2, 57.0, 'А потерпи он 42 дня —'],
  [57.15, 60.3, 'до проверки там был бы миллион и восемь тысяч.'],
  [61.0, 64.1, 'А ты смог бы не проверять баланс 42 дня?'],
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
  lines.forEach((l, i) => text(l, 0, (i - (lines.length - 1) / 2) * 60, 50, i === lines.length - 1 && /\d|тысяч|миллион/.test(l) ? '#ffe14d' : '#ffffff', INK, 'center', 12));
  ctx.restore();
}

// ---------- монтаж ----------
const pulse = (t, t0, d = 0.35) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) : 0;
const hopY = (t, t0, h = 40, d = 0.45) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
const PY = 770; // таз Тимы в квартире (s = 1.1)
const WHIPS = [9.6, 16.2, 18.9, 23.5, 30.0, 35.2, 41.6, 44.6, 55.0, 57.4, 61.0];
const MB = document.createElement('canvas'); MB.width = W; MB.height = H; const MBX = MB.getContext('2d');
const TOTAL = 66.5;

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

function postCold(a) { grade('#3a7cff', a * 0.55, 'multiply'); grade('#9fd8ff', a * 0.25, 'soft-light'); }
function postRed(a) { grade('#ff2030', a * 0.45, 'multiply'); grade('#ff4040', a * 0.25, 'soft-light'); }
function postWarm(a) { grade('#ffb050', a * 0.35, 'soft-light'); }

function scene(t) {
  // ===== СЦЕНА 1 · ХУК 0–7: мечта-пентхаус =====
  if (t < 5.4) {
    camK(t, [[0, 1.55, 360, 560], [0.8, 1.05, 360, 640], [1.9, 1.08, 365, 600], [2.15, 1.75, 470, 470], [2.9, 1.7, 470, 480], [3.4, 1.0, 360, 640], [5.4, 0.95, 360, 640, 0.02]], t > 1.9 && t < 2.3 ? 8 : 0);
    envLux(t);
    const tear = 5.3;
    layer(0.85, () => zeroG(t, 14, 7, t > tear ? tear : 0));
    layer(1, () => {
      // Тима на диване: ловит купюру, ухмыляется; при ударе телефона отшатывается
      const hit = seg(t, 1.85, 2.05), rec = seg(t, 2.6, 3.2), scared = t > 3.2 ? 1 : 0;
      const lean = -0.18 * hit * (1 - rec * 0.6), red = t > 5.3;
      tima(t, 330, 840, { s: 1.15, sit: true, robe: true, lean: lean + Math.sin(t * 1.3) * 0.02,
        hands: t < 1.85 ? [[-110, -10], [lerp(110, 70, seg(t, 0.4, 1.0)), lerp(-60, -250, seg(t, 0.4, 1.0))]] : [[-100, -120 * hit], [100, -140 * hit]],
        mouth: t < 1.85 ? 'smirk' : (scared ? (red ? 'open' : 'gulp') : 'o'), eyeBig: t < 1.85 ? 1 : 1.25, raise: t < 1.85 ? 0.3 : 1, brow: 0,
        squint: t > 0.9 && t < 1.85, eyeX: t > 1.85 ? 0.6 : 0, eyeY: t > 1.85 ? -0.5 : 0, seed: 1,
        holdNote: L => { if (t < 1.85 && t > 0.9) note(L[1][0] + 10, L[1][1] - 26, 80, -0.4, 5000); } });
      if (t < 0.9) note(lerp(470, 420, t / 0.9), lerp(380, 350, t / 0.9), 80, -0.4 + t * 0.3, 5000);
      // телефон врезается в кадр
      if (t > 1.6) {
        const k = seg(t, 1.6, 1.88), sq = pulse(t, 1.88, 0.3);
        const px = lerp(900, 470, k), py = lerp(-260, 470, k) + Math.sin(t * 2) * 8;
        phone(t, px, py, 1.25, { mode: t < 3.0 ? 'notif' : 'btn', red: t > 3.0 ? 1 : 0, squash: sq * (t < 2.0 ? 1 : 0), rot: (1 - k) * 0.8 + Math.sin(t * 3) * 0.04 });
        shockRings(t, 1.88, 470, 470);
        if (t > 3.0 && t < 5.4 && Math.sin(t * 40) > 0.6) { ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff2a40'; ctx.fillRect(px - 90, py - 40 + R(Math.floor(t * 30)) * 60, 180, 10); ctx.globalAlpha = 1; }
      }
    });
    if (t > 5.3) postRed(seg(t, 5.3, 5.6));
    vignette(0.6);
    if (t > 3.05) { // глитч-плашка с правилом
      const a = seg(t, 3.05, 3.25), gx = Math.sin(t * 50) > 0.85 ? (R(Math.floor(t * 40)) - 0.5) * 24 : 0;
      ctx.save(); ctx.globalAlpha = a;
      plate('НО ПРОВЕРКА БАЛАНСА', W / 2 + gx, 130, 40, '#e3352a', '#fff', -0.02, 1 + 0.2 * (1 - a));
      plate('УМЕНЬШАЕТ ДЕНЬГИ ВДВОЕ', W / 2 - gx, 210, 40, '#ffffff', '#e3352a', 0.02, 1 + 0.2 * (1 - a));
      ctx.restore();
    }
    return;
  }
  if (t < 7.0) { // крупно глаза, зрачки сжимаются, мечта бьётся как стекло
    camK(t, [[5.4, 1, 360, 640], [7.0, 1.12, 360, 640]], t > 6.5 ? 6 : 0);
    layer(1, () => {
      fillAll(vgrad(0, 1280, [[0, '#2a0610'], [1, '#120208']]));
      ctx.save(); ctx.translate(360, 700); ctx.scale(4.6, 4.6);
      timaHead(t, { pupil: lerp(1, 0.08, seg(t, 5.5, 5.9)), eyeBig: 1.3, raise: 1, mouth: 'gulp', noBlink: true, under: 'rgba(255,40,60,.5)', sweat: 1 });
      ctx.restore();
      glow(245, 670, 120, 'rgba(255,40,60,.6)', 0.6 + 0.4 * Math.sin(t * 9)); glow(475, 670, 120, 'rgba(255,40,60,.6)', 0.6 + 0.4 * Math.sin(t * 9));
    });
    postRed(0.6); vignette(0.75);
    if (t > 6.5) { cracks(360, 640, seg(t, 6.5, 6.85), 4, 12); }
    if (t > 6.85) { ctx.fillStyle = `rgba(255,255,255,${seg(t, 6.85, 7.0)})`; ctx.fillRect(0, 0, W, H); }
    return;
  }

  // ===== СЦЕНА 2 · ПЕРВЫЕ ДЕНЬГИ 7–16.2 =====
  if (t < 16.2) {
    const fall = 8.35; // 10 купюр материализуются
    const deskSpots = i => [500 + (i % 5) * 50, 820 - Math.floor(i / 5) * 8];
    let tod = 0, clock = 13, grow = 0;
    if (t > 9.6) clock = 13 + (t - 9.6) * 2.2;
    if (t > 14.0) { tod = (t - 14.0) * 0.9; clock = 18.7 + (t - 14.0) * 8; }
    grow = clamp((t - 9.6) / 6.6);
    if (t < 9.6) camK(t, [[7.0, 1.7, 520, 700, 0.05], [8.3, 1.4, 470, 680], [9.6, 1.12, 420, 680]]);
    else if (t < 12.4) camK(t, [[9.6, 1.1, 330, 660, -0.03], [11.0, 1.18, 380, 640, 0.03], [12.4, 1.1, 340, 650, -0.02]]);
    else if (t < 14.0) camK(t, [[12.4, 1.1, 340, 600], [14.0, 1.9, 360, 270]]);
    else camK(t, [[14.0, 1.0, 360, 640], [16.2, 1.05, 380, 650]]);
    envFlat(t, { tod, clock, cal: 'ДЕНЬ 1',
      piles: () => { const g = grow; heap(t, 160, 990, 200 * g, 11); heap(t, 70, 1000, 120 * clamp(g * 1.4 - 0.4), 17); heap(t, 260, 1050, 150 * clamp(g * 1.6 - 0.6), 23); },
      deskTop: () => {
        for (let i = 0; i < 10; i++) { const [x, y] = deskSpots(i); noteFall(t, fall + i * 0.05, 360 + (i - 5) * 30, x, y - 4 - Math.floor(i / 5) * 4, 62, 100, (R(i) - 0.5) * 0.4, 0.9); }
        if (grow > 0) heap(t, 560, 830, 140 * grow, 41);
        const ask = t > 14.6 && t < 15.3, push = seg(t, 15.2, 15.45);
        phone(t, 680 + push * 30, 800 - (ask ? 6 * Math.abs(Math.sin(t * 40)) : 0), 0.22, { mode: ask ? 'ask' : 'off', glowA: ask ? 1 : 0, rot: -0.15 + push * 0.4 });
      } });
    layer(1, () => {
      if (t > fall - 0.6 && t < fall + 0.5) for (let i = 0; i < 14; i++) sparkle(560 + (R(i) - 0.5) * 300, 500 + R(i * 3) * 250 - (t - fall) * 120, 16 * (1 - Math.abs(t - fall) / 0.6), 1);
      let p = { s: 1.1, seed: 2, mouth: 'smile' };
      if (t < 9.6) { // ловит купюру и нюхает
        const c = seg(t, 8.8, 9.05);
        p.hands = [[-90, -20], [lerp(90, 40, c), lerp(-30, -300, c)]]; p.closed = t > 9.05; p.mouth = t > 9.05 ? 'grin' : 'o'; p.headRot = t > 9.05 ? -0.15 : 0; p.eyeX = 0.6; p.raise = t > 9.05 ? 0.6 : 0;
        p.holdNote = L => { if (t > 9.05) note(L[1][0] + 24, L[1][1] - 6, 70, 0.9, 100); };
      } else if (t < 12.4) { // танец «флосс» с веером купюр
        const b = Math.sin((t - 9.6) * Math.PI * 2 * 2.1);
        p.lean = b * 0.12; p.hands = [[-60 + b * 70, 0], [60 + b * 70, -10]]; p.bob = Math.abs(b) * 14; p.mouth = 'grin'; p.squint = true; p.headRot = -b * 0.12;
        p.holdNote = L => { for (let i = 0; i < 5; i++) note(L[1][0] + 10, L[1][1] - 30, 64, -0.9 + i * 0.35, 100); };
      } else if (t < 14.0) { p.hands = [[-60, -60], [60, -60]]; p.closed = true; p.mouth = 'grin'; p.headRot = 0.1; p.raise = 0.5; }
      else { // часы бегут, телефон: «Проверить баланс?» — отталкивает и отворачивается
        const fr = t > 14.6 && t < 15.2, away = t > 15.55;
        p.hands = fr ? [[-80, -20], [90, -40]] : t < 15.55 ? [[-80, -20], [160, -80]] : [[-80, -20], [70, -30]];
        p.point = t > 15.1 && t < 15.55 ? 1 : undefined; p.eyeBig = fr ? 1.3 : 1; p.eyeX = fr ? 1 : 0; p.mouth = fr ? 'o' : away ? 'flat' : 'teeth'; p.flip = away; p.closed = away; p.raise = away ? 0.6 : 0;
      }
      const x = t > 14 ? 330 : 360, yb = PY + (t > 9.6 && t < 12.4 ? 0 : 0);
      tima(t, x, yb, p);
      if (t > 14.5 && t < 15.9) text('? ₽', x + 30, 330 + Math.sin(t * 4) * 8, 70, '#fff', INK, 'center', 12);
      if (t > 12.4 && t < 14.0) { // пузырь мечты: яхта из купюр, кот в короне
        const k = seg(t, 12.4, 12.8);
        ctx.save(); ctx.translate(380, 260); ctx.scale(k, k);
        [[-120, 210, 18], [-90, 170, 26]].forEach(([x, y, r]) => { ell(x, y, r, r); ol('#fff', 5); });
        ell(0, 0, 230, 170); ol('#fff', 7);
        ctx.save(); ell(0, 0, 222, 162); ctx.clip();
        ctx.fillStyle = vgrad(-170, 170, [[0, '#ff9a5a'], [0.55, '#ffd27a'], [0.56, '#2a8ac0'], [1, '#14507a']]); ctx.fillRect(-240, -180, 480, 360);
        glow(80, 0, 120, 'rgba(255,240,180,.8)');
        const by = 40 + Math.sin(t * 3) * 6;
        ctx.beginPath(); ctx.moveTo(-170, by); ctx.lineTo(150, by); ctx.lineTo(110, by + 60); ctx.lineTo(-140, by + 60); ctx.closePath(); ol('#c3cf8e', 5);
        for (let i = 0; i < 6; i++) note(-130 + i * 48, by + 28, 52, 0, i % 2 ? 1000 : 100);
        line([-20, by, -20, by - 140], 6, '#7a4f2a'); ctx.beginPath(); ctx.moveTo(-14, by - 140); ctx.lineTo(90, by - 20); ctx.lineTo(-14, by - 20); ctx.closePath(); ol('#4cb6c8', 5);
        ctx.save(); ctx.translate(-90, by - 10); ctx.scale(0.42, 0.42); tima(t, 0, -100, { robe: true, mouth: 'grin', squint: true, hands: [[-80, -200], [90, -200]] }); ctx.restore();
        cat(70, by - 24, 0.6, true);
        ctx.restore(); ctx.restore();
      }
    });
    postWarm(0.5);
    if (t > 14.0) grade('#203070', 0.35 * skyCol(tod)[2], 'multiply');
    vignette(0.45);
    return;
  }

  // ===== СЦЕНА 3 · ОХОТА 16.2–30 =====
  if (t < 18.9) { // телефон прыгает по столу, как лягушка
    camK(t, [[16.2, 1.7, 560, 720], [18.9, 1.9, 560, 740]]);
    envFlat(t, { tod: 0.5, clock: 22, cal: 'ДЕНЬ 2', piles: () => { heap(t, 160, 990, 200, 11); heap(t, 70, 1000, 120, 17); heap(t, 260, 1050, 150, 23); },
      deskTop: () => {
        heap(t, 520, 830, 140, 41);
        const n = Math.floor((t - 16.4) / 0.55), ph = (t - 16.4) % 0.55, k = clamp((t - 16.4) / 2.3);
        const x = lerp(690, 610, k), hop = t > 16.4 ? hopY(ph, 0, 70, 0.4) : 0, sq = t > 16.4 && ph > 0.38 && ph < 0.5 ? 1 : 0;
        phone(t, x, 790 - hop, 0.3, { mode: 'btn', rot: Math.sin(t * 50) * 0.04 + (k > 0.8 ? 0 : -0.25 + k * 0.3), squash: sq * 0.8 - (hop > 30 ? 0.4 : 0) });
      } });
    layer(1, () => { tima(t, 250, PY + 20, { s: 1.0, lean: -0.15, eyeBig: 1.3, eyeX: 1, mouth: 'o', hands: [[-80, -100], [60, -160]], raise: 1, sweat: 1, seed: 3 }); });
    postCold(1); glow(610, 780, 300, 'rgba(90,200,255,.35)'); vignette(0.65);
    return;
  }
  if (t < 21.0) { // под диваном
    camK(t, [[18.9, 1.1, 360, 640], [21.0, 1.25, 340, 660]], t > 20.2 && t < 20.7 ? 9 : 0);
    layer(1, () => {
      fillAll('#0a0810');
      ctx.fillStyle = vgrad(560, 1280, [[0, '#2a2030'], [1, '#4a3a2a']]); ctx.fillRect(-300, 560, 1320, 900);
      for (let i = 0; i < 10; i++) line([-300 + i * 160, 1300, 360 + (i - 4.5) * 30, 560], 2, 'rgba(0,0,0,.3)');
      // днище дивана и бахрома
      ctx.fillStyle = '#1a1e3a'; ctx.fillRect(-300, -300, 1320, 600); for (let i = 0; i < 40; i++) { line([-300 + i * 34, 300, -296 + i * 34, 330 + R(i) * 16], 6, '#2a3060'); }
      ctx.fillStyle = 'rgba(255,240,220,.06)'; ctx.fillRect(-300, 320, 1320, 240);
      // носок, монетка, пыль
      ctx.save(); ctx.translate(150, 1000); ctx.rotate(0.3); rr(-50, -20, 100, 40, 18); ol('#d05a8a', 5); rr(30, -20, 40, 70, 18); ol('#d05a8a', 5); ctx.restore();
      coin(590, 1060, 22, '₽', 0, 0.5);
      for (let i = 0; i < 7; i++) { ell(60 + R(i) * 600, 760 + R(i * 3) * 400, 24 + R(i) * 18, 14 + R(i) * 8); ctx.fillStyle = 'rgba(160,150,170,.5)'; ctx.fill(); }
      dust(t, 30, 5, 0, 300, 720, 700, 0.6);
      const lit = t > 20.0, scream = t > 20.2;
      // телефон загорается рядом
      if (lit) { glow(470, 780, 380, 'rgba(90,200,255,.6)'); ctx.save(); ctx.translate(500, 800); ctx.rotate(-1.4); phone(t, 0, 0, 0.75, { mode: 'btn' }); ctx.restore(); }
      ctx.save(); ctx.translate(300, 790); ctx.rotate(-1.35); ctx.scale(1.8, 1.8);
      timaHead(t, { closed: !lit, mouth: scream ? 'scream' : lit ? 'o' : 'smile', jaw: scream ? 0.4 : 0, eyeBig: lit ? 1.4 : 1, pupil: scream ? 0.4 : 1, eyeX: 1, under: lit ? 'rgba(90,200,255,.55)' : undefined, hairUp: scream ? 0.6 : 0, raise: lit ? 1 : 0.3, noBlink: true });
      ctx.restore();
    });
    if (t > 20.0) postCold(0.6); vignette(0.75);
    return;
  }
  if (t < 23.5) { // холодильник изнутри
    const open = seg(t, 21.85, 22.15);
    camK(t, [[21.0, 1.0, 360, 640], [23.5, 1.12, 360, 620]]);
    layer(1, () => {
      fillAll('#0a1018');
      // дверной проём (в глубине) — комната и Тима
      ctx.save(); rr(60, 120, 600, 1040, 20); ctx.clip();
      ctx.fillStyle = '#05070c'; ctx.fillRect(0, 0, W, H);
      if (open > 0) {
        ctx.globalAlpha = open; ctx.fillStyle = vgrad(120, 1160, [[0, '#f2d3a6'], [1, '#c98a5a']]); ctx.fillRect(60, 120, 600, 1040);
        ctx.save(); ctx.translate(360, 640); ctx.scale(3.2, 3.2);
        timaHead(t, { eyeBig: 1.45, pupil: t > 22.3 ? 0.35 : 1, mouth: t > 22.3 ? 'scream' : 'o', jaw: t > 22.3 ? 0.35 : 0, raise: 1, hairUp: t > 22.3 ? 0.5 : 0, eyeY: 0.6, noBlink: true });
        ctx.restore(); ctx.globalAlpha = 1;
      }
      ctx.restore();
      // стенки холодильника, полки, продукты (передний план)
      const ice = mixC('#1a2430', '#dff1fb', open);
      ctx.fillStyle = ice; ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(80, 140); ctx.lineTo(80, 1140); ctx.lineTo(-10, 1290); ctx.fill(); ctx.beginPath(); ctx.moveTo(730, -10); ctx.lineTo(640, 140); ctx.lineTo(640, 1140); ctx.lineTo(730, 1290); ctx.fill();
      ctx.fillRect(-10, -10, 740, 150); ctx.fillRect(-10, 1140, 740, 150);
      [500, 860].forEach(y => { ctx.fillStyle = `rgba(200,230,255,${0.25 + open * 0.4})`; ctx.fillRect(-10, y, 740, 18); line([-10, y, 730, y], 4, 'rgba(255,255,255,.6)'); });
      // огурцы
      rr(20, 300, 150, 200, 24); ol('rgba(160,220,140,.7)', 5); for (let i = 0; i < 5; i++) { ell(60 + (i % 3) * 40, 350 + Math.floor(i / 3) * 70, 16, 40, 0.3); ol('#4a8a3a', 3); } rr(30, 280, 130, 30, 8); ol('#e0b040', 4);
      // желе
      const wob = Math.sin(t * 22) * 6 * (1 + open);
      ctx.beginPath(); ctx.moveTo(470, 500); ctx.quadraticCurveTo(470 - wob, 400, 520, 395); ctx.quadraticCurveTo(570 + wob, 390, 600, 500); ctx.closePath(); ol('#ff4a7a', 5);
      // колбаса
      ell(200, 1060, 140, 50, 0.1); ol('#c0504a', 5); for (let i = 0; i < 6; i++) { ell(130 + i * 28, 1050 + (i % 2) * 14, 6, 6); ctx.fillStyle = '#f6d0c0'; ctx.fill(); }
      // молоко и телефон в инее
      rr(520, 640, 100, 220, 8); ol('#f6f6f6', 5); rr(520, 700, 100, 60, 0); ctx.fillStyle = '#4a8ae0'; ctx.fill(); text('МОЛОКО', 570, 730, 16, '#fff', 'rgba(0,0,0,0)', 'center', 0.01);
      phone(t, 420, 760, 0.62, { mode: 'cold', frost: 0.6, glowA: 1, rot: 0.05 + Math.sin(t * 40) * 0.02 * (open < 1 ? 1 : 0) });
      if (open > 0) { beam(360, 120, 0, 1100, 500, 900, 'rgba(255,240,210,.6)', 0.25 * open); }
      for (let i = 0; i < 20; i++) { const ph = (t * 0.2 + R(i)) % 1; ell(80 + R(i * 3) * 560, 140 + ph * 1000, 2.5, 2.5); ctx.fillStyle = 'rgba(230,245,255,.7)'; ctx.fill(); }
    });
    postCold(0.55 - open * 0.25); vignette(0.6);
    return;
  }
  if (t < 26.6) { // 5 одеял: стоп-моушен рывками
    const tq = Math.floor(t * 12) / 12;
    camK(tq, [[23.5, 1.05, 360, 700], [26.6, 1.15, 360, 680]]);
    envFlat(tq, { tod: 0.42, clock: 23, cal: 'ДЕНЬ 3', piles: () => { heap(tq, 90, 1000, 200, 11); heap(tq, 610, 1010, 170, 29); heap(tq, 260, 1080, 150, 23); },
      deskTop: () => heap(tq, 560, 830, 150, 41) });
    layer(1, () => {
      const n = clamp((tq - 23.6) / 0.9) * 5, belt = tq > 24.7, sitOn = tq > 25.0;
      const bounce = sitOn ? Math.abs(Math.sin((tq - 25.0) * Math.PI / 0.5)) : 0, vib = Math.sin(tq * 90) * 5;
      burrito(tq, 360 + vib, 1040, n, 0.5 + 0.5 * Math.sin(tq * 8), belt);
      if (sitOn) tima(tq, 360, 880 - bounce * 70, { s: 1.0, sit: true, legs: [[-60, 140], [60, 140]], hands: [[-50, -110], [50, -110]], mouth: bounce > 0.5 ? 'o' : 'teeth', brow: 1, eyeBig: bounce > 0.5 ? 1.3 : 1, seed: 4 });
      else tima(tq, 130, PY, { s: 1.0, lean: 0.25, hands: [[110, 60], [170, 40]], mouth: 'teeth', brow: 1, seed: 4, walk: tq * 10, walkAmp: 0.5 });
      if (sitOn && bounce > 0.6) { text('BZZ', 560, 800, 46, '#bfe6ff', INK, 'center', 10); text('BZZ', 160, 860, 36, '#bfe6ff', INK, 'center', 8); }
    });
    postCold(0.45); vignette(0.55);
    return;
  }
  if (t < 30.0) { // «Я. Не. Буду. Смотреть.» + капля пота
    const z = lerp(1.2, 2.4, smooth((t - 26.6) / 2.4));
    camK(t, [[26.6, 1.2, 360, 560], [29.0, 2.4, 360, 420], [29.4, 2.4, 360, 420], [30.0, 1.3, 400, 860]]);
    envFlat(t, { tod: 0.45, clock: 1, cal: 'ДЕНЬ 4', piles: () => { heap(t, 90, 1000, 220, 11); heap(t, 610, 1010, 190, 29); }, deskTop: () => heap(t, 560, 830, 160, 41) });
    layer(1, () => {
      burrito(t, 560, 1010, 5, 0.6 + 0.4 * Math.sin(t * 6), true);
      const words = [26.7, 27.3, 28.0, 28.6];
      const w = words.filter(x => t > x).length;
      tima(t, 330, PY, { s: 1.1, hands: [[-70, -40], [70, -40]], mouth: 'teeth', brow: 1.2, squint: w % 2 === 1, eyeBig: 0.95, sweat: 1, headRot: w % 2 ? 0.05 : -0.05, seed: 5 });
      // капля в рапиде падает на свежую купюру
      const d = clamp((t - 29.0) / 0.8);
      if (t > 28.9) { const dy = lerp(380, 1080, d * d); ctx.beginPath(); ctx.moveTo(400, dy - 18); ctx.quadraticCurveTo(414, dy + 8, 400, dy + 10); ctx.quadraticCurveTo(386, dy + 8, 400, dy - 18); ol('#bfe6ff', 3); }
      if (t > 29.5) { note(400, 1090, 90, 0.1, 100, seg(t, 29.5, 29.7)); if (t > 29.8) for (let i = 0; i < 6; i++) sparkle(400 + Math.cos(i) * 70 * (t - 29.8) * 5, 1080 + Math.sin(i * 2) * 30, 12, 1 - (t - 29.8) * 4); }
    });
    postCold(0.3); vignette(0.7);
    return;
  }

  // ===== СЦЕНА 4 · НЕДЕЛЯ 30–41.6 =====
  if (t < 35.2) {
    const g = t < 33.2 ? clamp((t - 30.0) / 3.0) : 1;
    const tod = t < 33.2 ? (t - 30.0) * 7 / 3.0 : 7.1, sea = lerp(1000, 905, g);
    if (t < 33.2) camK(t, [[30.0, 0.98, 360, 640], [33.2, 1.0, 360, 640]]);
    else camK(t, [[33.2, 1.15, 360, 560], [35.2, 1.25, 360, 540]]);
    envFlat(t, { tod, clock: 13 + tod * 24, cal: g > 0.5 ? 'ДЕНЬ 7' : 'ДЕНЬ ' + (1 + Math.floor(g * 12)), fridgeTop: () => heap(t, 380, 435, 150 * g, 77),
      piles: () => { heap(t, 60, 990, 280 * g, 11); heap(t, 650, 990, 260 * g, 29); },
      deskTop: () => { heap(t, 590, 830, 220 * g, 41); burrito(t, 600, 990, 5, 0.4, true); } });
    layer(0.7, () => heap(t, 660, 470, 200 * g, 91)); // на холодильнике
    layer(1, () => {
      moneySea(t, sea, 3);
      if (t < 33.2) {
        const x = lerp(200, 500, (t - 30.0) / 3.2);
        tima(t, x, PY, { s: 1.1, walk: t * 7, walkAmp: 1, hands: [[-80, -40 + Math.sin(t * 7) * 20], [80, -40 - Math.sin(t * 7) * 20]], mouth: 'grin', squint: true, seed: 6 });
      } else {
        tima(t, 360, PY, { s: 1.1, hands: [[-120, -220], [120, -220]], mouth: 'grin', eyeBig: 1.2, raise: 0.8, seed: 6 });
        const ph = t - 33.2; ctx.fillStyle = 'rgba(10,20,50,.45)'; ctx.fillRect(-300, -300, 1320, 1900);
        tima(t, 360, PY, { s: 1.1, hands: [[-120, -220], [120, -220]], mouth: 'grin', eyeBig: 1.2, raise: 0.8, seed: 6 });
        hologram(t, 'car', 360, 310, pulse(ph, 0.0, 0.75) * 1.4);
        hologram(t, 'yacht', 360, 290, pulse(ph, 0.66, 0.75) * 1.4);
        hologram(t, 'scooter', 360, 300, pulse(ph, 1.3, 0.75) * 1.4);
      }
      moneySea(t, sea + 40, 9);
    });
    postWarm(0.4); grade('#203070', 0.35 * skyCol(tod)[2], 'multiply'); vignette(0.45);
    if (t > 31.4 && t < 33.2) { ctx.save(); ctx.translate(W / 2, 170); const k = seg(t, 31.4, 31.65); ctx.scale(0.5 + 0.5 * k + 0.12 * pulse(t, 31.4, 0.4), 0.5 + 0.5 * k + 0.12 * pulse(t, 31.4, 0.4)); ctx.globalAlpha = k; calCard(7, 0.9); ctx.restore(); }
    return;
  }
  if (t < 41.6) { // Гоша влетает → стоп-кадр
    const fr = t > 37.6, tf = fr ? 37.6 + (t - 37.6) * 0.02 : t; // время почти остановилось
    camK(t, [[35.2, 1.0, 380, 640], [37.6, 1.05, 400, 640], [37.75, 1.05, 400, 640], [40.3, 3.0, 330, 440], [41.6, 3.2, 340, 440]], t > 35.3 && t < 35.6 ? 7 : 0);
    envFlat(tf, { tod: 7.1, clock: 14, cal: 'ДЕНЬ 7', fridgeTop: () => heap(tf, 380, 435, 150, 77),
      piles: () => { heap(tf, 60, 990, 280, 11); heap(tf, 650, 990, 260, 29); }, deskTop: () => { heap(tf, 590, 830, 220, 41); burrito(tf, 600, 990, 5, 0.5 + 0.5 * Math.sin(t * 6), true); } });
    layer(0.7, () => heap(tf, 660, 470, 200, 91));
    layer(1, () => {
      moneySea(tf, 905, 3);
      const twitch = t > 38.4;
      tima(tf, 300, PY, { s: 1.1, hands: [[-80, -40], [80, -40]], mouth: fr ? 'flat' : 'o', eyeBig: fr ? 1.05 : 1.3, eyeX: fr ? (t > 39.5 ? 1 : 0.3) : 1, twitch, raiseR: fr ? seg(t, 38.2, 40.5) * 1.4 : 0.8, noBlink: fr, seed: 7, headRot: fr ? 0 : -0.1 });
      // Гоша скользит по купюрам
      const gk = seg(tf, 35.2, 36.2), gx = lerp(900, 560, gk), gy = PY + 110 - hopY(tf, 35.9, 80, 0.8);
      if (gk < 1) for (let i = 0; i < 8; i++) note(gx + 80 + R(i) * 120, gy + 100 - R(i * 3) * 160 - (tf - 35.2) * 60 * R(i), 60, tf * 3 + i, 100);
      for (let i = 0; i < 10; i++) { const k = clamp((tf - 35.9) * 1.2); note(gx + (R(i) - 0.5) * 300 * k, gy - 120 - R(i * 3) * 300 * k, 60, i + tf, 100); }
      gosha(tf, gx, gy, { s: 1.05, lean: -0.25 + Math.sin(tf * 3) * 0.05, askew: 0.25, hands: [[-140, -170], [120, -190]], legs: [[-80, 110], [60, 120]], yell: tf > 35.3 ? 1 : 0, eyeX: -1 });
      moneySea(tf, 945, 9);
    });
    postWarm(0.3);
    if (fr) { grade('#1a2a70', 0.5 * seg(t, 37.6, 38.0), 'multiply'); grade('#6aa0ff', 0.3 * seg(t, 37.6, 38.0), 'soft-light'); }
    // дверь распахивается справа
    if (t < 35.7) { const k = seg(t, 35.2, 35.45); ctx.save(); ctx.translate(W, 0); ctx.scale(-(1 - k) * 1.0 + 0.001, 1); rr(0, 0, 300, H, 0); ol('#a5703f', 8); ctx.restore(); }
    vignette(0.55);
    if (fr) { ctx.save(); ctx.globalAlpha = 0.6 * seg(t, 37.6, 37.8); ctx.fillStyle = '#fff'; ctx.fillRect(40, 40, 16, 50); ctx.fillRect(66, 40, 16, 50); ctx.restore(); }
    return;
  }

  // ===== СЦЕНА 5 · ДЕНЬ 30 41.6–55 =====
  if (t < 44.6) { // пролёт дрона над комнатой, утонувшей в деньгах
    camK(t, [[41.6, 1.5, 300, 150, -0.08], [43.2, 1.2, 420, 500, 0.03], [44.6, 1.35, 420, 640, 0]]);
    layer(0.5, () => {
      fillAll(vgrad(-400, 1200, [[0, '#0c0a1a'], [1, '#1a1428']]));
      // лампа с купюрами в абажуре
      line([250, -500, 250, 40], 4, '#444'); ctx.beginPath(); ctx.moveTo(170, 120); ctx.lineTo(330, 120); ctx.lineTo(290, 40); ctx.lineTo(210, 40); ctx.closePath(); ol('#e0b040', 4);
      for (let i = 0; i < 5; i++) note(200 + i * 25, 40 - R(i) * 30, 54, (R(i) - 0.5) * 1.4, 100);
      glow(250, 130, 200, 'rgba(255,210,140,.5)');
      // аквариум, рыбка в купюре
      rr(470, 300, 220, 150, 10); ol('rgba(90,170,220,.45)', 5);
      const fx = 560 + Math.sin(t * 1.5) * 50; note(fx, 380, 70, Math.sin(t * 3) * 0.2, 1000); ell(fx - 44, 380, 14, 10); ol('#ff8a3a', 3);
      for (let i = 0; i < 5; i++) { ell(500 + i * 40, 440 - ((t * 60 + i * 30) % 130), 4, 4); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke(); }
      rr(450, 450, 260, 20, 4); ol('#5a3a22', 3);
      // окно с ночным небом, кучи до подоконника
      rr(20, 260, 220, 280, 6); ol('#0a1238', 5); for (let i = 0; i < 12; i++) { ell(40 + R(i) * 180, 280 + R(i * 2) * 200, 1.6, 1.6); ctx.fillStyle = '#fff'; ctx.fill(); }
      heap(t, 130, 560, 320, 5); heap(t, 600, 560, 260, 8);
    });
    layer(1, () => {
      moneySea(t, 860, 4);
      heap(t, 80, 880, 260, 15); heap(t, 680, 890, 240, 19);
      // алтарь: табуретка с телефоном под прожектором
      beam(520, -300, 0, 1300, 60, 420, 'rgba(255,250,230,.7)', 0.3);
      rr(470, 790, 100, 24, 6); ol('#a5703f', 4); line([485, 814, 480, 900], 8, '#7a4f2a'); line([555, 814, 560, 900], 8, '#7a4f2a');
      phone(t, 520, 720, 0.42, { mode: 'btn' });
      tima(t, 270, PY + 20, { s: 1.05, hands: [[-60, -40], [60, -40]], mouth: 'gulp', eyeX: 1, eyeBig: 1.2, sweat: 1, under: 'rgba(90,200,255,.3)', seed: 8, headRot: 0.1 });
      moneySea(t, 905, 8);
    });
    ctx.fillStyle = 'rgba(0,0,10,.35)'; ctx.fillRect(0, 0, W, H); glow(380, 700, 300, 'rgba(90,200,255,.25)'); vignette(0.75);
    plate('ДЕНЬ 30 · 23:59', W / 2, 120, 40, '#1d2b45', '#ffe14d', -0.02, 1 + 0.15 * (1 - seg(t, 41.7, 41.95)));
    return;
  }
  if (t < 47.3) { // макро: палец тянется к кнопке
    camK(t, [[44.6, 1.0, 360, 640], [47.3, 1.25, 420, 560]]);
    layer(0.3, () => { fillAll('#08060c'); bokeh(t, 22, 9, ['rgba(255,200,90,.6)', 'rgba(140,220,120,.5)', 'rgba(90,200,255,.5)'], 0.7, -200, -100, 1100, 1500, 30, 90); });
    layer(1, () => {
      phone(t, 470, 470, 2.9, { mode: 'btn' });
      const k = smooth((t - 44.6) / 2.6), tr = (1 - k * 0.5) * 6;
      const tx = lerp(140, 455, k) + Math.sin(t * 47) * tr, ty = lerp(1150, 590, k) + Math.cos(t * 39) * tr;
      fingerHand(tx, ty, -0.45, 0.9, t);
      glow(tx, ty, 160, 'rgba(90,255,170,.3)');
      const sd = (t - 45.6) % 1.2; if (t > 45.6) { ell(tx + 40, ty + 80 + sd * 120, 7, 10); ol('#bfe6ff', 3); }
    });
    vignette(0.7);
    return;
  }
  if (t < 48.2) { // касание: белая вспышка и тишина
    camK(t, [[47.3, 1.25, 420, 560], [48.2, 1.6, 455, 580]]);
    layer(1, () => { fillAll('#08060c'); phone(t, 470, 470, 2.9, { mode: 'btn' }); fingerHand(455, 590, -0.45, 0.9, t); });
    const f = seg(t, 47.3, 47.45) * (1 - seg(t, 47.9, 48.2) * 0.2);
    ctx.fillStyle = `rgba(255,255,255,${f})`; ctx.fillRect(0, 0, W, H);
    if (t > 47.7) { ctx.globalAlpha = seg(t, 47.7, 48.1); text('загрузка…', W / 2, 640, 40, '#9aa', 'rgba(0,0,0,0)', 'center', 0.01); ctx.globalAlpha = 1; }
    return;
  }
  if (t < 53.0) { // 720 000 → трещина → 360 000; кучи теряют половину
    const redK = seg(t, 51.25, 51.45), wide = t > 52.1;
    if (!wide) {
      CAP_Y = 770;
      camK(t, [[48.2, 1.0, 360, 640], [51.2, 1.06, 360, 630], [51.3, 1.0, 360, 640, 0], [52.1, 1.08, 360, 640]], t > 51.25 && t < 51.6 ? 10 : 0);
      layer(0.3, () => { fillAll(redK > 0 ? mixC('#0e2a1e', '#3a0610', redK) : '#0e2a1e'); sunburst(360, 420, 900, t, redK > 0.5 ? 'rgba(255,60,60,.4)' : 'rgba(255,220,120,.4)', 0.8); });
      layer(1, () => {
        phone(t, 360, 400, 2.0, { mode: 'bank', red: redK });
        // лицо снизу, подсвечено золотом
        ctx.save(); ctx.translate(360, 1020); ctx.scale(2.2, 2.2);
        const happy = t > 48.7 && t < 51.25;
        timaHead(t, { mouth: t > 51.3 ? 'o' : happy ? 'grin' : 'o', eyeBig: t > 51.3 ? 1.35 : 1.15, eyeY: -1, raise: 1, pupil: t > 51.3 ? 0.4 : 1, under: redK > 0.5 ? 'rgba(255,60,60,.6)' : 'rgba(255,210,90,.6)', noBlink: true });
        ctx.restore();
        if (t > 49.6 && t < 51.25) { const fk = seg(t, 49.6, 49.8); ctx.save(); ctx.translate(560, 1180 - fk * 120); ell(0, 0, 50, 46); ol(TM.skin, 6); ctx.restore(); thick([560, 1180 - fk * 120, 600, 1330], 50, TM.hood); }
      });
      // цифры
      if (t < 51.25) {
        const s = '720 000 ₽', k = seg(t, 48.35, 48.8);
        ctx.save(); ctx.translate(lerp(0, 0, k), 0);
        bigNum(s, W / 2, 420 + (1 - k) * -400, 110, pulse(t, 48.8, 0.4), '#ffe14d', 640, (1 - k) * 0.4);
        ctx.restore();
        if (k >= 1) for (let i = 0; i < 10; i++) sparkle(360 + Math.cos(i * 0.63 + t) * 320, 420 + Math.sin(i * 0.63 + t) * 120, 16, 0.5 + 0.5 * Math.sin(t * 6 + i));
      } else {
        const ck = seg(t, 51.3, 51.6), fall = clamp((t - 51.6) / 0.5);
        if (fall < 1) {
          ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip(); ctx.translate(-fall * 60, fall * fall * 600); ctx.rotate(-fall * 0.3); ctx.globalAlpha = 1 - fall; bigNum('720 000 ₽', W / 2, 420, 110, 0, '#ff6a5a', 640); ctx.restore();
          ctx.save(); ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip(); ctx.globalAlpha = 1 - fall; bigNum('720 000 ₽', W / 2, 420, 110, 0, '#ff6a5a', 640); ctx.restore();
          if (ck > 0) { const pts = []; for (let i = 0; i <= 8; i++) pts.push(W / 2 + (i % 2 ? 14 : -14), 340 + i * 20 * ck); line(pts, 6, '#fff'); }
        }
        if (t > 51.75) bigNum('360 000 ₽', W / 2, 420, 110, pulse(t, 51.75, 0.4), '#ff5a4a', 640);
      }
      vignette(0.6);
      return;
    }
    // общий план: каждая куча с хлопком теряет половину
    camK(t, [[52.1, 1.0, 360, 640], [53.0, 1.04, 360, 640]], 4);
    const hk = t > 52.3 ? 0.5 : 1, pf = clamp((t - 52.3) / 0.5);
    envFlat(t, { tod: 0.5, clock: 0, cal: 'ДЕНЬ 30', fridgeTop: () => heap(t, 380, 435, 150, 77, hk, pf),
      piles: () => { heap(t, 60, 990, 300, 11, hk, pf); heap(t, 650, 990, 280, 29, hk, pf); }, deskTop: () => heap(t, 590, 830, 240, 41, hk, pf) });
    layer(0.7, () => heap(t, 660, 470, 220, 91, hk, pf));
    layer(1, () => {
      moneySea(t, t > 52.3 ? lerp(860, 930, pf) : 860, 4);
      tima(t, 330, PY + 20, { s: 1.05, hands: [[-140, -200], [140, -200]], mouth: 'open', eyeBig: 1.4, pupil: 0.4, raise: 1, hairUp: 0.5, seed: 9 });
      phone(t, 520, 600, 0.45, { mode: 'bank', red: 1 });
      moneySea(t, t > 52.3 ? lerp(905, 960, pf) : 905, 8);
    });
    postRed(0.7 + 0.3 * Math.sin(t * 12)); vignette(0.7);
    plate('360 000 ₽', W / 2, 140, 56, '#e3352a', '#fff', -0.03);
    return;
  }
  if (t < 55.0) { // абсолютный ужас: челюсть до пола, кок дыбом, седая прядь, слеза
    camK(t, [[53.0, 1.0, 360, 600], [55.0, 1.1, 360, 640]], t > 53.2 && t < 54.4 ? 9 : 0);
    layer(1, () => {
      fillAll(vgrad(0, H, [[0, '#3a0610'], [1, '#100206']]));
      sunburst(360, 500, 1000, t * 2, 'rgba(255,60,60,.35)', 0.9);
      ctx.save(); ctx.translate(360, 470); ctx.scale(3.3, 3.3);
      const j = seg(t, 53.15, 53.45);
      timaHead(t, { jaw: j * 1.5, mouth: 'scream', hairUp: j, grey: seg(t, 53.4, 53.9), eyeBig: 1.45, pupil: 0.25, raise: 1.2, tear: seg(t, 53.7, 54.9), noBlink: true, under: 'rgba(255,60,60,.4)' });
      ctx.restore();
    });
    vignette(0.75);
    return;
  }

  // ===== СЦЕНА 6 · ФИНАЛ 55–66.5 =====
  if (t < 56.4) { // лежит на полу; лампочка; ураган листков календаря
    camK(t, [[55.0, 1.25, 360, 700], [56.4, 1.4, 360, 660]]);
    envFlat(t, { tod: 0.1, clock: 9, cal: 'ДЕНЬ 31', fridgeTop: () => heap(t, 380, 435, 150, 77, 0.5),
      piles: () => { heap(t, 60, 990, 300, 11, 0.5); heap(t, 650, 990, 280, 29, 0.5); }, deskTop: () => heap(t, 590, 830, 240, 41, 0.5) });
    layer(1, () => {
      moneySea(t, 940, 4);
      tima(t, 210, 930, { s: 1.0, rot: 1.5, hands: [[-80, 40], [80, 40]], mouth: t > 55.3 ? 'o' : 'flat', eyeBig: t > 55.3 ? 1.3 : 1, closed: t < 55.3, grey: 1, raise: 1, seed: 10 });
      if (t > 55.3) { const k = seg(t, 55.3, 55.5); glow(560, 720, 200 * k, 'rgba(255,240,150,.9)'); ell(560, 720, 40 * k, 46 * k); ol('#fff3a0', 5); rr(545, 760, 30, 22 * k, 4); ol('#aaa', 4); }
    });
    if (t > 55.6) for (let i = 0; i < 12; i++) { // листки 31…42 летят мимо камеры
      const tt = (t - 55.6 - i * 0.065) / 0.5; if (tt < 0 || tt > 1) continue;
      ctx.save(); ctx.translate(W / 2 + (R(i) - 0.5) * 500 * tt, 640 + (R(i * 3) - 0.5) * 600 * tt); ctx.rotate((R(i * 7) - 0.5) * 3 * tt); calCard(31 + i, 0.3 + tt * 3); ctx.restore();
    }
    vignette(0.5);
    return;
  }
  if (t < 57.4) { // «42 ДНЯ» врезается, ударная волна
    camK(t, [[56.4, 1.0, 360, 640], [57.4, 1.06, 360, 640]], t < 56.8 ? 12 * (1 - (t - 56.4) / 0.4) : 0);
    layer(1, () => {
      fillAll(vgrad(0, H, [[0, '#1a3a8a'], [1, '#ff9a4a']]));
      sunburst(360, 640, 1200, t, 'rgba(255,240,180,.5)', 1);
      notesBurst(t, 56.45, 26, 360, 640, 3, 1);
      shockRings(t, 56.45, 360, 640);
    });
    const k = seg(t, 56.4, 56.55);
    bigNum('42', W / 2, 560, 300, pulse(t, 56.5, 0.4) * 0.6, '#ffe14d', 640, 0);
    ctx.save(); ctx.globalAlpha = k; bigNum('ДНЯ', W / 2, 800, 150, pulse(t, 56.6, 0.4) * 0.5, '#ffe14d', 640); ctx.restore();
    if (t < 56.55) { ctx.fillStyle = `rgba(255,255,255,${1 - k})`; ctx.fillRect(0, 0, W, H); }
    vignette(0.4);
    return;
  }
  // гора денег на закате, Тима на вершине; затем вопрос зрителю и петля
  const g = 0.2 + 0.8 * seg(t, 57.4, 58.4);
  const top = mountainTop(1, g) ;
  if (t < 61.0) camK(t, [[57.4, 0.95, 360, 900], [58.6, 0.95, 360, 640], [61.0, 1.0, 360, 600]]);
  else camK(t, [[61.0, 1.35, 360, 190], [64.5, 1.45, 370, 185], [65.4, 1.45, 370, 185], [66.5, 1.6, 380, 180]]);
  envSunset(t);
  const sw = swirl(t, 12, 360, top - 160, 300, 80, 4, 80);
  layer(1, () => {
    sw.draw(0);
    mountain(t, 1, g);
    const ty = top + 10 - (t < 58.6 ? (1 - g) * 0 : 0);
    if (g > 0.55) {
      if (t < 61.0) tima(t, 360, ty - 215, { s: 1.0, hands: [[-150, -260], [150, -260]], mouth: 'grin', squint: true, seed: 11, bob: Math.abs(Math.sin(t * 4)) * 10 });
      else { // поворачивается к зрителю, хитро щурится, рука тянется к телефону
        const reach = seg(t, 62.6, 64.2);
        tima(t, 360, ty - 215, { s: 1.0, hands: [[-90, -40], [lerp(90, 150, reach), lerp(-40, -150, reach)]], mouth: 'smirk', squint: t > 61.5, eyeX: 1, raiseR: 1, seed: 11, headRot: 0.08 });
        if (t > 62.4 && t < 65.4) phone(t, lerp(500, 520, reach), lerp(ty - 230, ty - 380, reach), 0.32, { mode: 'btn', rot: 0.2 });
      }
    }
    sw.draw(1);
    if (t > 57.9 && t < 61.0) for (let i = 0; i < 8; i++) coin(360 + (R(i) - 0.5) * 600, ((t - 57.9) * 500 * (0.6 + R(i)) + R(i * 3) * 900) % 1400 - 200, 18, '₽', 0, t * 5 + i, 1);
  });
  vignette(0.45);
  if (t > 58.5 && t < 61.0) {
    const k = seg(t, 58.6, 58.85);
    ctx.save(); ctx.globalAlpha = k; bigNum('1 008 000 ₽', W / 2, 150, 96, pulse(t, 58.7, 0.4), '#ffe14d', 650); ctx.restore();
    if (t > 59.2) plate('ДО ПРОВЕРКИ', W / 2, 250, 38, '#ffffff', '#e3352a', -0.02, 1 + 0.2 * (1 - seg(t, 59.2, 59.4)));
  }
  if (t >= 61.0) {
    const k = seg(t, 61.05, 61.3);
    ctx.save(); ctx.globalAlpha = k;
    plate('А ТЫ СМОГ БЫ', W / 2, 110, 44, '#ffffff', '#1d2b45', -0.02, 1 + 0.2 * (1 - k));
    plate('НЕ ПРОВЕРЯТЬ БАЛАНС', W / 2, 190, 44, '#e3352a', '#ffffff', 0.015, 1 + 0.2 * (1 - k));
    ctx.restore();
    if (t > 61.5) bigNum('42 ДНЯ?', W / 2, 300, 96, pulse(t, 61.5, 0.4), '#ffe14d', 600);
  }
  // петля: телефон летит в камеру
  if (t > 65.4) {
    const k = smooth((t - 65.4) / 1.1);
    phone(t, lerp(520, 360, k), lerp(330, 640, k), lerp(0.4, 5.5, k * k), { mode: 'btn', rot: lerp(0.2, 0, k) });
  }
}
