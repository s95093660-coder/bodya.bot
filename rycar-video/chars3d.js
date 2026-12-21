// Объёмные мультяшные персонажи: Тимка, сэр Громбальд, горожане, лошадь, курица
import * as THREE from './vendor/three.module.min.js';
import { linen, knit, wool, scratches, wood, quilt, R } from './tex.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([75, 75, 75, 255, 145, 145, 145, 255, 205, 205, 205, 255, 240, 240, 240, 255]), 4, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const M = {
  std: (color, rough = 0.6, metal = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...o }),
  toon: (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...o }),
};
const SCR = scratches([2, 2]);
const SKE = { emissive: 0x5a2410, emissiveIntensity: 0.12 };
export const MAT = {
  skinT: M.toon(0xd88c5c, SKE), skinK: M.toon(0xd4845a, SKE),
  white: M.toon(0xffffff), black: M.toon(0x0b0806),
  hairT: M.toon(0x6e3a1c), tunic: M.toon(0xffffff, { map: quilt('#d9bd8e', '#6a4a2a', [3, 1]) }), sleeve: M.toon(0xffffff, { map: quilt('#d4b888', '#6a4a2a', [1, 2], true) }),
  belt: M.toon(0x5a3a22), trous: M.toon(0x6a4a34, { map: linen('#6a4a34', [2, 2]) }), boot: M.toon(0x5b3a22),
  scarf: M.toon(0xe0342a, { map: knit('#e0342a', [6, 1]) }), brass: M.std(0xd8a845, 0.3, 1), pine: M.toon(0xffffff, { map: wood('#e0bb85', '#9c6a35', [1, 3]) }),
  rope: M.toon(0xa88a5a),
  steel: M.std(0xc9ced8, 0.38, 0.55, { roughnessMap: SCR, envMapIntensity: 0.9 }), steelD: M.std(0xa9b0bc, 0.42, 0.55, { roughnessMap: SCR, envMapIntensity: 0.8 }),
  gold: M.std(0xe8b440, 0.35, 0.7), slit: M.toon(0x0a0a10), red: M.toon(0xe0402f), cape: M.toon(0xffffff, { map: wool('#b0221d', [3, 4]), side: THREE.DoubleSide }),
  shield: M.toon(0xb3261f), leather: M.toon(0x4a2c18),
};
Object.values(MAT).forEach(m => { if (m.map) m.map.colorSpace = THREE.SRGBColorSpace; });
function mesh(geo, mat, parent, pos, scale, rot) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
  if (pos) m.position.copy(pos); if (scale) m.scale.copy(scale); if (rot) m.rotation.set(rot[0], rot[1], rot[2], rot[3] || 'XYZ'); if (parent) parent.add(m); return m;
}
const G = (parent, pos) => { const g = new THREE.Group(); if (pos) g.position.copy(pos); if (parent) parent.add(g); return g; };
const SPH = new THREE.SphereGeometry(1, 40, 28), SPHl = new THREE.SphereGeometry(1, 20, 14);
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 8, 20);

