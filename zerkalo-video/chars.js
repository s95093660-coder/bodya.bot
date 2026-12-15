// Плоские 2D-персонажи «Зеркала» (стиль «Колокольчика»): белая голова-круг, толстая тёмная обводка, ручки-ножки палочками.
// Рисуются прямо в кадр: начало координат — между ступнями, голова радиусом R=50.
export const INK = '#1A1418';
const PI = Math.PI, R = 50;
export const D = {
  HOLT: { hair: 'holt', body: 'suit', w: 74 },
  WIFE: { hair: 'bun', body: 'dress', dress: '#5A2340', dressD: '#3A1528', w: 78, skirt: 1 },
  NEIGH: { hair: 'nightcap', body: 'nightshirt', w: 76 },
  MUST: { hair: 'slick', body: 'union', w: 86, stache: 'walrus' },
  PORCH: { hair: 'knit', body: 'shawl', w: 78, skirt: 1 },
  KID: { hair: 'beanie', body: 'gown', w: 60, skirt: 1, small: 1 },
  DOC: { hair: 'thin', body: 'pjs', w: 80, glasses: 1 },
  HAT: { hair: 'derby', body: 'vest', w: 74 },
  YEL: { hair: 'part', body: 'coat', coat: '#D9B23A', w: 76 },
  GIRL: { hair: 'long', body: 'nightie', w: 72, skirt: 1 },
  REFL: { hair: 'long', body: 'nightie', w: 72, skirt: 1, refl: 1 },
  FR1: { hair: 'blond', body: 'coat', coat: '#5AB0D8', w: 74, skirt: 1 },
  FR2: { hair: 'curly', body: 'coat', coat: '#E8B040', w: 74, skirt: 1 },
};
export function ol(x, w = 5) { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; }
export function dot(x, px, py, r, c = INK) { x.fillStyle = c; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
function limb(x, pts, w = 5.5) { ol(x, w); x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.stroke(); }
// рука: плечо (sx,sy), сторона s, угол a от вертикали (вперёд/наружу), сгиб e; длина L
function arm(x, sx, sy, s, a, e, L = 58) {
  const ex = sx + s * Math.sin(a) * L, ey = sy + Math.cos(a) * L, b = a + e, hx = ex + s * Math.sin(b) * L * 0.9, hy = ey + Math.cos(b) * L * 0.9;
  limb(x, [[sx, sy], [ex, ey], [hx, hy]]); dot(x, hx, hy, 6.5); return [hx, hy];
}
function leg(x, hx, hy, ph, k, L) {
  const kx = hx + Math.sin(ph) * L * 0.5, ky = hy + Math.cos(ph) * L * 0.5, fx = kx + Math.sin(ph - k) * L * 0.5, fy = ky + Math.cos(ph - k) * L * 0.5;
  limb(x, [[hx, hy], [kx, ky], [fx, fy]], 6); x.fillStyle = INK; x.beginPath(); x.ellipse(fx + 5, fy - 2, 10, 5, 0, 0, 7); x.fill();
}
function bodyPath(x, w, top, bot, skirt) {
  x.beginPath();
  if (skirt) { x.moveTo(-w * 0.34, top); x.bezierCurveTo(-w * 0.55, top + 20, -w * 0.5, top + 60, -w * 0.42, top + 80); x.lineTo(-w * 0.62, bot); x.lineTo(w * 0.62, bot); x.lineTo(w * 0.42, top + 80); x.bezierCurveTo(w * 0.5, top + 60, w * 0.55, top + 20, w * 0.34, top); }
  else { x.moveTo(-w * 0.36, top); x.bezierCurveTo(-w * 0.62, top + 20, -w * 0.6, bot - 10, -w * 0.42, bot); x.lineTo(w * 0.42, bot); x.bezierCurveTo(w * 0.6, bot - 10, w * 0.62, top + 20, w * 0.36, top); }
  x.closePath();
}
function stripes(x, c, step, wd, vertical = true, x0 = -100, x1 = 100, y0 = -400, y1 = 50) {
  x.fillStyle = c; if (vertical) for (let i = x0; i < x1; i += step) x.fillRect(i, y0, wd, y1 - y0); else for (let j = y0; j < y1; j += step) x.fillRect(x0, j, x1 - x0, wd);
}
function drawBody(x, d, top, bot, P) {
  const w = d.w, skirt = d.skirt;
  const fill = (c) => { bodyPath(x, w, top, bot, skirt); x.fillStyle = c; x.fill(); };
  x.save(); fill('#fff'); bodyPath(x, w, top, bot, skirt); x.clip();
  if (d.body === 'suit') {
    x.fillStyle = '#1F1923'; x.fillRect(-w, top - 5, w * 2, bot - top + 10);
    x.fillStyle = '#2E2734'; x.fillRect(-w * 0.62, top, w * 0.2, bot - top);
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-15, top); x.lineTo(15, top); x.lineTo(0, top + 42); x.closePath(); x.fill();
    x.fillStyle = INK; x.beginPath(); x.moveTo(-3, top + 4); x.lineTo(3, top + 4); x.lineTo(4, top + 38); x.lineTo(0, top + 44); x.lineTo(-4, top + 38); x.closePath(); x.fill();
    ol(x, 2.5); x.strokeStyle = '#4a4252'; x.beginPath(); x.moveTo(-15, top); x.lineTo(-4, top + 55); x.moveTo(15, top); x.lineTo(4, top + 55); x.stroke();
  } else if (d.body === 'dress') {
    const c = P.day ? '#6E2C5E' : d.dress, cd = P.day ? '#4E1C42' : d.dressD;
    x.fillStyle = c; x.fillRect(-w, top - 5, w * 2, bot - top + 10);
    x.fillStyle = cd; x.fillRect(w * 0.18, top, w, bot - top);
    ol(x, 2); x.strokeStyle = cd; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 12, top + 85); x.lineTo(i * 17, bot); x.stroke(); }
    for (let i = 0; i < 6; i++) dot(x, 0, top + 12 + i * 12, 2.4, '#C9A0B8');
    x.fillStyle = cd; x.fillRect(-14, top - 2, 28, 8);
  } else if (d.body === 'nightshirt' || d.body === 'pjs') {
    const base = d.body === 'pjs' ? '#D8DCF0' : '#F1E7DA', st = d.body === 'pjs' ? '#8A92C8' : '#7C8FC0';
    x.fillStyle = base; x.fillRect(-w, top - 5, w * 2, bot - top + 10); stripes(x, st, 12, 4, true, -w, w, top, bot + 5);
    x.fillStyle = 'rgba(40,40,80,0.15)'; x.fillRect(w * 0.2, top, w, bot - top);
    for (let i = 0; i < 4; i++) dot(x, 3, top + 14 + i * 16, 2.6, '#fff');
  } else if (d.body === 'union') {
    x.fillStyle = '#D63A33'; x.fillRect(-w, top - 5, w * 2, bot - top + 10); x.fillStyle = '#B22C27'; x.fillRect(w * 0.2, top, w, bot - top);
    ol(x, 2); x.strokeStyle = '#9E2421'; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 11, top); x.lineTo(i * 11, bot); x.stroke(); }
    for (let i = 0; i < 6; i++) dot(x, 0, top + 10 + i * 15, 3, '#F2E6D8');
  } else if (d.body === 'shawl') {
    x.fillStyle = '#E07A68'; x.fillRect(-w, top + 60, w * 2, bot - top); x.fillStyle = '#C6604F'; x.fillRect(w * 0.2, top + 60, w, bot - top);
    x.fillStyle = '#2F9C98'; x.beginPath(); x.moveTo(-w, top - 5); x.lineTo(w, top - 5); x.lineTo(w, top + 70); x.lineTo(0, top + 92); x.lineTo(-w, top + 70); x.closePath(); x.fill();
    ol(x, 1.5); x.strokeStyle = '#1F7A76'; for (let j = top + 6; j < top + 80; j += 8) { x.beginPath(); x.moveTo(-w, j); x.lineTo(w, j); x.stroke(); }
    dot(x, 0, top + 6, 5, '#E8A0B8');
  } else if (d.body === 'gown') {
    x.fillStyle = '#9EC3D8'; x.fillRect(-w, top - 5, w * 2, bot - top + 10); x.fillStyle = '#86AECA'; x.fillRect(w * 0.2, top, w, bot - top);
  } else if (d.body === 'vest') {
    x.fillStyle = '#3D3A44'; x.fillRect(-w, top - 5, w * 2, bot - top + 10);
    x.save(); x.beginPath(); x.rect(-w, top, w * 2, bot - top); x.clip(); x.fillStyle = '#5E7A9A'; x.fillRect(-w, top, w * 2, bot - top - 10); stripes(x, '#3D5370', 10, 4, false, -w, w, top, bot); x.restore();
    x.fillStyle = '#3D3A44'; x.beginPath(); x.moveTo(-10, top); x.lineTo(10, top); x.lineTo(0, top + 30); x.closePath(); x.fill();
  } else if (d.body === 'coat') {
    x.fillStyle = d.coat; x.fillRect(-w, top - 5, w * 2, bot - top + 10); x.fillStyle = 'rgba(80,50,0,0.25)'; x.fillRect(w * 0.18, top, w, bot - top);
    ol(x, 2.5); x.beginPath(); x.moveTo(-12, top); x.lineTo(0, top + 40); x.lineTo(12, top); x.stroke();
  } else if (d.body === 'nightie') {
    const c = P.robe || '#F0A8C8', cd = '#D27AA6';
    x.fillStyle = c; x.fillRect(-w, top - 5, w * 2, bot - top + 10); x.fillStyle = cd; x.fillRect(w * 0.2, top, w, bot - top);
    x.fillStyle = '#FFF2F8'; for (let i = -4; i <= 4; i++) { x.beginPath(); x.arc(i * 12, top + 2, 6, 0, PI); x.fill(); }
    ol(x, 1.6); x.strokeStyle = cd; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 10, top + 70); x.lineTo(i * 16, bot); x.stroke(); }
    x.fillStyle = '#C8508A'; x.beginPath(); x.ellipse(0, top + 14, 9, 5, 0, 0, 7); x.fill();
  } else if (d.body === 'cred') {
    x.fillStyle = P.coat || '#777'; x.fillRect(-w, top - 5, w * 2, bot - top + 10); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(w * 0.18, top, w, bot - top);
    if (P.apron) { x.fillStyle = '#F2EEE6'; x.fillRect(-w * 0.35, top + 35, w * 0.7, bot - top); }
  }
  x.restore(); ol(x, 4.5); bodyPath(x, w, top, bot, skirt); x.stroke();
}
function headClip(x, c, f) { x.save(); x.beginPath(); x.arc(c[0], c[1], R, 0, 7); x.clip(); f(); x.restore(); }
const HAIRC = { long: '#5A2E3A', blond: '#E8C050', curly: '#3A2420' };
function drawHairBack(x, d, c, P) {
  if ((d.hair === 'long' || d.hair === 'blond') && !P._hb) { const col = P.hairC || HAIRC[d.hair], L = d.hair === 'long' ? 1.9 : 1.2; x.fillStyle = col; x.beginPath(); x.moveTo(c[0] - R * 1.12, c[1]); x.bezierCurveTo(c[0] - R * 1.3, c[1] - R * 1.5, c[0] + R * 1.3, c[1] - R * 1.5, c[0] + R * 1.12, c[1]);
    x.bezierCurveTo(c[0] + R * 1.25, c[1] + R * L * 0.7, c[0] + R * 1.35, c[1] + R * L, c[0] + R * 0.95, c[1] + R * L); x.lineTo(c[0] - R * 0.95, c[1] + R * L); x.bezierCurveTo(c[0] - R * 1.35, c[1] + R * L, c[0] - R * 1.25, c[1] + R * L * 0.7, c[0] - R * 1.12, c[1]); x.fill(); ol(x, 4); x.stroke();
    ol(x, 1.6); x.strokeStyle = 'rgba(255,255,255,0.18)'; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(c[0] + i * 14, c[1] + R * 0.6); x.quadraticCurveTo(c[0] + i * 17, c[1] + R * L * 0.8, c[0] + i * 15, c[1] + R * L - 4); x.stroke(); } }
  if (d.hair === 'curly') { x.fillStyle = HAIRC.curly; for (let k = 0; k < 11; k++) { const a = PI * 0.9 + k * PI * 1.2 / 10; x.beginPath(); x.arc(c[0] + Math.cos(a) * R * 1.05, c[1] + Math.sin(a) * R * 1.05, R * 0.38, 0, 7); x.fill(); } }
  if (d.hair === 'bun') { x.fillStyle = '#3E3446'; x.beginPath(); x.arc(c[0] + 2, c[1] - R - 8, R * 0.42, 0, 7); x.fill(); x.save(); x.clip(); ol(x, 1.5); x.strokeStyle = '#8A7C98'; for (let i = -3; i <= 3; i++) { x.beginPath(); x.arc(c[0] + 2 + i * 7, c[1] - R - 8, 30, PI * 1.2, PI * 1.8); x.stroke(); } x.restore(); ol(x, 4); x.beginPath(); x.arc(c[0] + 2, c[1] - R - 8, R * 0.42, 0, 7); x.stroke(); }
  if (d.hair === 'nightcap') { // длинный хвост колпака свисает вбок
    x.save(); x.translate(c[0], c[1] - R * 0.55); const sw = P.capSwing || 0;
    x.beginPath(); x.moveTo(-R * 0.9, 0); x.bezierCurveTo(-R * 0.6, -R * 1.1, R * 0.9, -R * 1.2, R * 1.5 + sw * 10, R * 0.4); x.lineTo(R * 1.3 + sw * 10, R * 0.55); x.bezierCurveTo(R * 0.8, -R * 0.4, R * 0.3, -R * 0.4, R * 0.9, 0); x.closePath();
    x.save(); x.clip(); x.fillStyle = '#F2E6D8'; x.fillRect(-R * 2, -R * 2, R * 5, R * 4); x.rotate(0.5); stripes(x, '#D2473A', 16, 8, true, -R * 3, R * 3, -R * 3, R * 3); x.restore(); ol(x, 4); x.stroke();
    dot(x, R * 1.42 + sw * 10, R * 0.55, 9, '#D2473A'); ol(x, 3); x.beginPath(); x.arc(R * 1.42 + sw * 10, R * 0.55, 9, 0, 7); x.stroke(); x.restore();
  }
}
function drawHairFront(x, d, c, P) {
  const [cx, cy] = c;
  if (d.hair === 'holt') {
    headClip(x, c, () => {
      x.fillStyle = '#E0782E'; x.beginPath(); x.moveTo(cx - R, cy + 2); x.bezierCurveTo(cx - R * 0.8, cy - R * 0.45, cx + R * 0.1, cy - R * 0.25, cx + R * 0.55, cy - R * 0.5); x.bezierCurveTo(cx + R * 0.8, cy - R * 0.62, cx + R, cy - R * 0.4, cx + R, cy - R * 0.4); x.lineTo(cx + R, cy - R); x.lineTo(cx - R, cy - R); x.closePath(); x.fill();
      ol(x, 2); x.strokeStyle = '#B5541C'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(cx - R * 0.9 + i * 16, cy - R * 0.3 - i * 2); x.quadraticCurveTo(cx - R * 0.4 + i * 18, cy - R * 0.75, cx + i * 14, cy - R * 0.95); x.stroke(); }
    });
    ol(x, 3.5); x.beginPath(); x.moveTo(cx - R, cy + 2); x.bezierCurveTo(cx - R * 0.8, cy - R * 0.45, cx + R * 0.1, cy - R * 0.25, cx + R * 0.55, cy - R * 0.5); x.bezierCurveTo(cx + R * 0.8, cy - R * 0.62, cx + R * 0.95, cy - R * 0.4, cx + R * 0.95, cy - R * 0.4); x.stroke();
  } else if (d.hair === 'bun') {
    headClip(x, c, () => { x.fillStyle = '#3E3446'; x.beginPath(); x.moveTo(cx - R, cy - R * 0.05); x.bezierCurveTo(cx - R * 0.6, cy - R * 0.55, cx - R * 0.1, cy - R * 0.5, cx + 2, cy - R * 0.62); x.bezierCurveTo(cx + R * 0.2, cy - R * 0.5, cx + R * 0.7, cy - R * 0.55, cx + R, cy - R * 0.05); x.lineTo(cx + R, cy - R); x.lineTo(cx - R, cy - R); x.fill(); x.clip();
      ol(x, 1.6); x.strokeStyle = '#8A7C98'; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(cx + 2, cy - R); x.quadraticCurveTo(cx - R * 0.15 * i, cy - R * 0.6, cx - R * 0.2 * i, cy - R * 0.1 + i * 2); x.stroke(); x.beginPath(); x.moveTo(cx + 2, cy - R); x.quadraticCurveTo(cx + R * 0.15 * i, cy - R * 0.6, cx + R * 0.2 * i, cy - R * 0.1 + i * 2); x.stroke(); } });
  } else if (d.hair === 'nightcap') {
    x.fillStyle = '#B8B0B4'; [-1, 1].forEach(s => { x.beginPath(); x.ellipse(cx + s * R * 0.95, cy - R * 0.05, 8, 14, 0, 0, 7); x.fill(); });
    headClip(x, c, () => { x.save(); x.beginPath(); x.rect(cx - R, cy - R, R * 2, R * 0.5); x.clip(); x.fillStyle = '#F2E6D8'; x.fillRect(cx - R, cy - R, R * 2, R); stripes(x, '#D2473A', 14, 7, false, cx - R, cx + R, cy - R, cy); x.restore(); });
    ol(x, 3.5); x.beginPath(); x.moveTo(cx - R * 0.98, cy - R * 0.5); x.quadraticCurveTo(cx, cy - R * 0.42, cx + R * 0.98, cy - R * 0.5); x.stroke();
  } else if (d.hair === 'slick') {
    headClip(x, c, () => { x.fillStyle = '#3A2A26'; x.beginPath(); x.moveTo(cx - R, cy - R * 0.2); x.quadraticCurveTo(cx - R * 0.5, cy - R * 0.7, cx - R * 0.15, cy - R * 0.62); x.quadraticCurveTo(cx + R * 0.4, cy - R * 0.85, cx + R, cy - R * 0.3); x.lineTo(cx + R, cy - R); x.lineTo(cx - R, cy - R); x.fill(); ol(x, 1.8); x.strokeStyle = '#6A544C'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(cx - R * 0.15, cy - R * 0.7); x.quadraticCurveTo(cx + R * 0.2 * i, cy - R * 0.95, cx + R * 0.25 * i + 10, cy - R * 0.6); x.stroke(); } });
  } else if (d.hair === 'knit') {
    x.fillStyle = '#7A4A30'; [-1, 1].forEach(s => { x.beginPath(); x.ellipse(cx + s * R * 0.9, cy - R * 0.1, 10, 18, 0, 0, 7); x.fill(); });
    x.save(); x.beginPath(); x.moveTo(cx - R * 1.02, cy - R * 0.25); x.bezierCurveTo(cx - R * 1.0, cy - R * 1.35, cx + R * 1.0, cy - R * 1.35, cx + R * 1.02, cy - R * 0.25); x.quadraticCurveTo(cx, cy - R * 0.4, cx - R * 1.02, cy - R * 0.25); x.fillStyle = '#3A2A2E'; x.fill(); x.clip();
    for (let i = -4; i <= 4; i++) for (let j = 0; j < 4; j++) dot(x, cx + i * 12 + (j % 2) * 6, cy - R * 0.4 - j * 12, 2.8, '#E8D9C0'); x.restore(); ol(x, 3.5); x.stroke();
  } else if (d.hair === 'beanie') {
    x.save(); x.beginPath(); x.moveTo(cx - R * 1.02, cy - R * 0.2); x.bezierCurveTo(cx - R, cy - R * 1.4, cx + R, cy - R * 1.4, cx + R * 1.02, cy - R * 0.2); x.closePath(); x.fillStyle = '#EFE6CC'; x.fill(); x.clip(); stripes(x, '#6A9A4A', 14, 7, false, cx - R * 1.1, cx + R * 1.1, cy - R * 1.4, cy); x.restore(); ol(x, 3.5); x.stroke();
  } else if (d.hair === 'thin') {
    ol(x, 2); x.strokeStyle = '#9C9498'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(cx + i * 8, cy - R + 2); x.quadraticCurveTo(cx + i * 10 + 6, cy - R - 10, cx + i * 12 + 10, cy - R - 2); x.stroke(); }
    x.fillStyle = '#B8B0B4'; [-1, 1].forEach(s => { x.beginPath(); x.ellipse(cx + s * R * 0.95, cy - R * 0.05, 7, 13, 0, 0, 7); x.fill(); });
  } else if (d.hair === 'derby') {
    x.fillStyle = '#2A2020'; [-1, 1].forEach(s => { x.beginPath(); x.ellipse(cx + s * R * 0.93, cy - R * 0.1, 8, 14, 0, 0, 7); x.fill(); });
    x.save(); x.translate(cx, cy - R * 0.5); x.rotate(0.08); ol(x, 4); x.fillStyle = '#8A5A2A';
    x.beginPath(); x.ellipse(0, 4, R * 1.35, 11, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-R * 0.72, 4); x.bezierCurveTo(-R * 0.8, -R * 1.0, R * 0.8, -R * 1.0, R * 0.72, 4); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#5A3A1A'; x.fillRect(-R * 0.72, -8, R * 1.44, 10); x.restore();
  } else if (d.hair === 'long' || d.hair === 'blond') {
    const col = P.hairC || HAIRC[d.hair];
    headClip(x, c, () => { x.fillStyle = col; x.beginPath(); x.moveTo(cx - R, cy - R * 0.05); x.bezierCurveTo(cx - R * 0.7, cy - R * 0.5, cx - R * 0.2, cy - R * 0.35, cx + R * 0.15, cy - R * 0.55); x.bezierCurveTo(cx + R * 0.5, cy - R * 0.35, cx + R * 0.85, cy - R * 0.3, cx + R, cy + R * 0.1); x.lineTo(cx + R, cy - R); x.lineTo(cx - R, cy - R); x.fill();
      ol(x, 1.5); x.strokeStyle = 'rgba(255,255,255,0.22)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(cx - R * 0.3 + i * 10, cy - R); x.quadraticCurveTo(cx - R * 0.5 + i * 12, cy - R * 0.6, cx - R * 0.8 + i * 16, cy - R * 0.2); x.stroke(); } });
    ol(x, 3.2); x.beginPath(); x.moveTo(cx - R, cy - R * 0.05); x.bezierCurveTo(cx - R * 0.7, cy - R * 0.5, cx - R * 0.2, cy - R * 0.35, cx + R * 0.15, cy - R * 0.55); x.bezierCurveTo(cx + R * 0.5, cy - R * 0.35, cx + R * 0.85, cy - R * 0.3, cx + R, cy + R * 0.1); x.stroke();
  } else if (d.hair === 'curly') {
    x.fillStyle = HAIRC.curly; for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(cx - R * 0.75 + k * R * 0.25, cy - R * 0.78 + Math.abs(k - 3) * 4, R * 0.3, 0, 7); x.fill(); }
  } else if (d.hair === 'part') {
    headClip(x, c, () => { x.fillStyle = '#1E1A1E'; x.beginPath(); x.moveTo(cx - R, cy - R * 0.25); x.quadraticCurveTo(cx - R * 0.3, cy - R * 0.85, cx + R * 0.1, cy - R * 0.55); x.quadraticCurveTo(cx + R * 0.6, cy - R * 0.7, cx + R, cy - R * 0.3); x.lineTo(cx + R, cy - R); x.lineTo(cx - R, cy - R); x.fill(); });
  }
  // шляпы кредиторов
  const h = P.hat;
  if (h) { x.save(); x.translate(cx, cy - R * 0.55); ol(x, 4); x.fillStyle = P.hatC || '#2B2B30';
    if (h === 'top') { x.beginPath(); x.ellipse(0, 4, R * 1.05, 9, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.roundRect(-R * 0.6, -R * 1.2, R * 1.2, R * 1.24, 4); x.fill(); x.stroke(); }
    if (h === 'bowler') { x.beginPath(); x.ellipse(0, 4, R * 1.05, 10, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(-R * 0.72, 4); x.bezierCurveTo(-R * 0.78, -R * 0.95, R * 0.78, -R * 0.95, R * 0.72, 4); x.closePath(); x.fill(); x.stroke(); }
    if (h === 'cap') { x.beginPath(); x.moveTo(-R * 0.98, 8); x.bezierCurveTo(-R * 0.9, -R * 0.6, R * 0.9, -R * 0.6, R * 0.98, 8); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.ellipse(R * 0.4, 10, R * 0.55, 8, 0, 0, 7); x.fill(); x.stroke(); }
    if (h === 'bonnet') { x.beginPath(); x.arc(0, 12, R * 1.05, PI * 1.05, PI * 1.95); x.closePath(); x.fill(); x.stroke(); }
    x.restore(); }
}
// лицо: eyes half|dot|closed|wide|wink|sleepy ; mouth line|smirk|grin|o|open|frown|talk ; brow -1..1
export function drawFace(x, d, c, P) {
  const f = P.face || {}, fx = c[0] + (f.lx || 0) * 9, fy = c[1] + (f.ly || 0) * 6, e = f.eyes || 'dot', ex = 18, ey = fy - 2, mk = P.mk || 0;
  if (mk > 0) { for (const s of [-1, 1]) { x.fillStyle = `rgba(150,60,170,${0.55 * mk})`; x.beginPath(); x.ellipse(fx + s * ex, ey - 7, 12, 7, 0, PI, 0); x.fill(); }
    x.fillStyle = `rgba(240,110,140,${0.5 * mk})`; [-1, 1].forEach(s => { x.beginPath(); x.ellipse(fx + s * 31, fy + 12, 10, 6, 0, 0, 7); x.fill(); }); }
  for (const s of [-1, 1]) {
    const px = fx + s * ex;
    if (e === 'half' || (e === 'wink' && s < 0)) { x.fillStyle = INK; x.beginPath(); x.ellipse(px, ey + 3, 5, 4.5, 0, 0, PI); x.fill(); ol(x, 4); x.beginPath(); x.moveTo(px - 9, ey + 1); x.lineTo(px + 9, ey + 1); x.stroke(); }
    else if (e === 'closed' || (e === 'wink' && s > 0)) { ol(x, 3.5); x.beginPath(); x.arc(px, ey + 6, 8, PI * 1.15, PI * 1.85); x.stroke(); }
    else if (e === 'sleepy') { ol(x, 3.5); x.beginPath(); x.moveTo(px - 8, ey + 2); x.lineTo(px + 8, ey + 2); x.stroke(); }
    else if (e === 'void') { x.fillStyle = INK; x.beginPath(); x.ellipse(px, ey, 9, 11, 0, 0, 7); x.fill(); dot(x, px + 2, ey - 3, 2.2, '#fff'); }
    else if (e === 'glow') { x.fillStyle = '#fff'; x.beginPath(); x.arc(px, ey, 11, 0, 7); x.fill(); ol(x, 3); x.stroke(); dot(x, px + (f.lx || 0) * 2, ey, 1.8, '#8A0010'); }
    else if (e === 'wide') { x.fillStyle = '#fff'; x.beginPath(); x.arc(px, ey, 10, 0, 7); x.fill(); ol(x, 3); x.stroke(); dot(x, px + (f.lx || 0) * 2, ey, 3); }
    else { x.fillStyle = INK; x.beginPath(); x.ellipse(px, ey, 4.5, 5.5, 0, 0, 7); x.fill(); }
    if (mk > 0.05 && e !== 'void' && e !== 'glow') { ol(x, 2.4); x.globalAlpha = mk; const ly = (e === 'closed') ? ey + 6 : ey - 4; for (let k = 0; k < 3; k++) { const a = s * (0.5 + k * 0.32); x.beginPath(); x.moveTo(px + s * (2 + k * 3), ly - (e === 'closed' ? 0 : 1)); x.lineTo(px + s * (2 + k * 3) + Math.sin(a) * 7, ly + (e === 'closed' ? 5 : -6)); x.stroke(); } x.globalAlpha = 1; }
    if (f.brow !== undefined && f.brow !== null) { ol(x, 3.5); const b = f.brow, by = ey - 14 - (e === 'wide' ? 4 : 0); x.beginPath(); x.moveTo(px - 8, by + (s < 0 ? -b * 5 : b * 5)); x.lineTo(px + 8, by + (s < 0 ? b * 5 : -b * 5)); x.stroke(); }
  }
  if (d.glasses) { ol(x, 2.2); x.strokeStyle = '#B08A30'; [-1, 1].forEach(s => { x.beginPath(); x.arc(fx + s * ex, ey + 2, 11, 0, 7); x.stroke(); }); x.beginPath(); x.moveTo(fx - 7, ey + 2); x.lineTo(fx + 7, ey + 2); x.stroke(); }
  if (f.blush) { x.fillStyle = 'rgba(242,140,150,0.55)'; [-1, 1].forEach(s => { x.beginPath(); x.ellipse(fx + s * 32, fy + 12, 9, 5, 0, 0, 7); x.fill(); }); }
  const m = f.mouth || 'line', my = fy + 24;
  ol(x, 3.2);
  if (mk > 0.05 && (m === 'line' || m === 'smirk' || m === 'frown')) { x.save(); x.globalAlpha = Math.min(1, mk * 1.3); x.fillStyle = '#D21E3C'; const up = m === 'smirk' ? -3 : m === 'frown' ? 4 : 0; x.beginPath(); x.moveTo(fx - 12, my + (m === 'frown' ? 3 : 0)); x.quadraticCurveTo(fx - 6, my - 7, fx, my - 3); x.quadraticCurveTo(fx + 6, my - 7, fx + 12, my + up); x.quadraticCurveTo(fx, my + 9, fx - 12, my + (m === 'frown' ? 3 : 0)); x.fill(); ol(x, 2.2); x.stroke(); x.restore(); }
  else if (mk > 0.05 && (m === 'open' || m === 'talk' || m === 'o' || m === 'grin')) { x.save(); x.strokeStyle = `rgba(210,30,60,${mk})`; x.lineWidth = 6; x.beginPath(); x.ellipse(fx, my + 2, 13, 8, 0, 0, 7); x.stroke(); x.restore(); }
  if (mk > 0.05 && (m === 'line' || m === 'smirk' || m === 'frown')) {}
  else if (m === 'line') { x.beginPath(); x.moveTo(fx - 6, my); x.lineTo(fx + 6, my); x.stroke(); }
  else if (m === 'smirk') { x.beginPath(); x.moveTo(fx - 7, my + 1); x.quadraticCurveTo(fx + 2, my + 3, fx + 9, my - 3); x.stroke(); }
  else if (m === 'frown') { x.beginPath(); x.arc(fx, my + 8, 8, PI * 1.25, PI * 1.75); x.stroke(); }
  else if (m === 'o') { x.fillStyle = '#4a1418'; x.beginPath(); x.ellipse(fx, my + 1, 5, 6.5, 0, 0, 7); x.fill(); x.stroke(); }
  else if (m === 'open' || m === 'talk') { const h = m === 'talk' ? 4 + 8 * (P.talk || 0) : 12; x.fillStyle = '#4a1418'; x.beginPath(); x.moveTo(fx - 10, my - 2); x.quadraticCurveTo(fx, my - 2 + h * 2, fx + 10, my - 2); x.closePath(); x.fill(); x.stroke(); }
  else if (m === 'grin') { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(fx - 22, my - 6); x.quadraticCurveTo(fx, my + 22, fx + 22, my - 6); x.closePath(); x.fill(); x.stroke(); ol(x, 1.8); x.beginPath(); for (let i = -2; i <= 2; i++) { x.moveTo(fx + i * 7, my - 5); x.lineTo(fx + i * 7, my + 6 - Math.abs(i) * 2); } x.moveTo(fx - 19, my - 1); x.lineTo(fx + 19, my - 1); x.stroke(); }
  if (d.hair === 'holt') { // рыжие усы-руль
    x.fillStyle = '#D9692A'; ol(x, 2.5); x.save(); x.translate(fx, my - 9);
    x.beginPath(); x.moveTo(0, -2); x.bezierCurveTo(-10, -9, -22, -6, -26, 2); x.bezierCurveTo(-30, 8, -36, 2, -33, -4); x.bezierCurveTo(-34, 6, -26, 12, -20, 6); x.bezierCurveTo(-12, 2, -4, 4, 0, 3);
    x.bezierCurveTo(4, 4, 12, 2, 20, 6); x.bezierCurveTo(26, 12, 34, 6, 33, -4); x.bezierCurveTo(36, 2, 30, 8, 26, 2); x.bezierCurveTo(22, -6, 10, -9, 0, -2); x.closePath(); x.fill(); x.stroke(); x.restore();
  }
  if (d.stache === 'walrus') { x.fillStyle = INK; x.save(); x.translate(fx, my - 8); x.beginPath(); x.moveTo(0, -6); x.bezierCurveTo(-14, -10, -26, -2, -24, 10); x.lineTo(-16, 6); x.lineTo(-10, 10); x.lineTo(-4, 5); x.lineTo(0, 8); x.lineTo(4, 5); x.lineTo(10, 10); x.lineTo(16, 6); x.lineTo(24, 10); x.bezierCurveTo(26, -2, 14, -10, 0, -6); x.fill(); x.restore(); }
  if (P.match) { x.save(); x.translate(fx + 8, my + 1); x.rotate(0.25); x.fillStyle = '#E8D4A8'; x.fillRect(0, -1.8, 22, 3.6); dot(x, 22, 0, 3, '#C0392B'); x.restore(); }
  if (f.sweat) { const sx = c[0] - R * 0.7, sy = c[1] - R * 0.55; x.fillStyle = '#8FD0F5'; x.beginPath(); x.moveTo(sx, sy - 12); x.quadraticCurveTo(sx + 8, sy, sx, sy + 6); x.quadraticCurveTo(sx - 8, sy, sx, sy - 12); x.fill(); ol(x, 2); x.stroke(); }
}
export function head(x, id, cx, cy, P = {}) {
  const d = id === 'CRED' ? { hair: P.hair || 'part', body: 'cred', w: 76 } : D[id], c = [cx, cy];
  drawHairBack(x, d, c, P);
  x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.fill();
  // мягкая тень на голове (как в оригинале)
  x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.clip(); const g = x.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.2, cx, cy, R * 1.1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, P.shade || 'rgba(120,110,150,0.28)'); x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); x.restore();
  drawHairFront(x, d, c, P);
  ol(x, 4.5); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
  if (d.hair === 'holt' || d.hair === 'bun') { ol(x, 3.5); } // контур поверх
  drawFace(x, d, c, P);
}
// P: { face, armL:[a,e], armR:[a,e], legL:[ph,k], legR:[ph,k], lean, bob, sit, day, hat, hatC, coat, apron, shade, noLegs, prop }
export function person(x, id, px, py, sc = 1, P = {}) {
  const d = id === 'CRED' ? { hair: P.hair || 'part', body: 'cred', w: 74 } : D[id];
  x.save(); x.translate(px, py + (P.bob || 0)); x.scale(sc * (P.flip ? -1 : 1), sc); x.rotate(P.lean || 0);
  const small = d.small ? 0.72 : 1, LL = 92 * small, top = -LL - 102 * small, hipY = -LL;
  if (!P.noShadow) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.beginPath(); x.ellipse(0, 2, 46, 9, 0, 0, 7); x.fill(); }
  if (!d.skirt) {
    const lL = P.legL || [0.06, 0], lR = P.legR || [-0.06, 0];
    if (P.sit) { leg(x, -14, hipY + 4, 1.45, 1.4, LL); leg(x, 14, hipY + 4, 1.35, 1.5, LL); }
    else { leg(x, -14, hipY, lL[0], lL[1], LL); leg(x, 14, hipY, lR[0], lR[1], LL); }
  }
  x.save(); if (small < 1) x.scale(small, small);
  const t2 = small < 1 ? top / small : top, b2 = small < 1 ? (d.skirt ? 0 : hipY / small) : (d.skirt ? 0 : hipY + 6);
  if (d.hair === 'long' || d.hair === 'blond') drawHairBack(x, d, [0, t2 - R + 10], P);
  drawBody(x, d, t2, b2, P);
  const aL = P.armL || [0.22, -0.1], aR = P.armR || [0.22, -0.1];
  const hl = arm(x, -d.w * 0.36, t2 + 16, -1, aL[0], aL[1]), hr = arm(x, d.w * 0.36, t2 + 16, 1, aR[0], aR[1]);
  if (P.prop) { const f = typeof P.prop === 'string' ? (globalThis.PROPS || {})[P.prop] : P.prop; if (f) f(x, hl, hr, P); }
  head(x, id, 0, t2 - R + 10, { ...P, _hb: 1 });
  x.restore(); x.restore();
}
export function shovel(x, hx, hy, ang, len = 190, sc = 1) { // черенок от руки вниз под углом ang
  x.save(); x.translate(hx, hy); x.rotate(ang); x.scale(sc, sc);
  x.fillStyle = '#C89A4A'; x.fillRect(-4, -60, 8, len); ol(x, 3); x.strokeRect(-4, -60, 8, len);
  x.fillStyle = '#C89A4A'; x.beginPath(); x.ellipse(0, -64, 12, 6, 0, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#A9ADB8'; x.beginPath(); x.moveTo(-20, len - 64); x.lineTo(20, len - 64); x.lineTo(18, len - 20); x.quadraticCurveTo(0, len + 4, -18, len - 20); x.closePath(); x.fill(); ol(x, 3.5); x.stroke();
  x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(-14, len - 58, 6, 30); x.restore();
}
