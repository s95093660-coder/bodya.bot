// hall.js: the throne hall 正大光明 (ENV-01 / ENV-15) and, dressed with flower banks, the «jungle» hall.
// Axis: the red carpet runs along z from the doors (z = +10) to the throne dais (z = -19). 1 unit = 1 m.
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
import * as K from './kit.js';
const { THREE } = G;

export const HALL = { doorZ: 10, daisZ: -17.6, throneZ: -19.3, colX: 4.6, wallX: 9.5, carpetW: 3.2 };

function swirlTex(bg, fg, frame) {
  return K.tex(512, 512, (c, w, h) => {
    c.fillStyle = frame; c.fillRect(0, 0, w, h);
    c.fillStyle = '#151214'; c.fillRect(18, 18, w - 36, h - 36);
    c.fillStyle = bg; c.fillRect(26, 26, w - 52, h - 52);
    c.strokeStyle = fg; c.lineWidth = 10; c.lineCap = 'round';
    for (const [x, y, r] of [[150, 170, 60], [340, 300, 70], [170, 380, 45], [380, 130, 40]]) {
      c.beginPath(); for (let a = 0; a < 9; a += 0.1) { const rr = r * (1 - a / 10); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.stroke();
      c.beginPath(); c.moveTo(x + r, y); c.quadraticCurveTo(x + r * 1.6, y + r * 0.2, x + r * 2.1, y - r * 0.5); c.stroke();
    }
  });
}
function dragonTex() {   // red lacquer with a gold dragon coiling round (wraps the column)
  return K.tex(512, 1024, (c, w, h) => {
    c.fillStyle = '#C41E1E'; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(w * 0.55, 0, w * 0.45, h);
    c.lineCap = 'round';
    for (const [lw, col] of [[86, '#151214'], [70, '#E9A92A'], [40, '#F7D35A']]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      for (let y = -40; y <= h + 40; y += 8) { const x = w / 2 + Math.sin((y / h) * Math.PI * 4) * w * 0.42; y === -40 ? c.moveTo(x, y) : c.lineTo(x, y); }
      c.stroke();
    }
    c.fillStyle = '#C47A12';
    for (let y = 0; y < h; y += 26) { const x = w / 2 + Math.sin((y / h) * Math.PI * 4) * w * 0.42; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); }
    // head + whiskers near the top
    c.fillStyle = '#F2C14E'; c.strokeStyle = '#151214'; c.lineWidth = 8;
    c.beginPath(); c.ellipse(w * 0.5, h * 0.1, 70, 50, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#151214'; c.beginPath(); c.arc(w * 0.46, h * 0.09, 9, 0, 7); c.fill();
    c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.56, h * 0.11); c.quadraticCurveTo(w * 0.8, h * 0.05, w * 0.95, h * 0.13); c.stroke();
  });
}
function floorTex() {
  return K.tex(512, 512, (c, w, h) => {
    c.fillStyle = '#E9DFC9'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#E2D6BC' : '#EDE4D0'; c.fillRect(i * 128 + 3, j * 128 + 3, 122, 122); }
    c.fillStyle = 'rgba(120,100,70,0.35)'; for (let i = 0; i <= 4; i++) { c.fillRect(i * 128 - 2, 0, 4, h); c.fillRect(0, i * 128 - 2, w, 4); }
  }, { repeat: [10, 18] });
}
function carpetTex() {
  return K.tex(256, 1024, (c, w, h) => {
    c.fillStyle = '#C41E1E'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#F2C14E'; c.fillRect(0, 0, 22, h); c.fillRect(w - 22, 0, 22, h);
    c.fillStyle = '#151214'; c.fillRect(22, 0, 5, h); c.fillRect(w - 27, 0, 5, h);
    c.strokeStyle = '#F2C14E'; c.lineWidth = 7;
    for (let y = 64; y < h; y += 128) { c.beginPath(); c.arc(w / 2, y, 34, 0, 7); c.stroke(); c.beginPath(); c.arc(w / 2, y, 14, 0, 7); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 0; y < h; y += 8) c.fillRect(30, y, w - 60, 2);
  }, { repeat: [1, 6] });
}