// ---------- голова-«колышек» с нарисованным лицом (как в референсе) ----------
export function makeHead(S) {
  const g = new THREE.Group(), R0 = S.R, HH = S.H || R0 * 2.7, skin = S.skin;
  const head = mesh(new THREE.LatheGeometry(pegProfile(R0, HH), 48), skin, g);
  const AW = 2.3, W = 512, H = 512;
  const fc = document.createElement('canvas'); fc.width = W; fc.height = H; const fx = fc.getContext('2d');
  const ft = new THREE.CanvasTexture(fc); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
  const patch = new THREE.Mesh(new THREE.LatheGeometry(pegProfile(R0 * 1.004, HH * 1.002, -0.98, 0.98, 48), 40, -AW / 2, AW), new THREE.MeshToonMaterial({ map: ft, transparent: true, gradientMap: GRAD, ...SKE, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false }));
  patch.userData.noOL = true; g.add(patch);
  // координаты на лице: az (рад, вправо от зрителя +), yn (-1 низ … 1 верх)
  const P = (az, yn) => [(az + AW / 2) / AW * W, (1 - (yn + 0.98) / 1.96) * H];
  const px = W / AW * 0.01; // пикселей на 0.01 рад
  if (S.nose) { const nm = mesh(SPH, S.noseM || skin, g, V(0, S.nose.yn * HH / 2, R0 * 0.98), V(S.nose.r, S.nose.r * (S.nose.sy || 1), S.nose.r * 0.9)); }
  let lastKey = '';
  const col = S.ink || '#1e120c';
  function eye(cx, cy, f, s) {
    const wide = f.wide || 0, sq = Math.max(f.squint || 0, s < 0 ? f.squintR || 0 : f.squintL || 0), open = clamp01((f.open ?? 1)), shock = f.shock || 0;
    const rx = S.eyeW * (1 + wide * 0.35 + shock * 0.6), ry = S.eyeH * (1 + wide * 0.4 + shock * 0.6);
    if (sq > 0.75 || open < 0.2) { fx.save(); fx.strokeStyle = col; fx.lineWidth = (S.lw || 5) * 1.5; fx.lineCap = 'round'; fx.beginPath(); if (sq > 0.75) fx.arc(cx, cy + ry * 0.5, rx * 0.9, PI * 1.15, PI * 1.85); else { fx.moveTo(cx - rx, cy); fx.quadraticCurveTo(cx, cy + ry * 0.4, cx + rx, cy); } fx.stroke(); fx.restore(); return [rx, ry]; }
    const lx = (f.lookX || 0) * rx * 0.45, ly = -(f.lookY || 0) * ry * 0.4;
    fx.save(); fx.beginPath(); fx.ellipse(cx, cy, rx, ry, 0, 0, 7); fx.fillStyle = '#ffffff'; fx.fill(); fx.save(); fx.clip();
    const pr = (S.pupil || 0.55) * rx * (1 - shock * 0.35); fx.fillStyle = S.iris || '#2a1a10'; fx.beginPath(); fx.ellipse(cx + lx, cy + ly + ry * 0.05, pr, pr * 1.15, 0, 0, 7); fx.fill();
    fx.fillStyle = '#ffffff'; fx.beginPath(); fx.arc(cx + lx + pr * 0.35, cy + ly - pr * 0.4, pr * 0.28, 0, 7); fx.fill();
    // веки: верхнее (закрытие/прищур/злость), нижнее (улыбка-прищур)
    const ang = (f.browAng || 0) * s * 0.0, up = ry * 2 * (1 - open) + ry * 0.9 * sq + ry * (S.lid ?? 0.25) * (1 - wide) * (1 - shock);
    fx.fillStyle = S.skinHex; fx.beginPath(); fx.moveTo(cx - rx * 1.3, cy - ry * 1.3); fx.lineTo(cx + rx * 1.3, cy - ry * 1.3); const yl = cy - ry + up, ti = (f.browAng || 0) * ry * 0.6 * s;
    fx.lineTo(cx + rx * 1.3, yl - ti); fx.lineTo(cx - rx * 1.3, yl + ti); fx.closePath(); fx.fill();
    const lo = ry * 0.9 * sq * 0.8; if (lo > 0) { fx.beginPath(); fx.ellipse(cx, cy + ry * 1.0 + ry - lo, rx * 1.3, ry, 0, 0, 7); fx.fill(); }
    fx.restore();
    fx.lineWidth = S.lw || 5; fx.strokeStyle = col; fx.beginPath(); fx.ellipse(cx, cy, rx, ry, 0, 0, 7); fx.stroke();
    if (up > 0.5) { fx.lineWidth = (S.lw || 5) * 1.2; fx.beginPath(); fx.moveTo(cx - rx * 1.05, Math.min(cy + ry, yl + ti * 1.05)); fx.lineTo(cx + rx * 1.05, Math.min(cy + ry, yl - ti * 1.05)); fx.stroke(); }
    fx.restore();
    return [rx, ry];
  }
  function setFace(f, t = 0) {
    f = f || {}; const m = f.mouth || {};
    const key = JSON.stringify([f, Math.round(t * 0)]); if (key === lastKey) return; lastKey = key;
    fx.clearRect(0, 0, W, H); fx.lineCap = 'round'; fx.lineJoin = 'round';
    // румянец
    for (const s of [-1, 1]) { const [bx, by] = P(s * S.eyeAz * 1.25, S.eyeY - 0.28); const gr = fx.createRadialGradient(bx, by, 0, bx, by, 34); gr.addColorStop(0, `rgba(235,105,95,${0.32 + (f.blush || 0) * 0.4})`); gr.addColorStop(1, 'rgba(235,105,95,0)'); fx.fillStyle = gr; fx.fillRect(bx - 40, by - 40, 80, 80); }
    if (S.freckles) { fx.fillStyle = 'rgba(140,70,35,0.6)'; for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; const [qx, qy] = P(s * (0.12 + R(i + 3) * 0.3), S.eyeY - 0.2 - R(i + 40) * 0.12); fx.beginPath(); fx.arc(qx, qy, 1.8 + R(i + 80) * 1.6, 0, 7); fx.fill(); } }
    // глаза и брови
    for (const s of [-1, 1]) {
      const [cx, cy] = P(s * S.eyeAz, S.eyeY); const [rx, ry] = eye(cx, cy, f, s);
      if (S.brow) { const raise = (s < 0 ? f.browR : f.browL) ?? f.brow ?? 0, ang = f.browAng || 0; const by = cy - ry - 14 - raise * 14 - (f.shock || 0) * 14;
        fx.strokeStyle = S.brow; fx.lineWidth = S.browW || 9; fx.beginPath(); fx.moveTo(cx - s * rx * 1.1, by - ang * 4); fx.quadraticCurveTo(cx, by - 6 - raise * 3, cx + s * rx * 1.1, by + ang * 16); fx.stroke(); }
    }
    // пот
    if (f.sweat) { const [sx, sy] = P(S.eyeAz * 1.9, S.eyeY + 0.25); fx.fillStyle = '#8fd0f5'; fx.strokeStyle = '#2a5a7a'; fx.lineWidth = 3; fx.beginPath(); fx.moveTo(sx, sy - 22); fx.quadraticCurveTo(sx + 13, sy, sx, sy + 9); fx.quadraticCurveTo(sx - 13, sy, sx, sy - 22); fx.fill(); fx.stroke(); }
    // рот
    const [cx, cy] = P(0, S.mouthY), hw = S.mouthW * (m.wide ?? 1), op = m.open || 0, sm = m.smile ?? 0.3;
    fx.strokeStyle = col;
    if (m.o) { fx.fillStyle = '#5a1612'; fx.beginPath(); fx.ellipse(cx, cy + 4, hw * 0.35 * (0.6 + m.o), 10 + 26 * m.o, 0, 0, 7); fx.fill(); fx.lineWidth = 5; fx.stroke(); }
    else if (op < 0.06) { fx.lineWidth = 5.5; fx.beginPath(); fx.moveTo(cx - hw, cy - sm * 16); fx.quadraticCurveTo(cx, cy + sm * 20, cx + hw, cy - sm * 16); fx.stroke(); }
    else {
      const top = cy - sm * 14 - op * 4, bot = cy + 8 + op * 58 + sm * 8;
      fx.save(); fx.beginPath(); fx.moveTo(cx - hw, cy - sm * 16); fx.quadraticCurveTo(cx, top + sm * 14 - 4, cx + hw, cy - sm * 16); fx.quadraticCurveTo(cx + hw * 0.75, bot, cx, bot); fx.quadraticCurveTo(cx - hw * 0.75, bot, cx - hw, cy - sm * 16); fx.closePath();
      fx.fillStyle = '#5a1612'; fx.fill(); fx.clip();
      fx.fillStyle = '#e0685a'; fx.beginPath(); fx.ellipse(cx, bot + 8, hw * 0.5, 14 + op * 8, 0, 0, 7); fx.fill();
      if ((m.teeth ?? 1) && op > 0.2) { fx.fillStyle = '#ffffff'; fx.fillRect(cx - hw, top - 30, hw * 2, 30 + 3 + op * 7); }
      fx.restore(); fx.lineWidth = 5; fx.stroke();
    }
    ft.needsUpdate = true;
  }
  setFace({});
  return { g, setFace, head, HH, R0 };
}
const clamp01 = x => Math.max(0, Math.min(1, x));
// ---------- контур (inverted hull) ----------
export const OUTLINE = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: 0.0034 }, col: { value: new THREE.Color(0x1c0f0a) } },
  vertexShader: `uniform float w; void main(){
  #ifdef USE_INSTANCING
    mat4 im = instanceMatrix;
  #else
    mat4 im = mat4(1.0);
  #endif
    vec4 mv = modelViewMatrix * im * vec4(position, 1.0); vec3 n = normalize(normalMatrix * mat3(im) * normal); mv.xyz += n * w * clamp(-mv.z, 0.3, 14.0); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.0); }` });
