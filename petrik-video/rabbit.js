// Кролики-«петрики»: детальный герой (крупные планы, золотой петрик) и инстансная толпа на тысячи особей (гора, улицы).
import * as THREE from './vendor/three.module.min.js';
import { INKC } from './world.js';
const PI = Math.PI;
const INKM = () => new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide });
const hull = (m, k = 1.04) => { const o = new THREE.Mesh(m.geometry, INKM()); o.scale.setScalar(k); m.add(o); return m; };
// текстура глаза: белок, радужка с градиентом, зрачок, два блика
export function eyeTex(iris = '#2E8CF0', dark = '#0E3A9A') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#16110d'; x.beginPath(); x.arc(128, 128, 127, 0, 7); x.fill();
  x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(128, 128, 118, 0, 7); x.fill();
  const g = x.createRadialGradient(128, 140, 10, 128, 135, 92); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, iris); g.addColorStop(0.85, dark); g.addColorStop(1, '#0A0A14');
  x.fillStyle = g; x.beginPath(); x.arc(128, 136, 90, 0, 7); x.fill();
  x.strokeStyle = 'rgba(255,255,255,0.25)'; x.lineWidth = 3; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; x.beginPath(); x.moveTo(128 + Math.cos(a) * 46, 136 + Math.sin(a) * 46); x.lineTo(128 + Math.cos(a) * 80, 136 + Math.sin(a) * 80); x.stroke(); }
  x.fillStyle = '#05050A'; x.beginPath(); x.arc(128, 138, 42, 0, 7); x.fill();
  x.fillStyle = '#FFFFFF'; x.beginPath(); x.ellipse(98, 104, 26, 20, -0.5, 0, 7); x.fill(); x.beginPath(); x.arc(160, 170, 11, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const EYES = { blue: ['#3A9CFF', '#0E3A9A'], green: ['#5ADA4A', '#1A6A1A'], amber: ['#FFB43A', '#8A4A0A'], gold: ['#3AA8FF', '#0A3A8A'] };
const furT = (base) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 3000; i++) { x.strokeStyle = r() < 0.5 ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.10)'; x.lineWidth = 1; const X = r() * 256, Y = r() * 256; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + (r() - 0.5) * 3, Y + 4 + r() * 4); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; };
// ---------- герой ----------
// o.fur: '#F6F4F0' белый, o.gold: true — золотой (гранёный, блестящий), o.eye: blue/green/amber
export function rabbit3d(o = {}) {
  const g = new THREE.Group(), m = new THREE.Group(); g.add(m);
  const gold = !!o.gold, furC = o.fur || '#F6F4F0';
  const fur = gold ? new THREE.MeshStandardMaterial({ color: 0xF2B21E, metalness: 0.55, roughness: 0.28, emissive: 0x6A3A00, emissiveIntensity: 0.55, flatShading: true })
    : new THREE.MeshStandardMaterial({ color: 0xffffff, map: furT(furC), roughness: 0.95 });
  const belly = gold ? new THREE.MeshStandardMaterial({ color: 0xFFD25A, metalness: 0.5, roughness: 0.25, emissive: 0x7A4A00, emissiveIntensity: 0.55, flatShading: true }) : new THREE.MeshStandardMaterial({ color: new THREE.Color(furC).lerp(new THREE.Color(0xffffff), 0.6), roughness: 0.95 });
  const pink = new THREE.MeshStandardMaterial({ color: gold ? 0xFF9A6A : 0xF6A6B8, roughness: 0.7, emissive: gold ? 0x4A1A00 : 0 });
  const seg = gold ? [12, 9] : [32, 22];
  const S = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1, ol = 1.04) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, seg[0], seg[1]), mat); s.position.set(x, y, z); s.scale.set(sx, sy, sz); s.castShadow = true; if (ol) hull(s, ol); return s; };
  const body = S(0.22, fur, 0, 0.22, 0, 1.0, 1.08, 0.95); m.add(body);
  m.add(S(0.15, belly, 0, 0.2, 0.09, 1, 1.15, 0.8, 0));
  for (const sx of [-1, 1]) { m.add(S(0.075, fur, sx * 0.1, 0.045, 0.13, 0.8, 0.5, 1.5)); m.add(S(0.05, fur, sx * 0.07, 0.2, 0.19, 0.8, 1, 0.9)); }
  m.add(S(0.07, belly, 0, 0.14, -0.21, 1, 1, 1, 0));
  const head = new THREE.Group(); head.position.set(0, 0.52, 0.03); m.add(head);
  head.add(S(0.19, fur, 0, 0, 0, 1.05, 0.95, 0.95));
  for (const sx of [-1, 1]) head.add(S(0.075, belly, sx * 0.075, -0.07, 0.12, 1, 0.8, 0.8, 0));
  const nose = S(0.026, pink, 0, -0.035, 0.182, 1.2, 0.85, 0.8, 0); head.add(nose);
  // рот: тёмный овал, открывается
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 10), new THREE.MeshBasicMaterial({ color: 0x3A0A10 })); mouth.position.set(0, -0.095, 0.155); mouth.scale.set(1, 0.05, 0.4); head.add(mouth);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), new THREE.MeshBasicMaterial({ color: 0xE8606A })); tongue.position.set(0, -0.012, 0.01); mouth.add(tongue);
  // усы
  const wm = new THREE.LineBasicMaterial({ color: gold ? 0xFFF0C0 : 0x8A8A8A }); for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { const gg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx * 0.06, -0.05 + k * 0.012, 0.16), new THREE.Vector3(sx * 0.2, -0.04 + (k - 1) * 0.03, 0.12)]); head.add(new THREE.Line(gg, wm)); }
  // глаза
  const ec = EYES[o.eye || (gold ? 'gold' : 'blue')]; const et = eyeTex(ec[0], ec[1]); const eyes = [], lids = [];
  for (const sx of [-1, 1]) { const eg = new THREE.Group(); eg.position.set(sx * 0.078, 0.025, 0.135); eg.rotation.y = sx * 0.32; head.add(eg);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.072, 24, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 })); ball.scale.z = 0.62; eg.add(ball);
    const ir = new THREE.Mesh(new THREE.CircleGeometry(0.07, 32), new THREE.MeshBasicMaterial({ map: et, transparent: true, toneMapped: false })); ir.position.z = 0.046; eg.add(ir); eyes.push(ir);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.076, 20, 10, 0, PI * 2, 0, PI / 2), fur); lid.scale.z = 0.68; const lg = new THREE.Group(); lg.add(lid); lg.rotation.x = -1.9; eg.add(lg); lids.push(lg);
    if (o.lashes !== false) { } }
  // уши
  const ears = [];
  for (const sx of [-1, 1]) { const eg = new THREE.Group(); eg.position.set(sx * 0.075, 0.14, -0.02); head.add(eg);
    const e = S(0.055, fur, 0, 0.17, 0, 1, 3.4, 0.55); eg.add(e); const inn = S(0.034, pink, 0, 0.16, 0.022, 1, 3.6, 0.3, 0); eg.add(inn); eg.rotation.z = -sx * 0.14; ears.push(eg); }
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -PI / 2; sh.position.y = 0.004; g.add(sh);
  const R = { g, m, head, body, ears, lids, mouth, eyes, fur,
    // P: bob, blink(0..1), lid (0 открыт .. 1 закрыт), mouth(0..1), earL/earR, turn, nod, tilt, squash
    set(P = {}) { const lid = Math.max(P.lid || 0, P.blink || 0); lids.forEach(l => l.rotation.x = -1.9 + lid * 1.9);
      mouth.scale.set(1 + (P.mouth || 0) * 0.3, 0.05 + (P.mouth || 0) * 0.9, 0.4 + (P.mouth || 0) * 0.3);
      ears[0].rotation.z = 0.14 + (P.earL || 0); ears[1].rotation.z = -0.14 - (P.earR || 0); ears.forEach((e, i) => e.rotation.x = (P.earB || 0));
      head.rotation.set(P.nod || 0, P.turn || 0, P.tilt || 0); m.position.y = Math.abs(P.bob || 0) * 0.04; const sq = P.squash || 0; m.scale.set(1 + sq * 0.12, 1 - sq * 0.12, 1 + sq * 0.12);
      eyes.forEach(e => { e.position.x = (P.lookX || 0) * 0.012; e.position.y = (P.lookY || 0) * 0.012; }); } };
  R.set({}); return R;
}
// ---------- толпа ----------
function mergeG(parts) { // parts: [geometry, matrix4, color]
  let n = 0; const gs = parts.map(([geo, mx, col]) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(mx); n += g.attributes.position.count; return [g, new THREE.Color(col)]; });
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  gs.forEach(([g, c]) => { const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { P.set([p.getX(i), p.getY(i), p.getZ(i)], (o + i) * 3); N.set([nn.getX(i), nn.getY(i), nn.getZ(i)], (o + i) * 3); C.set([c.r, c.g, c.b], (o + i) * 3); if (uv) U.set([uv.getX(i), uv.getY(i)], (o + i) * 2); } o += p.count; });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return r;
}
const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
// тело толпы: всё в одной геометрии (белый мех, розовые уши/нос) — цвет экземпляра умножается
const BODYG = (() => { const sp = (r, a = 9, b = 7) => new THREE.SphereGeometry(r, a, b); const W = 0xffffff, PK = 0xF2A0B4;
  return mergeG([[sp(0.22), M4(0, 0.22, 0, 1, 1.08, 0.95), W], [sp(0.19), M4(0, 0.52, 0.03, 1.05, 0.95, 0.95), W], [sp(0.07, 6, 5), M4(-0.1, 0.045, 0.13, 0.8, 0.5, 1.5), W], [sp(0.07, 6, 5), M4(0.1, 0.045, 0.13, 0.8, 0.5, 1.5), W],
    [sp(0.055, 7, 5), M4(-0.085, 0.82, 0.01, 1, 3.3, 0.55, 0, 0, 0.15), W], [sp(0.055, 7, 5), M4(0.085, 0.82, 0.01, 1, 3.3, 0.55, 0, 0, -0.15), W],
    [sp(0.034, 6, 4), M4(-0.085, 0.81, 0.032, 1, 3.4, 0.3, 0, 0, 0.15), PK], [sp(0.034, 6, 4), M4(0.085, 0.81, 0.032, 1, 3.4, 0.3, 0, 0, -0.15), PK], [sp(0.026, 5, 4), M4(0, 0.485, 0.212, 1.2, 0.85, 0.8), PK]]); })();
