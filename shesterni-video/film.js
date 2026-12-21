// «Сотая шестерёнка» — плоские персонажи в объёмном цехе. window.frame(t) → dataURL кадра 9:16.
import * as THREE from './vendor/three.module.min.js';
import { buildFactory, buildOutside, ROW, HILL, tumble } from './world.js';

const GW = 720, GH = 1280;
const glc = document.getElementById('g'), out = document.getElementById('c'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE;

// ---------- утилиты ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => sm((t - a) / (b - a));
const R = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const env = (who, t) => { const e = TL.env[who]; if (!e) return 0; return e[Math.floor(t * 30)] || 0; };
const LN = id => TL.lines.find(l => l.id === id);
const WT = (id, k) => LN(id).words[k][1];

// ---------- сцены ----------
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x1a110b);
const F = buildFactory(scene);
const P100 = ROW.gears[99];
const pivot = new THREE.Group(); pivot.position.set(P100.x, P100.y, 0); scene.add(pivot);
F.world.removeFromParent(); pivot.add(F.world); F.world.position.set(-P100.x, -P100.y, 0);
const ext = new THREE.Scene(); const O = buildOutside(ext);
const cam = new THREE.PerspectiveCamera(50, GW / GH, 0.03, 90);

// ---------- спрайт-персонаж ----------
class Sprite {
  constructor(wM, hM, ppm, padM, parent) {
    this.wM = wM; this.hM = hM; this.ppm = ppm; this.padM = padM;
    this.c = document.createElement('canvas'); this.c.width = Math.round(wM * ppm); this.c.height = Math.round(hM * ppm);
    this.ctx = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const g = new THREE.PlaneGeometry(wM, hM); g.translate(0, hM / 2 - padM, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.04, toneMapped: false, color: 0xf8eee0 });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.renderOrder = 2; (parent || scene).add(this.mesh); this.roll = 0;
  }
  draw(fn) { const c = this.ctx, k = this.ppm / 100; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.c.width, this.c.height); c.setTransform(k, 0, 0, k, this.c.width / 2, this.c.height - this.padM * this.ppm); fn(c); this.tex.needsUpdate = true; }
  face() { // билборд к камере (с учётом поворота родителя) + крен
    const qW = cam.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), this.roll));
    const pq = new THREE.Quaternion(); this.mesh.parent.getWorldQuaternion(pq); this.mesh.quaternion.copy(pq.invert().multiply(qW));
  }
  toLocal(pw) { // мировая точка → координаты рисунка (см)
    this.mesh.updateMatrixWorld(); const n = V(0, 0, 1).applyQuaternion(this.mesh.getWorldQuaternion(new THREE.Quaternion())), mp = this.mesh.getWorldPosition(V(0, 0, 0));
    const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, mp), hit = V(0, 0, 0);
    if (!new THREE.Ray(cam.position.clone(), pw.clone().sub(cam.position).normalize()).intersectPlane(pl, hit)) return [0, -100];
    const l = this.mesh.worldToLocal(hit.clone()); const s = this.mesh.scale.x; return [l.x * 100, -l.y * 100];
  }
}
const CS = 0.69;
const sema = new Sprite(3.2, 3.4, 400, 0.1, F.world); sema.mesh.scale.setScalar(CS);
const mast = new Sprite(3.2, 3.4, 400, 0.1, F.world); mast.mesh.scale.setScalar(CS);
const shadowM = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false });
const shS = new THREE.Mesh(new THREE.CircleGeometry(0.34, 24), shadowM), shM = shS.clone(); [shS, shM].forEach(m => { m.rotation.x = -Math.PI / 2; m.scale.set(1, 0.45, 1); F.world.add(m); });
// крупная рука с пальцем
const handC = document.createElement('canvas'); handC.width = 1200; handC.height = 480; const handT = new THREE.CanvasTexture(handC); handT.colorSpace = THREE.SRGBColorSpace;
const handM = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.24), new THREE.MeshBasicMaterial({ map: handT, transparent: true, toneMapped: false })); F.world.add(handM); handM.visible = false;
{ const c = handC.getContext('2d'); c.translate(700, 240); c.scale(-3.2, 3.2); drawFingerHand(c, 0); handT.needsUpdate = true; } // палец влево; кончик пальца в x=470 px (0.065 м левее центра)