export function addOutlines(root, mat = OUTLINE) {
  const list = []; root.traverse(o => { if (!o.isMesh || o.userData.ol || o.userData.noOL) return; const mm = o.material; if (!mm || mm.transparent || mm.side === THREE.DoubleSide || mm.isShaderMaterial || mm.isMeshBasicMaterial) return; const gt = o.geometry.type; if (gt === 'PlaneGeometry' || gt === 'ShapeGeometry' || gt === 'CircleGeometry') return; list.push(o); });
  list.forEach(o => { let m; if (o.isInstancedMesh) { m = new THREE.InstancedMesh(o.geometry, mat, o.count); m.instanceMatrix = o.instanceMatrix; m.frustumCulled = false; } else m = new THREE.Mesh(o.geometry, mat); m.userData.ol = true; m.castShadow = m.receiveShadow = false; o.add(m); if (o.isInstancedMesh) { m.matrixAutoUpdate = false; } });
}
// профиль головы-«колышка»: суперэллипс, равномерно по высоте
export function pegProfile(Rr, Hh, from = -1, to = 1, N = 40, p = 2.6) { const pts = []; for (let j = 0; j <= N; j++) { const yn = from + (to - from) * j / N; const r = Rr * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(yn), p)), 1 / p); pts.push(new THREE.Vector2(Math.max(r, 0.0001), yn * Hh / 2)); } return pts; }

// ---------- конечность: сустав → сегмент → сустав → сегмент → кисть ----------
function limb(parent, pos, L1, L2, r1, r2, m1, m2, jm) {
  const j = G(parent, pos); mesh(cap(r1, L1 - r1), m1, j, V(0, -L1 / 2, 0));
  const k = G(j, V(0, -L1, 0)); if (jm) mesh(SPH, jm, k, null, V(r1 * 1.25, r1 * 1.25, r1 * 1.25)); mesh(cap(r2, L2 - r2), m2, k, V(0, -L2 / 2, 0));
  const e = G(k, V(0, -L2, 0)); return { j, k, e };
}
function setArm(a, side, [f = 0, o = 0.1, e = 0, tw = 0]) { a.j.rotation.set(-f, tw, side * o); a.k.rotation.set(-e, 0, 0); }
function setLeg(l, [f = 0, k = 0, s = 0]) { l.j.rotation.set(-f, 0, s); l.k.rotation.set(k, 0, 0); }

// ---------- Тимка ----------
export function makeTimka() {
  const root = new THREE.Group();
  const pelvis = G(root, V(0, 0.36, 0));
  const torso = G(pelvis);
  // туника (лафет)
  const tp = []; [[0, 0.175], [0.03, 0.17], [0.1, 0.152], [0.18, 0.142], [0.26, 0.15], [0.3, 0.13], [0.33, 0.08], [0.34, 0.0]].forEach(([y, r]) => tp.push(new THREE.Vector2(r, y - 0.1)));
  mesh(new THREE.LatheGeometry(tp, 40), MAT.tunic, torso, null, V(1, 1, 0.86));
  mesh(new THREE.TorusGeometry(0.152, 0.019, 10, 40), MAT.belt, torso, V(0, 0.045, 0), V(1, 0.86, 1), [PI / 2, 0, 0]).scale.set(1, 0.86, 1);
  mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 20), MAT.brass, torso, V(0, 0.045, 0.135));
  // шарф
  const scarf = G(torso, V(0, 0.255, 0));
  mesh(new THREE.TorusGeometry(0.075, 0.034, 14, 36), MAT.scarf, scarf, V(0, 0, 0), null, [PI / 2 + 0.1, 0, 0]);
  mesh(new THREE.TorusGeometry(0.07, 0.03, 14, 36), MAT.scarf, scarf, V(0, 0.04, -0.005), null, [PI / 2 - 0.12, 0, 0.1]);
  const tails = [0, 1].map(i => { const tg = G(scarf, V(0.06 + i * 0.02, 0.0, 0.06 - i * 0.03)); mesh(new THREE.BoxGeometry(0.055, 0.16 - i * 0.03, 0.018), MAT.scarf, tg, V(0, -0.075, 0)); return tg; });
  // руки
  const arms = [1, -1].map(s => { const a = limb(torso, V(s * 0.13, 0.22, 0), 0.15, 0.14, 0.033, 0.028, MAT.sleeve, MAT.skinT);
    mesh(SPH, MAT.skinT, a.e, V(0, -0.025, 0), V(0.042, 0.048, 0.04)); mesh(SPH, MAT.skinT, a.e, V(-s * 0.03, -0.01, 0.022), V(0.016, 0.026, 0.016)); return a; });
  // ноги
  const legs = [1, -1].map(s => { const l = limb(pelvis, V(s * 0.072, 0, 0), 0.17, 0.165, 0.042, 0.038, MAT.trous, MAT.trous);
    mesh(SPH, MAT.boot, l.e, V(0, -0.01, 0.035), V(0.058, 0.05, 0.095)); mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.08, 20), MAT.boot, l.e, V(0, 0.03, 0)); return l; });
  // голова
  const neck = G(torso, V(0, 0.29, 0));
  const H = makeHead({ R: 0.155, H: 0.44, skin: MAT.skinT, skinHex: '#d88c5c', eyeAz: 0.32, eyeY: 0.1, eyeW: 25, eyeH: 30, pupil: 0.66, lid: 0.3, iris: '#2a1a10', brow: '#6a3018', browW: 8,
    nose: { r: 0.026, yn: -0.13 }, noseM: M.toon(0xcc7650), mouthY: -0.45, mouthW: 36, freckles: true });
  const headG = G(neck); headG.add(H.g); H.g.position.y = 0.21;
  // волосы: шапка + рубленые пряди
  const hair = G(H.g);
  mesh(new THREE.LatheGeometry(pegProfile(0.155 * 1.07, 0.44 * 1.02, 0.42, 1, 16), 18), MAT.hairT, hair, V(0, 0, -0.008));
  const shard = (p, rot, s) => { const m = mesh(new THREE.ConeGeometry(0.05 * s, 0.15 * s, 4), MAT.hairT, hair, p); m.rotation.set(rot[0], rot[1], rot[2]); };
  for (let i = 0; i < 22; i++) { const a = R(i * 3.3) * PI * 2, rr = 0.06 + R(i * 1.7) * 0.09, y = 0.225 - rr * 0.5 + 0.02; const front = Math.cos(a) > 0.55;
    shard(V(Math.sin(a) * rr, y, Math.cos(a) * rr - 0.01), [Math.cos(a) * (0.6 + R(i) * 0.7) + (front ? 0.5 : 0), R(i + 2) * 2, -Math.sin(a) * (0.6 + R(i) * 0.7)], 0.8 + R(i + 5) * 0.6); }
  [[-0.06, 0.17, 0.12, 1.9, 0.3], [0.03, 0.175, 0.13, 2.1, -0.2], [0.09, 0.16, 0.1, 1.8, -0.6], [-0.12, 0.13, 0.07, 1.6, 0.9], [0.13, 0.12, 0.05, 1.5, -1.0]].forEach(([x, y, z, rx, rz]) => shard(V(x, y, z), [rx, 0, rz], 1.0));
  [-1, 1].forEach(s => { shard(V(s * 0.155, 0.05, -0.02), [0.2, 0, s * 2.7], 0.8); shard(V(s * 0.15, 0.1, -0.06), [-0.3, 0, s * 2.3], 0.7); });
  // деревянный меч в правой руке
  const swordH = G(arms[1].e, V(0, -0.03, 0.0)); swordH.rotation.x = PI / 2;
  const sw = G(swordH);
  mesh(new THREE.BoxGeometry(0.05, 0.5, 0.018), MAT.pine, sw, V(0, 0.33, 0)); mesh(new THREE.ConeGeometry(0.036, 0.06, 4), MAT.pine, sw, V(0, 0.61, 0), V(1, 1, 0.36), [0, PI / 4, 0]);
  mesh(new THREE.BoxGeometry(0.16, 0.025, 0.03), MAT.pine, sw, V(0, 0.07, 0)); mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 12), MAT.rope, sw, V(0, 0, 0));
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.04, 6), MAT.steelD, sw, V(0, 0.07, 0.0), null, [PI / 2, 0, 0]);
  // шлем-трофей (на голове в финале)
  const helmSlot = G(neck, V(0, -0.02, 0));
  const all = []; root.traverse(o => o.isMesh && all.push(o));
  function pose(p, t = 0) {
    root.position.set(p.x || 0, p.y || 0, p.z || 0); root.rotation.set(0, p.yaw || 0, p.roll || 0);
    pelvis.position.y = 0.36 + (p.dy || 0) + (p.bob || 0);
    torso.rotation.set(p.lean || 0, p.twist || 0, p.side || 0);
    setArm(arms[0], 1, p.armL || [0.1, 0.12, 0.2]); setArm(arms[1], -1, p.armR || [0.1, 0.12, 0.2]);
    setLeg(legs[0], p.legL || [0, 0]); setLeg(legs[1], p.legR || [0, 0]);
    headG.rotation.set(p.hp || 0, p.hy || 0, p.ht || 0, 'YXZ');
    swordH.visible = p.sword !== false; sw.rotation.set(p.wrist || 0, 0, 0);
    const wind = p.wind ?? 0.4; tails.forEach((tg, i) => tg.rotation.set(-0.15 - wind * (0.5 + 0.3 * Math.sin(t * 9 + i)), 0, 0.15 + wind * 0.25 * Math.sin(t * 7 + i * 2)));
    H.setFace(p.face, t);
    H.g.visible = !p.helmet; hair.visible = !p.helmet;
  }
  pose({});
  return { root, pose, head: H, headG, neck, helmSlot, arms, legs, torso, pelvis, swordTip: () => sw.localToWorld(V(0, 0.62, 0)) };
}

