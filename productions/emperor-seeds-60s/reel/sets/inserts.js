// inserts.js: the 2-D beats of the original, drawn flat in the same ink style: the seed macro on red
// silk, the ancestral hall with the gold family tree, the imperial kitchen (and its sepia flashback),
// the top-down pot, the tear-off calendar, the ant close-up, boiling seeds, the purple cross-section,
// plus small devices (cobweb, dust puffs, steam, sparkles, Z's). Pure functions of their arguments.
import * as M from '../lib/motion.js';
import { drawChar, seed, sparkle, porcelainPot, INK } from './chars.js';
const { W, H, E, prog, lerp, clamp } = M;
const TAU = Math.PI * 2;
const CJK = '"Noto Serif SC", "WenQuanYi Zen Hei", serif';
const ell = (c, x, y, rx, ry, r = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, 0.01), Math.max(ry, 0.01), r, 0, TAU); };
const stroke = (c, w, col = INK) => { c.lineWidth = w; c.strokeStyle = col; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); };
const fillS = (c, col, w = 6) => { c.fillStyle = col; c.fill(); if (w) stroke(c, w); };
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
function cjk(c, s, x, y, size, col, w = 0) { c.font = `900 ${size}px ${CJK}`; c.textAlign = 'center'; c.textBaseline = 'middle'; if (w) { c.lineWidth = w; c.strokeStyle = INK; c.lineJoin = 'round'; c.strokeText(s, x, y); } c.fillStyle = col; c.fillText(s, x, y); }
function latin(c, s, x, y, size, col) { c.font = `900 ${size}px Display`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); }
export function signboard(c, x, y, w, h, s, sub, o = {}) {
  rr(c, x - w / 2 - 10, y - h / 2 - 10, w + 20, h + 20, 8); fillS(c, o.frame ?? '#F2C14E', 6);
  rr(c, x - w / 2, y - h / 2, w, h, 4); fillS(c, o.bg ?? '#1F3F8F', 4);
  cjk(c, s, x, y - (sub ? h * 0.1 : 0), h * (sub ? 0.5 : 0.66), o.fg ?? '#F2C14E');
  if (sub) latin(c, sub, x, y + h * 0.32, h * 0.16, o.fg ?? '#F2C14E');
}

