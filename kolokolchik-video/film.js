// «Колокольчик на могиле» — 3D-декорации + плоские персонажи, как в оригинале. window.frame(t) → JPEG dataURL 1080×1920
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, box, cyl, outline, siding, shingles, planks, wallpaper, grassTex, snowTex, soilTex, clayTex, quiltTex, ringsTex, textTex, glowSprite, skyDome, bellPost, house, fence, pine, coffin, rockingChair, lantern, sprite, snow, INKC } from './world.js';
import { person, head, shovel, ol, dot, INK } from './chars.js';
const GW = 720, GH = 1280, PI = Math.PI;
const glc = document.getElementById('g'); glc.width = GW; glc.height = GH;
const out = document.getElementById('c'); out.width = 1080; out.height = 1920; const X = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3; renderer.outputColorSpace = THREE.SRGBColorSpace;
const TL = window.TIMELINE;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const io = (t, a, b) => ease((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const LS = id => TL.lines.find(l => l.id === id).start, LE = id => TL.lines.find(l => l.id === id).end;
const cam = new THREE.PerspectiveCamera(38, GW / GH, 0.05, 900);
function look(p, tgt, fov = 38, roll = 0, top = 0) { cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); if (top) cam.up.set(Math.sin(roll), 0, -Math.cos(roll)); else cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(tgt); }
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function sunLight(sc, col, int, pos, tgt = V(0, 0, 0), size = 12) { const s = new THREE.DirectionalLight(col, int); s.position.copy(pos); s.target.position.copy(tgt); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.02; const c = s.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = 120; sc.add(s, s.target); return s; }
function ground(sc, mat, size = 300) { const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat); g.rotation.x = -PI / 2; g.receiveShadow = true; sc.add(g); return g; }
const tex = (t, r) => { t.repeat.set(r[0], r[1]); return t; };
// ================= ЗАКАТНАЯ МОГИЛА =================
function buildSunsetGrave() {
  const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xD890B8, 25, 90);
  sc.add(skyDome([[0, '#6A4AC8'], [0.3, '#A07AF4'], [0.47, '#F0A8C8'], [0.5, '#FDC6A8'], [1, '#C8A040']]));
  sc.add(new THREE.HemisphereLight(0xC8A8F8, 0xC89A40, 1.4)); sunLight(sc, 0xFFC898, 2.6, V(-8, 6, -14), V(0, 0, 0), 10);
  const gm = toon(0xffffff, grassTex('#C8A23A', '#F0D070', [1, 1])); // земля вокруг ямы 1×2.4
  const pieces = [[0, -26, 60, 49.6, -0], [0, 26, 60, 49.6], [-15.25, 0, 29.5, 2.4], [15.25, 0, 29.5, 2.4]];
  for (const [x, z, w, d] of [[0, -26.2, 60, 50], [0, 26.2, 60, 50], [-15.5, 0, 30, 2.4], [15.5, 0, 30, 2.4]]) { const t = gm.map.clone(); t.needsUpdate = true; t.repeat.set(w / 3, d / 3); const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), toon(0xffffff, t)); p.rotation.x = -PI / 2; p.position.set(x, 0, z); p.receiveShadow = true; sc.add(p); }
  const cm = toon(0xffffff, clayTex([1, 1])); const D = 1.6;
  sc.add(box(1.0, 0.02, 2.4, cm, 0, -D, 0, 0)); for (const s of [-1, 1]) { const w1 = box(0.02, D, 2.4, cm, s * 0.5, -D / 2, 0, 0), w2 = box(1.0, D, 0.02, cm, 0, -D / 2, s * 1.2, 0); sc.add(w1, w2); }
  const cof = coffin({ len: 2.0 }); cof.scale.set(1.15, 0.8, 1.05); cof.position.set(0, -D + 0.02, 0); sc.add(cof);
  
  const pile = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, PI * 2, 0, PI / 2), toon(0xffffff, soilTex([2, 2]))); pile.scale.set(1.0, 0.5, 1.4); pile.position.set(-1.6, 0, 0.3); outline(pile, 0.02); pile.castShadow = true; sc.add(pile);
  const bp = bellPost({}); bp.g.position.set(0.85, 0, -1.4); bp.g.rotation.y = -0.2; sc.add(bp.g);
  const H = house({ w: 5, d: 5, h: 3.2, col: '#7FA89A', roof: '#4E6A62', wins: [[0, 0.55]], door: null }); H.g.position.set(-2, 0, -18); sc.add(H.g);
  const fn = fence(40, 1.0, 0x9A8478); fn.position.set(0, 0, -12); sc.add(fn);
  const well = cyl(0.5, 0.5, 0.7, toon(0x8A8078), 16, 0.015); well.position.set(4, 0.35, -9); sc.add(well); const wr = box(1.3, 0.06, 0.9, toon(0x5A3A2A), 4, 1.5, -9, 0.01); wr.rotation.z = 0.25; sc.add(wr); sc.add(box(0.06, 1.2, 0.06, toon(0x5A3A2A), 3.5, 0.9, -9), box(0.06, 1.2, 0.06, toon(0x5A3A2A), 4.5, 0.9, -9));
  for (let i = 0; i < 60; i++) { const p = pine(1.6 + (i % 4) * 0.4, 0x2A2A5A); p.position.set(-60 + i * 2.1, 0, -45 - (i * 7 % 5) * 2); sc.add(p); }
  const holtLie = sprite('HOLT', 1.6); holtLie.g.position.set(0.0, -D + 0.3, -0.85); holtLie.m.rotation.set(-PI / 2, 0, PI); holtLie.set({ lie: 1 }); sc.add(holtLie.g); holtLie.sh.visible = false;
  const holt = sprite('HOLT'), hat = sprite('HAT'); holt.g.position.set(1.3, 0, 1.6); hat.g.position.set(2.15, 0, 1.7); sc.add(holt.g, hat.g);
  return { sc, bp, holt, hat, holtLie };
}
// ================= НОЧНАЯ МОГИЛА / РАССВЕТ =================
function buildSnowGrave(dawn) {
  const sc = new THREE.Scene(); sc.fog = new THREE.Fog(dawn ? 0xF0C8D8 : 0x1C2A7A, 20, 80);
  sc.add(dawn ? skyDome([[0, '#8A6AC8'], [0.3, '#C890D8'], [0.45, '#F2A8C8'], [0.5, '#F8C8A8'], [1, '#F0D0D0']]) : skyDome([[0, '#020A3A'], [0.35, '#0A1E6A'], [0.5, '#2A4AA8'], [1, '#1A2A6A']], 300));
  sc.add(new THREE.HemisphereLight(dawn ? 0xF8C8E8 : 0x4A6AD8, dawn ? 0xE8C0C8 : 0x2A3A8A, dawn ? 1.6 : 1.1));
  sunLight(sc, dawn ? 0xFFC8B0 : 0x9AB0FF, dawn ? 2.2 : 1.4, dawn ? V(10, 5, -12) : V(-6, 10, 8), V(0, 0, 0), 10);
  ground(sc, toon(0xffffff, snowTex([40, 40], dawn ? '#FBE6E6' : '#C8D4F8')));
  const bp = bellPost({ snow: 1 }); sc.add(bp.g);
  if (!dawn) { const H = house({ w: 4.4, d: 4, h: 3, col: '#4C93D6', roof: '#2A4A8A', wins: [[0, 0.55]], lit: [false], snow: 1, door: null }); H.g.position.set(3.5, 0, -9); sc.add(H.g); const fn = fence(30, 0.9, 0xE8ECF8); fn.position.set(0, 0, -5); sc.add(fn);
    for (const [x, z] of [[1.5, -3], [-2, -3.6], [4, -2.6]]) { const st = box(0.45, 0.6, 0.15, toon(0x9AA0B8), x, 0.3, z, 0.012); sc.add(st); const tp = cyl(0.225, 0.225, 0.15, toon(0x9AA0B8), 16, 0.012); tp.rotation.x = PI / 2; tp.position.set(x, 0.6, z); sc.add(tp); }
    const sign = box(0.05, 1, 0.05, toon(0x8A7A70), 2.8, 0.5, -1.5); sc.add(sign); sc.add(box(0.5, 0.05, 0.3, toon(0xD8DCE8), 2.8, 1.0, -1.5));
    for (let i = 0; i < 30; i++) { const p = pine(1.8, 0x1A2A4A, 1); p.position.set(-40 + i * 3, 0, -25 - (i * 5 % 3) * 3); sc.add(p); } }
  else { const H = house({ w: 4.5, d: 4.5, h: 2.6, col: '#7FA89A', roof: '#4E6A62', wins: [[0, 0.5]], snow: 1, door: null }); H.g.position.set(-5.5, 0, -8); sc.add(H.g); const fn = fence(40, 0.9, 0xA88A7A); fn.position.set(0, 0, -5); sc.add(fn);
    for (let i = 0; i < 80; i++) { const p = pine(0.9, 0x6A5A7A, 1); p.position.set(-50 + i * 1.3, 2 + Math.sin(i * 0.4) * 1.2, -40 - (i * 7 % 5) * 2); sc.add(p); }
    const hill = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), toon(0xffffff, snowTex([10, 10], '#FBE6E6'))); hill.scale.set(2.5, 0.12, 1); hill.position.set(0, -1, -45); sc.add(hill);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10, 0, PI * 2, 0, PI / 2), toon(0xffffff, snowTex([2, 2], '#E8C4C4'))); mound.scale.set(0.6, 0.32, 0.85); mound.position.set(1.3, 0, 1.7); mound.castShadow = mound.receiveShadow = true; outline(mound, 0.015); sc.add(mound); }
  const wife = sprite('WIFE'); wife.g.position.set(1.9, 0, 0.9); sc.add(wife.g); wife.g.visible = dawn;
  const sn = snow(1400, 10); if (!dawn) sc.add(sn.pts);
  return { sc, bp, wife, sn };
}
// ================= ГОРОД НОЧЬЮ =================
function buildTown() {
  const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0x1C2A7A, 18, 90);
  sc.add(skyDome([[0, '#020A3A'], [0.4, '#0A1E6A'], [0.5, '#3A5AC0'], [1, '#1A2A6A']], 300));
  sc.add(new THREE.HemisphereLight(0x5A7AE8, 0x2A3A8A, 1.15)); sunLight(sc, 0x9AB0FF, 1.0, V(-10, 14, 10), V(0, 0, -10), 25);
  ground(sc, toon(0xffffff, snowTex([60, 60], '#C8D4F8')));
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5, 120), toon(0xffffff, snowTex([3, 60], '#B0C0F0'))); road.rotation.x = -PI / 2; road.position.set(0, 0.01, -40); sc.add(road);
  const cols = ['#3A6AB0', '#C8A040', '#C84A3A', '#3A8A6A', '#7A5AA0', '#4C93D6', '#D88A3A', '#2E7A7A'];
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const H = house({ w: 4.2, d: 4, h: 2.8, col: cols[(i * 3 + (s > 0 ? 1 : 0)) % 8], roof: '#3A2E4A', lit: [(i + s) % 3 !== 0, true], snow: 1, door: 0, porch: 1 }); H.g.position.set(s * 6.2, 0, -i * 6); H.g.rotation.y = -s * PI / 2; sc.add(H.g); }
  const ch = house({ w: 5, d: 5, h: 3.6, col: '#E8E0D8', roof: '#3A2E4A', lit: [true, true], snow: 1, door: 0 }); ch.g.position.set(0, 0, -58); sc.add(ch.g);
  for (let i = 0; i < 40; i++) { const p = pine(2 + (i % 3), 0x1F3A4A, 1); p.position.set(-40 + i * 2, (i % 4) * 0.8, -70 - (i * 7 % 5) * 3); sc.add(p); }
  const hill = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), toon(0xffffff, snowTex([10, 10], '#C8D4F8'))); hill.scale.set(2, 0.25, 1); hill.position.set(0, -2, -85); sc.add(hill);
  // дом доктора: светлая стена с окнами (сцена 10) — отдельный участок справа
  const dh = house({ w: 7, d: 4, h: 3.2, col: '#E8D8B0', roof: '#5A3A3A', wins: [[-0.3, 0.55], [0.3, 0.55]], lit: [true, true], snow: 1, door: 0 }); dh.g.position.set(30, 0, -4); sc.add(dh.g);
  const lan = []; for (const [x, z] of [[28.6, 0.4], [31.4, 0.2], [30.4, 1.4], [29.2, 1.6]]) { const l = lantern(); l.position.set(x, 0, z); sc.add(l); lan.push(l); }
  // дом Холтов: тёмно-фиолетовый
  const wh = house({ w: 6.5, d: 5, h: 4.2, col: '#3A2E6A', roof: '#24203A', wins: [[-0.27, 0.72], [0.27, 0.72], [-0.27, 0.28], [0.27, 0.28]], lit: [], snow: 1, door: 0, porch: 1, trim: 0xC8C8E0 }); wh.g.position.set(-30, 0, -4); sc.add(wh.g);
  const note = box(0.3, 0.38, 0.01, toon(0xF2EAD8), -30, 1.0, -1.45, 0.005); sc.add(note);
  const porchW = sprite('PORCH'), doc = sprite('DOC'), yel = sprite('YEL'), must = sprite('MUST'), sled = new THREE.Group();
  sled.add(box(0.7, 0.06, 1.6, toon(0x8A5A3A), 0, 0.15, 0, 0.012)); for (const s of [-1, 1]) sled.add(box(0.04, 0.04, 1.8, toon(0x3a2a20), s * 0.3, 0.03, 0.05, 0.006)); sc.add(sled);
  const docLie = sprite('DOC', 1.3); docLie.m.rotation.set(-PI / 2 - 0.55, 0, PI); docLie.set({ lie: 1 }); sled.add(docLie.g); docLie.g.position.set(0, 0.2, -0.65); docLie.sh.visible = false;
  sc.add(porchW.g, doc.g, yel.g, must.g);
  const sn = snow(1600, 12); sc.add(sn.pts);
  return { sc, porchW, doc, yel, must, sled, docLie, sn, lan };
}
// ================= КРЫЛЬЦО =================
function buildPorch() {
  const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0x1C2A7A, 12, 60);
  sc.add(skyDome([[0, '#020A3A'], [0.45, '#0A1E6A'], [0.5, '#3A5AC0'], [1, '#1A2A6A']], 200));
  sc.add(new THREE.HemisphereLight(0x6A80E0, 0x5A3A2A, 1.0)); sunLight(sc, 0x9AB0FF, 0.6, V(6, 10, 8), V(0, 0, 0), 8);
  ground(sc, toon(0xffffff, snowTex([30, 30], '#C8D4F8'))).position.y = -0.5;
  const fl = box(3.2, 0.12, 6, toon(0xffffff, planks('#8A5A3A', [6, 1])), 0, -0.06, 0, 0.01); fl.material.map.rotation = PI / 2; sc.add(fl);
  const wall = box(0.12, 3, 6, toon(0xffffff, siding('#2E7A7A', [5, 3])), -1.6, 1.5, 0, 0.012); sc.add(wall);
  sc.add(box(3.4, 0.1, 6.2, toon(0x4A6A9A), 0, 2.4, 0, 0.012));
  for (const z of [-2.8, -0.5, 1.8]) sc.add(box(0.12, 2.4, 0.12, toon(0xF2EEE6), 1.5, 1.2, z, 0.008));
  const rail = new THREE.Group(); rail.add(box(0.06, 0.06, 6, toon(0xF2EEE6), 1.5, 0.75, 0, 0.006)); for (let z = -2.9; z < 3; z += 0.18) rail.add(box(0.04, 0.7, 0.04, toon(0xF2EEE6), 1.5, 0.38, z, 0)); sc.add(rail);
  for (const z of [-1.8, 0.8]) { const l = lantern(); l.position.set(-1.45, 1.7, z); sc.add(l); const pl = new THREE.PointLight(0xFFA860, 4, 6, 1.5); pl.position.set(-1.2, 1.8, z); sc.add(pl); }
  const rug = box(1.2, 0.01, 0.8, toon(0xA83A2A), 0, 0.005, 1.6, 0); sc.add(rug);
  for (let i = 0; i < 5; i++) { const H = house({ w: 4, d: 4, h: 2.8, col: ['#C84A3A', '#C8A040', '#3A6AB0', '#3A8A6A', '#7A5AA0'][i], roof: '#3A2E4A', lit: [true, i % 2 === 0], snow: 1, door: 0 }); H.g.position.set(10, -0.5, -10 + i * 5.5); H.g.rotation.y = -PI / 2; sc.add(H.g); }
  const must = sprite('MUST'), pw = sprite('PORCH'), kid = sprite('KID'); must.g.position.set(-0.3, 0, 1.2); pw.g.position.set(0.55, 0, 1.0); kid.g.position.set(0.3, 0, -1.6); sc.add(must.g, pw.g, kid.g);
  const sn = snow(1200, 10); sc.add(sn.pts);
  return { sc, must, pw, kid, sn };
}
// ================= МАНСАРДА =================
function buildAttic() {
  const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0x9A80C8, 0x4A2A1A, 1.0));
  const wm = toon(0xffffff, planks('#8C6A55', [4, 2], 10));
  sc.add(box(5, 0.1, 5, toon(0xffffff, planks('#8A5636', [4, 1])), 0, 0, 0, 0)); sc.add(box(5, 3, 0.1, wm, 0, 1.5, -2.5, 0));
  for (const s of [-1, 1]) { const r = box(0.1, 3.6, 5, wm, s * 1.25, 2.4, 0, 0.01); r.rotation.z = s * 0.75; sc.add(r); }
  const pic = box(0.35, 0.4, 0.04, toon(0xC8A878), -0.9, 1.9, -2.42, 0.01); sc.add(pic); sc.add(box(0.2, 0.25, 0.01, toon(0x4A3A3A), -0.9, 1.9, -2.39, 0));
  const win = box(0.6, 0.6, 0.05, new THREE.MeshBasicMaterial({ color: 0x3A5AC0, toneMapped: false }), 0.9, 2.0, -2.43, 0.02); sc.add(win);
  // кровать
  const bm = toon(0x6A3A2A); sc.add(box(1.4, 0.4, 2.0, bm, 0.4, 0.2, -1.2, 0.012)); sc.add(box(1.5, 1.1, 0.08, bm, 0.4, 0.55, -2.25, 0.012)); for (const s of [-1, 1]) { const p = cyl(0.05, 0.05, 1.3, bm, 8, 0.008); p.position.set(0.4 + s * 0.72, 0.65, -2.25); sc.add(p); }
  const quilt = box(1.45, 0.25, 1.5, toon(0xffffff, quiltTex()), 0.4, 0.5, -0.85, 0.012); sc.add(quilt); sc.add(box(1.1, 0.15, 0.45, toon(0xF2EEE6), 0.4, 0.5, -1.95, 0.01));
  const ns = box(0.55, 0.6, 0.45, toon(0x4A2A20), -0.75, 0.3, -1.6, 0.012); sc.add(ns); const cand = cyl(0.035, 0.035, 0.2, toon(0xF2EAD8), 10, 0.006); cand.position.set(-0.85, 0.7, -1.6); sc.add(cand);
  const flame = glowSprite(0xFFB060, 0.9); flame.position.set(-0.85, 0.85, -1.6); sc.add(flame); const fl2 = glowSprite(0xFFE0A0, 0.12); fl2.position.copy(flame.position); sc.add(fl2);
  const cl = new THREE.PointLight(0xFFA050, 6, 7, 1.4); cl.position.set(-0.85, 0.95, -1.45); cl.castShadow = true; sc.add(cl);
  const gl = cyl(0.04, 0.04, 0.12, new THREE.MeshStandardMaterial({ color: 0xC8E0FF, transparent: true, opacity: 0.6 }), 10, 0.005); gl.position.set(-0.6, 0.66, -1.55); sc.add(gl);
  const neigh = sprite('NEIGH'); neigh.g.position.set(0.4, 0.15, -1.75); sc.add(neigh.g); neigh.sh.visible = false;
  return { sc, neigh, cl, flame };
}
// ================= КОМНАТА (ночь / день) =================
function buildRoom(day) {
  const sc = new THREE.Scene();
  const wp = wallpaper(day ? '#CFE6D8' : '#54346F', day ? '#E890A8' : '#C87898', [6, 3]); const wm = toon(0xffffff, wp);
  sc.add(box(7, 0.1, 6, toon(0xffffff, planks(day ? '#B8865A' : '#5A3A3A', [6, 1], 12)), 0, -0.05, 0, 0));
  sc.add(box(7, 3.2, 0.1, wm, 0, 1.6, -3, 0)); sc.add(box(0.1, 3.2, 6, wm, -3.5, 1.6, 0, 0)); sc.add(box(0.1, 3.2, 6, wm, 3.5, 1.6, 0, 0));
  sc.add(box(7, 0.25, 0.06, toon(day ? 0x8A5A3A : 0x3A1A2A), 0, 0.12, -2.93, 0));
  // окно на задней стене
  const outT = canvasTex(512, 640, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); if (day) { g.addColorStop(0, '#5AA8F0'); g.addColorStop(0.6, '#CFEAF8'); } else { g.addColorStop(0, '#1A2A8A'); g.addColorStop(0.6, '#7A90E0'); } x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = day ? '#5FB840' : '#D8E4FF'; x.fillRect(0, h * 0.68, w, h); for (let i = 0; i < 6; i++) { x.fillStyle = day ? '#2A7A3A' : '#2A4A6A'; const px = 30 + i * 90, py = h * 0.7; x.beginPath(); x.moveTo(px - 30, py); x.lineTo(px, py - 110); x.lineTo(px + 30, py); x.fill(); if (!day) { x.fillStyle = '#EAF0FF'; x.beginPath(); x.moveTo(px - 12, py - 60); x.lineTo(px, py - 110); x.lineTo(px + 12, py - 60); x.fill(); } } if (day) { x.fillStyle = '#fff'; [[120, 120], [380, 80]].forEach(([a, b]) => { for (const o of [0, 40, 80]) { x.beginPath(); x.arc(a + o, b + (o === 40 ? -16 : 0), 36, 0, 7); x.fill(); } }); } });
  const wnd = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: outT, toneMapped: false })); wnd.position.set(-0.6, 1.75, -2.94); sc.add(wnd);
  const fr = toon(day ? 0x5A5A6A : 0x4A3A6A); for (const [w, h, x, y] of [[1.7, 0.12, -0.6, 2.76], [1.7, 0.12, -0.6, 0.74], [0.12, 2.1, -1.4, 1.75], [0.12, 2.1, 0.2, 1.75], [0.05, 1.9, -0.6, 1.75], [1.5, 0.05, -0.6, 1.75]]) sc.add(box(w, h, 0.12, fr, x, y, -2.9, 0.008));
  for (const s of [-1, 1]) { const cu = box(0.35, 2.1, 0.03, new THREE.MeshStandardMaterial({ color: 0xF0F0FF, transparent: true, opacity: 0.75 }), -0.6 + s * 0.85, 1.7, -2.85, 0); sc.add(cu); }
  // дверь справа на задней стене
  sc.add(box(1.0, 2.2, 0.08, toon(0x2A1A22), 1.9, 1.1, -2.92, 0.012)); sc.add(box(0.55, 0.45, 0.02, new THREE.MeshBasicMaterial({ color: day ? 0xCFEAF8 : 0x3A4AA0, toneMapped: false }), 1.9, 1.7, -2.86, 0.008));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), toon(0xC8A040)); knob.position.set(2.25, 1.05, -2.85); sc.add(knob);
  // вешалка
  sc.add(box(0.06, 1.8, 0.06, toon(0x3A2A20), 2.85, 0.9, -2.7, 0.008)); sc.add(box(0.4, 0.9, 0.2, toon(0x141018), 2.85, 1.25, -2.6, 0.01)); const ht = cyl(0.18, 0.2, 0.18, toon(0x141018), 12, 0.01); ht.position.set(2.85, 1.85, -2.6); sc.add(ht);
  // лопата у двери
  const sv = new THREE.Group(); sv.add(cyl(0.025, 0.025, 1.4, toon(0xC89A4A), 8, 0.008)); const bl = box(0.26, 0.32, 0.02, new THREE.MeshStandardMaterial({ color: 0xA9ADB8, metalness: 0.7, roughness: 0.35 }), 0, -0.82, 0, 0.008); sv.add(bl); sv.position.set(1.25, 0.95, -2.75); sv.rotation.z = -0.12; sc.add(sv);
  // колокольчик и записка у двери
  const nt = textTex((x, w, h) => { x.fillStyle = '#F4EDE0'; x.fillRect(0, 0, w, h); x.fillStyle = '#1A1418'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(70 + i * 70, 170, 24, 0, 7); x.fill(); } x.fillRect(280, 158, 160, 26); x.fillStyle = '#C8302A'; x.font = '120px serif'; x.fillText('♥', 200, 420); }, 512, 512);
  const note = box(0.3, 0.3, 0.01, toon(0xffffff, nt), 0.95, 1.4, -2.93, 0.004); sc.add(note);
  const wb = new THREE.Group(); const prof = []; for (let i = 0; i <= 10; i++) { const k = i / 10; prof.push(new THREE.Vector2(0.015 + 0.06 * Math.pow(k, 1.5), -k * 0.13)); } prof.reverse();
  const wbell = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), toon(0xE8A838, null, { emissive: 0x3A2000 })); const wbo = new THREE.Mesh(wbell.geometry, new THREE.MeshBasicMaterial({ color: INKC, side: THREE.BackSide })); wbo.scale.setScalar(1.08); wbell.add(wbo); wb.add(wbell); wb.position.set(0.95, 1.95, -2.88); sc.add(wb);
  // ковёр, кресло, столик
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), toon(0xffffff, ringsTex(day ? ['#C8302A', '#E8A030', '#F0E040', '#4FB040', '#3A8AD0', '#8A4AC0', '#F2F2F2', '#E87AA0'] : ['#2A3A8A', '#8A3A6A', '#3A7A8A', '#8A6A3A', '#5A3A8A', '#3A3A7A']))); rug.rotation.x = -PI / 2; rug.position.set(0, 0.006, 0.2); rug.scale.y = 0.75; rug.receiveShadow = true; sc.add(rug);
  const chair = rockingChair(); chair.position.set(-0.3, 0, 0.3); chair.rotation.y = 0.5; sc.add(chair);
  const tb = new THREE.Group(); const tt = cyl(0.35, 0.35, 0.04, toon(0x5A3424), 20, 0.008); tt.position.y = 0.65; tb.add(tt); const tl = cyl(0.04, 0.05, 0.65, toon(0x4A2A1E), 8, 0.006); tl.position.y = 0.33; tb.add(tl);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), toon(day ? 0xF2F2F2 : 0x2A4A8A)); pot.position.set(0.1, 0.75, 0); outline(pot, 0.008); tb.add(pot); const cup = cyl(0.04, 0.03, 0.06, toon(0xF2F2FF), 10, 0.005); cup.position.set(-0.12, 0.7, 0.1); tb.add(cup); tb.position.set(-1.2, 0, 0.0); sc.add(tb);
  // свет
  if (day) { sc.add(new THREE.HemisphereLight(0xF8FFF8, 0xC89A6A, 1.6)); sunLight(sc, 0xFFF4E0, 2.2, V(-3, 6, 6), V(0, 0, 0), 6); }
  else { sc.add(new THREE.HemisphereLight(0x7A6AD8, 0x3A2A3A, 1.05)); const stove = new THREE.PointLight(0xFF7A30, 5, 6, 1.5); stove.position.set(-2.8, 0.6, -1.5); sc.add(stove); const moon = sunLight(sc, 0xA8B8FF, 1.9, V(-0.6, 3.5, -8), V(0.4, 0, 1.5), 6); const warm = new THREE.PointLight(0xFF9A50, 1.5, 5, 1.6); warm.position.set(-1.8, 1.0, 1.0); sc.add(warm); }
  // луч из окна (аддитивная плоскость)
  const beamM = new THREE.MeshBasicMaterial({ color: day ? 0xFFF4D0 : 0xA8C0FF, transparent: true, opacity: day ? 0.08 : 0.13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 4.5), beamM); beam.position.set(-0.4, 1.2, -0.8); beam.rotation.set(-1.0, 0, 0.1); sc.add(beam);
  const wife = sprite('WIFE'); wife.g.position.set(-0.3, 0.38, 0.35); sc.add(wife.g); wife.sh.visible = false;
  let cof = null, holt = null; if (day) { cof = coffin({ len: 2.0 }); cof.rotation.y = PI / 2; cof.position.set(0.2, 0.75, -0.6); sc.add(cof); for (const s of [-1, 1]) { for (const z of [-0.25, 0.25]) { const l = box(0.06, 0.9, 0.06, toon(0x5A3A22), 0.2 + s * 0.7, 0.4, -0.6 + z, 0.006); l.rotation.x = z > 0 ? 0.3 : -0.3; sc.add(l); } } holt = sprite('HOLT'); holt.g.position.set(0.25, 0.55, -0.6); sc.add(holt.g); holt.sh.visible = false; chair.visible = false; wife.g.visible = false; }
  return { sc, wife, chair, wb, holt, beam };
}
// ================= САД ДНЁМ =================
function buildGarden() {
  const sc = new THREE.Scene(); sc.fog = new THREE.Fog(0xCFEAF8, 30, 120);
  const sky = canvasTex(512, 1024, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2A7AE0'); g.addColorStop(0.5, '#BFE4FA'); g.addColorStop(1, '#BFE4FA'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; for (let i = 0; i < 14; i++) { const cx = (i * 97) % 512, cy = 200 + (i * 53) % 240; for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + k * 14 - 28, cy - (k % 2) * 10, 16 + (k % 3) * 6, 0, 7); x.fill(); } } });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false })); sc.add(dome);
  sc.add(new THREE.HemisphereLight(0xD8F0FF, 0x6AB040, 1.5)); sunLight(sc, 0xFFF4E0, 2.8, V(6, 10, 6), V(0, 0, -2), 14);
  ground(sc, toon(0xffffff, grassTex('#4FB83A', '#9AE870', [60, 60])));
  const H = house({ w: 5.5, d: 5, h: 4.4, col: '#7A3E8A', roof: '#4A2A5A', wins: [[-0.25, 0.7], [0.25, 0.7], [0.25, 0.25]], door: -0.25, porch: 1, trim: 0xF2EEE6 }); H.g.position.set(1.5, 0, -7); sc.add(H.g);
  const f1 = fence(14, 0.9); f1.position.set(-7, 0, -3.6); sc.add(f1); const f2 = fence(10, 0.9); f2.rotation.y = PI / 2; f2.position.set(-2.4, 0, 1); sc.add(f2);
  // грядка
  const bed = new THREE.Group(); bed.add(box(1.6, 0.3, 5, toon(0x8A5A3A, planks('#8A5A3A', [1, 3])), 0, 0.15, 0, 0.012)); const top = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 4.85), toon(0xffffff, soilTex([1, 3]))); top.rotation.x = -PI / 2; top.position.y = 0.301; bed.add(top);
  for (let i = 0; i < 8; i++) { const cb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), toon(0x7AC860)); cb.scale.y = 0.7; cb.position.set((i % 2 ? 0.4 : -0.4), 0.36, -2.1 + i * 0.6); outline(cb, 0.012); cb.castShadow = true; bed.add(cb); }
  bed.position.set(-0.6, 0, 0); sc.add(bed);
  const sign = new THREE.Group(); sign.add(box(0.08, 1.8, 0.08, toon(0x8A5A3A), 0, 0.9, 0, 0.008)); const st = textTex((x, w, h) => { x.fillStyle = '#C8A060'; x.fillRect(0, 0, w, h); x.fillStyle = '#1A1418'; x.font = 'bold 150px Georgia'; x.textAlign = 'center'; x.fillText('WEST', w / 2, h * 0.72); }, 512, 200); sign.add(box(0.9, 0.32, 0.04, toon(0xffffff, st), 0.35, 1.55, 0, 0.01)); sign.position.set(-2.0, 0, -2.6); sc.add(sign);
  // дорожка и соседние дома, деревья, подсолнухи
  for (let i = 0; i < 30; i++) { const d = cyl(0.3, 0.3, 0.02, toon(0xD8C8A8), 10, 0.006); d.position.set(3.2 + Math.sin(i * 0.3) * 1.5, 0.01, 4 - i * 1.0); sc.add(d); }
  const H2 = house({ w: 4, d: 4, h: 3, col: '#C8A040', roof: '#6A4A2A', door: 0 }); H2.g.position.set(12, 0, -16); sc.add(H2.g);
  for (let i = 0; i < 24; i++) { const p = pine(2.2 + (i % 3) * 0.6, 0x2A7A3A); p.position.set(-30 + i * 2.6, 0, -24 - (i * 7 % 4) * 2); sc.add(p); }
  for (let i = 0; i < 4; i++) { const sf = new THREE.Group(); sf.add(cyl(0.02, 0.02, 1.6, toon(0x3A7A2A), 6, 0)); const fh = cyl(0.16, 0.16, 0.04, toon(0xF0C020), 14, 0.008); fh.rotation.x = PI / 2; fh.position.y = 0.8; sf.add(fh); const fc = cyl(0.07, 0.07, 0.05, toon(0x5A3A1A), 10, 0); fc.rotation.x = PI / 2; fc.position.y = 0.8; sf.add(fc); sf.position.set(5.5 + i * 0.35, 0.8, -1 + (i % 2) * 0.3); sc.add(sf); }
  const holt = sprite('HOLT'), wife = sprite('WIFE'); sc.add(holt.g, wife.g); holt.sh.visible = false;
  const creds = []; const HATS = ['top', 'bowler', 'bonnet', 'cap', 'bowler', 'top', 'cap', 'bonnet'], COATS = ['#5A5A6A', '#8A5A3A', '#E8A0B8', '#B9A6D8', '#3A3A48', '#7A8A5A', '#A04A3A', '#4A6A9A'];
  for (let i = 0; i < 14; i++) { const s = sprite('CRED'); s.P = { hat: HATS[i % 8], hatC: i % 2 ? '#2B2B30' : '#6A4A2E', coat: COATS[(i * 3) % 8], apron: i % 5 === 2, face: { eyes: i % 3 ? 'half' : 'dot', mouth: 'frown', brow: -0.7 }, armR: [1.3, 0.3], paper: 1 }; s.g.position.set(3.2 + Math.sin(i * 0.9 * 0.3) * 1.5 + (i % 2) * 0.2, 0, 2 - i * 0.9); sc.add(s.g); creds.push(s); }
  return { sc, holt, wife, creds, bed };
}
const SETS = { sun: buildSunsetGrave(), night: buildSnowGrave(false), dawn: buildSnowGrave(true), town: buildTown(), porch: buildPorch(), attic: buildAttic(), room: buildRoom(false), parlor: buildRoom(true), garden: buildGarden() };
// ================= 2D-планы (разрез земли, свидетельство) =================
const C2 = document.createElement('canvas'); C2.width = GW; C2.height = GH; const Y = C2.getContext('2d');
function g2(y0, y1, stops) { const g = Y.createLinearGradient(0, y0, 0, y1); stops.forEach(([k, c]) => g.addColorStop(k, c)); return g; }
function rect2(a, b, w, h, f, lw = 3.5) { Y.fillStyle = f; Y.fillRect(a, b, w, h); if (lw) { ol(Y, lw); Y.strokeRect(a, b, w, h); } }
function post2(bx, by, s, sw = 0) { Y.save(); Y.translate(bx, by); Y.scale(s, s); rect2(-14, -330, 28, 330, '#8A5A3A'); Y.fillStyle = '#5A3626'; Y.fillRect(4, -330, 10, 330); rect2(-14, -300, 120, 20, '#8A5A3A', 3);
  Y.beginPath(); Y.moveTo(-50, -330); Y.lineTo(40, -385); Y.lineTo(150, -340); Y.lineTo(150, -326); Y.lineTo(40, -371); Y.lineTo(-50, -316); Y.closePath(); Y.fillStyle = '#7A4E3A'; Y.fill(); ol(Y, 3); Y.stroke();
  Y.save(); Y.translate(80, -280); Y.rotate(sw); const g = Y.createLinearGradient(-36, 0, 36, 0); g.addColorStop(0, '#8C5A18'); g.addColorStop(0.35, '#F7D57A'); g.addColorStop(1, '#8C5A18'); Y.beginPath(); Y.moveTo(-10, 0); Y.lineTo(10, 0); Y.bezierCurveTo(26, 4, 24, 40, 30, 58); Y.quadraticCurveTo(40, 66, 44, 72); Y.lineTo(-44, 72); Y.quadraticCurveTo(-40, 66, -30, 58); Y.bezierCurveTo(-24, 40, -26, 4, -10, 0); Y.fillStyle = g; Y.fill(); ol(Y, 3.5); Y.stroke(); Y.restore(); Y.restore(); }