// ---------- шлем рыцаря ----------
export function makeHelmet() {
  const g = new THREE.Group();
  mesh(SPH, MAT.steel, g, V(0, 0.3, 0), V(0.38, 0.4, 0.39));
  mesh(new THREE.TorusGeometry(0.31, 0.03, 12, 48), MAT.gold, g, V(0, 0.0, 0), null, [PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.31, 0.34, 0.12, 40, 1, true), MAT.steelD, g, V(0, 0.05, 0));
  // широкое тёмное забрало с мультяшными глазами внутри
  const EW = 512, EH = 84, ec = document.createElement('canvas'); ec.width = EW; ec.height = EH; const ex = ec.getContext('2d');
  const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace; et.anisotropy = 8;
  const band = mesh(new THREE.CylinderGeometry(0.392, 0.392, 0.13, 48, 1, true, -1.05, 2.1), new THREE.MeshBasicMaterial({ map: et }), g, V(0, 0.36, 0)); band.userData.noOL = true; band.castShadow = false;
  [0.43, 0.29].forEach(y => { const tg = G(g, V(0, y, 0)); tg.rotation.y = 1.05 - PI / 2; const tr = mesh(new THREE.TorusGeometry(0.392, 0.016, 8, 48, 2.1), MAT.gold, tg); tr.rotation.x = PI / 2; });
  // гребень
  mesh(new THREE.TorusGeometry(0.39, 0.022, 8, 48, PI * 0.9), MAT.steelD, g, V(0, 0.3, 0), V(1, 1.03, 1), [0, PI / 2, PI * 0.05]);
  // дыхательные прорези: две группы вертикальных щелей
  for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const a = sd * (0.2 + k * 0.11), y = 0.19 - Math.abs(k - 1.5) * 0.008; const m = mesh(cap(0.011, 0.035), MAT.slit, g, V(Math.sin(a) * 0.366, y, Math.cos(a) * 0.37)); m.lookAt(m.position.clone().multiplyScalar(2).setY(y)); m.rotateX(PI / 2); m.userData.noOL = true; }
  for (let k = -2; k <= 2; k++) { const a = k * 0.35; mesh(SPHl, MAT.gold, g, V(Math.sin(a) * 0.335, 0.03, Math.cos(a) * 0.335), V(0.014, 0.014, 0.014)).userData.noOL = true; }
  const glint = [new THREE.Object3D(), new THREE.Object3D()]; glint.forEach(o => g.add(o));
  let ek = '';
  function setEyes(e = {}) {
    const key = JSON.stringify(e); if (key === ek) return; ek = key;
    ex.fillStyle = '#0c0c14'; ex.fillRect(0, 0, EW, EH);
    const sh = ex.createLinearGradient(0, 0, 0, EH); sh.addColorStop(0, 'rgba(0,0,0,0.5)'); sh.addColorStop(0.4, 'rgba(0,0,0,0)'); 
    for (const s of [-1, 1]) {
      const cx = EW / 2 + s * 60 + (e.lookX || 0) * 8, cy = EH / 2 + 2 - (e.lookY || 0) * 6, rx = 25 * (1 + (e.shock || 0) * 0.25), ry = 27 * (1 + (e.shock || 0) * 0.25);
      if (e.empty) continue;
      if (e.laugh) { ex.strokeStyle = '#ffffff'; ex.lineWidth = 9; ex.lineCap = 'round'; ex.beginPath(); ex.arc(cx, cy + 12, 18, PI * 1.1, PI * 1.9); ex.stroke(); continue; }
      ex.save(); ex.beginPath(); ex.ellipse(cx, cy, rx, ry * clamp01(e.open ?? 1) + 0.5, 0, 0, 7); ex.fillStyle = '#ffffff'; ex.fill(); ex.clip();
      ex.fillStyle = '#111'; ex.beginPath(); ex.ellipse(cx + (e.lookX || 0) * 9 - s * 2, cy + 3 - (e.lookY || 0) * 7, 11, 14, 0, 0, 7); ex.fill();
      const an = e.angry ?? 0.5; ex.fillStyle = '#0c0c14'; ex.beginPath(); ex.moveTo(cx - 40, -5); ex.lineTo(cx + 40, -5); ex.lineTo(cx + 40, cy - ry + 6 + (s > 0 ? -an * 6 : an * 26)); ex.lineTo(cx - 40, cy - ry + 6 + (s > 0 ? an * 26 : -an * 6)); ex.closePath(); ex.fill();
      ex.restore();
    }
    ex.fillStyle = sh; ex.fillRect(0, 0, EW, EH);
    et.needsUpdate = true;
  }
  setEyes({});
  // плюмаж
  const plumeBase = G(g, V(0, 0.68, -0.02)); mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.08, 16), MAT.gold, plumeBase, V(0, 0.02, 0));
  const plume = G(plumeBase, V(0, 0.05, 0));
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.16, fg = G(plume); fg.rotation.set(-0.35 - Math.abs(i - 4) * 0.08, 0, a); mesh(SPH, MAT.red, fg, V(0, 0.2 + (i % 2) * 0.03, -0.02), V(0.055, 0.24, 0.035)); }
  for (let i = 0; i < 5; i++) { const fg = G(plume); fg.rotation.set(-0.9 - i * 0.15, 0, (i - 2) * 0.12); mesh(SPH, MAT.red, fg, V(0, 0.22, 0), V(0.05, 0.25, 0.03)); }
  return { g, plume, glint, setEyes };
}

