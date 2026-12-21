// Плоские 2D-персонажи (как в оригинале): белая голова-круг, толстая чёрная обводка, ножки-палочки.
// Рисуются в canvas 512×1024 (ступни в точке 256,1000) и ставятся в 3D-сцену плоскостью, развёрнутой к камере.
import * as THREE from './vendor/three.module.min.js';
const INK = '#141010', PI = Math.PI;
const CW = 512, CH = 1024, FX = 256, FY = 1000;
// раскладка: ноги 240, корпус 250, голова R 118
const LEG = 240, BODY = 250, HR = 118;

export const DESIGNS = {
  ENG: { hat: 'striped', hair: '#7A4A2A', body: 'eng', bodyW: 168, legs: 1 },
  BOSS: { hat: 'bowler', hatC: '#2B2B30', hair: '#9A9196', body: 'boss', bodyW: 196, legs: 1 },
  RICH: { hat: 'top', hair: '#2a2228', body: 'rich', bodyW: 150, legs: 1.3 },
  COND: { hat: 'conductor', hair: '#9A9196', body: 'cond', bodyW: 168, legs: 1 },
  PASS: { hat: 'bowler', hatC: '#3D3C48', hair: '#4a3a36', body: 'coat', coat: '#7A5A3A', bodyW: 170, legs: 1, glasses: 1, mustache: 1 },
  READER: { hat: 'bowler', hatC: '#8A8A90', hair: '#7A4A2A', body: 'coat', coat: '#6B4E36', bodyW: 170, legs: 1 },
  COWBOY: { hat: 'cowboy', hatC: '#B88A50', hair: '#5a3a22', body: 'vest', bodyW: 160, legs: 1 },
  W1: { hat: 'cowboy', hatC: '#7A5A3A', hair: '#5a3a22', body: 'shirt', shirt: '#B8A070', bodyW: 160, legs: 1 },
  W2: { hat: 'flat', hatC: '#5E6B3A', hair: '#2a1a12', body: 'shirt', shirt: '#6A7A44', bodyW: 160, legs: 1, mustache: 1, cig: 1 },
  W3: { hat: 'bowler', hatC: '#6B4A2E', hair: '#e8e0d8', body: 'plaid', bodyW: 170, legs: 1, beard: 1 },
};

function ol(x, w = 9) { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = 'round'; x.lineCap = 'round'; }
function limb(x, a, b, c, w = 11) { ol(x, w); x.beginPath(); x.moveTo(a[0], a[1]); if (c) x.lineTo(c[0], c[1]); x.lineTo(b[0], b[1]); x.stroke(); }
function dot(x, p, r, col = INK) { x.fillStyle = col; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); }
const rot = (p, o, a) => { const c = Math.cos(a), s = Math.sin(a), dx = p[0] - o[0], dy = p[1] - o[1]; return [o[0] + dx * c - dy * s, o[1] + dx * s + dy * c]; };

// рука: плечо sh, угол a (0 — вниз, + — вперёд/в сторону от тела), локоть e
function arm(x, sh, side, a, e, L = 120) {
  const el = [sh[0] + side * Math.sin(a) * L, sh[1] + Math.cos(a) * L];
  const a2 = a + e; const hd = [el[0] + side * Math.sin(a2) * L * 0.9, el[1] + Math.cos(a2) * L * 0.9];
  limb(x, sh, hd, el); dot(x, hd, 13); return hd;
}
function leg(x, hip, ph, k = 0, L = LEG) { // ph — угол бедра, k — сгиб колена
  const kn = [hip[0] + Math.sin(ph) * L * 0.5, hip[1] + Math.cos(ph) * L * 0.5];
  const ft = [kn[0] + Math.sin(ph - k) * L * 0.5, kn[1] + Math.cos(ph - k) * L * 0.5];
  limb(x, hip, ft, kn, 12); x.fillStyle = INK; x.beginPath(); x.ellipse(ft[0] + 10, ft[1] - 4, 20, 10, 0, 0, 7); x.fill(); return ft;
}