// ---------- искры сварки, пыль, сияние ----------
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
const SPN = 160, spG = new THREE.BufferGeometry(), spP = new Float32Array(SPN * 3); spG.setAttribute('position', new THREE.BufferAttribute(spP, 3));
const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ color: 0xffd27a, size: 0.012, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); F.world.add(sparks);
const weldL = new THREE.PointLight(0xbfe0ff, 0, 4, 1.5); F.world.add(weldL);
const weldGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xd8ecff, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); F.world.add(weldGlow);
const DBN = 120, dbG = new THREE.BufferGeometry(), dbP = new Float32Array(DBN * 3); dbG.setAttribute('position', new THREE.BufferAttribute(dbP, 3));
const debris = new THREE.Points(dbG, new THREE.PointsMaterial({ color: 0x8a5a3a, size: 0.012, transparent: true, depthWrite: false })); F.world.add(debris);
const halos = []; for (let n = 13; n <= 40; n += 1) { const g = ROW.gears[n - 1]; if (!g.grp.parent || g.i === 99) continue; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0 })); s.position.set(g.x, g.y, g.z + 0.15); s.scale.setScalar(g.B * 4.5); F.world.add(s); halos.push({ s, g, n }); }

// ---------- механика ----------
const T_PRESS = 22.1, T_HOLD = 33.4;
const theta0 = t => t < T_PRESS ? 0 : t < T_PRESS + 0.5 ? 0.0105 * sm((t - T_PRESS) / 0.5) : 0.0105 + 0.004 * (t - T_PRESS - 0.5);
const omega0 = t => t < T_PRESS ? 0 : t < T_PRESS + 0.5 ? 0.021 : 0.004;
const heat = (n, t) => n < 14 || n === 100 ? 0 : clamp((t - (26.7 + (Math.min(n, 30) - 14) * 0.07)) / 2.2) * (n < 18 ? 0.5 + (n - 14) * 0.12 : 1);
// поворот цеха вокруг сотой: интеграл угловой скорости
const T_ROT = 36.0;
const PHI = []; { let p = 0; for (let k = 0; k < 60 * 240; k++) { const t = k / 240; let w = 0; if (t > T_ROT) w = 0.18 + 0.55 * (t - T_ROT); if (t > 39.55) w = 2.2 + 6 * (t - 39.55); if (w > 9) w = 9; p += w / 240; PHI.push(p); } }
const phiAt = t => PHI[clamp(Math.floor(t * 240), 0, PHI.length - 1)];
// кувырок завода на улице
const PhiExt = t => {
  if (t < 2.4) return 0.05 + 0.3 * sm(t / 2.3);
  if (t < 46.0) return 0.15 + 9.6 * Math.pow(clamp((t - 40.75) / 1.5), 1.5);
  return 13.5 + 3.4 * (t - 46.8) + 0.25 * (t - 46.8) * (t - 46.8);
};

