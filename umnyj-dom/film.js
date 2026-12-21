// «Гоша в гробу» — плоская 2D-анимация в стиле референса
const C = document.getElementById('c'), X = C.getContext('2d');
const W = 1080, H = 1920;
const INK = '#1a1214', LW = 6;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = t => { t = cl(t); return t * t * (3 - 2 * t); };
const easeOut = t => { t = cl(t); return 1 - (1 - t) * (1 - t); };
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

let lwScale = 1;
function st(c, w = LW) { X.lineWidth = w * lwScale; X.strokeStyle = c || INK; X.lineJoin = 'round'; X.lineCap = 'round'; X.stroke(); }
function fs(fill, w = LW, ink = INK) { if (fill) { X.fillStyle = fill; X.fill(); } if (w) st(ink, w); }
function poly(pts, close = true) { X.beginPath(); X.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]); if (close) X.closePath(); }
function ell(x, y, rx, ry, rot = 0) { X.beginPath(); X.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, Math.PI * 2); }
function rr(x, y, w, h, r) { X.beginPath(); X.roundRect(x, y, w, h, r); }
function line(x1, y1, x2, y2, c, w) { X.beginPath(); X.moveTo(x1, y1); X.lineTo(x2, y2); st(c, w); }

// ---------------- палитра ----------------
const P = {
  wallA: '#8c8270', wallB: '#7b7262', wallLine: '#5f574a',
  drape: '#6a2131', drapeD: '#521726', drapeL: '#86334a', rope: '#c49a58',
  rose: '#b3262c', roseD: '#7d1419', roseB: '#c9a56b', roseBD: '#9b7a45', leaf: '#2f5b3c', leafD: '#1f3f2a',
  wood: '#7a4524', woodD: '#5a3018', woodL: '#9b5d32', gold: '#d9a83a',
  lining: '#eadbb8', liningD: '#d3c095', pillow: '#f1e6c9',
  floor: '#3b2a22', floorL: '#4a352a',
  skin: '#bfd3ad', skinD: '#a3bb92', hair: '#4a2a1c', hairD: '#331b11',
  shirt: '#f2efe4', shirtD: '#d9d4c4', ketchup: '#b8312a',
  mon: '#0f0c10', monL: '#2c2529', monRib: '#3a3236', bow: '#6c2433',
  wax: '#efe0a8', waxD: '#d6c07e', flame: '#ffd36b',
};

// ---------------- фон ----------------
function rose(x, y, r, beige, rot = 0) {
  X.save(); X.translate(x, y); X.rotate(rot);
  ell(0, 0, r, r * 0.92); fs(beige ? P.roseB : P.rose, 4);
  X.beginPath();
  for (let a = 0; a < 9.5; a += 0.2) { const rr2 = r * 0.82 * (1 - a / 11); X.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2 * 0.92); }
  st(beige ? P.roseBD : P.roseD, 3.5);
  X.restore();
}
function leaf(x, y, l, a) {
  X.save(); X.translate(x, y); X.rotate(a);
  X.beginPath(); X.moveTo(0, 0); X.quadraticCurveTo(l * 0.5, -l * 0.32, l, 0); X.quadraticCurveTo(l * 0.5, l * 0.32, 0, 0);
  fs(P.leaf, 3.5); line(0, 0, l * 0.8, 0, P.leafD, 2.5); X.restore();
}
function garland(y0) {
  for (let i = 0; i < 22; i++) { const x = -40 + i * 55, y = y0 + Math.sin(i * 0.9) * 14; leaf(x, y, 60, -0.6 + rnd(i) * 1.2 + (i % 2 ? Math.PI : 0)); }
  for (let i = 0; i < 12; i++) { const x = -20 + i * 100 + rnd(i + 5) * 30, y = y0 + Math.sin(i * 1.7) * 18; rose(x, y, 30 + rnd(i) * 8, i % 3 === 1, rnd(i + 2) * 3); }
}
function drapes() {
  // верхняя драпировка-фестоны
  X.fillStyle = P.drapeD; X.fillRect(-200, -200, W + 400, 330);
  for (let i = -1; i < 5; i++) {
    const x = i * 280, w = 300;
    X.beginPath(); X.moveTo(x - 10, 60); X.quadraticCurveTo(x + w / 2, 330, x + w + 10, 60); X.lineTo(x + w + 10, 40); X.lineTo(x - 10, 40); X.closePath(); fs(P.drape, 5);
    for (let k = 1; k <= 3; k++) { X.beginPath(); X.moveTo(x + 20 * k, 70); X.quadraticCurveTo(x + w / 2, 300 - 45 * k, x + w - 20 * k, 70); st(P.drapeL, 4); }
    X.beginPath(); X.moveTo(x + 6, 230 - 0); X.quadraticCurveTo(x + w / 2, 330, x + w - 6, 230 - 0); st(P.rope, 0);
  }
  X.fillStyle = P.drape; X.fillRect(-200, -200, W + 400, 250); line(-200, 50, W + 200, 50, INK, 5);
  for (let x = -40; x < W + 60; x += 28) line(x, -200, x, 50, P.drapeD, 4);
  // боковые шторы
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -10 : W + 10;
    X.beginPath(); X.moveTo(x0, 40); X.quadraticCurveTo(x0 - s * 150, 700, x0 - s * 70, 1500); X.lineTo(x0 - s * -100, 1500); X.lineTo(x0 + s * 100, 40); X.closePath(); fs(P.drape, 5);
    for (let k = 1; k < 4; k++) { X.beginPath(); X.moveTo(x0 - s * 20 * k, 60); X.quadraticCurveTo(x0 - s * (150 - 25 * k), 700, x0 - s * (70 - 15 * k), 1480); st(P.drapeD, 4); }
  }
}
function wall() {
  for (let x = -200, i = 0; x < W + 200; x += 70, i++) { X.fillStyle = i % 2 ? P.wallA : P.wallB; X.fillRect(x, 0, 70, 1600); line(x, 0, x, 1600, P.wallLine, 3); }
  // тёплое свечение от свечей
  const g = X.createRadialGradient(540, 1100, 50, 540, 1100, 900); g.addColorStop(0, 'rgba(255,190,90,0.28)'); g.addColorStop(1, 'rgba(255,190,90,0)');
  X.fillStyle = g; X.fillRect(-200, 0, W + 400, 1600);
}
function floor() {
  X.fillStyle = P.floor; X.fillRect(-200, 1560, W + 400, 600);
  line(-200, 1560, W + 200, 1560, INK, 6);
  for (let y = 1600, k = 0; y < 2200; y += 45 + k * 6, k++) line(-200, y, W + 200, y, P.floorL, 3);
}
function candle(x, y, h, T, s = 1) {
  X.save(); X.translate(x, y); X.scale(s, s);
  // подсвечник
  ell(0, 0, 46, 13); fs(P.gold, 5); rr(-12, -30, 24, 30, 4); fs('#b8892c', 4); ell(0, -30, 30, 9); fs(P.gold, 4);
  rr(-17, -30 - h, 34, h, 6); fs(P.wax, 5);
  line(-6, -30 - h + 10, -6, -30 - h + 50, P.waxD, 4);
  const f = 1 + 0.12 * Math.sin(T * 17 + x) + 0.08 * Math.sin(T * 29 + y);
  const g = X.createRadialGradient(0, -h - 60, 4, 0, -h - 60, 140 * f); g.addColorStop(0, 'rgba(255,220,120,0.55)'); g.addColorStop(1, 'rgba(255,200,90,0)');
  X.fillStyle = g; X.fillRect(-150, -h - 200, 300, 300);
  X.beginPath(); X.moveTo(0, -30 - h - 52 * f); X.quadraticCurveTo(16, -30 - h - 18, 0, -30 - h - 2); X.quadraticCurveTo(-16, -30 - h - 18, 0, -30 - h - 52 * f);
  fs(P.flame, 3.5, '#c78a1c'); ell(0, -30 - h - 14, 5, 10); X.fillStyle = '#fff6d0'; X.fill();
  line(0, -30 - h, 0, -30 - h - 8, INK, 3);
  X.restore();
}
function table(x, y) { rr(x - 120, y, 240, 24, 4); fs(P.woodD, 5); rr(x - 100, y + 24, 200, 340, 0); fs(P.wood, 5); line(x - 100, y + 120, x + 100, y + 120, P.woodD, 4); }