function bodyShape(x, d, cx, top, bot) {
  const w = d.bodyW;
  x.beginPath(); x.moveTo(cx - w * 0.36, top); x.bezierCurveTo(cx - w * 0.62, top + 40, cx - w * 0.6, bot - 20, cx - w * 0.42, bot);
  x.lineTo(cx + w * 0.42, bot); x.bezierCurveTo(cx + w * 0.6, bot - 20, cx + w * 0.62, top + 40, cx + w * 0.36, top); x.closePath();
}
function drawBody(x, d, cx, top, bot, P) {
  const w = d.bodyW, mid = (top + bot) / 2;
  const fill = c => { bodyShape(x, d, cx, top, bot); x.fillStyle = c; x.fill(); };
  const stroke = () => { bodyShape(x, d, cx, top, bot); ol(x); x.stroke(); };
  if (d.body === 'eng') {
    // штаны
    x.fillStyle = '#5A3E2E'; x.beginPath(); x.roundRect(cx - w * 0.4, bot - 50, w * 0.8, 60, 14); x.fill(); ol(x, 7); x.stroke();
    fill('#3BBBC2');
    x.save(); bodyShape(x, d, cx, top, bot); x.clip();
    x.fillStyle = '#2E9CA3'; x.fillRect(cx - w * 0.7, bot - 70, w * 1.4, 70); // низ куртки темнее
    x.fillStyle = '#1F7F86'; [[-0.3, mid + 10], [0.12, mid + 10]].forEach(([u, y]) => { x.fillRect(cx + u * w, y, w * 0.2, 36); }); // карманы
    ol(x, 4); x.strokeStyle = '#1F7F86'; x.beginPath(); x.moveTo(cx, top + 30); x.lineTo(cx, bot - 70); x.stroke();
    x.fillStyle = '#F2C94C'; for (let i = 0; i < 4; i++) dot(x, [cx + 8, top + 50 + i * 34], 5, '#14303a');
    x.fillStyle = '#3A2A20'; [-1, 1].forEach(s => x.fillRect(cx + s * w * 0.22 - 8, top, 16, bot - top)); // подтяжки
    [-1, 1].forEach(s => dot(x, [cx + s * w * 0.22, mid + 40], 7, '#F2C94C'));
    x.restore(); stroke();
    // бандана в горох
    x.fillStyle = '#D44632'; x.beginPath(); x.moveTo(cx - 56, top - 4); x.lineTo(cx + 56, top - 4); x.lineTo(cx, top + 62); x.closePath(); x.fill(); ol(x, 6); x.stroke();
    x.fillStyle = '#F4E9E0'; [[-30, 8], [0, 10], [28, 8], [-14, 30], [14, 30], [0, 48]].forEach(([a, b]) => dot(x, [cx + a, top + b], 4, '#F4E9E0'));
  } else if (d.body === 'boss') {
    fill('#D9A62E'); x.save(); bodyShape(x, d, cx, top, bot); x.clip();
    x.fillStyle = '#A87A18'; x.fillRect(cx + w * 0.25, top, w * 0.4, bot - top);
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(cx - 30, top); x.lineTo(cx + 30, top); x.lineTo(cx, top + 70); x.closePath(); x.fill();
    ol(x, 5); x.beginPath(); x.moveTo(cx - 30, top); x.lineTo(cx, top + 70); x.lineTo(cx + 30, top); x.stroke();
    for (let i = 0; i < 3; i++) [-1, 1].forEach(s => dot(x, [cx + s * 28, top + 100 + i * 36], 7, '#F2C94C'));
    x.strokeStyle = '#E8B83A'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 40, mid + 20); x.quadraticCurveTo(cx, mid + 50, cx + 50, mid + 10); x.stroke();
    x.restore(); stroke();
    x.fillStyle = INK; x.beginPath(); x.moveTo(cx, top + 10); x.lineTo(cx - 22, top - 2); x.lineTo(cx - 22, top + 22); x.closePath(); x.moveTo(cx, top + 10); x.lineTo(cx + 22, top - 2); x.lineTo(cx + 22, top + 22); x.closePath(); x.fill();
  } else if (d.body === 'rich') {
    const c = P.velvet ? '#6E4A7A' : '#1F1D27';
    fill(c); x.save(); bodyShape(x, d, cx, top, bot); x.clip();
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(cx - 26, top); x.lineTo(cx + 26, top); x.lineTo(cx, top + 90); x.closePath(); x.fill();
    x.fillStyle = '#C8302A'; x.beginPath(); x.moveTo(cx - 8, top + 6); x.lineTo(cx + 8, top + 6); x.lineTo(cx + 5, top + 70); x.lineTo(cx, top + 80); x.lineTo(cx - 5, top + 70); x.closePath(); x.fill();
    x.strokeStyle = '#E2B33E'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 26, top); x.lineTo(cx - 6, top + 100); x.moveTo(cx + 26, top); x.lineTo(cx + 6, top + 100); x.stroke();
    for (let i = 0; i < 4; i++) dot(x, [cx - 18, top + 110 + i * 30], 6, '#E2B33E');
    x.restore(); stroke();
  } else if (d.body === 'cond') {
    fill('#2B4A8E'); x.save(); bodyShape(x, d, cx, top, bot); x.clip();
    x.fillStyle = '#1f3a72'; x.fillRect(cx + w * 0.25, top, w * 0.4, bot - top);
    for (let i = 0; i < 4; i++) [-1, 1].forEach(s => dot(x, [cx + s * 26, top + 40 + i * 36], 7, '#F2C94C'));
    x.fillStyle = INK; x.fillRect(cx - w, mid + 50, w * 2, 18); x.fillStyle = '#F2C94C'; x.fillRect(cx - 14, mid + 48, 28, 22);
    x.restore(); stroke();
  } else if (d.body === 'coat' || d.body === 'vest' || d.body === 'shirt' || d.body === 'plaid') {
    const base = d.body === 'coat' ? d.coat : d.body === 'vest' ? '#E8DCC0' : d.body === 'plaid' ? '#A83A2A' : d.shirt;
    fill(base); x.save(); bodyShape(x, d, cx, top, bot); x.clip();
    if (d.body === 'plaid') { x.strokeStyle = 'rgba(30,10,10,0.45)'; x.lineWidth = 6; for (let i = -6; i < 8; i++) { x.beginPath(); x.moveTo(cx + i * 30, top); x.lineTo(cx + i * 30, bot); x.moveTo(cx - w, top + i * 30 + 100); x.lineTo(cx + w, top + i * 30 + 100); x.stroke(); } }
    if (d.body === 'vest') { x.fillStyle = '#5A3A22'; x.fillRect(cx - w, top, w * 0.75, bot - top); x.fillRect(cx + w * 0.25, top, w, bot - top); x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(cx, top); x.lineTo(cx, top + 60); x.stroke(); }
    if (d.body === 'coat') { x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(cx + w * 0.2, top, w, bot - top); ol(x, 5); x.beginPath(); x.moveTo(cx - 30, top); x.lineTo(cx, top + 80); x.lineTo(cx + 30, top); x.stroke(); }
    x.restore(); stroke();
  }
}