function rope2(pts, w = 4) { Y.save(); ol(Y, w); Y.setLineDash([6, 6]); Y.beginPath(); Y.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) Y.lineTo(p[0], p[1]); Y.strokeStyle = '#D8333A'; Y.stroke(); Y.lineDashOffset = 6; Y.strokeStyle = '#F4EDE8'; Y.stroke(); Y.restore(); }
function xsec(t, d) {
  Y.save(); const k = ease(t / d); Y.translate(360, 640); Y.scale(lerp(1.0, 1.1, k), lerp(1.0, 1.1, k)); Y.translate(-360, -640 + lerp(60, -60, k));
  Y.fillStyle = '#173A3E'; Y.fillRect(-100, -300, 920, 1900);
  Y.save(); Y.beginPath(); Y.rect(30, -150, 660, 600); Y.clip(); Y.fillStyle = g2(-150, 450, [[0, '#3A3A9A'], [0.6, '#C890C8'], [1, '#F6B49A']]); Y.fillRect(30, -150, 660, 600);
  const peek = io(t, 0.5, 1.3); person(Y, 'NEIGH', 470, 600 + (1 - peek) * 220, 1.7, { face: { eyes: 'wide', mouth: 'o', brow: 0.6 }, noShadow: 1, armL: [2.6, 0.2], armR: [2.6, 0.2] }); Y.restore();
  rect2(20, -160, 680, 20, '#2A5A5E', 4); rect2(20, 440, 680, 20, '#2A5A5E', 4); ol(Y, 6); Y.strokeRect(30, -150, 660, 600);
  for (const [px, s] of [[80, 0.5], [620, 0.5], [190, 0.4], [520, 0.4]]) post2(px, 520, s, Math.sin(t * 3 + px) * 0.05);
  Y.fillStyle = '#5FA040'; Y.fillRect(-100, 495, 920, 35); Y.fillStyle = '#4A8A30'; for (let i = 0; i < 90; i++) Y.fillRect(i * 9 - 100, 488 + (i * 7 % 5), 3, 10);
  Y.fillStyle = '#5A3420'; Y.fillRect(-100, 530, 920, 140); Y.fillStyle = '#D9702A'; Y.fillRect(-100, 670, 920, 220); Y.fillStyle = '#5A6A9A'; Y.fillRect(-100, 890, 920, 600);
  ol(Y, 3); [530, 670, 890].forEach(y => { Y.beginPath(); Y.moveTo(-100, y); Y.lineTo(820, y); Y.stroke(); });
  for (let i = 0; i < 70; i++) { Y.fillStyle = i % 2 ? '#F0C8A0' : '#B0B0B8'; Y.beginPath(); Y.arc((i * 137) % 720, 690 + (i * 61) % 190, 3 + i % 4, 0, 7); Y.fill(); }
  ol(Y, 4); Y.strokeStyle = '#E890A8'; Y.beginPath(); Y.moveTo(160, 590); Y.bezierCurveTo(175, 575 + Math.sin(t * 4) * 6, 190, 600, 205, 585); Y.stroke();
  post2(340, 520, 1.0, Math.sin(t * 3) * 0.04); rect2(352, 520, 12, 320, '#C89A30', 2.5);
  rect2(140, 830, 460, 180, '#E8C88A', 4); rect2(156, 846, 428, 148, '#F4E2BC', 2);
  Y.save(); Y.translate(240, 925); Y.rotate(-PI / 2); head(Y, 'HOLT', 0, 0, { face: { eyes: 'closed', mouth: 'smirk' } }); Y.restore();
  Y.beginPath(); Y.moveTo(290, 885); Y.lineTo(560, 890); Y.lineTo(570, 960); Y.lineTo(290, 965); Y.closePath(); Y.fillStyle = '#1F1923'; Y.fill(); ol(Y, 3); Y.stroke(); rope2([[358, 840], [360, 915]], 4); dot(Y, 360, 918, 7);
  Y.restore();
}
function certificate(t, d) {
  Y.save(); const k = ease(t / d); Y.translate(360, 700); Y.scale(lerp(1, 1.08, k), lerp(1, 1.08, k)); Y.translate(-360, -700);
  const bg = Y.createRadialGradient(360, 500, 50, 360, 600, 900); bg.addColorStop(0, '#F4EAD8'); bg.addColorStop(1, '#A88A6A'); Y.fillStyle = bg; Y.fillRect(-100, -100, 920, 1500);
  person(Y, 'HOLT', 360, 1520, 3.4, { face: { eyes: 'closed', mouth: 'grin', brow: 0.4, blush: 1 }, armL: [2.0, 0.6], armR: [2.0, 0.6], noShadow: 1 });
  Y.save(); Y.translate(360, 1110); Y.rotate(-0.02); rect2(-170, -210, 340, 400, '#B58A55', 5); rect2(-150, -190, 300, 360, '#F3E6C8', 2); rect2(-40, -240, 80, 36, '#D9A53A', 3);
  Y.fillStyle = INK; Y.textAlign = 'center'; Y.font = '700 30px Georgia, serif'; Y.fillText('CERTIFICATE', 0, -130); Y.font = '22px Georgia, serif'; Y.fillText('OF DEATH', 0, -100); Y.fillRect(-110, -86, 220, 2);
  Y.font = '700 34px Georgia, serif'; Y.fillText('S. Holt', 0, -30); Y.font = '22px Georgia, serif'; Y.fillText('Oct. 21, 1894', 0, 20); Y.font = 'italic 32px Georgia, serif'; Y.fillText('A. Hale', 0, 80); Y.fillRect(-90, 90, 180, 1.5); Y.font = '14px Georgia, serif'; Y.fillText('A. Hale, M.D. Coroner', 0, 110);
  Y.fillStyle = 'rgba(200,70,60,0.55)'; Y.beginPath(); Y.arc(110, 135, 24, 0, 7); Y.fill(); Y.restore(); Y.restore();
}
// ================= ПЛАНЫ =================
const SHOT = [];
const sh = (a, b, f) => SHOT.push({ a, b, f });
const tk = T => Math.abs(Math.sin(T * 17)); // «говорит»
// 01 рукопожатие у могилы
sh(0, () => LS('N1') + 0.95, (t, d, T) => { const S = SETS.sun; look(lerpV(V(2.5, 1.0, 5.4), V(2.4, 1.0, 4.8), t / d), V(1.4, 0.72, 0.6), 40);
  const shk = Math.sin(T * 16) * 0.05; S.holt.set({ face: { eyes: 'half', mouth: 'grin', brow: 0.4, blush: 1 }, armR: [1.3, 0.05 + shk] }, cam, 0xFFE8E0); S.hat.set({ face: { eyes: 'half', mouth: 'line', brow: -0.2 }, match: 1, flip: 1, armR: [1.3, 0.05 - shk] }, cam, 0xFFE8E0); S.holtLie.g.visible = false; return { set: 'sun', bloom: 0.35 }; });