// ---------------- гроб ----------------
const CF = { tl: [150, 560], tr: [450, 560], r: [565, 730], br: [455, 1720], bl: [145, 1720], l: [35, 730] };
function coffinPts(ins = 0) {
  const cx = 300, cy = 1080; const k = p => [cx + (p[0] - cx) * (1 - ins / 260), cy + (p[1] - cy) * (1 - ins / 600)];
  return [CF.tl, CF.tr, CF.r, CF.br, CF.bl, CF.l].map(k);
}
function coffinBack() {
  poly(coffinPts()); fs(P.wood, 6);
  poly(coffinPts(22)); fs(P.woodL, 4);
  poly(coffinPts(40)); fs(P.lining, 5);
  // стёжка
  X.save(); poly(coffinPts(40)); X.clip();
  for (let i = -20; i < 20; i++) { line(300 + i * 60 - 700, 500, 300 + i * 60 + 700, 1900, P.liningD, 3); line(300 + i * 60 + 700, 500, 300 + i * 60 - 700, 1900, P.liningD, 3); }
  for (let i = -20; i < 20; i++) for (let j = 0; j < 30; j++) { const x = 300 + i * 60, y = 500 + j * 60; if ((i + j) % 2 === 0) { ell(x, y + 30, 5, 5); X.fillStyle = P.liningD; X.fill(); } }
  // кружевной край
  X.restore();
  X.save(); X.setLineDash([2, 16]); poly(coffinPts(46)); st('#fff6de', 6); X.restore();
  for (const p of [CF.tl, CF.tr, CF.l, CF.r]) { ell(p[0] + (p[0] < 300 ? 22 : -22), p[1] + 14, 13, 16); fs(P.gold, 4); }
}
function pillow(T) {
  X.beginPath(); X.moveTo(165, 640); X.quadraticCurveTo(300, 610, 435, 640); X.quadraticCurveTo(455, 730, 440, 820); X.quadraticCurveTo(300, 845, 160, 820); X.quadraticCurveTo(145, 730, 165, 640); X.closePath();
  fs(P.pillow, 5);
  X.beginPath(); X.moveTo(190, 700); X.quadraticCurveTo(200, 740, 190, 790); st(P.liningD, 4);
  X.beginPath(); X.moveTo(410, 700); X.quadraticCurveTo(400, 740, 410, 790); st(P.liningD, 4);
}
function coffinLid() {
  // нижняя крышка с покрывалом и розами
  const y0 = 1330;
  X.beginPath(); X.moveTo(70 + 20, y0); X.lineTo(520, y0); X.lineTo(455, 1720); X.lineTo(145, 1720); X.closePath(); fs(P.wood, 6);
  X.beginPath(); X.moveTo(95, y0 - 8); X.lineTo(515, y0 - 8); X.lineTo(500, y0 + 150); X.quadraticCurveTo(300, y0 + 190, 110, y0 + 150); X.closePath(); fs('#f4ead2', 5);
  for (let i = 0; i < 6; i++) line(120 + i * 75, y0 + 10, 125 + i * 75, y0 + 150, '#dccaa2', 3);
  leaf(150, y0 + 70, 60, 2.6); leaf(440, y0 + 70, 60, 0.4); rose(140, y0 + 40, 28, false, 1); rose(460, y0 + 45, 28, false, 2);
  rose(150, 1500, 30, false); rose(170, 1600, 28, false, 2); leaf(130, 1550, 55, 2.3);
  rose(440, 1520, 30, false, 1); rose(430, 1620, 27, false); leaf(470, 1570, 55, 0.6);
}