// ---------------------------------------------------------------- devices
export function cobweb(c, x, y, r, rot = 0, a = 1) {
  c.save(); c.translate(x, y); c.rotate(rot); c.globalAlpha *= a; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = Math.max(1.5, r * 0.012);
  for (let i = 0; i <= 6; i++) { const ang = (i / 6) * (Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); c.stroke(); }
  for (let k = 1; k <= 5; k++) { c.beginPath(); for (let i = 0; i <= 6; i++) { const ang = (i / 6) * (Math.PI / 2), rr2 = (k / 5.5) * r; const px = Math.cos(ang) * rr2, py = Math.sin(ang) * rr2; if (i) { const pa = ((i - 0.5) / 6) * (Math.PI / 2); c.quadraticCurveTo(Math.cos(pa) * rr2 * 0.88, Math.sin(pa) * rr2 * 0.88, px, py); } else c.moveTo(px, py); } c.stroke(); }
  c.restore();
}
export function spider(c, x, y, s) { c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = s * 0.08; c.beginPath(); c.moveTo(0, -s * 4); c.lineTo(0, 0); c.stroke(); for (const sd of [-1, 1]) for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(sd * s * 0.7, -s * 0.4 + i * s * 0.25, sd * s * 1.1, s * 0.1 + i * s * 0.3); c.stroke(); } ell(c, 0, 0, s * 0.45, s * 0.5); c.fillStyle = INK; c.fill(); ell(c, -s * 0.15, -s * 0.1, s * 0.12, s * 0.12); c.fillStyle = '#fff'; c.fill(); ell(c, s * 0.15, -s * 0.1, s * 0.12, s * 0.12); c.fill(); c.restore(); }
export function puff(c, x, y, r, k, col = '#E8D2A8') {   // dust cloud, k 0..1 life
  if (k <= 0 || k >= 1) return;
  c.save(); c.globalAlpha *= 1 - k;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, d = r * (0.4 + k * 0.9); ell(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.5, r * (0.45 + k * 0.4), r * (0.38 + k * 0.35)); c.fillStyle = col; c.fill(); stroke(c, Math.max(2, r * 0.05)); }
  c.restore();
}
export function steam(c, x, y, s, t, n = 4, a = 0.85) {
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = (t * 0.7 + i / n) % 1, yy = y - ph * s * 2.2, xx = x + (i - (n - 1) / 2) * s * 0.35 + Math.sin(t * 3 + i * 2 + ph * 6) * s * 0.12;
    c.globalAlpha = a * Math.sin(ph * Math.PI);
    c.beginPath(); c.moveTo(xx, yy + s * 0.4); c.bezierCurveTo(xx + s * 0.2, yy + s * 0.25, xx - s * 0.2, yy + s * 0.1, xx, yy - s * 0.1);
    c.lineWidth = s * 0.16; c.strokeStyle = '#FFFFFF'; c.stroke();
  }
  c.restore();
}
// full-frame steam cloud used as a dissolve: k 0..1 coverage (peaks at 0.5)
export function steamWipe(c, k, t) {
  if (k <= 0) return;
  c.save();
  for (let i = 0; i < 26; i++) {
    const x = M.hash01(i, 401) * W, y = H * 1.1 - k * H * (0.6 + M.hash01(i, 402) * 0.8) + Math.sin(t * 2 + i) * 30, r = 180 + M.hash01(i, 403) * 260;
    const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${0.95 * Math.min(1, k * 2.2)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  c.restore();
}
export function zzz(c, x, y, s, t) { c.save(); for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1; c.globalAlpha = Math.sin(ph * Math.PI); c.font = `900 ${s * (0.6 + ph * 0.6)}px Display`; c.textAlign = 'center'; c.lineWidth = s * 0.12; c.strokeStyle = INK; c.strokeText('Z', x + ph * s * 1.2, y - ph * s * 2.2); c.fillStyle = '#fff'; c.fillText('Z', x + ph * s * 1.2, y - ph * s * 2.2); } c.restore(); }
export function candleFlame(c, x, y, s, t) {
  const fl = 1 + Math.sin(t * 23) * 0.06 + Math.sin(t * 37) * 0.04;
  const g = c.createRadialGradient(x, y - s * 0.6, 0, x, y - s * 0.6, s * 4); g.addColorStop(0, 'rgba(255,200,110,0.55)'); g.addColorStop(1, 'rgba(255,170,80,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y - s * 0.6, s * 4, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x, y - s * 1.5 * fl); c.quadraticCurveTo(x + s * 0.5, y - s * 0.4, x, y); c.quadraticCurveTo(x - s * 0.5, y - s * 0.4, x, y - s * 1.5 * fl); c.fillStyle = '#FFC24A'; c.fill(); stroke(c, s * 0.08);
  c.beginPath(); c.moveTo(x, y - s * 0.9 * fl); c.quadraticCurveTo(x + s * 0.22, y - s * 0.3, x, y - s * 0.1); c.quadraticCurveTo(x - s * 0.22, y - s * 0.3, x, y - s * 0.9 * fl); c.fillStyle = '#FFF3C4'; c.fill();
}
export function calendar(c, x, y, w, n, o = {}) {   // a tear-off page, x,y = top-centre
  const h = w * 1.25;
  c.save(); c.translate(x, y); c.rotate(o.rot ?? 0);
  rr(c, -w / 2, 0, w, h, w * 0.04); fillS(c, '#FFFDF6', w * 0.03);
  c.save(); rr(c, -w / 2, 0, w, h, w * 0.04); c.clip(); c.fillStyle = '#D8262A'; c.fillRect(-w / 2, 0, w, h * 0.22); c.restore();
  rr(c, -w / 2, 0, w, h, w * 0.04); stroke(c, w * 0.03);
  cjk(c, '日历', 0, h * 0.11, h * 0.13, '#FFFFFF');
  latin(c, String(n), 0, h * 0.56, h * (String(n).length > 2 ? 0.36 : 0.46), '#D8262A');
  cjk(c, `第${n}天`, 0, h * 0.89, h * 0.1, INK);
  for (const s of [-1, 1]) { ell(c, s * w * 0.22, h * 0.03, w * 0.04, w * 0.04); fillS(c, '#777', w * 0.015); }
  c.restore();
}

// ---------------------------------------------------------------- C01a  the seed on red silk
export function seedMacro(c, t, l) {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#9E0F14'); g.addColorStop(0.5, '#D3202A'); g.addColorStop(1, '#8A0C10');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(-100, i * 260 - 200); c.bezierCurveTo(300, i * 260 - 60, 700, i * 260 - 380, W + 100, i * 260 - 120); c.lineWidth = 70; c.strokeStyle = i % 2 ? 'rgba(255,120,120,0.16)' : 'rgba(60,0,0,0.2)'; c.stroke(); }
  const s = 1 + l * 0.3;
  c.save(); c.translate(W / 2, H * 0.47); c.scale(s, s);
  c.fillStyle = 'rgba(40,0,0,0.35)'; ell(c, 30, 40, 220, 130, -0.4); c.fill();
  seed(c, 0, 0, 520, -0.45);
  c.restore();
  sparkle(c, W / 2 + 130, H * 0.47 - 200, 70 + Math.sin(t * 30) * 8, 1);
}

// ---------------------------------------------------------------- C03 / C04a  ancestral hall
function medallion(c, x, y, r, who, t) {
  ell(c, x, y, r, r); fillS(c, '#F7D35A', r * 0.08);
  ell(c, x, y, r * 0.8, r * 0.8); fillS(c, '#8E1414', r * 0.05);
  if (who === '?') {
    cjk(c, '?', x, y + r * 0.05, r * 1.2, '#F7D35A');
    cobweb(c, x - r * 0.8, y - r * 0.8, r * 1.1, 0, 0.9);
    spider(c, x + r * 0.35, y - r * 0.15 + Math.sin(t * 2) * r * 0.06, r * 0.13);
    return;
  }
  // a little ancestor portrait: round head, cap, moustache
  c.save(); ell(c, x, y, r * 0.8, r * 0.8); c.clip();
  ell(c, x, y + r * 0.1, r * 0.5, r * 0.5); fillS(c, '#FCFAEE', r * 0.05);
  rr(c, x - r * 0.42, y - r * 0.55, r * 0.84, r * 0.3, r * 0.08); fillS(c, INK, 0);
  for (const s of [-1, 1]) { ell(c, x + s * r * 0.17, y + r * 0.05, r * 0.05, r * 0.05); c.fillStyle = INK; c.fill(); c.beginPath(); c.moveTo(x, y + r * 0.22); c.quadraticCurveTo(x + s * r * 0.3, y + r * 0.18, x + s * r * 0.3, y + r * (0.45 + (who % 3) * 0.08)); stroke(c, r * 0.07); }
  c.restore();
}
export function ancestralBG(c, t, cx = 0, cy = 0, zoom = 1, blur = 0, heirQ = false) {
  c.save(); if (blur) c.filter = `blur(${blur}px)`;
  c.translate(W / 2 + cx, H / 2 + cy); c.scale(zoom, zoom); c.translate(-W / 2, -H / 2);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5C0C10'); g.addColorStop(0.6, '#8E1414'); g.addColorStop(1, '#6A0E10');
  c.fillStyle = g; c.fillRect(-400, -400, W + 800, H + 800);
  for (let i = -1; i < 5; i++) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(i * 300 + 120, -400, 18, H + 800); }
  // the golden tree: trunk + branches + medallions
  c.lineCap = 'round';
  const tx = W / 2, ty = 1240;
  const br = [[tx, ty, tx, 520, 46], [tx, 900, 250, 640, 26], [tx, 900, 830, 640, 26], [tx, 700, 330, 380, 20], [tx, 700, 750, 380, 20], [tx, 1050, 200, 960, 22], [tx, 1050, 880, 960, 22]];
  for (const [x0, y0, x1, y1, w] of br) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 - 60, x1, y1); stroke(c, w + 12); c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 - 60, x1, y1); stroke(c, w, '#F2C14E'); }
  const meds = [[tx, 440, 100, 0], [250, 600, 82, 1], [830, 600, 82, 2], [330, 330, 70, 3], [750, 330, 70, 4], [200, 930, 78, 5], [880, 930, 78, 6]];
  for (const [x, y, r, k] of meds) medallion(c, x, y, r, k, t);
  medallion(c, tx, 1120, 105, '?', t);
  if (heirQ) signboard(c, tx, 1280, 300, 110, '太子?', 'HEIR?', { bg: '#C41E1E', fg: '#F7D35A' });
  // floating gold leaves
  for (let i = 0; i < 18; i++) { const x = (M.hash01(i, 91) * W + Math.sin(t + i) * 30), y = ((M.hash01(i, 92) * H + t * 40 * (0.5 + M.hash01(i, 93))) % (H + 100)) - 50; c.save(); c.translate(x, y); c.rotate(t * 1.5 + i); ell(c, 0, 0, 16, 8); fillS(c, '#F7D35A', 3); c.restore(); }
  // altar: table, tablets 祖宗之位, candles, peach buns
  rr(c, 90, 1420, W - 180, 70, 10); fillS(c, '#A51717', 7);
  c.fillStyle = '#6E0E0E'; c.fillRect(110, 1490, W - 220, 400); c.beginPath(); c.rect(110, 1490, W - 220, 400); stroke(c, 7);
  for (const [x, hh] of [[W / 2, 300], [W / 2 - 150, 240], [W / 2 + 150, 240]]) { rr(c, x - 45, 1420 - hh, 90, hh, 12); fillS(c, '#F2C14E', 6); c.save(); c.translate(x, 1420 - hh / 2); c.font = `900 40px ${CJK}`; c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = '祖宗之位'; for (let i = 0; i < 4; i++) c.fillText(s[i], 0, (i - 1.5) * (hh / 4.6)); c.restore(); }
  for (const x of [200, W - 200]) { rr(c, x - 22, 1270, 44, 150, 6); fillS(c, '#F4F1EA', 5); candleFlame(c, x, 1268, 26, t); }
  for (const x of [330, W - 330]) { ell(c, x, 1405, 90, 22); fillS(c, '#E9E4D6', 5); for (let i = 0; i < 3; i++) { ell(c, x - 40 + i * 40, 1370 - (i === 1 ? 26 : 0), 32, 30); fillS(c, '#F7B3B3', 5); ell(c, x - 40 + i * 40 + 8, 1358 - (i === 1 ? 26 : 0), 9, 9); c.fillStyle = '#F37A8A'; c.fill(); } }
  c.restore();
}

