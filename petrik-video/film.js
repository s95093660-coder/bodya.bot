# «Гора петриков» — 3D-мультфильм 54,1 с (+ баннер 5,9 с = 60 с). Сюжет и озвучка — по референсу, визуал новый:
// город, гора из тысяч кроликов, деревянная лестница, золотой петрик на вершине. window.frame(t) → JPEG 1080×1920.
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, glowSprite, house, skyDome, planks } from './world.js';
import { char3d, cabbage } from './char3d.js';
import { rabbit3d, crowd } from './rabbit.js';
let _sd = 12345; const RND = () => { _sd = (_sd * 16807) % 2147483647; return (_sd - 1) / 2147483646; };
const GW = 720, GH = 1280, PI = Math.PI;
const glc = document.getElementById('g'); glc.width = GW; glc.height = GH;
const out = document.getElementById('c'); out.width = 1080; out.height = 1920; const X = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE; const LN = {}; TL.lines.forEach(l => LN[l.id] = { s: l.start, e: l.end, w: l.words });
const L = id => LN[id], N = id => LN[id].s, E = id => LN[id].e;
const W = (id, p) => { const w = LN[id].w.find(x => x[0].toLowerCase().replace(/ё/g, 'е').replace(/[^а-я0-9]/g, '').startsWith(p)); return w ? w[1] : LN[id].s; };
const SG = TL.songs; // песенка «Петрик»: [{t, d}]
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const io = (t, a, b) => ease((t - a) / (b - a)), eo = k => 1 - Math.pow(1 - clamp(k), 3), bk = k => { k = clamp(k); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const V = (x, y, z) => new THREE.Vector3(x, y, z), lerpV = (a, b, k) => a.clone().lerp(b, k);
const cam = new THREE.PerspectiveCamera(40, GW / GH, 0.03, 900);
let LT = new THREE.Vector3(), SEG = 0;
function look(p, tgt, fov = 40) { LT.copy(tgt); cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(tgt); }
const S = (color, map, o = {}) => new THREE.MeshStandardMaterial({ color, map: map || null, roughness: 0.85, metalness: 0, ...o });
const sbox = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const scyl = (r1, r2, h, mat, n = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, n), mat); m.castShadow = m.receiveShadow = true; return m; };
const puffT = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
const puff = (col = 0xffffff, op = 0.9) => new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, color: col, transparent: true, opacity: op, depthWrite: false }));
const starT = canvasTex(128, 128, (x) => { x.translate(64, 64); const g = x.createRadialGradient(0, 0, 0, 0, 0, 20); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-64, -64, 128, 128); x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.rotate(PI / 4); x.beginPath(); x.moveTo(0, -60 + (i % 2) * 26); x.lineTo(4, 0); x.lineTo(0, 60 - (i % 2) * 26); x.lineTo(-4, 0); x.fill(); } });
const twinkle = (s = 0.3, c = 0xffffff) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: starT, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); m.scale.setScalar(s); return m; };
const textSprite = (fn, w, h, sx) => { const t = canvasTex(w, h, fn, { rep: [1, 1] }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); m.scale.set(sx, sx * h / w, 1); return m; };
const textPlane = (fn, w, h, sx, o = {}) => { const t = canvasTex(w, h, fn, { rep: [1, 1] }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return new THREE.Mesh(new THREE.PlaneGeometry(sx, sx * h / w), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, ...o })); };
const rr = (x, a, b, c, d, r) => { x.beginPath(); x.roundRect(a, b, c, d, r); };
const FONT = (s) => `900 ${s}px Subs`;
// ---------- текстуры ----------
const grassT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#5CB83A'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const g = 150 + RND() * 70; x.fillStyle = `rgba(${60 + RND() * 50},${g},${30 + RND() * 30},0.5)`; x.fillRect(RND() * w, RND() * h, 1.5, 4 + RND() * 5); } for (let i = 0; i < 60; i++) { x.fillStyle = ['#FFF', '#FFE04A', '#F27AA0'][i % 3]; x.beginPath(); x.arc(RND() * w, RND() * h, 2.5, 0, 7); x.fill(); } }, { rep: [60, 60] });
const asphT = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#6A6C72'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(${RND() < 0.5 ? '0,0,0' : '255,255,255'},0.06)`; x.fillRect(RND() * w, RND() * h, 2, 2); } x.fillStyle = '#F2F2F2'; for (let i = 0; i < 4; i++) x.fillRect(i * 128 + 20, h / 2 - 5, 70, 10); }, { rep: [1, 1] });
const paveT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#D8CDB8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(90,70,50,0.35)'; x.lineWidth = 2; for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { x.strokeRect(i * 64 + (j % 2) * 32, j * 32, 64, 32); } }, { rep: [40, 40] });
// склон горы: «шуба» из кроличьих спинок и ушей, чтобы между фигурками не было пустот
const furHill = canvasTex(1024, 1024, (x, w, h) => { x.fillStyle = '#E8E2DA'; x.fillRect(0, 0, w, h); const C = ['#FFFFFF', '#F6F0E8', '#E4D2BA', '#C8A27A', '#BEBEC8', '#F2A858'];
  for (let i = 0; i < 2600; i++) { const X = RND() * w, Y = RND() * h, r = 7 + RND() * 9; x.fillStyle = 'rgba(90,70,60,0.25)'; x.beginPath(); x.ellipse(X + 2, Y + 3, r, r * 0.9, 0, 0, 7); x.fill(); x.fillStyle = C[RND() < 0.7 ? (RND() < 0.5 ? 0 : 1) : 2 + (RND() * 4 | 0)]; x.beginPath(); x.ellipse(X, Y, r, r * 0.9, 0, 0, 7); x.fill();
    if (RND() < 0.5) { x.beginPath(); x.ellipse(X - r * 0.4, Y - r * 1.2, r * 0.25, r * 0.7, -0.2, 0, 7); x.ellipse(X + r * 0.4, Y - r * 1.2, r * 0.25, r * 0.7, 0.2, 0, 7); x.fill(); }
    if (RND() < 0.3) { x.fillStyle = ['#2E7CE8', '#3AA83A', '#E89A2A'][RND() * 3 | 0]; x.beginPath(); x.arc(X - r * 0.35, Y, r * 0.22, 0, 7); x.arc(X + r * 0.35, Y, r * 0.22, 0, 7); x.fill(); } } }, { rep: [6, 3] });
// ================= МИР =================
const sc = new THREE.Scene();
const SKY = { day: skyDome([[0, '#1E78E0'], [0.38, '#5AAAF2'], [0.5, '#CDE8FA'], [1, '#CDE8FA']]), sunset: skyDome([[0, '#3A2A8A'], [0.3, '#B04AA8'], [0.43, '#FF8A5A'], [0.5, '#FFD08A'], [1, '#FFD08A']]) };
Object.values(SKY).forEach(s => sc.add(s));
sc.fog = new THREE.Fog(0xCDE6F8, 60, 260);
const hemi = new THREE.HemisphereLight(0xD8ECFF, 0x5A7A3A, 1.35); sc.add(hemi);
const sun = new THREE.DirectionalLight(0xFFF1D8, 2.7); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; { const c = sun.shadow.camera; c.left = c.bottom = -14; c.right = c.top = 14; c.near = 1; c.far = 120; } sc.add(sun, sun.target);
function sunAt(p) { sun.target.position.copy(p); sun.position.copy(p).add(V(-22, 34, 26)); } // тени следуют за сценой
// земля, площадь, дороги
{ const gr = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), S(0xffffff, grassT)); gr.rotation.x = -PI / 2; gr.receiveShadow = true; sc.add(gr);
  const pz = new THREE.Mesh(new THREE.CircleGeometry(30, 64), S(0xffffff, paveT)); pz.rotation.x = -PI / 2; pz.position.y = 0.02; pz.receiveShadow = true; sc.add(pz);
  const rdM = S(0x6A6C72, null, { roughness: 0.9 }), lnM = S(0xF2F2F2);
  for (const k of [-1, 1]) for (const ax of [0, 1]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(ax ? 6 : 240, ax ? 240 : 6), rdM); r.rotation.x = -PI / 2; r.position.set(ax ? k * 36 : 0, 0.03, ax ? 0 : k * 36); r.receiveShadow = true; sc.add(r);
    for (let i = -11; i <= 11; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(ax ? 0.2 : 3, ax ? 3 : 0.2), lnM); l.rotation.x = -PI / 2; l.position.set(ax ? k * 36 : i * 10, 0.04, ax ? i * 10 : k * 36); sc.add(l); } }
  for (const [x, z, ry] of [[0, 33, 0], [0, -33, 0], [33, 0, PI / 2], [-33, 0, PI / 2]]) { const r = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), rdM); r.rotation.set(-PI / 2, 0, ry); r.position.set(x, 0.031, z); sc.add(r); } }
// ---------- гора ----------
const RB = 21, RT = 3.6, HM = 15; const hm = r => r <= RT ? HM : r >= RB ? 0 : HM * Math.pow((RB - r) / (RB - RT), 0.82);
const MT = new THREE.Group(); sc.add(MT); // всё, что «растёт» вместе с горой
{ const prof = []; for (let i = 0; i <= 40; i++) { const r = RB + 0.6 - i / 40 * (RB + 0.6 - RT); prof.push(new THREE.Vector2(r, Math.max(0, hm(r)) - 0.25)); } prof.push(new THREE.Vector2(0, HM - 0.2));
  const m = new THREE.Mesh(new THREE.LatheGeometry(prof.reverse(), 96), S(0xffffff, furHill, { roughness: 1 })); m.receiveShadow = true; MT.add(m); }