// 02 сверху в могилу
sh(() => LS('N1') + 0.95, () => LS('N2'), (t, d, T) => { const S = SETS.sun; S.holtLie.g.visible = true; S.holtLie.set({ face: { eyes: t > 0.8 ? 'wink' : 'half', mouth: 'grin', brow: 0.5, blush: 1 }, armL: [0.45, -2.2], armR: [0.45, -2.2], lie: 1 }, null, 0xFFF0E8);
  look(lerpV(V(0.25, 2.6, 1.0), V(0.15, 2.1, 0.7), ease(t / d)), V(0, -1.3, 0.1), 40, PI + 0.12, 1); return { set: 'sun', bloom: 0.3 }; });
// 03 колокольчик на закате
sh(() => LS('N2'), () => LS('N2') + 1.9, (t, d, T) => { const S = SETS.sun; S.bp.set(Math.sin(T * 2.5) * 0.04); look(lerpV(V(2.6, 1.55, 0.9), V(2.3, 1.7, 0.4), ease(t / d)), V(1.3, 1.65, -1.3), 38); return { set: 'sun', bloom: 0.45 }; });
// 04 разрез земли (2D)
sh(() => LS('N2') + 1.9, () => LS('N3'), (t, d) => { xsec(t, d); return { flat: 1 }; });
// 05 ночь, звонит колокол
sh(() => LS('N3'), () => LS('N3') + 2.3, (t, d, T) => { const S = SETS.night; const sw = Math.sin(T * 16) * 0.35 * (0.7 + 0.3 * Math.sin(T * 3)); S.bp.set(sw); S.wife.g.visible = false;
  look(lerpV(V(2.4, 1.45, 4.0), V(2.0, 1.55, 3.2), ease(t / d)).add(V(Math.sin(T * 50) * 0.008, 0, 0)), V(0.5, 1.5, -0.5), 42); S.sn.set(T, cam.position); return { set: 'night', bloom: 0.5 }; });