// ---------- плащ ----------
function makeCape(parent) {
  const NU = 40, NV = 44, geo = new THREE.PlaneGeometry(1, 1, NU, NV);
  const m = new THREE.Mesh(geo, MAT.cape); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; parent.add(m);
  const pos = geo.attributes.position;
  function update(t, wrap = 0, hipY = 0.95, flare = 0) {
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      const u = i / NU, v = j / NV, idx = j * (NU + 1) + i;
      // свисает: верх на плечах, внизу волочится по земле
      const a = (u - 0.5) * 2.5, vH = Math.min(v / 0.8, 1), dr = Math.max(0, (v - 0.8) / 0.2);
      const wv = 1 + vH * 0.25;
      let x = Math.sin(a) * 0.62 * wv, z = -Math.cos(a) * 0.5 - 0.05 - vH * 0.22 - flare * vH * 0.6, y = 1.02 - vH * (1.02 + hipY - 0.03);
      z += Math.sin(u * 9 + t * 2.6) * 0.035 * vH + Math.sin(u * 4 - t * 1.7) * 0.03 * vH;
      if (dr > 0) { z -= dr * 0.75; y = 0.03 - hipY + 0.004 * Math.sin(u * 20); }
      // в рулон: спираль вокруг тела
      if (wrap > 0) {
        const aw = u * PI * 2 * 1.35 + PI * 0.6, rr = 0.8 + u * 0.1 + Math.sin(v * PI) * 0.06, yw = 1.08 - v * (hipY + 0.95);
        const wx = Math.sin(aw) * rr, wz = Math.cos(aw) * rr * 0.85;
        x += (wx - x) * wrap; y += (yw - y) * wrap; z += (wz - z) * wrap;
      }
      pos.setXYZ(idx, x, y, z);
    }
    pos.needsUpdate = true; geo.computeVertexNormals();
  }
  update(0); return { m, update };
}