// вершина: зелёная полянка с цветами и капустой
const TOP = new THREE.Group(); TOP.position.y = HM; MT.add(TOP);
{ const gm = new THREE.Mesh(new THREE.CylinderGeometry(RT + 0.4, RT + 0.9, 0.5, 48), S(0xffffff, grassT)); grassT.repeat.set(60, 60); gm.position.y = -0.2; gm.receiveShadow = true; TOP.add(gm);
  const fl = new THREE.Mesh(new THREE.CircleGeometry(RT + 0.4, 48), S(0xffffff, canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#62C23E'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${40 + RND() * 60},${150 + RND() * 80},${30 + RND() * 30},0.6)`; x.fillRect(RND() * w, RND() * h, 2, 5 + RND() * 5); } for (let i = 0; i < 220; i++) { x.fillStyle = ['#FFFFFF', '#FFE04A', '#FF7AB0', '#9A7AFF'][i % 4]; x.beginPath(); x.arc(RND() * w, RND() * h, 3 + RND() * 3, 0, 7); x.fill(); } }, { rep: [2, 2] })));
  fl.rotation.x = -PI / 2; fl.position.y = 0.06; fl.receiveShadow = true; TOP.add(fl);
  for (let i = 0; i < 7; i++) { const c = cabbage(0.16 + (i % 3) * 0.04); const a = i * 0.9 + 0.6; c.position.set(Math.cos(a) * (2.4 + (i % 2) * 0.6), 0.12, Math.sin(a) * (2.4 + (i % 2) * 0.6) - 0.6); TOP.add(c); } }
// лестница: доски по склону (+z), тетивы, столбики и канатные перила; площадка на полпути
const STAIR = new THREE.Group(); MT.add(STAIR); const STW = 1.7;
const sy = z => Math.max(0, hm(z)) + 0.14; // высота ступени над z
{ const pm = S(0xffffff, planks('#B47A44', [1, 1], 3)), bm = S(0x7A4A26), rope = S(0xD8C08A, null, { roughness: 1 });
  const pts = []; for (let z = RB + 2.2; z >= RT - 0.2; z -= 0.16) pts.push(V(0, sy(z), z));
  let acc = 0; for (let i = 1; i < pts.length; i++) { acc += pts[i].distanceTo(pts[i - 1]); if (acc > 0.34) { acc = 0; const p = pts[i]; const n = pts[Math.min(pts.length - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]); const pl = sbox(STW, 0.07, 0.3, pm, 0, p.y, p.z); pl.rotation.y = (i % 5 - 2) * 0.012; STAIR.add(pl); } }
  for (const sx of [-1, 1]) { const c = new THREE.CatmullRomCurve3(pts.map(p => V(sx * STW / 2, p.y - 0.06, p.z))); const t = new THREE.Mesh(new THREE.TubeGeometry(c, 160, 0.06, 6), bm); t.castShadow = true; STAIR.add(t);
    const posts = []; for (let z = RB + 2.0; z >= RT; z -= 1.35) { const y = sy(z); const p = scyl(0.06, 0.07, 1.05, bm, 8); p.position.set(sx * (STW / 2 + 0.05), y + 0.48, z); STAIR.add(p); posts.push(V(sx * (STW / 2 + 0.05), y + 0.95, z)); }
    for (let i = 1; i < posts.length; i++) { const a = posts[i - 1], b = posts[i], m = a.clone().lerp(b, 0.5).add(V(0, -0.12, 0)); const t2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 10, 0.025, 5), rope); STAIR.add(t2); } }
  // площадка на полпути
  const zl = 11.5, yl = sy(zl); STAIR.add(sbox(4.2, 0.12, 2.6, S(0xffffff, planks('#A86E3C', [3, 1], 8)), 0, yl - 0.02, zl)); for (const [x, z] of [[-2.0, zl - 1.2], [2.0, zl - 1.2], [-2.0, zl + 1.2], [2.0, zl + 1.2]]) { const p = scyl(0.09, 0.1, Math.max(0.5, yl + 0.2), bm, 8); p.position.set(x, (yl - 0.1) / 2, z); STAIR.add(p); } }
// толпа на горе: тысячи кроликов, плюс уплотнение у лестницы
const MOUNT = []; const zoneOK = (x, z) => !(z > RT - 0.5 && Math.abs(x) < STW / 2 + 0.35) && !(Math.abs(z - 11.5) < 1.6 && Math.abs(x) < 2.4);
{ let n = 0, tries = 0; while (n < 4200 && tries < 40000) { tries++; const r = Math.sqrt(RT * RT + RND() * (RB * RB - RT * RT)), a = RND() * PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r; if (!zoneOK(x, z) || r < RT + 0.3) continue; MOUNT.push({ x, z, y: hm(r) - 0.05, yaw: a + (RND() - 0.5) * 1.2, s: 0.85 + RND() * 0.4, c: RND() * 12 | 0, e: RND() < 0.6 ? 0 : RND() < 0.5 ? 1 : 2, ph: RND() * 6.28 }); n++; }
  for (let i = 0; i < 1700; i++) { const z = RT + RND() * (RB + 1 - RT), x = (RND() < 0.5 ? -1 : 1) * (STW / 2 + 0.35 + Math.pow(RND(), 1.6) * 4.5); if (!zoneOK(x, z)) continue; const r = Math.hypot(x, z); MOUNT.push({ x, z, y: Math.max(0, hm(r)) - 0.03, yaw: Math.atan2(-x, 2) * 0.6 + (RND() - 0.5) * 1.0, s: 0.8 + RND() * 0.35, c: RND() * 12 | 0, e: RND() < 0.6 ? 0 : RND() < 0.5 ? 1 : 2, ph: RND() * 6.28 }); }
  for (let i = 0; i < 160; i++) { const a = RND() * PI * 2, r = 1.6 + RND() * (RT - 1.4); const x = Math.sin(a) * r, z = Math.cos(a) * r; if (z > 0.6 && Math.abs(x) < 1.3) continue; MOUNT.push({ x, z, y: HM + 0.05, yaw: a + PI + (RND() - 0.5) * 0.8, s: 0.75 + RND() * 0.25, c: RND() * 12 | 0, e: RND() < 0.6 ? 0 : RND() < 0.5 ? 1 : 2, ph: RND() * 6.28, top: 1 }); } }
const MC = crowd(MOUNT, 20); MT.add(MC.g);
// кролики в городе
const CITY = []; for (let i = 0; i < 700; i++) { const a = RND() * PI * 2, r = 22.5 + RND() * 40; const x = Math.sin(a) * r, z = Math.cos(a) * r; CITY.push({ x, z, y: 0.02, yaw: RND() * 6.28, s: 0.8 + RND() * 0.3, c: RND() * 12 | 0, e: RND() < 0.6 ? 0 : RND() < 0.5 ? 1 : 2, ph: RND() * 6.28 }); }
const CC = crowd(CITY, 16); sc.add(CC.g);
// город: ближние дома (детальные) и дальние (простые) — улицы и газоны
const HCOL = ['#F2D27A', '#8AC4F0', '#F49A8A', '#A8E090', '#F6F0E4', '#C8A0E8', '#FFC060', '#7AD0C8'];
const HOUSES = [];
{ let k = 0; for (const [x0, z0, ry] of [[-46, 18, PI / 2], [-46, 4, PI / 2], [-46, -10, PI / 2], [46, 18, -PI / 2], [46, 4, -PI / 2], [46, -10, -PI / 2], [-14, 46, PI], [0, 46, PI], [14, 46, PI], [-14, -46, 0], [14, -46, 0], [28, 46, PI], [-28, 46, PI]]) { const h = house({ w: 6, d: 6, h: 3.4, col: HCOL[k % 8], roof: ['#C8402A', '#4A6AB8', '#7A4A3A', '#3A8A5A'][k % 4], wins: [[-0.28, 0.55], [0.28, 0.55]], door: 0 }); h.g.position.set(x0, 0, z0); h.g.rotation.y = ry; sc.add(h.g); HOUSES.push(h.g); k++; } }
{ const bx = new THREE.BoxGeometry(1, 1, 1), roofG = new THREE.ConeGeometry(0.78, 0.6, 4); roofG.rotateY(PI / 4); const n = 420; const bm = new THREE.InstancedMesh(bx, S(0xffffff), n), rm = new THREE.InstancedMesh(roofG, S(0xffffff), n); const m = new THREE.Matrix4(); let i = 0;
  for (let gx = -12; gx <= 12; gx++) for (let gz = -12; gz <= 12; gz++) { if (i >= n) break; const x = gx * 9 + (RND() - 0.5) * 2, z = gz * 9 + (RND() - 0.5) * 2; const r = Math.hypot(x, z); if (r < 52 || Math.abs(Math.abs(x) - 36) < 6 || Math.abs(Math.abs(z) - 36) < 6) continue; const w = 4.5 + RND() * 2, h = 3 + RND() * 4;
    m.compose(V(x, h / 2, z), new THREE.Quaternion(), V(w, h, w)); bm.setMatrixAt(i, m); bm.setColorAt(i, new THREE.Color(HCOL[(RND() * 8) | 0])); m.compose(V(x, h + w * 0.3, z), new THREE.Quaternion(), V(w, w, w)); rm.setMatrixAt(i, m); rm.setColorAt(i, new THREE.Color(['#C8402A', '#4A6AB8', '#7A4A3A', '#3A8A5A', '#E8902A'][(RND() * 5) | 0])); i++; }
  bm.count = rm.count = i; bm.castShadow = rm.castShadow = false; sc.add(bm, rm); }