function drawHead(x, d, c, P) {
  const f = P.face || {}, r = HR;
  // волосы-вихры по бокам
  x.fillStyle = d.hair; [-1, 1].forEach(s => { x.beginPath(); x.moveTo(c[0] + s * r * 0.82, c[1] - r * 0.5); x.lineTo(c[0] + s * r * 1.08, c[1] - r * 0.25); x.lineTo(c[0] + s * r * 0.98, c[1] - r * 0.05); x.lineTo(c[0] + s * r * 1.1, c[1] + r * 0.12); x.lineTo(c[0] + s * r * 0.9, c[1] + r * 0.3); x.closePath(); x.fill(); ol(x, 6); x.stroke(); });
  if (d.beard) { x.fillStyle = '#f4f0ea'; x.beginPath(); x.ellipse(c[0], c[1] + r * 0.55, r * 0.75, r * 0.7, 0, 0, PI); x.fill(); ol(x, 7); x.stroke(); }
  const col = P.purple ? `rgb(${255 - 132 * P.purple | 0},${255 - 192 * P.purple | 0},${255 - 95 * P.purple | 0})` : '#ffffff';
  x.fillStyle = col; x.beginPath(); x.arc(c[0], c[1], r, 0, 7); x.fill(); ol(x, 10); x.stroke();
  if (d.beard) { x.fillStyle = '#f4f0ea'; x.beginPath(); x.ellipse(c[0], c[1] + r * 0.5, r * 0.6, r * 0.42, 0, 0, PI); x.fill(); ol(x, 5); x.stroke(); }
  // лицо смещается по взгляду
  const lx = (f.lookX || 0) * 18, ly = (f.lookY || 0) * 12, fc = [c[0] + lx, c[1] + ly];
  const ey = fc[1] - 2, ex = 38, e = f.eyes || 'dot';
  x.fillStyle = INK; x.strokeStyle = INK;
  for (const s of [-1, 1]) {
    const p = [fc[0] + s * ex, ey];
    if (e === 'smug') { x.beginPath(); x.ellipse(p[0], p[1] + 3, 9, 8, 0, 0, PI); x.fill(); ol(x, 6); x.beginPath(); x.moveTo(p[0] - 14, p[1]); x.lineTo(p[0] + 14, p[1]); x.stroke(); }
    else if (e === 'wide' || e === 'shock') { x.fillStyle = '#fff'; x.beginPath(); x.arc(p[0], p[1], e === 'shock' ? 22 : 18, 0, 7); x.fill(); ol(x, 6); x.stroke(); dot(x, [p[0] + lx * 0.2, p[1]], e === 'shock' ? 5 : 7); }
    else if (e === 'closed') { ol(x, 6); x.beginPath(); x.arc(p[0], p[1] + 8, 14, PI * 1.15, PI * 1.85); x.stroke(); }
    else if (e === 'wink' && s > 0) { ol(x, 6); x.beginPath(); x.arc(p[0], p[1] + 8, 14, PI * 1.15, PI * 1.85); x.stroke(); }
    else { x.beginPath(); x.ellipse(p[0], p[1], 8, 10, 0, 0, 7); x.fill(); }
    // брови
    const b = f.brow ?? 0; ol(x, 7); x.beginPath();
    const by = p[1] - 26 - (e === 'wide' || e === 'shock' ? 8 : 0) - (f.raise && s > 0 ? 10 : 0);
    x.beginPath(); x.moveTo(p[0] - 16, by + (s < 0 ? -b * 9 : b * 9)); x.lineTo(p[0] + 16, by + (s < 0 ? b * 9 : -b * 9)); x.stroke();
  }
  if (d.glasses) { ol(x, 6); [-1, 1].forEach(s => { x.fillStyle = '#fff'; x.beginPath(); x.arc(fc[0] + s * ex, ey, 24, 0, 7); x.fill(); x.stroke(); dot(x, [fc[0] + s * ex, ey], 6); }); x.beginPath(); x.moveTo(fc[0] - ex + 24, ey); x.lineTo(fc[0] + ex - 24, ey); x.stroke(); }
  // рот
  const m = f.mouth || 'line', my = fc[1] + 46;
  ol(x, 6);
  if (m === 'line') { x.beginPath(); x.moveTo(fc[0] - 12, my); x.lineTo(fc[0] + 12, my); x.stroke(); }
  else if (m === 'smile') { x.beginPath(); x.arc(fc[0], my - 14, 20, 0.25 * PI, 0.75 * PI); x.stroke(); }
  else if (m === 'frown') { x.beginPath(); x.arc(fc[0], my + 14, 14, 1.25 * PI, 1.75 * PI); x.stroke(); }
  else if (m === 'wavy') { x.beginPath(); x.moveTo(fc[0] - 18, my); x.quadraticCurveTo(fc[0] - 9, my - 8, fc[0], my); x.quadraticCurveTo(fc[0] + 9, my + 8, fc[0] + 18, my); x.stroke(); }
  else if (m === 'grin' || m === 'teeth') { const w = m === 'grin' ? 40 : 30, h = m === 'grin' ? 26 : 22; x.fillStyle = '#fff'; x.beginPath(); if (m === 'grin') { x.moveTo(fc[0] - w, my - 8); x.quadraticCurveTo(fc[0], my + h * 1.6, fc[0] + w, my - 8); x.closePath(); } else x.roundRect(fc[0] - w, my - h / 2, w * 2, h, 6); x.fill(); x.stroke();
    x.lineWidth = 3.5; x.beginPath(); for (let i = -2; i <= 2; i++) { x.moveTo(fc[0] + i * w / 3, my - (m === 'grin' ? 8 : h / 2)); x.lineTo(fc[0] + i * w / 3, my + (m === 'grin' ? h * 0.5 : h / 2)); } if (m === 'teeth') { x.moveTo(fc[0] - w, my); x.lineTo(fc[0] + w, my); } x.stroke(); }
  else if (m === 'o') { x.fillStyle = '#5a1612'; x.beginPath(); x.ellipse(fc[0], my + 4, 14, 18, 0, 0, 7); x.fill(); x.stroke(); }
  else if (m === 'open') { x.fillStyle = '#5a1612'; x.beginPath(); x.moveTo(fc[0] - 22, my - 6); x.quadraticCurveTo(fc[0], my + 34, fc[0] + 22, my - 6); x.closePath(); x.fill(); x.stroke(); }
  if (d.mustache) { x.fillStyle = INK; x.beginPath(); x.moveTo(fc[0], my - 12); x.bezierCurveTo(fc[0] - 14, my - 24, fc[0] - 34, my - 4, fc[0] - 28, my - 18); x.bezierCurveTo(fc[0] - 22, my - 4, fc[0] - 6, my - 8, fc[0], my - 10); x.bezierCurveTo(fc[0] + 6, my - 8, fc[0] + 22, my - 4, fc[0] + 28, my - 18); x.bezierCurveTo(fc[0] + 34, my - 4, fc[0] + 14, my - 24, fc[0], my - 12); x.fill(); }
  if (d.cig) { x.fillStyle = '#fff'; x.save(); x.translate(fc[0] + 18, my + 2); x.rotate(0.2); x.fillRect(0, -4, 34, 8); x.restore(); }
  if (f.sweat) { x.fillStyle = '#8FD0F5'; const sx = c[0] - r * 0.62, sy = c[1] - r * 0.35; x.beginPath(); x.moveTo(sx, sy - 22); x.quadraticCurveTo(sx + 15, sy, sx, sy + 10); x.quadraticCurveTo(sx - 15, sy, sx, sy - 22); x.fill(); ol(x, 4); x.stroke(); }
}