// ---------------- Гоша ----------------
function goshaFace(s) {
  // локальные координаты, лицо ~ 190×250
  const ink = INK;
  // уши
  for (const sx of [-1, 1]) { ell(sx * 96, 15, 22, 32); fs(P.skin, 5); X.beginPath(); X.arc(sx * 96, 15, 12, sx > 0 ? -1.2 : 1.9, sx > 0 ? 1.2 : 4.3); st(P.skinD, 4); }
  // волосы сзади
  poly([[-98, -40], [-104, -110], [-60, -140], [60, -140], [104, -110], [98, -40]]); fs(P.hair, 5);
  // лицо
  X.beginPath(); X.moveTo(-86, -95); X.lineTo(86, -95); X.lineTo(90, 30); X.quadraticCurveTo(84, 100, 30, 128); X.quadraticCurveTo(0, 138, -30, 128); X.quadraticCurveTo(-84, 100, -90, 30); X.closePath();
  fs(P.skin, 5);
  // тень под чёлкой
  X.save(); X.clip(); X.fillStyle = P.skinD; X.fillRect(-100, -100, 200, 18); X.restore();
  // щетина
  X.fillStyle = '#7d8f70';
  for (let i = 0; i < 26; i++) { const a = rnd(i) * Math.PI * 0.9 + 0.12 * Math.PI, rr2 = 70 + rnd(i + 9) * 40; const x = Math.cos(a) * rr2 * 0.95, y = 40 + Math.sin(a) * rr2 * 0.75; if (y > 50 && Math.abs(x) < 80) { ell(x, y, 2.4, 2.4); X.fill(); } }
  for (let i = 0; i < 4; i++) { ell(-55 + rnd(i + 40) * 20, 22 + rnd(i + 50) * 20, 2.6, 2.6); X.fill(); ell(42 + rnd(i + 60) * 20, 22 + rnd(i + 70) * 20, 2.6, 2.6); X.fill(); }
  // глаза
  const eyes = [[-42, -18], [42, -18]];
  eyes.forEach(([ex, ey], i) => {
    const lid = cl(s.lid + (i === 0 ? s.wink || 0 : 0));
    // синяки
    X.beginPath(); X.arc(ex, ey + 6, 30, 0.25 * Math.PI, 0.78 * Math.PI); st('#8ea383', 5);
    ell(ex, ey, 29, 21); fs('#fbf7ea', 5);
    X.save(); ell(ex, ey, 29, 21); X.clip();
    const lx = s.cross ? (i === 0 ? 0.9 : -0.9) : s.lookX; const px = ex + lx * 13, py = ey + s.lookY * 8;
    ell(px, py, 13, 13); X.fillStyle = '#6a4228'; X.fill(); ell(px, py, 7, 7); X.fillStyle = '#140c0a'; X.fill(); ell(px - 4, py - 4, 3, 3); X.fillStyle = '#fff'; X.fill();
    // веко
    const ly = ey - 22 + lid * 44;
    X.fillStyle = P.skin; X.fillRect(ex - 34, ey - 30, 68, ly - (ey - 30));
    X.restore();
    X.beginPath(); X.moveTo(ex - 30, ly + (lid > 0.9 ? 0 : 3)); X.quadraticCurveTo(ex, ly - 6 + lid * 4, ex + 30, ly + (lid > 0.9 ? 0 : 3)); st(ink, 5);
    ell(ex, ey, 29, 21); st(ink, 5);
  });
  // брови
  eyes.forEach(([ex, ey], i) => {
    const sx = i === 0 ? -1 : 1, b = s.brow || 0, ang = s.browAng || 0;
    X.save(); X.translate(ex, ey - 42 - b * 12); X.rotate(sx * ang * 0.35);
    X.beginPath(); X.moveTo(-30, 5); X.quadraticCurveTo(0, -8, 30, 2); X.lineTo(30, 11); X.quadraticCurveTo(0, 2, -30, 14); X.closePath(); X.fillStyle = P.hairD; X.fill(); st(ink, 3);
    X.restore();
  });
  // нос
  X.beginPath(); X.moveTo(4, -8); X.lineTo(14, 40); X.quadraticCurveTo(4, 48, -8, 42); st(ink, 4.5);
  // рот
  const m = s.mouth || 0, my = 80;
  if (m < 0.08) {
    X.beginPath(); X.moveTo(-30, my + (s.smile || 0) * -4); X.quadraticCurveTo(0, my + 8 * (s.smile || 0) + 2 - (s.frown || 0) * 10, 32, my - 6 * (s.smile || 0)); st(ink, 5);
  } else {
    const w = 30 + m * 6, h = 6 + m * 30;
    X.beginPath(); X.moveTo(-w, my - 4); X.quadraticCurveTo(0, my - 10, w, my - 6); X.quadraticCurveTo(w * 0.9, my + h, 0, my + h); X.quadraticCurveTo(-w * 0.9, my + h, -w, my - 4); X.closePath();
    fs('#5b1219', 5);
    X.save(); X.clip(); ell(0, my + h, w * 0.6, h * 0.45); X.fillStyle = '#d0505a'; X.fill();
    X.fillStyle = '#f7f3e6'; X.fillRect(-w * 0.7, my - 12, w * 1.4, 10 + m * 2); X.restore();
    X.beginPath(); X.moveTo(-w, my - 4); X.quadraticCurveTo(0, my - 10, w, my - 6); X.quadraticCurveTo(w * 0.9, my + h, 0, my + h); X.quadraticCurveTo(-w * 0.9, my + h, -w, my - 4); X.closePath(); st(ink, 5);
  }
  if (s.sweat) { const sy = -60 + ((performance.now ? 0 : 0)); X.beginPath(); X.moveTo(110, -70); X.quadraticCurveTo(128, -40, 120, -26); X.quadraticCurveTo(108, -18, 102, -32); X.quadraticCurveTo(100, -46, 110, -70); X.closePath(); X.fillStyle = '#9fd6ff'; X.fill(); st(INK, 3.5); }
  if (s.blush) { X.globalAlpha = s.blush * 0.6; ell(-60, 45, 22, 12); X.fillStyle = '#d96a6a'; X.fill(); ell(60, 45, 22, 12); X.fill(); X.globalAlpha = 1; }
  // чёлка-иголки
  const sp = [[-104, -40], [-128, -88], [-96, -92], [-112, -150], [-66, -122], [-62, -190], [-26, -136], [0, -200], [22, -140], [64, -188], [62, -124], [116, -150], [94, -92], [130, -84], [100, -40], [80, -70], [52, -96], [30, -64], [10, -100], [-20, -66], [-40, -100], [-64, -66], [-80, -92]];
  poly(sp); fs(P.hair, 5);
  line(-20, -150, -10, -110, P.hairD, 4); line(40, -150, 34, -112, P.hairD, 4); line(-70, -110, -62, -90, P.hairD, 4);
}
function arm(x1, y1, x2, y2, x3, y3, w, col) {
  X.beginPath(); X.moveTo(x1, y1); X.lineTo(x2, y2); X.lineTo(x3, y3);
  X.lineCap = 'round'; X.lineJoin = 'round';
  X.lineWidth = w + LW * 2 * lwScale; X.strokeStyle = INK; X.stroke();
  X.lineWidth = w; X.strokeStyle = col; X.stroke();
}
function fist(x, y, r, col) { ell(x, y, r, r * 0.9); fs(col, 5); X.beginPath(); X.moveTo(x - r * 0.5, y - r * 0.2); X.lineTo(x + r * 0.3, y - r * 0.2); st(INK, 3.5); }
function bouquet(x, y, s = 1) {
  X.save(); X.translate(x, y); X.scale(s, s);
  for (let i = 0; i < 4; i++) line(-10 + i * 6, 0, -40 + i * 26, 150, '#3f6b3a', 7);
  leaf(-30, 40, 50, 2.4); leaf(20, 50, 50, 0.6);
  rose(-34, -10, 26, false, 1); rose(14, -26, 26, false, 2); rose(28, 22, 24, false, 3); rose(-20, 30, 22, false, 4);
  X.restore();
}
function gosha(s, T) {
  // s: {x,y,sc,rise,mouth,lid,lookX,lookY,brow,browAng,arms:'fold'|'up'|'fists'|'point', headTilt}
  X.save(); X.translate(s.x, s.y); X.scale(s.sc, s.sc);
  const rise = s.rise || 0;
  X.translate(0, -rise * 330);
  // туловище в майке
  const armsUp = s.arms === 'up' ? 1 : 0;
  const sh = 150;
  // руки за спиной (если up — рисуем до тела)
  if (s.arms === 'up' || s.arms === 'fists') {
    const k = s.armK ?? 1;
    for (const sx of [-1, 1]) {
      const wob = Math.sin(T * 12 + sx) * 6 * k;
      arm(sx * sh * 0.82, 250, sx * (sh + 70), lerp(380, 120, k), sx * (sh + 30), lerp(470, -110, k) + wob, 46, P.skin);
      fist(sx * (sh + 30), lerp(470, -110, k) + wob, 30, P.skin);
    }
  }
  for (const sx of [-1, 1]) { X.beginPath(); X.moveTo(sx * 10, 680); X.lineTo(sx * 125, 680); X.lineTo(sx * 118, 1000); X.lineTo(sx * 20, 1000); X.closePath(); fs('#6d7378', 6); }
  line(0, 700, 0, 990, INK, 4);
  X.beginPath(); X.moveTo(-sh, 240); X.quadraticCurveTo(-sh - 10, 220, -sh * 0.55, 200); X.lineTo(sh * 0.55, 200); X.quadraticCurveTo(sh + 10, 220, sh, 240); X.lineTo(sh * 0.9, 700); X.lineTo(-sh * 0.9, 700); X.closePath();
  fs(P.shirt, 6);
  // вырез майки и лямки
  X.beginPath(); X.moveTo(-sh * 0.45, 200); X.quadraticCurveTo(0, 300, sh * 0.45, 200); X.closePath(); fs(P.skin, 5);
  X.beginPath(); X.moveTo(-sh, 240); X.quadraticCurveTo(-sh * 0.7, 330, -sh * 0.86, 420); st(INK, 4);
  X.beginPath(); X.moveTo(sh, 240); X.quadraticCurveTo(sh * 0.7, 330, sh * 0.86, 420); st(INK, 4);
  // пятно кетчупа/шаурмы
  X.beginPath(); X.moveTo(30, 360); X.bezierCurveTo(70, 340, 90, 380, 72, 400); X.bezierCurveTo(90, 440, 60, 450, 50, 425); X.lineTo(48, 470); X.lineTo(40, 425); X.bezierCurveTo(10, 430, 10, 390, 30, 360); X.fillStyle = P.ketchup; X.fill();
  ell(-40, 470, 12, 9); X.fill(); ell(-20, 500, 6, 5); X.fill();
  // голые плечи
  for (const sx of [-1, 1]) { X.beginPath(); X.moveTo(sx * sh * 0.55, 205); X.quadraticCurveTo(sx * (sh + 25), 215, sx * (sh + 18), 290); X.lineTo(sx * sh, 300); X.lineTo(sx * sh * 0.9, 240); X.closePath(); fs(P.skin, 5); }
  if (s.arms === 'fold' || !s.arms) {
    for (const sx of [-1, 1]) arm(sx * (sh + 8), 280, sx * (sh - 10), 470, sx * 25, 450, 44, P.skin);
    bouquet(-10, 370, 1.1);
    fist(-22, 452, 28, P.skin); fist(24, 458, 28, P.skin);
  }
  if (s.arms === 'point') {
    arm(-(sh + 8), 280, -(sh - 10), 470, -25, 450, 44, P.skin); fist(-25, 452, 28, P.skin);
    if (!s.noFlowers) bouquet(-40, 380, 1);
    const k = s.armK ?? 1;
    arm(sh + 8, 280, sh + 70, lerp(470, 330, k), sh + 150, lerp(450, 230, k), 44, P.skin); fist(sh + 150, lerp(450, 230, k), 28, P.skin);
  }
  if (s.arms === 'custom') {
    for (const [sx, a] of [[-1, s.armL], [1, s.armR]]) {
      if (!a) continue;
      arm(sx * (sh + 8), 280, a[0], a[1], a[2], a[3], 44, P.skin);
      if (a[4] === 'point') { const ang = Math.atan2(a[3] - a[1], a[2] - a[0]); fist(a[2], a[3], 28, P.skin); X.save(); X.translate(a[2], a[3]); X.rotate(ang); rr(10, -9, 52, 18, 9); fs(P.skin, 5); X.restore(); }
      else fist(a[2], a[3], 28, P.skin);
    }
  }
  if (s.slipper) { X.save(); X.translate(s.slipper[0], s.slipper[1]); X.rotate(s.slipper[2] || 0); X.beginPath(); X.ellipse(0, 0, 70, 34, 0, 0, 7); fs('#b0322f', 5); X.save(); X.clip(); for (let i = -4; i <= 4; i++) { line(i * 18, -40, i * 18, 40, '#7d1d1d', 4); line(-80, i * 14, 80, i * 14, '#e6a39a', 3); } X.restore(); X.beginPath(); X.ellipse(0, 0, 70, 34, 0, 0, 7); st(INK, 5); X.restore(); }
  // шея
  rr(-34, 120, 68, 100, 10); fs(P.skin, 5);
  // голова
  X.save(); X.translate(s.headX || 0, 30 + (s.headY || 0)); X.rotate(s.headTilt || 0); X.scale(s.headSX || 1, s.headSY || 1);
  goshaFace(s);
  X.restore();
  X.restore();
}

