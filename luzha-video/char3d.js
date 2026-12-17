// Объёмные персонажи «Бриллианты на дне бассейна» (на основе вестерна): большая светлая голова с жирным контуром, большие глаза,
// тело-«колышек» с нарисованной одеждой (жилет со звездой, пиджак с платком, фартук, сюртук, платье),
// шляпы (ковбойская, цилиндр), тонкие чёрные руки и ноги. API: { g, m, sh, set(P), face(cam) }.
import * as THREE from './vendor/three.module.min.js';
import { SPRITES, toon, INKC } from './world.js';
import { C_face } from './face.js';
const PI = Math.PI; const lerp0 = (a, b, k) => a + (b - a) * k;
const INKM = () => new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
function hull(m, k = 1.06) { const o = new THREE.Mesh(m.geometry, INKM()); o.scale.setScalar(k); m.add(o); return m; }
const BIG = { eyes: 'big', mouth: 'smile', brows: 'calm' };
export const CH = {
  MAN: { skin: '#6E4128', hair: 'short', hairC: '#141012', body: 'puffer', cloth: '#1E2B52', pants: '#1F5FE0', shoes: '#F4F4F6', sleeve: '#1E2B52', face: { ...BIG, mouth: 'smile', brows: 'calm' } },
  BOY: { skin: '#F6D8BE', hair: 'curly', hairC: '#7A4420', body: 'sweater', cloth: '#F4C21C', pants: '#2F6AD8', shoes: '#E8302A', sleeve: '#F4C21C', sack: 0, face: { ...BIG, mouth: 'smile', brows: 'calm' } },
  DED: { skin: '#F2D0B0', hair: 'bald', hairC: '#E8E8E8', beard: '#F4F4F4', must: '#F4F4F4', hat: 'cowboy', hatC: '#8A5A2A', body: 'plaid', cloth: '#B8302A', pants: '#5A4630', shoes: '#3A2A1E', sleeve: '#B8302A', face: { ...BIG, mouth: 'flat', brows: 'angry' } },
  P1: { skin: '#F2D0B0', hair: 'short', hairC: '#2A1A10', body: 'sweater', cloth: '#3AA05A', pants: '#2A2A34', shoes: '#F2F2F2', sleeve: '#3AA05A', sack: 1, face: { ...BIG, mouth: 'flat' } },
  P2: { skin: '#E8C0A0', hair: 'bun', hairC: '#C86A2A', body: 'sweater', cloth: '#E8506A', pants: '#3A4A8A', shoes: '#2A2A2A', sleeve: '#E8506A', sack: 1, face: { ...BIG, mouth: 'smile' } },
  P3: { skin: '#D8A880', hair: 'bowl', hairC: '#1A1210', body: 'sweater', cloth: '#3A7AD8', pants: '#5A4A3A', shoes: '#E8E0D0', sleeve: '#3A7AD8', cap: '#E8302A', sack: 1, face: { ...BIG, mouth: 'grin' } },
  P4: { skin: '#F2D0B0', hair: 'messy', hairC: '#D8B060', body: 'plaid', cloth: '#E8902A', pants: '#2A3A5A', shoes: '#4A2A1A', sleeve: '#E8902A', sack: 1, face: { ...BIG, mouth: 'flat', brows: 'focus' } },
};
function bodyTex(d) { // развёртка тела: u — по кругу (перед в центре), v — сверху вниз на холсте
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = d.cloth; x.fillRect(0, 0, 512, 256); const ink = '#16110d'; x.lineJoin = x.lineCap = 'round';
  const star = (cx, cy, r) => { x.fillStyle = '#E8C040'; x.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 - PI / 2, rr = i % 2 ? r * 0.5 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 2.5; x.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 - PI / 2; x.fillStyle = '#E8C040'; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.4, 0, 7); x.fill(); x.stroke(); } };
  const belt = (y) => { x.fillStyle = '#3A2414'; x.fillRect(0, y, 512, 22); x.fillStyle = '#C8A040'; for (let i = 0; i < 512; i += 22) { x.fillRect(i + 6, y + 4, 8, 14); } x.fillStyle = '#D8B040'; x.fillRect(240, y - 2, 32, 26); x.strokeStyle = ink; x.lineWidth = 2; x.strokeRect(240, y - 2, 32, 26); };
  if (d.body === 'vest') { x.fillStyle = d.shirt; x.fillRect(200, 0, 112, 256); x.fillStyle = 'rgba(0,0,0,0.12)'; for (let i = 0; i < 4; i++) x.beginPath(), x.arc(256, 40 + i * 34, 4, 0, 7), x.fill();
    x.fillStyle = d.cloth; x.beginPath(); x.moveTo(0, 0); x.lineTo(222, 0); x.lineTo(240, 200); x.lineTo(0, 200); x.fill(); x.beginPath(); x.moveTo(512, 0); x.lineTo(290, 0); x.lineTo(272, 200); x.lineTo(512, 200); x.fill();
    x.strokeStyle = ink; x.lineWidth = 3; x.beginPath(); x.moveTo(222, 0); x.lineTo(240, 200); x.moveTo(290, 0); x.lineTo(272, 200); x.stroke(); star(300, 84, 24); belt(196);
    x.fillStyle = '#9A8A70'; x.fillRect(0, 218, 512, 38); }
  else if (d.body === 'jacket') { x.fillStyle = '#EDE6DA'; x.beginPath(); x.moveTo(214, 0); x.lineTo(298, 0); x.lineTo(256, 120); x.closePath(); x.fill();
    x.fillStyle = d.scarf; x.beginPath(); x.moveTo(196, 0); x.lineTo(316, 0); x.lineTo(256, 70); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke();
    x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(214, 0); x.lineTo(256, 120); x.lineTo(298, 0); x.moveTo(256, 120); x.lineTo(256, 256); x.stroke(); for (const y of [140, 175]) { x.fillStyle = '#C8A040'; x.beginPath(); x.arc(270, y, 5, 0, 7); x.fill(); } belt(198); x.fillStyle = '#2A2A30'; x.fillRect(0, 220, 512, 36); }
  else if (d.body === 'apron') { x.fillStyle = '#7A1E1E'; x.fillRect(150, 0, 30, 90); x.fillRect(332, 0, 30, 90); x.fillStyle = '#16110d'; x.beginPath(); x.moveTo(232, 6); x.lineTo(280, 6); x.lineTo(256, 22); x.closePath(); x.fill(); x.beginPath(); x.moveTo(232, 30); x.lineTo(280, 30); x.lineTo(256, 14); x.closePath(); x.fill();
    x.fillStyle = '#FAF8F2'; x.fillRect(176, 96, 160, 160); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 3; x.strokeRect(176, 96, 160, 160); x.fillStyle = '#E2DED4'; x.fillRect(0, 92, 512, 10); }
  else if (d.body === 'coat') { x.fillStyle = d.shirt; x.beginPath(); x.moveTo(220, 0); x.lineTo(292, 0); x.lineTo(256, 100); x.closePath(); x.fill(); x.fillStyle = '#16110d'; x.fillRect(244, 4, 24, 12);
    x.strokeStyle = '#000'; x.lineWidth = 4; x.beginPath(); x.moveTo(220, 0); x.lineTo(256, 100); x.lineTo(292, 0); x.moveTo(256, 100); x.lineTo(256, 256); x.stroke(); }
  else if (d.body === 'plaid') { for (let i = 0; i < 512; i += 40) { x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(i, 0, 14, 256); } for (let j = 0; j < 256; j += 40) { x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(0, j, 512, 14); } x.fillStyle = 'rgba(255,255,255,0.12)'; for (let i = 20; i < 512; i += 40) x.fillRect(i, 0, 3, 256);
    for (const y of [50, 100, 150]) { x.fillStyle = '#F2EEE4'; x.beginPath(); x.arc(256, y, 5, 0, 7); x.fill(); } belt(200); x.fillStyle = '#3A4E7A'; x.fillRect(0, 222, 512, 34); }
  else if (d.body === 'dress') { x.fillStyle = d.shirt; x.fillRect(210, 0, 92, 60); x.fillStyle = 'rgba(255,255,255,0.25)'; for (let j = 120; j < 256; j += 26) x.fillRect(0, j, 512, 6); x.fillStyle = '#FFFFFF'; for (let i = 0; i < 512; i += 18) { x.beginPath(); x.arc(i, 252, 9, PI, 0); x.fill(); } }
  else if (d.body === 'polka') { x.fillStyle = d.shirt; x.beginPath(); x.moveTo(200, 0); x.lineTo(312, 0); x.lineTo(256, 60); x.closePath(); x.fill(); x.fillStyle = '#FFFFFF'; for (let j = 20; j < 256; j += 36) for (let i = (j / 36 % 2) * 22; i < 512; i += 44) { x.beginPath(); x.arc(i, j + 30, 7, 0, 7); x.fill(); } x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillRect(0, 238, 512, 18); x.strokeStyle = ink; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 238); x.lineTo(512, 238); x.stroke(); }
  else if (d.body === 'hawaii') { const leaf = (cx, cy, r, a, col) => { x.save(); x.translate(cx, cy); x.rotate(a); x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, r, r * 0.38, 0, 0, 7); x.fill(); x.strokeStyle = 'rgba(0,0,0,0.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-r, 0); x.lineTo(r, 0); x.stroke(); x.restore(); };
    for (let k = 0; k < 26; k++) { const cx = (k * 97) % 512, cy = (k * 53) % 256; leaf(cx, cy, 26, k, k % 2 ? '#2E9A4A' : '#1E7A3A'); }
    for (let k = 0; k < 14; k++) { const cx = (k * 139 + 40) % 512, cy = (k * 71 + 30) % 256; x.fillStyle = k % 2 ? '#FFE04A' : '#E83A7A'; for (let q = 0; q < 5; q++) { const a = q / 5 * PI * 2; x.beginPath(); x.arc(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 7, 0, 7); x.fill(); } x.fillStyle = '#FFF'; x.beginPath(); x.arc(cx, cy, 4, 0, 7); x.fill(); }
    x.fillStyle = '#F6F0E4'; x.beginPath(); x.moveTo(214, 0); x.lineTo(298, 0); x.lineTo(256, 70); x.closePath(); x.fill(); x.strokeStyle = '#E8B820'; x.lineWidth = 7; x.setLineDash([9, 5]); x.beginPath(); x.moveTo(206, 0); x.quadraticCurveTo(256, 120, 306, 0); x.stroke(); x.setLineDash([]); x.fillStyle = '#F2C830'; x.beginPath(); x.arc(256, 62, 12, 0, 7); x.fill(); x.fillStyle = '#E8DCC8'; x.fillRect(0, 222, 512, 34); }
  else if (d.body === 'robe') { x.fillStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 512; i += 12) x.fillRect(i, 0, 5, 256); x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 4; x.beginPath(); x.moveTo(206, 0); x.lineTo(280, 150); x.lineTo(280, 256); x.moveTo(306, 0); x.lineTo(256, 100); x.stroke(); x.fillStyle = '#F8F6F2'; x.beginPath(); x.moveTo(226, 0); x.lineTo(290, 0); x.lineTo(256, 70); x.closePath(); x.fill(); x.fillStyle = '#D8D2C4'; x.fillRect(0, 140, 512, 18); }
  else if (d.body === 'sweater') { x.strokeStyle = 'rgba(0,0,0,0.10)'; x.lineWidth = 3; for (let i = 0; i < 512; i += 14) { x.beginPath(); for (let j = 0; j <= 256; j += 8) x.lineTo(i + ((j / 8) % 2) * 4, j); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,0.13)'; x.beginPath(); x.ellipse(256, 0, 70, 26, 0, 0, 7); x.fill(); x.fillStyle = d.cloth; x.beginPath(); x.ellipse(256, -4, 60, 18, 0, 0, 7); x.fill();
    x.save(); x.translate(296, 92); x.rotate(0.5); x.fillStyle = '#F27A1A'; x.beginPath(); x.moveTo(-9, -16); x.lineTo(9, -16); x.lineTo(0, 22); x.closePath(); x.fill(); x.strokeStyle = 'rgba(120,50,0,0.6)'; x.lineWidth = 2; for (const y of [-6, 4]) { x.beginPath(); x.moveTo(-5, y); x.lineTo(2, y); x.stroke(); } x.fillStyle = '#3AA040'; for (const a of [-0.5, 0, 0.5]) { x.save(); x.translate(0, -16); x.rotate(a); x.beginPath(); x.ellipse(0, -8, 3.5, 9, 0, 0, 7); x.fill(); x.restore(); } x.restore();
    x.fillStyle = 'rgba(0,0,0,0.14)'; for (let i = 0; i < 512; i += 10) x.fillRect(i, 228, 5, 28); }
  else if (d.body === 'puffer') { for (let j = 18; j < 256; j += 38) { x.fillStyle = 'rgba(0,0,0,0.32)'; x.fillRect(0, j, 512, 4); x.fillStyle = 'rgba(255,255,255,0.10)'; x.fillRect(0, j - 14, 512, 8); }
    x.fillStyle = '#121A34'; x.fillRect(0, 0, 512, 16); x.fillStyle = '#C8CCD6'; x.fillRect(254, 0, 4, 256); for (let j = 4; j < 256; j += 8) x.fillRect(250, j, 12, 3);
    x.fillStyle = '#E8ECF2'; x.fillRect(296, 70, 22, 6); x.fillStyle = '#101830'; x.fillRect(0, 232, 512, 24); }
  else if (d.body === 'stripe') { for (let j = 0; j < 256; j += 32) { x.fillStyle = '#F4F2EE'; x.fillRect(0, j, 512, 16); } x.fillStyle = '#1E1E24'; x.fillRect(0, 222, 512, 34); }
  const sh = x.createLinearGradient(0, 0, 512, 0); sh.addColorStop(0, 'rgba(0,0,0,0.2)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.05)'); sh.addColorStop(1, 'rgba(0,0,0,0.2)'); x.fillStyle = sh; x.fillRect(0, 0, 512, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function hairTex(d) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = d.hairC || '#000'; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = d.hair === 'messy' ? 'rgba(120,120,120,0.5)' : 'rgba(255,255,255,0.10)'; x.lineWidth = 3;
  for (let i = 0; i < 256; i += 11) { x.beginPath(); x.moveTo(i, 0); x.bezierCurveTo(i + 6, 40, i - 6, 80, i + 4, 128); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
// золотая шестерёнка (общая для героев и сцен)
export function gearMesh(r = 0.08, teeth = 10, th = 0.025, col = 0xD08A06) {
  const s = new THREE.Shape(); const ri = r * 0.8, ro = r; for (let i = 0; i < teeth; i++) { const a0 = i / teeth * PI * 2, st = PI * 2 / teeth; const pts = [[ri, a0], [ri, a0 + st * 0.18], [ro, a0 + st * 0.3], [ro, a0 + st * 0.7], [ri, a0 + st * 0.82]]; pts.forEach(([rr, a], k) => { const X = Math.cos(a) * rr, Y = Math.sin(a) * rr; (i === 0 && k === 0) ? s.moveTo(X, Y) : s.lineTo(X, Y); }); } s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.22, 0, PI * 2, true); s.holes.push(hole);
  for (let k = 0; k < 4; k++) { const a = k / 4 * PI * 2 + PI / 4, h = new THREE.Path(); h.absarc(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.12, 0, PI * 2, true); s.holes.push(h); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: true, bevelSize: r * 0.03, bevelThickness: r * 0.03, bevelSegments: 2, curveSegments: 10 }); geo.translate(0, 0, -th / 2);
  const m = new THREE.Mesh(geo, toon(col, null, { emissive: 0x1A0C00 })); m.castShadow = true; const o = new THREE.Mesh(geo, INKM()); o.scale.set(1.04, 1.04, 1.25); m.add(o); return m;
}
// револьвер-«кольт»: ствол вдоль −y, рукоять вдоль −z, барабан на 6 гнёзд (ось — y). k — масштаб
export function revolver(k = 1, o = {}) {
  const g = new THREE.Group(), met = toon(o.metal ?? 0x5A5E6A), dark = toon(0x2A2C34), wood = toon(0x8A4A22);
  const add = (geo, mat, x, y, z, rx = 0, rz = 0, hk = 1.1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x * k, y * k, z * k); m.rotation.set(rx, 0, rz); m.castShadow = true; hull(m, hk); g.add(m); return m; };
  add(new THREE.CylinderGeometry(0.011 * k, 0.011 * k, 0.15 * k, 12), met, 0, -0.1, 0.012);
  add(new THREE.BoxGeometry(0.016 * k, 0.15 * k, 0.012 * k), met, 0, -0.1, 0.0, 0, 0, 1.08);
  add(new THREE.BoxGeometry(0.03 * k, 0.07 * k, 0.05 * k), met, 0, -0.005, 0.0);
  const cyl = new THREE.Group(); cyl.position.set(0, -0.005 * k, 0.012 * k); g.add(cyl); g.cyl = cyl;
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.027 * k, 0.027 * k, 0.05 * k, 18), dark); c.castShadow = true; hull(c, 1.08); cyl.add(c); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; const hole = new THREE.Mesh(new THREE.CircleGeometry(0.0065 * k, 10), new THREE.MeshBasicMaterial({ color: 0x0A0A0C })); hole.position.set(Math.cos(a) * 0.016 * k, -0.0252 * k, Math.sin(a) * 0.016 * k); hole.rotation.x = PI / 2; cyl.add(hole); } }
  add(new THREE.BoxGeometry(0.018 * k, 0.03 * k, 0.012 * k), dark, 0, 0.035, 0.03, -0.5);
  const grip = add(new THREE.BoxGeometry(0.022 * k, 0.03 * k, 0.075 * k), wood, 0, 0.045, -0.04, -0.35); grip.geometry.translate(0, 0, -0.005 * k);
  add(new THREE.TorusGeometry(0.016 * k, 0.003 * k, 6, 14, PI), dark, 0, 0.012, -0.022, PI / 2, PI / 2, 1.0);
  return g;
}
export function lardJar(r = 0.045) {
  const g = new THREE.Group(); const glass = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.95, r * 1.6, 20), toon(0xF6EEDC)); glass.castShadow = true; hull(glass, 1.06); g.add(glass);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, r * 0.35, 20), toon(0xC8902A)); lid.position.y = r * 0.95; hull(lid, 1.06); g.add(lid);
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 96; const x = lc.getContext('2d'); x.fillStyle = '#D84A2A'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#FFF4DC'; x.font = '900 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('САЛО', 128, 50);
  const lt = new THREE.CanvasTexture(lc); lt.colorSpace = THREE.SRGBColorSpace; const lab = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.01, r * 1.01, r * 0.75, 20, 1, true, -PI * 0.45, PI * 0.9), new THREE.MeshToonMaterial({ map: lt, gradientMap: glass.material.gradientMap })); g.add(lab);
  return g;
}
function burlapT() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#C8A26A'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 128; i += 4) { x.fillStyle = 'rgba(90,60,20,0.25)'; x.fillRect(i, 0, 1.5, 128); x.fillRect(0, i, 128, 1.5); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; }
export function cabbage(r = 0.08) { const g = new THREE.Group(); const core = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.8, 2), toon(0xB8E070)); core.castShadow = true; g.add(core);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, el = 0.35 + (k % 3) * 0.35; const lf = new THREE.Mesh(new THREE.SphereGeometry(r * 0.75, 12, 8, 0, PI * 2, 0, PI * 0.55), toon(k % 2 ? 0x7CC24A : 0x5AA83A, null, { side: THREE.DoubleSide })); lf.position.set(Math.cos(a) * Math.sin(el) * r * 0.45, Math.cos(el) * r * 0.1 - 0.0, Math.sin(a) * Math.sin(el) * r * 0.45); lf.lookAt(lf.position.clone().multiplyScalar(3)); lf.rotateX(PI / 2); lf.castShadow = true; g.add(lf); }
  const o = new THREE.Mesh(new THREE.SphereGeometry(r * 1.0, 14, 10), INKM()); o.scale.setScalar(1.02); g.add(o); return g; }