// ---------- сэр Громбальд ----------
export function makeKnight() {
  const root = new THREE.Group();
  const pelvis = G(root, V(0, 0.95, 0)), torso = G(pelvis);
  // юбка-фальды и корпус
  const fp = [[0.48, -0.2], [0.5, -0.12], [0.47, 0.02], [0.45, 0.14], [0.44, 0.22]].map(([r, y]) => new THREE.Vector2(r, y));
  mesh(new THREE.LatheGeometry(fp, 40), MAT.steelD, torso, null, V(1, 1, 0.85));
  [-0.12, 0.0].forEach(y => mesh(new THREE.TorusGeometry(0.47, 0.014, 8, 48), MAT.gold, torso, V(0, y, 0), V(1, 1, 1), [PI / 2, 0, 0]).scale.set(1, 0.85, 1));
  mesh(SPH, MAT.steel, torso, V(0, 0.64, 0.02), V(0.6, 0.62, 0.47));
  mesh(SPH, MAT.steel, torso, V(0, 0.72, 0.14), V(0.36, 0.4, 0.36)); // выпуклая грудь
  mesh(new THREE.TorusGeometry(0.5, 0.02, 8, 48), MAT.gold, torso, V(0, 0.26, 0.02), null, [PI / 2, 0, 0]).scale.set(1, 0.9, 1);
  mesh(new THREE.TorusGeometry(0.28, 0.035, 10, 40), MAT.gold, torso, V(0, 1.1, 0), null, [PI / 2, 0, 0]);
  mesh(new THREE.CylinderGeometry(0.27, 0.33, 0.14, 32), MAT.steelD, torso, V(0, 1.06, 0));
  // наплечники
  [1, -1].forEach(s => { const pg = G(torso, V(s * 0.6, 1.0, 0)); mesh(SPH, MAT.steel, pg, V(s * 0.04, 0.03, 0), V(0.32, 0.25, 0.32));
    [0, 1].forEach(k => mesh(new THREE.TorusGeometry(0.25 - k * 0.03, 0.05, 10, 32), MAT.steel, pg, V(s * 0.06, -0.12 - k * 0.09, 0), null, [PI / 2, 0, s * 0.35]));
    mesh(new THREE.TorusGeometry(0.31, 0.012, 8, 40), MAT.gold, pg, V(s * 0.04, 0.0, 0), null, [PI / 2, 0, 0]);
    for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2; mesh(SPHl, MAT.gold, pg, V(s * 0.04 + Math.cos(a) * 0.29, 0.03, Math.sin(a) * 0.29), V(0.018, 0.018, 0.018)); } });
  const arms = [1, -1].map(s => { const a = limb(torso, V(s * 0.63, 0.92, 0), 0.44, 0.4, 0.105, 0.1, MAT.steel, MAT.steel, MAT.steelD);
    mesh(SPH, MAT.steel, a.e, V(0, -0.06, 0.01), V(0.12, 0.13, 0.12)); mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.12, 20), MAT.steelD, a.e, V(0, 0.06, 0)); return a; });
  const legs = [1, -1].map(s => { const l = limb(pelvis, V(s * 0.24, -0.02, 0), 0.43, 0.41, 0.13, 0.12, MAT.steel, MAT.steel, MAT.steel);
    mesh(SPH, MAT.steel, l.e, V(0, -0.06, 0.08), V(0.15, 0.1, 0.26)); mesh(new THREE.TorusGeometry(0.12, 0.015, 8, 30), MAT.gold, l.k, V(0, -0.02, 0), null, [PI / 2, 0, 0]); return l; });
  // щит на левой руке
  const shieldG = G(arms[0].e, V(0.12, 0.16, 0.05)); shieldG.rotation.set(0, PI / 2 - 0.1, 0);
  const hs = new THREE.Shape(); hs.moveTo(-0.42, 0.48); hs.lineTo(0.42, 0.48); hs.quadraticCurveTo(0.46, -0.18, 0, -0.62); hs.quadraticCurveTo(-0.46, -0.18, -0.42, 0.48);
  mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 3, curveSegments: 24 }), MAT.shield, shieldG, V(0, 0, 0));
  const rim = mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.05, bevelSegments: 2, curveSegments: 24 }), MAT.steel, shieldG, V(0, 0, -0.02));
  const ch = new THREE.Shape(); ch.moveTo(-0.38, -0.06); ch.lineTo(0, 0.28); ch.lineTo(0.38, -0.06); ch.lineTo(0.38, -0.21); ch.lineTo(0, 0.12); ch.lineTo(-0.38, -0.21); ch.closePath();
  mesh(new THREE.ExtrudeGeometry(ch, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }), MAT.steel, shieldG, V(0, -0.02, 0.06));
  // меч в правой руке
  const swordH = G(arms[1].e, V(0, -0.05, 0)); swordH.rotation.x = PI / 2; const sw = G(swordH);
  const bs = new THREE.Shape(); bs.moveTo(-0.055, 0); bs.lineTo(0.055, 0); bs.lineTo(0.045, 1.2); bs.lineTo(0, 1.38); bs.lineTo(-0.045, 1.2); bs.closePath();
  const blade = mesh(new THREE.ExtrudeGeometry(bs, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.012, bevelSegments: 2 }), MAT.steel, sw, V(0, 0.17, -0.003));
  mesh(new THREE.BoxGeometry(0.014, 1.0, 0.024), MAT.steelD, sw, V(0, 0.68, 0));
  mesh(new THREE.BoxGeometry(0.46, 0.05, 0.07), MAT.steelD, sw, V(0, 0.15, 0)); [-1, 1].forEach(s => mesh(SPHl, MAT.gold, sw, V(s * 0.24, 0.15, 0), V(0.035, 0.035, 0.035)));
  mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.26, 14), MAT.leather, sw, V(0, 0, 0)); mesh(SPH, MAT.gold, sw, V(0, -0.15, 0), V(0.055, 0.055, 0.055));
  // голова: шлем или лицо
  const neck = G(torso, V(0, 1.12, 0));
  const helm = makeHelmet(); neck.add(helm.g);
  const face = makeHead({ R: 0.26, H: 0.72, skin: MAT.skinK, skinHex: '#d4845a', eyeAz: 0.27, eyeY: 0.12, eyeW: 16, eyeH: 19, pupil: 0.55, lid: 0.35, iris: '#1a1a2a', brow: '#c9a37a', browW: 10,
    nose: { r: 0.075, yn: -0.06, sy: 0.9 }, noseM: M.toon(0xc87250), mouthY: -0.48, mouthW: 26 });
  neck.add(face.g); face.g.position.y = 0.3;
  const mustM = M.toon(0xd08a4a);
  const must = G(face.g, V(0, -0.1, 0.24)); [-1, 1].forEach(s => { mesh(SPH, mustM, must, V(s * 0.09, 0, 0), V(0.12, 0.055, 0.07), [0, 0, s * 0.35]); mesh(SPH, mustM, must, V(s * 0.19, -0.04, -0.03), V(0.06, 0.035, 0.05), [0, 0, s * 0.9]); });
  [-1, 1].forEach(s => mesh(SPH, mustM, face.g, V(s * 0.24, 0.06, -0.05), V(0.06, 0.1, 0.1)));
  mesh(new THREE.LatheGeometry(pegProfile(0.26 * 1.04, 0.72 * 1.01, 0.62, 1, 12), 24), M.toon(0xd8b080), face.g); // редкие волосы/макушка
  const strawG = G(must); for (let i = 0; i < 6; i++) mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 4), M.toon(0xe8c860), strawG, V((R(i) - 0.5) * 0.3, (R(i + 9) - 0.5) * 0.05, 0.05), null, [R(i + 3) * 3, 0, R(i + 5) * 3]);
  face.g.visible = false;
  const cape = makeCape(torso);
  function pose(p, t = 0) {
    root.position.set(p.x || 0, p.y || 0, p.z || 0); root.rotation.set(p.pitch || 0, p.yaw || 0, p.roll || 0, 'YXZ');
    pelvis.position.y = 0.95 + (p.dy || 0) + (p.bob || 0);
    torso.rotation.set(p.lean || 0, p.twist || 0, p.side || 0);
    setArm(arms[0], 1, p.armL || [0.35, 0.15, 0.9]); setArm(arms[1], -1, p.armR || [0.2, 0.15, 0.4]);
    setLeg(legs[0], p.legL || [0, 0]); setLeg(legs[1], p.legR || [0, 0]);
    neck.rotation.set(p.hp || 0, p.hy || 0, p.ht || 0, 'YXZ');
    sw.rotation.set(p.wrist || 0, 0, p.wristZ || 0); swordH.visible = p.sword !== false; shieldG.visible = p.shield !== false;
    helm.g.visible = !p.noHelm; face.g.visible = !!p.noHelm; strawG.visible = !!p.straw;
    helm.setEyes(p.heye || { angry: 0.5, open: (t % 3.7) < 0.12 ? 0.1 : 1 });
    helm.plume.rotation.set(-0.08 + Math.sin(t * 3.1) * 0.06 + (p.plumeKick || 0), 0, Math.sin(t * 2.3) * 0.05); helm.plume.scale.set(1, 1 - (p.plumeSquash || 0) * 0.6, 1);
    if (p.noHelm) face.setFace(p.face, t);
    cape.update(t, p.wrap || 0, 0.95 + (p.dy || 0), p.flare || 0); cape.m.visible = p.cape !== false;
  }
  pose({});
  return { root, pose, helm, face, neck, arms, legs, torso, pelvis, sword: sw, shieldG, blade, tip: () => sw.localToWorld(V(0, 1.38, 0)), cape };
}