// ---------------- Филя ----------------
function hand4(x, y, a, s = 1) {
  X.save(); X.translate(x, y); X.rotate(a); X.scale(s, s);
  ell(0, 0, 20, 16); fs(P.mon, 4, P.monL);
  for (let i = 0; i < 4; i++) { const fa = -0.55 + i * 0.37; line(Math.cos(fa) * 12, Math.sin(fa) * 12, Math.cos(fa) * 46, Math.sin(fa) * 46, P.monL, 15); line(Math.cos(fa) * 12, Math.sin(fa) * 12, Math.cos(fa) * 45, Math.sin(fa) * 45, P.mon, 9); }
  X.restore();
}
function monArm(x1, y1, x2, y2, x3, y3) {
  X.beginPath(); X.moveTo(x1, y1); X.lineTo(x2, y2); X.lineTo(x3, y3);
  X.lineWidth = 34; X.strokeStyle = P.monL; X.lineCap = 'round'; X.lineJoin = 'round'; X.stroke();
  X.lineWidth = 24; X.strokeStyle = P.mon; X.stroke();
}
function phone(x, y, a, glow) {
  X.save(); X.translate(x, y); X.rotate(a);
  rr(-34, -62, 68, 124, 12); fs('#262b2e', 4, '#000');
  rr(-28, -54, 56, 106, 7); X.fillStyle = glow ? '#cfe8ff' : '#304048'; X.fill();
  X.restore();
  if (glow) { const g = X.createRadialGradient(x, y, 10, x, y, 260); g.addColorStop(0, 'rgba(190,225,255,0.35)'); g.addColorStop(1, 'rgba(190,225,255,0)'); X.fillStyle = g; X.fillRect(x - 260, y - 260, 520, 520); }
}
function filya(s, T) {
  // s: {x,y,sc,mouth,lookX,lookY,pose:'idle'|'phone'|'shh'|'shrug'|'wave', blink}
  X.save(); X.translate(s.x, s.y); X.scale(s.sc, s.sc);
  const br = Math.sin(T * 1.7) * 6;
  // мантия
  X.beginPath(); X.moveTo(-150, 330); X.quadraticCurveTo(-170, 300, -120, 280); X.lineTo(120, 280); X.quadraticCurveTo(170, 300, 150, 330);
  X.quadraticCurveTo(90, 650, 85, 760);
  const hem = []; for (let i = 0; i <= 14; i++) { const x = 170 - i * (340 / 14); hem.push([x, 1180 + (i % 2 ? -50 : 0) + Math.sin(T * 3 + i) * 4]); }
  X.lineTo(170, 1180); hem.forEach(p => X.lineTo(p[0], p[1])); X.lineTo(-85, 760); X.quadraticCurveTo(-90, 650, -150, 330); X.closePath();
  fs(P.mon, 6, P.monL);
  // складки
  for (const fx of [-50, 0, 50]) line(fx * 0.6, 800, fx * 1.6, 1120, P.monL, 4);
  // рёбра
  for (let i = 0; i < 6; i++) { const y = 400 + i * 50; X.beginPath(); X.moveTo(-70 + i * 6, y - 18); X.lineTo(0, y); X.lineTo(70 - i * 6, y - 18); st(P.monRib, 5); }
  line(0, 380, 0, 680, P.monRib, 5);
  // руки
  const pose = s.pose || 'idle', k = s.poseK ?? 1;
  const L = [-135, 320], R = [135, 320];
  let la, ra; // [elbow, hand, angle]
  const sw = Math.sin(T * 1.3) * 10;
  la = [[-200, 600 + sw], [-205, 880 + sw], 1.65];
  ra = [[200, 600 - sw], [205, 880 - sw], 1.5];
  if (pose === 'phone') { ra = [[lerp(200, 230, k), lerp(600, 520, k)], [lerp(205, 70, k), lerp(880, 430, k)], lerp(1.5, -1.9, k)]; }
  if (pose === 'shh') { ra = [[lerp(200, 230, k), lerp(600, 420, k)], [lerp(205, 40, k), lerp(880, 120, k)], lerp(1.5, -2.2, k)]; }
  if (pose === 'shrug') { la = [[-230, 520], [-280, lerp(880, 360, k)], -1.2]; ra = [[230, 520], [280, lerp(880, 360, k)], -1.9]; }
  if (pose === 'point') { la = [[-230, 450], [lerp(-205, -380, k), lerp(880, 380, k)], 3.1]; }
  if (pose === 'think') { ra = [[lerp(200, 240, k), lerp(600, 470, k)], [lerp(205, 70, k), lerp(880, 180, k)], lerp(1.5, -2.6, k)]; }
  if (pose === 'wave') { ra = [[260, 420], [300 + Math.sin(T * 9) * 30, 180], -1.6]; }
  monArm(L[0], L[1], la[0][0], la[0][1], la[1][0], la[1][1]);
  monArm(R[0], R[1], ra[0][0], ra[0][1], ra[1][0], ra[1][1]);
  hand4(la[1][0], la[1][1], la[2]);
  if (pose === 'phone') phone(ra[1][0] - 10, ra[1][1] - 40, -0.25, true);
  hand4(ra[1][0], ra[1][1], ra[2]);
  // бабочка
  X.save(); X.translate(0, 300);
  poly([[0, 0], [-44, -22], [-44, 22]]); fs(P.bow, 4); poly([[0, 0], [44, -22], [44, 22]]); fs(P.bow, 4); rr(-10, -10, 20, 20, 4); fs('#8a3343', 4);
  X.restore();
  // голова-капсула
  X.save(); X.translate(s.headX || 0, br * 0.3 + (s.headY || 0)); X.rotate(s.headTilt || 0);
  rr(-120, -170, 240, 450, 120); fs(P.mon, 6, P.monL);
  // глаза
  const blink = s.blink ? 1 : 0;
  for (const sx of [-1, 1]) {
    const ex = sx * 38, ey = -10;
    if (blink) { line(ex - 20, ey, ex + 20, ey, '#f2efe6', 6); continue; }
    ell(ex, ey, 24, 24 * (s.eyeH || 1)); fs('#f4f1e8', 4, '#000');
    ell(ex + (s.lookX || 0) * 9, ey + (s.lookY || 0) * 9, 10, 10); X.fillStyle = '#000'; X.fill();
  }
  // рот: красная улыбка, открывается
  const m = s.mouth || 0, sm = s.smile ?? 1;
  if (s.zig) { X.beginPath(); for (let i = 0; i <= 8; i++) X.lineTo(-40 + i * 10, 70 + (i % 2 ? 7 : 0)); st('#d9d2c8', 4); }
  else {
    X.beginPath(); X.moveTo(-68, 52 - 8 * sm); X.quadraticCurveTo(0, 60 + 48 * sm + m * 40, 68, 52 - 8 * sm);
    X.quadraticCurveTo(0, 62 + 6 * sm - m * 4, -68, 52 - 8 * sm); X.closePath(); fs('#c4322e', 4, '#000');
    if (m > 0.2) { X.beginPath(); X.moveTo(-44, 66); X.quadraticCurveTo(0, 62 + 36 * sm + m * 34, 44, 66); X.quadraticCurveTo(0, 70 + 6 * sm, -44, 66); X.fillStyle = '#5a0f12'; X.fill(); }
  }
  X.restore();
  X.restore();
}