function drawHat(x, d, c, P) {
  if (P.hatOff) return;
  const r = HR; x.save(); x.translate(c[0], c[1] - r * 0.6); x.scale(1.14, 1.14); x.rotate(P.hatTilt || 0); if (P.hatLift) x.translate(P.hatLift[0], P.hatLift[1]);
  ol(x, 8);
  if (d.hat === 'striped') {
    x.beginPath(); x.moveTo(-r * 0.95, 10); x.bezierCurveTo(-r * 0.95, -r * 0.55, r * 0.95, -r * 0.55, r * 0.95, 10); x.closePath();
    x.save(); x.clip(); x.fillStyle = '#DEECFB'; x.fillRect(-r, -r, 2 * r, 2 * r); x.fillStyle = '#4D6BA0'; for (let i = -8; i <= 8; i++) x.fillRect(i * 13 - 3, -r, 7, 2 * r); x.restore(); x.stroke();
    x.fillStyle = '#4D6BA0'; x.beginPath(); x.ellipse(r * 0.45, 12, r * 0.55, 12, 0.05, 0, 7); x.fill(); x.stroke(); dot(x, [0, -r * 0.4], 8, '#4D6BA0');
  } else if (d.hat === 'bowler') {
    x.fillStyle = d.hatC; x.beginPath(); x.ellipse(0, 8, r * 1.0, 20, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-r * 0.7, 6); x.bezierCurveTo(-r * 0.75, -r * 0.95, r * 0.75, -r * 0.95, r * 0.7, 6); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.18)'; x.beginPath(); x.ellipse(-r * 0.25, -r * 0.4, 20, 10, -0.5, 0, 7); x.fill();
  } else if (d.hat === 'top') {
    x.fillStyle = '#1E1C24'; x.beginPath(); x.ellipse(0, 8, r * 0.95, 18, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.roundRect(-r * 0.62, -r * 1.25, r * 1.24, r * 1.3, 8); x.fill(); x.stroke();
    x.fillStyle = '#E2B33E'; x.fillRect(-r * 0.62 + 4, -22, r * 1.24 - 8, 20);
  } else if (d.hat === 'conductor') {
    x.fillStyle = '#2F4F9A'; x.beginPath(); x.moveTo(-r * 0.85, -r * 0.5); x.lineTo(r * 0.85, -r * 0.5); x.lineTo(r * 0.7, 10); x.lineTo(-r * 0.7, 10); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#F2C94C'; x.fillRect(-r * 0.7, -8, r * 1.4, 8); dot(x, [0, -r * 0.25], 11, '#F2C94C');
    x.fillStyle = INK; x.beginPath(); x.ellipse(0, 16, r * 0.75, 14, 0, 0, PI); x.fill();
  } else if (d.hat === 'cowboy') {
    x.fillStyle = d.hatC; x.beginPath(); x.moveTo(-r * 1.2, 0); x.quadraticCurveTo(0, 34, r * 1.2, 0); x.quadraticCurveTo(0, 18, -r * 1.2, 0); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-r * 0.6, 8); x.lineTo(-r * 0.55, -r * 0.7); x.quadraticCurveTo(0, -r * 0.5, r * 0.55, -r * 0.7); x.lineTo(r * 0.6, 8); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#3a2416'; x.fillRect(-r * 0.58, -14, r * 1.16, 14);
  } else if (d.hat === 'flat') {
    x.fillStyle = d.hatC; x.beginPath(); x.moveTo(-r * 0.95, 10); x.bezierCurveTo(-r * 0.9, -r * 0.5, r * 0.9, -r * 0.5, r * 0.95, 10); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(r * 0.4, 12, r * 0.5, 10, 0, 0, 7); x.fill(); x.stroke();
  }
  x.restore();
}