// ---------------------------------------------------------------- C05c / C19d  imperial kitchen (sepia variant)
export function kitchen(c, t, l, o = {}) {
  const sep = o.sepia ? 1 : 0;
  c.save();
  const zoom = o.zoom ?? 1;
  c.translate(W / 2, H / 2); c.scale(zoom, zoom); c.translate(-W / 2, -H / 2);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#6B3A22'); g.addColorStop(0.55, '#9A5A32'); g.addColorStop(1, '#4A2A1A');
  c.fillStyle = g; c.fillRect(-200, -200, W + 400, H + 400);
  // tiled wall + hanging ladles, the 御膳房 board
  for (let y = 0; y < 900; y += 90) for (let x = (y / 90) % 2 ? -45 : 0; x < W; x += 90) { c.beginPath(); c.rect(x + 3, y + 3, 84, 84); c.fillStyle = (x + y) % 180 ? '#B8784A' : '#A86A3E'; c.fill(); }
  signboard(c, W / 2, 250, 560, 180, '御膳房', 'IMPERIAL KITCHEN');
  for (let i = 0; i < 5; i++) { const x = 140 + i * 200; c.beginPath(); c.moveTo(x, 380); c.lineTo(x, 560); stroke(c, 10); ell(c, x, 590, 36, 26); fillS(c, '#C9CED3', 6); }
  // the stove + fire + the huge wok of seeds
  rr(c, 60, 1180, W - 120, 700, 30); fillS(c, '#8E8A86', 8);
  rr(c, 300, 1300, W - 600, 220, 100); fillS(c, '#2B1A12', 6);
  for (let i = 0; i < 9; i++) { const x = 330 + i * 52, f = Math.sin(t * 18 + i * 1.7) * 20; c.beginPath(); c.moveTo(x - 30, 1500); c.quadraticCurveTo(x - 20, 1400 - f, x, 1330 - f); c.quadraticCurveTo(x + 20, 1400 - f, x + 30, 1500); c.closePath(); fillS(c, i % 2 ? '#FFB02E' : '#FF6A2A', 4); }
  ell(c, W / 2, 1180, 430, 120); fillS(c, '#3A3A40', 9);
  ell(c, W / 2, 1165, 380, 95); fillS(c, '#2A2A30', 5);
  c.save(); ell(c, W / 2, 1165, 380, 95); c.clip();
  for (let i = 0; i < 140; i++) { const a = M.hash01(i, 301) * TAU, r = Math.sqrt(M.hash01(i, 302)), x = W / 2 + Math.cos(a) * r * 370, y = 1165 + Math.sin(a) * r * 90 - 18 + Math.sin(t * 9 + i) * 4; seed(c, x, y, 34, a + t * (o.stir ? 3 : 0.5)); }
  c.restore();
  steam(c, W / 2, 1060, 220, t, 6, 0.75);
  // counter with the row of red pouches
  if (!o.sepia) { rr(c, -20, 1660, W + 40, 60, 8); fillS(c, '#8E5A32', 6); for (let i = 0; i < 8; i++) { const x = 70 + i * 135; c.beginPath(); c.moveTo(x - 40, 1660); c.quadraticCurveTo(x - 50, 1590, x - 18, 1585); c.lineTo(x + 18, 1585); c.quadraticCurveTo(x + 50, 1590, x + 40, 1660); c.closePath(); fillS(c, '#D8262A', 5); c.beginPath(); c.moveTo(x - 22, 1592); c.lineTo(x + 22, 1592); stroke(c, 6, '#F2C14E'); } }
  // the people: two laughing cooks, or the emperor stirring with a long paddle (flashback)
  if (o.sepia) {
    const a = Math.sin(t * 5) * 0.25;
    c.save(); c.translate(W / 2 + 230, 1080); c.rotate(-0.5 + a); rr(c, -14, -520, 28, 640, 12); fillS(c, '#A0703A', 6); c.restore();
    drawChar(c, 'emperor', { x: W / 2 + 300, y: 1260, s: 260, expr: 'sly', armL: [-0.35, 0.05], armR: [-0.4, 0.15], t });
  } else {
    drawChar(c, 'cook', { x: 210, y: 1250, s: 250, expr: 'grit', armR: [0.4, -0.3 - 0.1 * Math.sin(t * 14)], armL: [-0.15, 0.4], t, bob: Math.abs(Math.sin(t * 14)) * 0.05 });
    drawChar(c, 'cook', { x: W - 210, y: 1260, s: 250, expr: 'laugh', flip: true, armR: [0.42, -0.5], armL: [-0.15, 0.4], t, bob: Math.abs(Math.sin(t * 13 + 1)) * 0.05 });
    c.save(); c.translate(W - 120, 820); c.rotate(-0.4 + Math.sin(t * 14) * 0.1); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -220); stroke(c, 14, '#A0703A'); ell(c, 0, -240, 40, 28); fillS(c, '#C9CED3', 6); c.restore();
  }
  c.restore();
  if (sep) {   // warm sepia + vignette over everything
    c.save(); c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#F0B58D'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    const v = c.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.7); v.addColorStop(0, 'rgba(103,76,72,0)'); v.addColorStop(1, 'rgba(70,45,40,0.75)'); c.fillStyle = v; c.fillRect(0, 0, W, H); c.restore();
  }
}