// ---------------- Тамара (врезка) ----------------
function tamara(s, T) {
  X.save(); X.translate(s.x, s.y); X.scale(s.sc, s.sc);
  // пальто-леопард
  X.beginPath(); X.moveTo(-330, 900); X.quadraticCurveTo(-320, 420, -160, 360); X.lineTo(160, 360); X.quadraticCurveTo(320, 420, 330, 900); X.closePath(); fs('#c9913e', 6);
  X.save(); X.clip(); for (let i = 0; i < 60; i++) { const x = -320 + rnd(i) * 640, y = 380 + rnd(i + 99) * 520; ell(x, y, 18, 14, rnd(i + 3) * 3); st('#3a2410', 6); ell(x, y, 8, 6); X.fillStyle = '#7a4f22'; X.fill(); } X.restore();
  X.beginPath(); X.moveTo(-330, 900); X.quadraticCurveTo(-320, 420, -160, 360); X.lineTo(160, 360); X.quadraticCurveTo(320, 420, 330, 900); X.closePath(); st(INK, 6);
  // платье
  X.beginPath(); X.moveTo(-110, 370); X.lineTo(110, 370); X.lineTo(130, 900); X.lineTo(-130, 900); X.closePath(); fs('#4b2440', 5);
  // бусы
  for (let i = 0; i < 11; i++) { const a = Math.PI * (0.15 + i * 0.07); ell(Math.cos(a) * 110, 360 + Math.sin(a) * 70, 11, 11); fs('#b8402e', 3); }
  // шея
  rr(-50, 290, 100, 90, 20); fs('#e2b089', 5);
  // голова
  X.save(); X.translate(0, 75 + (s.headY || 0)); X.rotate(s.headTilt || 0);
  // химия
  for (let i = 0; i < 26; i++) { const a = Math.PI * (0.95 + i / 25 * 1.1); const r2 = 175 + rnd(i) * 20; ell(Math.cos(a) * r2 * 1.05, -60 + Math.sin(a) * r2 * 0.85, 52, 48); fs('#5c2f6b', 5); }
  ell(0, -60, 175, 150); X.fillStyle = '#5c2f6b'; X.fill();
  // лицо
  X.beginPath(); X.moveTo(-120, -60); X.quadraticCurveTo(-130, 120, -40, 190); X.quadraticCurveTo(0, 210, 40, 190); X.quadraticCurveTo(130, 120, 120, -60); X.quadraticCurveTo(0, -110, -120, -60); X.closePath(); fs('#e2b089', 6);
  // завитки на лбу
  for (let i = 0; i < 6; i++) { ell(-100 + i * 40, -80 + (i % 2) * 10, 32, 28); fs('#5c2f6b', 5); }
  // щёки
  ell(-80, 90, 28, 16); X.fillStyle = 'rgba(220,100,100,0.5)'; X.fill(); ell(80, 90, 28, 16); X.fill();
  // серьги
  for (const sx of [-1, 1]) { X.beginPath(); X.arc(sx * 128, 60, 22, 0, Math.PI * 2); st('#d9a83a', 9); }
  // глаза за очками
  const cry = s.cry || 0, angry = s.angry || 0;
  for (const sx of [-1, 1]) {
    const ex = sx * 50, ey = 10;
    ell(ex, ey, 26, 18); fs('#fbf7ea', 4);
    ell(ex + (s.lookX || 0) * 8, ey + 2 + (s.down ? 7 : 0), s.shock ? 6 : 9, s.shock ? 6 : 9); X.fillStyle = '#2a1a10'; X.fill();
    const lid = s.shock ? 0 : cl(0.35 + cry * 0.3 + (s.down ? 0.25 : 0) + (s.blink ? 1 : 0));
    X.save(); ell(ex, ey, 27, 19); X.clip(); X.fillStyle = '#e2b089'; X.fillRect(ex - 30, ey - 25, 60, lid * 38); X.restore();
    line(ex - 26, ey - 19 + lid * 38, ex + 26, ey - 19 + lid * 38, INK, 4);
    // брови
    X.save(); X.translate(ex, ey - 40); X.translate(0, s.shock ? -14 : 0); X.rotate(sx * (angry * 0.45 - cry * 0.35)); X.beginPath(); X.moveTo(-28, 0); X.quadraticCurveTo(0, -10, 28, 0); st('#3a1f40', 8); X.restore();
    // очки
    X.beginPath(); X.moveTo(ex - 44, ey - 14); X.quadraticCurveTo(ex, ey - 30, ex + 44, ey - 22); X.quadraticCurveTo(ex + 40, ey + 28, ex, ey + 26); X.quadraticCurveTo(ex - 42, ey + 26, ex - 44, ey - 14); X.closePath();
    X.fillStyle = 'rgba(220,235,240,0.25)'; X.fill(); st(INK, 6);
    if (cry) { X.fillStyle = '#8fd0ff'; for (let k = 0; k < 2; k++) { const ty = ey + 30 + ((T * 160 + k * 60 + sx * 20) % 140); ell(ex + sx * 18, ty, 7, 11); X.fill(); } }
  }
  line(-6, 2, 6, 2, INK, 5);
  // цепочка очков
  X.beginPath(); X.moveTo(-94, 10); X.quadraticCurveTo(-120, 200, -60, 300); st('#d9a83a', 4); X.beginPath(); X.moveTo(94, 10); X.quadraticCurveTo(120, 200, 60, 300); st('#d9a83a', 4);
  // нос
  ell(0, 60, 20, 18); fs('#d79a76', 4);
  // рот
  const m = s.mouth || 0;
  if (m < 0.08) { X.beginPath(); X.moveTo(-34, 125 + cry * 8); X.quadraticCurveTo(0, 112 - cry * 6 + angry * 6, 34, 125 + cry * 8); st('#8a2b2b', 7); }
  else { ell(0, 128, 34 + m * 6, 6 + m * 30); fs('#5b1219', 6, '#8a2b2b'); X.save(); ell(0, 128, 34 + m * 6, 6 + m * 30); X.clip(); X.fillStyle = '#f2d84c'; X.fillRect(10, 128 - 6 - m * 30, 14, 14); X.restore(); }
  X.restore();
  // рука с платком или блокнотом
  if (s.item === 'hanky') { const hy = 90 + Math.sin(T * 7) * 10; X.beginPath(); X.moveTo(-260, 900); X.quadraticCurveTo(-300, 400, -150, hy + 40); X.lineWidth = 80; X.strokeStyle = INK; X.stroke(); X.lineWidth = 68; X.strokeStyle = '#c9913e'; X.stroke(); poly([[-190, hy - 50], [-80, hy - 60], [-60, hy + 50], [-170, hy + 70]]); fs('#f6f3ee', 5); ell(-140, hy + 40, 44, 38); fs('#e2b089', 5); }
  if (s.item === 'note') {
    X.save(); X.translate(150, 560); X.rotate(-0.15); rr(-110, -150, 220, 290, 10); fs('#f4efe3', 6); X.fillStyle = INK; X.font = '800 46px Subs'; X.fillText('ДОЛГИ', -80, -80);
    for (let i = 0; i < 4; i++) line(-80, -30 + i * 40, 80, -30 + i * 40, '#9fb5d6', 4);
    if (s.write) { X.font = '800 40px Subs'; X.fillStyle = '#b8312a'; X.fillText('ГОША', -80, 10); }
    X.restore();
    ell(70, 600, 44, 38); fs('#e2b089', 5);
    X.save(); X.translate(0, 620); X.rotate(-0.8 + Math.sin(T * 14) * 0.15 * (s.write || 0)); rr(-8, -110, 16, 130, 4); fs('#e8c14a', 4); X.restore();
    ell(0, 620, 36, 32); fs('#e2b089', 5);
  }
  X.restore();
}

