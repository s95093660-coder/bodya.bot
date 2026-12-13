// «Колокольчик на могиле»: 2D-фильм на canvas. frame(t) → JPEG dataURL.
import { person, head, shovel, ol, dot, INK } from './chars.js';
const W = 720, H = 1280, PI = Math.PI;
const cv = document.getElementById('c'); cv.width = 1080; cv.height = 1920; const X = cv.getContext('2d');
const TL = window.TIMELINE;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const io = (t, a, b) => ease(clamp((t - a) / (b - a)));
function rng(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
// ---------- зерно ----------
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640), r = rng(7); for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
// бумажная фактура для фонов
const PAPER = document.createElement('canvas'); PAPER.width = 720; PAPER.height = 1280; { const g = PAPER.getContext('2d'), r = rng(31); g.fillStyle = '#808080'; g.fillRect(0, 0, 720, 1280); for (let i = 0; i < 9000; i++) { const v = 128 + (r() - 0.5) * 60 | 0; g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.fillRect(r() * 720, r() * 1280, 1 + r() * 18, 1 + r() * 3); } }
function texture(x, a = 0.16) { x.save(); x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.globalCompositeOperation = 'overlay'; x.globalAlpha = a; x.drawImage(PAPER, 0, 0); x.restore(); }
// ---------- общие элементы ----------
function grad(x, y0, y1, stops) { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, c]) => g.addColorStop(k, c)); return g; }
function sky(x, stops, y0 = 0, y1 = H) { x.fillStyle = grad(x, y0, y1, stops); x.fillRect(-400, -400, W + 800, H + 800); }
function glow(x, gx, gy, r, c, a = 1) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(gx - r, gy - r, 2 * r, 2 * r); x.restore(); }
function poly(x, pts, fill, w = 3.5, stroke = INK) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (w) { ol(x, w); x.strokeStyle = stroke; x.stroke(); } }
function rect(x, a, b, w, h, fill, lw = 3.5) { x.fillStyle = fill; x.fillRect(a, b, w, h); if (lw) { ol(x, lw); x.strokeRect(a, b, w, h); } }
function shade(c, k) { const n = parseInt(c.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255); return `rgb(${f(r)},${f(g)},${f(b)})`; }
// дом с вагонкой: X,Y — левый нижний угол
function house(x, hx, hy, w, h, col, o = {}) {
  const roofH = o.roofH ?? w * 0.45, trim = o.trim || '#F2EEE6';
  rect(x, hx, hy - h, w, h, col, 3);
  x.save(); x.beginPath(); x.rect(hx, hy - h, w, h); x.clip(); ol(x, 1.2); x.strokeStyle = shade(col, -0.3); for (let j = hy - h + 8; j < hy; j += 9) { x.beginPath(); x.moveTo(hx, j); x.lineTo(hx + w, j); x.stroke(); }
  if (o.dark) { x.fillStyle = `rgba(10,10,40,${o.dark})`; x.fillRect(hx, hy - h, w, h); } x.restore();
  poly(x, [[hx - 10, hy - h], [hx + w / 2, hy - h - roofH], [hx + w + 10, hy - h]], o.roof || shade(col, -0.35), 3);
  if (o.snow) poly(x, [[hx - 12, hy - h], [hx + w / 2, hy - h - roofH - 4], [hx + w + 12, hy - h], [hx + w - 4, hy - h + 6], [hx + w / 2, hy - h - roofH + 12], [hx + 4, hy - h + 6]], '#EAF0FF', 2.5);
  const wins = o.wins || [[0.3, 0.45], [0.7, 0.45]];
  wins.forEach(([u, v], i) => { const ww = w * 0.18, wh = w * 0.24, wx = hx + w * u - ww / 2, wy = hy - h * v - wh / 2, lit = o.lit === true || (Array.isArray(o.lit) && o.lit[i]);
    rect(x, wx - 3, wy - 3, ww + 6, wh + 6, trim, 2.5); rect(x, wx, wy, ww, wh, lit ? '#FFCC7A' : (o.winC || '#1E2A5A'), 2); ol(x, 2); x.beginPath(); x.moveTo(wx + ww / 2, wy); x.lineTo(wx + ww / 2, wy + wh); x.moveTo(wx, wy + wh / 2); x.lineTo(wx + ww, wy + wh / 2); x.stroke();
    if (lit && o.glow !== false) glow(x, wx + ww / 2, wy + wh / 2, ww * 2.2, 'rgba(255,190,90,0.55)'); });
  if (o.gableWin) { const gx = hx + w / 2, gy = hy - h - roofH * 0.42; x.fillStyle = trim; x.beginPath(); x.arc(gx, gy, 11, PI, 0); x.lineTo(gx + 11, gy + 14); x.lineTo(gx - 11, gy + 14); x.closePath(); x.fill(); ol(x, 2); x.stroke(); }
  if (o.door) { const dw = w * 0.16, dx = hx + w * o.door - dw / 2; rect(x, dx, hy - w * 0.32, dw, w * 0.32, o.doorC || shade(col, -0.45), 2.5); dot(x, dx + dw * 0.8, hy - w * 0.16, 2, '#E8C060'); }
}
function fence(x, x0, x1, y, h, col = '#F2EEE6', step = 14) {
  rect(x, x0, y - h * 0.75, x1 - x0, 5, col, 1.5); rect(x, x0, y - h * 0.3, x1 - x0, 5, col, 1.5);
  for (let px = x0; px < x1; px += step) poly(x, [[px, y], [px, y - h + 6], [px + step * 0.3, y - h], [px + step * 0.6, y - h + 6], [px + step * 0.6, y]], col, 1.5);
}
function pine(x, px, py, s, col = '#1F4A3A', snow = false) {
  for (let i = 0; i < 3; i++) { const yy = py - i * s * 0.5, ww = s * (0.55 - i * 0.13); poly(x, [[px - ww, yy], [px, yy - s * 0.75], [px + ww, yy]], col, 2); if (snow) poly(x, [[px - ww * 0.5, yy - s * 0.35], [px, yy - s * 0.75], [px + ww * 0.5, yy - s * 0.35], [px, yy - s * 0.45]], '#EAF0FF', 0); }
  rect(x, px - s * 0.05, py, s * 0.1, s * 0.15, '#4A2E22', 1.5);
}
// колокольный столбик: X,Y — основание столба
function bellPost(x, bx, by, s = 1, o = {}) {
  x.save(); x.translate(bx, by); x.scale(s, s);
  const wood = '#8A5A3A', woodD = '#5A3626';
  rect(x, -14, -330, 28, 330, wood, 3.5); x.fillStyle = woodD; x.fillRect(4, -330, 10, 330); ol(x, 1.2); x.strokeStyle = woodD; for (let j = -320; j < 0; j += 37) { x.beginPath(); x.moveTo(-10, j); x.quadraticCurveTo(-4, j + 14, -9, j + 26); x.stroke(); }
  rect(x, -14, -300, 120, 20, wood, 3); x.fillStyle = woodD; x.fillRect(-14, -286, 120, 6); // кронштейн
  poly(x, [[-50, -330], [40, -385], [150, -340], [150, -326], [40, -371], [-50, -316]], '#7A4E3A', 3); // крыша
  ol(x, 1.2); x.strokeStyle = '#4A2E22'; for (let i = 0; i < 8; i++) { const u = i / 8; x.beginPath(); x.moveTo(lerp(-50, 40, u), lerp(-330, -385, u)); x.lineTo(lerp(-50, 40, u) + 12, lerp(-330, -385, u) + 14); x.stroke(); }
  if (o.snow) poly(x, [[-54, -332], [40, -390], [154, -342], [150, -334], [40, -380], [-50, -325]], '#F2F6FF', 2.5);
  // колокол
  const sw = o.swing || 0; x.save(); x.translate(80, -280); x.rotate(sw);
  const g = x.createLinearGradient(-36, 0, 36, 0); g.addColorStop(0, '#8C5A18'); g.addColorStop(0.35, '#F7D57A'); g.addColorStop(0.6, '#D9A53A'); g.addColorStop(1, '#8C5A18');
  x.beginPath(); x.moveTo(-10, 0); x.lineTo(10, 0); x.bezierCurveTo(26, 4, 24, 40, 30, 58); x.quadraticCurveTo(40, 66, 44, 72); x.lineTo(-44, 72); x.quadraticCurveTo(-40, 66, -30, 58); x.bezierCurveTo(-24, 40, -26, 4, -10, 0); x.closePath(); x.fillStyle = g; x.fill(); ol(x, 3.5); x.stroke();
  dot(x, -sw * 60, 74, 7, '#6A4410'); x.restore();
  if (o.glint) glow(x, 70, -250, 60, 'rgba(255,230,160,0.5)', o.glint);
  // верёвка
  x.save(); ol(x, 4.5); x.setLineDash([7, 7]); x.strokeStyle = '#D8333A'; x.beginPath(); x.moveTo(80 + sw * 40, -220); x.quadraticCurveTo(40, -120, 22, 0); x.stroke(); x.lineDashOffset = 7; x.strokeStyle = '#F4EDE8'; x.stroke(); x.restore();
  if (o.plaque !== false) { rect(x, -30, -150, 60, 34, '#E8D6B0', 2.5); x.fillStyle = INK; x.font = '700 11px Georgia, serif'; x.textAlign = 'center'; x.fillText('S. HOLT', 0, -136); x.font = '9px Georgia, serif'; x.fillText('1849 – 1894', 0, -123); }
  x.restore();
}
function snowfall(x, t, n = 90, sp = 60, seed = 3, a = 0.9) {
  const r = rng(seed); x.fillStyle = `rgba(255,255,255,${a})`;
  for (let i = 0; i < n; i++) { const x0 = r() * W, y0 = r() * H, z = 0.4 + r() * 1.2, yy = (y0 + t * sp * z) % (H + 20) - 10, xx = x0 + Math.sin(t * 1.3 + i) * 12 * z; x.beginPath(); x.arc(xx, yy, 1.2 * z + 0.6, 0, 7); x.fill(); }
}
function streaks(x, t, a = 0.18) { x.save(); x.globalCompositeOperation = 'screen'; for (let i = 0; i < 3; i++) { const p = ((t * 0.22 + i * 0.37) % 1.4) - 0.2; x.globalAlpha = a * Math.sin(clamp(p, 0, 1) * PI); x.fillStyle = '#CFE0FF'; x.beginPath(); x.moveTo(-200 + p * 1100, 0); x.lineTo(-120 + p * 1100, 0); x.lineTo(-520 + p * 1100, H); x.lineTo(-600 + p * 1100, H); x.fill(); } x.restore(); }
function coffinBox(x, cx, cy, w, h, ang = 0, lining = '#B9A6D8') { // открытый гроб (вид сверху), шестигранник
  x.save(); x.translate(cx, cy); x.rotate(ang);
  const hex = (k) => [[-w * 0.32 * k, -h / 2 * k], [w * 0.32 * k, -h / 2 * k], [w / 2 * k, -h * 0.25 * k], [w * 0.4 * k, h / 2 * k], [-w * 0.4 * k, h / 2 * k], [-w / 2 * k, -h * 0.25 * k]];
  poly(x, hex(1), '#E8C88A', 4); poly(x, hex(0.86), lining, 2.5);
  x.save(); x.beginPath(); const p = hex(0.86); x.moveTo(p[0][0], p[0][1]); p.forEach(q => x.lineTo(q[0], q[1])); x.clip(); ol(x, 1.2); x.strokeStyle = 'rgba(80,60,120,0.35)'; for (let i = -10; i < 10; i++) { x.beginPath(); x.moveTo(i * 24, -h); x.lineTo(i * 24 + h, h); x.moveTo(i * 24 + h, -h); x.lineTo(i * 24, h); x.stroke(); } x.restore();
  x.restore();
}
function rope(x, pts, w = 4) { x.save(); ol(x, w); x.setLineDash([6, 6]); x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) x.lineTo(p[0], p[1]); x.strokeStyle = '#D8333A'; x.stroke(); x.lineDashOffset = 6; x.strokeStyle = '#F4EDE8'; x.stroke(); x.restore(); }
function wallpaper(x, x0, y0, w, h, base, dotc, seed = 5) { rect(x, x0, y0, w, h, base, 0); for (let j = 0; j < h; j += 46) for (let i = (j / 46 % 2) * 30; i < w; i += 60) { const px = x0 + i, py = y0 + j; dot(x, px, py, 4.5, dotc); x.fillStyle = 'rgba(120,170,120,0.6)'; x.fillRect(px - 1, py + 4, 2, 10); } }
function rug(x, cx, cy, rx, ry, cols) { cols.forEach((c, i) => { const k = 1 - i / cols.length; x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, rx * k, ry * k, 0, 0, 7); x.fill(); }); ol(x, 2.5); x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); x.stroke(); }
function rocking(x, cx, cy, s = 1, rk = 0) { // кресло-качалка сбоку, cx,cy — точка касания полозьев
  x.save(); x.translate(cx, cy); x.rotate(rk); x.scale(s, s); const wd = '#4A2A1E';
  ol(x, 7); x.strokeStyle = INK; x.beginPath(); x.arc(0, -260, 270, PI * 0.38, PI * 0.62); x.stroke(); ol(x, 4); x.strokeStyle = wd; x.beginPath(); x.arc(0, -260, 270, PI * 0.38, PI * 0.62); x.stroke();
  [[-60, -8, -60, -110], [60, -8, 60, -110]].forEach(([a, b, c, d]) => { ol(x, 8); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); ol(x, 4); x.strokeStyle = wd; x.stroke(); });
  rect(x, -80, -120, 160, 16, wd, 3); rect(x, 50, -300, 20, 190, wd, 3); for (let i = 0; i < 4; i++) rect(x, 70 - 10, -280 + i * 40, 8, 30, '#3A1E16', 0);
  x.restore();
}
// ---------- сцены ----------
function cam(x, fx, fy, z, dx = 0, dy = 0) { x.translate(fx + dx, fy + dy); x.scale(z, z); x.translate(-fx, -fy); }
const S = [];
function scene(a, b, f) { S.push({ a, b, f }); }
// 01 Закатная ферма: рукопожатие у могилы
scene(0, 1.0, (x, t, d) => {
  cam(x, 360, 760, lerp(1.0, 1.1, t / d));
  sky(x, [[0, '#A07AF4'], [0.45, '#E9A2D0'], [0.62, '#FDB7BD']], 0, 560);
  x.fillStyle = '#3A3A78'; x.beginPath(); x.moveTo(-50, 560); for (let i = 0; i <= 40; i++) x.lineTo(i * 20 - 30, 540 - (i * 37 % 13) - Math.sin(i) * 6); x.lineTo(800, 580); x.fill();
  x.fillStyle = grad(x, 540, 1300, [[0, '#D8B04A'], [1, '#7D5A1A']]); x.fillRect(-100, 560, 920, 800);
  house(x, 250, 580, 180, 120, '#7FA89A', { roofH: 100, wins: [[0.5, 0.5]], winC: '#3A4A6A', gableWin: 1, roof: '#5E8478' });
  fence(x, -20, 250, 600, 60, '#8A7462', 12); fence(x, 430, 760, 600, 60, '#8A7462', 12);
  rect(x, 95, 560, 40, 46, '#7A5A3A', 2.5); poly(x, [[85, 562], [115, 540], [145, 562]], '#5A3A2A', 2.5); // колодец
  // разрытая земля и табличка-столбик
  poly(x, [[-40, 900], [120, 860], [180, 980], [40, 1100], [-40, 1080]], '#7A3A16', 3); poly(x, [[0, 940], [110, 910], [140, 980], [40, 1050]], '#5A2410', 2);
  rect(x, 64, 760, 8, 100, '#6A4A32', 2); rect(x, 40, 770, 56, 26, '#C8A878', 2);
  const r = rng(4); for (let i = 0; i < 120; i++) { x.strokeStyle = `rgba(90,60,10,${0.3 + r() * 0.4})`; x.lineWidth = 1.5; const px = r() * 720, py = 620 + r() * 650; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3, py - 10); x.stroke(); }
  const sh = Math.sin(t * 18) * 3;
  person(x, 'HOLT', 270, 1080, 1.7, { face: { eyes: 'half', mouth: 'grin', brow: 0.4, blush: 1 }, armR: [1.3, 0.05 + sh * 0.02] });
  person(x, 'HAT', 470, 1090, 1.7, { face: { eyes: 'half', mouth: 'line', brow: -0.2 }, match: 1, flip: 1, armR: [1.3, 0.05 - sh * 0.02] });
  glow(x, 360, 300, 500, 'rgba(255,170,150,0.25)');
});
// 02 Сверху в могилу: Холт в гробу подмигивает
scene(1.0, 2.75, (x, t, d) => {
  cam(x, 360, 640, lerp(1.12, 1.0, ease(t / d)));
  x.fillStyle = '#A24516'; x.fillRect(-100, -100, 920, 1480);
  const r = rng(9); for (let i = 0; i < 160; i++) { dot(x, r() * 720, r() * 1280, 2 + r() * 5, r() > 0.5 ? '#C86A2A' : '#7A2E0E'); }
  poly(x, [[40, 0], [680, 0], [620, 1280], [100, 1280]], '#B85A22', 0); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(-100, -100, 200, 1500);
  // крышка прислонена
  x.save(); x.translate(110, 640); x.rotate(-0.08); poly(x, [[-60, -420], [40, -420], [70, -300], [50, 380], [-60, 380], [-80, -300]], '#E8C88A', 4); poly(x, [[-45, -395], [28, -395], [52, -290], [36, 355], [-45, 355], [-62, -290]], '#C9B8E0', 2); x.restore();
  coffinBox(x, 420, 700, 420, 1040, 0.05);
  const wk = t > 0.7 ? 'wink' : 'half';
  x.save(); x.translate(430, 700); x.rotate(0.05);
  person(x, 'HOLT', 0, 330, 2.0, { face: { eyes: wk, mouth: 'grin', brow: 0.5, blush: 1 }, armL: [0.45, -2.2], armR: [0.45, -2.2], noShadow: 1 });
  x.restore();
  rope(x, [[440, 540], [470, 300], [480, -40]], 5);
  glow(x, 400, 300, 600, 'rgba(255,190,120,0.25)');
});
// 03 Крупно колокольный столбик на закате
scene(2.75, 4.7, (x, t, d) => {
  cam(x, 420, 500, lerp(1.0, 1.15, ease(t / d)), 0, -t * 10);
  sky(x, [[0, '#9A7AE8'], [0.5, '#F0A8C8'], [1, '#FDC6A8']], 0, 700);
  x.fillStyle = grad(x, 600, 1300, [[0, '#D4AA3A'], [1, '#8A5A18']]); x.fillRect(-100, 620, 920, 800);
  fence(x, 450, 820, 640, 70, '#9A8A9A', 14);
  const r = rng(12); for (let i = 0; i < 200; i++) { x.strokeStyle = `rgba(110,70,10,${0.3 + r() * 0.5})`; x.lineWidth = 2; const px = r() * 720, py = 640 + r() * 640; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 4, py - 14); x.moveTo(px, py); x.lineTo(px + 5, py - 12); x.stroke(); }
  bellPost(x, 200, 1200, 2.3, { swing: Math.sin(t * 2) * 0.03, glint: 0.6 });
});
// 04 Разрез земли: ряды столбиков, гроб под землёй, сосед в окне
scene(4.7, 9.1, (x, t, d) => {
  const k = ease(clamp(t / d)); cam(x, 360, 640, lerp(1.0, 1.08, k), 0, lerp(80, -80, k));
  rect(x, -100, -200, 920, 1700, '#1F4A4E', 0); // стена-рама
  rect(x, 40, -80, 640, 520, '#2A3A6A', 4); sky(x, [[0, '#4A3A8A'], [0.6, '#C890C8'], [1, '#F6B49A']], -80, 440); x.save(); x.beginPath(); x.rect(40, -80, 640, 520); x.clip();
  sky(x, [[0, '#4A3A8A'], [0.6, '#C890C8'], [1, '#F6B49A']], -80, 440);
  // сосед выглядывает в окно (за рамой, сверху)
  const peek = io(t, 0.5, 1.4); person(x, 'NEIGH', 470, 580 + (1 - peek) * 220, 1.6, { face: { eyes: 'wide', mouth: 'o', brow: 0.6 }, noShadow: 1, armL: [2.6, 0.2], armR: [2.6, 0.2] });
  x.restore(); ol(x, 6); x.strokeRect(40, -80, 640, 520); rect(x, 30, 430, 660, 16, '#173A3E', 3);
  // поверхность и слои
  for (const [px, s] of [[90, 0.55], [610, 0.55], [200, 0.42], [520, 0.42]]) bellPost(x, px, 520, s, { plaque: false });
  rect(x, -100, 500, 920, 30, '#5FA040', 3);
  x.fillStyle = '#5A3420'; x.fillRect(-100, 530, 920, 140); x.fillStyle = '#D9702A'; x.fillRect(-100, 670, 920, 220); x.fillStyle = '#5A6A9A'; x.fillRect(-100, 890, 920, 500);
  ol(x, 3); [530, 670, 890].forEach(y => { x.beginPath(); x.moveTo(-100, y); x.lineTo(820, y); x.stroke(); });
  const r = rng(15); for (let i = 0; i < 70; i++) dot(x, r() * 720, 680 + r() * 200, 2 + r() * 4, r() > 0.5 ? '#F0C8A0' : '#B0B0B8'); ol(x, 1.5); x.strokeStyle = '#3A4A7A'; for (let i = 0; i < 9; i++) { x.beginPath(); const sx = r() * 720; x.moveTo(sx, 900); x.lineTo(sx + 20, 960); x.lineTo(sx - 10, 1020); x.stroke(); }
  ol(x, 4); x.strokeStyle = '#E890A8'; x.beginPath(); x.moveTo(160, 590); x.bezierCurveTo(175, 575 + Math.sin(t * 4) * 6, 190, 600, 205, 585); x.stroke(); // червяк
  bellPost(x, 340, 520, 1.0, { swing: Math.sin(t * 3) * 0.04 });
  rect(x, 352, 520, 12, 320, '#C89A30', 2.5); // латунная трубка
  // гроб в разрезе
  rect(x, 150, 830, 430, 170, '#E8C88A', 4); rect(x, 166, 846, 398, 138, '#F4E2BC', 2);
  x.save(); x.translate(250, 915); x.rotate(-PI / 2); head(x, 'HOLT', 0, 0, { face: { eyes: 'closed', mouth: 'smirk' } }); x.restore();
  poly(x, [[300, 880], [540, 885], [550, 950], [300, 955]], '#1F1923', 3); rope(x, [[358, 840], [360, 905]], 4); dot(x, 360, 910, 7);
});
// 05 Ночь, снег: колокольчик звонит
scene(9.1, 11.3, (x, t, d) => {
  cam(x, 420, 520, lerp(1.0, 1.18, ease(t / d)), Math.sin(t * 40) * (t % 0.5 < 0.12 ? 2 : 0), 0);
  sky(x, [[0, '#05165E'], [0.7, '#1C3A9A'], [1, '#3A5AC0']], 0, 760);
  for (let i = 0; i < 40; i++) dot(x, (i * 137) % 720, (i * 89) % 600, 1.4, 'rgba(255,255,255,0.7)');
  house(x, 430, 760, 260, 180, '#4C93D6', { roofH: 120, wins: [[0.5, 0.55]], lit: false, winC: '#F2F2FF', snow: 1, roof: '#2A5A9A' });
  x.fillStyle = grad(x, 740, 1300, [[0, '#B8C8F8'], [1, '#5A7AE0']]); x.fillRect(-100, 750, 920, 700);
  fence(x, -20, 760, 790, 70, '#E8ECF8', 13);
  rect(x, 560, 800, 50, 60, '#9AA0B8', 2.5); x.fillStyle = '#9AA0B8'; x.beginPath(); x.arc(585, 800, 25, PI, 0); x.fill(); ol(x, 2.5); x.stroke();
  const sw = Math.sin(t * 16) * 0.32 * (0.6 + 0.4 * Math.sin(t * 3));
  bellPost(x, 170, 1220, 2.1, { swing: sw, snow: 1, glint: 0.4 });
  glow(x, 340, 640, 220, 'rgba(255,220,140,0.25)', 0.5 + 0.5 * Math.abs(Math.sin(t * 16)));
  snowfall(x, t, 120, 70, 5);
});
// 06 Мансарда: сосед просыпается и решает, что это ветер
scene(11.3, 13.3, (x, t, d) => {
  cam(x, 420, 720, lerp(1.0, 1.1, ease(t / d)));
  rect(x, -100, -100, 920, 1500, '#3A2228', 0);
  poly(x, [[-100, 500], [360, -40], [820, 500], [820, -200], [-100, -200]], '#2A161C', 0);
  ol(x, 1.5); x.strokeStyle = '#4A2C30'; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(360, -40); x.lineTo(-100 + i * 60, 1400); x.stroke(); }
  rect(x, 120, 380, 60, 70, '#C8A878', 3); dot(x, 150, 415, 18, '#5A4A4A');
  // кровать
  rect(x, 230, 560, 26, 520, '#6A3A2A', 3); dot(x, 243, 556, 14, '#6A3A2A');
  const up = io(t, 0.3, 0.8) * (1 - io(t, 1.4, 1.9));
  person(x, 'NEIGH', 470, 1010 - up * 40, 1.5, { face: { eyes: up > 0.5 ? 'dot' : 'sleepy', mouth: up > 0.5 ? 'o' : 'line', brow: 0.2 }, noShadow: 1, armL: [0.6, 0.5], armR: [0.6, 0.5] });
  // одеяло лоскутное
  const cols = ['#E07A2A', '#C8302A', '#4FA040', '#3A6AC0', '#8A4AA0', '#E8C040']; x.save(); x.beginPath(); x.rect(250, 860, 520, 400); x.clip(); for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { x.fillStyle = cols[(i * 3 + j * 5) % 6]; x.fillRect(250 + i * 60, 860 + j * 60, 60, 60); } x.restore(); ol(x, 4); x.strokeRect(250, 860, 520, 400);
  // тумбочка и свеча
  rect(x, 20, 860, 200, 420, '#4A2A20', 3); rect(x, 10, 850, 220, 18, '#5A3424', 3); rect(x, 100, 790, 22, 60, '#F2EAD8', 2.5); rect(x, 84, 842, 54, 10, '#C8A040', 2);
  const fl = 1 + Math.sin(t * 23) * 0.08; x.fillStyle = '#FFD080'; x.beginPath(); x.ellipse(111, 778, 6 * fl, 13 * fl, 0, 0, 7); x.fill(); glow(x, 111, 780, 260, 'rgba(255,170,80,0.55)');
  rect(x, 150, 810, 30, 40, 'rgba(200,230,255,0.6)', 2);
});
// 07 Улица ночью: на крыльцах зажигаются огни
scene(13.3, 14.6, (x, t, d) => {
  cam(x, 360, 700, lerp(1.0, 1.12, ease(t / d)));
  sky(x, [[0, '#05165E'], [1, '#2A4AA8']], 0, 640);
  x.fillStyle = '#C8D4F8'; x.beginPath(); x.moveTo(-100, 640); x.quadraticCurveTo(200, 520, 400, 600); x.quadraticCurveTo(600, 540, 820, 620); x.lineTo(820, 700); x.lineTo(-100, 700); x.fill();
  for (let i = 0; i < 9; i++) pine(x, 60 + i * 80, 620 - (i % 3) * 10, 50, '#1F3A4A', true);
  x.fillStyle = grad(x, 640, 1280, [[0, '#9AB0F0'], [1, '#5A7AE0']]); x.fillRect(-100, 640, 920, 700);
  const lit = k => t > 0.15 + k * 0.18;
  [[-60, 1000, 230, '#3A6AB0'], [60, 860, 150, '#C8A040'], [140, 760, 100, '#3A8A6A']].forEach(([hx, hy, w, c], i) => house(x, hx, hy, w, w * 0.75, c, { roofH: w * 0.4, snow: 1, lit: [lit(i), lit(i + 1)], door: 0.5 }));
  [[570, 1000, 230, '#C84A3A'], [500, 860, 150, '#4C93D6'], [470, 760, 100, '#7A5AA0']].forEach(([hx, hy, w, c], i) => house(x, hx, hy, w, w * 0.75, c, { roofH: w * 0.4, snow: 1, lit: [lit(i + 1), lit(i)], door: 0.5 }));
  house(x, 320, 690, 80, 70, '#8A6A9A', { roofH: 50, snow: 1, lit: true, wins: [[0.5, 0.5]] });
  ol(x, 2); x.strokeStyle = 'rgba(80,100,180,0.5)'; [[330, 700, 200, 1280], [390, 700, 520, 1280]].forEach(([a, b, c, e]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, e); x.stroke(); });
  snowfall(x, t, 110, 60, 8);
});
// 08 Крыльцо: «Иди, проверь!» — «Нет! Ты иди!»
scene(14.6, 19.0, (x, t, d, T) => {
  const close = T > 17.45; cam(x, close ? 260 : 360, close ? 560 : 700, close ? lerp(1.35, 1.45, (T - 17.45) / 1.5) : lerp(1.0, 1.08, t / 2.8));
  rect(x, -100, -100, 920, 1500, '#2E7A7A', 0); ol(x, 1.4); x.strokeStyle = '#1F5A5A'; for (let j = 0; j < 1400; j += 14) { x.beginPath(); x.moveTo(-100, j); x.lineTo(160, j); x.stroke(); }
  // проём на улицу
  x.save(); x.beginPath(); x.rect(160, 120, 640, 640); x.clip(); sky(x, [[0, '#0A1E6A'], [1, '#3A5AC0']], 120, 760);
  house(x, 300, 640, 180, 150, '#C84A3A', { roofH: 70, snow: 1, lit: true }); house(x, 520, 660, 220, 170, '#C8A040', { roofH: 80, snow: 1, lit: true });
  x.fillStyle = '#C8D4F8'; x.fillRect(160, 640, 640, 140); snowfall(x, t, 60, 50, 12); x.restore();
  rect(x, 150, 100, 26, 720, '#F2EEE6', 3); rect(x, 160, 90, 660, 30, '#F2EEE6', 3);
  for (let i = 0; i < 16; i++) rect(x, 190 + i * 38, 640, 10, 140, '#F2EEE6', 1.8); rect(x, 176, 630, 660, 14, '#F2EEE6', 2.5);
  // пол
  x.fillStyle = '#8A5A3A'; x.fillRect(-100, 780, 920, 600); ol(x, 1.5); x.strokeStyle = '#5A3A22'; for (let i = -10; i < 20; i++) { x.beginPath(); x.moveTo(360 + i * 30, 780); x.lineTo(360 + i * 110, 1400); x.stroke(); }
  // фонарь на стене
  rect(x, 70, 220, 40, 60, '#2A2A30', 2.5); rect(x, 78, 230, 24, 40, '#FFCC7A', 1.5); glow(x, 90, 250, 160, 'rgba(255,190,100,0.5)');
  person(x, 'KID', 420, 790, 1.05, { face: { eyes: 'dot', mouth: 'frown', brow: 0.5 } });
  const wTalk = T > 16.2 && T < 17.4, mTalk = T > 17.5 && T < 18.8, tk = Math.abs(Math.sin(T * 18));
  const push = io(T, 16.2, 16.6) * (1 - io(T, 17.6, 18.0));
  person(x, 'MUST', 200 - push * 12, 1180, 1.55, { face: { eyes: 'wide', mouth: mTalk ? 'talk' : 'line', brow: 0.7, sweat: 1, lx: 0.6 }, talk: tk, armR: [0.6, -0.8], armL: [mTalk ? 1.6 : 0.3, mTalk ? -0.6 : -0.1], lean: -push * 0.06,
    prop: (x, hl, hr) => shovel(x, hr[0], hr[1], -0.05, 120) });
  person(x, 'PORCH', 470, 1190, 1.45, { face: { eyes: 'half', mouth: wTalk ? 'talk' : 'frown', brow: -0.9, lx: -0.7 }, talk: tk, flip: 0, armL: [wTalk ? 1.5 + push * 0.3 : 0.5, wTalk ? -0.4 : 0.4], armR: [0.4, -0.3],
    prop: (x, hl, hr) => { rect(x, hr[0] - 16, hr[1] + 4, 32, 44, '#B33A2A', 2.5); rect(x, hr[0] - 10, hr[1] + 12, 20, 28, '#FFCC7A', 1.5); glow(x, hr[0], hr[1] + 26, 140, 'rgba(255,190,100,0.55)'); } });
});
// 09 Женщина тащит доктора на санях
scene(19.0, 21.4, (x, t, d) => {
  const px = lerp(-40, 120, t / d); cam(x, 360, 760, 1.05, -px * 0.6, 0);
  sky(x, [[0, '#05165E'], [1, '#2A4AA8']], 0, 640);
  for (let i = 0; i < 7; i++) house(x, -150 + i * 190, 700, 170, 140, ['#3A6AB0', '#C8A040', '#C84A3A', '#3A8A6A', '#7A5AA0', '#4C93D6', '#C8A040'][i], { roofH: 80, snow: 1, lit: [i % 2 == 0, true], door: 0.5 });
  x.fillStyle = grad(x, 700, 1280, [[0, '#B8C8F8'], [1, '#6A8AE8']]); x.fillRect(-300, 700, 1500, 700);
  ol(x, 2); x.strokeStyle = 'rgba(70,90,170,0.5)'; x.beginPath(); x.moveTo(-300, 1080); x.lineTo(1200, 1080); x.moveTo(-300, 1120); x.lineTo(1200, 1120); x.stroke();
  const wx = 470 + px, step = Math.sin(t * 9);
  // сани с доктором
  const sx = wx - 300; rect(x, sx - 10, 1080, 260, 18, '#8A5A3A', 3); ol(x, 4); x.beginPath(); x.moveTo(sx - 30, 1110); x.lineTo(sx + 250, 1110); x.quadraticCurveTo(sx + 280, 1110, sx + 270, 1085); x.stroke();
  x.save(); x.translate(sx + 90, 1075); x.rotate(1.35); person(x, 'DOC', 0, 0, 1.15, { face: { eyes: 'sleepy', mouth: 'o' }, noShadow: 1, armL: [0.3, 0], armR: [0.3, 0] }); x.restore();
  rect(x, sx - 10, 1040, 140, 40, '#E8E0F0', 2.5);
  rope(x, [[sx + 250, 1090], [wx - 40, 980]], 3);
  person(x, 'PORCH', wx, 1110, 1.2, { face: { eyes: 'half', mouth: 'frown', brow: -0.8 }, lean: 0.18, armL: [-0.6, -0.3], armR: [-0.5, -0.2], bob: Math.abs(step) * -6 });
  snowfall(x, t, 100, 55, 16);
});
// 10 Доктор со свидетельством о смерти
scene(21.4, 25.85, (x, t, d, T) => {
  cam(x, 380, 800, lerp(1.0, 1.15, ease(t / d)));
  rect(x, -100, -100, 920, 1000, '#9AA2D0', 0); ol(x, 1.3); x.strokeStyle = '#7A82B0'; for (let j = 0; j < 900; j += 14) { x.beginPath(); x.moveTo(-100, j); x.lineTo(820, j); x.stroke(); }
  rect(x, 60, 300, 160, 200, '#FFCC7A', 4); glow(x, 140, 400, 300, 'rgba(255,180,90,0.6)'); rect(x, 470, 280, 180, 420, '#FFD890', 4); glow(x, 560, 480, 340, 'rgba(255,180,90,0.5)');
  x.fillStyle = grad(x, 780, 1300, [[0, '#9AB0F0'], [1, '#4A68D0']]); x.fillRect(-100, 780, 920, 700);
  person(x, 'YEL', 110, 880, 1.15, { face: { eyes: 'wide', mouth: 'line', brow: 0.6 } });
  person(x, 'MUST', 620, 880, 1.1, { face: { eyes: 'wide', mouth: 'line', brow: 0.6, sweat: 1 } });
  [[120, 1120], [600, 1110], [450, 1200], [250, 1230]].forEach(([a, b], i) => { rect(x, a - 16, b - 40, 32, 40, '#E8A050', 2); glow(x, a, b - 20, 90, 'rgba(255,190,90,0.7)', 0.8 + 0.2 * Math.sin(T * 9 + i)); });
  const talk = T > 21.45 && T < 25.5, raise = io(t, 0.4, 1.2);
  person(x, 'DOC', 340, 1230, 1.7, { sit: 1, face: { eyes: 'closed', mouth: talk ? 'talk' : 'line', brow: 0.1 }, talk: Math.abs(Math.sin(T * 15)), armL: [0.4, 0.6], armR: [lerp(0.3, 2.4, raise), lerp(0.2, 0.4, raise)],
    prop: (x, hl, hr) => { if (raise < 0.1) return; x.save(); x.translate(hr[0] + 20, hr[1] - 10); x.rotate(0.1); rect(x, -10, -150, 130, 160, '#B58A55', 4); rect(x, 0, -140, 110, 140, '#F3E6C8', 1.5);
      x.fillStyle = INK; x.textAlign = 'center'; x.font = '700 13px Georgia, serif'; x.fillText('CERTIFICATE', 55, -116); x.font = '10px Georgia, serif'; x.fillText('OF DEATH', 55, -102); x.fillRect(15, -95, 80, 1); x.font = '700 15px Georgia, serif'; x.fillText('S. HOLT', 55, -70); x.font = '9px Georgia, serif'; x.fillText('Oct. 21, 1894', 55, -50); x.font = 'italic 12px Georgia, serif'; x.fillText('A. Hale', 55, -26); dot(x, 92, -16, 8, 'rgba(200,60,50,0.6)'); x.restore(); } });
  snowfall(x, t, 70, 45, 21);
});
// 11 Дом Холтов снаружи: окна тёмные
scene(25.85, 27.5, (x, t, d) => {
  cam(x, 360, 900, lerp(1.0, 1.25, ease(t / d)));
  sky(x, [[0, '#060E40'], [1, '#1C2A7A']], 0, 900);
  house(x, 90, 980, 540, 520, '#3A2E6A', { roofH: 260, wins: [[0.25, 0.75], [0.75, 0.75], [0.22, 0.3], [0.78, 0.3]], lit: false, winC: '#141A3A', gableWin: 1, door: 0.5, snow: 1, trim: '#C8C8E0' });
  rect(x, 290, 830, 140, 18, '#C8C8E0', 2.5); rect(x, 345, 880, 30, 24, '#F2EAD8', 1.5);
  x.fillStyle = grad(x, 960, 1300, [[0, '#8A9AD8'], [1, '#3A4AA0']]); x.fillRect(-100, 975, 920, 400);
  for (let i = 0; i < 3; i++) rect(x, 300 - i * 10, 985 + i * 26, 120 + i * 20, 26, '#C8D0F0', 2.5);
  snowfall(x, t, 90, 40, 25);
});
// интерьер ночью — общий фон
function interior(x, t, o = {}) {
  wallpaper(x, -100, -100, 920, 1000, '#54346F', '#C87898');
  x.fillStyle = 'rgba(10,0,30,0.35)'; x.fillRect(-100, -100, 920, 1000);
  rect(x, -100, 880, 920, 600, '#3A2232', 0); ol(x, 1.4); x.strokeStyle = '#26141E'; for (let i = -12; i < 24; i++) { x.beginPath(); x.moveTo(360 + i * 40, 880); x.lineTo(360 + i * 140, 1400); x.stroke(); }
  rect(x, -100, 870, 920, 14, '#2A1420', 2.5);
}
function windowNight(x, wx, wy, w, h, t) {
  rect(x, wx - 16, wy - 16, w + 32, h + 32, '#4A3A6A', 4);
  x.save(); x.beginPath(); x.rect(wx, wy, w, h); x.clip(); sky(x, [[0, '#2A3A9A'], [1, '#8AA0E8']], wy, wy + h); x.fillStyle = '#D8E4FF'; x.fillRect(wx, wy + h * 0.72, w, h); for (let i = 0; i < 5; i++) pine(x, wx + 20 + i * w / 4, wy + h * 0.74, 30, '#2A4A6A', true); snowfall(x, t, 40, 40, 33); x.restore();
  ol(x, 4); x.beginPath(); x.moveTo(wx + w / 2, wy); x.lineTo(wx + w / 2, wy + h); x.moveTo(wx, wy + h / 2); x.lineTo(wx + w, wy + h / 2); x.stroke();
  x.fillStyle = 'rgba(240,240,255,0.55)'; x.beginPath(); x.moveTo(wx - 10, wy - 10); x.quadraticCurveTo(wx + 30, wy + h * 0.5, wx - 4, wy + h + 10); x.lineTo(wx - 20, wy + h + 10); x.lineTo(wx - 20, wy - 10); x.fill(); x.beginPath(); x.moveTo(wx + w + 10, wy - 10); x.quadraticCurveTo(wx + w - 30, wy + h * 0.5, wx + w + 4, wy + h + 10); x.lineTo(wx + w + 20, wy + h + 10); x.lineTo(wx + w + 20, wy - 10); x.fill();
}
function moonBeam(x, a = 0.25) { x.save(); x.globalCompositeOperation = 'screen'; x.globalAlpha = a; x.fillStyle = grad(x, 0, 1280, [[0, '#BFD0FF'], [1, 'rgba(0,0,0,0)']]); x.beginPath(); x.moveTo(80, 200); x.lineTo(300, 200); x.lineTo(700, 1280); x.lineTo(380, 1280); x.fill(); x.restore(); }
// 12 Тёмная комната: лопата у двери
scene(27.5, 29.2, (x, t, d) => {
  cam(x, 420, 760, lerp(1.0, 1.15, ease(t / d)));
  interior(x, t); windowNight(x, 30, 250, 220, 380, t);
  rect(x, 320, 300, 230, 580, '#2A1A22', 4); rect(x, 360, 360, 150, 110, '#1A2A5A', 3); x.fillStyle = 'rgba(200,220,255,0.5)'; x.fillRect(360, 440, 150, 30); dot(x, 525, 620, 7, '#C8A040');
  rect(x, 575, 280, 12, 200, '#3A2A20', 2); dot(x, 581, 300, 30, '#141018'); rect(x, 555, 330, 52, 200, '#141018', 2); // вешалка с пальто
  shovel(x, 300, 560, 0.08, 330, 1.0);
  rug(x, 300, 1060, 300, 80, ['#2A3A8A', '#8A3A6A', '#3A7A8A', '#8A6A3A', '#5A3A8A']);
  moonBeam(x, 0.22);
});
// 13 Крупно жена в кресле-качалке
scene(29.2, 31.0, (x, t, d) => {
  cam(x, 360, 560, lerp(1.0, 1.12, ease(t / d)), 0, 0);
  interior(x, t); windowNight(x, 380, 80, 280, 360, t);
  const rk = Math.sin(t * 2.2) * 0.04; x.save(); x.translate(360, 1250); x.rotate(rk); x.translate(-360, -1250);
  rocking(x, 320, 1280, 2.4, 0);
  person(x, 'WIFE', 340, 1230, 2.6, { face: { eyes: 'half', mouth: 'smirk', brow: 0 }, noShadow: 1, armL: [0.5, 0.8], armR: [0.5, 0.8], shade: 'rgba(80,60,140,0.45)' });
  x.restore();
  streaks(x, t + 2, 0.22);
});
// 14 Колокольчик на стене и записка с кодом «• • • —»
scene(31.0, 34.6, (x, t, d, T) => {
  cam(x, 360, 640, lerp(1.0, 1.18, ease(t / d)));
  wallpaper(x, -100, -100, 920, 1500, '#8A9AD8', '#E890B0'); x.fillStyle = 'rgba(30,30,90,0.25)'; x.fillRect(-100, -100, 920, 1500);
  rect(x, 520, -100, 140, 1500, '#2A1A22', 4); for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) dot(x, 545 + i * 22, 260 + j * 90 + (i === 3 ? 0 : 0), i === 3 && j % 2 ? 0 : 5, '#F2F2FF');
  // ритм: три коротких и один длинный
  const lt = T - 31.25, hits = [0, 0.32, 0.64, 1.0]; let sw = 0; hits.forEach((h, i) => { const u = lt - h; if (u > 0) sw += Math.sin(u * 30) * Math.exp(-u * (i === 3 ? 2.2 : 9)) * (i === 3 ? 0.45 : 0.3); });
  rect(x, 250, 220, 10, 30, '#3A3A3A', 1.5);
  x.save(); x.translate(255, 250); x.rotate(sw); x.scale(1.5, 1.5); x.fillStyle = '#7A4A2A'; x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.bezierCurveTo(22, 4, 18, 34, 26, 48); x.lineTo(-26, 48); x.bezierCurveTo(-18, 34, -22, 4, -8, 0); x.fill(); ol(x, 3); x.stroke(); dot(x, -sw * 40, 50, 5, '#3A2010'); x.restore();
  rope(x, [[255 - sw * 60, 330], [250, 520], [260, 900]], 4);
  x.save(); x.translate(300, 560); x.rotate(-0.04); rect(x, 0, 0, 190, 130, '#F4EDE0', 2.5);
  const shown = clamp(Math.floor((T - 31.25) / 0.33) + 1, 0, 4); for (let i = 0; i < Math.min(3, shown); i++) dot(x, 30 + i * 26, 50, 9); if (shown >= 4) { x.fillStyle = INK; x.fillRect(108, 45, 56, 10); }
  x.fillStyle = '#C8302A'; x.beginPath(); x.moveTo(40, 100); x.bezierCurveTo(30, 88, 50, 82, 52, 94); x.bezierCurveTo(54, 82, 74, 88, 64, 100); x.lineTo(52, 112); x.fill(); x.restore();
  glow(x, 120, 300, 420, 'rgba(200,220,255,0.35)');
});
// 15 Жена: «Подождите! Условный?» — она знающе ухмыляется
scene(34.6, 36.6, (x, t, d) => {
  cam(x, 360, 700, lerp(1.2, 1.32, ease(t / d)));
  interior(x, t); windowNight(x, 400, 120, 260, 340, t);
  person(x, 'WIFE', 340, 1230, 2.6, { face: { eyes: t > 0.9 ? 'half' : 'dot', mouth: 'smirk', brow: t > 0.9 ? -0.3 : 0, lx: t > 0.9 ? 0.5 : 0 }, noShadow: 1, armL: [0.5, 0.8], armR: [0.5, 0.8], shade: 'rgba(80,60,140,0.45)' });
  streaks(x, t, 0.25);
});
// 16 Флэшбэк днём: Холт сидит в гробу и скалится
scene(36.6, 38.7, (x, t, d) => {
  cam(x, 360, 720, lerp(1.0, 1.1, ease(t / d)));
  rect(x, -100, -100, 920, 1000, '#CFE6D8', 0); for (let j = 0; j < 900; j += 30) for (let i = 0; i < 820; i += 30) dot(x, i - 100 + (j / 30 % 2) * 15, j - 100, 2, '#9AC8B0');
  rect(x, 180, 150, 300, 340, '#5A5A6A', 4); x.save(); x.beginPath(); x.rect(196, 166, 268, 308); x.clip(); sky(x, [[0, '#7AC0F0'], [1, '#CFEAF8']], 166, 474); x.fillStyle = '#5FB840'; x.fillRect(196, 380, 268, 100); pine(x, 250, 390, 60, '#2A7A3A'); pine(x, 400, 395, 50, '#2A7A3A'); x.restore();
  ol(x, 4); x.beginPath(); x.moveTo(330, 166); x.lineTo(330, 474); x.moveTo(196, 320); x.lineTo(464, 320); x.stroke();
  rect(x, 560, 200, 90, 130, '#F2EEE6', 2.5); x.fillStyle = INK; x.font = '700 13px Georgia'; x.textAlign = 'center'; x.fillText('OCTOBER', 605, 222); for (let i = 0; i < 4; i++) x.fillRect(575, 240 + i * 20, 60, 2);
  rect(x, -100, 880, 920, 600, '#B8865A', 0); ol(x, 1.4); x.strokeStyle = '#8A5A3A'; for (let i = -12; i < 24; i++) { x.beginPath(); x.moveTo(360 + i * 40, 880); x.lineTo(360 + i * 140, 1400); x.stroke(); }
  rug(x, 360, 1120, 330, 110, ['#C8302A', '#E8A030', '#F0E040', '#4FB040', '#3A8AD0', '#8A4AC0', '#F2F2F2', '#E87AA0']);
  // козлы и гроб
  [[200, 1000], [520, 1000]].forEach(([a, b]) => { ol(x, 7); x.beginPath(); x.moveTo(a - 40, b + 120); x.lineTo(a, b); x.lineTo(a + 40, b + 120); x.stroke(); });
  person(x, 'HOLT', 360, 1040, 1.6, { face: { eyes: 'half', mouth: 'grin', brow: 0.5, blush: 1 }, armL: [0.4, 0.3], armR: [lerp(1.6, 2.2, 0.5 + 0.5 * Math.sin(t * 14)), -0.4], noShadow: 1,
    prop: (x, hl, hr) => { x.save(); x.translate(hr[0], hr[1] - 6); x.rotate(Math.sin(t * 14) * 0.4); x.fillStyle = '#D9A53A'; x.beginPath(); x.moveTo(-5, 0); x.lineTo(5, 0); x.lineTo(14, 26); x.lineTo(-14, 26); x.closePath(); x.fill(); ol(x, 2.5); x.stroke(); x.restore(); } });
  poly(x, [[110, 900], [610, 900], [600, 1010], [120, 1010]], '#C8A060', 4); x.fillStyle = '#A07A40'; x.fillRect(120, 960, 480, 50); rect(x, 260, 950, 200, 14, '#5A3A22', 2);
});
// 17 Очередь кредиторов
scene(38.7, 40.3, (x, t, d) => {
  cam(x, 360, 640, 1.05, -t * 40, 0);
  sky(x, [[0, '#4A9AF0'], [1, '#B8E0F8']], 0, 420); [[120, 140], [520, 100]].forEach(([a, b]) => { x.fillStyle = '#fff'; [0, 40, 80].forEach(o => { x.beginPath(); x.arc(a + o, b + (o === 40 ? -16 : 0), 36, 0, 7); x.fill(); }); });
  x.fillStyle = '#4FB83A'; x.fillRect(-200, 400, 1200, 1000);
  for (let i = 0; i < 8; i++) pine(x, -60 + i * 120, 420, 90, '#2A7A3A');
  house(x, 560, 520, 200, 160, '#C8A040', { roofH: 90, door: 0.5 });
  poly(x, [[420, 430], [500, 430], [300, 1300], [60, 1300]], '#D8C8A8', 2.5);
  fence(x, -200, 1000, 470, 40, '#F2F2F2', 10);
  const cols = ['#5A5A6A', '#8A5A3A', '#E8A0B8', '#B9A6D8', '#3A3A48', '#7A8A5A', '#A04A3A', '#4A6A9A'], hats = ['top', 'bowler', 'bonnet', 'cap', 'bowler', 'top', 'cap', 'bonnet'];
  for (let i = 11; i >= 0; i--) { const k = i / 11, px = lerp(430, 120, k), py = lerp(520, 1180, k), s = lerp(0.42, 1.3, k), j = (i * 7) % 8;
    person(x, 'CRED', px + Math.sin(t * 6 + i) * 3, py, s, { hat: hats[j], hatC: j % 2 ? '#2B2B30' : '#6A4A2E', coat: cols[j], apron: j === 2, face: { eyes: i % 3 ? 'half' : 'dot', mouth: 'frown', brow: -0.7 }, armR: [1.3, 0.3],
      prop: (x, hl, hr) => { rect(x, hr[0] - 8, hr[1] - 26, 22, 28, '#F4EDE0', 1.8); } }); }
  x.save(); x.translate(560, 1000); x.scale(1.2, 1.2); for (let i = 0; i < 3; i++) { x.save(); x.translate(i * 22, 0); ol(x, 3); x.strokeStyle = '#3A6A2A'; x.beginPath(); x.moveTo(0, 200); x.lineTo(0, -60); x.stroke(); dot(x, 0, -60, 22, '#F0C020'); dot(x, 0, -60, 9, '#5A3A1A'); x.restore(); } x.restore();
});
// 18 Холт со свидетельством о собственной смерти
scene(40.3, 41.8, (x, t, d) => {
  cam(x, 360, 700, lerp(1.0, 1.08, ease(t / d)));
  rect(x, -100, -100, 920, 1500, '#E8E0D0', 0); glow(x, 360, 500, 600, 'rgba(255,240,200,0.4)');
  person(x, 'HOLT', 360, 1520, 3.4, { face: { eyes: 'closed', mouth: 'grin', brow: 0.4, blush: 1 }, armL: [2.0, 0.6], armR: [2.0, 0.6], noShadow: 1 });
  x.save(); x.translate(360, 1110); x.rotate(-0.02); rect(x, -170, -210, 340, 400, '#B58A55', 5); rect(x, -150, -190, 300, 360, '#F3E6C8', 2); rect(x, -40, -240, 80, 36, '#D9A53A', 3);
  x.fillStyle = INK; x.textAlign = 'center'; x.font = '700 30px Georgia, serif'; x.fillText('CERTIFICATE', 0, -130); x.font = '22px Georgia, serif'; x.fillText('OF DEATH', 0, -100); x.fillRect(-110, -86, 220, 2);
  x.font = '700 34px Georgia, serif'; x.fillText('S. Holt', 0, -30); x.font = '22px Georgia, serif'; x.fillText('Oct. 21, 1894', 0, 20); x.font = 'italic 32px Georgia, serif'; x.fillText('A. Hale', 0, 80); x.fillRect(-90, 90, 180, 1.5); x.font = '14px Georgia, serif'; x.fillText('A. Hale, M.D. Coroner', 0, 110);
  dot(x, 110, 135, 24, 'rgba(200,70,60,0.55)'); x.restore();
});
// огород днём — общий фон
function garden(x) {
  sky(x, [[0, '#4A9AF0'], [1, '#CFEAF8']], 0, 500); [[160, 120], [560, 200]].forEach(([a, b]) => { x.fillStyle = '#fff'; [0, 50, 100].forEach(o => { x.beginPath(); x.arc(a + o, b + (o === 50 ? -20 : 0), 44, 0, 7); x.fill(); }); });
  house(x, 380, 560, 300, 280, '#7A3E8A', { roofH: 120, wins: [[0.25, 0.65], [0.75, 0.65], [0.75, 0.2]], winC: '#E8F0FF', door: 0.3, trim: '#F2EEE6' });
  x.fillStyle = '#4FB83A'; x.fillRect(-200, 540, 1200, 900); fence(x, -200, 380, 580, 60, '#F2F2F2', 12);
  rect(x, 120, 420, 10, 170, '#8A5A3A', 2); poly(x, [[60, 430], [180, 430], [196, 450], [180, 470], [60, 470]], '#C8A060', 2.5); x.fillStyle = INK; x.font = '700 22px Georgia'; x.textAlign = 'center'; x.fillText('WEST', 122, 459);
}
function bed(x, k = 0) { poly(x, [[150, 700], [560, 700], [720, 1300], [-20, 1300]], '#8A4412', 4); const r = rng(40); for (let i = 0; i < 60; i++) dot(x, lerp(160, 560, r()) + (r() - 0.5) * 200 * r(), 720 + r() * 560, 4 + r() * 8, r() > 0.5 ? '#A85A22' : '#6A3008');
  [[200, 690], [520, 690], [600, 760]].forEach(([a, b]) => { dot(x, a, b, 34, '#7AC860'); dot(x, a, b, 20, '#A8E090'); ol(x, 2.5); x.beginPath(); x.arc(a, b, 34, 0, 7); x.stroke(); }); }