// 06 мансарда
sh(() => LS('N3') + 2.3, () => LS('N4'), (t, d, T) => { const S = SETS.attic; const up = io(t, 0.3, 0.8) * (1 - io(t, d - 0.6, d - 0.1));
  S.neigh.set({ face: { eyes: up > 0.5 ? 'dot' : 'sleepy', mouth: up > 0.5 ? 'o' : 'line', brow: 0.2 }, armL: [0.6, 0.5], armR: [0.6, 0.5], bob: -up * 25 }, cam, 0xFFD8B0);
  S.cl.intensity = 6 + Math.sin(T * 23) * 0.6; S.flame.scale.setScalar(0.9 + Math.sin(T * 19) * 0.05); look(lerpV(V(-0.45, 1.3, 0.9), V(-0.35, 1.25, 0.55), ease(t / d)), V(0.3, 0.8, -1.6), 46); return { set: 'attic', bloom: 0.5 }; });
// 07 улица, огни на крыльцах
sh(() => LS('N4'), () => LS('N4') + 1.3, (t, d, T) => { const S = SETS.town; [S.porchW, S.doc, S.yel, S.must].forEach(s => s.g.visible = false); S.sled.visible = false;
  look(lerpV(V(0, 1.6, 8), V(0, 1.5, 5), ease(t / d)), V(0, 1.2, -40), 40); S.sn.set(T, cam.position); return { set: 'town', bloom: 0.55 }; });