// ---------------- сцена ----------------
function sceneRoom(T, opt = {}) {
  wall(); drapes(); garland(360);
  table(985, 1180); candle(950, 1180, 130, T, 0.9); candle(1035, 1180, 90, T, 0.8);
  floor();
  candle(700, 1640, 150, T, 0.8);
}

window.drawMini = function (T) {
  wall(); garland(470); coffinBack(); pillow(T);
  gosha({ x: 300, y: 760, sc: 0.9, lid: 1, arms: 'fold', mouth: 0 }, T); coffinLid();
};
window.drawScene = function (T, st, inner) {
  if (st.kind === 'phone') { window.drawPhone(st, T); window.drawSubs(T); return; }
  X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  const cam = st.cam; // {x,y,z} — центр кадра в мировых координатах
  X.save();
  X.translate(W / 2, H / 2); X.scale(cam.z, cam.z); X.translate(-cam.x, -cam.y);
  lwScale = 1;
  if (st.kind === 'tamara') {
    wall(); drapes(); garland(360); floor();
    X.save(); X.translate(560, 420); X.scale(1.6, 1.6); X.translate(-300, -560); coffinBack(); X.restore();
    candle(120, 1640, 180, T, 1.1); candle(980, 1640, 150, T, 1.0);
    tamara(st.T, T);
  } else {
    sceneRoom(T);
    coffinBack(); pillow(T);
    gosha(st.G, T);
    coffinLid();
    candle(90, 1700, 200, T, 1);
    filya(st.F, T);
  }
  X.restore();
  // виньетка
  const g = X.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.5, H * 0.75); g.addColorStop(0, 'rgba(20,5,5,0)'); g.addColorStop(1, 'rgba(20,5,5,0.55)');
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  if (!inner && !st.noSubs) window.drawSubs(T);
};