const EYEG = (() => { const c = new THREE.CircleGeometry(0.064, 14); return mergeG([[c, M4(-0.08, 0.56, 0.198, 1, 1, 1, 0, -0.38, 0), 0xffffff], [c, M4(0.08, 0.56, 0.198, 1, 1, 1, 0, 0.38, 0), 0xffffff]]); })();
const BLINKG = (() => { const c = new THREE.CircleGeometry(0.07, 12); return mergeG([[c, M4(-0.078, 0.555, 0.172, 1, 1, 1, 0, -0.32, 0), 0xffffff], [c, M4(0.078, 0.555, 0.172, 1, 1, 1, 0, 0.32, 0), 0xffffff]]); })();
export const FURCOL = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF', '#F4EEE4', '#FFFFFF', '#E8D4B8', '#C8A07A', '#B8B8C0', '#F0A050', '#FFFFFF', '#8A6A4A'];
// crowd(list, sectors): list — [{x,y,z,yaw,s,c,e}], делится на сектора по углу для отсечения камерой
export function crowd(list, sectors = 16) {
  const g = new THREE.Group(); const bodyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  const eyeMs = ['blue', 'green', 'amber'].map(k => new THREE.MeshBasicMaterial({ map: eyeTex(...EYES[k]), toneMapped: false }));
  const groups = Array.from({ length: sectors }, () => []); list.forEach((r, i) => { r.i = i; const a = (Math.atan2(r.x, r.z) + PI) / (2 * PI); groups[Math.min(sectors - 1, Math.floor(a * sectors))].push(r); });
  const meshes = [];
  groups.forEach(lst => { if (!lst.length) return; const b = new THREE.InstancedMesh(BODYG, bodyM, lst.length); b.receiveShadow = false; b.castShadow = false;
    const es = [0, 1, 2].map(k => { const n = lst.filter(r => r.e === k).length; return n ? new THREE.InstancedMesh(EYEG, eyeMs[k], n) : null; });
    lst.forEach((r, j) => b.setColorAt(j, new THREE.Color(FURCOL[r.c % FURCOL.length])));
    g.add(b); es.forEach(e => e && g.add(e)); meshes.push({ b, es, lst }); });
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  // update(fn): fn(r) → {x,y,z,yaw,s,tilt} — позиции на кадр
  function update(fn) { meshes.forEach(({ b, es, lst }) => { const ec = [0, 0, 0]; let any = false;
      lst.forEach((r, j) => { const p = fn(r); e3.set(p.pitch || 0, p.yaw, p.tilt || 0); q.setFromEuler(e3); pv.set(p.x, p.y, p.z); sv.setScalar(p.s); mx.compose(pv, q, sv); b.setMatrixAt(j, mx); const k = r.e; if (es[k]) { if (p.blink) mx.makeScale(0, 0, 0); es[k].setMatrixAt(ec[k]++, mx); } });
      b.instanceMatrix.needsUpdate = true; es.forEach(e => { if (e) { e.instanceMatrix.needsUpdate = true; e.computeBoundingSphere(); } }); b.computeBoundingSphere(); }); }
  return { g, update, list };
}