// 08 крыльцо: «Иди, проверь!» — «Нет! Ты иди!»
sh(() => LS('N4') + 1.3, () => LS('N5'), (t, d, T) => { const S = SETS.porch; const wT = T > LS('W1') && T < LE('W1'), mT = T > LS('M1') && T < LE('M1'), close = T > LS('M1') - 0.05;
  S.must.set({ face: { eyes: 'wide', mouth: mT ? 'talk' : 'line', brow: 0.7, sweat: 1, lx: 0.6 }, talk: tk(T), armR: [0.6, -0.8], armL: [mT ? 1.6 : 0.3, mT ? -0.6 : -0.1], prop: 'shovel' }, cam, 0xFFE0C8);
  S.pw.set({ face: { eyes: 'half', mouth: wT ? 'talk' : 'frown', brow: -0.9, lx: -0.7 }, talk: tk(T), armL: [wT ? 1.6 : 0.5, wT ? -0.4 : 0.4], armR: [0.4, -0.3], prop: 'lantern' }, cam, 0xFFE0C8);
  S.kid.set({ face: { eyes: 'dot', mouth: 'frown', brow: 0.5 } }, cam, 0xE8E0F0);
  if (close) look(lerpV(V(-0.05, 0.9, 3.0), V(-0.1, 0.9, 2.75), ease((T - LS('M1')) / 1.4)), V(-0.1, 0.78, 1.1), 38); else look(lerpV(V(0.3, 0.85, 4.3), V(0.25, 0.85, 3.9), ease(t / 2.5)), V(0.1, 0.72, 0.6), 42);
  S.sn.set(T, cam.position); return { set: 'porch', bloom: 0.55 }; });
