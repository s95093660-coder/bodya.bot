// Объёмные 3D-персонажи «Зеркала»: тун-шейдинг + тёмный контур, лицо рисуется на голове-шаре (как в 2D-стиле).
// API как у sprite(): { g, m, sh, set(P, cam, tint), face(cam) }. Начало координат — между ступнями, смотрит в +z.
import * as THREE from './vendor/three.module.min.js';
import { SPRITES, toon, outline, INKC } from './world.js';
import { D, drawFace } from './chars.js';
const PI = Math.PI;
const BODYC = { nightie: [0xF0A8C8, 0xFFF2F8], coat: [null, 0xF2EEE6] };
const HAIRC = { long: 0x5A2E3A, blond: 0xE8C050, curly: 0x3A2420 };
const INKM = () => new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
function hull(m, k = 1.07) { const o = new THREE.Mesh(m.geometry, INKM()); o.scale.setScalar(k); m.add(o); return m; }
export function char3d(id, h = 1.5) {
  const d = D[id], s = h / 1.5, mats = [];
  const M = (c, o = {}) => { const m = toon(c, null, o); m.userData.base = new THREE.Color(c); mats.push(m); return m; };
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m); const rig = new THREE.Group(); rig.scale.setScalar(s); m.add(rig);
  const ink = M(INKC), skin = M(0xF7E4CE), hairM = M(HAIRC[d.hair] || 0x3A2420);
  const dressC = d.body === 'coat' ? new THREE.Color(d.coat).getHex() : BODYC.nightie[0], dress = M(dressC), lace = M(0xFFF2F8);
  // ноги-палочки (как в 2D-стиле: одна тонкая чёрная линия) с шарнирами у бёдер
  const legs = [-0.045, 0.045].map(x => { const hp = new THREE.Group(); hp.position.set(x, 0.38, 0); rig.add(hp); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.37, 8), ink); l.position.y = -0.185; hp.add(l); const f = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 8), ink); f.scale.set(0.85, 0.5, 1.5); f.position.set(0, -0.36, 0.025); hp.add(f); return hp; });
  // платье (тело вращения)
  const prof = [[0.0, 0.36], [0.1, 0.362], [0.14, 0.4], [0.145, 0.48], [0.125, 0.58], [0.085, 0.645], [0.0, 0.66]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 28), dress); body.castShadow = true; hull(body, 1.07); body.children[0].scale.set(1.09, 1.03, 1.09); rig.add(body);
  if (d.body === 'nightie') { const tr = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.014, 6, 24), lace); tr.rotation.x = PI / 2; tr.position.y = 0.6; rig.add(tr); const bow = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), M(0xC8508A)); bow.scale.set(1.6, 0.9, 0.8); bow.position.set(0, 0.56, 0.13); rig.add(bow); }
  else { const col = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 3), M(0xF2EEE6)); col.rotation.x = PI; col.position.set(0, 0.6, 0.11); rig.add(col); }
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.08, 10), skin); neck.position.y = 0.66; rig.add(neck);
  // голова + лицо (сферический сегмент с текстурой)
  const HR = 0.25, HY = 0.89; const headG = new THREE.Group(); headG.position.y = HY; rig.add(headG);
  const head = new THREE.Mesh(new THREE.SphereGeometry(HR, 32, 24), skin); head.castShadow = true; hull(head, 1.06); headG.add(head);
  const fc = document.createElement('canvas'); fc.width = fc.height = 256; const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const fm = new THREE.MeshBasicMaterial({ map: ft, transparent: true, alphaTest: 0.2, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.004, 24, 24, PI / 2 - PI * 0.32, PI * 0.64, PI * 0.2, PI * 0.56), fm); headG.add(face);
  // волосы
  if (d.hair === 'long' || d.hair === 'blond') {
    const back = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.1, 28, 20, 0, PI * 2, 0, PI * 0.62), hairM); back.rotation.x = -0.95; back.position.set(0, 0.0, -0.01); hull(back, 1.04); headG.add(back);
    const L = d.hair === 'long' ? 0.44 : 0.3; const cur = new THREE.Mesh(new THREE.CylinderGeometry(HR * 1.08, HR * 1.2, L, 24, 1, true, PI * 0.5, PI), new THREE.MeshToonMaterial({ color: hairM.color, gradientMap: hairM.gradientMap, side: THREE.DoubleSide })); mats.push(cur.material); cur.material.userData.base = hairM.userData.base;
    cur.position.set(0, -L / 2 + 0.02, -0.015); headG.add(cur); const co = new THREE.Mesh(cur.geometry, INKM()); co.scale.set(1.04, 1.0, 1.04); cur.add(co);
    for (const sx of [-1, 1]) { const lock = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, L * 0.7, 4, 8), hairM); lock.position.set(sx * HR * 0.92, -L * 0.38, 0.05); lock.rotation.z = sx * 0.08; hull(lock, 1.08); headG.add(lock); }
    const bang = new THREE.Mesh(new THREE.SphereGeometry(HR * 1.05, 28, 10, PI / 2 - PI * 0.34, PI * 0.68, PI * 0.06, PI * 0.14), hairM); headG.add(bang); const bo = new THREE.Mesh(bang.geometry, INKM()); bo.scale.setScalar(1.025); bang.add(bo);
  } else if (d.hair === 'curly') { for (let k = 0; k < 14; k++) { const a = (k / 14) * PI * 2, b = k % 2 ? 0.35 : 0.75; const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), hairM); c.position.set(Math.cos(a) * HR * 0.95 * Math.sin(b + 0.6), HR * Math.cos(b + 0.6) * 0.9, Math.sin(a) * HR * 0.95 * Math.sin(b + 0.6) - 0.03); if (c.position.z > 0.11 && c.position.y < 0.14) continue; hull(c, 1.08); headG.add(c); } }
  // руки: плечо → локоть → кисть
  const arms = [-1, 1].map(sx => { const sh = new THREE.Group(); sh.position.set(sx * 0.11, 0.58, 0); rig.add(sh); const u = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.17, 8), ink); u.position.y = -0.085; sh.add(u);
    const el = new THREE.Group(); el.position.y = -0.17; sh.add(el); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8), ink); f.position.y = -0.08; el.add(f); const hd = new THREE.Group(); hd.position.y = -0.16; el.add(hd); const hb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), ink); hd.add(hb); return { sx, sh, el, hd }; });
  // реквизит
  const props = {};
  props.phone = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.16, 0.012), M(0x1A1A22)); props.phone.add(b); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.14), new THREE.MeshBasicMaterial({ color: 0x8AC8FF, toneMapped: false })); sc.position.z = -0.007; sc.rotation.y = PI; props.phone.add(sc); props.flash = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), new THREE.MeshBasicMaterial({ color: 0xFFFFF0, toneMapped: false })); props.flash.position.set(0.025, 0.06, 0.01); props.phone.add(props.flash); }
  props.towel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.04), M(0xF4A8C4)); hull(props.towel, 1.06);
  props.brush = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), M(0x2A2A2A)); st.position.y = 0.08; props.brush.add(st); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), M(0xF0A8C8)); tip.scale.y = 1.8; tip.position.y = 0.18; props.brush.add(tip); }
  props.lipstick = new THREE.Group(); { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 8), M(0xE0B040)); props.lipstick.add(a); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.04, 8), M(0xD21E3C)); b.position.y = 0.045; props.lipstick.add(b); }
  rig.add(props.phone, props.towel); arms[1].hd.add(props.brush, props.lipstick); for (const k of ['phone', 'towel', 'brush', 'lipstick']) props[k].visible = false;
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.24 * s, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.3, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.005; sh.scale.set(1.3, 0.8, 1); g.add(sh);
  let key = '', lie = 0, tk = -1;
  const o = { g, m, sh, mats,
    face(cam) { if (lie || !g.visible) return; const p = g.getWorldPosition(new THREE.Vector3()); m.rotation.set(0, (o.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z)) - g.rotation.y, 0); },
    set(P = {}, cam, tint = 0xffffff) {
      lie = P.lie ? 1 : 0;
      const fk = JSON.stringify([P.face, P.mk, P.talk && Math.round(P.talk * 4)]); if (fk !== key) { key = fk; const x = fc.getContext('2d'); x.clearRect(0, 0, 256, 256); x.save(); x.translate(128, 100); x.scale(2.7, 2.9); drawFace(x, d, [0, 0], P); x.restore(); ft.needsUpdate = true; }
      if (tint !== tk) { tk = tint; const tc = new THREE.Color(tint); for (const mt of mats) if (mt.userData.base) mt.color.copy(mt.userData.base).multiply(tc); fm.color.copy(tc); }
      const hold = P.prop === 'phone' || P.prop === 'towel';
      const A = [P.armL || [0.22, -0.1], P.armR || [0.22, -0.1]];
      arms.forEach((a, i) => { let [ang, e, f] = A[i]; if (hold) { ang = 0.35; e = 0.25; f = 1.25; } a.sh.rotation.set(-(f || 0), 0, a.sx * ang); a.el.rotation.set(hold ? -1.2 : 0, 0, a.sx * e); });
      for (const k of ['phone', 'towel', 'brush', 'lipstick']) props[k].visible = P.prop === k;
      if (hold) { const p = P.prop === 'phone' ? props.phone : props.towel; p.position.set(0, 0.5, 0.33); p.rotation.set(P.prop === 'phone' ? -0.55 : -0.2, 0, 0); }
      props.flash.visible = !!P.flash;
      legs.forEach((l, i) => { l.rotation.x = P.walk != null ? Math.sin(P.walk + i * PI) * 0.45 : 0; });
      rig.position.y = -(P.bob || 0) * 0.0025; headG.rotation.z = P.tilt || 0; headG.rotation.x = P.nod || 0;
    } };
  SPRITES.push(o); return o;
}