function updateGears(t) {
  const th0 = theta0(t), w0 = omega0(t);
  ROW.gears.forEach(g => {
    const n = g.i + 1; if (n === 100) { g.grp.rotation.z = 0; return; }
    const w = w0 * Math.pow(10, g.i), perFrame = w / 30;
    const blur = perFrame > 0.5 && t > T_PRESS;
    if (blur) { g.big.rotation.z = R(Math.floor(t * 30) * 7 + n) * 6.28; g.blur.visible = true; g.blur.rotation.z = R(Math.floor(t * 30) + n) * 6; }
    else { g.big.rotation.z = g.dir * th0 * Math.pow(10, g.i); g.blur.visible = false; }
    if (g.pin) g.pin.rotation.z = g.big.rotation.z;
    const h = heat(n, t);
    const col = h < 0.5 ? new THREE.Color(0xff2a00).multiplyScalar(h * 2 * 1.1) : new THREE.Color(0xff3a00).lerp(new THREE.Color(0xffe0a0), (h - 0.5) * 2).multiplyScalar(1.1 + (h - 0.5) * 1.4);
    g.mat.emissive.copy(col);
    g.blur.material.color.set(0xf2c04a).lerp(new THREE.Color(h < 0.6 ? 0xff6a20 : 0xffd890), h * 0.85);
  });
  halos.forEach(({ s, n }) => { const h = heat(n, t); s.material.opacity = h * 0.45; s.material.color.set(h < 0.6 ? 0xff5a10 : 0xffd8a0); });
  const h20 = heat(20, t), h30 = heat(30, t);
  F.heatL[0].position.set(15, 1.2, 2.2); F.heatL[0].intensity = 22 * h20; F.heatL[1].position.set(18.5, 1.0, 2.0); F.heatL[1].intensity = 26 * h30;
}

// ---------- персонажи: позы ----------
const handleW = () => ROW.handle.getWorldPosition(V(0, 0, 0));
function place(sp, sh, x, z, extra = {}) { sp.mesh.position.set(x, extra.y || 0, z); sh.position.set(x, 0.005, z + 0.05); sh.visible = !extra.noShadow; sp.roll = extra.roll || 0; }
function drawChars(t, S) {
  // S.sema / S.mast: {pos:[x,z], pose:{...}, roll, y, hidden, parent}
  [[sema, shS, S.sema, drawSema], [mast, shM, S.mast, drawMaster]].forEach(([sp, sh, st, fn]) => {
    if (!st || st.hidden) { sp.mesh.visible = false; sh.visible = false; return; }
    sp.mesh.visible = true; const par = st.parent || F.world; if (sp.mesh.parent !== par) { sp.mesh.removeFromParent(); par.add(sp.mesh); }
    if (st.abs) { sp.mesh.position.copy(st.abs); sh.visible = false; sp.roll = st.roll || 0; } else place(sp, sh, st.pos[0], st.pos[1], st);
    sp.mat.color.set(st.tint || 0xf8eee0);
    sp.face();
    const pose = Object.assign({ ph: t }, st.pose);
    if (st.reach) { pose.hR = sp.toLocal(st.reach); }
    sp.draw(c => fn(c, pose));
  });
}

// ---------- камера ----------
function setCam(p, l, fov = 45, roll = 0, far = 90) {
  cam.position.copy(p); cam.up.set(0, 1, 0); cam.lookAt(l); if (roll) cam.rotateZ(roll);
  if (cam.fov !== fov || cam.far !== far) { cam.fov = fov; cam.far = far; cam.updateProjectionMatrix(); }
}
const shake = (t, a) => V((R(Math.floor(t * 30) * 3) - .5) * a, (R(Math.floor(t * 30) * 5 + 1) - .5) * a, 0);
const talk = (who, t) => env(who, t);