// 09 тащит доктора на санях
sh(() => LS('N5'), () => LS('D1'), (t, d, T) => { const S = SETS.town; S.doc.g.visible = S.yel.g.visible = S.must.g.visible = false; S.porchW.g.visible = true; S.sled.visible = true;
  const z = lerp(-6, -9, t / d); S.porchW.g.position.set(0.6, 0, z - 1.4); S.sled.position.set(0.6, 0, z + 0.2); S.porchW.set({ face: { eyes: 'half', mouth: 'frown', brow: -0.8 }, lean: -0.15, armL: [-0.6, -0.3], armR: [-0.5, -0.2], bob: -Math.abs(Math.sin(T * 8)) * 8 }, cam, 0xD8E0FF);
  S.docLie.set({ face: { eyes: 'sleepy', mouth: 'o' }, lie: 1 }, null, 0xD8E0FF);
  look(V(-0.6, 1.35, z - 4.4), V(0.6, 0.55, z - 0.4), 42); S.sn.set(T, cam.position); return { set: 'town', bloom: 0.5 }; });
// 10 доктор со свидетельством
sh(() => LS('D1'), () => LS('N6'), (t, d, T) => { const S = SETS.town; S.sled.visible = false; S.porchW.g.visible = false; [S.doc, S.yel, S.must].forEach(s => s.g.visible = true);
  S.doc.g.position.set(30, 0, 0.9); S.yel.g.position.set(29.0, 0, -1.2); S.must.g.position.set(31.3, 0, -1.3);
  const talk = T > LS('D1') && T < LE('D1'), raise = io(t, 0.4, 1.2);
  S.doc.set({ face: { eyes: 'closed', mouth: talk ? 'talk' : 'line', brow: 0.1 }, talk: tk(T), armL: [0.4, 0.6], armR: [lerp(0.3, 2.4, raise), lerp(0.2, 0.4, raise)], prop: raise > 0.1 ? 'cert' : null }, cam, 0xFFE8C8);
  S.yel.set({ face: { eyes: 'wide', mouth: 'line', brow: 0.6 } }, cam, 0xFFE0C0); S.must.set({ face: { eyes: 'wide', mouth: 'line', brow: 0.6, sweat: 1 } }, cam, 0xFFE0C0);
  look(lerpV(V(30.1, 0.95, 4.4), V(30.05, 0.9, 3.8), ease(t / d)), V(30.1, 0.7, -0.2), 40); S.sn.set(T, cam.position); return { set: 'town', bloom: 0.6 }; });