// ---------------- превью ----------------
const G0 = { x: 300, y: 760, sc: 0.9, mouth: 0, lid: 0.35, lookX: 0.6, lookY: -0.2, arms: 'fold' };
const F0 = { x: 800, y: 440, sc: 1, pose: 'idle', lookX: -0.8, lookY: 0.2 };
window.PREV = [
  null,
  T => ({ cam: { x: 540, y: 960, z: 1 }, G: { ...G0, mouth: 0.5 }, F: F0 }),
  T => ({ cam: { x: 300, y: 900, z: 2.2 }, G: { ...G0, mouth: 0.6, lid: 0.2, brow: 1, lookX: 0.8 }, F: F0 }),
  T => ({ cam: { x: 790, y: 700, z: 1.9 }, G: G0, F: { ...F0, mouth: 0.7, pose: 'phone' } }),
  T => ({ cam: { x: 540, y: 960, z: 1 }, G: { ...G0, rise: 1, arms: 'up', lid: 0, mouth: 0.4, browAng: 1 }, F: { ...F0, pose: 'shrug', zig: true } }),
  T => ({ kind: 'tamara', cam: { x: 540, y: 960, z: 1 }, T: { x: 540, y: 1000, sc: 1.15, cry: 1, item: 'hanky', mouth: 0.5 } }),
  T => ({ kind: 'tamara', cam: { x: 540, y: 960, z: 1 }, T: { x: 540, y: 1000, sc: 1.15, angry: 1, item: 'note', mouth: 0.8, write: 1 } }),
  T => ({ cam: { x: 790, y: 700, z: 1.9 }, G: G0, F: { ...F0, mouth: 0, pose: 'shh', lookX: 0 } }),
];
window.frame = function (T, q = 0.92) {
  if (T < 0) window.drawScene(3.3, window.PREV[-T](3.3));
  else window.drawScene(T, window.STATE(T));
  return C.toDataURL('image/jpeg', q);
};
window.LIB = { gosha, filya, coffinBack, pillow, coffinLid, wall, drapes, garland, candle, floor, rose, leaf, tamara, X, C, P, poly, ell, rr, line, fs, st, arm, fist, bouquet, cl, lerp, ease, rnd, INK };
try { await import('./anim.js'); } catch (e) { console.error('anim', e.message, e.stack); }
window.ready = true;