export function char3d(id, h = 1.5) {
  const d = CH[id], s = h / 1.5, mats = []; let o_hat = null, o_holster = null;
  const M = (c, map) => { const m = toon(c, map || null); m.userData.base = new THREE.Color(c); mats.push(m); return m; };
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m); const rig = new THREE.Group(); rig.scale.setScalar(s); m.add(rig);
  const ink = M(INKC), skin = M(new THREE.Color(d.skin).getHex());
  // ноги: бедро → колено → голень → ступня
  const legs = [-0.05, 0.05].map(x => { const hp = new THREE.Group(); hp.position.set(x, 0.38, 0); rig.add(hp);
    const pm = d.pants ? M(new THREE.Color(d.pants).getHex()) : ink, lr = d.pants ? 0.036 : 0.011;
    const th = new THREE.Mesh(new THREE.CylinderGeometry(lr * 1.1, lr, 0.2, 12), pm); th.position.y = -0.095; th.castShadow = true; if (d.pants) hull(th, 1.12); hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.19; hp.add(kn); const sn = new THREE.Mesh(new THREE.CylinderGeometry(lr, lr * 1.08, 0.18, 12), pm); sn.position.y = -0.085; sn.castShadow = true; if (d.pants) hull(sn, 1.12); kn.add(sn);
    if (d.pants) { const kj = new THREE.Mesh(new THREE.SphereGeometry(lr, 12, 8), pm); kn.add(kj); }
    const f = new THREE.Mesh(new THREE.SphereGeometry(d.pants ? 0.045 : 0.036, 14, 10), d.shoes ? M(new THREE.Color(d.shoes).getHex()) : ink); f.scale.set(0.9, 0.55, 1.6); f.position.set(0, -0.17, 0.028); f.castShadow = true; if (d.pants) { hull(f, 1.1); const sole = new THREE.Mesh(new THREE.SphereGeometry(0.046, 14, 6, 0, PI * 2, PI * 0.55, PI * 0.45), M(0xF4F2EE)); sole.scale.set(0.92, 0.6, 1.62); sole.position.copy(f.position); kn.add(sole); } kn.add(f); return { hp, kn }; });
  // тело-«боб» с нарисованной одеждой
  const prof = [[0.0, 0.35], [0.1, 0.352], [0.145, 0.39], [0.15, 0.48], [0.13, 0.58], [0.09, 0.645], [0.0, 0.66]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 32, -PI, 2 * PI), M(0xffffff, bodyTex(d))); body.castShadow = true; hull(body, 1.07); body.children[0].scale.set(1.09, 1.03, 1.09); rig.add(body);
  // голова + лицо
  const HR = 0.25, HY = 0.89; const headG = new THREE.Group(); headG.position.y = HY; rig.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(HR, 36, 26), skin); head.castShadow = true; hull(head, 1.055); headG.add(head);
  const fc = document.createElement('canvas'); fc.width = fc.height = 256; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const fm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, alphaTest: 0.2, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.004, 28, 28, PI / 2 - PI * 0.32, PI * 0.64, PI * 0.2, PI * 0.56), fm); headG.add(face);
  // волосы
  const hm = new THREE.MeshToonMaterial({ color: 0xffffff, map: hairTex(d), gradientMap: ink.gradientMap, side: THREE.DoubleSide }); hm.userData.base = new THREE.Color(0xffffff); mats.push(hm);
  const seg = (r, p0, pl, t0, tl, rx = 0) => { const k = new THREE.Mesh(new THREE.SphereGeometry(HR * r, 36, 14, p0, pl, t0, tl), hm); k.rotation.x = rx; const o = new THREE.Mesh(k.geometry, INKM()); o.scale.setScalar(1.035); k.add(o); headG.add(k); return k; };
  const FR = PI / 2; // фронт (+z) в SphereGeometry — phi = PI/2
  if (d.hair === 'short') { seg(1.05, 0, 2 * PI, 0, PI * 0.31, -0.25); seg(1.04, FR + PI * 0.55, PI * 0.9, PI * 0.28, PI * 0.2, 0); }
  else if (d.hair === 'bowl') { seg(1.06, 0, 2 * PI, 0, PI * 0.36, 0); seg(1.05, FR + PI * 0.4, PI * 1.2, PI * 0.3, PI * 0.3, 0); }
  else if (d.hair === 'slick') { seg(1.05, 0, 2 * PI, 0, PI * 0.33, -0.3); seg(1.05, FR + PI * 0.45, PI * 1.1, PI * 0.25, PI * 0.3, 0); }
  else if (d.hair === 'bun') { seg(1.06, 0, 2 * PI, 0, PI * 0.38, -0.1); seg(1.05, FR + PI * 0.4, PI * 1.2, PI * 0.3, PI * 0.25, 0); const bn = new THREE.Mesh(new THREE.SphereGeometry(HR * 0.42, 20, 14), hm); bn.position.set(0, HR * 0.95, -HR * 0.35); const bo = new THREE.Mesh(bn.geometry, INKM()); bo.scale.setScalar(1.06); bn.add(bo); headG.add(bn); }
  else if (d.hair === 'bald') { seg(1.04, FR + PI * 0.35, PI * 1.3, PI * 0.42, PI * 0.16, 0); }
  else if (d.hair === 'messy') { seg(1.06, 0, 2 * PI, 0, PI * 0.3, -0.2); seg(1.05, FR + PI * 0.55, PI * 0.9, PI * 0.25, PI * 0.25, 0);
    for (let k = 0; k < 7; k++) { const a = PI * 0.6 + k / 6 * PI * 0.8; const tf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), hm); tf.position.set(Math.sin(a) * HR * 0.7, HR * 0.78 - Math.abs(Math.cos(a)) * 0.02, Math.cos(a) * HR * 0.62 - 0.04); tf.rotation.set(Math.cos(a) * 0.9 - 0.3, 0, -Math.sin(a) * 0.9); headG.add(tf); } }
  else if (d.hair === 'curly') { seg(1.05, 0, 2 * PI, 0, PI * 0.36, -0.15); seg(1.04, FR + PI * 0.45, PI * 1.1, PI * 0.3, PI * 0.28, 0);
    let q = 0; for (let ring = 0; ring < 4; ring++) { const th0 = 0.12 + ring * 0.2, n = 7 + ring * 4; for (let k = 0; k < n; k++) { const ph = k / n * PI * 2 + ring * 0.4; if (ring >= 2 && Math.cos(ph) > 0.45) continue; const rr = HR * (1.02 + 0.03 * ((q++ * 7) % 3)); const cl = new THREE.Mesh(new THREE.IcosahedronGeometry(HR * (0.2 - ring * 0.012), 1), hm); cl.position.set(Math.sin(th0 * PI) * Math.sin(ph) * rr, Math.cos(th0 * PI) * rr, Math.sin(th0 * PI) * Math.cos(ph) * rr); cl.castShadow = true; const co = new THREE.Mesh(cl.geometry, INKM()); co.scale.setScalar(1.08); cl.add(co); headG.add(cl); } }
    for (let k = 0; k < 5; k++) { const cl = new THREE.Mesh(new THREE.IcosahedronGeometry(HR * 0.17, 1), hm); const ph = (k - 2) * 0.32; cl.position.set(Math.sin(ph) * HR * 0.92, HR * 0.62 - Math.abs(k - 2) * 0.012, Math.cos(ph) * HR * 0.8); const co = new THREE.Mesh(cl.geometry, INKM()); co.scale.setScalar(1.08); cl.add(co); headG.add(cl); } }
  if (d.beard) { const bm = toon(new THREE.Color(d.beard).getHex()); mats.push(bm); bm.userData.base = new THREE.Color(d.beard); const b = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.03, 28, 12, FR - PI * 0.34, PI * 0.68, PI * 0.74, PI * 0.24), bm); const o = new THREE.Mesh(b.geometry, INKM()); o.scale.setScalar(1.03); b.add(o); headG.add(b); }
  if (d.hat) { const cm = toon(new THREE.Color(d.hatC).getHex()); cm.userData.base = new THREE.Color(d.hatC); mats.push(cm); const hat = new THREE.Group();
    if (d.hat === 'cowboy') { const brimP = []; for (let i = 0; i <= 10; i++) { const k = i / 10; brimP.push(new THREE.Vector2(HR * (0.5 + 1.25 * k), 0.012 + Math.pow(k, 3) * 0.05)); } for (let i = 10; i >= 0; i--) { const k = i / 10; brimP.push(new THREE.Vector2(HR * (0.5 + 1.25 * k), Math.pow(k, 3) * 0.05)); }
      const brim = new THREE.Mesh(new THREE.LatheGeometry(brimP, 36), cm); brim.scale.set(1, 1, 0.86); brim.castShadow = true; hull(brim, 1.03); hat.add(brim);
      const cr = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.78, HR * 0.92, 0.2, 28), cm); cr.position.y = 0.1; cr.scale.z = 0.86; cr.castShadow = true; hull(cr, 1.05); hat.add(cr);
      const dent = new THREE.Mesh(new THREE.SphereGeometry(HR * 0.8, 24, 10, 0, PI * 2, 0, PI * 0.3), cm); dent.position.y = 0.16; dent.scale.set(1, 0.55, 0.8); hat.add(dent);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.925, HR * 0.94, 0.04, 28), toon(d.hatC === '#17171C' ? 0xB8B8C8 : 0x2A1A10)); band.position.y = 0.025; band.scale.z = 0.86; hat.add(band);
      hat.position.y = HR * 0.66; hat.rotation.x = -0.12; }
    else { const brim = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.3, HR * 1.3, 0.02, 32), cm); hull(brim, 1.03); hat.add(brim); const cr = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.82, HR * 0.8, 0.42, 28), cm); cr.position.y = 0.21; cr.castShadow = true; hull(cr, 1.04); hat.add(cr);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.81, HR * 0.81, 0.06, 28), toon(0x3A3A44)); band.position.y = 0.05; hat.add(band); hat.position.y = HR * 0.7; hat.rotation.x = -0.05; }
    headG.add(hat); o_hat = hat; }
  if (d.holster) { const hm2 = toon(0x6A3A1A); const hol = new THREE.Group(); const hb = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.035), hm2); hull(hb, 1.12); hol.add(hb); const gp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.03), toon(0x5A3418)); gp.position.set(0, 0.08, -0.01); gp.rotation.x = -0.4; hull(gp, 1.12); hol.add(gp); hol.position.set(0.15, 0.4, 0.0); hol.rotation.z = 0.1; rig.add(hol); o_holster = hol; }
  if (d.beanie) { const bm = toon(new THREE.Color(d.beanie).getHex()); mats.push(bm); bm.userData.base = new THREE.Color(d.beanie); const bean = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.07, 28, 14, 0, PI * 2, 0, PI * 0.42), bm); dome.castShadow = true; hull(dome, 1.04); bean.add(dome);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.99, HR * 1.0, 0.07, 28), toon(new THREE.Color(d.beanie).multiplyScalar(0.75).getHex())); cuff.position.y = HR * 0.26; hull(cuff, 1.04); bean.add(cuff); const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), toon(0xF4F2EE)); pom.position.y = HR * 1.1; hull(pom, 1.08); bean.add(pom); bean.position.y = 0.02; bean.rotation.x = -0.12; headG.add(bean); o_hat = bean; }
  if (d.cap) { const cm = toon(new THREE.Color(d.cap).getHex()); cm.userData.base = new THREE.Color(d.cap); mats.push(cm); const cap = new THREE.Group(); const cr = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.12, HR * 0.98, 0.12, 28), cm); cr.position.y = 0.06; hull(cr, 1.05); cap.add(cr);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.0, HR * 0.99, 0.035, 28), toon(0x1A1A14)); band.position.y = 0.0; cap.add(band);
    const vis = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.9, HR * 0.9, 0.012, 24, 1, false, -PI / 2, PI), toon(0x121212)); vis.position.set(0, -0.012, HR * 0.35); vis.rotation.x = 0.22; vis.scale.z = 0.7; cap.add(vis);
    const bd = new THREE.Mesh(new THREE.CircleGeometry(0.028, 6), toon(0xE0B840)); bd.position.set(0, 0.07, HR * 1.06); bd.rotation.x = -0.15; cap.add(bd);
    cap.position.y = HR * 0.62; cap.rotation.x = -0.08; headG.add(cap); }
  // руки: плечо → локоть → кисть
  const slm = d.sleeve ? M(new THREE.Color(d.sleeve).getHex()) : ink, ar = d.sleeve ? 0.032 : 0.01;
  const arms = [-1, 1].map(sx => { const sh = new THREE.Group(); sh.position.set(sx * (d.sleeve ? 0.13 : 0.115), 0.57, 0); rig.add(sh); const u = new THREE.Mesh(new THREE.CylinderGeometry(ar * 1.1, ar, 0.17, 12), slm); u.position.y = -0.08; u.castShadow = true; if (d.sleeve) { hull(u, 1.12); const sj = new THREE.Mesh(new THREE.SphereGeometry(ar * 1.12, 12, 8), slm); sh.add(sj); } sh.add(u);
    const el = new THREE.Group(); el.position.y = -0.16; sh.add(el); const f = new THREE.Mesh(new THREE.CylinderGeometry(ar, ar * 0.92, 0.15, 12), slm); f.position.y = -0.075; f.castShadow = true; if (d.sleeve) { hull(f, 1.12); el.add(new THREE.Mesh(new THREE.SphereGeometry(ar, 12, 8), slm)); const cf = new THREE.Mesh(new THREE.CylinderGeometry(ar * 1.05, ar * 1.05, 0.03, 12), M(new THREE.Color(d.sleeve).multiplyScalar(0.85).getHex())); cf.position.y = -0.145; el.add(cf); } el.add(f); const hd = new THREE.Group(); hd.position.y = -0.15; el.add(hd); const hm0 = new THREE.Mesh(new THREE.SphereGeometry(d.sleeve ? 0.034 : 0.027, 12, 10), d.sleeve ? skin : ink); if (d.sleeve) hull(hm0, 1.1); hd.add(hm0); return { sx, sh, el, hd }; });
  // реквизит: револьвер (ствол по −y руки, рукоять по −z), банка сала, мешочек
  const props = {};
  let sackG = null; if (d.sack !== undefined) { sackG = new THREE.Group(); const bm = toon(0xC09A62, burlapT()); const b = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), bm); b.scale.set(1, 1.15, 0.85); b.castShadow = true; hull(b, 1.05); sackG.add(b); const nk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.08, 12), bm); nk.position.y = 0.24; sackG.add(nk); const tie = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 14), toon(0x6A4A2A)); tie.rotation.x = PI / 2; tie.position.y = 0.24; sackG.add(tie);
    for (let k = 0; k < 3; k++) { const c = cabbage(0.075); c.position.set((k - 1) * 0.07, 0.31 + (k % 2) * 0.02, (k % 2) * 0.03); sackG.add(c); } for (const sx2 of [-1, 1]) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 6, 16, PI), toon(0x6A4A2A)); st.position.set(sx2 * 0.09, 0.0, 0.16); st.rotation.set(0, PI / 2, 0); sackG.add(st); }
    sackG.position.set(0, 0.5, -0.2); rig.add(sackG); }
  props.gun = revolver(1); props.gun.position.set(0, -0.01, 0.0);
  props.jar = lardJar(0.045); props.jar.position.set(0, -0.045, 0.02);
  props.bag = new THREE.Group(); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), toon(0xB08850)); b.scale.set(1, 1.1, 1); b.position.y = -0.06; hull(b, 1.06); props.bag.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.03, 10), toon(0x8A6430)); n.position.y = -0.005; props.bag.add(n); }
  props.net = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.9, 8), toon(0xC8C8D0)); st.position.y = -0.45; props.net.add(st); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.008, 6, 20), toon(0xC8C8D0)); ring.position.y = -0.98; props.net.add(ring); const bagN = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, PI * 2, PI / 2, PI / 2), new THREE.MeshToonMaterial({ color: 0x3AB8C8, transparent: true, opacity: 0.6, side: THREE.DoubleSide })); bagN.position.y = -0.98; bagN.rotation.x = PI / 2; props.net.add(bagN); props.net.rotation.x = -0.9; }
  props.tub = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.12, 16), toon(0x8E62C8)); b.position.y = -0.07; hull(b, 1.06); props.tub.add(b); }
  props.cab = cabbage(0.07); props.cab.position.set(0, -0.05, 0.05);
  props.bigcab = cabbage(0.16); props.bigcab.position.set(0, -0.08, 0.12);
  props.shovel = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.0, 8), toon(0x9A6A3A)); hull(st, 1.15); props.shovel.add(st); const bl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 8, 0, PI, 0, PI * 0.6), toon(0x9AA2AE, null, { side: THREE.DoubleSide })); bl.scale.set(1, 1.5, 0.35); bl.rotation.x = PI; bl.position.y = -0.55; hull(bl, 1.06); props.shovel.add(bl); const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.025), toon(0x2A2A2A)); hdl.position.y = 0.5; props.shovel.add(hdl); props.shovel.position.y = -0.02; props.shovel.rotation.x = 0.0; }
  arms[1].hd.add(props.gun, props.jar, props.bag, props.net, props.tub, props.cab, props.bigcab, props.shovel);
  const PROPS = ['gun', 'jar', 'bag', 'net', 'tub', 'cab', 'bigcab', 'shovel'];
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.24 * s, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.005; sh.scale.set(1.3, 0.8, 1); g.add(sh);
  let key = '';
  const FO = (x) => ({ skin: d.skin, nose: 1, glasses: d.glasses, sun: d.sun, mask: d.mask, bushy: !!(d.glasses || d.beard), browCol: d.beard ? '#BDBDBD' : (d.glasses ? '#8A8A8A' : undefined),
    mustache: d.must ? ((fx, my) => { x.fillStyle = d.must; x.strokeStyle = '#16110d'; x.lineWidth = 1.4; const k = d.bigMust ? 1.6 : 1; for (const s2 of [-1, 1]) { x.beginPath(); x.ellipse(fx + s2 * 8 * k, my + (k - 1) * 3, 9 * k, 4.2 * k, s2 * -0.3, 0, PI * 2); x.fill(); x.stroke(); } }) : null });
  const o = { g, m, sh, mats, props, rig, headG, d, sack: sackG, hat: o_hat, holster: o_holster, arms,
    face(cam) { if (o.noYaw || !g.visible) return; const p = g.getWorldPosition(new THREE.Vector3()); const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - g.rotation.y; m.rotation.y = o.yaw ?? Math.max(-0.9, Math.min(0.9, yaw)); },
    set(P = {}) {
      const F = { ...d.face, ...(P.face || {}) }; if (P.talk != null) F.talk = P.talk; if (P.talk != null && F.mouth !== 'grille') F.mouth = P.talk > 0.05 ? 'talk' : F.mouth;
      const fk = JSON.stringify(F); if (fk !== key) { key = fk; const x = fc.getContext('2d'); x.clearRect(0, 0, 256, 256); x.save(); x.translate(128, 126); x.scale(3.3, 3.3 * 1.146); C_face(x, F, 0, 0, 38, FO(x)); x.restore(); ft.needsUpdate = true; }
      const sit = P.sit || 0, up = P.feetUp || 0;
      legs.forEach((l, i) => { let hx = -1.5 * sit, kx = 1.5 * sit; if (up) { hx = lerp0(-1.5 * sit, -1.45 - 0.03 * i, up); kx = lerp0(1.5 * sit, 0.05, up); } if (P.walk != null) { const w = Math.sin(P.walk + i * PI); hx = w * 0.5; kx = Math.max(0, -w) * 0.7; } if (P.cross && up && i === 1) { l.hp.rotation.z = 0.15; } l.hp.rotation.x = hx; l.kn.rotation.x = kx; l.hp.scale.setScalar(1 + 0.5 * up); });
      const A = [P.armL || [0.25, -0.1], P.armR || [0.25, -0.1]];
      arms.forEach((a, i) => { let [ang, e, f] = A[i]; if (P.behind) { ang = 0.35; e = -0.3; f = -0.6; } a.sh.rotation.set(-(f || 0), 0, a.sx * ang); a.el.rotation.set(0, 0, a.sx * e); });
      PROPS.forEach(k => props[k].visible = P.prop === k); if (sackG) sackG.visible = !!(P.sack ?? d.sack); if (P.gunRot) props.gun.rotation.set(...P.gunRot); else props.gun.rotation.set(0, 0, 0); if (P.cyl != null) props.gun.cyl.rotation.y = P.cyl; if (o_holster) o_holster.children[1].visible = P.prop !== 'gun';
      rig.position.y = -(P.bob || 0) * 0.0025; rig.rotation.x = P.lean || 0; headG.rotation.z = P.tilt || 0; headG.rotation.x = P.nod || 0; headG.rotation.y = P.turn || 0;
    } };
  o.set({}); SPRITES.push(o); return o;
}