// P: { face, purple, steam, armL:[a,e], armR:[a,e], legL:[ph,k], legR:[ph,k], lean, bob, prop, velvet, hatOff, hatTilt, sit }
export function drawChar(x, type, P = {}) {
  const d = DESIGNS[type];
  x.clearRect(0, 0, CW, CH);
  if (P.crouch) { P = { ...P, sit: 0, legL: P.legL || [1.0, 2.0], legR: P.legR || [-0.5, -1.6] }; }
  x.save(); x.translate(FX, FY + (P.bob || 0)); x.rotate(P.lean || 0); x.translate(-FX, -FY);
  const LL = LEG * d.legs * (P.sit ? 0.8 : 1), hipY = FY - LL + (P.crouch ? LL * 0.38 : 0), top = hipY - BODY, hc = [FX, top - HR + 30];
  const hip = [FX, hipY - 10];
  // ноги
  const lL = P.legL || [0.08, 0], lR = P.legR || [-0.08, 0];
  if (P.sit) { leg(x, [FX - 34, hipY - 10], 0.15 + (lL[0] || 0), 0, LL); leg(x, [FX + 34, hipY - 10], -0.05 + (lR[0] || 0), 0, LL); }
  else { leg(x, [FX - 30, hipY - 10], lL[0], lL[1], LL); leg(x, [FX + 30, hipY - 10], lR[0], lR[1], LL); }
  // руки
  const aL = P.armL || [0.25, -0.1], aR = P.armR || [0.25, -0.1];
  const sh = s => [FX + s * d.bodyW * 0.38, top + 40];
  drawBody(x, d, FX, top, hipY, P);
  const hL = arm(x, sh(-1), -1, aL[0], aL[1]), hR = arm(x, sh(1), 1, aR[0], aR[1]);
  // реквизит
  if (P.prop === 'cane' || (type === 'BOSS' && P.prop !== 'none')) { ol(x, 7); x.strokeStyle = '#C99A3A'; x.lineWidth = 8; x.beginPath(); x.moveTo(hR[0], hR[1] - 10); x.lineTo(hR[0] + 10, FY); x.stroke(); dot(x, [hR[0] - 2, hR[1] - 16], 12, '#C99A3A'); }
  if (P.prop === 'saw') { x.save(); x.translate(hR[0], hR[1]); x.rotate(P.sawA || 0.3); x.fillStyle = '#c9ccd4'; x.fillRect(0, -8, 150, 16); ol(x, 5); x.strokeRect(0, -8, 150, 16); x.strokeStyle = INK; x.lineWidth = 7; x.beginPath(); x.moveTo(0, -8); x.lineTo(20, -60); x.lineTo(150, -60); x.lineTo(150, -8); x.stroke(); x.fillStyle = '#8a3a2a'; x.fillRect(-26, -18, 30, 36); x.restore(); }
  if (P.prop === 'cup') { x.fillStyle = '#fff'; x.beginPath(); x.roundRect(hR[0] - 18, hR[1] - 30, 36, 30, 6); x.fill(); ol(x, 5); x.stroke(); }
  if (P.prop === 'paper') { x.save(); x.translate(FX, top + 120); x.fillStyle = '#EFE6D2'; x.fillRect(-120, -60, 240, 320); ol(x, 6); x.strokeRect(-120, -60, 240, 320); x.fillStyle = INK; x.textAlign = 'center'; x.font = 'italic 22px serif'; x.fillText('The Red Mesa Herald', 0, -28); x.fillRect(-100, -18, 200, 3); x.font = 'bold 34px serif'; x.fillText('THE CLICKETY', 0, 22); x.fillText('CLACK LINE!', 0, 60); ol(x, 3); x.strokeRect(-80, 90, 160, 120); x.beginPath(); x.moveTo(-60, 180); x.lineTo(50, 180); x.lineTo(50, 130); x.lineTo(10, 130); x.lineTo(10, 150); x.lineTo(-60, 150); x.closePath(); x.stroke(); x.beginPath(); x.arc(-40, 190, 12, 0, 7); x.arc(30, 190, 12, 0, 7); x.stroke(); x.restore(); dot(x, [FX - 120, top + 160], 13); dot(x, [FX + 120, top + 160], 13); }
  drawHead(x, d, hc, P);
  drawHat(x, d, hc, P);
  if (P.steam) { const k = P.steam; [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) { const px = hc[0] + s * (HR + 20 + i * 26 + k * 20), py = hc[1] - 50 - i * 22; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, 22 - i * 3, 0, 7); x.arc(px + 18 * s, py - 8, 18 - i * 2, 0, 7); x.fill(); ol(x, 5); x.stroke(); } }); }
  x.restore();
}

// спрайт для 3D: плоскость высотой h (м), ступни в точке position
export function makeSprite(type, h = 1.75) {
  const c = document.createElement('canvas'); c.width = CW * 1.5; c.height = CH * 1.5; const x = c.getContext('2d'); x.scale(1.5, 1.5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(h * CW / CH, h); geo.translate(0, h / 2 - h * (CH - FY) / CH, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: true, side: THREE.DoubleSide, toneMapped: false, fog: false }));
  const g = new THREE.Group(); g.add(m);
  // мягкая тень-эллипс
  const sh = new THREE.Mesh(new THREE.CircleGeometry(h * 0.16, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.01; sh.scale.set(1.4, 0.7, 1); g.add(sh);
  let key = '';
  return { g, m, sh, set(P = {}, cam, full) { const k = JSON.stringify(P); if (k !== key) { key = k; drawChar(x, type, P); t.needsUpdate = true; } if (cam) { const p = g.getWorldPosition(new THREE.Vector3()); if (full) { m.quaternion.copy(cam.quaternion); m.rotation.z = 0; } else { m.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - g.rotation.y, 0); } } } };
}
