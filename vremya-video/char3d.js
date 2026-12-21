// Объёмные персонажи «В тюрьме время остановилось»: большая круглая голова цвета кожи с жирным контуром, огромные белые
// глаза со зрачками, тело-«колышек» с нарисованной одеждой (полосатая роба, мантия судьи, форма охраны, костюм),
// тонкие чёрные руки и ноги. Тун-шейдинг + контур-оболочка. API: { g, m, sh, set(P), face(cam) }.
import * as THREE from './vendor/three.module.min.js';
import { SPRITES, toon, INKC } from './world.js';
import { C_face } from './face.js';
const PI = Math.PI; const lerp0 = (a, b, k) => a + (b - a) * k;
const INKM = () => new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
function hull(m, k = 1.06) { const o = new THREE.Mesh(m.geometry, INKM()); o.scale.setScalar(k); m.add(o); return m; }
const BIG = { eyes: 'big', mouth: 'smile', brows: 'calm' };
export const CH = {
  LEVA: { skin: '#E2A06C', hair: 'short', hairC: '#4A2C1A', body: 'stripes', cloth: '#F2EEE4', num: '1127', face: { ...BIG } },
  OLD: { skin: '#D29462', hair: 'messy', hairC: '#CFCFCF', beard: '#C4C4C4', must: '#D0D0D0', body: 'stripes', cloth: '#D9D0BE', num: '1127', face: { ...BIG, lid: 0.3, mouth: 'flat' } },
  JUDGE: { skin: '#DDA070', hair: 'bald', hairC: '#B9B9B9', body: 'robe', cloth: '#18181F', glasses: 1, must: '#9A9A9A', face: { ...BIG, mouth: 'flat', brows: 'angry' } },
  GUARD: { skin: '#8A5534', cap: '#4E5A30', body: 'uniform', cloth: '#5E6B38', must: '#1A1210', face: { ...BIG, mouth: 'flat' } },
  GUARD2: { skin: '#E2A06C', cap: '#4E5A30', body: 'uniform', cloth: '#5E6B38', face: { ...BIG, mouth: 'flat' } },
  MANAGER: { skin: '#E2A06C', hair: 'slick', hairC: '#16120F', body: 'suit', cloth: '#1C1C24', shirt: '#F4F2EC', tie: '#D8232A', must: '#16120F', face: { ...BIG, mouth: 'flat' } },
  BGUARD: { skin: '#B37A4E', cap: '#22305A', body: 'uniform', cloth: '#2C3C66', face: { ...BIG, mouth: 'flat' } },
  INMATE: { skin: '#9A6440', hair: 'short', hairC: '#16120F', body: 'stripes', cloth: '#F2EEE4', num: '0846', face: { ...BIG } },
  INMATE2: { skin: '#E8B086', hair: 'bowl', hairC: '#C87A30', body: 'stripes', cloth: '#F2EEE4', num: '2201', face: { ...BIG } },
};
function bodyTex(d) { // развёртка тела: u — по кругу (перед в центре), v — сверху вниз на холсте
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = d.cloth; x.fillRect(0, 0, 512, 256); const ink = '#16110d'; x.lineJoin = x.lineCap = 'round';
  if (d.body === 'stripes') { for (let y = 8; y < 256; y += 34) { x.fillStyle = '#1E1C22'; x.fillRect(0, y, 512, 15); } x.fillStyle = d.cloth; x.fillRect(200, 0, 112, 10);
    x.fillStyle = 'rgba(120,90,50,0.10)'; for (let i = 0; i < 40; i++) x.fillRect((i * 97) % 512, (i * 53) % 256, 14, 6);
    x.fillStyle = '#F4F0E4'; x.fillRect(150, 78, 62, 30); x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(150, 78, 62, 30); x.fillStyle = ink; x.font = '900 22px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d.num || '1127', 181, 94);
  } else if (d.body === 'robe') { x.fillStyle = '#F4F2EC'; x.beginPath(); x.moveTo(226, 0); x.lineTo(286, 0); x.lineTo(256, 40); x.closePath(); x.fill();
    x.fillStyle = '#D8A830'; x.fillRect(228, 0, 10, 256); x.fillRect(274, 0, 10, 256); x.strokeStyle = 'rgba(255,255,255,0.08)'; x.lineWidth = 6; for (let i = 0; i < 512; i += 40) { x.beginPath(); x.moveTo(i, 60); x.lineTo(i + 6, 256); x.stroke(); }
  } else if (d.body === 'uniform') { x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 0); x.lineTo(256, 256); x.stroke();
    for (const y of [40, 90, 140]) { x.fillStyle = '#D8B040'; x.beginPath(); x.arc(256, y, 5, 0, 7); x.fill(); }
    for (const px of [196, 290]) { x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(px, 40, 30, 30); x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 2; x.strokeRect(px, 40, 30, 30); }
    x.fillStyle = '#D8B040'; x.beginPath(); x.moveTo(296, 22); x.lineTo(316, 22); x.lineTo(316, 34); x.lineTo(306, 42); x.lineTo(296, 34); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#3A2414'; x.fillRect(0, 176, 512, 18); x.fillStyle = '#D8B040'; x.fillRect(244, 174, 24, 22);
  } else if (d.body === 'suit') {
    x.fillStyle = d.shirt; x.beginPath(); x.moveTo(206, 0); x.lineTo(306, 0); x.lineTo(256, 150); x.closePath(); x.fill();
    x.fillStyle = d.tie; x.beginPath(); x.moveTo(246, 8); x.lineTo(266, 8); x.lineTo(262, 22); x.lineTo(272, 120); x.lineTo(256, 142); x.lineTo(240, 120); x.lineTo(250, 22); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke();
    x.strokeStyle = '#000'; x.lineWidth = 4; x.beginPath(); x.moveTo(206, 0); x.lineTo(256, 150); x.lineTo(306, 0); x.stroke(); x.beginPath(); x.moveTo(256, 150); x.lineTo(256, 256); x.stroke();
    x.fillStyle = '#F4F2EC'; x.fillRect(150, 70, 34, 10);
  }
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
export function char3d(id, h = 1.5) {
  const d = CH[id], s = h / 1.5, mats = [];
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
  if (d.cap) { const cm = toon(new THREE.Color(d.cap).getHex()); cm.userData.base = new THREE.Color(d.cap); mats.push(cm); const cap = new THREE.Group(); const cr = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.12, HR * 0.98, 0.12, 28), cm); cr.position.y = 0.06; hull(cr, 1.05); cap.add(cr);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.0, HR * 0.99, 0.035, 28), toon(0x1A1A14)); band.position.y = 0.0; cap.add(band);
    const vis = new THREE.Mesh(new THREE.CylinderGeometry(HR * 0.9, HR * 0.9, 0.012, 24, 1, false, -PI / 2, PI), toon(0x121212)); vis.position.set(0, -0.012, HR * 0.35); vis.rotation.x = 0.22; vis.scale.z = 0.7; cap.add(vis);
    const bd = new THREE.Mesh(new THREE.CircleGeometry(0.028, 6), toon(0xE0B840)); bd.position.set(0, 0.07, HR * 1.06); bd.rotation.x = -0.15; cap.add(bd);
    cap.position.y = HR * 0.62; cap.rotation.x = -0.08; headG.add(cap); }
  // руки: плечо → локоть → кисть
  const arms = [-1, 1].map(sx => { const sh = new THREE.Group(); sh.position.set(sx * 0.115, 0.57, 0); rig.add(sh); const u = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8), ink); u.position.y = -0.08; sh.add(u);
    const el = new THREE.Group(); el.position.y = -0.16; sh.add(el); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 8), ink); f.position.y = -0.075; el.add(f); const hd = new THREE.Group(); hd.position.y = -0.15; el.add(hd); hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), ink)); return { sx, sh, el, hd }; });
  // реквизит: шестерёнка, молоток судьи, карманные часы
  const props = {};
  props.gear = gearMesh(0.07); props.gear.position.set(0, -0.02, 0.05);
  props.gavel = new THREE.Group(); { const wd = toon(0x6A3A1A); const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.13, 14), wd); hd.rotation.z = PI / 2; hd.position.y = -0.16; hull(hd, 1.08); props.gavel.add(hd); for (const s2 of [-1, 1]) { const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.012, 14), toon(0xD8A830)); rb.rotation.z = PI / 2; rb.position.set(s2 * 0.045, -0.16, 0); props.gavel.add(rb); } const hn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8), wd); hn.position.y = -0.08; props.gavel.add(hn); }
  props.watch = new THREE.Group(); { const cs = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 28), toon(0xE0B030)); cs.rotation.x = PI / 2; hull(cs, 1.06); props.watch.add(cs); const fcv = document.createElement('canvas'); fcv.width = fcv.height = 128; const wt = new THREE.CanvasTexture(fcv); wt.colorSpace = THREE.SRGBColorSpace; const wf = new THREE.Mesh(new THREE.CircleGeometry(0.052, 28), new THREE.MeshBasicMaterial({ map: wt, toneMapped: false })); wf.position.z = 0.0115; props.watch.add(wf);
    props.watch.draw = (ang) => { const x = fcv.getContext('2d'); x.fillStyle = '#FFF8E8'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#16110d'; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; x.fillRect(64 + Math.sin(a) * 52 - 3, 64 - Math.cos(a) * 52 - 3, 6, 6); } x.strokeStyle = '#16110d'; x.lineCap = 'round'; x.lineWidth = 7; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.sin(ang / 12) * 30, 64 - Math.cos(ang / 12) * 30); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(64 + Math.sin(ang) * 46, 64 - Math.cos(ang) * 46); x.stroke(); x.fillStyle = '#D8232A'; x.beginPath(); x.arc(64, 64, 6, 0, 7); x.fill(); wt.needsUpdate = true; }; props.watch.draw(0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.005, 6, 12), toon(0xE0B030)); ring.position.y = 0.072; props.watch.add(ring); }
  arms[1].hd.add(props.gear, props.gavel, props.watch); props.gavel.rotation.x = PI / 2; props.watch.position.set(0, -0.02, 0.06);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.24 * s, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.005; sh.scale.set(1.3, 0.8, 1); g.add(sh);
  let key = '';
  const FO = (x) => ({ skin: d.skin, nose: 1, glasses: d.glasses, bushy: !!(d.glasses || d.beard), browCol: d.beard ? '#BDBDBD' : (d.glasses ? '#8A8A8A' : undefined),
    mustache: d.must ? ((fx, my) => { x.fillStyle = d.must; x.strokeStyle = '#16110d'; x.lineWidth = 1.4; for (const s2 of [-1, 1]) { x.beginPath(); x.ellipse(fx + s2 * 8, my, 9, 4.2, s2 * -0.25, 0, PI * 2); x.fill(); x.stroke(); } }) : null });
  const o = { g, m, sh, mats, props, rig, headG, d,
    face(cam) { if (o.noYaw || !g.visible) return; const p = g.getWorldPosition(new THREE.Vector3()); const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - g.rotation.y; m.rotation.y = o.yaw ?? Math.max(-0.9, Math.min(0.9, yaw)); },
    set(P = {}) {
      const F = { ...d.face, ...(P.face || {}) }; if (P.talk != null) F.talk = P.talk; if (P.talk != null && F.mouth !== 'grille') F.mouth = P.talk > 0.05 ? 'talk' : F.mouth;
      const fk = JSON.stringify(F); if (fk !== key) { key = fk; const x = fc.getContext('2d'); x.clearRect(0, 0, 256, 256); x.save(); x.translate(128, 126); x.scale(3.3, 3.3 * 1.146); C_face(x, F, 0, 0, 38, FO(x)); x.restore(); ft.needsUpdate = true; }
      const sit = P.sit || 0, up = P.feetUp || 0;
      legs.forEach((l, i) => { let hx = -1.5 * sit, kx = 1.5 * sit; if (up) { hx = lerp0(-1.5 * sit, -1.45 - 0.03 * i, up); kx = lerp0(1.5 * sit, 0.05, up); } if (P.walk != null) { const w = Math.sin(P.walk + i * PI); hx = w * 0.5; kx = Math.max(0, -w) * 0.7; } if (P.cross && up && i === 1) { l.hp.rotation.z = 0.15; } l.hp.rotation.x = hx; l.kn.rotation.x = kx; l.hp.scale.setScalar(1 + 0.5 * up); });
      const A = [P.armL || [0.25, -0.1], P.armR || [0.25, -0.1]];
      arms.forEach((a, i) => { let [ang, e, f] = A[i]; if (P.behind) { ang = 0.35; e = -0.3; f = -0.6; } a.sh.rotation.set(-(f || 0), 0, a.sx * ang); a.el.rotation.set(0, 0, a.sx * e); });
      props.gear.visible = P.prop === 'gear'; props.gavel.visible = P.prop === 'gavel'; props.watch.visible = P.prop === 'watch'; if (P.gearSpin != null) props.gear.rotation.z = P.gearSpin; if (P.watchAng != null) props.watch.draw(P.watchAng);
      rig.position.y = -(P.bob || 0) * 0.0025; rig.rotation.x = P.lean || 0; headG.rotation.z = P.tilt || 0; headG.rotation.x = P.nod || 0; headG.rotation.y = P.turn || 0;
    } };
  o.set({}); SPRITES.push(o); return o;
}