// ---------------------------------------------------------------- C06d  top-down into the red pot
export function potTop(c, t, l) {
  c.fillStyle = '#E0BC84'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 200; i++) { ell(c, M.hash01(i, 5) * W, M.hash01(i, 6) * H, 6, 4); c.fillStyle = '#D3AC72'; c.fill(); }
  const s = 1 + l * 0.15;
  c.save(); c.translate(W / 2, H * 0.48); c.scale(s, s);
  ell(c, 0, 0, 440, 440); fillS(c, '#C8321E', 12);
  for (let i = 0; i < 16; i++) { c.save(); c.rotate((i / 16) * TAU); c.fillStyle = '#F2C14E'; c.fillRect(-14, -440, 28, 60); c.restore(); }
  ell(c, 0, 0, 380, 380); fillS(c, '#F2C14E', 8);
  ell(c, 0, 0, 350, 350); fillS(c, '#5A3A22', 8);
  for (let i = 0; i < 160; i++) { const a = M.hash01(i, 7) * TAU, r = Math.sqrt(M.hash01(i, 8)) * 330; ell(c, Math.cos(a) * r, Math.sin(a) * r, 7, 5); c.fillStyle = M.hash01(i, 9) > 0.5 ? '#7A5232' : '#46301C'; c.fill(); }
  // the dimple with the seed pressed in, and a sparkle
  ell(c, 0, 20, 70, 60); fillS(c, '#3E2814', 5);
  seed(c, 0, 20 - (1 - E.outCubic(prog(l, 0, 0.3))) * 90, 70, 0.3);
  c.restore();
  sparkle(c, W / 2 + 110, H * 0.48 - 90, 40 * clamp(l * 3 - 0.6), 1);
}