// 11 дом Холтов, окна тёмные
sh(() => LS('N6'), () => LS('N7'), (t, d, T) => { const S = SETS.town; [S.doc, S.yel, S.must, S.porchW].forEach(s => s.g.visible = false); look(lerpV(V(-30, 2.0, 14), V(-30, 1.9, 10.5), ease(t / d)), V(-30, 2.2, -3), 42); S.sn.set(T, cam.position); return { set: 'town', bloom: 0.4 }; });
// 12 тёмная комната, лопата у двери
sh(() => LS('N7'), () => LS('N7') + 1.6, (t, d, T) => { const S = SETS.room; S.wife.set({ sit: 1, face: { eyes: 'half', mouth: 'line' }, armL: [0.9, 1.2], armR: [0.9, 1.2] }, cam, 0xC8B8F0); S.chair.rotation.x = 0;
  look(lerpV(V(-2.6, 1.6, 3.0), V(-2.2, 1.5, 2.4), ease(t / d)), V(1.3, 0.9, -2.6), 42); return { set: 'room', bloom: 0.5, streaks: 0 }; });
// 13 крупно жена в кресле
sh(() => LS('N7') + 1.6, () => LS('N8'), (t, d, T) => { const S = SETS.room; const rk = Math.sin(T * 2.2) * 0.05; S.chair.rotation.x = rk; S.wife.g.position.y = 0.38 + rk * 0.3;
  S.wife.set({ sit: 1, face: { eyes: 'half', mouth: 'smirk' }, armL: [0.9, 1.2], armR: [0.9, 1.2] }, cam, 0xD8C8F8); look(lerpV(V(0.75, 1.12, 2.4), V(0.62, 1.1, 2.05), ease(t / d)), V(-0.3, 0.95, 0.3), 36); return { set: 'room', bloom: 0.5, streaks: 0.22 }; });
// 14 колокольчик на стене и код
sh(() => LS('N8'), () => LS('Q1'), (t, d, T) => { const S = SETS.room; const lt = T - LS('N8') - 0.2; let sw = 0; [0, 0.32, 0.64, 1.0].forEach((h, i) => { const u = lt - h; if (u > 0) sw += Math.sin(u * 30) * Math.exp(-u * (i === 3 ? 2.2 : 9)) * (i === 3 ? 0.45 : 0.3); }); S.wb.rotation.z = sw;
  look(lerpV(V(0.7, 1.75, -1.6), V(0.8, 1.72, -2.0), ease(t / d)), V(0.95, 1.7, -2.9), 40); return { set: 'room', bloom: 0.55, streaks: 0.12 }; });
// 15 «Подождите! Условный?» — жена ухмыляется
sh(() => LS('Q1'), () => LS('N9'), (t, d, T) => { const S = SETS.room; S.chair.rotation.x = 0; S.wife.g.position.y = 0.38; S.wife.set({ sit: 1, face: { eyes: 'half', mouth: 'smirk', brow: -0.3, lx: 0.5 }, armL: [0.9, 1.2], armR: [0.9, 1.2] }, cam, 0xD8C8F8);
  look(lerpV(V(0.45, 1.05, 1.8), V(0.38, 1.03, 1.55), ease(t / d)), V(-0.3, 0.98, 0.3), 34); return { set: 'room', bloom: 0.5, streaks: 0.25 }; });
// 16 флэшбэк: Холт сидит в гробу и звонит
sh(() => LS('N9'), () => LS('N10'), (t, d, T) => { const S = SETS.parlor; S.holt.set({ face: { eyes: 'half', mouth: 'grin', brow: 0.5, blush: 1 }, armL: [0.4, 0.3], armR: [lerp(1.6, 2.2, 0.5 + 0.5 * Math.sin(T * 14)), -0.4], prop: 'handbell' }, cam, 0xFFFFFF);
  look(lerpV(V(0.6, 2.1, 2.7), V(0.5, 1.95, 2.3), ease(t / d)), V(0.2, 0.95, -0.6), 42); return { set: 'parlor', bloom: 0.3 }; });
// 17 очередь кредиторов
sh(() => LS('N10'), () => LS('N10') + 1.5, (t, d, T) => { const S = SETS.garden; S.holt.g.visible = S.wife.g.visible = false; S.creds.forEach((s, i) => { s.g.visible = true; s.set({ ...s.P, bob: Math.sin(T * 6 + i) * 4 }, cam); });
  look(lerpV(V(5.4, 1.6, 4.4), V(5.0, 1.55, 3.7), ease(t / d)), V(3.2, 0.7, -2), 40); return { set: 'garden', bloom: 0.25 }; });
// 18 свидетельство (2D)
sh(() => LS('N10') + 1.5, () => LS('N11'), (t, d) => { certificate(t, d); return { flat: 1 }; });
// 19 Холт по шею в грядке
sh(() => LS('N11'), () => LS('N11') + 2.3, (t, d, T) => { const S = SETS.garden; S.creds.forEach(s => s.g.visible = false); S.wife.g.visible = false; S.holt.g.visible = true; S.holt.g.position.set(-0.6, 0.3 - 0.6, 0.3);
  S.holt.set({ face: { eyes: 'half', mouth: 'grin', brow: 0.5, blush: 1 } }, cam); look(lerpV(V(-0.3, 1.1, 2.2), V(-0.35, 1.0, 1.9), ease(t / d)), V(-0.6, 0.45, 0.1), 40); return { set: 'garden', bloom: 0.25 }; });
// 20 жена откапывает
sh(() => LS('N11') + 2.3, () => LS('N12'), (t, d, T) => { const S = SETS.garden; S.wife.g.visible = true; S.wife.g.position.set(-1.65, 0, 0.6); const dig = Math.sin(T * 7), up = io(t, 0.3, d - 0.3);
  S.wife.set({ day: 1, face: { eyes: 'half', mouth: 'line' }, armL: [0.9 + dig * 0.2, -0.6], armR: [1.0 + dig * 0.2, -0.4], prop: 'digshovel', dig }, cam); S.holt.g.position.set(-0.6, 0.3 - 0.6 + up * 0.35, 0.3); S.holt.set({ face: { eyes: 'closed', mouth: 'grin', brow: 0.5, blush: 1, sweat: 1 } }, cam);
  look(lerpV(V(-0.2, 1.3, 3.4), V(-0.4, 1.25, 2.9), ease(t / d)), V(-1.0, 0.65, 0.2), 42); return { set: 'garden', bloom: 0.25 }; });
