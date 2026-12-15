// village.js: the village (ENV-08/09/11). The boy's courtyard is centred on the origin behind a wall
// with the moon gate 家 (z = +6); his house at the back (z = -6); the well and the pink tree on the
// left; the shared roof-ridge wall at x = +7 and the neighbour's yard beyond it (his 富 pot, the giant
// flower, his red gate); the street in front (z = +6..+14) with the rice shop 米店 and the notice board.
// opts: tod 0 day .. 1 sunset .. 2 night; season 0 summer, 1 autumn, 2 winter, 3 spring; grow (flower)
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
import * as K from './kit.js';
const { THREE } = G;

export const VIL = { gateZ: 6, houseZ: -6.5, wallX: 7, potAt: [1.6, 0, 0.4], wellAt: [-4.2, 0, -2.2], nbPot: [12.5, 0, -0.5], nbGate: [14.5, 0, 6], calAt: [3.4, 1.9, -6.43] };

function dirtTex() {
  return K.tex(256, 256, (c, w, h) => { c.fillStyle = '#E0BC84'; c.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { c.fillStyle = M.hash01(i, 5) > 0.5 ? '#D3AC72' : '#EACB98'; c.beginPath(); c.arc(M.hash01(i, 6) * w, M.hash01(i, 7) * h, 2 + M.hash01(i, 8) * 4, 0, 7); c.fill(); } }, { repeat: [8, 8] });
}
function plasterTex(col) {
  return K.tex(256, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(M.hash01(i, 9) * w, M.hash01(i, 10) * h, 30, 6); } c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(0, h - 26, w, 26); }, { repeat: [3, 1] });
}
function latticeTex(glass = '#FFF3D6') {
  return K.tex(256, 256, (c, w, h) => { c.fillStyle = glass; c.fillRect(0, 0, w, h); c.strokeStyle = '#6B3E1E'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12); c.lineWidth = 7; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo((i * w) / 5, 0); c.lineTo((i * w) / 5, h); c.stroke(); c.beginPath(); c.moveTo(0, (i * h) / 5); c.lineTo(w, (i * h) / 5); c.stroke(); } });
}
// a small house: plaster walls, timber posts, a grey tiled roof, a door, a lattice window
function house(w, d, h, o = {}) {
  const g = K.group(o);
  K.box(w, h, d, o.wall ?? '#F3E3C3', { parent: g, lw: 0.045, mat: K.toon(0xffffff, { map: plasterTex(o.wall ?? '#F3E3C3') }) });
  for (const sx of [-1, 1]) K.box(0.3, h, 0.3, '#7A4E2D', { at: [sx * (w / 2 - 0.1), 0, d / 2 - 0.1], parent: g, lw: 0.03 });
  K.box(w + 0.2, 0.3, 0.3, '#7A4E2D', { at: [0, h - 0.3, d / 2 - 0.1], parent: g, lw: 0.03 });
  K.roof(w + 0.6, d + 0.4, o.roof ?? '#4F454D', { at: [0, h, 0], parent: g, rise: 1.3, over: 0.7, lift: 0.5, lw: 0.05 });
  if (o.door !== false) { K.box(1.3, 2.2, 0.1, '#8E4A22', { at: [o.doorX ?? 0, 0, d / 2 + 0.02], parent: g, lw: 0.03 }); }
  if (o.window !== false) K.plane(1.4, 1.2, K.toon(0xffffff, { map: latticeTex() }), { at: [o.winX ?? w * 0.28, 1.9, d / 2 + 0.03], parent: g });
  return g;
}