// ---------------------------------------------------------------- C07e  the boy stares into the pot; an ant crosses the soil
export function antClose(c, t, l) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#8EDDF5'); g.addColorStop(1, '#E0BC84'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  drawChar(c, 'boy', { x: W / 2, y: H * 1.45, s: 1100, expr: 'spiralgrit', t, strands: 0.6 });
  // soil surface across the bottom (we look over the pot rim)
  c.beginPath(); c.moveTo(-20, H * 0.78); c.quadraticCurveTo(W / 2, H * 0.72, W + 20, H * 0.78); c.lineTo(W + 20, H + 20); c.lineTo(-20, H + 20); c.closePath(); fillS(c, '#5A3A22', 10);
  for (let i = 0; i < 90; i++) { ell(c, M.hash01(i, 11) * W, H * 0.79 + M.hash01(i, 12) * H * 0.2, 8, 6); c.fillStyle = '#7A5232'; c.fill(); }
  rr(c, -30, H * 0.74, W + 60, 70, 30); fillS(c, '#C8321E', 10);
  const ax = lerp(W * 0.15, W * 0.8, l), ay = H * 0.83 + Math.sin(l * 30) * 6;
  c.save(); c.translate(ax, ay);
  for (const sx of [-1, 0, 1]) for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sx * 14, 0); c.lineTo(sx * 18 + Math.sin(t * 40 + sx) * 4, sd * 22); stroke(c, 4); }
  for (const [x, r] of [[-22, 12], [0, 9], [22, 14]]) { ell(c, x, 0, r, r * 0.85); c.fillStyle = INK; c.fill(); }
  c.beginPath(); c.moveTo(30, -6); c.quadraticCurveTo(44, -24, 50, -20); stroke(c, 3);
  c.restore();
}