function tree(s = 1) { const g = new THREE.Group(); const tr = scyl(0.12 * s, 0.18 * s, 2 * s, S(0x6A4A2E), 8); tr.position.y = s; g.add(tr); for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry((1.1 - i * 0.15) * s, 1), S(new THREE.Color(0x3E9A2E).offsetHSL(0, 0, (i - 1) * 0.04).getHex(), null, { flatShading: true })); c.position.set(Math.sin(i * 2.1) * 0.45 * s, (2.2 + i * 0.4) * s, Math.cos(i * 2.1) * 0.45 * s); c.castShadow = true; g.add(c); } return g; }
for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2 + 0.05, r = i % 2 ? 31.5 : 41; if (Math.abs(Math.sin(a) * r) < 9 && Math.cos(a) > 0) continue; const t = tree(1 + (i % 3) * 0.15); t.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); sc.add(t); }
// облака
const CLOUDS = []; for (let i = 0; i < 14; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const p = puff(0xffffff, 0.95); p.scale.setScalar(7 + (k % 3) * 3); p.position.set((k - 2) * 3.4, Math.sin(k * 2) * 1.2, 0); g.add(p); } const a = i / 14 * PI * 2; g.position.set(Math.sin(a) * 130, 42 + (i % 3) * 8, Math.cos(a) * 130); sc.add(g); CLOUDS.push(g); }
// вход: арка с вывеской и турникеты у подножия лестницы
const GATE = new THREE.Group(); sc.add(GATE); GATE.position.set(0, 0, RB + 4.2);
{ const wm = S(0x8A5A2E); for (const sx of [-1, 1]) { const p = sbox(0.35, 3.6, 0.35, wm, sx * 2.6, 1.8, 0); GATE.add(p); } GATE.add(sbox(6.0, 0.5, 0.4, wm, 0, 3.6, 0));
  const sg = textPlane((x, w, h) => { x.fillStyle = '#F2C21C'; rr(x, 6, 6, w - 12, h - 12, 30); x.fill(); x.lineWidth = 10; x.strokeStyle = '#5A3A1A'; x.stroke(); x.fillStyle = '#3A2410'; x.font = FONT(110); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ГОРА ПЕТРИКОВ', w / 2, h / 2 + 6); }, 1024, 220, 5.4); sg.position.set(0, 3.62, 0.22); GATE.add(sg);
  for (const sx of [-1.6, -0.55, 0.55, 1.6]) { const tb = sbox(0.25, 1.0, 0.9, S(0xC8CCD4, null, { metalness: 0.6, roughness: 0.3 }), sx, 0.5, 0); GATE.add(tb); const arm = sbox(0.5, 0.05, 0.05, S(0xE8302A), sx + 0.3, 0.9, 0.0); GATE.add(arm); } }
// табличка «НАШЁЛ — ТВОЁ!» у лестницы
const SIGN = new THREE.Group(); sc.add(SIGN); SIGN.position.set(-4.8, 0, RB + 5.6); SIGN.rotation.y = 0.35;
{ const wm = S(0x7A4A26); for (const sx of [-1, 1]) SIGN.add(sbox(0.14, 2.3, 0.14, wm, sx * 0.9, 1.15, 0));
  const pl = textPlane((x, w, h) => { x.fillStyle = '#E8C890'; x.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(120,70,30,0.12)'; x.fillRect(0, i * h / 6, w, 4); } x.strokeStyle = '#6A3A1A'; x.lineWidth = 16; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#4A2A10'; x.font = FONT(96); x.textAlign = 'center'; x.fillText('НАШЁЛ —', w / 2, 120); x.fillStyle = '#C8302A'; x.font = FONT(120); x.fillText('ТВОЁ!', w / 2, 560);
    x.save(); x.translate(w / 2, 330); x.fillStyle = '#F2B21E'; x.strokeStyle = '#6A3A00'; x.lineWidth = 6; x.beginPath(); x.ellipse(0, 40, 70, 80, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(0, -50, 52, 0, 7); x.fill(); x.stroke(); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 22, -130, 14, 50, s * 0.15, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#2E8CF0'; x.beginPath(); x.arc(s * 20, -54, 13, 0, 7); x.fill(); x.fillStyle = '#F2B21E'; } x.restore(); }, 512, 620, 1.9);
  pl.position.set(0, 1.55, 0.08); pl.castShadow = true; SIGN.add(pl); }
// магазин (отдельная декорация вдали)
const SHOP = new THREE.Group(); sc.add(SHOP); SHOP.position.set(200, 0, 0);
{ SHOP.add(sbox(8, 0.1, 8, S(0xE8E0D0), 0, 0, 0)); SHOP.add(sbox(8, 4, 0.2, S(0xF6EAC8), 0, 2, -3)); SHOP.add(sbox(0.2, 4, 8, S(0xF2E2B8), -3.6, 2, 0)); SHOP.add(sbox(0.2, 4, 8, S(0xF2E2B8), 3.6, 2, 0));
  const BC = [0xE8402A, 0xF2C21C, 0x3AA0E8, 0x5AC85A, 0xE878B8, 0xF28A2A, 0xFFFFFF]; for (let r = 0; r < 4; r++) { SHOP.add(sbox(5.6, 0.08, 0.6, S(0xFFFFFF), -0.6, 0.6 + r * 0.75, -2.6)); for (let i = 0; i < 12; i++) { const h = 0.35 + ((i * 7 + r) % 3) * 0.1; SHOP.add(sbox(0.38, h, 0.45, S(BC[(i + r * 3) % 7]), -3.1 + i * 0.44, 0.64 + r * 0.75 + h / 2, -2.55)); } }
  SHOP.add(sbox(2.6, 1.0, 1.0, S(0xD8D8DC), 1.4, 0.5, 0.4)); SHOP.add(sbox(0.7, 0.3, 0.5, S(0x2A2A30), 2.2, 1.15, 0.3)); const scr = sbox(0.55, 0.38, 0.04, new THREE.MeshBasicMaterial({ color: 0x5AE0A0 }), 2.2, 1.45, 0.1); scr.rotation.x = -0.3; SHOP.add(scr);
  const L1 = new THREE.PointLight(0xFFF2D8, 30, 12, 1.5); L1.position.set(0, 3.5, 1); SHOP.add(L1); }
// светофор
const TLG = new THREE.Group(); sc.add(TLG); TLG.position.set(33.5, 0, 31);
{ const dm = S(0x2A2A30); const p = scyl(0.1, 0.12, 4.6, dm, 10); p.position.y = 2.3; TLG.add(p); TLG.add(sbox(0.12, 0.12, 2.2, dm, 0, 4.5, -1.0));
  const bx = sbox(0.7, 1.9, 0.6, S(0xF2C21C), 0, 4.0, -1.9); TLG.add(bx); [0xFF3A2A, 0xFFB02A, 0x3AD05A].forEach((c, i) => { const l = new THREE.Mesh(new THREE.CircleGeometry(0.2, 20), new THREE.MeshBasicMaterial({ color: i === 1 ? c : new THREE.Color(c).multiplyScalar(0.3), toneMapped: false })); l.position.set(0, 4.6 - i * 0.6, -1.59); TLG.add(l); const v = sbox(0.5, 0.06, 0.25, dm, 0, 4.82 - i * 0.6, -1.5); TLG.add(v); }); }
// крыша для спящих петриков
const ROOF = house({ w: 7, d: 6, h: 3.2, col: '#F6E2B0', roof: '#D8302A', wins: [[-0.3, 0.55], [0.3, 0.55]], door: 0 }); ROOF.g.position.set(0, 0, -170); sc.add(ROOF.g);
// ---------- спецэффекты ----------
const noteT = ['♪', '♫', '♬', '♩'].map((s, i) => canvasTex(128, 128, (x) => { x.font = '110px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 10; x.strokeStyle = '#16110d'; x.strokeText(s, 64, 70); x.fillStyle = ['#FF5AA8', '#5AC8FF', '#FFD23A', '#8A6AFF'][i]; x.fillText(s, 64, 70); }, { rep: [1, 1] }));
const NOTES = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteT[i % 4], transparent: true, depthWrite: false, toneMapped: false })); sc.add(m); return m; });
const ZZ = Array.from({ length: 6 }, (_, i) => { const m = textSprite((x, w, h) => { x.font = FONT(100); x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#1A2A5A'; x.strokeText('Z', 64, 100); x.fillStyle = '#FFFFFF'; x.fillText('Z', 64, 100); }, 128, 128, 0.4); sc.add(m); return m; });
const GLOW = glowSprite(0xFFD060, 30); sc.add(GLOW); const GLOW2 = glowSprite(0xFFF2B0, 10); sc.add(GLOW2);
const RAYS = new THREE.Group(); sc.add(RAYS); { const rm = new THREE.MeshBasicMaterial({ color: 0xFFE08A, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 30, 4, 1, true), rm); c.geometry.translate(0, 15, 0); c.rotation.z = (i / 14) * PI * 2; RAYS.add(c); } }
const SPARK = Array.from({ length: 30 }, () => { const t = twinkle(0.4, 0xFFF0A0); sc.add(t); return t; });
const GLT = new THREE.PointLight(0xFFC040, 0, 30, 1.3); sc.add(GLT);
const HALO = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color: 0xFFE08A, transparent: true, opacity: 0.8, toneMapped: false, blending: THREE.AdditiveBlending })); sc.add(HALO);
const BOLT = textSprite((x, w, h) => { x.translate(64, 64); x.fillStyle = '#FFE23A'; x.strokeStyle = '#16110d'; x.lineWidth = 6; x.beginPath(); x.moveTo(10, -58); x.lineTo(-26, 6); x.lineTo(2, 6); x.lineTo(-12, 58); x.lineTo(30, -12); x.lineTo(4, -12); x.lineTo(20, -58); x.closePath(); x.fill(); x.stroke(); }, 128, 128, 0.5); sc.add(BOLT);
const TEAR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8ADCFF, roughness: 0.05, transparent: true, opacity: 0.9 })); TEAR.scale.y = 1.4; sc.add(TEAR);
// табличка «1 000 000 000» и «БУДУЩИЙ МИЛЛИАРДЕР», пузырь «КАПУСТА!»
const BILL = textSprite((x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3AD06A'); g.addColorStop(1, '#1A8A3A'); x.fillStyle = g; rr(x, 10, 10, w - 20, h - 20, 40); x.fill(); x.lineWidth = 14; x.strokeStyle = '#FFE08A'; x.stroke(); x.font = FONT(150); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.strokeStyle = '#0A4A1A'; x.strokeText('1 000 000 000', w / 2, h / 2 + 8); x.fillStyle = '#FFF6C8'; x.fillText('1 000 000 000', w / 2, h / 2 + 8); }, 1200, 300, 3.4); sc.add(BILL);
const TAG = textSprite((x, w, h) => { x.fillStyle = '#2EB85A'; rr(x, 10, 10, w - 20, h - 20, 30); x.fill(); x.lineWidth = 10; x.strokeStyle = '#0A5A2A'; x.stroke(); x.font = FONT(84); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF'; x.fillText('БУДУЩИЙ', w / 2, 92); x.font = FONT(98); x.fillStyle = '#FFE23A'; x.fillText('МИЛЛИАРДЕР', w / 2, 200); }, 900, 290, 2.0); sc.add(TAG);
const BUB = textSprite((x, w, h) => { x.fillStyle = '#FFFFFF'; x.strokeStyle = '#16110d'; x.lineWidth = 10; x.beginPath(); x.ellipse(w / 2, h * 0.42, w * 0.46, h * 0.36, 0, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.moveTo(w * 0.3, h * 0.7); x.lineTo(w * 0.2, h * 0.96); x.lineTo(w * 0.44, h * 0.76); x.fill(); x.font = FONT(110); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2E9A3A'; x.fillText('КАПУСТА!', w / 2, h * 0.43); }, 760, 400, 1.6); sc.add(BUB);
const SHH = textSprite((x, w, h) => { x.font = FONT(120); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#16110d'; x.strokeText('ТСС…', w / 2, h / 2); x.fillStyle = '#FFFFFF'; x.fillText('ТСС…', w / 2, h / 2); }, 512, 200, 0.9); sc.add(SHH);
// ---------- персонажи ----------
const BOY = char3d('BOY', 1.55), DED = char3d('DED', 1.6); const PPL = ['P1', 'P2', 'P3', 'P4', 'P1', 'P3', 'P2', 'P4'].map((k, i) => char3d(k, 1.45 + (i % 3) * 0.08));
const CHS = [BOY, DED, ...PPL]; CHS.forEach(c => sc.add(c.g));
const GOLD = rabbit3d({ gold: true }); sc.add(GOLD.g);
const HR = [rabbit3d({ eye: 'blue' }), rabbit3d({ eye: 'green', fur: '#F2E6D6' }), rabbit3d({ eye: 'amber', fur: '#D8B48C' }), rabbit3d({ eye: 'blue', fur: '#C8C8D2' }), rabbit3d({ eye: 'green' }), rabbit3d({ eye: 'amber', fur: '#F2A858' })];
HR.forEach(r => sc.add(r.g));
function faceTo(c, x, z) { const p = c.g.position; c.g.rotation.y = Math.atan2(x - p.x, z - p.z); c.yaw = 0; }
function rFace(r, x, z) { const p = r.g.position; r.g.rotation.y = Math.atan2(x - p.x, z - p.z); }
// ---------- режимы освещения и сброс ----------
function mode(m) { Object.entries(SKY).forEach(([k, s]) => s.visible = k === m);
  if (m === 'day') { sun.color.set(0xFFF1D8); sun.intensity = 2.7; hemi.color.set(0xD8ECFF); hemi.groundColor.set(0x5A7A3A); hemi.intensity = 1.35; sc.fog.color.set(0xCDE6F8); renderer.toneMappingExposure = 1.12; }
  if (m === 'sunset') { sun.color.set(0xFF9A5A); sun.intensity = 2.2; hemi.color.set(0xC88AD8); hemi.groundColor.set(0x6A3A3A); hemi.intensity = 1.0; sc.fog.color.set(0xE8A08A); renderer.toneMappingExposure = 1.1; } }
// песенка: бит (каждые 0,5 с от начала вставки) → покачивание толпы
function songK(T) { for (const s of SG) if (s.d > 0 && T >= s.t - 0.05 && T < s.t + s.d + 0.1) return { on: 1, ph: (T - s.t + s.off + 0.29) / 0.5 * PI }; return { on: 0, ph: 0 }; }
let TURN = 0, TURNTGT = V(0, HM + 0.8, 0), GROW = 1, BOBALL = 0;
const CLR = []; function clr() { CLR.length = 0; CLR.push([cam.position.x, cam.position.y, cam.position.z, 1.5]); [...HR, GOLD].forEach(r => { if (r.g.visible) { const p = r.g.getWorldPosition(V(0, 0, 0)); CLR.push([p.x, p.y, p.z, 0.45 * r.g.scale.x + 0.15]); } }); CHS.forEach(c => { if (c.g.visible) CLR.push([c.g.position.x, c.g.position.y, c.g.position.z, 0.6]); }); }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3();
const hidden = (x, y, z) => { if (SEG) { _p.set(x, y + 0.4, z); _b.copy(LT).sub(cam.position); const L2 = _b.lengthSq(); _a.copy(_p).sub(cam.position); const k = _a.dot(_b) / L2; if (k > 0 && k < 0.93) { _a.addScaledVector(_b, -k); if (_a.lengthSq() < SEG * SEG) return true; } } for (const c of CLR) { const dx = x - c[0], dy = y - c[1], dz = z - c[2]; if (dx * dx + dy * dy * 0.3 + dz * dz < c[3] * c[3]) return true; } return false; };
let crowdUpdate = function (T) { const sk = songK(T); BOBALL = sk.on; clr(); const ms = MT.scale;
  const tq = V(0, 0, 0);
  MC.update(r => { let yaw = r.yaw; if (TURN > 0) { const ty = Math.atan2(TURNTGT.x - r.x, TURNTGT.z - r.z); let d = ty - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * clamp(TURN * 1.3 - (r.ph / 6.28) * 0.3); }
    const b = sk.on ? Math.max(0, Math.sin(sk.ph * 2 + r.ph * 0.3)) : 0; return { x: r.x, y: r.y + b * 0.06, z: r.z, yaw, s: hidden(r.x * ms.x, r.y * ms.y, r.z * ms.z) ? 0 : r.s * (1 + b * 0.04), tilt: sk.on ? Math.sin(sk.ph + r.ph) * 0.12 : Math.sin(T * 0.8 + r.ph) * 0.03 }; });
  CC.update(r => { const b = sk.on ? Math.max(0, Math.sin(sk.ph * 2 + r.ph * 0.3)) : 0; return { x: r.x, y: r.y + b * 0.05, z: r.z, yaw: r.yaw + Math.sin(T * 0.5 + r.ph) * 0.2, s: hidden(r.x, r.y, r.z) ? 0 : r.s, tilt: sk.on ? Math.sin(sk.ph + r.ph) * 0.12 : 0 }; }); }
function reset(T) {
  mode('day'); CHS.forEach(c => { c.g.visible = false; c.g.position.set(0, 0, 0); c.g.rotation.set(0, 0, 0); c.g.scale.setScalar(1); c.yaw = undefined; c.set({}); });
  HR.forEach(r => { r.g.visible = false; r.g.position.set(0, 0, 0); r.g.rotation.set(0, 0, 0); r.g.scale.setScalar(1); r.set({}); });
  GOLD.g.visible = true; GOLD.g.position.set(0, HM + 0.06, 0); GOLD.g.rotation.set(0, 0, 0); GOLD.g.scale.setScalar(1.4); GOLD.set({ blink: blinkAt(T, 0.3) });
  MT.scale.setScalar(1); TURN = 0; GROW = 1; SEG = 0;
  [NOTES, ZZ, SPARK].forEach(a => a.forEach(m => m.visible = false)); [GLOW, GLOW2, RAYS, HALO, BOLT, TEAR, BILL, TAG, BUB, SHH].forEach(m => m.visible = false); GLT.intensity = 0;
  CLOUDS.forEach((c, i) => c.position.x += 0); sunAt(V(0, 0, 18));
}
function blinkAt(T, ph = 0) { const k = ((T + ph * 3.7) % 3.2); return k < 0.12 ? Math.sin(k / 0.12 * PI) : 0; }
function notesAround(c, T, r = 1.2, h = 1.2, n = 10, s = 0.35) { for (let i = 0; i < n; i++) { const m = NOTES[i]; m.visible = true; const ph = (T * 0.45 + i / n) % 1, a = i * 2.39 + T * 0.4; m.position.set(c.x + Math.cos(a) * r * (0.6 + ph * 0.6), c.y + h * 0.3 + ph * h, c.z + Math.sin(a) * r * (0.6 + ph * 0.6)); m.scale.setScalar(s * (0.6 + Math.sin(ph * PI) * 0.6)); m.material.opacity = Math.sin(ph * PI); m.material.rotation = Math.sin(T * 3 + i) * 0.4; } }
function sparks(c, T, r = 1.5, n = 30, s = 0.5) { for (let i = 0; i < n; i++) { const m = SPARK[i]; m.visible = true; const ph = (T * 0.6 + i / n) % 1, a = i * 2.39; m.position.set(c.x + Math.cos(a) * r * (0.4 + ph), c.y + Math.sin(i * 1.3) * r * 0.6 + ph * 0.6, c.z + Math.sin(a) * r * (0.4 + ph)); const k = Math.max(0, Math.sin(T * 5 + i * 1.7)); m.scale.setScalar(s * (0.2 + Math.pow(k, 3))); m.material.opacity = Math.pow(k, 2); } }
function glowOn(p, k = 1, T = 0) { GLOW.visible = GLOW2.visible = RAYS.visible = true; GLOW.position.copy(p); GLOW2.position.copy(p); GLOW.scale.setScalar(9 * k); GLOW2.scale.setScalar(3.5 * k); GLOW.material.opacity = Math.min(0.75, k * 0.7); GLOW2.material.opacity = Math.min(0.9, k);
  RAYS.position.copy(p); RAYS.quaternion.copy(cam.quaternion); RAYS.rotateZ(T * 0.25); RAYS.scale.setScalar(Math.max(0.01, k)); RAYS.children.forEach(c => c.material.opacity = 0.16 * Math.min(1, k)); GLT.position.copy(p).add(V(0, 1, 2)); GLT.intensity = 18 * k; }
// ---------- планы ----------
const SHOT = []; const sh = (a, b, f, tr = {}) => SHOT.push({ a, b, f, ...tr });
const TK = T => clamp(Math.abs(Math.sin(T * 15)) * 1.1);
const hand = (T, a = 0.02) => V(Math.sin(T * 1.7) * a, Math.sin(T * 2.3 + 1) * a, 0);
const BAN = TL.banner;
window.__dbg = { sc, cam, look, reset, crowdUpdate, BOY, DED, GOLD, HR, PPL, MT, HM, RB, RT, sy, V };
// @@SHOTS@@
if (window.TESTSHOTS) {
sh(0, 1, (t, d, T) => { reset(T); look(V(30, 26, 62), V(0, 7, 0), 42); return {}; });
sh(1, 2, (t, d, T) => { reset(T); look(V(4, 9, 22), V(0, 6, 8), 44); return {}; });
sh(2, 3, (t, d, T) => { reset(T); BOY.g.visible = true; BOY.g.position.set(0, sy(16), 16); faceTo(BOY, 0, 30); BOY.set({ prop: 'cab', armR: [0.4, 0.5, 1.0] }); sunAt(V(0, 3, 16)); look(V(1.3, sy(16) + 1.2, 18.6), V(0, sy(16) + 0.85, 16), 40); return {}; });
sh(3, 4, (t, d, T) => { reset(T); sunAt(V(0, HM, 0)); look(V(0.6, HM + 1.0, 2.2), V(0, HM + 0.8, 0), 40); return {}; });
sh(4, 5, (t, d, T) => { reset(T); const r = HR[0]; r.g.visible = true; r.g.position.set(0.9, sy(10) - 0.12, 10); r.g.scale.setScalar(1.2); rFace(r, 0.9, 20); sunAt(V(0, 8, 10)); look(V(0.8, sy(10) + 0.75, 11.6), V(0.9, sy(10) + 0.55, 10), 40); return {}; });
sh(5, 6, (t, d, T) => { reset(T); DED.g.visible = true; DED.g.position.set(0, 0, RB + 5); faceTo(DED, 0, 40); DED.set({ prop: 'shovel', armR: [0.3, 0.3, 0.5] }); PPL.forEach((p, i) => { p.g.visible = true; p.g.position.set(-3 + i * 0.9, 0, RB + 6 + (i % 2)); faceTo(p, 0, 0); }); sunAt(V(0, 0, RB + 5)); look(V(1.5, 2.0, RB + 11), V(0, 1.2, RB + 5), 44); return {}; });
} else {
// кролики, загородившие лестницу (после «поворота» горы)
const SBL = []; for (let z = 4.9; z < 21; z += 0.42) for (const x of [-0.5, 0.05, 0.55]) SBL.push({ x: x + (RND() - 0.5) * 0.18, z: z + (RND() - 0.5) * 0.12, y: sy(z) + 0.03, yaw: PI + (RND() - 0.5) * 0.6, s: 0.75 + RND() * 0.2, c: RND() * 12 | 0, e: RND() < 0.6 ? 0 : RND() < 0.5 ? 1 : 2, ph: RND() * 6.28 });
const SB = crowd(SBL, 4); sc.add(SB.g); let SBCUT = 0, SBH = [0, 0];
const _cu = crowdUpdate; crowdUpdate = undefined;
window.__cu = (T) => { _cu(T); const sk = songK(T); SB.update(r => ({ x: r.x, y: r.y + (sk.on ? Math.max(0, Math.sin(sk.ph * 2 + r.ph)) * 0.05 : 0), z: r.z, yaw: r.yaw, s: (r.z < SBCUT || (r.z > SBH[0] && r.z < SBH[1]) || hidden(r.x, r.y, r.z)) ? 0 : r.s, tilt: sk.on ? Math.sin(sk.ph + r.ph) * 0.12 : 0 })); };
const ry = (x, z) => Math.max(0, hm(Math.hypot(x, z)));
const sk = T => songK(T); const beat = T => { const s = songK(T); return s.on ? Math.sin(s.ph) : 0; };
function base(T) { reset(T); SB.g.visible = T >= N('N25') - 0.05; SBCUT = 0; SBH = [0, 0]; if (T >= N('N23')) { TURN = io(T, W('N23', 'разом') - 0.1, W('N23', 'разом') + 0.9); } }
function boyAt(z, x = 0, P = {}) { BOY.g.visible = true; BOY.g.position.set(x, sy(z), z); BOY.set(P); return BOY.g.position; }
function hr(i, x, z, s = 1.1, y) { const r = HR[i]; r.g.visible = true; r.g.position.set(x, y ?? ry(x, z) - 0.04, z); r.g.scale.setScalar(s); return r; }
function songRabbit(r, T, k = 0) { const b = beat(T); r.set({ bob: Math.max(0, b), tilt: Math.sin(sk(T).ph * 0.5 + k) * 0.18, earL: Math.max(0, b) * 0.3, earR: Math.max(0, -b) * 0.3, mouth: TK(T * 0.7 + k) * 0.6, blink: blinkAt(T, k) }); }
const goldP = () => GOLD.g.position;
// 1. H1 — пролёт над городом к горе
sh(0, N('H2'), (t, d, T) => { base(T); GOLD.g.visible = false; const k = eo(t / d); sunAt(V(0, 4, 14)); look(lerpV(V(48, 34, 92), V(16, 13, 44), k), lerpV(V(0, 9, 0), V(0, 8, 6), k), 44); return { bloom: 0.3 }; }, { tout: 'zoom' });
// 2. H2 — склон, плотно набитый кроликами
sh(N('H2'), SG[0].t, (t, d, T) => { base(T); const k = ease(t / d); sunAt(V(3, 9, 12)); look(lerpV(V(7.5, 5.5, 20), V(6, 9.5, 15.5), k), lerpV(V(2.5, 7.0, 13), V(1, 12, 6), k), 46); return {}; }, { tin: 'zoom', tout: 'whip' });
// 3. ПЕСЕНКА 1a — белый петрик крупно качается под музыку
const S1b = SG[0].t + SG[0].d * 0.55;
sh(SG[0].t, S1b, (t, d, T) => { base(T); const r = hr(0, 1.6, 14.2, 1.3); rFace(r, 2.4, 20); songRabbit(r, T); const p = r.g.position; notesAround(V(p.x, p.y + 0.6, p.z), T, 1.0, 1.4); sunAt(p);
  look(lerpV(V(2.2, p.y + 0.85, 16.0), V(2.0, p.y + 0.95, 15.5), ease(t / d)).add(hand(T, 0.02)), V(p.x, p.y + 0.62, p.z), 40); return { bloom: 0.35 }; }, { tin: 'whip', tout: 'whip' });
// 4. ПЕСЕНКА 1b — хор из трёх петриков на площадке лестницы
sh(S1b, N('N1'), (t, d, T) => { base(T); const yl = sy(11.5) + 0.04; [1, 2, 3].forEach((i, j) => { const r = hr(i, -0.62 + j * 0.62, 12.0, 0.95, yl); r.g.rotation.y = 0.1 * (1 - j); songRabbit(r, T, j * 1.3); }); notesAround(V(0, yl + 0.7, 12), T, 1.8, 1.5, 14, 0.4); sunAt(V(0, yl, 12));
  const a = lerp(-0.35, 0.3, ease(t / d)); look(V(Math.sin(a) * 4.0, yl + 1.1, 12 + Math.cos(a) * 4.0), V(0, yl + 0.5, 12), 42); return { bloom: 0.35 }; }, { tin: 'whip', tout: 'fly' });
// 5. N1a — сверху над вершиной: внутри что-то светится
const N1b = W('N1', 'золотой');
sh(N('N1'), N1b, (t, d, T) => { base(T); GOLD.g.visible = false; const k = ease(t / d); glowOn(V(0, HM + 0.6, 0), 0.25 + k * 0.6, T); sunAt(V(0, HM, 0));
  look(lerpV(V(3, HM + 28, 12), V(1.0, HM + 7.5, 3.5), k), V(0, HM, 0), 44); return { bloom: 0.45 }; }, { tin: 'fly', tout: 'zoom' });
// 6. N1b — золотой петрик среди белых
sh(N1b, N('N2'), (t, d, T) => { base(T); GOLD.set({ blink: blinkAt(T), lookX: Math.sin(T) * 0.5 }); glowOn(V(0, HM + 0.8, -0.6), 0.55, T); sparks(V(0, HM + 0.8, 0), T, 1.3); sunAt(V(0, HM, 0));
  look(lerpV(V(0.5, HM + 1.1, 4.4), V(0.25, HM + 1.0, 2.9), eo(t / d)).add(hand(T)), V(0, HM + 0.85, 0), 40); return { bloom: 0.55 }; }, { tin: 'zoom', tout: 'whip' });
// 7. N2 — «Стоит миллиард»: падает табличка 1 000 000 000
sh(N('N2'), N('N3'), (t, d, T) => { base(T); const m = W('N2', 'миллиард'); GOLD.set({ blink: blinkAt(T), mouth: 0 }); glowOn(V(0, HM + 0.8, -0.8), 0.5, T); sparks(V(0, HM + 1.6, 0), T, 2.0);
  BILL.visible = T > m - 0.25; const kb = bk((T - m + 0.25) / 0.45); BILL.position.set(0, HM + lerp(6, 2.6, kb), 0.3); BILL.scale.set(2.5, 0.625, 1); sunAt(V(0, HM, 0));
  look(V(0.2, HM + 1.0, 6.2).add(hand(T)), V(0, HM + 1.55, 0), 46); return { bloom: 0.5, punch: io(T, m, m + 0.1) * (1 - io(T, m + 0.15, m + 0.5)), shake: T > m && T < m + 0.3 ? 0.6 : 0 }; }, { tin: 'whip', tout: 'whip' });
// 8. N3 — табличка «НАШЁЛ — ТВОЁ!» у подножия
sh(N('N3'), N('N4'), (t, d, T) => { base(T); const r = hr(4, -3.7, RB + 6.1, 1.0, 0.02); rFace(r, -2, RB + 12); r.set({ blink: blinkAt(T), earL: Math.sin(T * 3) * 0.1 }); sunAt(V(-3, 0, RB + 3));
  look(lerpV(V(-2.9, 1.5, RB + 10.6), V(-3.5, 1.55, RB + 9.0), ease(t / d)).add(hand(T)), V(-4.6, 1.35, RB + 5.7), 42); return {}; }, { tin: 'whip', tout: 'whip' });
// 9. N4 — «Петрики тут везде»: улица города, кролики на дороге
sh(N('N4'), N('N5'), (t, d, T) => { base(T); const xs = [[36.8, 18], [35.2, 16.5], [37.6, 14.4], [34.4, 12.6]]; xs.forEach(([x, z], i) => { const r = hr(i, x, z, 0.9, 0.03); r.g.rotation.y = 0.6 * i - 0.4; r.set({ blink: blinkAt(T, i), earL: Math.sin(T * 2 + i) * 0.15 }); }); sunAt(V(36, 0, 14));
  const k = ease(t / d); look(V(36 + Math.sin(T) * 0.1, lerp(0.7, 1.3, k), lerp(23, 21, k)), V(36, 0.6, 8), 44); return {}; }, { tin: 'whip', tout: 'whip' });
// 10. N5a — «В магазинах»: петрик за кассой
const N5b = W('N5', 'на'), N5c = W('N5', 'спят');
sh(N('N5'), N5b, (t, d, T) => { base(T); GOLD.g.visible = false; const r = hr(1, 201.2, 0.5, 1.0, 1.0); r.g.rotation.y = -0.3; r.set({ blink: blinkAt(T), turn: Math.sin(T * 2) * 0.2 }); const r2 = hr(5, 199.0, -2.55, 0.7, 1.39); r2.set({ blink: blinkAt(T, 2) }); sunAt(V(200, 0, 0));
  look(lerpV(V(200.2, 1.7, 3.8), V(200.5, 1.6, 3.0), ease(t / d)), V(200.6, 1.25, 0.0), 44); return { warm: 0.08 }; }, { tin: 'whip', tout: 'whip' });
// 11. N5b — «на светофорах»
sh(N5b, N5c, (t, d, T) => { base(T); const p = TLG.position; const r = hr(0, p.x, p.z - 1.9, 0.75, 4.97); r.g.rotation.y = -2.4; r.set({ blink: blinkAt(T), earR: Math.sin(T * 4) * 0.2 }); const r2 = hr(3, p.x + 0.0, p.z - 0.6, 0.6, 4.58); r2.g.rotation.y = -2.6; r2.set({ lid: 0.3 }); sunAt(p);
  look(lerpV(V(p.x - 2.4, 2.6, p.z - 5.2), V(p.x - 2.0, 3.0, p.z - 4.6), ease(t / d)), V(p.x, 4.6, p.z - 1.5), 44); return {}; }, { tin: 'whip', tout: 'whip' });
// 12. N5c — «спят на крышах»
sh(N5c, N('N6'), (t, d, T) => { base(T); const p = ROOF.g.position; [[-0.9, -1.2], [-0.95, 0.2], [0.85, 1.3], [-0.85, 1.5]].forEach(([dx, dz], i) => { const r = hr(i, p.x + dx, p.z + dz, 0.8, 3.2 + 2.94 - Math.abs(dx) * 0.84 - 0.1); r.g.rotation.set(0, PI / 2 * Math.sign(dx) + PI, -Math.sign(dx) * 0.5); r.set({ lid: 1, squash: 0.15 + Math.sin(T * 2 + i) * 0.05, nod: 0.25 }); });
  ZZ.forEach((z, i) => { z.visible = true; const ph = (T * 0.5 + i / 6) % 1; z.position.set(p.x - 0.9 + (i % 3) * 0.9 + Math.sin(ph * 6) * 0.15, 6.2 + ph * 1.2, p.z + (i % 2) * 1.2 - 0.4); z.material.opacity = Math.sin(ph * PI); z.scale.setScalar(0.25 + ph * 0.25); }); sunAt(p);
  const k = ease(t / d); look(lerpV(V(p.x - 5.5, 7.8, p.z + 5.5), V(p.x - 4.4, 7.3, p.z + 4.2), k), V(p.x - 0.3, 5.7, p.z + 0.2), 42); return {}; }, { tin: 'whip', tout: 'fly' });
// 13. N6 — сотни искателей с мешками идут к входу
sh(N('N6'), N('N7'), (t, d, T) => { base(T); PPL.forEach((p, i) => { p.g.visible = true; const z = RB + 13 + (i % 4) * 1.6 + (i > 3 ? 1.0 : 0) - t * 1.4, x = -2.0 + (i % 4) * 1.3 + (i > 3 ? 0.6 : 0); p.g.position.set(x, 0, z); faceTo(p, x * 0.3, RB + 4); p.set({ walk: T * 9 + i, sack: 1, armL: [0.2, -0.2, Math.sin(T * 9 + i) * 0.4], armR: [0.2, -0.2, -Math.sin(T * 9 + i) * 0.4], bob: Math.abs(Math.sin(T * 9 + i)) * 4 }); }); sunAt(V(0, 0, RB + 9));
  const k = ease(t / d); look(lerpV(V(4.5, 4.2, RB + 24), V(3.2, 3.4, RB + 21), k), lerpV(V(0, 1.0, RB + 13), V(0, 1.4, RB + 9), k), 44); return {}; }, { tin: 'fly', tout: 'whip' });
// 14. N7 — дед ищет 47 лет: карабкается с лопатой
sh(N('N7'), N('N8'), (t, d, T) => { base(T); const z = 17.5 - t * 0.35; DED.g.visible = true; DED.g.position.set(0.1, sy(z), z); faceTo(DED, 0.1, z - 5); DED.set({ walk: T * 4, prop: 'shovel', armR: [0.35, 0.4, 0.6], armL: [0.3, 0.2, Math.sin(T * 4) * 0.4], lean: 0.25, face: { eyes: 'squint', mouth: 'flat', brows: 'angry' } }); sunAt(V(0, sy(z), z));
  look(V(2.4, sy(z) + 1.5, z + 2.6).add(hand(T)), V(0, sy(z) + 0.95, z - 0.3), 42); return {}; }, { tin: 'whip', tout: 'whip' });
// 15. N8 — «Нашёл только радикулит»
sh(N('N8'), N('N9'), (t, d, T) => { base(T); const z = 17; DED.g.visible = true; DED.g.position.set(0.1, sy(z), z); faceTo(DED, 3, z + 2); const r = W('N8', 'радик'); const k = io(T, r - 0.2, r + 0.1);
  DED.set({ prop: 'shovel', armR: [0.3, 0.2, 0.2], behind: k > 0.5, lean: 0.1 + k * 0.3, nod: -0.35, face: { eyes: k > 0.5 ? 'squint' : 'big', mouth: k > 0.5 ? 'grille' : 'flat', brows: k > 0.5 ? 'sad' : 'calm', talk: 0.6 } }); sunAt(V(0, sy(z), z));
  BOLT.visible = k > 0.3; BOLT.position.set(0.1 - 0.25, sy(z) + 1.0, z - 0.25); BOLT.scale.setScalar(0.45 + Math.abs(Math.sin(T * 18)) * 0.15);
  look(V(2.6, sy(z) + 0.65, z + 2.3).add(hand(T)), V(0, sy(z) + 0.95, z), 40); return { shake: k > 0.5 && k < 1 ? 0.5 : 0, punch: io(T, r, r + 0.08) * (1 - io(T, r + 0.15, r + 0.4)) }; }, { tin: 'whip', tout: 'zoom' });
// 16. N9 — «решил стать миллиардером»
sh(N('N9'), N('N10'), (t, d, T) => { base(T); const m = W('N9', 'миллиард'); BOY.g.visible = true; BOY.g.position.set(0, 0.02, RB + 6.5); faceTo(BOY, 0, RB + 12);
  BOY.set({ talk: 0, armL: [0.4, 1.6, 0.2], armR: [0.4, 1.6, 0.2], face: { eyes: 'big', mouth: T > m ? 'grin' : 'smile', brows: 'up' } }); TAG.visible = T > m - 0.2; TAG.position.set(0, 1.75 + 0.7 * bk((T - m + 0.2) / 0.4), RB + 6.5); TAG.scale.set(1.45, 0.47, 1); sunAt(V(0, 0, RB + 6.5));
  look(lerpV(V(0.8, 1.0, RB + 10.0), V(0.6, 1.15, RB + 9.0), ease(t / d)).add(hand(T)), V(0, 1.4, RB + 6.5), 40); return { punch: io(T, m, m + 0.1) * (1 - io(T, m + 0.15, m + 0.45)) }; }, { tin: 'zoom', tout: 'whip' });
// 17. N10 — «Взял мешок капусты»
sh(N('N10'), N('N11'), (t, d, T) => { base(T); BOY.g.visible = true; BOY.g.position.set(0, 0.02, RB + 6.5); faceTo(BOY, 2, RB + 12); BOY.set({ sack: 1, prop: 'cab', armR: [0.5, 0.9, 1.0], armL: [0.6, 1.9, -0.3], face: { eyes: 'big', mouth: 'grin', brows: 'up' }, bob: Math.abs(Math.sin(T * 6)) * 6 }); sunAt(V(0, 0, RB + 6.5));
  const a = lerp(2.2, 0.9, ease(t / d)); look(V(Math.sin(a) * 2.4, 1.3, RB + 6.5 + Math.cos(a) * 2.4).add(hand(T)), V(0, 1.05, RB + 6.5), 40); return {}; }, { tin: 'whip', tout: 'whip' });
// 18. N11 — сказал «капуста» — петрики растут
sh(N('N11'), N('N12'), (t, d, T) => { base(T); const g = W('N11', 'растут'); const p = PPL[2]; p.g.visible = true; p.g.position.set(1.6, 0.02, RB + 5.4); faceTo(p, -1, RB + 4.2); p.set({ sack: 1, talk: T < g - 0.6 ? TK(T) : 0, armR: [0.9, 1.2, 0.6], face: { eyes: T > g ? 'bigwide' : 'big', mouth: T > g ? 'o' : 'grin' } });
  BUB.visible = T < g + 0.4; BUB.position.set(1.5, 2.35, RB + 5.6); BUB.scale.set(1.3, 0.68, 1); const r = hr(5, -0.8, RB + 4.3, 1.0, 0.02); rFace(r, 1.6, RB + 5.4); const k = bk((T - g) / 0.5); r.g.scale.setScalar(lerp(1.0, 3.2, clamp(k, 0, 1.3))); r.set({ blink: blinkAt(T), earL: k * 0.3, earR: k * 0.3 }); sunAt(V(0, 0, RB + 5));
  look(V(1.6, 2.0, RB + 12.5).add(hand(T)), V(0.2, 1.5, RB + 4.8), 44); return { shake: T > g && T < g + 0.45 ? 0.7 : 0 }; }, { tin: 'whip', tout: 'zoom' });
// 19. N12 — «Поэтому молча» — палец к губам
sh(N('N12'), N('N13'), (t, d, T) => { base(T); BOY.g.visible = true; BOY.g.position.set(0, 0.02, RB + 6.5); faceTo(BOY, 0, RB + 12); BOY.set({ sack: 1, armR: [0.15, 2.5, 1.25], face: { eyes: 'big', mouth: 'flat', brows: 'focus' } }); SHH.visible = false; SHH.position.set(0.14, 1.7, RB + 7.4); SHH.scale.set(0.3, 0.12, 1); SHH.material.opacity = io(t, 0.1, 0.3); sunAt(V(0, 0, RB + 6.5));
  look(lerpV(V(0.0, 1.38, RB + 8.6), V(0.0, 1.38, RB + 8.1), ease(t / d)), V(0, 1.33, RB + 6.5), 34); return {}; }, { tin: 'zoom', tout: 'whip' });
// 20. N13 — лезет три дня, тычет капустой каждому петрику
sh(N('N13'), SG[1].t, (t, d, T) => { base(T); const p0 = W('N13', 'тыкаю'); const z = lerp(18.5, 16.2, clamp(t / (p0 - N('N13')))); const poke = T > p0; const pz = boyAt(z, 0.15, { sack: 1, prop: 'cab', walk: poke ? undefined : T * 7, armR: poke ? [1.3 + Math.sin(T * 10) * 0.1, 0.1, 0.5] : [0.4, 0.6, 0.9], lean: poke ? -0.05 : 0.18, face: { eyes: 'big', mouth: 'flat', brows: 'focus' } });
  faceTo(BOY, poke ? 3 : 0.15, poke ? z - 1 : z - 5); [[0, 1.45, 15.6], [2, -1.45, 16.4], [4, 1.5, 17.1]].forEach(([i, x, zz]) => { const r = hr(i, x, zz, 1.0); rFace(r, x * 2, 25); r.set({ blink: blinkAt(T, i), lid: 0.2 }); }); sunAt(V(0, pz.y, z));
  look(V(3.4, pz.y + 1.9, z + 3.4).add(hand(T)), V(0.3, pz.y + 0.8, z - 0.3), 44); return {}; }, { tin: 'whip', tout: 'whip' });
// 21. ПЕСЕНКА 2 — петрики пляшут, игнорируя капусту
sh(SG[1].t, N('N14'), (t, d, T) => { base(T); const z = 16.2; const pz = boyAt(z, 0.15, { sack: 1, prop: 'cab', armR: [1.35, 0.1, 0.5], face: { eyes: 'bigwide', mouth: 'flat', brows: 'up' } }); faceTo(BOY, 3, z - 1); [[0, 1.45, 15.6], [2, 1.5, 16.9], [3, 2.1, 15.0]].forEach(([i, x, zz], j) => { const r = hr(i, x, zz, 1.0); rFace(r, x + 3, zz + 4); songRabbit(r, T, j); }); notesAround(V(1.6, pz.y + 0.3, 15.9), T, 1.0, 1.3); sunAt(V(1, pz.y, z));
  look(V(3.9, pz.y + 1.2, 17.6).add(hand(T)), V(1.2, pz.y + 0.6, 15.9), 42); return { bloom: 0.35 }; }, { tin: 'whip', tout: 'whip' });
// 22. N14 — «А им пофиг. Даже не жуют.» (стоп-кадр под баннер)
sh(N('N14'), BAN + 0.035, (t, d, T) => { base(T); const r = hr(3, 1.45, 15.6, 1.15); rFace(r, 4, 18); r.set({ lid: 0.55, blink: blinkAt(T, 1), turn: 0.2, mouth: 0 }); const z = 16.2; boyAt(z, 0.15, { sack: 1, prop: 'cab', armR: [1.35, 0.1, 0.55], face: { eyes: 'big', mouth: 'frown' } }); faceTo(BOY, 3, z - 1); const rp = r.g.position; sunAt(rp);
  const c = BOY.props.cab; c.scale.setScalar(1.5); look(lerpV(V(rp.x + 1.4, rp.y + 0.8, rp.z + 1.4), V(rp.x + 1.15, rp.y + 0.78, rp.z + 1.15), ease(t / d)), V(rp.x, rp.y + 0.6, rp.z), 40); return {}; }, { tin: 'whip' });
// 23. N15 — закат, третий день: сдался
sh(BAN + 0.035, N('N16'), (t, d, T) => { base(T); mode('sunset'); BOY.props.cab.scale.setScalar(1); const z = 11.8, yl = sy(11.5) + 0.04; BOY.g.visible = true; BOY.g.position.set(0.3, yl, z); faceTo(BOY, 2, 20); const k = io(t, 0.3, 1.0); BOY.set({ sack: 1, armL: [lerp(0.9, 0.1, k), 0.2, 0], armR: [lerp(0.9, 0.1, k), 0.2, 0], lean: k * 0.25, nod: k * 0.3, face: { eyes: 'half', mouth: 'frown', brows: 'sad' } }); sunAt(V(0, yl, z));
  look(lerpV(V(5.5, yl + 2.2, 19), V(4.4, yl + 1.7, 16.5), ease(t / d)), V(0.3, yl + 1.2, z), 44); return { warm: 0.12 }; }, { tout: 'whip' });
// 24. N16 — сел и чуть не заплакал
sh(N('N16'), N('N17'), (t, d, T) => { base(T); mode('sunset'); const z = 12.3; BOY.g.visible = true; BOY.g.position.set(0.1, sy(12.3) - 0.28, 12.95); faceTo(BOY, 0.5, 20); BOY.set({ sack: 0, sit: 1, armL: [0.3, 1.0, 1.0], armR: [0.3, 1.0, 1.0], nod: 0.15, face: { eyes: 'big', py: 0.6, mouth: 'frown', brows: 'sad' } });
  BOY.g.updateMatrixWorld(true); const hp = BOY.headG.getWorldPosition(V(0, 0, 0)); TEAR.visible = t > 0.4; TEAR.position.copy(hp).add(V(-0.1, -0.05 - clamp((t - 0.4) / 1.2) * 0.12, 0.2)); sunAt(hp);
  look(lerpV(V(0.4, hp.y + 0.1, hp.z + 1.9), V(0.3, hp.y + 0.05, hp.z + 1.4), ease(t / d)), V(0.1, hp.y - 0.15, hp.z), 38); return { warm: 0.15 }; }, { tin: 'whip', tout: 'tilt' });
// 25. N17a — камера взмывает к вершине: там что-то засветилось
const N17b = W('N17', 'засвет');
sh(N('N17'), N17b, (t, d, T) => { base(T); mode('sunset'); BOY.g.visible = true; BOY.g.position.set(0.1, sy(12.3) - 0.28, 12.95); faceTo(BOY, 0, 0); BOY.yaw = undefined; BOY.set({ sit: 1, armL: [0.3, 0.4, 0.6], armR: [0.3, 0.4, 0.6], face: { eyes: 'bigwide', mouth: 'o', brows: 'up' } }); GOLD.g.visible = false;
  const k = ease(t / d); glowOn(V(0, HM + 1, 0), 0.2 + k * 0.5, T); sunAt(V(0, 8, 8)); look(V(0.9, sy(12.3) + 0.9, 15.2), lerpV(V(0.1, sy(12.3) + 0.5, 12.9), V(0, HM + 1, 0), k), lerp(40, 46, k)); return { warm: 0.12 }; }, { tin: 'tilt', tout: 'zoom' });
// 26. N17b — «ярче солнца»: вспышка
sh(N17b, N('N18'), (t, d, T) => { base(T); const k = clamp(t / d); mode(k > 0.55 ? 'day' : 'sunset'); GOLD.g.visible = false; glowOn(V(0, HM + 1, 0), 0.7 + k * 1.6, T); sunAt(V(0, HM, 0));
  look(lerpV(V(0.8, HM - 3, 10), V(0.6, HM - 1.6, 7.2), eo(k)), V(0, HM + 1, 0), 44); return { bloom: 0.5 + k * 0.2, flash: Math.sin(k * PI) * 0.4 }; }, { tin: 'zoom', tout: 'zoom' });
// 27. N18 — «Золотой петрик!»
sh(N('N18'), SG[2].t, (t, d, T) => { base(T); GOLD.set({ blink: 0, lookX: 0, earL: 0.1, earR: 0.1 }); glowOn(V(0, HM + 0.9, -0.8), 0.8, T); sparks(V(0, HM + 0.9, 0), T, 1.6); sunAt(V(0, HM, 0));
  look(lerpV(V(0.0, HM + 1.0, 4.0), V(0.0, HM + 1.05, 2.8), eo(t / 0.6)).add(hand(T)), V(0, HM + 0.9, 0), 40); return { bloom: 0.6, punch: io(t, 0, 0.08) * (1 - io(t, 0.12, 0.45)) }; }, { tin: 'zoom', tout: 'whip' });
// 28. ПЕСЕНКА 3 — золотой качается под музыку, нимб
sh(SG[2].t, N('N19'), (t, d, T) => { base(T); const b = beat(T); GOLD.set({ bob: Math.max(0, b), tilt: Math.sin(sk(T).ph * 0.5) * 0.15, mouth: TK(T * 0.7) * 0.5, earL: Math.max(0, b) * 0.25, earR: Math.max(0, -b) * 0.25 }); HALO.visible = true; HALO.position.set(0, HM + 2.05, 0); HALO.rotation.set(PI / 2 - 0.25, 0, T); HALO.scale.setScalar(0.55 + Math.max(0, b) * 0.05);
  glowOn(V(0, HM + 0.9, -0.8), 0.6, T); notesAround(V(0, HM + 0.8, 0), T, 1.4, 1.6, 12, 0.4); sunAt(V(0, HM, 0)); const a = lerp(-0.5, 0.5, ease(t / d)); look(V(Math.sin(a) * 3.6, HM + 1.4, Math.cos(a) * 3.6), V(0, HM + 1.0, 0), 42); return { bloom: 0.5 }; }, { tin: 'whip', tout: 'whip' });
// 29. N19 — бежит к нему, «как к своей пенсии»
sh(N('N19'), N('N20'), (t, d, T) => { base(T); const z = lerp(9.5, 5.0, t / d); const pz = boyAt(z, 0, { sack: 1, walk: T * 13, armL: [0.3, 1.2, Math.sin(T * 13) * 0.9], armR: [0.3, 1.2, -Math.sin(T * 13) * 0.9], lean: 0.3, bob: Math.abs(Math.sin(T * 13)) * 10, face: { eyes: 'bigwide', mouth: 'D', brows: 'up', ph: T } }); faceTo(BOY, 0, 0); sunAt(V(0, pz.y, z));
  glowOn(V(0, HM + 0.9, -0.6), 0.45, T); look(V(0.35, pz.y + 3.2, z - 2.2), V(0, pz.y + 0.8, z), 44); return {}; }, { tin: 'whip', tout: 'whip' });
// 30. N20 — сидит и ни черта не делает
sh(N('N20'), N('N21'), (t, d, T) => { base(T); GOLD.set({ blink: blinkAt(T * 1.3), lid: 0.35, lookX: -0.6 }); boyAt(2.0, 0.8, { sack: 1, armL: [0.2, 0.2, 0], armR: [0.2, 0.2, 0], face: { eyes: 'big', mouth: 'o', brows: 'up' } }); BOY.g.position.y = HM + 0.05; faceTo(BOY, 0, 0); sunAt(V(0, HM, 0)); glowOn(V(0, HM + 0.9, -1.2), 0.35, T);
  look(lerpV(V(0.4, HM + 1.45, 6.4), V(0.4, HM + 1.4, 5.6), ease(t / d)), V(0.4, HM + 0.8, 1.0), 48); return {}; }, { tin: 'whip', tout: 'whip' });
// 31. N21 — суёт самый жирный качан
sh(N('N21'), N('N22'), (t, d, T) => { base(T); GOLD.set({ lid: 0.45, blink: blinkAt(T), turn: -0.15 }); BOY.g.visible = true; BOY.g.position.set(0.25, HM + 0.05, 1.25); faceTo(BOY, 0, 0); const k = io(t, 0.1, 0.6); BOY.set({ sack: 1, sit: 0.55, prop: 'bigcab', armR: [0.4, 0.5, lerp(0.6, 1.4, k)], armL: [0.4, 0.5, lerp(0.6, 1.3, k)], face: { eyes: 'big', mouth: 'grin', brows: 'up' }, lean: 0.15 }); BOY.g.position.y = HM + 0.05 - 0.15; sunAt(V(0, HM, 0)); glowOn(V(0, HM + 0.9, -1.2), 0.35, T);
  look(V(1.9, HM + 1.25, 2.4).add(hand(T)), V(0.1, HM + 0.75, 0.4), 42); return {}; }, { tin: 'whip', tout: 'zoom' });
// 32. N22 — «Хватаю его. Мой!»
sh(N('N22'), N('N23'), (t, d, T) => { base(T); const m = W('N22', 'мой'); BOY.g.visible = true; BOY.g.position.set(0, HM + 0.05, 0.9); faceTo(BOY, 0, 5); BOY.set({ sack: 1, armL: [0.5, 1.5, 1.3], armR: [0.5, 1.5, 1.3], face: { eyes: T > m ? 'happy' : 'bigwide', mouth: 'D', ph: T }, tilt: Math.sin(T * 5) * 0.06 });
  GOLD.g.scale.setScalar(0.58); GOLD.g.position.set(0, HM + 0.42, 1.24); GOLD.g.rotation.y = 0; GOLD.set({ lid: 0.3 }); sparks(V(0, HM + 1.2, 1.1), T, 1.0); sunAt(V(0, HM, 0));
  look(lerpV(V(0.2, HM + 1.55, 3.6), V(0.15, HM + 1.5, 3.0), ease(t / d)), V(0, HM + 1.05, 0.9), 42); return { bloom: 0.45, punch: io(T, m, m + 0.08) * (1 - io(T, m + 0.15, m + 0.5)) }; }, { tin: 'zoom', tout: 'fly' });
// 33. N23 — вся гора разом поворачивается: отъезд и подъём
sh(N('N23'), N('N24'), (t, d, T) => { base(T); const m = W('N23', 'разом'); BOY.g.visible = true; BOY.g.position.set(0, HM + 0.05, 0.9); faceTo(BOY, 0, 5); BOY.set({ sack: 1, armL: [0.5, 1.5, 1.3], armR: [0.5, 1.5, 1.3], face: { eyes: 'bigwide', mouth: 'o', brows: 'up' } }); GOLD.g.scale.setScalar(0.58); GOLD.g.position.set(0, HM + 0.42, 1.24); sunAt(V(0, HM, 4));
  const k = ease(t / d); look(lerpV(V(0.5, HM + 2.5, 7), V(9, HM + 16, 30), k), lerpV(V(0, HM + 0.8, 1), V(0, HM - 4, 4), k), lerp(44, 50, k)); return { shake: T > m && T < m + 0.9 ? 0.8 : 0 }; }, { tin: 'fly', tout: 'zoom' });
// 34. N24 — золотой смотрит в глаза и шепчет
sh(N('N24'), SG[3].t, (t, d, T) => { base(T); const w = W('N24', 'шепчет'); GOLD.set({ mouth: T > w ? 0.25 + TK(T) * 0.2 : 0, nod: -0.05 }); glowOn(V(0, HM + 0.9, -1.4), 0.4, T); sunAt(V(0, HM, 0));
  look(lerpV(V(0, HM + 0.92, 1.9), V(0, HM + 0.88, 1.15), ease(t / d)), V(0, HM + 0.84, 0), 38); return { bloom: 0.45 }; }, { tin: 'zoom', tout: 'zoom' });
// 35. ПЕСЕНКА 4a — золотой поёт «Петрик-петрик, капусточка»
const S4b = SG[3].t + SG[3].d * 0.55;
sh(SG[3].t, S4b, (t, d, T) => { base(T); const b = beat(T); GOLD.set({ mouth: TK(T * 0.7) * 0.8, bob: Math.max(0, b) * 0.6, tilt: Math.sin(sk(T).ph * 0.5) * 0.12, earL: Math.max(0, b) * 0.3, earR: Math.max(0, -b) * 0.3 }); HALO.visible = true; HALO.position.set(0, HM + 2.05, 0); HALO.rotation.set(PI / 2 - 0.25, 0, T); HALO.scale.setScalar(0.55);
  notesAround(V(0, HM + 1.2, 0.3), T, 0.9, 1.2, 12, 0.3); glowOn(V(0, HM + 0.9, -1.4), 0.5, T); sunAt(V(0, HM, 0)); look(lerpV(V(0, HM + 1.05, 2.9), V(0, HM + 1.0, 2.4), ease(t / d)), V(0, HM + 0.95, 0), 40); return { bloom: 0.5 }; }, { tin: 'zoom', tout: 'fly' });
// 36. ПЕСЕНКА 4b — вся гора качается в такт
sh(S4b, N('N25'), (t, d, T) => { base(T); GOLD.set({ mouth: TK(T * 0.7) * 0.8 }); BOY.g.visible = true; BOY.g.position.set(0.9, HM + 0.05, 1.0); faceTo(BOY, 0, 0); BOY.set({ sack: 1, face: { eyes: 'bigwide', mouth: 'o' } }); glowOn(V(0, HM + 1, 0), 0.5, T); sunAt(V(0, HM - 4, 6));
  const a = lerp(0.5, -0.3, ease(t / d)); look(V(Math.sin(a) * 26, HM + 6, Math.cos(a) * 26), V(0, HM - 3, 0), 46); return { bloom: 0.4 }; }, { tin: 'fly', tout: 'whip' });
// 37. N25 — «Вниз не пускают»: лестница забита петриками
sh(N('N25'), N('N26'), (t, d, T) => { base(T); BOY.g.visible = true; BOY.g.position.set(0.45, sy(3.9), 3.9); faceTo(BOY, 0.45, 10); BOY.set({ sack: 1, armL: [0.5, 1.5, 1.3], armR: [0.5, 1.5, 1.3], face: { eyes: 'bigwide', mouth: 'o', brows: 'up' } }); GOLD.g.scale.setScalar(0.62); GOLD.g.position.set(0.45, sy(3.9) + 0.5, 4.2); sunAt(V(0, sy(6), 6));
  look(lerpV(V(-0.7, sy(3.9) + 2.7, 2.2), V(-0.6, sy(3.9) + 2.5, 2.6), ease(t / d)), V(-0.1, sy(8), 8), 48); return {}; }, { tin: 'whip', tout: 'whip' });
// 38. N26 — внизу дед с лопатой уже бежит
sh(N('N26'), N('N27'), (t, d, T) => { base(T); const z = lerp(21.5, 19.5, t / d); SBH = [z - 3, z + 0.6]; DED.g.visible = true; DED.g.position.set(0.0, sy(z) + 0.02, z); faceTo(DED, 0, z - 5); DED.set({ walk: T * 12, prop: 'shovel', armR: [0.6, 1.9, 0.6], armL: [0.4, 1.0, Math.sin(T * 12) * 0.8], lean: 0.3, bob: Math.abs(Math.sin(T * 12)) * 8, face: { eyes: 'big', mouth: 'grille', brows: 'angry', talk: TK(T) } }); DED.props.shovel.rotation.x = -0.6 + Math.sin(T * 12) * 0.2;
  SEG = 0.6; sunAt(V(0, sy(z), z)); look(V(2.8, sy(z) + 1.2, z - 1.3), V(0, sy(z) + 1.0, z - 0.55), 44); return {}; }, { tin: 'whip', tout: 'whip' });
// 39. N27 — «Скажешь “капуста” — золотой вырастет в два миллиарда»
sh(N('N27'), N('N28'), (t, d, T) => { base(T); const g = W('N27', 'вырастет'); const k = bk((T - g) / 0.6); GOLD.g.scale.setScalar(1.4 * lerp(1, 2.1, clamp(k, 0, 1.2))); GOLD.set({ blink: blinkAt(T), lid: 0.2 }); BOY.g.visible = true; BOY.g.position.set(1.4, HM + 0.05, 1.5); faceTo(BOY, 0, 0); BOY.set({ sack: 1, face: { eyes: 'bigwide', mouth: 'o', brows: 'up' }, nod: -0.2 * clamp(k) });
  glowOn(V(0, HM + 1.4, -1.2), 0.4 + clamp(k) * 0.4, T); sparks(V(0, HM + 1.5, 0), T, 2.2); sunAt(V(0, HM, 0)); look(V(1.5, HM + 1.6, 5.0), V(0.2, HM + 1.4 + clamp(k) * 0.7, 0), 52); return { bloom: 0.5, shake: T > g && T < g + 0.5 ? 0.5 : 0 }; }, { tin: 'whip', tout: 'fly' });
// 40. N28 — «Но вырастет и вся гора»
sh(N('N28'), N('N29'), (t, d, T) => { base(T); const g = W('N28', 'вырастет'); const k = bk((T - g) / 0.8); MT.scale.set(1 + 0.25 * clamp(k, 0, 1.2), 1 + 0.5 * clamp(k, 0, 1.2), 1 + 0.25 * clamp(k, 0, 1.2)); sunAt(V(0, 6, 10));
  look(lerpV(V(30, 10, 52), V(34, 13, 60), ease(t / d)), V(0, 10, 0), 46); return { shake: T > g && T < g + 0.9 ? 1.0 : 0 }; }, { tin: 'fly', tout: 'whip' });
// 41. N29 — «Или молча вниз, сквозь миллион петриков и деда»
sh(N('N29'), N('N30'), (t, d, T) => { base(T); SBCUT = 0; BOY.g.visible = true; BOY.g.position.set(0, sy(3.9), 3.9); faceTo(BOY, 0, 10); BOY.set({ sack: 1, armL: [0.5, 1.5, 1.3], armR: [0.5, 1.5, 1.3], face: { eyes: 'big', mouth: 'flat', brows: 'focus' } }); GOLD.g.scale.setScalar(0.62); GOLD.g.position.set(0, sy(3.9) + 0.5, 4.2);
  const z = 10.2; SBH = [z - 0.7, z + 0.5]; DED.g.visible = true; DED.g.position.set(0, sy(z) + 0.02, z); faceTo(DED, 0, 0); DED.set({ walk: T * 10, prop: 'shovel', armR: [0.6, 1.9, 0.6], lean: 0.3, face: { eyes: 'big', mouth: 'grille', brows: 'angry' } }); sunAt(V(0, sy(8), 8));
  const k = ease(t / d); SEG = 0.5; look(lerpV(V(3.6, sy(9) + 2.4, 15.2), V(3.1, sy(9) + 2.1, 14.4), k), V(-0.6, sy(8) + 0.4, 8), 50); return {}; }, { tin: 'whip', tout: 'whip' });
// 42. N30 — «Что выберешь?»: мальчик с золотым против деда
sh(N('N30'), TL.dur + 1, (t, d, T) => { base(T); SBCUT = 7.6; const zb = 4.6, zd = 6.4; BOY.g.visible = true; BOY.g.position.set(0, sy(zb), zb); faceTo(BOY, 0, 10); BOY.set({ sack: 1, armL: [0.5, 1.5, 1.3], armR: [0.5, 1.5, 1.3], face: { eyes: 'big', mouth: 'flat', brows: 'focus' } }); GOLD.g.scale.setScalar(0.62); GOLD.g.position.set(0, sy(zb) + 0.5, zb + 0.32); GOLD.set({ blink: blinkAt(T), lookX: 0.6 });
  DED.g.visible = true; DED.g.position.set(0, sy(zd) + 0.02, zd); faceTo(DED, 0, 0); DED.set({ prop: 'shovel', armR: [0.6, 1.9, 0.6], face: { eyes: 'squint', mouth: 'grin', brows: 'angry' } }); sunAt(V(0, sy(5.5), 5.5));
  const k = ease(t / 3.3); look(lerpV(V(7.2, sy(5.5) + 3.0, 5.5), V(6.5, sy(5.5) + 2.7, 5.5), k), V(0, (sy(4.6) + sy(6.4)) / 2 + 1.0, 5.5), 38); return {}; }, { tin: 'whip' });
crowdUpdate = window.__cu;
}
// ================= субтитры и пост =================
const WORDS = []; TL.lines.filter(l => l.end > l.start).forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] })));
SG.forEach(s => { for (let k = 0; k * 2 + 0.29 - s.off % 2 < s.d - 0.2; k++) { const b = s.t + 0.29 + k * 2 - (s.off % 2); [['ПЕТРИК', 0], ['ПЕТРИК', 0.5], ['КАПУСТОЧКА', 1.0]].forEach(([w, o]) => { if (b + o >= s.t && b + o < s.t + s.d - 0.1) WORDS.push({ w, t: b + o, song: 1 }); }); } }); WORDS.sort((a, b) => a.t - b.t); WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.7, w.t + (w.song ? 0.5 : 0.8)); });
const SUBY = 1330;
function card(y, n, a, b, k, col) { if (k <= 0) return; X.save(); X.globalAlpha = clamp(k * 1.5); X.translate(lerp(-700, 0, eo(k)), 0); X.shadowColor = 'rgba(0,0,0,0.35)'; X.shadowBlur = 24; X.shadowOffsetY = 8; X.fillStyle = '#FFFFFF'; rr(X, 60, y, 960, 210, 40); X.fill(); X.shadowColor = 'transparent'; X.lineWidth = 8; X.strokeStyle = col; X.stroke();
  X.fillStyle = col; X.beginPath(); X.arc(160, y + 105, 66, 0, 7); X.fill(); X.fillStyle = '#FFFFFF'; X.font = FONT(84); X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(n, 160, y + 110);
  X.textAlign = 'left'; X.fillStyle = '#16110d'; X.font = FONT(62); X.fillText(a, 252, y + 76); X.fillStyle = '#5A5A66'; X.font = FONT(40); X.fillText(b, 254, y + 150); X.restore(); }
function cards(T) { if (T < N('N27') - 0.1) return; card(170, '1', 'СКАЗАТЬ «КАПУСТА»', 'золотой ×2, но и гора растёт', io(T, N('N27') - 0.1, N('N27') + 0.35), '#F2A21C'); card(410, '2', 'МОЛЧА ВНИЗ', 'сквозь петриков и деда', io(T, N('N29') - 0.1, N('N29') + 0.35), '#2E8CF0');
  const k = io(T, N('N30') - 0.05, N('N30') + 0.3); if (k > 0) { X.save(); X.translate(540, 1560); const s = 0.6 + 0.4 * bk(k); X.scale(s, s); X.globalAlpha = clamp(k * 2); X.font = FONT(116); X.textAlign = 'center'; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = 22; X.strokeStyle = '#16110d'; X.strokeText('ЧТО ВЫБЕРЕШЬ?', 0, 0); X.fillStyle = '#FFD23A'; X.fillText('ЧТО ВЫБЕРЕШЬ?', 0, 0); X.restore(); } }
function subs(T) { const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return; const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const k = ease((T - w.t) / 0.08), s = lerp(1.18, 1, k); X.save(); X.translate(540, SUBY); X.scale(s, s); let fs = 84; X.font = `900 ${fs}px Subs`; while (X.measureText(txt).width > 900 && fs > 40) { fs -= 3; X.font = `900 ${fs}px Subs`; } X.textAlign = 'center'; X.textBaseline = 'middle';
  X.lineJoin = 'round'; X.lineWidth = 18; X.strokeStyle = '#000'; X.strokeText(txt, 0, 0); X.fillStyle = w.song ? '#FFD23A' : '#FFFFFF'; X.fillText(txt, 0, 0); X.restore(); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = 1080; TMP.height = 1920; const TX = TMP.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 80; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
const TR = 0.24; // длительность половины перехода
const RAX = V(1, 0, 0), UAX = V(0, 1, 0);
function camTrans(type, k, sgn) { // k: 0..1 сила; sgn: +1 уход, −1 приход
  if (!type || k <= 0) return; const q = k * k;
  if (type === 'whip') cam.rotateOnWorldAxis(UAX, -sgn * q * 0.9);
  else if (type === 'tilt' || type === 'fly') { const ax = RAX.clone().applyQuaternion(cam.quaternion); cam.rotateOnWorldAxis(ax, (type === 'fly' ? 1 : -1) * sgn * q * 0.8); if (type === 'fly') cam.position.add(V(0, 1, 0).multiplyScalar(sgn * q * 1.5)); }
  else if (type === 'zoom') { cam.fov = cam.fov * (sgn > 0 ? 1 - 0.55 * q : 1 - 0.4 * q); cam.updateProjectionMatrix(); }
}
function post2D(type, k, sgn) {
  if (!type || k <= 0.02) return; TX.clearRect(0, 0, 1080, 1920); TX.drawImage(out, 0, 0);
  if (type === 'whip' || type === 'tilt' || type === 'fly') { const hor = type === 'whip'; const n = 7, amp = k * 170; X.globalAlpha = 0.2; for (let i = 1; i <= n; i++) { const o = (i / n - 0.5) * amp * 2; X.drawImage(TMP, hor ? o : 0, hor ? 0 : o); } X.globalAlpha = 1; }
  else if (type === 'zoom') { const n = 6; X.globalAlpha = 0.22; for (let i = 1; i <= n; i++) { const z = 1 + i * 0.035 * k * 2; X.drawImage(TMP, 540 - 540 * z, 960 - 960 * z, 1080 * z, 1920 * z); } X.globalAlpha = 1; }
  else if (type === 'fade') { X.fillStyle = `rgba(0,0,0,${k * 0.9})`; X.fillRect(0, 0, 1080, 1920); }
}
window.frame = (T, q = 0.92) => {
  let i = SHOT.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = SHOT.length - 1; const s = SHOT[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  const o = s.f(t, d, T) || {};
  const kin = s.tin ? clamp(1 - t / TR) : 0, kout = s.tout ? clamp((t - (d - TR)) / TR) : 0;
  if (kout > 0) camTrans(s.tout, kout, 1); if (kin > 0) camTrans(s.tin, kin, -1);
  if (o.shake) { const a = o.shake * 0.03; cam.position.add(V(Math.sin(T * 91) * a, Math.sin(T * 77) * a, 0)); }
  SPRITES.forEach(c => c.face(cam)); crowdUpdate(T); renderer.render(sc, cam);
  if (o.punch > 0) { const z = 1 + o.punch * 0.08; X.drawImage(glc, -540 * (z - 1), -960 * (z - 1), 1080 * z, 1920 * z); } else X.drawImage(glc, 0, 0, 1080, 1920);
  X.save(); X.filter = 'saturate(1.22) contrast(1.05)'; X.drawImage(out, 0, 0); X.restore();
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.3; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.blur) { X.save(); X.globalAlpha = o.blur; X.drawImage(SM, 0, 0, 1080, 1920); X.restore(); }
  if (o.warm) { X.save(); X.globalCompositeOperation = 'soft-light'; X.globalAlpha = o.warm; X.fillStyle = '#FFB040'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.flash) { X.fillStyle = `rgba(255,248,220,${o.flash})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.flicker) { X.fillStyle = `rgba(200,230,255,${o.flicker * Math.abs(Math.sin(T * 13))})`; X.fillRect(0, 0, 1080, 1920); }
  if (kout > 0) post2D(s.tout, kout, 1); if (kin > 0) post2D(s.tin, kin, -1);
  // лёгкая дымка у горизонта и виньетка, как в референсе
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.05; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 640, 540, 960, 1400); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,10,20,0.32)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  cards(T);
  if (!window.NOSUB) subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = { sc }; window.CAM = cam;
window.SHOTS = SHOT.map(s => [s.a, s.b]); window.ready = true;