// 21 ночь: жена неподвижна
sh(() => LS('N12'), () => LS('N12') + 2.5, (t, d, T) => { const S = SETS.room; S.chair.rotation.x = Math.sin(T * 2) * 0.03; S.wife.g.position.y = 0.38; S.wife.set({ sit: 1, face: { eyes: 'half', mouth: 'line' }, armL: [0.9, 1.2], armR: [0.9, 1.2] }, cam, 0xC8B8F0);
  look(lerpV(V(2.4, 2.2, 3.2), V(2.6, 2.4, 3.6), ease(t / d)), V(-0.3, 0.7, 0), 40); return { set: 'room', bloom: 0.5, streaks: 0.1 }; });
// 22 пьёт чай и слушает
sh(() => LS('N12') + 2.5, () => LS('N13'), (t, d, T) => { const S = SETS.room; const rk = Math.sin(T * 1.8) * 0.05; S.chair.rotation.x = rk; const sip = io(t, 0.6, 1.0) * (1 - io(t, 1.8, 2.2));
  S.wife.set({ sit: 1, face: { eyes: sip > 0.5 ? 'closed' : 'half', mouth: 'smirk' }, armL: [0.9, 1.2], armR: [lerp(1.0, 2.3, sip), lerp(0.9, 1.3, sip)], prop: 'cup' }, cam, 0xD8C8F8);
  look(lerpV(V(0.9, 1.1, 2.0), V(0.7, 1.05, 1.6), ease(t / d)), V(-0.4, 0.85, 0.2), 40); return { set: 'room', bloom: 0.5, streaks: 0.15 }; });
// 23 рассвет: колокол замолк
sh(() => LS('N13'), () => LS('N14'), (t, d, T) => { const S = SETS.dawn; S.bp.set(0); S.wife.g.visible = false; look(lerpV(V(2.4, 1.5, 3.5), V(2.0, 1.6, 2.9), ease(t / d)), V(0.5, 1.6, -0.3), 40); return { set: 'dawn', bloom: 0.5 }; });
// 24 жена у холмика
sh(() => LS('N14'), () => TL.dur + 1, (t, d, T) => { const S = SETS.dawn; S.wife.g.visible = true; const pu = (((t - 0.2) % 1.26) + 1.26) % 1.26, pat = t < 0.2 + 2 * 1.26 + 0.1 ? (pu > 0.7 ? (pu - 0.7) / 0.56 : 0) : 0;
  S.wife.set({ day: 1, face: { eyes: 'half', mouth: 'smirk', brow: -0.1 }, armL: [0.8, -0.2], armR: [0.7 + pat * 0.25, -0.5], prop: 'patshovel', pat }, cam, 0xFFF0F0);
  look(lerpV(V(2.4, 1.5, 6.6), V(2.3, 1.45, 6.0), ease(t / 5)), V(1.4, 0.7, 1.0), 40); return { set: 'dawn', bloom: 0.55 }; });
// реквизит в руках персонажей (рисуется в chars через P.prop-строку)
window.PROPS = {
  shovel: (x, hl, hr) => shovel(x, hr[0], hr[1], -0.05, 120),
  lantern: (x, hl, hr) => { x.fillStyle = '#B33A2A'; x.fillRect(hr[0] - 16, hr[1] + 4, 32, 44); x.fillStyle = '#FFCC7A'; x.fillRect(hr[0] - 10, hr[1] + 12, 20, 28); ol(x, 2.5); x.strokeRect(hr[0] - 16, hr[1] + 4, 32, 44); },
  cert: (x, hl, hr) => { x.save(); x.translate(hr[0] + 20, hr[1] - 10); x.rotate(0.1); x.fillStyle = '#B58A55'; x.fillRect(-10, -150, 130, 160); ol(x, 4); x.strokeRect(-10, -150, 130, 160); x.fillStyle = '#F3E6C8'; x.fillRect(0, -140, 110, 140); x.fillStyle = INK; x.textAlign = 'center'; x.font = '700 13px Georgia'; x.fillText('CERTIFICATE', 55, -116); x.font = '10px Georgia'; x.fillText('OF DEATH', 55, -102); x.font = '700 15px Georgia'; x.fillText('S. HOLT', 55, -70); x.font = '9px Georgia'; x.fillText('Oct. 21, 1894', 55, -50); x.font = 'italic 12px Georgia'; x.fillText('A. Hale', 55, -26); x.restore(); },
  handbell: (x, hl, hr) => { x.save(); x.translate(hr[0], hr[1] - 6); x.fillStyle = '#D9A53A'; x.beginPath(); x.moveTo(-5, 0); x.lineTo(5, 0); x.lineTo(14, 26); x.lineTo(-14, 26); x.closePath(); x.fill(); ol(x, 2.5); x.stroke(); x.restore(); },
  cup: (x, hl, hr) => { x.fillStyle = '#F2F2FF'; x.fillRect(hr[0] - 10, hr[1] - 22, 24, 20); ol(x, 2); x.strokeRect(hr[0] - 10, hr[1] - 22, 24, 20); },
  paper: (x, hl, hr) => { x.fillStyle = '#F4EDE0'; x.fillRect(hr[0] - 8, hr[1] - 26, 22, 28); ol(x, 1.8); x.strokeRect(hr[0] - 8, hr[1] - 26, 22, 28); },
  digshovel: (x, hl, hr, P) => shovel(x, hr[0], hr[1], -0.7 + (P.dig || 0) * 0.15, 200),
  patshovel: (x, hl, hr, P) => shovel(x, hr[0], hr[1], 0.55 - (P.pat || 0) * 0.2, 200),
};
// ================= субтитры и пост =================
const WORDS = []; TL.lines.forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] }))); WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.8, w.t + 0.9); });
const SC = ['#3FE6FF', '#FFE14A', '#5BFF4A', '#FFFFFF'];
function subs(T) { const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return; const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const s = lerp(1.18, 1, ease((T - w.t) / 0.08)); X.save(); X.translate(540, 1110); X.scale(s, s); let fs = 84; X.font = `900 ${fs}px Subs`; while (X.measureText(txt).width > 920 && fs > 40) { fs -= 3; X.font = `900 ${fs}px Subs`; } X.textAlign = 'center'; X.textBaseline = 'middle';
  X.lineJoin = 'round'; X.lineWidth = 19; X.strokeStyle = '#000'; X.strokeText(txt, 0, 0); X.fillStyle = SC[i % 4]; X.fillText(txt, 0, 0); X.restore(); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
function streaks(t, a) { X.save(); X.globalCompositeOperation = 'screen'; for (let i = 0; i < 3; i++) { const p = ((t * 0.22 + i * 0.37) % 1.4) - 0.2; X.globalAlpha = a * Math.sin(clamp(p, 0, 1) * PI); X.fillStyle = '#CFE0FF'; X.beginPath(); X.moveTo(-300 + p * 1650, 0); X.lineTo(-180 + p * 1650, 0); X.lineTo(-780 + p * 1650, 1920); X.lineTo(-900 + p * 1650, 1920); X.fill(); } X.restore(); }
const resolve = v => typeof v === 'function' ? v() : v;
window.frame = (T, q = 0.92) => {
  const shots = SHOT.map(s => ({ a: resolve(s.a), b: resolve(s.b), f: s.f })); let i = shots.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = shots.length - 1; const s = shots[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  let o;
  if (s.f.length && false) {}
  Y.setTransform(1, 0, 0, 1, 0, 0); Y.clearRect(0, 0, GW, GH);
  o = s.f(t, d, T);
  if (o.flat) X.drawImage(C2, 0, 0, 1080, 1920);
  else { SPRITES.forEach(s => s.face(cam)); renderer.render(SETS[o.set].sc, cam); X.drawImage(glc, 0, 0, 1080, 1920); }
  // свечение
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.35; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.streaks) streaks(t + i, o.streaks);
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = 0.08; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 520, 540, 960, 1350); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,0,25,0.5)'); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  const ca = t; if (i > 0 && ca < 0.07) { X.globalAlpha = 0.4 * (1 - ca / 0.07); X.drawImage(out, -27, -48, 1134, 2016); X.globalAlpha = 1; }
  if (!window.NOSUB) subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = SETS; window.CAM = cam;
window.ready = true;