// ---------------------------------------------------------------- C19c  macro: boiling water, seeds
export function boiling(c, t, l) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#9FD4F0'); g.addColorStop(1, '#3E86B8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const ph = (t * (0.8 + M.hash01(i, 21)) + M.hash01(i, 22)) % 1, x = M.hash01(i, 23) * W + Math.sin(t * 4 + i) * 10, y = H * (1.05 - ph * 1.1), r = 12 + M.hash01(i, 24) * 34 + ph * 20;
    ell(c, x, y, r, r); c.fillStyle = 'rgba(230,248,255,0.5)'; c.fill(); stroke(c, 4, 'rgba(255,255,255,0.9)');
  }
  for (let i = 0; i < 9; i++) { const x = W * (0.15 + 0.7 * M.hash01(i, 31)) + Math.sin(t * 3 + i) * 60, y = H * (0.2 + 0.65 * M.hash01(i, 32)) + Math.cos(t * 2.4 + i) * 80; seed(c, x, y, 150, t * 2 + i); }
  steam(c, W / 2, 300, 300, t, 5, 0.6);
}

// ---------------------------------------------------------------- C20a  purple cross-section of the pot
export function crossSection(c, t, l) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#856CE5'); g.addColorStop(1, '#A691E0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const cx = W / 2, top = 520, bot = 1620, wt = 420, wb = 300;
  c.save();
  c.beginPath(); c.moveTo(cx - wt, top); c.lineTo(cx + wt, top); c.lineTo(cx + wb, bot); c.lineTo(cx - wb, bot); c.closePath();
  fillS(c, '#FFFFFF', 12); c.clip();
  const layers = ['#6B4A2E', '#7E5634', '#5A3A22', '#8A6038', '#4A2E1A'];
  layers.forEach((col, i) => { c.beginPath(); c.moveTo(0, top + 40 + i * 210); for (let x = 0; x <= W; x += 40) c.lineTo(x, top + 40 + i * 210 + Math.sin(x * 0.02 + i) * 18); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = col; c.fill(); stroke(c, 5, 'rgba(0,0,0,0.3)'); });
  for (let i = 0; i < 60; i++) { ell(c, cx + (M.hash01(i, 41) - 0.5) * 760, top + 60 + M.hash01(i, 42) * 1000, 9, 7); c.fillStyle = 'rgba(255,230,190,0.35)'; c.fill(); }
  // worm
  c.beginPath(); for (let i = 0; i <= 20; i++) { const x = cx - 260 + i * 12 + l * 120, y = 900 + Math.sin(i * 0.7 + t * 6) * 14; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineWidth = 30; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 20; c.strokeStyle = '#F48FA0'; c.stroke();
  const wx = cx - 260 + 240 + l * 120, wy = 900 + Math.sin(14 + t * 6) * 14; ell(c, wx + 4, wy - 4, 4, 4); c.fillStyle = INK; c.fill();
  // the boiled seed at the bottom with a sad face, steam curls rising from it
  const sx = cx + 20, sy = 1430;
  seed(c, sx, sy, 230, 0.15);
  for (const s of [-1, 1]) { ell(c, sx + s * 26, sy - 10, 8, 10); c.fillStyle = INK; c.fill(); }
  c.beginPath(); c.moveTo(sx - 26, sy + 46); c.quadraticCurveTo(sx, sy + 26, sx + 26, sy + 46); stroke(c, 7);
  steam(c, sx, sy - 120, 120, t, 3, 0.9);
  c.restore();
  c.beginPath(); c.moveTo(cx - wt, top); c.lineTo(cx + wt, top); c.lineTo(cx + wb, bot); c.lineTo(cx - wb, bot); c.closePath(); stroke(c, 14);
  // the porcelain lip at the top
  rr(c, cx - wt - 20, top - 50, (wt + 20) * 2, 60, 20); fillS(c, '#E8B84A', 10);
}