// ---------- состояние цеха ----------
function factoryState(t, o) {
  F.gearsG.visible = !o.noMachine; F.fixed.visible = !o.noMachine;
  pivot.rotation.z = -phiAt(t);
  updateGears(t); F.updDust(t);
  const cr = seg(t, 29.9, 33.2); F.crack.material.opacity = cr; F.crack2.material.opacity = cr * 0.9;
  // окна дребезжат, когда визжит десятая
  const rat = t > 25.2 && t < 36 ? 0.012 : 0; F.wins.forEach((w, i) => { w.position.y = 6.1 + (R(Math.floor(t * 30) + i) - .5) * rat; });
  // дрожь сотой
  const tr = t > 29.6 && t < 36.2 ? 0.0025 + 0.004 * seg(t, 31, 35.5) : 0; P100.grp.position.set(P100.x + (R(Math.floor(t * 60)) - .5) * tr, P100.y + (R(Math.floor(t * 60) + 3) - .5) * tr, 0);
  // искры сварки
  const welding = t > 15.3 && t < 18.3; const wp = V(P100.x + P100.B * 0.9, P100.y, P100.z + 0.02);
  sparks.visible = welding; weldGlow.visible = welding; weldL.intensity = welding ? 0.8 + R(Math.floor(t * 30)) * 0.9 : 0; weldL.position.copy(wp).add(V(0, 0.05, 0.2));
  if (welding) { weldGlow.position.copy(wp); weldGlow.scale.setScalar(0.06 + R(Math.floor(t * 30) + 2) * 0.05); const a = spG.attributes.position; for (let i = 0; i < SPN; i++) { const life = ((t * 1.7 + R(i)) % 1), ang = R(i * 3) * Math.PI * 2, sp = 0.15 + R(i * 7) * 0.5; a.array[i * 3] = wp.x + Math.cos(ang) * sp * life; a.array[i * 3 + 1] = wp.y + Math.sin(ang) * sp * life * 0.6 + 0.3 * life - 1.2 * life * life; a.array[i * 3 + 2] = wp.z + R(i * 11) * 0.3 * life; } a.needsUpdate = true; }
  // осыпающаяся крошка от трещин
  debris.visible = t > 30.4 && t < 36; if (debris.visible) { const a = dbG.attributes.position; for (let i = 0; i < DBN; i++) { const life = ((t * 0.6 + R(i)) % 1); a.array[i * 3] = F.pillarX - 0.02 - R(i * 3) * 0.6; a.array[i * 3 + 1] = P100.y + 0.9 - life * 1.0 + R(i) * 0.3; a.array[i * 3 + 2] = 0.1 + R(i * 7) * 1.1; } a.needsUpdate = true; }
  // тень от солнца следует за кадром
  if (o.look) { F.sun.target.position.copy(o.look); F.sun.position.copy(o.look).add(V(-10, 13, 11)); }
}

// ---------- улица ----------
function outsideState(t) {
  const Ph = PhiExt(t), p = tumble(Ph, O.FW, O.FH);
  O.fac.position.set(p.x, p.y, 0); O.fac.rotation.z = p.rot;
  // дым из трубы: прошлые положения верхушки трубы
  O.smoke.forEach((s, k) => { const age = k * 0.35 + (t * 0.8) % 0.35, pp = tumble(PhiExt(t - age), O.FW, O.FH); const top = V(-O.FW / 2 + 3.5, O.FH / 2 + 11.2, -2); top.applyAxisAngle(V(0, 0, 1), pp.rot).add(V(pp.x, pp.y, 0)); s.position.copy(top).add(V(age * 1.5, age * 2.2, 0)); s.scale.setScalar(2 + age * 2.6); s.material.opacity = clamp(1 - age / 3.2) * 0.9; });
  // пыль на месте каждого удара о землю
  O.puffs.forEach((s, k) => { const side = k % 2 ? 1 : -1, j = k >> 1, f = p.ph / (Math.PI / 2); const sp = 1 + f * 9 + j * 1.2; s.position.set(p.px + side * sp * (0.5 + R(k) * 0.7) - 2, HILL(p.px) + 1 + f * 2 + j * 0.6, 3 + R(k * 3) * 6 - 3); s.scale.setScalar(3 + f * 6 + j); s.material.opacity = (1 - f) * 0.85 * (Ph > 0.4 || t < 2.4 ? 1 : 0); });
  O.sun.target.position.set(p.x, p.y, 0); O.sun.position.set(p.x + 60, p.y + 50, 60);
  return p;
}