// 19 Холт по шею в грядке
scene(41.8, 44.3, (x, t, d) => {
  cam(x, 340, 880, lerp(1.3, 1.45, ease(t / d)));
  garden(x); bed(x);
  head(x, 'HOLT', 330, 900, { face: { eyes: 'half', mouth: 'grin', brow: 0.5, blush: 1 } }); x.save(); x.translate(0, 0); poly(x, [[240, 930], [420, 930], [440, 960], [220, 960]], '#8A4412', 0); x.restore();
  const r = rng(44); for (let i = 0; i < 14; i++) dot(x, 230 + r() * 200, 935 + r() * 30, 6 + r() * 8, '#6A3008');
  rope(x, [[360, 950], [420, 1080], [520, 1280]], 5);
});
// 20 Жена откапывает его лопатой
scene(44.3, 47.0, (x, t, d) => {
  cam(x, 360, 820, lerp(1.0, 1.08, ease(t / d)), -t * 10, 0);
  garden(x); bed(x);
  const dig = Math.sin(t * 7), up = io(t, 0.4, 2.2);
  head(x, 'HOLT', 400, 900 - up * 60, { face: { eyes: 'closed', mouth: 'grin', brow: 0.5, blush: 1, sweat: 1 } }); poly(x, [[300, 930], [500, 930], [520, 970], [280, 970]], '#8A4412', 0);
  if (up > 0.3) rect(x, 370, 950 - up * 60, 60, up * 70 - 10, '#1F1923', 3);
  const r = rng(Math.floor(t * 7) + 3); for (let i = 0; i < 5; i++) { const u = (t * 7) % 1, a = r() * 2 - 1; dot(x, 300 + a * 40 + u * 60, 880 - Math.sin(u * PI) * 120, 7, '#6A3008'); }
  person(x, 'WIFE', 190, 920, 1.5, { day: 1, face: { eyes: 'half', mouth: 'line', brow: 0 }, armL: [0.9 + dig * 0.2, -0.6], armR: [1.0 + dig * 0.2, -0.4],
    prop: (x, hl, hr) => shovel(x, hr[0], hr[1], -0.7 + dig * 0.15, 200) });
});
// 21 Ночь: жена неподвижно сидит в комнате
scene(47.0, 49.6, (x, t, d) => {
  cam(x, 360, 800, lerp(1.1, 1.0, ease(t / d)));
  interior(x, t); windowNight(x, 380, 200, 240, 360, t);
  rect(x, 60, 300, 200, 580, '#2A1A22', 4); shovel(x, 50, 560, 0.08, 330);
  rug(x, 380, 1080, 300, 90, ['#2A3A8A', '#8A3A6A', '#3A7A8A', '#8A6A3A', '#5A3A8A']);
  rocking(x, 430, 1110, 1.2, Math.sin(t * 2) * 0.03);
  person(x, 'WIFE', 420, 1050, 1.25, { sit: 1, face: { eyes: 'half', mouth: 'line' }, noShadow: 1, armL: [0.9, 1.2], armR: [0.9, 1.2], shade: 'rgba(80,60,140,0.45)' });
  moonBeam(x, 0.25);
});
// 22 Жена пьёт чай и слушает звон
scene(49.6, 52.5, (x, t, d) => {
  cam(x, 360, 760, lerp(1.0, 1.12, ease(t / d)));
  interior(x, t); windowNight(x, 300, 120, 300, 420, t);
  rect(x, 70, 880, 12, 160, '#4A2A1E', 2); x.fillStyle = '#5A3424'; x.beginPath(); x.ellipse(76, 875, 90, 18, 0, 0, 7); x.fill(); ol(x, 3); x.stroke(); dot(x, 60, 850, 20, '#2A4A8A'); rect(x, 50, 820, 20, 14, '#2A4A8A', 2);
  const rk = Math.sin(t * 1.8) * 0.035; x.save(); x.translate(400, 1180); x.rotate(rk); x.translate(-400, -1180);
  rocking(x, 420, 1200, 1.6, 0);
  const sip = io(t, 1.0, 1.4) * (1 - io(t, 2.2, 2.6));
  person(x, 'WIFE', 410, 1120, 1.65, { sit: 1, face: { eyes: sip > 0.5 ? 'closed' : 'half', mouth: 'smirk' }, noShadow: 1, armL: [0.9, 1.2], armR: [lerp(1.0, 2.3, sip), lerp(0.9, 1.3, sip)], shade: 'rgba(80,60,140,0.45)',
    prop: (x, hl, hr) => { rect(x, hr[0] - 10, hr[1] - 22, 24, 20, '#F2F2FF', 2); } });
  x.restore(); moonBeam(x, 0.2); streaks(x, t + 1, 0.15);
});
// 23 Рассвет: колокольчик замолчал
scene(52.5, 54.8, (x, t, d) => {
  cam(x, 420, 520, lerp(1.0, 1.1, ease(t / d)));
  sky(x, [[0, '#B87AD0'], [0.5, '#DF94D6'], [1, '#F6C9A8']], 0, 760);
  x.fillStyle = '#F8E0E0'; x.beginPath(); x.moveTo(-100, 700); x.quadraticCurveTo(300, 600, 820, 680); x.lineTo(820, 800); x.lineTo(-100, 800); x.fill();
  for (let i = 0; i < 14; i++) pine(x, i * 55, 680 - Math.sin(i) * 20, 26, '#6A5A7A', true);
  x.fillStyle = grad(x, 740, 1300, [[0, '#F8DCD6'], [1, '#E0B0C0']]); x.fillRect(-100, 740, 920, 700); fence(x, 420, 820, 770, 60, '#A88A7A', 12);
  bellPost(x, 170, 1220, 2.1, { swing: 0, snow: 1, glint: 0.5 });
  glow(x, 600, 700, 500, 'rgba(255,200,170,0.4)');
});
// 24 Жена у заснеженного холмика на рассвете
scene(54.8, 61, (x, t, d, T) => {
  cam(x, 380, 900, lerp(1.0, 1.12, ease(clamp(t / 5))));
  sky(x, [[0, '#B87AD0'], [0.45, '#DF94D6'], [1, '#F6C9A8']], 0, 700);
  x.fillStyle = '#F8E0E0'; x.beginPath(); x.moveTo(-100, 640); x.quadraticCurveTo(300, 560, 820, 620); x.lineTo(820, 760); x.lineTo(-100, 760); x.fill();
  for (let i = 0; i < 16; i++) pine(x, i * 50, 630 - Math.sin(i * 1.3) * 18, 24, '#6A5A7A', true);
  house(x, -60, 720, 200, 150, '#7FA89A', { roofH: 110, snow: 1, wins: [[0.5, 0.5]], roof: '#5E8478' });
  x.fillStyle = grad(x, 700, 1300, [[0, '#F8DCD6'], [1, '#E8B8C4']]); x.fillRect(-100, 700, 920, 700); fence(x, 140, 820, 730, 54, '#A88A7A', 12);
  bellPost(x, 210, 880, 0.75, { snow: 1 });
  x.fillStyle = '#FBE8E2'; x.beginPath(); x.ellipse(250, 1040, 230, 90, 0, PI, 0); x.fill(); ol(x, 3.5); x.stroke(); x.fillStyle = 'rgba(200,150,200,0.35)'; x.beginPath(); x.ellipse(300, 1040, 160, 50, 0, PI, 0); x.fill();
  const pat = Math.max(0, Math.sin(t * 5)) * (t < 3.2 ? 1 : 0);
  person(x, 'WIFE', 520, 1080, 1.45, { day: 1, face: { eyes: 'half', mouth: 'smirk', brow: -0.1 }, armL: [0.8, -0.2], armR: [0.7 + pat * 0.25, -0.5],
    prop: (x, hl, hr) => shovel(x, hr[0], hr[1], 0.55 - pat * 0.2, 200) });
  glow(x, 600, 640, 520, 'rgba(255,210,170,0.45)');
});
// ---------- субтитры ----------
const WORDS = []; TL.lines.forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] })));
WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.8, w.t + 0.9); });
const SC = ['#3FE6FF', '#FFE14A', '#5BFF4A', '#FFFFFF'];
function subs(x, T) {
  const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return;
  const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const k = clamp((T - w.t) / 0.08), s = lerp(1.18, 1, ease(k));
  x.save(); x.translate(360, 760); x.scale(s, s); x.font = '900 58px Subs'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = 58; while (x.measureText(txt).width > 620 && fs > 30) { fs -= 2; x.font = `900 ${fs}px Subs`; }
  x.lineJoin = 'round'; x.lineWidth = 13; x.strokeStyle = '#000'; x.strokeText(txt, 0, 0); x.fillStyle = SC[i % 4]; x.fillText(txt, 0, 0); x.restore();
}
// ---------- кадр ----------
window.frame = (T, q = 0.92) => {
  const sc = S.find(s => T >= s.a && T < s.b) || S[S.length - 1];
  X.setTransform(1.5, 0, 0, 1.5, 0, 0); X.fillStyle = '#000'; X.fillRect(0, 0, W, H);
  const pt = T - sc.a, punch = 1 + 0.035 * Math.exp(-pt * 14);
  X.save(); X.translate(360, 640); X.scale(punch, punch); X.translate(-360, -640);
  sc.f(X, pt, sc.b - sc.a, T); X.restore();
  texture(X, 0.14);
  X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.09; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(360, 640, 380, 360, 640, 900); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,20,0.55)'); X.fillStyle = v; X.fillRect(0, 0, W, H);
  if (!window.NOSUB) subs(X, T);
  return cv.toDataURL('image/jpeg', q);
};
window.ready = true;