export function villageSet() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd6f2ff, 45, 220);
  const camera = G.camera(40, 0.1, 600);
  const L = K.lights(scene, { amb: 1.6, key: 2.3, dir: [-30, 45, 25], shadowSize: 22 });
  const sky = K.skyDome('#55C3F0', '#D7F3FF', { r: 450 }); scene.add(sky);
  const skyNight = K.skyDome('#2B2370', '#8E5FB8', { r: 440 }); scene.add(skyNight);
  const skySet = K.skyDome('#F7A07A', '#FFE2A8', { r: 430 }); scene.add(skySet);
  const { gateZ, houseZ, wallX } = VIL;
  // ground
  const grass = K.hills(700, { amp: 14, scale: 0.014, flatR: 45, color: '#74BD2A' }); scene.add(grass);
  const yard = K.plane(14, 12.4, K.toon(0xffffff, { map: dirtTex() }), { floor: true, at: [0, 0.03, -0.2], parent: scene, receive: true });
  const yard2 = K.plane(14, 12.4, K.toon(0xffffff, { map: dirtTex() }), { floor: true, at: [14, 0.03, -0.2], parent: scene, receive: true });
  const street = K.plane(90, 8, K.toon(0xffffff, { map: dirtTex() }), { floor: true, at: [0, 0.03, 10.5], parent: scene, receive: true });
  // the boy's courtyard walls (ochre with grey tiled caps); the front one has the moon gate
  const wallCol = '#D98A3A';
  K.capWall(12.4, 3.2, wallCol, { at: [-7, 0, -0.2], parent: scene, ry: Math.PI / 2 });
  const shared = K.capWall(12.4, 3.4, wallCol, { at: [wallX, 0, -0.2], parent: scene, ry: Math.PI / 2 });
  // front wall with a round opening: two side panels + a ring built from blocks
  for (const s of [-1, 1]) K.capWall(5.4, 3.2, wallCol, { at: [s * 4.3, 0, gateZ], parent: scene });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.32, 10, 40), K.toon(wallCol)); ring.position.set(0, 1.55, gateZ); ring.scale.z = 2.2; K.edges(ring, 0.03, 40); scene.add(ring);
  const top = K.box(3.4, 0.55, 0.6, wallCol, { at: [0, 2.85, gateZ], parent: scene, lw: 0.035 });
  K.roof(3.6, 0.7, '#4F454D', { at: [0, 3.35, gateZ], parent: scene, rise: 0.4, over: 0.3, lift: 0.22, lw: 0.035 });
  for (const s of [-1, 1]) K.box(0.6, 1.6, 0.6, wallCol, { at: [s * 1.55, 0, gateZ], parent: scene, lw: 0.03 });
  K.sign('家', 0.8, 0.8, { bg: '#D8262A', fg: '#151214', frame: '#151214', at: [0, 3.45, gateZ + 0.36], parent: scene, px: 256, depth: 0.05 });
  // his house at the back + couplets 平安福 / 勤儉家
  house(10, 4, 3.6, { at: [0, 0, houseZ - 2], parent: scene, doorX: -1.4, winX: 2.4 });
  K.sign('平安福', 0.42, 1.5, { vertical: true, bg: '#D8262A', fg: '#151214', frame: '#D8262A', at: [-2.45, 1.25, houseZ + 0.05], parent: scene, px: 128, depth: 0.03 });
  K.sign('勤儉家', 0.42, 1.5, { vertical: true, bg: '#D8262A', fg: '#151214', frame: '#D8262A', at: [-0.35, 1.25, houseZ + 0.05], parent: scene, px: 128, depth: 0.03 });
  // the tear-off calendar on the house wall (the number is redrawn per frame)
  const cal = K.tex(256, 320, () => {});
  const calMesh = K.plane(0.7, 0.88, K.flat(0xffffff, { map: cal }), { at: VIL.calAt, parent: scene });
  function drawCal(n) {
    const c = cal.userData.ctx, w = 256, h = 320;
    c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, w, h); c.fillStyle = '#D8262A'; c.fillRect(0, 0, w, 70);
    c.fillStyle = '#fff'; c.font = `900 44px ${K.CJK}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('日历', w / 2, 37);
    c.fillStyle = '#D8262A'; c.font = `900 ${n > 99 ? 120 : 160}px Display`; c.fillText(String(n), w / 2, 190);
    c.fillStyle = '#151214'; c.font = `900 30px ${K.CJK}`; c.fillText(`第${n}天`, w / 2, 290);
    c.strokeStyle = '#151214'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10);
    cal.needsUpdate = true;
  }
  // the well under a little tiled roof, a bucket; the pink blossom tree
  const well = K.group({ at: VIL.wellAt, parent: scene });
  K.cyl(0.85, 0.9, 0.9, '#A9A39A', { parent: well, seg: 16 });
  K.cyl(0.66, 0.66, 0.02, '#1C3E66', { at: [0, 0.86, 0], parent: well, edge: false, hull: false });
  for (const s of [-1, 1]) K.box(0.14, 2.4, 0.14, '#7A4E2D', { at: [s * 0.95, 0, 0], parent: well, lw: 0.025 });
  K.roof(2.2, 1.4, '#4F454D', { at: [0, 2.35, 0], parent: well, rise: 0.5, over: 0.3, lift: 0.25, lw: 0.035 });
  K.cyl(0.04, 0.04, 2.0, '#7A4E2D', { at: [0, 1.95, 0], parent: well, rz: Math.PI / 2, center: true, hull: false });
  const tree = K.tree({ at: [-5.6, 0, -4.6], h: 4.2, r: 1.9, color: '#F6A8C8', parent: scene });
  const treeL = []; tree.traverse((o) => { if (o.isMesh && o.material && o.material.color && o.geometry.type === 'SphereGeometry' && o.material !== undefined && o.parent === tree) treeL.push(o); });
  // stool + the red pot with yellow stripes
  const stool = K.group({ at: VIL.potAt, parent: scene });
  K.box(0.7, 0.08, 0.7, '#8E5A32', { at: [0, 0.5, 0], parent: stool, lw: 0.025 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(0.07, 0.5, 0.07, '#6E4426', { at: [sx * 0.27, 0, sz * 0.27], parent: stool, lw: 0.02 });
  const stripe = K.tex(256, 128, (c, w, h) => { c.fillStyle = '#C8321E'; c.fillRect(0, 0, w, h); c.fillStyle = '#F2C14E'; for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 10, 0, 10, h); });
  const redPot = K.cyl(0.3, 0.22, 0.42, '#ffffff', { at: [0, 0.58, 0], parent: stool, map: stripe, mat: K.toon(0xffffff, { map: stripe }) });
  const soil = K.cyl(0.28, 0.28, 0.02, '#5A3A22', { at: [0, 0.98, 0], parent: stool, edge: false, hull: false });
  // the shared wall's ridge is what the camera glides along (C11b); bamboo on the neighbour's side
  K.bamboo({ at: [8.6, 0, -4.8], n: 8, h: 4.5, parent: scene });
  K.bamboo({ at: [8.4, 0, 3.6], n: 6, h: 4, parent: scene });
  // the neighbour: house, side/back walls, his red gate
  house(10, 4, 3.8, { at: [14, 0, houseZ - 2], parent: scene, wall: '#F6E6CB', roof: '#3E3840', winX: -2.5, doorX: 1.6 });
  K.capWall(12.4, 3.2, wallCol, { at: [21, 0, -0.2], parent: scene, ry: Math.PI / 2 });
  for (const [x, w] of [[9.6, 4.8], [19.1, 3.8]]) K.capWall(w, 3.2, wallCol, { at: [x, 0, gateZ], parent: scene });
  const nbGate = K.group({ at: VIL.nbGate, parent: scene });
  for (const s of [-1, 1]) K.box(0.4, 3.6, 0.5, '#B8211C', { at: [s * 1.6, 0, 0], parent: nbGate });
  K.box(3.8, 0.5, 0.6, '#B8211C', { at: [0, 3.6, 0], parent: nbGate });
  K.roof(4.2, 1.0, '#3E3840', { at: [0, 4.1, 0], parent: nbGate, rise: 0.6, over: 0.4, lift: 0.3, lw: 0.04 });
  const nbLeaves = [];
  for (const s of [-1, 1]) { const pv = K.group({ at: [s * 1.4, 0, 0.1], parent: nbGate }); K.box(1.4, 3.2, 0.12, '#D8262A', { at: [-s * 0.7, 0, 0], parent: pv }); pv.rotation.y = -s * 1.4; nbLeaves.push(pv); }
  // his red cube stand + the 富 pot (3-D, its glyph on a decal)
  const nb = K.group({ at: VIL.nbPot, parent: scene });
  K.box(1.0, 0.6, 1.0, '#9C1C0E', { parent: nb });
  const fuTex = K.tex(256, 128, (c, w, h) => { c.fillStyle = '#D5170F'; c.fillRect(0, 0, w, h); c.fillStyle = '#E7B163'; c.fillRect(0, 8, w, 12); c.fillRect(0, h - 22, w, 12); c.fillStyle = '#F2C14E'; c.font = `900 70px ${K.CJK}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('富', w * 0.5, h * 0.54); });
  fuTex.wrapS = THREE.RepeatWrapping; fuTex.repeat.set(2, 1);
  K.cyl(0.55, 0.42, 0.9, '#ffffff', { at: [0, 0.6, 0], parent: nb, mat: K.toon(0xffffff, { map: fuTex }), seg: 24 });
  K.cyl(0.5, 0.5, 0.03, '#5A3A22', { at: [0, 1.48, 0], parent: nb, edge: false, hull: false });
  // the flower: sprout -> bush -> stem with a closed bud -> gigantic pink bloom (scaled by grow 0..3)
  const fl = K.group({ at: [0, 1.5, 0], parent: nb });
  const sprout = K.group({ parent: fl });
  K.cyl(0.03, 0.03, 0.3, '#3FAE3A', { parent: sprout, hw: 0.012, seg: 8 });
  for (const s of [-1, 1]) { const lf = K.sphere(0.1, '#4FBF3F', { at: [s * 0.1, 0.3, 0], parent: sprout, sy: 0.4, hw: 0.012 }); lf.scale.x = 1.6; }
  const bush = K.group({ parent: fl });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; K.sphere(0.45, i % 2 ? '#2E8B3A' : '#3FA34D', { at: [Math.cos(a) * 0.45, 0.5 + (i % 3) * 0.25, Math.sin(a) * 0.45], parent: bush, seg: 12, hw: 0.03 }); }
  const big = K.group({ parent: fl });
  const stem = K.cyl(0.18, 0.26, 1, '#3FAE3A', { parent: big, seg: 12, hw: 0.04 });
  const leaves = [];
  for (let i = 0; i < 4; i++) { const lf = K.sphere(1, '#4FBF3F', { parent: big, seg: 14, hw: 0.05 }); leaves.push(lf); }
  const head = K.group({ parent: big });
  const petals = [];
  for (let ring = 0; ring < 3; ring++) {
    const n = 12 - ring * 3, R = 2.2 - ring * 0.65;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + ring * 0.3;
      const p = K.sphere(1, ring % 2 ? '#FFB3D1' : '#F06FA8', { parent: head, seg: 14, hw: 0.06 });
      p.userData = { a, R, ring };
      petals.push(p);
    }
  }
  const center = K.sphere(0.55, '#F7D35A', { parent: head, sy: 0.6, hw: 0.05 });
  // the wooden cart (C13a) that carries the flower out through the red gate
  const cart = K.group({ parent: scene });
  K.box(2.4, 0.2, 1.5, '#8E5A32', { at: [0, 0.75, 0], parent: cart, lw: 0.03 });
  for (const s of [-1, 1]) { const wh = K.cyl(0.55, 0.55, 0.12, '#6E4426', { at: [0, 0.55, s * 0.82], parent: cart, rx: Math.PI / 2, center: true, seg: 16 }); }
  for (const s of [-1, 1]) K.box(0.1, 0.1, 2.0, '#6E4426', { at: [s * 1.5, 0.7, 0], parent: cart, rz: s * 0.2, lw: 0.02 });
  // the street: the rice shop 米店 with an awning, the notice board 告示, more houses, bamboo, hills
  house(8, 4, 3.6, { at: [-9, 0, 17], parent: scene, ry: Math.PI, wall: '#F6E0B8' });
  K.sign('米店', 1.8, 0.75, { bg: '#151214', fg: '#F2C14E', frame: '#8E5A32', at: [-9, 3.0, 14.8], ry: Math.PI, parent: scene, px: 512 });
  const aw = K.box(5, 0.08, 1.6, '#D8262A', { at: [-9, 2.5, 14.1], parent: scene, lw: 0.03 }); aw.rotation.x = -0.25;
  for (let i = 0; i < 3; i++) K.cyl(0.32, 0.28, 0.5, '#C9A26A', { at: [-10.4 + i * 1.1, 0, 14.3], parent: scene, seg: 12 });
  const board = K.group({ at: [-3.5, 0, 14.6], ry: Math.PI, parent: scene });
  for (const s of [-1, 1]) K.box(0.12, 2.4, 0.12, '#6E4426', { at: [s * 0.8, 0, 0], parent: board, lw: 0.02 });
  K.sign('告示', 1.8, 1.2, { sub: 'NOTICE', bg: '#F4E6C4', fg: '#151214', frame: '#6E4426', at: [0, 1.6, 0.08], parent: board, px: 512 });
  house(8, 4, 3.4, { at: [1.5, 0, 17], parent: scene, ry: Math.PI, wall: '#F3E3C3', roof: '#4F454D' });
  house(8, 4, 3.8, { at: [11, 0, 17], parent: scene, ry: Math.PI, wall: '#F6E6CB', roof: '#3E3840' });
  house(8, 4, 3.4, { at: [-18, 0, 4], parent: scene, ry: Math.PI / 2 });
  K.bamboo({ at: [-14, 0, 13.6], n: 7, h: 4.6, parent: scene });
  K.bamboo({ at: [5.5, 0, 14.4], n: 5, h: 4.2, parent: scene });
  for (let i = 0; i < 28; i++) {
    const a = M.hash01(i, 51) * Math.PI * 2, r = 30 + M.hash01(i, 52) * 80, x = Math.cos(a) * r, z = Math.sin(a) * r - 20;
    K.tree({ at: [x, grass.userData.height(x, z) - 0.2, z], h: 3.5 + M.hash01(i, 53) * 3, r: 1.6 + M.hash01(i, 54), color: M.hash01(i, 55) > 0.75 ? '#F6A8C8' : ['#3FA34D', '#58B947', '#2F8F3F'][i % 3], parent: scene });
  }
  // snow layer for the winter beat
  const snowMat = K.toon('#FFFFFF', { transparent: true, opacity: 0, unique: true });
  const snow = K.plane(60, 40, snowMat, { floor: true, at: [5, 0.05, 2], parent: scene });

  const C = (h) => new THREE.Color(h);
  function update(t, u, o = {}) {
    G.lookFrom(camera, o.cam, o.at, o.roll ?? 0);
    camera.fov = o.fov ?? 40; camera.updateProjectionMatrix();
    const tod = o.tod ?? 0;   // 0 day, 1 sunset, 2 night
    sky.visible = tod < 1.0; skySet.visible = tod > 0.2 && tod < 1.8; skyNight.visible = tod > 1.0;
    sky.material.opacity = 1; sky.material.transparent = false;
    const dayK = Math.max(0, 1 - tod), setK = 1 - Math.abs(tod - 1), nightK = Math.max(0, tod - 1);
    L.sun.color.copy(C('#FFF1DC')).multiplyScalar(dayK).add(C('#FF9A5A').multiplyScalar(Math.max(0, setK))).add(C('#8C8CFF').multiplyScalar(nightK * 0.5));
    L.sun.intensity = 2.3;
    L.hemi.color.copy(C('#DFF4FF')).multiplyScalar(dayK).add(C('#FFC9A0').multiplyScalar(Math.max(0, setK))).add(C('#6A5AC8').multiplyScalar(nightK));
    L.hemi.intensity = 1.6 - nightK * 0.4;
    K.sunAt(L, o.at, tod > 0.5 ? [40, 20, 20] : [-30, 45, 25], o.shadow ?? 22);
    scene.fog.color.copy(C('#D6F2FF')).multiplyScalar(dayK).add(C('#FFC9A0').multiplyScalar(Math.max(0, setK))).add(C('#3B2F7A').multiplyScalar(nightK));
    // seasons: tree colour + snow
    const se = o.season ?? 0;
    const tc = se < 1 ? C('#F6A8C8').lerp(C('#F2A03A'), se) : se < 2 ? C('#F2A03A').lerp(C('#FFFFFF'), se - 1) : C('#FFFFFF').lerp(C('#F6A8C8'), Math.max(0, se - 2));
    treeL.forEach((m) => m.material.color.copy(tc));
    snowMat.opacity = se > 1.2 && se < 2.6 ? Math.min(1, (se - 1.2) * 3, (2.6 - se) * 3) * 0.92 : 0;
    snow.visible = snowMat.opacity > 0.01;
    // calendar number
    if (o.cal !== undefined && o.cal !== drawCal.last) { drawCal(o.cal); drawCal.last = o.cal; }
    calMesh.visible = o.cal !== undefined;
    // the red pot on its stool (hidden once the porcelain pot replaces it)
    stool.visible = o.stool !== false;
    soil.visible = o.redPot !== false; redPot.visible = o.redPot !== false;
    // neighbour's flower: grow 0 none, 0..1 sprout, 1..2 bush, 2..3 bloom
    const g = o.grow ?? 0;
    sprout.visible = g > 0 && g < 1.15; sprout.scale.setScalar(Math.max(0.01, Math.min(1, g * 1.5)) * 1.6);
    bush.visible = g >= 1 && g < 2.1; bush.scale.setScalar(Math.max(0.01, M.clamp((g - 1) * 1.3)) * 1.1);
    big.visible = g >= 2;
    if (big.visible) {
      const k = M.clamp(g - 2), hgt = 1.2 + k * 8.5;
      stem.scale.set(1 + k, hgt, 1 + k);
      leaves.forEach((lf, i) => { const s = i % 2 ? 1 : -1, y = hgt * (0.25 + i * 0.15); lf.position.set(s * (0.6 + k * 1.2), y, 0.2 * s); lf.scale.set(0.5 + k * 1.6, 0.18 + k * 0.3, 0.35 + k * 0.8); lf.rotation.z = -s * 0.4; });
      head.position.y = hgt; head.rotation.x = 0.5;
      const open = M.clamp(k * 1.4), hs = 0.35 + k * 1.3;
      petals.forEach((p) => { const { a, R, ring } = p.userData, rr = R * (0.25 + 0.75 * open) * hs * 0.55; p.position.set(Math.cos(a) * rr, ring * 0.25 * hs, Math.sin(a) * rr); p.scale.set(0.95 * hs * (1 - ring * 0.15), 0.32 * hs, 0.62 * hs); p.rotation.y = -a; p.rotation.z = (1 - open) * 1.2; });
      center.scale.set(hs, hs * 0.6, hs); center.position.y = 0.3 * hs; center.visible = open > 0.3;
    }
    // the flower rides the cart out of the gate
    if (o.cart) {
      cart.visible = true; cart.position.set(...o.cart); cart.rotation.y = o.cartYaw ?? 0;
      nb.position.set(o.cart[0], 0.85, o.cart[2]); nb.rotation.y = o.cartYaw ?? 0;
    } else { cart.visible = false; nb.position.set(...VIL.nbPot); nb.rotation.y = 0; }
    nbLeaves.forEach((p, i) => { p.rotation.y = (i ? -1 : 1) * (o.nbOpen ?? 1.4); });
  }
  return { scene, camera, update, L, height: grass.userData.height };
}