// a 新土 FRESH SOIL sack: (x, y) bottom centre, s = height px; torn 0..1 slumps it empty
export function sack(c, x, y, s, { torn = 0, rot = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s * (1 - torn * 0.55));
  c.beginPath(); c.moveTo(-0.36, 0); c.quadraticCurveTo(-0.46, -0.5, -0.3, -0.92); c.lineTo(-0.2, -1.0); c.quadraticCurveTo(0, -0.9, 0.2, -1.0); c.lineTo(0.3, -0.92); c.quadraticCurveTo(0.46, -0.5, 0.36, 0); c.closePath();
  fillS(c, '#E6D3A8', 0.035);
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.1)'; c.fillRect(0.15, -1.1, 0.4, 1.2); c.restore();
  c.beginPath(); c.moveTo(-0.24, -0.9); c.lineTo(0.24, -0.9); stroke(c, 0.03);
  c.save(); c.translate(0, -0.52); c.scale(0.01, 0.01); cjk(c, '新土', 0, 0, 30, '#D8262A'); c.restore();
  c.save(); c.translate(0, -0.3); c.scale(0.01, 0.01); latin(c, 'FRESH SOIL', 0, 0, 8, '#D8262A'); c.restore();
  c.restore();
}
// flying soil clods + dust for the overflow
export function soilBurst(c, x, y, s, k, seedN = 40) {
  if (k <= 0) return;
  for (let i = 0; i < seedN; i++) {
    const a = -Math.PI / 2 + (M.hash01(i, 501) - 0.5) * 2.4, v = 0.6 + M.hash01(i, 502) * 1.2, tt = k * 1.2;
    const px = x + Math.cos(a) * v * tt * s, py = y + Math.sin(a) * v * tt * s + tt * tt * s * 0.9;
    ell(c, px, py, s * 0.035, s * 0.03); c.fillStyle = M.hash01(i, 503) > 0.5 ? '#5A3A22' : '#7A5232'; c.fill(); stroke(c, s * 0.008);
  }
  puff(c, x, y - s * 0.1, s * 0.25, Math.min(0.95, k), '#B89468');
}
// the emperor's hand pinching the seed (C04a/b): (x, y) the fingertips, s = hand size
export function pinch(c, x, y, s, t, armFrom) {
  if (armFrom) { c.beginPath(); c.moveTo(...armFrom); c.lineTo(x, y + s * 0.4); stroke(c, s * 0.5); c.beginPath(); c.moveTo(...armFrom); c.lineTo(x, y + s * 0.4); stroke(c, s * 0.3, '#3D2C45'); }
  ell(c, x, y + s * 0.5, s * 0.42, s * 0.5); fillS(c, '#FCFAEE', s * 0.07);
  for (const d of [-1, 1]) { c.beginPath(); c.moveTo(x + d * s * 0.12, y + s * 0.2); c.quadraticCurveTo(x + d * s * 0.25, y - s * 0.1, x + d * s * 0.08, y - s * 0.2); stroke(c, s * 0.24); c.beginPath(); c.moveTo(x + d * s * 0.12, y + s * 0.2); c.quadraticCurveTo(x + d * s * 0.25, y - s * 0.1, x + d * s * 0.08, y - s * 0.2); stroke(c, s * 0.12, '#FCFAEE'); }
  seed(c, x, y - s * 0.28, s * 0.55, 0.2);
  sparkle(c, x + s * 0.4, y - s * 0.6, s * 0.35 * (0.8 + 0.2 * Math.sin(t * 20)), 1);
}