// ---------- горожане (герои крупных планов) ----------
export function makeFolk(o) {
  const root = new THREE.Group(), sk = M.toon(new THREE.Color(o.skin || 0xf0bf98).multiplyScalar(0.82), SKE);
  const body = mesh(SPH, M.toon(0xffffff, { map: quilt('#' + new THREE.Color(o.cloth).getHexString(), 'rgba(40,25,15,0.6)', [3, 1]) }), root, V(0, 0.34 * o.s, 0), V(0.27 * o.w * o.s, 0.42 * o.s, 0.24 * o.w * o.s));
  const HR = 0.17 * o.s, HH = 0.5 * o.s;
  const H = makeHead({ R: HR, H: HH, skin: sk, skinHex: '#' + sk.color.getHexString(), eyeAz: 0.32, eyeY: 0.1, eyeW: 20, eyeH: 24, pupil: 0.5, lid: 0.3, brow: '#' + new THREE.Color(o.hair || 0x5a3a22).getHexString(), browW: 8,
    nose: { r: 0.034 * o.s, yn: -0.1 }, noseM: M.toon(0xcc7650), mouthY: -0.45, mouthW: 30 });
  root.add(H.g); H.g.position.y = 0.86 * o.s;
  const capL = (from, sc, mat, rx = 0) => { const m = mesh(new THREE.LatheGeometry(pegProfile(HR * sc, HH * (1 + (sc - 1) * 0.5), from, 1, 14), 28), mat, H.g); m.rotation.x = rx; return m; };
  if (o.hat === 'baker') { capL(0.55, 1.05, MAT.white); mesh(new THREE.CylinderGeometry(0.19 * o.s, 0.17 * o.s, 0.12 * o.s, 24), MAT.white, H.g, V(0, 0.27 * o.s, -0.01)); mesh(SPH, MAT.white, H.g, V(0, 0.36 * o.s, -0.01), V(0.23 * o.s, 0.12 * o.s, 0.23 * o.s)); }
  if (o.hat === 'scarf') { capL(0.2, 1.08, M.toon(0xb89ac8, { map: linen('#b89ac8', [3, 3]) }), -0.35); mesh(SPH, M.toon(0xe8e0d8), H.g, V(0, 0.2 * o.s, -0.13 * o.s), V(0.09 * o.s, 0.08 * o.s, 0.09 * o.s)); }
  if (o.hat === 'kid') { capL(0.45, 1.06, M.toon(o.hair || 0x6a4020), -0.15); }
  if (o.hat === 'kettle') { const km = MAT.steelD; capL(0.4, 1.12, km); mesh(new THREE.CylinderGeometry(0.3 * o.s, 0.3 * o.s, 0.02 * o.s, 32), km, H.g, V(0, 0.13 * o.s, 0)); }
  if (o.glasses) { [-1, 1].forEach(s => mesh(new THREE.TorusGeometry(0.045 * o.s, 0.005, 8, 24), MAT.gold, H.g, V(s * 0.055 * o.s, 0.025 * o.s, 0.17 * o.s))); }
  // пузатая стёганая фигура
  const arms = [1, -1].map(s => { const a = limb(root, V(s * 0.25 * o.w * o.s, 0.55 * o.s, 0), 0.2 * o.s, 0.18 * o.s, 0.05 * o.s, 0.045 * o.s, body.material, sk); mesh(SPH, sk, a.e, V(0, -0.02, 0), V(0.055 * o.s, 0.06 * o.s, 0.055 * o.s)); return a; });
  function pose(p, t = 0) { root.position.set(p.x || 0, p.y || 0, p.z || 0); root.rotation.set(p.lean || 0, p.yaw || 0, p.side || 0);
    setArm(arms[0], 1, p.armL || [0.2, 0.2, 0.6]); setArm(arms[1], -1, p.armR || [0.2, 0.2, 0.6]); H.g.rotation.set(p.hp || 0, p.hy || 0, p.ht || 0); H.setFace(p.face, t); }
  pose({});
  return { root, pose, head: H, arms };
}

// ---------- массовка на трибунах (instanced) ----------
export function makeCrowd(seats) {
  const n = seats.length, grp = new THREE.Group();
  const bodyG = new THREE.SphereGeometry(1, 16, 12), headG = new THREE.LatheGeometry(pegProfile(1, 2.7, -1, 1, 20), 20, -PI, PI * 2), armG = new THREE.CapsuleGeometry(0.045, 0.3, 4, 8);
  const fcv = document.createElement('canvas'); fcv.width = 256; fcv.height = 128; const fx = fcv.getContext('2d');
  fx.fillStyle = '#ffffff'; fx.fillRect(0, 0, 256, 128);
  // лицо по центру (u=0.5 → +z): глаза-кружки с обводкой, нос-кружок, рот
  fx.lineWidth = 2.2; fx.strokeStyle = '#1e120c';
  [[118, 52], [138, 52]].forEach(([x, y]) => { fx.fillStyle = '#ffffff'; fx.beginPath(); fx.ellipse(x, y, 5, 6, 0, 0, 7); fx.fill(); fx.stroke(); fx.fillStyle = '#1e120c'; fx.beginPath(); fx.arc(x, y + 1, 2.4, 0, 7); fx.fill(); });
  fx.fillStyle = '#5a1612'; fx.beginPath(); fx.moveTo(119, 76); fx.quadraticCurveTo(128, 90, 137, 76); fx.closePath(); fx.fill(); fx.stroke();
  fx.fillStyle = 'rgba(235,110,95,0.35)'; [[110, 68], [146, 68]].forEach(([x, y]) => { fx.beginPath(); fx.arc(x, y, 5, 0, 7); fx.fill(); });
  const ftex = new THREE.CanvasTexture(fcv); ftex.colorSpace = THREE.SRGBColorSpace;
  const bodyM = M.toon(0xffffff, { map: quilt('#ffffff', 'rgba(40,25,15,0.55)', [4, 1]) }), armM = M.toon(0xffffff), headM = M.toon(0xffffff, { map: ftex, ...SKE });
  const hatG = new THREE.LatheGeometry([new THREE.Vector2(0.001, 1.0), new THREE.Vector2(0.45, 0.95), new THREE.Vector2(0.75, 0.72), new THREE.Vector2(0.86, 0.4), new THREE.Vector2(0.9, 0.3), new THREE.Vector2(1.45, 0.24), new THREE.Vector2(1.45, 0.17), new THREE.Vector2(0.9, 0.22)], 20);
  const hairG = new THREE.LatheGeometry(pegProfile(1.06, 2.75, 0.4, 1, 8), 16);
  const B = new THREE.InstancedMesh(bodyG, bodyM, n), Hh = new THREE.InstancedMesh(headG, headM, n), A = new THREE.InstancedMesh(armG, armM, n * 2), HT = new THREE.InstancedMesh(hatG, MAT.steelD, n), HR = new THREE.InstancedMesh(hairG, M.toon(0xffffff), n);
  [B, Hh, A, HT, HR].forEach(m => { m.castShadow = false; m.receiveShadow = true; grp.add(m); });
  const CL = [0xe6d2a8, 0x3f5fa8, 0xe6d2a8, 0x6a8a4a, 0xc0392b, 0xe0c890, 0x2f4f8a, 0x8a5a3a, 0xd8b878, 0x4a7a5a], SK = [0xd88c5c, 0xcc8458, 0xb87448, 0xe09a6c, 0xa86a40], HC = [0x5a3a22, 0x2a1a12, 0x8a6a4a, 0xd8c8a0, 0x6a4020, 0x3a3a3a];
  const c = new THREE.Color();
  seats.forEach((s, i) => { B.setColorAt(i, c.setHex(CL[(R(i * 3) * CL.length) | 0])); Hh.setColorAt(i, c.setHex(SK[(R(i * 5) * SK.length) | 0])); HR.setColorAt(i, c.setHex(HC[(R(i * 7) * HC.length) | 0]));
    A.setColorAt(i * 2, c.setHex(CL[(R(i * 3) * CL.length) | 0])); A.setColorAt(i * 2 + 1, c); });
  const kettle = seats.map((s, i) => R(i * 19) < 0.45);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(0, 0, 0), sc = V(1, 1, 1), up = V(0, 1, 0);
  function update(t, mood) { // mood: 0 спокойно, 1 машут/ликуют, 2 смеются (трясутся), 3 замерли
    seats.forEach((s, i) => {
      const ph = R(i * 11) * 6.28, sz = 0.85 + R(i * 13) * 0.3, yaw = Math.atan2(-s.x, -s.z) + (R(i) - 0.5) * 0.5;
      let jump = 0, shake = 0, arm = 0.3;
      if (mood === 1) { jump = Math.max(0, Math.sin(t * 7 + ph)) * 0.18; arm = 2.4 + Math.sin(t * 9 + ph) * 0.5; }
      if (mood === 2) { shake = Math.sin(t * 22 + ph) * 0.04; arm = 0.6 + Math.sin(t * 6 + ph) * 0.3; }
      if (mood === 0) { jump = Math.max(0, Math.sin(t * 3 + ph)) * 0.03; arm = R(i * 17) < 0.3 ? 2.2 + Math.sin(t * 6 + ph) * 0.5 : 0.3; }
      const y = s.y + jump;
      e.set(shake * 2, yaw, 0); q.setFromEuler(e);
      m4.compose(p.set(s.x, y + 0.3 * sz, s.z), q, sc.set(0.27 * sz, 0.36 * sz, 0.24 * sz)); B.setMatrixAt(i, m4);
      m4.compose(p.set(s.x, y + 0.82 * sz + shake, s.z), q, sc.set(0.15 * sz, 0.15 * sz, 0.15 * sz)); Hh.setMatrixAt(i, m4);
      const k = kettle[i]; e.set(k ? 0 : -0.15, yaw, 0); q.setFromEuler(e); m4.compose(p.set(s.x, y + 0.82 * sz + shake, s.z), q, sc.set(0.15 * sz, 0.15 * sz, 0.15 * sz)); HR.setMatrixAt(i, m4);
      m4.compose(p.set(s.x, y + 0.82 * sz + shake + 0.02, s.z), q, k ? sc.set(0.17 * sz, 0.2 * sz, 0.17 * sz) : sc.set(0, 0, 0)); HT.setMatrixAt(i, m4);
      for (const sd of [-1, 1]) {
        const ox = Math.cos(yaw) * sd * 0.25 * sz, oz = -Math.sin(yaw) * sd * 0.25 * sz;
        e.set(0, yaw, sd * arm, 'YXZ'); q.setFromEuler(e); const off = V(0, -0.18, 0).applyQuaternion(q);
        m4.compose(p.set(s.x + ox + off.x, y + 0.55 * sz + off.y, s.z + oz + off.z), q, sc.set(sz, sz, sz)); A.setMatrixAt(i * 2 + (sd > 0 ? 1 : 0), m4);
      }
    });
    [B, Hh, A, HT, HR].forEach(m => m.instanceMatrix.needsUpdate = true);
  }
  update(0, 0); return { grp, update };
}