// ---------- ПЛАНЫ ----------
// [начало, конец, функция → {ext?, look, mblur?, noMachine?, chars}]
const SEMA0 = [0.72, 1.72], MAST0 = [1.9, 2.85];
const SHOTS = [
  [0, 2.25, (t, u) => { const p = outsideState(t); setCam(V(6, HILL(6) + 4.5, 50).add(shake(t, t < 0.5 ? 0.3 : 0.08)), V(-5, 7.5 + u * 0.6, 0), 50 - u * 3, 0, 600); return { ext: true }; }],
  [2.25, 3.62, (t, u) => fingerShot(t, u, 2.75)],
  [3.62, 5.65, (t, u) => { const L = V(4.1, 1.0, 2.3); setCam(V(4.1 + u * 0.08, 1.25, 7.4 - u * 0.4), L, 40); return { look: L, noMachine: true, chars: {
    sema: { pos: [3.62, 2.4], pose: { arms: 'hips', eyes: 'dot', brows: 'angry', mouth: 'flat', look: 1 } },
    mast: { pos: [4.55, 2.35], pose: { arms: 'belly', eyes: 'laugh', mouth: 'D', lean: Math.sin(t * 9) * 0.2, sq: Math.abs(Math.sin(t * 9)) * 0.6 } } } }; }],
  [5.65, 8.95, (t, u) => { const L = V(4.6, 1.3, 2.35); setCam(V(4.35, 1.45, 5.0 - u * 0.25), L, 38); const tk = talk('master', t), laugh = t > 7.9; return { look: L, noMachine: true, chars: {
    sema: { hidden: true },
    mast: { pos: [4.55, 2.35], pose: { arms: t < 7.2 ? 'finger' : 'belly', finger: 1, eyes: laugh ? 'laugh' : 'half', brows: 'up', mouth: laugh ? 'D' : 'talk', talk: tk, smile: 1, look: -1, lean: laugh ? Math.sin(t * 9) * 0.2 : 0 } } } }; }],
  [8.95, 11.12, (t, u) => { const k = sm(u); const L = V(lerp(0.9, 4.0, k), lerp(1.1, 1.3, k), 0.8); setCam(V(lerp(1.8, 5.0, k), lerp(0.75, 3.4, k), lerp(5.6, 11.5, k)), L, 50); return { look: L, chars: {
    sema: { pos: SEMA0, pose: { arms: 'hips', eyes: 'happy', mouth: 'grin', brows: 'calm' } },
    mast: { hidden: true } } }; }],
  [11.12, 15.1, (t, u) => { const k = Math.pow(u, 1.35), x = lerp(0.5, 21.0, k); const L = V(x + 2.6, lerp(1.2, 0.62, k), 0.4); setCam(V(x + 0.6, lerp(1.55, 0.9, k), lerp(3.9, 1.9, k)), L, 46); return { look: L, chars: { sema: { pos: SEMA0, pose: { arms: 'hips', eyes: 'dot', mouth: 'smile' } }, mast: { hidden: true } } }; }],
  [15.1, 18.5, (t, u) => { const L = V(P100.x + 0.08, P100.y + 0.03, 0.6); setCam(V(P100.x + 0.05 + u * 0.03, P100.y + 0.3, 2.4 - u * 0.2), L, 24); return { look: L, chars: { sema: { hidden: true }, mast: { hidden: true } } }; }],
  [18.5, 20.0, (t, u) => { const L = V(21.8, 1.25, 1.5); setCam(V(22.25, 1.4, 4.0 - u * 0.15), L, 40); const tk = talk('sema', t); return { look: L, chars: {
    sema: { pos: [21.75, 1.5], pose: { goggles: 0, eyes: 'happy', mouth: tk > 0.05 ? 'talk' : 'grin', talk: tk, brows: 'up', arms: 'pat', look: -0.5 } }, mast: { hidden: true } } }; }],
  [20.0, 21.75, (t, u) => { const L = V(0.4, 1.15, 1.3); setCam(V(2.6 - u * 0.2, 1.55, 6.0 - u * 0.3), L, 44); return { look: L, chars: {
    sema: { pos: SEMA0, reach: handleW(), pose: { eyes: 'dot', brows: 'focus', mouth: 'flat', look: -1, lean: -0.2 } },
    mast: { pos: MAST0, pose: { arms: 'cross', eyes: 'half', mouth: 'flat', brows: 'calm', look: 0.6 } } } }; }],
  [21.75, 23.35, (t, u) => fingerShot(t, u, T_PRESS)],
  [23.35, 25.12, (t, u) => { const L = V(4.5, 1.4, 0.6); setCam(V(5.7 - u * 0.25, 1.55, 3.7 - u * 0.4), L, 46); return { look: L, chars: { sema: { hidden: true }, mast: { hidden: true } } }; }],
  [25.12, 27.3, (t, u) => { const L = V(9.5, 1.15, 1.0); setCam(V(10.0, 1.4, 5.4).add(shake(t, 0.03)), L, 50); const co = seg(t, 25.75, 26.6); return { look: L, chars: { sema: { hidden: true },
    mast: { pos: [10.0, 3.3], pose: { arms: 'shield', eyes: 'wide', mouth: 'o', brows: 'up', capOff: co, look: 1 } } } }; }],
  [27.3, 29.5, (t, u) => { const L = V(15.6, 0.9, 0.6); setCam(V(12.4 - u * 0.2, 1.5, 6.0).add(shake(t, 0.03)), L, 46); const h = heat(20, t); const tint = new THREE.Color(0xf8eee0).lerp(new THREE.Color(0xffc48a), h * 0.6); return { look: L, chars: {
    sema: { pos: [13.9, 3.2], tint, pose: { arms: 'shield', eyes: 'squint', mouth: 'grille', brows: 'angry', goggles: t > 28.4 ? 1 : 0 } },
    mast: { pos: [13.2, 3.6], tint, pose: { arms: 'shield', eyes: 'squint', mouth: 'o', brows: 'up', capOff: 1, sweat: 1 } } } }; }],
  [29.5, 33.45, (t, u) => { const k = sm(u); const L = V(P100.x + 0.05, P100.y + 0.04, 0.5); setCam(V(lerp(21.75, 22.05, k), lerp(1.0, 0.86, k), 2.9).add(shake(t, 0.004)), L, lerp(20, 13, k)); return { look: L, chars: { sema: { hidden: true }, mast: { hidden: true } } }; }],
  [33.45, 35.6, (t, u) => { const L = V(14.0, 1.5, 2.6); setCam(V(14.15, 1.72, 4.55 - u * 0.1).add(shake(t, t > 35.1 ? 0.02 : 0.004)), L, 40); const tk = talk('master', t); return { look: L, chars: { sema: { hidden: true },
    mast: { pos: [14.0, 2.6], tint: 0xffd6a8, pose: { arms: 'cross', eyes: t > 35.15 ? 'wide' : 'half', brows: t > 35.15 ? 'up' : 'calm', mouth: tk > 0.05 ? 'talk' : 'flat', talk: tk, capOff: 1 } } } }; }],
  [35.6, 39.62, (t, u) => rotShot(t, u, false)],
  [39.62, 40.75, (t, u) => rotShot(t, u, true)],
  [40.75, 42.22, (t, u) => { const p = outsideState(t); const L = V(p.x + 6, p.y, 0); setCam(V(70 + u * 8, HILL(70) + 9, 62), L, 46, 0, 600); return { ext: true }; }],
  [42.22, 44.92, (t, u) => { const L = V(P100.x, P100.y + 0.6, 0.3); setCam(V(P100.x - 0.1, P100.y + 0.65, 3.6), L, 54); const base = cam.position.clone();
    return { look: L, mblur: 2, chars: {
    sema: { abs: base.clone().add(V(-0.48, -1.12, -2.1)), parent: scene, roll: Math.sin(t * 4) * 0.3, pose: { arms: 'up', eyes: 'happy', mouth: 'D', brows: 'up', spring: 1 } },
    mast: { abs: base.clone().add(V(0.55, -1.2, -2.4)), parent: scene, roll: t * 1.6, pose: { arms: 'flail', eyes: 'spiral', mouth: 'frown', brows: 'up', capOff: 1, tint: 'green' } } } }; }],
  [44.92, 46.8, (t, u) => { const L = V(P100.x, P100.y + 0.6, 0.3); setCam(V(P100.x - 0.1, P100.y + 0.65, 3.4), L, 52); const tk = talk('sema', t);
    const pos = cam.position.clone().add(V(0.05, -1.05, -1.55)); return { look: L, mblur: 2, chars: { mast: { hidden: true },
    sema: { abs: pos, parent: scene, roll: Math.sin(t * 5) * 0.25, pose: { arms: 'up', eyes: 'happy', mouth: tk > 0.05 ? 'talk' : 'D', talk: tk, brows: 'up', spring: 1 } } } }; }],
  [46.8, 50.25, (t, u) => { const p = outsideState(t); const L = V(lerp(p.x, 40, 0.2), p.y + 4, 0); setCam(V(-18, HILL(-18) + 16, 44), L, lerp(42, 24, sm(u)), 0, 600); return { ext: true }; }],
  [50.25, 60, (t, u) => { const L = V(P100.x, P100.y + 0.02, 0.5); setCam(V(P100.x + 0.02, P100.y + 0.1, 2.8), L, 17); return { look: L, mblur: 3, chars: { sema: { hidden: true }, mast: { hidden: true } } }; }],
];
function fingerShot(t, u, tp) {
  const H = handleW(), L = H.clone().add(V(0.03, 0.01, 0));
  setCam(H.clone().add(V(0.5, 0.18, 0.75)).add(shake(t, t > tp && t < tp + 0.25 ? 0.006 : 0)), L, 36);
  const pr = seg(t, tp - 0.35, tp + 0.4);
  handM.visible = true; handM.quaternion.copy(cam.quaternion);
  const tip = H.clone().add(V(0.058 + 0.05 * (1 - pr), 0.0, 0.1));
  const right = V(1, 0, 0).applyQuaternion(cam.quaternion);
  handM.position.copy(tip).add(right.multiplyScalar(0.065));
  return { look: L, hand: true, chars: { sema: { hidden: true }, mast: { hidden: true } } };
}
function rotShot(t, u, fast, joy) {
  const L = V(P100.x - 0.35, P100.y + 0.9, 0.5);
  setCam(V(P100.x - 0.12, P100.y + 0.32, 5.6), L, 62);
  const phi = phiAt(t), rel = t - T_ROT;
  const flail = fast || t > 38.3;
  return { look: L, mblur: fast ? 2 : 0, chars: {
    sema: { pos: [lerp(21.2, 21.6, seg(t, 36, 39)) - (fast ? Math.sin(t * 3) * 0.3 : 0), 2.1], roll: fast ? t * 2.5 : Math.sin(t * 4) * 0.2 * seg(t, 36.3, 37), pose: joy ? { arms: 'up', eyes: 'happy', mouth: 'D', brows: 'up', spring: 1 } : { arms: flail ? 'flail' : 'wide', eyes: 'wide', mouth: flail ? 'grille' : 'o', brows: 'up' } },
    mast: { pos: [lerp(20.1, 20.6, seg(t, 36, 39)), 2.5], roll: fast ? -t * 3.1 : -Math.sin(t * 4) * 0.25 * seg(t, 36.3, 37), pose: { arms: 'flail', eyes: fast ? 'spiral' : 'wide', mouth: fast ? 'frown' : 'grille', brows: 'up', capOff: 1, tint: joy ? 'green' : null, sweat: !joy } } } };
}

