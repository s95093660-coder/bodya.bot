// Процедурные текстуры (canvas → THREE.CanvasTexture)
import * as THREE from './vendor/three.module.min.js';
export const R = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
let seed = 1; const rnd = () => R(seed++);
export function canvasTex(w, h, fn, { rep = [1, 1], srgb = true, aniso = 8 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); fn(x, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); t.anisotropy = aniso; return t;
}
const hex = (c, a = 1) => { const n = new THREE.Color(c); return `rgba(${n.r * 255 | 0},${n.g * 255 | 0},${n.b * 255 | 0},${a})`; };
function noise(x, w, h, n, col, s0, s1, a0, a1) { for (let i = 0; i < n; i++) { x.fillStyle = hex(col, a0 + rnd() * (a1 - a0)); const s = s0 + rnd() * (s1 - s0); x.fillRect(rnd() * w, rnd() * h, s, s); } }
// лён: плетение + шум
export const linen = (base, rep) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 2) { x.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.05})`; x.fillRect(0, y, w, 1); }
  for (let X = 0; X < w; X += 2) { x.fillStyle = `rgba(255,255,255,${0.03 + rnd() * 0.04})`; x.fillRect(X, 0, 1, h); }
  noise(x, w, h, 1500, '#000', 1, 3, 0.02, 0.06); noise(x, w, h, 800, '#fff', 1, 2, 0.02, 0.05);
}, { rep });
// вязка шарфа: «косички» V
export const knit = (base, rep) => canvasTex(128, 128, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) {
    const cx = c * 16 + 8, cy = r * 8;
    for (const s of [-1, 1]) { const g = x.createLinearGradient(cx, cy, cx + s * 7, cy + 8); g.addColorStop(0, 'rgba(255,255,255,0.18)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); x.fillStyle = g; x.beginPath(); x.ellipse(cx + s * 3.5, cy + 4, 3.6, 5, s * 0.6, 0, 7); x.fill(); }
  }
}, { rep });
// дерево: волокна
export const wood = (base, dark, rep, planks = 0) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { x.strokeStyle = hex(dark, 0.08 + rnd() * 0.18); x.lineWidth = 0.5 + rnd() * 2; x.beginPath(); const y0 = rnd() * h; x.moveTo(0, y0); for (let X = 0; X <= w; X += 16) x.lineTo(X, y0 + Math.sin(X * 0.03 + i) * 3 + (rnd() - 0.5) * 2); x.stroke(); }
  for (let i = 0; i < 3; i++) { const cx = rnd() * w, cy = rnd() * h; x.strokeStyle = hex(dark, 0.35); x.lineWidth = 1.2; for (let k = 1; k < 5; k++) { x.beginPath(); x.ellipse(cx, cy, k * 4, k * 1.8, 0, 0, 7); x.stroke(); } }
  if (planks) for (let k = 0; k <= planks; k++) { const y = k * h / planks; x.fillStyle = 'rgba(30,15,5,0.55)'; x.fillRect(0, y - 1.5, w, 3); x.fillStyle = 'rgba(255,230,190,0.12)'; x.fillRect(0, y + 1.5, w, 2); }
  noise(x, w, h, 900, '#000', 1, 2, 0.03, 0.08);
}, { rep });
// камень: кладка
export const stone = (rep, base = '#a39b90') => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#6f675e'; x.fillRect(0, 0, w, h);
  const rows = 8; for (let r = 0; r < rows; r++) { const bh = h / rows; let X = -(r % 2) * 40; while (X < w) { const bw = 70 + rnd() * 50; const v = (rnd() - 0.5) * 22; const c = new THREE.Color(base).offsetHSL((rnd() - 0.5) * 0.02, 0, v / 255); x.fillStyle = '#' + c.getHexString(); x.beginPath(); x.roundRect(X + 3, r * bh + 3, bw - 6, bh - 6, 8); x.fill();
    const g = x.createLinearGradient(0, r * bh, 0, r * bh + bh); g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.18)'); x.fillStyle = g; x.beginPath(); x.roundRect(X + 3, r * bh + 3, bw - 6, bh - 6, 8); x.fill(); X += bw; } }
  noise(x, w, h, 5000, '#000', 1, 3, 0.03, 0.1); noise(x, w, h, 2000, '#fff', 1, 2, 0.03, 0.08);
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(90,110,60,${0.08 + rnd() * 0.1})`; x.beginPath(); x.arc(rnd() * w, rnd() * h, 5 + rnd() * 20, 0, 7); x.fill(); }
}, { rep });
// черепица/шифер
export const slate = (rep) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#4a5866'; x.fillRect(0, 0, w, h);
  for (let r = 0; r < 12; r++) for (let c = -1; c < 10; c++) { const X = c * 28 + (r % 2) * 14, Y = r * 22; const v = (rnd() - 0.5) * 30; x.fillStyle = `rgb(${74 + v},${90 + v},${108 + v})`; x.beginPath(); x.roundRect(X + 1, Y, 26, 24, [0, 0, 10, 10]); x.fill(); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(X + 1, Y + 20, 26, 3); }
}, { rep });
// песок арены
export const sand = (rep) => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#d9b57c'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); const X = rnd() * w, Y = rnd() * h, r = 20 + rnd() * 70; x.fillStyle = rnd() < 0.5 ? 'rgba(160,120,70,0.10)' : 'rgba(255,235,190,0.10)'; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); }
  noise(x, w, h, 14000, '#6b4f2a', 1, 2, 0.05, 0.2); noise(x, w, h, 6000, '#fff3d6', 1, 2, 0.05, 0.25);
  for (let i = 0; i < 25; i++) { x.fillStyle = 'rgba(120,100,80,0.35)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 1.5 + rnd() * 3, 1 + rnd() * 2, rnd() * 3, 0, 7); x.fill(); }
}, { rep });
// трава
export const grass = (rep) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#7da34a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(60,100,30,0.15)' : 'rgba(170,200,90,0.15)'; x.beginPath(); x.arc(rnd() * w, rnd() * h, 10 + rnd() * 40, 0, 7); x.fill(); }
  for (let i = 0; i < 4000; i++) { x.strokeStyle = rnd() < 0.5 ? 'rgba(50,90,25,0.4)' : 'rgba(180,210,110,0.35)'; x.lineWidth = 1; const X = rnd() * w, Y = rnd() * h; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (rnd() - 0.5) * 3, Y - 3 - rnd() * 4); x.stroke(); }
}, { rep });
// сено / солома
export const hay = (rep) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#d8b04a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const v = rnd(); x.strokeStyle = v < 0.33 ? 'rgba(150,105,30,0.55)' : v < 0.66 ? 'rgba(255,230,140,0.55)' : 'rgba(200,160,60,0.6)'; x.lineWidth = 1 + rnd(); const X = rnd() * w, Y = rnd() * h, a = rnd() * Math.PI, l = 8 + rnd() * 22; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); }
}, { rep });
// металл: лёгкие царапины для roughnessMap
export const scratches = (rep) => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${rnd() < 0.5 ? '255,255,255' : '0,0,0'},${0.1 + rnd() * 0.25})`; x.lineWidth = 0.6; const X = rnd() * w, Y = rnd() * h, a = rnd() * 6.28, l = 5 + rnd() * 40; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); }
  noise(x, w, h, 3000, '#000', 1, 2, 0.04, 0.12);
}, { rep, srgb: false });
// шерсть плаща
export const wool = (base, rep) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,200,180,0.06)'; const X = rnd() * w, Y = rnd() * h; x.fillRect(X, Y, 1 + rnd() * 2, 1); }
  for (let X = 0; X < w; X += 3) { x.fillStyle = 'rgba(0,0,0,0.04)'; x.fillRect(X, 0, 1, h); }
}, { rep });
// знамя с эмблемой (солнце / дубовый лист / полосы)
export const banner = (bg, fg, kind) => canvasTex(256, 512, (x, w, h) => {
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  x.fillStyle = 'rgba(0,0,0,0.12)'; for (let X = 0; X < w; X += 3) x.fillRect(X, 0, 1, h);
  x.fillStyle = fg; x.strokeStyle = fg;
  if (kind === 'sun') { x.beginPath(); x.arc(128, 210, 50, 0, 7); x.fill(); x.lineWidth = 12; x.lineCap = 'round'; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; x.beginPath(); x.moveTo(128 + Math.cos(a) * 66, 210 + Math.sin(a) * 66); x.lineTo(128 + Math.cos(a) * 96, 210 + Math.sin(a) * 96); x.stroke(); } }
  else if (kind === 'leaf') { x.save(); x.translate(128, 220); x.beginPath(); x.moveTo(0, -110); for (let k = 0; k <= 8; k++) { const y = -110 + k * 26, s = k % 2 ? 62 : 40; x.quadraticCurveTo(s * 1.1, y + 6, s * (k === 8 ? 0.1 : 0.7), y + 13); } for (let k = 8; k >= 0; k--) { const y = -110 + k * 26, s = k % 2 ? 62 : 40; x.quadraticCurveTo(-s * 1.1, y + 6, -s * 0.7, y - 13); } x.fill(); x.fillRect(-5, 100, 10, 50); x.restore(); }
  else { for (let k = 0; k < 4; k++) x.fillRect(0, 60 + k * 100, w, 40); }
  // зубцы снизу
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(0, h); x.lineTo(w / 2, h - 70); x.lineTo(w, h); x.fill();
  x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(255,220,120,0.9)'; x.fillRect(0, 0, w, 10);
}, { rep: [1, 1] });
// стёганый гамбезон: вертикальные полосы-стёжки (horiz=true — кольца поперёк рукава)
export const quilt = (base, line, rep, horiz = false) => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = base; x.fillRect(0, 0, w, h);
  const N = 12, s = w / N;
  for (let i = 0; i < N; i++) { const g = horiz ? x.createLinearGradient(0, i * s, 0, i * s + s) : x.createLinearGradient(i * s, 0, i * s + s, 0); g.addColorStop(0, 'rgba(0,0,0,0.16)'); g.addColorStop(0.35, 'rgba(255,255,255,0.10)'); g.addColorStop(0.75, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.2)'); x.fillStyle = g; horiz ? x.fillRect(0, i * s, w, s) : x.fillRect(i * s, 0, s, h);
    x.fillStyle = line; horiz ? x.fillRect(0, i * s, w, 3) : x.fillRect(i * s, 0, 3, h); }
  for (let i = 0; i < 1200; i++) { x.fillStyle = `rgba(80,50,30,${0.04 + rnd() * 0.06})`; x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1); }
}, { rep });