// ---------- лошадь ----------
export function makeHorse() {
  const g = new THREE.Group(), wm = M.toon(0xf4f0e8), gm = M.toon(0x9a9a9a), cl = M.toon(0x2f5da8, { map: linen('#2f5da8', [3, 3]) });
  mesh(SPH, wm, g, V(0, 1.25, 0), V(0.42, 0.42, 0.85));
  [[0.2, 1.45, 0.3, 0.12], [-0.25, 1.2, -0.4, 0.15], [0.3, 1.1, -0.2, 0.1]].forEach(([x, y, z, r]) => mesh(SPH, gm, g, V(x, y, z), V(r, r, r)));
  mesh(new THREE.SphereGeometry(1, 32, 16, 0, PI * 2, 0.5, 1.3), cl, g, V(0, 1.27, 0), V(0.46, 0.46, 0.88)).material.side = THREE.DoubleSide;
  const neck = G(g, V(0, 1.45, 0.65)); neck.rotation.x = -0.6; mesh(cap(0.2, 0.55), wm, neck, V(0, 0.32, 0));
  const head = G(neck, V(0, 0.68, 0.0)); head.rotation.x = 1.6; mesh(cap(0.16, 0.42), wm, head, V(0, 0.2, 0)); mesh(SPH, M.toon(0xd9c0b0), head, V(0, 0.46, 0.02), V(0.15, 0.12, 0.15));
  [-1, 1].forEach(s => { mesh(SPH, MAT.black, head, V(s * 0.14, 0.12, -0.05), V(0.035, 0.035, 0.035)); mesh(new THREE.ConeGeometry(0.05, 0.16, 8), wm, head, V(s * 0.08, -0.08, -0.12), null, [2.6, 0, s * 0.3]); });
  const jaw = G(head, V(0, 0.42, 0.05));
  mesh(cap(0.06, 0.4), M.toon(0x8a8a8a), neck, V(0, 0.35, -0.17)); // грива
  [[-0.25, 0.5], [0.25, 0.5], [-0.25, -0.55], [0.25, -0.55]].forEach(([x, z]) => { mesh(cap(0.08, 0.75), wm, g, V(x, 0.45, z)); mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.1, 12), MAT.leather, g, V(x, 0.05, z)); });
  const tail = G(g, V(0, 1.4, -0.82)); tail.rotation.x = 0.4; mesh(cap(0.07, 0.6), M.toon(0x8a8a8a), tail, V(0, -0.35, 0));
  return { g, neck, head, tail, jaw };
}

// ---------- курица ----------
export function makeHen() {
  const g = new THREE.Group(), b = M.toon(0x9a5a2a);
  mesh(SPH, b, g, V(0, 0.18, 0), V(0.14, 0.13, 0.17)); mesh(SPH, b, g, V(0, 0.33, 0.1), V(0.08, 0.08, 0.08));
  mesh(new THREE.ConeGeometry(0.025, 0.06, 8), M.toon(0xf2b632), g, V(0, 0.32, 0.19), null, [PI / 2, 0, 0]);
  mesh(SPH, MAT.red, g, V(0, 0.42, 0.1), V(0.02, 0.04, 0.05));
  [-1, 1].forEach(s => mesh(SPH, MAT.black, g, V(s * 0.06, 0.35, 0.15), V(0.012, 0.012, 0.012)));
  const wings = [-1, 1].map(s => { const w = G(g, V(s * 0.12, 0.22, 0)); mesh(SPH, M.toon(0x7a4420), w, V(s * 0.05, 0, 0), V(0.06, 0.04, 0.12)); return w; });
  return { g, wings };
}
