// Объёмные персонажи вестерна «Сало для барабана»: большая светлая голова с жирным контуром, большие глаза,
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
  SHERIF: { skin: '#F3E4D2', hair: 'bald', hairC: '#DADADA', must: '#E4E4E4', bigMust: 1, body: 'vest', cloth: '#6A3E22', shirt: '#D8C9A6', hat: 'cowboy', hatC: '#8A5A32', holster: 1, face: { ...BIG, lid: 0.35, mouth: 'flat', brows: 'calm' } },
  KID: { skin: '#F6EBDD', hair: 'short', hairC: '#1A1412', body: 'jacket', cloth: '#1E2A4A', scarf: '#2FB8A8', hat: 'cowboy', hatC: '#17171C', holster: 1, face: { ...BIG, mouth: 'grin', brows: 'angry' } },
  BARMAN: { skin: '#F1E0CC', hair: 'slick', hairC: '#2A1A10', must: '#2A1A10', body: 'apron', cloth: '#F2EEE4', shirt: '#F2EEE4', face: { ...BIG, mouth: 'smile' } },
  UNDER: { skin: '#E8E4E0', hair: 'slick', hairC: '#121214', body: 'coat', cloth: '#16161C', shirt: '#F2F0EA', hat: 'top', hatC: '#121216', face: { ...BIG, eyes: 'half', mouth: 'flat' } },
  COW1: { skin: '#F2E2CE', hair: 'short', hairC: '#7A4A20', body: 'plaid', cloth: '#3E8A44', hat: 'cowboy', hatC: '#C89A5A', face: { ...BIG } },
  COW2: { skin: '#E9D0B4', hair: 'short', hairC: '#3A2418', must: '#3A2418', body: 'plaid', cloth: '#C23A2A', hat: 'cowboy', hatC: '#5A3A22', face: { ...BIG } },
  LADY: { skin: '#F6E8DA', hair: 'bowl', hairC: '#C8762E', body: 'dress', cloth: '#E58AB0', shirt: '#F8E6EE', face: { ...BIG } },
  LADY2: { skin: '#F2E0CC', hair: 'bowl', hairC: '#3A2418', body: 'dress', cloth: '#9A78D8', shirt: '#F0EAF8', face: { ...BIG } },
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
export function char3d(id, h = 1.5) {
  const d = CH[id], s = h / 1.5, mats = []; let o_hat = null, o_holster = null;
  const M = (c, map) => { const m = toon(c, map || null); m.userData.base = new THREE.Color(c); mats.push(m); return m; };
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m); const rig = new THREE.Group(); rig.scale.setScalar(s); m.add(rig);
  const ink = M(INKC), skin = M(new THREE.Color(d.skin).getHex());
  // ноги: бедро → колено → голень → ступня
  const legs = [-0.05, 0.05].map(x => { const hp = new THREE.Group(); hp.position.set(x, 0.38, 0); rig.add(hp);
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.19, 8), ink); th.position.y = -0.095; hp.add(th);
    const kn = new THREE.Group(); kn.position.y = -0.19; hp.add(kn); const sn = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.17, 8), ink); sn.position.y = -0.085; kn.add(sn);
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), ink); f.scale.set(0.9, 0.55, 1.6); f.position.set(0, -0.17, 0.028); kn.add(f); return { hp, kn }; });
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
  else if (d.hair === 'bald') { seg(1.04, FR + PI * 0.35, PI * 1.3, PI * 0.42, PI * 0.16, 0); }
  else if (d.hair === 'messy') { seg(1.06, 0, 2 * PI, 0, PI * 0.3, -0.2); seg(1.05, FR + PI * 0.55, PI * 0.9, PI * 0.25, PI * 0.25, 0);
    for (let k = 0; k < 7; k++) { const a = PI * 0.6 + k / 6 * PI * 0.8; const tf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 6), hm); tf.position.set(Math.sin(a) * HR * 0.7, HR * 0.78 - Math.abs(Math.cos(a)) * 0.02, Math.cos(a) * HR * 0.62 - 0.04); tf.rotation.set(Math.cos(a) * 0.9 - 0.3, 0, -Math.sin(a) * 0.9); headG.add(tf); } }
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
  if (d.cap) { const cm = toon(new THREE.Color(d.cap).getHex()); cm.userData.base = new THREE.Color(d.cap); mats.push(cm); const cap = new THREE.Group(); const cr = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.12, HR * 0.98, 0.12, 28), cm); cr.position.y = 0.06; hull(cr, 1.05); cap.add(cr);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.0, HR * 0.99, 0.035, 28), toon(0x1A1A14)); band.position.y = 0.0; cap.add(band);
    const vis = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.9, HR * 0.9, 0.012, 24, 1, false, -PI / 2, PI), toon(0x121212)); vis.position.set(0, -0.012, HR * 0.35); vis.rotation.x = 0.22; vis.scale.z = 0.7; cap.add(vis);
    const bd = new THREE.Mesh(new THREE.CircleGeometry(0.028, 6), toon(0xE0B840)); bd.position.set(0, 0.07, HR * 1.06); bd.rotation.x = -0.15; cap.add(bd);
    cap.position.y = HR * 0.62; cap.rotation.x = -0.08; headG.add(cap); }
  // руки: плечо → локоть → кисть
  const arms = [-1, 1].map(sx => { const sh = new THREE.Group(); sh.position.set(sx * 0.115, 0.57, 0); rig.add(sh); const u = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8), ink); u.position.y = -0.08; sh.add(u);
    const el = new THREE.Group(); el.position.y = -0.16; sh.add(el); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 8), ink); f.position.y = -0.075; el.add(f); const hd = new THREE.Group(); hd.position.y = -0.15; el.add(hd); hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), ink)); return { sx, sh, el, hd }; });
  // реквизит: револьвер (ствол по −y руки, рукоять по −z), банка сала, мешочек
  const props = {};
  props.gun = revolver(1); props.gun.position.set(0, -0.01, 0.0);
  props.jar = lardJar(0.045); props.jar.position.set(0, -0.045, 0.02);
  props.bag = new THREE.Group(); { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), toon(0xB08850)); b.scale.set(1, 1.1, 1); b.position.y = -0.06; hull(b, 1.06); props.bag.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.03, 10), toon(0x8A6430)); n.position.y = -0.005; props.bag.add(n); }
  arms[1].hd.add(props.gun, props.jar, props.bag);
  const PROPS = ['gun', 'jar', 'bag'];
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.24 * s, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.005; sh.scale.set(1.3, 0.8, 1); g.add(sh);
  let key = '';
  const FO = (x) => ({ skin: d.skin, nose: 1, glasses: d.glasses, bushy: !!(d.glasses || d.beard), browCol: d.beard ? '#BDBDBD' : (d.glasses ? '#8A8A8A' : undefined),
    mustache: d.must ? ((fx, my) => { x.fillStyle = d.must; x.strokeStyle = '#16110d'; x.lineWidth = 1.4; const k = d.bigMust ? 1.6 : 1; for (const s2 of [-1, 1]) { x.beginPath(); x.ellipse(fx + s2 * 8 * k, my + (k - 1) * 3, 9 * k, 4.2 * k, s2 * -0.3, 0, PI * 2); x.fill(); x.stroke(); } }) : null });
  const o = { g, m, sh, mats, props, rig, headG, d, hat: o_hat, holster: o_holster, arms,
    face(cam) { if (o.noYaw || !g.visible) return; const p = g.getWorldPosition(new THREE.Vector3()); const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - g.rotation.y; m.rotation.y = o.yaw ?? Math.max(-0.9, Math.min(0.9, yaw)); },
    set(P = {}) {
      const F = { ...d.face, ...(P.face || {}) }; if (P.talk != null) F.talk = P.talk; if (P.talk != null && F.mouth !== 'grille') F.mouth = P.talk > 0.05 ? 'talk' : F.mouth;
      const fk = JSON.stringify(F); if (fk !== key) { key = fk; const x = fc.getContext('2d'); x.clearRect(0, 0, 256, 256); x.save(); x.translate(128, 126); x.scale(3.3, 3.3 * 1.146); C_face(x, F, 0, 0, 38, FO(x)); x.restore(); ft.needsUpdate = true; }
      const sit = P.sit || 0, up = P.feetUp || 0;
      legs.forEach((l, i) => { let hx = -1.5 * sit, kx = 1.5 * sit; if (up) { hx = lerp0(-1.5 * sit, -1.45 - 0.03 * i, up); kx = lerp0(1.5 * sit, 0.05, up); } if (P.walk != null) { const w = Math.sin(P.walk + i * PI); hx = w * 0.5; kx = Math.max(0, -w) * 0.7; } if (P.cross && up && i === 1) { l.hp.rotation.z = 0.15; } l.hp.rotation.x = hx; l.kn.rotation.x = kx; l.hp.scale.setScalar(1 + 0.5 * up); });
      const A = [P.armL || [0.25, -0.1], P.armR || [0.25, -0.1]];
      arms.forEach((a, i) => { let [ang, e, f] = A[i]; if (P.behind) { ang = 0.35; e = -0.3; f = -0.6; } a.sh.rotation.set(-(f || 0), 0, a.sx * ang); a.el.rotation.set(0, 0, a.sx * e); });
      PROPS.forEach(k => props[k].visible = P.prop === k); if (P.gunRot) props.gun.rotation.set(...P.gunRot); else props.gun.rotation.set(0, 0, 0); if (P.cyl != null) props.gun.cyl.rotation.y = P.cyl; if (o_holster) o_holster.children[1].visible = P.prop !== 'gun';
      rig.position.y = -(P.bob || 0) * 0.0025; rig.rotation.x = P.lean || 0; headG.rotation.z = P.tilt || 0; headG.rotation.x = P.nod || 0; headG.rotation.y = P.turn || 0;
    } };
  o.set({}); SPRITES.push(o); return o;
}