// falling petals (seeded, a pure function of t): n petals drifting down across a w x h box
export function petals(c, t, x0, y0, w, h, n = 14, col = '#F7A8C8') {
  for (let i = 0; i < n; i++) {
    const sp = 0.25 + M.hash01(i, 41) * 0.2, ph = (t * sp + M.hash01(i, 42)) % 1;
    const x = x0 + M.hash01(i, 43) * w + Math.sin(t * 2.2 + i) * 30, y = y0 + ph * h, r = 9 + M.hash01(i, 44) * 7;
    c.save(); c.translate(x, y); c.rotate(t * 3 + i); c.globalAlpha = Math.min(1, Math.sin(ph * Math.PI) * 2);
    ell(c, 0, 0, r, r * 0.55); c.fillStyle = col; c.fill(); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); c.restore();
  }
}
// a wooden bucket with a rope handle (x,y = bottom centre, s = height)
export function bucket(c, x, y, s) {
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-s * 0.42, -s); c.lineTo(s * 0.42, -s); c.lineTo(s * 0.34, 0); c.lineTo(-s * 0.34, 0); c.closePath();
  c.fillStyle = '#A8723E'; c.fill(); c.lineWidth = s * 0.07; c.strokeStyle = INK; c.stroke();
  for (const yy of [-0.78, -0.22]) { c.beginPath(); c.moveTo(-s * 0.41 + (yy + 1) * 0.02 * s, s * yy); c.lineTo(s * 0.41 - (yy + 1) * 0.02 * s, s * yy); c.lineWidth = s * 0.08; c.strokeStyle = '#3A3A44'; c.stroke(); }
  ell(c, 0, -s, s * 0.42, s * 0.1); c.fillStyle = '#5FB8E8'; c.fill(); c.lineWidth = s * 0.05; c.strokeStyle = INK; c.stroke();
  c.beginPath(); c.moveTo(-s * 0.42, -s); c.quadraticCurveTo(0, -s * 1.7, s * 0.42, -s); c.lineWidth = s * 0.05; c.stroke();
  c.restore();
}
// a giant green stalk with leaves rising out of frame (x0,y0 base, to x1,y1 top)
export function stalk(c, x0, y0, x1, y1, s, t) {
  c.save(); c.lineCap = 'round';
  const mx = (x0 + x1) / 2 + s * 1.2, my = (y0 + y1) / 2;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.lineWidth = s * 0.5 + 10; c.strokeStyle = INK; c.stroke(); c.lineWidth = s * 0.5; c.strokeStyle = '#4FAE3A'; c.stroke();
  for (let i = 1; i < 5; i++) {
    const k = i / 5, u = 1 - k, px = u * u * x0 + 2 * u * k * mx + k * k * x1, py = u * u * y0 + 2 * u * k * my + k * k * y1, sd = i % 2 ? 1 : -1;
    c.save(); c.translate(px, py); c.rotate(sd * 0.9 - 0.3 + Math.sin(t * 3 + i) * 0.06); ell(c, sd * s * 0.75, 0, s * 0.8, s * 0.32);
    c.fillStyle = '#5CC045'; c.fill(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.restore();
  }
  c.restore();
}
