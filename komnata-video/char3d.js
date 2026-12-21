// Объёмные персонажи «Комнаты выдавливания»: большая круглая белая голова с жирным контуром, тело-«боб» с нарисованной
// одеждой (рубашка, галстук, бейдж, пиджак), тонкие чёрные руки и ноги с локтями/коленями. Тун-шейдинг + контур-оболочка.
// API: { g, m, sh, set(P), face(cam) }. Начало координат — между ступнями (или под тазом, если сидит), смотрит в +z.
import * as THREE from './vendor/three.module.min.js';
import { SPRITES, toon, INKC } from './world.js';
import { C_face } from './face.js';
const PI = Math.PI; const lerp0 = (a, b, k) => a + (b - a) * k;
const INKM = () => new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
function hull(m, k = 1.06) { const o = new THREE.Mesh(m.geometry, INKM()); o.scale.setScalar(k); m.add(o); return m; }
// Дизайн героев (см. CHARACTER SHEETS в PLAN.md)
export const CH = {
  BOSS: { hair: 'boss', hairC: '#A9AEB6', body: 'suit', cloth: '#1E2A47', shirt: '#F4F2EC', tie: '#D8232A', face: { eyes: 'happy', mouth: 'grille', brows: 'calm' } },
  HERO: { hair: 'part', hairC: '#1C1C24', body: 'shirt', cloth: '#8CC4F2', tie: '#1E3A7A', badge: 1, face: { eyes: 'dot', mouth: 'smile', brows: 'calm' } },
  KENTA: { hair: 'bowl', hairC: '#7A4A26', body: 'sweater', cloth: '#22A58C', face: { eyes: 'happy', mouth: 'smile', brows: 'calm' } },
  PURPLE: { hair: 'short', hairC: '#1C1C24', body: 'shirt', cloth: '#8B4FD8', face: { eyes: 'dot', mouth: 'flat', brows: 'calm' } },
  YELLOW: { hair: 'bob', hairC: '#1C1C24', body: 'shirt', cloth: '#F4C21C', face: { eyes: 'dot', mouth: 'flat', brows: 'calm' } },
  GREEN: { hair: 'short', hairC: '#3A2418', body: 'shirt', cloth: '#4CC04C', face: { eyes: 'dot', mouth: 'flat', brows: 'calm' } },
  PHOTO: { hair: 'part', hairC: '#3A2418', body: 'shirt', cloth: '#F6F6F0', tie: '#2FA040', badge: 1, face: { eyes: 'dot', mouth: 'smile', brows: 'calm' } },
};
function bodyTex(d) { // развёртка тела: u — по кругу (перед в центре), v — снизу вверх
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  x.fillStyle = d.cloth; x.fillRect(0, 0, 512, 256);
  const sh = x.createLinearGradient(0, 0, 512, 0); sh.addColorStop(0, 'rgba(0,0,0,0.18)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.06)'); sh.addColorStop(1, 'rgba(0,0,0,0.18)'); x.fillStyle = sh; x.fillRect(0, 0, 512, 256);
  const ink = '#16110d'; x.lineJoin = x.lineCap = 'round';
  if (d.body === 'suit') {
    x.fillStyle = d.shirt; x.beginPath(); x.moveTo(206, 0); x.lineTo(306, 0); x.lineTo(256, 150); x.closePath(); x.fill();
    x.fillStyle = d.tie; x.beginPath(); x.moveTo(246, 8); x.lineTo(266, 8); x.lineTo(262, 22); x.lineTo(272, 120); x.lineTo(256, 142); x.lineTo(240, 120); x.lineTo(250, 22); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke();
    x.strokeStyle = ink; x.lineWidth = 4; x.beginPath(); x.moveTo(206, 0); x.lineTo(256, 150); x.lineTo(306, 0); x.stroke(); // лацканы
    x.beginPath(); x.moveTo(256, 150); x.lineTo(256, 256); x.stroke(); for (const y of [175, 215]) { x.fillStyle = '#0E1424'; x.beginPath(); x.arc(266, y, 6, 0, 7); x.fill(); }
    x.fillStyle = '#F4F2EC'; x.fillRect(150, 70, 34, 10); // платочек в кармане
  } else if (d.body === 'shirt') {
    x.fillStyle = 'rgba(255,255,255,0.9)'; x.fillStyle = d.cloth; x.strokeStyle = ink; x.lineWidth = 4;
    x.beginPath(); x.moveTo(214, 0); x.lineTo(256, 34); x.lineTo(298, 0); x.stroke(); // воротник
    x.beginPath(); x.moveTo(256, 34); x.lineTo(256, 256); x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,0.35)'; x.stroke();
    for (const y of [70, 120, 170, 220]) { x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.arc(256, y, 4, 0, 7); x.fill(); }
    if (d.tie) { x.fillStyle = d.tie; x.beginPath(); x.moveTo(248, 24); x.lineTo(264, 24); x.lineTo(268, 130); x.lineTo(256, 150); x.lineTo(244, 130); x.closePath(); x.fill(); x.strokeStyle = ink; x.lineWidth = 3; x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(150, 90, 40, 36); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.strokeRect(150, 90, 40, 36); // карман
  } else { // свитер: косички и резинка
    x.strokeStyle = 'rgba(0,0,0,0.14)'; x.lineWidth = 5; for (let i = 0; i < 512; i += 26) { x.beginPath(); for (let y = 0; y < 256; y += 8) x.lineTo(i + Math.sin(y * 0.2) * 3, y); x.stroke(); }
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, 226, 512, 30); x.fillStyle = 'rgba(255,255,255,0.15)'; x.fillRect(0, 0, 512, 16);
  }
  if (d.badge) { x.strokeStyle = '#2A6AD8'; x.lineWidth = 6; x.beginPath(); x.moveTo(226, 0); x.lineTo(290, 120); x.moveTo(316, 0); x.lineTo(296, 120); x.stroke(); x.fillStyle = '#FFFFFF'; x.fillRect(278, 118, 36, 46); x.strokeStyle = ink; x.lineWidth = 3; x.strokeRect(278, 118, 36, 46); x.fillStyle = '#2A6AD8'; x.fillRect(284, 124, 24, 8); x.fillStyle = '#9AB0C8'; x.fillRect(284, 138, 12, 14); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function hairTex(d) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = d.hairC; x.fillRect(0, 0, 256, 128);
  x.strokeStyle = d.hair === 'boss' ? 'rgba(60,64,72,0.55)' : 'rgba(255,255,255,0.10)'; x.lineWidth = d.hair === 'boss' ? 3 : 4;
  for (let i = 0; i < 256; i += d.hair === 'boss' ? 9 : 16) { x.beginPath(); x.moveTo(i, 0); x.bezierCurveTo(i + 6, 40, i - 6, 80, i + 4, 128); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
export function char3d(id, h = 1.5) {
  const d = CH[id], s = h / 1.5, mats = [];
  const M = (c, map) => { const m = toon(c, map || null); m.userData.base = new THREE.Color(c); mats.push(m); return m; };
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m); const rig = new THREE.Group(); rig.scale.setScalar(s); m.add(rig);
  const ink = M(INKC), skin = M(0xFBF8F2);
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
  if (d.hair === 'part') { seg(1.05, 0, 2 * PI, 0, PI * 0.33, -0.22); seg(1.06, FR - PI * 0.32, PI * 0.36, PI * 0.18, PI * 0.12, -0.05); seg(1.05, FR + PI * 0.55, PI * 0.9, PI * 0.3, PI * 0.22, 0); }
  else if (d.hair === 'boss') { seg(1.06, 0, 2 * PI, 0, PI * 0.3, -0.3); seg(1.05, FR + PI * 0.45, PI * 1.1, PI * 0.25, PI * 0.32, 0); }
  else if (d.hair === 'bowl') { seg(1.06, 0, 2 * PI, 0, PI * 0.36, 0); seg(1.05, FR + PI * 0.4, PI * 1.2, PI * 0.3, PI * 0.3, 0); }
  else if (d.hair === 'short') { seg(1.05, 0, 2 * PI, 0, PI * 0.31, -0.25); seg(1.04, FR + PI * 0.55, PI * 0.9, PI * 0.28, PI * 0.2, 0); }
  else if (d.hair === 'bob') { seg(1.06, 0, 2 * PI, 0, PI * 0.34, -0.1); seg(1.07, FR + PI * 0.3, PI * 1.4, PI * 0.25, PI * 0.42, 0); }
  // руки: плечо → локоть → кисть
  const arms = [-1, 1].map(sx => { const sh = new THREE.Group(); sh.position.set(sx * 0.115, 0.57, 0); rig.add(sh); const u = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8), ink); u.position.y = -0.08; sh.add(u);
    const el = new THREE.Group(); el.position.y = -0.16; sh.add(el); const f = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.15, 8), ink); f.position.y = -0.075; el.add(f); const hd = new THREE.Group(); hd.position.y = -0.15; el.add(hd); hd.add(new THREE.Mesh(new THREE.SphereGeometry(0.027, 10, 8), ink)); return { sx, sh, el, hd }; });
  // реквизит
  const props = {};
  const scrC = document.createElement('canvas'); scrC.width = 90; scrC.height = 160; { const x = scrC.getContext('2d'); const gr = x.createLinearGradient(0, 0, 0, 160); gr.addColorStop(0, '#5AC8FA'); gr.addColorStop(1, '#2A6AD8'); x.fillStyle = gr; x.fillRect(0, 0, 90, 160); x.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 4; i++) x.fillRect(10, 20 + i * 34, 70, 22); x.fillStyle = '#FFD84A'; x.fillRect(10, 20, 22, 22); }
  const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  props.phone = new THREE.Group(); { const b = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.15, 0.012), M(0x1A1A22)); props.phone.add(b); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.135), new THREE.MeshBasicMaterial({ map: scrT, toneMapped: false })); sc.position.z = -0.007; sc.rotation.y = PI; props.phone.add(sc); }
  props.gift = new THREE.Group(); { const red = M(0xD8232A), yel = M(0xF4C21C); for (const [w, h, dd, x, y, z] of [[0.26, 0.02, 0.2, 0, 0.01, 0], [0.26, 0.18, 0.015, 0, 0.09, 0.0925], [0.26, 0.18, 0.015, 0, 0.09, -0.0925], [0.015, 0.18, 0.2, 0.1225, 0.09, 0], [0.015, 0.18, 0.2, -0.1225, 0.09, 0]]) { const w0 = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), red); w0.position.set(x, y, z); hull(w0, 1.04); props.gift.add(w0); }
    for (const z of [0.1, -0.1]) { const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.185, 0.004), yel); r1.position.set(0, 0.09, z); props.gift.add(r1); }
    const lid = new THREE.Group(); lid.position.set(0, 0.18, -0.1); props.gift.add(lid); const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.22), red); hull(l, 1.06); l.position.set(0, 0.02, 0.1); lid.add(l); const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.225), yel); r2.position.set(0, 0.02, 0.1); lid.add(r2); props.gift.lid = lid;
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), M(0x3A0608)); for (const [w, x, z, r] of [[0.24, 0, 0.09, 0], [0.24, 0, -0.09, 0], [0.18, 0.12, 0, 1], [0.18, -0.12, 0, 1]]) { const wl = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.17), M(0x9A1418)); wl.material.side = THREE.DoubleSide; wl.position.set(x, 0.09, z); wl.rotation.y = r * PI / 2; props.gift.add(wl); } inside.rotation.x = -PI / 2; inside.position.y = 0.021; props.gift.add(inside); }
  props.keys = new THREE.Group(); { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.004, 6, 16), M(0xC8C8D0)); props.keys.add(ring); const k = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.004), M(0xE0B040)); k.position.y = -0.045; props.keys.add(k);
    const tc = document.createElement('canvas'); tc.width = 64; tc.height = 160; const x = tc.getContext('2d'); x.fillStyle = '#D8232A'; x.fillRect(0, 0, 64, 160); x.fillStyle = '#fff'; x.font = '900 22px sans-serif'; x.save(); x.translate(40, 150); x.rotate(-PI / 2); x.fillText('STORAGE', 0, 0); x.restore(); const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.006), new THREE.MeshToonMaterial({ map: tt, gradientMap: ink.gradientMap })); tag.position.set(0.02, -0.09, 0); props.keys.add(tag); }
  props.mug = new THREE.Group(); { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.07, 12), M(0xFFFFFF)); hull(c, 1.08); props.mug.add(c); }
  props.shades = new THREE.Group(); for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), M(0x101018)); l.scale.set(1.1, 0.75, 0.3); l.position.set(sx * 0.085, 0.03, HR * 0.96); props.shades.add(l); } { const br = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.01), M(0x101018)); br.position.set(0, 0.05, HR * 1.0); props.shades.add(br); } headG.add(props.shades);
  rig.add(props.phone, props.gift); arms[1].hd.add(props.keys, props.mug);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.24 * s, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.005; sh.scale.set(1.3, 0.8, 1); g.add(sh);
  let key = '';
  const o = { g, m, sh, mats, props, rig, headG, d,
    face(cam) { if (o.noYaw || !g.visible) return; const p = g.getWorldPosition(new THREE.Vector3()); const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - g.rotation.y; m.rotation.y = o.yaw ?? Math.max(-0.9, Math.min(0.9, yaw)); },
    set(P = {}) {
      const F = { ...d.face, ...(P.face || {}) }; if (P.talk != null) F.talk = P.talk; if (P.talk != null && F.mouth !== 'grille') F.mouth = P.talk > 0.05 ? 'talk' : F.mouth;
      const fk = JSON.stringify(F); if (fk !== key) { key = fk; const x = fc.getContext('2d'); x.clearRect(0, 0, 256, 256); x.save(); x.translate(128, 126); x.scale(3.3, 3.3 * 1.146); C_face(x, F, 0, 0, 38, id === 'BOSS' ? { bushy: true, browCol: '#6A6E76' } : {}); x.restore(); ft.needsUpdate = true; }
      const sit = P.sit || 0, up = P.feetUp || 0;
      legs.forEach((l, i) => { let hx = -1.5 * sit, kx = 1.5 * sit; if (up) { hx = lerp0(-1.5 * sit, -1.45 - 0.03 * i, up); kx = lerp0(1.5 * sit, 0.05, up); } if (P.walk != null) { const w = Math.sin(P.walk + i * PI); hx = w * 0.5; kx = Math.max(0, -w) * 0.7; } if (P.cross && up && i === 1) { l.hp.rotation.z = 0.15; } l.hp.rotation.x = hx; l.kn.rotation.x = kx; l.hp.scale.setScalar(1 + 0.5 * up); });
      const hold = P.prop === 'phone' || P.prop === 'gift';
      const A = [P.armL || [0.25, -0.1], P.armR || [0.25, -0.1]];
      arms.forEach((a, i) => { let [ang, e, f] = A[i]; let ex = 0; if (hold) { ang = 0.3; e = 0.2; f = P.prop === 'gift' ? 1.1 : 1.0; ex = -1.0; } if (P.behind) { ang = 0.35; e = -0.3; f = -0.6; } a.sh.rotation.set(-(f || 0), 0, a.sx * ang); a.el.rotation.set(ex, 0, a.sx * e); });
      props.phone.visible = P.prop === 'phone'; props.gift.visible = P.prop === 'gift'; props.keys.visible = P.prop === 'keys'; props.mug.visible = P.prop === 'mug'; props.shades.visible = !!P.shades;
      if (P.prop === 'phone') { props.phone.position.set(0, 0.5, 0.3); props.phone.rotation.set(-0.5, 0, 0); }
      if (P.prop === 'gift') { props.gift.position.set(0, 0.36, 0.3); props.gift.lid.rotation.x = -(P.open || 0) * 1.9; }
      rig.position.y = -(P.bob || 0) * 0.0025; rig.rotation.x = P.lean || 0; headG.rotation.z = P.tilt || 0; headG.rotation.x = P.nod || 0; headG.rotation.y = P.turn || 0;
    } };
  o.set({}); SPRITES.push(o); return o;
}
