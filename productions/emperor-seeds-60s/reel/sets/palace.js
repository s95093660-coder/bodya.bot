// palace.js: the palace outside. The gate passage (ENV-02) at z = +22, the plaza, the grand stairs
// with red banners up to the terrace of the decree (ENV-05) and the hall 金鑾殿 (ENV-12) at z = -32;
// beyond the gate the green hills, the Great Wall on the ridges and the path the queue walks (ENV-03).
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
import * as K from './kit.js';
const { THREE } = G;

export const PAL = { gateZ: 22, stairZ0: -20, terraceZ: -26.5, terraceY: 4.2, doorZ: -31.2, hallZ: -36 };

function stoneTex(a = '#EDE4D0', b = '#E2D6BC', rep = [16, 16]) {
  return K.tex(256, 256, (c, w, h) => {
    c.fillStyle = a; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? b : a; c.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
    c.fillStyle = 'rgba(120,100,70,0.3)'; for (let i = 0; i <= 2; i++) { c.fillRect(i * 128 - 2, 0, 4, h); c.fillRect(0, i * 128 - 2, w, 4); }
  }, { repeat: rep });
}
function grassTex() {
  return K.tex(512, 512, (c, w, h) => {
    c.fillStyle = '#74BD2A'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = M.hash01(i, 1) * w, y = M.hash01(i, 2) * h; c.fillStyle = M.hash01(i, 3) > 0.5 ? '#86CC36' : '#64A824'; c.fillRect(x, y, 3, 9); }
  }, { repeat: [40, 40] });
}
function ceilTex() {   // painted tunnel ceiling: blue/green panels, gold circles
  return K.tex(512, 512, (c, w, h) => {
    c.fillStyle = '#2F6E6A'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * 128, y = j * 128; c.fillStyle = (i + j) % 2 ? '#1F3F8F' : '#2F6E6A'; c.fillRect(x + 6, y + 6, 116, 116);
      c.strokeStyle = '#F2C14E'; c.lineWidth = 7; c.beginPath(); c.arc(x + 64, y + 64, 36, 0, 7); c.stroke(); c.fillStyle = '#D8262A'; c.beginPath(); c.arc(x + 64, y + 64, 14, 0, 7); c.fill();
    }
  }, { repeat: [1, 3] });
}
function bannerTex(ch) {
  return K.tex(128, 512, (c, w, h) => {
    c.fillStyle = '#D8262A'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#F2C14E'; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 40, w, 8);
    c.beginPath(); c.moveTo(0, h - 30); for (let i = 0; i <= 4; i++) c.lineTo((i * w) / 4, h - (i % 2 ? 0 : 30)); c.lineTo(w, h - 30); c.fill();
    c.font = `900 86px ${K.CJK}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, w / 2, h * 0.42);
  });
}

export function palaceSet() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xcdeeff, 60, 330);
  const camera = G.camera(40, 0.1, 700);
  const L = K.lights(scene, { amb: 1.55, key: 2.3, dir: [-40, 60, 30], shadowSize: 40 });
  scene.add(K.skyDome('#3FB6F0', '#D9F4FF', { r: 600 }));
  const { gateZ, terraceZ, terraceY, doorZ, hallZ } = PAL;
  // ground: stone plaza inside the walls, grass + hills outside
  K.plane(52, 56, K.toon(0xffffff, { map: stoneTex() }), { floor: true, at: [0, 0.02, -3], parent: scene, receive: true });
  const H = K.hills(900, { amp: 12, scale: 0.012, flatAt: [0, 0], flatR: 45, color: '#ffffff', map: grassTex() });
  scene.add(H);
  // path out of the gate over the hills (+z), a pale ribbon following the ground
  const pathPts = [];
  for (let j = 0; j <= 240; j++) { const i = j / 3, z = gateZ + 6 + i * 4.5, x = Math.sin(i * 0.16) * 7 + Math.sin(i * 0.045) * 9; pathPts.push([x, Math.max(H.userData.height(x - 1.6, z), H.userData.height(x + 1.6, z), H.userData.height(x, z)) + 0.12, z]); }
  {
    const pos = [], idx = [];
    pathPts.forEach(([x, y, z], i) => { pos.push(x - 1.6, y, z, x + 1.6, y, z); if (i) { const a = (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, K.toon('#EADBB8', { side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
  }
  // the Great Wall along a ridge (crenellated blocks following the hill height)
  const wallSegs = [];
  for (let i = 0; i < 110; i++) {
    const a = i / 110, x = -160 + a * 330, z = 95 + Math.sin(a * 7) * 22 + a * 30, y = H.userData.height(x, z);
    const seg = K.box(3.4, 3, 2.4, '#C9B79A', { at: [x, y - 0.5, z], parent: scene, lw: 0.08, shadow: false });
    seg.rotation.y = Math.atan2(Math.cos(a * 7) * 22 * 7 / 330, 1); wallSegs.push(seg);
    if (i % 2) K.box(0.9, 0.8, 2.5, '#BFAA8A', { at: [x, y + 2.5, z], parent: scene, lw: 0.06, shadow: false });
    if (i % 14 === 0) K.box(4.6, 6, 4.6, '#BFAA8A', { at: [x, y - 0.5, z], parent: scene, lw: 0.08, shadow: false });
  }
  // trees on the hills: lollipops, pink blossoms, willows (as round green)
  for (let i = 0; i < 70; i++) {
    const x = (M.hash01(i, 11) - 0.5) * 260, z = gateZ + 15 + M.hash01(i, 12) * 220;
    if (Math.abs(x - (Math.sin((z - gateZ - 6) / 4.5 * 0.16) * 7 + Math.sin((z - gateZ - 6) / 4.5 * 0.045) * 9)) < 6) continue;
    const pink = M.hash01(i, 13) > 0.72;
    K.tree({ at: [x, H.userData.height(x, z) - 0.2, z], h: 4 + M.hash01(i, 14) * 3, r: 1.8 + M.hash01(i, 15) * 1.2, color: pink ? '#F6A8C8' : ['#3FA34D', '#58B947', '#2F8F3F'][i % 3], parent: scene });
  }
  for (let i = 0; i < 9; i++) { const c = K.cloud({ at: [-200 + i * 50, 70 + M.hash01(i, 21) * 30, 260 + M.hash01(i, 22) * 120], s: 6 + M.hash01(i, 23) * 4, parent: scene }); c.traverse((o) => { o.castShadow = false; }); }
  for (let i = 0; i < 6; i++) K.cloud({ at: [-150 + i * 60, 80 + M.hash01(i, 31) * 20, -200 - M.hash01(i, 32) * 80], s: 7, parent: scene });

  // ---- the gate (a thick red wall with a passage), roof on top, door leaves open inward
  const gate = K.group({ at: [0, 0, gateZ], parent: scene });
  for (const s of [-1, 1]) K.box(24, 9, 12, '#B8211C', { at: [s * 14.5, 0, 0], parent: gate, lw: 0.06 });
  K.box(5, 3.2, 12, '#B8211C', { at: [0, 5.8, 0], parent: gate, lw: 0.06 });
  K.box(54, 0.6, 12.6, '#F2C14E', { at: [0, 9, 0], parent: gate, lw: 0.05 });
  K.roof(18, 9, '#E3A72F', { at: [0, 9.6, 0], parent: gate, rise: 3.2, over: 1.4, lift: 1.0, lw: 0.07, ridge: '#C98A1E' });
  K.plane(5, 12, K.toon(0xffffff, { map: ceilTex(), side: THREE.DoubleSide }), { at: [0, 5.78, 0], rx: Math.PI / 2, parent: gate });
  for (const s of [-1, 1]) K.plane(12, 5.8, K.toon('#C41E1E', { side: THREE.DoubleSide }), { at: [s * 2.49, 2.9, 0], ry: Math.PI / 2, parent: gate });
  K.plane(3.2, 40, K.toon(0xffffff, { map: K.tex(64, 512, (c, w, h) => { c.fillStyle = '#C41E1E'; c.fillRect(0, 0, w, h); c.fillStyle = '#F2C14E'; c.fillRect(0, 0, 7, h); c.fillRect(w - 7, 0, 7, h); }) }), { floor: true, at: [0, 0.03, gateZ - 12], parent: scene });
  const gateLeaves = [];
  for (const s of [-1, 1]) {
    const pv = K.group({ at: [s * 2.5, 0, gateZ + 6.1], parent: scene });
    K.box(2.5, 5.7, 0.3, '#C41E1E', { at: [-s * 1.25, 0, 0], parent: pv });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) K.sphere(0.09, '#F2C14E', { at: [-s * 1.25 + (i - 1) * 0.6, 0.8 + j * 0.8, 0.2], parent: pv, seg: 8, hw: 0.015 });
    const med = K.sign('福', 1.1, 1.1, { bg: '#D8262A', fg: '#F7D35A', frame: '#F2C14E', at: [-s * 1.25, 3.0, 0.24], parent: pv, px: 256, depth: 0.05 });
    pv.rotation.y = -s * 1.35;
    gateLeaves.push(pv);
  }
  for (let i = 0; i < 3; i++) K.lantern(0.38, { at: [0, 5.6, gateZ - 4 + i * 4], parent: scene });

  // ---- the hall on its terrace: three tiers of white stone, balustrades, the stairs, banners
  const hall = K.group({ at: [0, 0, 0], parent: scene });
  K.box(44, 1.4, 21, '#F1ECE2', { at: [0, 0, -34.5], parent: hall, lw: 0.05 });
  K.box(43, 1.4, 20.6, '#EDE7DB', { at: [0, 1.4, -34.5], parent: hall, lw: 0.05 });
  K.box(42.2, 1.4, 20.2, '#F1ECE2', { at: [0, 2.8, -34.4], parent: hall, lw: 0.05 });
  // stairs: from the plaza (z = -19.5) up to the terrace edge (z = -24)
  K.stairs(7, 14, 0.3, 0.32, '#F1ECE2', { at: [0, 0, -19.5], parent: hall });
  for (const s of [-1, 1]) { const w = K.box(0.7, 1.0, 5.6, '#E8E1D2', { at: [s * 3.85, 1.6, -21.6], parent: hall, lw: 0.04 }); w.rotation.x = 0.75; }
  // terrace balustrade along the front edge (the emperor's rail), with a gap for the stairs
  for (const s of [-1, 1]) K.balustrade(17, { at: [s * 12.5, terraceY, -24.25], parent: hall });
  // red banners on poles flanking the stairs and the plaza
  const banners = [];
  const bt = ['福', '安', '吉', '祥'];
  for (let i = 0; i < 8; i++) {
    const s = i % 2 ? 1 : -1, z = -19 + Math.floor(i / 2) * 6.5;
    const pole = K.cyl(0.08, 0.1, 8, '#7A4E2D', { at: [s * 5.5, 0, z], parent: scene, hw: 0.02 });
    K.sphere(0.2, '#F2C14E', { at: [s * 5.5, 8.1, z], parent: scene });
    const bn = K.plane(1.1, 4.2, K.toon(0xffffff, { map: bannerTex(bt[i % 4]), side: THREE.DoubleSide }), { at: [s * 5.5 + s * 0.62, 5.5, z], ry: Math.PI / 2, parent: scene });
    banners.push(bn);
  }
  // the hall building: red walls, colonnade, double roof in imperial yellow, the 金鑾殿 board, doors
  const bz = hallZ, bw = 30, bd = 10, by = terraceY;
  K.box(bw, 8, bd, '#B8211C', { at: [0, by, bz], parent: scene, lw: 0.06 });
  for (let i = 0; i < 10; i++) K.column(0.42, 8, '#C41E1E', { at: [-bw / 2 + 1.5 + (i * (bw - 3)) / 9, by, bz + bd / 2 + 1.2], parent: scene });
  K.box(bw + 1, 0.6, 1.0, '#2F6E6A', { at: [0, by + 7.6, bz + bd / 2 + 1.2], parent: scene, lw: 0.05 });
  K.roof(bw + 2, bd + 3, '#E3A72F', { at: [0, by + 8.1, bz + 0.6], parent: scene, rise: 3.0, over: 1.6, lift: 1.1, lw: 0.08, ridge: '#C98A1E' });
  K.box(bw - 6, 2.6, bd - 2, '#B8211C', { at: [0, by + 10.6, bz], parent: scene, lw: 0.06 });
  K.roof(bw - 4, bd - 1, '#E3A72F', { at: [0, by + 13.0, bz], parent: scene, rise: 3.2, over: 1.4, lift: 1.0, lw: 0.08, ridge: '#C98A1E' });
  const hallSign = K.sign('金鑾殿', 5.2, 1.5, { sub: 'PALACE HALL', at: [0, by + 9.3, bz + bd / 2 + 1.75], parent: scene, depth: 0.2 });
  const decree = K.sign('聖旨', 3.2, 1.3, { sub: 'DECREE', at: [-8.5, by + 4.4, bz + bd / 2 + 0.06], parent: scene, depth: 0.12 });
  // teal lattice panels on the facade
  const lat = K.tex(256, 256, (c, w, h) => { c.fillStyle = '#C41E1E'; c.fillRect(0, 0, w, h); c.fillStyle = '#2F6E6A'; c.fillRect(14, 14, w - 28, h - 28); c.strokeStyle = '#F2C14E'; c.lineWidth = 6; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(14 + (i * (w - 28)) / 6, 14); c.lineTo(14 + (i * (w - 28)) / 6, h - 14); c.stroke(); c.beginPath(); c.moveTo(14, 14 + (i * (h - 28)) / 6); c.lineTo(w - 14, 14 + (i * (h - 28)) / 6); c.stroke(); } });
  for (const x of [-12, -4.5, 4.5, 12]) if (Math.abs(x) > 4) K.plane(3.4, 4.4, K.toon(0xffffff, { map: lat }), { at: [x, by + 2.6, bz + bd / 2 + 0.02], parent: scene });
  const hallDoors = [];
  for (const s of [-1, 1]) {
    const pv = K.group({ at: [s * 2.6, by, bz + bd / 2 + 0.05], parent: scene });
    K.box(2.6, 6.4, 0.25, '#C41E1E', { at: [-s * 1.3, 0, 0], parent: pv });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) K.sphere(0.09, '#F2C14E', { at: [-s * 1.3 + (i - 1.5) * 0.5, 0.7 + j * 0.8, 0.16], parent: pv, seg: 8, hw: 0.015 });
    hallDoors.push(pv);
  }
  const doorGlow = K.plane(5.2, 6.4, K.flat('#FFE3A8'), { at: [0, by + 3.2, bz + bd / 2 - 0.4], parent: scene });
  // red eave + lanterns over the terrace rail (decree shot)
  for (let i = 0; i < 6; i++) K.lantern(0.45, { at: [-12.5 + i * 5, by + 7.0, bz + bd / 2 + 1.4], parent: scene });
  // poster 最美之花 BEST FLOWER on the terrace rail
  const poster = K.group({ at: [5.2, terraceY + 0.3, -24.0], parent: scene });
  const ptex = K.tex(512, 640, (c, w, h) => {
    c.fillStyle = '#FFFDF6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#D8262A'; c.lineWidth = 16; c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = '#D8262A'; c.font = `900 108px ${K.CJK}`; c.textAlign = 'center'; c.fillText('最美之花', w / 2, 150);
    c.fillStyle = '#151214'; c.font = '900 44px Display'; c.fillText('BEST FLOWER', w / 2, 210);
    c.save(); c.translate(w / 2, 420);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.beginPath(); c.ellipse(Math.cos(a) * 70, Math.sin(a) * 70, 62, 42, a, 0, 7); c.fillStyle = '#F06FA8'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#151214'; c.stroke(); }
    c.beginPath(); c.arc(0, 0, 38, 0, 7); c.fillStyle = '#F7D35A'; c.fill(); c.stroke(); c.restore();
  });
  K.box(2.3, 2.9, 0.1, '#7A4E2D', { at: [0, 0, -0.06], parent: poster });
  K.plane(2.1, 2.7, K.flat(0xffffff, { map: ptex }), { at: [0, 1.45, 0.01], parent: poster });
  // the outer palace walls round the plaza (red, tiled caps) - the crane shot flies over the left one
  for (const s of [-1, 1]) { const w = K.capWall(48, 7, '#B8211C', { at: [s * 25, 0, -2], parent: scene, roof: '#E3A72F', base: '#9b6b5a', t: 1.2 }); w.rotation.y = Math.PI / 2; }
  // the boy's queue table at the foot of the stairs (pouches handed out)
  const table = K.group({ at: [1.8, 0, -16.5], parent: scene });
  K.box(2.4, 0.9, 0.9, '#8E1414', { parent: table });
  for (let i = 0; i < 6; i++) K.sphere(0.13, '#D8262A', { at: [-0.9 + i * 0.36, 1.0, 0], parent: table, seg: 10, hw: 0.015 });

  function update(t, u, o = {}) {
    G.lookFrom(camera, o.cam, o.at, o.roll ?? 0);
    camera.fov = o.fov ?? 40; camera.updateProjectionMatrix();
    K.sunAt(L, o.at, [-40, 60, 30], o.shadow ?? 40);
    const d = o.doors ?? 0;
    hallDoors.forEach((p, i) => { p.rotation.y = (i ? 1 : -1) * d * 1.5; });
    doorGlow.visible = d > 0.02;
    banners.forEach((b, i) => { b.rotation.y = Math.PI / 2 + Math.sin(FTs(t) * 1.7 + i) * 0.12; });
    table.visible = o.table !== false;
    poster.visible = o.poster !== false;
  }
  const FTs = (t) => t;
  const occl = [...wallSegs]; gate.traverse((o) => { if (o.isMesh && !o.isLineSegments2 && o.material.side !== THREE.BackSide) occl.push(o); });
  return { scene, camera, update, L, height: H.userData.height, pathPts, hallSign, decree, occl };
}