export function hallSet() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xf3c98e, 26, 70);
  const camera = G.camera(40, 0.1, 300);
  const L = K.lights(scene, { sky: 0xfff0dc, ground: 0xb5703c, amb: 1.75, key: 2.0, color: 0xffe3bf, dir: [-12, 30, 18], shadowSize: 26 });
  const { doorZ, daisZ, throneZ, colX, wallX } = HALL;
  const len = doorZ - throneZ + 4, cz = (doorZ + throneZ - 4) / 2;
  // floor + carpet
  K.plane(HALL.carpetW, doorZ - daisZ, K.toon(0xffffff, { map: carpetTex() }), { floor: true, at: [0, 0.012, (doorZ + daisZ) / 2], receive: true, parent: scene });
  const floor = K.plane(wallX * 2, len, K.toon(0xffffff, { map: floorTex() }), { floor: true, at: [0, 0, cz] }); floor.receiveShadow = true; scene.add(floor);
  // dais: three steps, red sides with gold edge
  for (let i = 0; i < 3; i++) K.box(12 - i * 1.6, 0.22 * (i + 1), 3.6 - i * 0.7, i === 2 ? '#B51A1A' : '#E8E1D2', { at: [0, 0, daisZ - 1.6 - i * 0.35], parent: scene, lw: 0.03 });
  K.box(10, 0.06, 0.08, '#F2C14E', { at: [0, 0.66, daisZ - 0.6], parent: scene, edge: false });
  // throne: wide seat, high carved back, gold arms
  const th = K.group({ at: [0, 0.66, throneZ], parent: scene });
  K.box(2.6, 0.7, 1.4, '#C41E1E', { parent: th });
  K.box(2.4, 0.12, 1.3, '#F2C14E', { at: [0, 0.7, 0.02], parent: th });
  K.box(3.0, 2.6, 0.35, '#C41E1E', { at: [0, 0.7, -0.6], parent: th });
  K.box(2.4, 2.0, 0.05, '#F2C14E', { at: [0, 1.0, -0.4], parent: th, lw: 0.02 });
  K.sphere(0.32, '#F7D35A', { at: [0, 2.05, -0.36], parent: th, sy: 0.4 });
  for (const s of [-1, 1]) { K.box(0.3, 1.1, 1.4, '#F2C14E', { at: [s * 1.35, 0.4, 0], parent: th }); K.sphere(0.2, '#F7D35A', { at: [s * 1.35, 1.62, 0.6], parent: th }); K.box(0.5, 0.5, 0.42, '#F2C14E', { at: [s * 1.45, 3.1, -0.6], parent: th }); }
  // heir chair 太子 (screen right of the throne), its plaque on a stand
  const heir = K.group({ at: [3.6, 0, daisZ + 0.6], parent: scene, ry: -0.35 });
  K.box(0.9, 0.5, 0.8, '#C41E1E', { parent: heir }); K.box(0.95, 1.2, 0.14, '#C41E1E', { at: [0, 0.5, -0.36], parent: heir });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) K.box(0.08, 0.5, 0.08, '#7A1010', { at: [sx * 0.38, 0, sz * 0.32], parent: heir, lw: 0.02 });
  const heirSign = K.sign('太子', 0.9, 0.42, { sub: 'HEIR', bg: '#C41E1E', fg: '#F7D35A', frame: '#F2C14E', at: [0, 1.95, -0.36], parent: heir, px: 512 });
  K.cyl(0.03, 0.03, 0.3, '#7A4E2D', { at: [0, 1.7, -0.36], parent: heir, hull: false });
  // back wall: teal panels in red frames, frieze of gold circles, the 正大光明 board
  const back = K.group({ at: [0, 0, throneZ - 3.2], parent: scene });
  const swirl = swirlTex('#2F6E6A', '#F2C14E', '#C41E1E');
  for (let i = -4; i <= 4; i++) { const p = K.plane(2.1, 3.4, K.toon(0xffffff, { map: swirl }), { at: [i * 2.15, 3.1, 0.06], parent: back }); }
  K.box(wallX * 2, 11, 0.4, '#8E1414', { at: [0, 0, -0.2], parent: back, lw: 0.04 });
  const frieze = K.tex(1024, 128, (c, w, h) => { c.fillStyle = '#1F3F8F'; c.fillRect(0, 0, w, h); c.strokeStyle = '#F2C14E'; c.lineWidth = 9; for (let x = 40; x < w; x += 82) { c.beginPath(); c.arc(x, h / 2, 30, 0, 7); c.stroke(); } c.fillStyle = '#F2C14E'; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10); }, { repeat: [3, 1] });
  K.plane(wallX * 2, 1.0, K.toon(0xffffff, { map: frieze }), { at: [0, 8.4, 0.08], parent: back });
  const board = K.sign('正大光明', 5.4, 1.45, { sub: 'HONEST & BRIGHT', at: [0, 5.9, 0.35], parent: back, depth: 0.25 });
  // columns with gold dragons, two rows
  const dtex = dragonTex();
  const cols = [];
  for (const s of [-1, 1]) for (let z = 7; z > throneZ - 2; z -= 5.2) cols.push(K.column(0.48, 9, '#C41E1E', { at: [s * colX, 0, z], parent: scene, map: dtex }));
  // side walls: red with teal window panels; ceiling beams; lanterns
  for (const s of [-1, 1]) {
    K.box(0.4, 10, len, '#A51717', { at: [s * wallX, 0, cz], parent: scene, lw: 0.04 });
    for (let z = 6; z > throneZ; z -= 5.2) K.plane(2.6, 3.6, K.toon(0xffffff, { map: swirl }), { at: [s * (wallX - 0.22), 3.2, z - 2.6], ry: -s * Math.PI / 2, parent: scene });
  }
  K.box(wallX * 2, 0.4, len, '#7d1212', { at: [0, 9.6, cz], parent: scene, lw: 0.04 });
  for (let z = 8; z > throneZ - 2; z -= 2.6) K.box(wallX * 2, 0.35, 0.35, '#2F6E6A', { at: [0, 9.2, z], parent: scene, lw: 0.03 });
  const lanterns = [];
  for (const s of [-1, 1]) for (let z = 4.4; z > throneZ; z -= 5.2) lanterns.push(K.lantern(0.42, { at: [s * (colX - 1.6), 6.6, z], parent: scene }));
  // the doors (interior side) at z = doorZ
  const doors = [];
  K.box(wallX * 2, 10, 0.5, '#A51717', { at: [0, 0, doorZ + 0.5], parent: scene, lw: 0.04 });
  for (const s of [-1, 1]) {
    const pivot = K.group({ at: [s * 2.4, 0, doorZ + 0.2], parent: scene });
    const leaf = K.box(2.4, 5.6, 0.2, '#C41E1E', { at: [-s * 1.2, 0, 0], parent: pivot });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) K.sphere(0.07, '#F2C14E', { at: [-s * 1.2 + (i - 1.5) * 0.45, 1.2 + j * 0.8, -0.13], parent: pivot, seg: 8, hw: 0.012 });
    doors.push(pivot);
  }
  // jungle dressing: banks of green bushes with big blossoms along both walls (instanced)
  const N = 260, bushG = new THREE.IcosahedronGeometry(0.75, 1), blossomG = new THREE.SphereGeometry(0.34, 12, 8);
  const bush = new THREE.InstancedMesh(bushG, K.toon('#2E8B3A'), N); bush.castShadow = true; bush.receiveShadow = true;
  const blossom = new THREE.InstancedMesh(blossomG, new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: K.toon('#fff').gradientMap }), N * 2);
  const BL = [];
  const FL = ['#F06FA8', '#E2372B', '#F7D35A', '#FFFFFF', '#C9A0F0', '#F28C3A', '#F48FB1'];
  const dummy = new THREE.Object3D();
  let k = 0;
  for (let i = 0; i < N; i++) {
    const s = i % 2 ? 1 : -1, z = 8 - M.hash01(i, 71) * 26, x = s * (5.2 + M.hash01(i, 72) * 3.8);
    const y = 0.4 + M.hash01(i, 73) * 1.6, sc = 0.8 + M.hash01(i, 74) * 0.9;
    dummy.position.set(x, y, z); dummy.scale.setScalar(sc); dummy.rotation.set(0, M.hash01(i, 75) * 6, 0); dummy.updateMatrix(); bush.setMatrixAt(i, dummy.matrix);
    for (let j = 0; j < 2; j++) {
      const bx = x + (M.hash01(i * 3 + j, 76) - 0.5) * sc, by = y + 0.45 * sc + M.hash01(i * 3 + j, 77) * 0.3, bz = z + (M.hash01(i * 3 + j, 78) - 0.5) * sc;
      BL.push([bx, by, bz, sc * (0.9 + M.hash01(i * 3 + j, 79) * 0.6)]);
      blossom.setColorAt(k, new THREE.Color(FL[(i * 2 + j) % FL.length]));
      k++;
    }
  }
  blossom.instanceColor.needsUpdate = true;
  scene.add(bush, blossom);
  // pedestal for the porcelain pot (finale)
  const pedestal = K.group({ at: [-2.2, 0.66, daisZ - 0.2], parent: scene });
  K.box(1.0, 1.0, 1.0, '#C41E1E', { parent: pedestal });
  K.box(1.15, 0.12, 1.15, '#F2C14E', { at: [0, 1.0, 0], parent: pedestal });
  K.box(1.15, 0.12, 1.15, '#F2C14E', { parent: pedestal });
  // warm point lights at the lanterns (cheap: 2)
  const p1 = new THREE.PointLight(0xffb36b, 30, 18, 1.6); p1.position.set(0, 6, -6); scene.add(p1);
  const p2 = new THREE.PointLight(0xffb36b, 25, 18, 1.6); p2.position.set(0, 6, 4); scene.add(p2);

  function update(t, u, o = {}) {
    G.lookFrom(camera, o.cam ?? [0, 1.6, 6], o.at ?? [0, 2, -18], o.roll ?? 0);
    camera.fov = o.fov ?? 40; camera.updateProjectionMatrix();
    K.sunAt(L, o.at ?? [0, 0, -10], [-12, 30, 18], 26);
    const j = o.jungle ?? 0, wilt = o.wilt ?? 0;
    bush.visible = blossom.visible = j > 0;
    if (j > 0) {
      BL.forEach(([x, y, z, sc], i) => {
        const fall = M.clamp(wilt * 1.6 - M.hash01(i, 80) * 0.6);
        dummy.position.set(x, y - fall * (y - 0.15), z + fall * 0.3);
        dummy.scale.set(sc, sc * (1 - 0.55 * M.clamp(wilt * 2)), sc);
        dummy.rotation.set(fall * 1.3, 0, 0); dummy.updateMatrix(); blossom.setMatrixAt(i, dummy.matrix);
      });
      blossom.instanceMatrix.needsUpdate = true;
      blossom.material.color.setRGB(1 - wilt * 0.35, 1 - wilt * 0.45, 1 - wilt * 0.5);
      bush.material.color.set(wilt > 0 ? new THREE.Color('#2E8B3A').lerp(new THREE.Color('#8C7A3A'), wilt) : '#2E8B3A');
    }
    pedestal.visible = !!o.pedestal;
    heirSign.visible = o.heir !== false;
    const open = o.doors ?? 0;
    doors.forEach((d, i) => { d.rotation.y = (i ? -1 : 1) * open * 1.6; });
    p1.intensity = 30 * (o.warm ?? 1); p2.intensity = 25 * (o.warm ?? 1);
  }
  return { scene, camera, update, L, heir, board };
}