// ---------- субтитры (по одному слову) ----------
const WORDS = [];
TL.lines.forEach(l => l.words.forEach((w, i) => { const nx = l.words[i + 1]; WORDS.push({ w: w[0].replace(/[—…:,?!.«»]/g, '').trim().toUpperCase() + (w[0].includes('?') ? '?' : w[0].includes('!') ? '!' : ''), t0: w[1], t1: nx ? nx[1] : l.end + 0.12 }); }));
function subtitle(t) {
  const w = WORDS.find(x => t >= x.t0 - 0.03 && t < x.t1); if (!w || !w.w) return;
  const age = t - w.t0 + 0.03, s = 1 + 0.16 * (1 - sm(age / 0.12));
  octx.save(); octx.translate(GW / 2, GH * 0.7); octx.scale(s, s);
  octx.font = '900 58px Subs'; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.lineJoin = 'round';
  octx.lineWidth = 13; octx.strokeStyle = '#120c08'; octx.strokeText(w.w, 0, 0);
  octx.fillStyle = '#ffffff'; octx.fillText(w.w, 0, 0); octx.restore();
}

// ---------- кадр ----------
const grain = document.createElement('canvas'); grain.width = 256; grain.height = 256; { const g = grain.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
function renderAt(sh, t) {
  const [a, b, fn] = sh; handM.visible = false;
  const o = fn(t, clamp((t - a) / (b - a))) || {};
  if (o.ext) { renderer.render(ext, cam); return o; }
  factoryState(t, o);
  drawChars(t, o.chars || {});
  scene.updateMatrixWorld(); renderer.render(scene, cam); return o;
}
window.frame = function (t, q = 0.92) {
  let i = SHOTS.findIndex(s => t >= s[0] && t < s[1]); if (i < 0) i = SHOTS.length - 1;
  const sh = SHOTS[i];
  const o = renderAt(sh, t);
  octx.globalAlpha = 1; octx.drawImage(glc, 0, 0);
  if (o.mblur) { for (let k = 1; k <= o.mblur; k++) { renderAt(sh, t - k / 90); octx.globalAlpha = 1 / (k + 1); octx.drawImage(glc, 0, 0); } octx.globalAlpha = 1; renderAt(sh, t); }
  // грейд: тёплый тон, виньетка, зерно
  octx.globalCompositeOperation = 'soft-light'; octx.fillStyle = 'rgba(255,185,110,0.2)'; octx.fillRect(0, 0, GW, GH);
  octx.globalCompositeOperation = 'source-over';
  const vg = octx.createRadialGradient(GW / 2, GH * 0.46, GH * 0.3, GW / 2, GH * 0.5, GH * 0.78); vg.addColorStop(0, 'rgba(10,6,2,0)'); vg.addColorStop(1, 'rgba(10,6,2,0.45)'); octx.fillStyle = vg; octx.fillRect(0, 0, GW, GH);
  // вспышка жара (белая засветка), когда раскаляется двадцатая
  const fl = heat(24, t) * (t < 29.5 ? 0.07 : 0); if (fl > 0) { octx.fillStyle = `rgba(255,236,200,${fl})`; octx.fillRect(0, 0, GW, GH); }
  octx.globalAlpha = 0.045; octx.globalCompositeOperation = 'overlay'; const gx = Math.floor(R(Math.floor(t * 30)) * 256), gy = Math.floor(R(Math.floor(t * 30) + 7) * 256);
  for (let x = -gx; x < GW; x += 256) for (let y = -gy; y < GH; y += 256) octx.drawImage(grain, x, y);
  octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  if (!window.NOSUB) subtitle(t);
  return out.toDataURL('image/jpeg', q);
};
window.SHOTS = SHOTS;
window.ready = true;
