// 3D-аудитория-амфитеатр: геометрия, процедурные текстуры, свет, лучи, пыль.
import * as THREE from './vendor/three.module.min.js';

export const ROWS = 6, Z0 = 3.4, RD = 1.1, RH = 0.42, XS = [-4.2, -3.2, -2.2, -1.2, 1.2, 2.2, 3.2, 4.2];
export const rowY = r => RH * r, rowZ = r => Z0 + r * RD;
export const seat = (r, s) => new THREE.Vector3(XS[s], rowY(r) + 0.45, rowZ(r) + 0.86);
export const BOARD = { x0: -3.9, x1: 3.9, y0: 0.7, y1: 2.86, z: 0.035 };

const R = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }

function woodCanvas(base = [196, 140, 74], seed = 1, planks = 4) {
  return cv(512, 512, (c, w, h) => {
    for (let p = 0; p < planks; p++) {
      const y0 = p * h / planks, k = 0.88 + R(seed + p) * 0.2;
      c.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`; c.fillRect(0, y0, w, h / planks);
      for (let i = 0; i < 26; i++) {
        const yy = y0 + R(seed * 7 + p * 31 + i) * h / planks, a = 0.05 + R(i + p) * 0.1;
        c.strokeStyle = `rgba(70,35,10,${a})`; c.lineWidth = 1 + R(i * 3 + p) * 2; c.beginPath();
        for (let x = 0; x <= w; x += 16) c.lineTo(x, yy + Math.sin(x * 0.012 + i + p) * 3 + Math.sin(x * 0.05 + i) * 1);
        c.stroke();
      }
      c.fillStyle = 'rgba(40,20,5,.55)'; c.fillRect(0, y0, w, 2);
    }
  });
}
function panelCanvas() { // фасад парты с филёнками
  return cv(1024, 256, (c, w, h) => {
    c.drawImage(woodCanvas([186, 128, 64], 9, 2), 0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = 18 + i * w / 4, pw = w / 4 - 36;
      c.strokeStyle = 'rgba(60,30,8,.75)'; c.lineWidth = 6; c.strokeRect(x, 28, pw, h - 56);
      c.strokeStyle = 'rgba(255,215,150,.35)'; c.lineWidth = 3; c.strokeRect(x + 6, 34, pw - 12, h - 68);
      const g = c.createLinearGradient(0, 34, 0, h - 34); g.addColorStop(0, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(255,220,160,.08)'); c.fillStyle = g; c.fillRect(x + 8, 36, pw - 16, h - 72);
    }
  });
}
function carpetCanvas() {
  return cv(256, 512, (c, w, h) => {
    c.fillStyle = '#1f4a39'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(${R(i) > .5 ? '255,255,255' : '0,0,0'},${0.04 + R(i * 3) * 0.06})`; c.fillRect(R(i * 7) * w, R(i * 11) * h, 2, 2); }
    c.fillStyle = '#d8b13c'; c.fillRect(22, 0, 10, h); c.fillRect(w - 32, 0, 10, h);
    for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(216,177,60,.35)'; c.beginPath(); c.moveTo(w / 2, y + 12); c.lineTo(w / 2 + 16, y + 32); c.lineTo(w / 2, y + 52); c.lineTo(w / 2 - 16, y + 32); c.fill(); }
  });
}
function wallCanvas() {
  return cv(512, 512, (c, w, h) => {
    c.fillStyle = '#2a6f6c'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const cx = x * 64 + (y % 2) * 32, cy = y * 64;
      c.fillStyle = 'rgba(120,200,180,.10)'; c.beginPath(); c.moveTo(cx, cy - 10); c.lineTo(cx + 8, cy); c.lineTo(cx, cy + 10); c.lineTo(cx - 8, cy); c.fill();
    }
    for (let i = 0; i < 3000; i++) { c.fillStyle = `rgba(0,0,0,${R(i) * 0.06})`; c.fillRect(R(i * 5) * w, R(i * 9) * h, 3, 3); }
  });
}
function parquetCanvas() {
  return cv(512, 512, (c, w, h) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const k = 0.85 + R(x * 13 + y * 7) * 0.25, ox = (y % 2) * 64;
      c.fillStyle = `rgb(${170 * k},${110 * k},${58 * k})`; c.fillRect(x * 128 + ox - 128, y * 64, 128, 64); c.fillRect(x * 128 + ox, y * 64, 128, 64);
      c.strokeStyle = 'rgba(50,25,8,.6)'; c.lineWidth = 2; c.strokeRect(x * 128 + ox, y * 64, 128, 64); c.strokeRect(x * 128 + ox - 128, y * 64, 128, 64);
      for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(80,40,10,.12)'; c.beginPath(); const yy = y * 64 + 8 + i * 12; c.moveTo(x * 128 + ox - 128, yy); c.lineTo(x * 128 + ox + 128, yy + 2); c.stroke(); }
    }
  });
}
function boardCanvas() {
  return cv(2048, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#24503a'); g.addColorStop(1, '#1d442f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { // стёртые разводы
      const x = R(i) * w, y = R(i * 3) * h, rr = 60 + R(i * 5) * 200;
      const gg = c.createRadialGradient(x, y, 0, x, y, rr); gg.addColorStop(0, 'rgba(220,235,220,.06)'); gg.addColorStop(1, 'rgba(220,235,220,0)'); c.fillStyle = gg; c.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
    }
    c.strokeStyle = 'rgba(235,240,230,.07)'; c.lineWidth = 3; c.font = '600 46px serif';
    [[1300, 120, 90], [1650, 320, 60], [980, 400, 50]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, r * 1.6, r, 0.3, 0, 7); c.stroke(); });
    c.fillStyle = 'rgba(235,240,230,.08)'; c.fillText("f'(x) = lim  Δy/Δx", 1180, 230); c.fillText('a² + b² = c²', 1560, 110); c.fillText('S = πr²', 1500, 440); c.fillText('t = √(2h/g)', 900, 90);
    for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(255,255,255,${R(i) * 0.035})`; c.fillRect(R(i * 7) * w, R(i * 13) * h, 2, 2); }
  });
}
function posterCanvas(k) {
  return cv(256, 320, (c, w, h) => {
    c.fillStyle = '#efe6cf'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a3226'; c.lineWidth = 4;
    if (k === 0) { c.beginPath(); c.moveTo(40, 260); c.lineTo(220, 260); c.lineTo(60, 60); c.closePath(); c.stroke(); c.beginPath(); c.arc(40, 260, 30, -0.9, 0); c.stroke(); }
    if (k === 1) { c.beginPath(); c.arc(128, 160, 85, 0, 7); c.stroke(); c.beginPath(); c.moveTo(43, 160); c.lineTo(213, 160); c.moveTo(128, 160); c.lineTo(188, 100); c.stroke(); }
    if (k === 2) { c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(30 + i * 25, 40); c.lineTo(30 + i * 25, 280); c.moveTo(30, 40 + i * 30); c.lineTo(230, 40 + i * 30); c.stroke(); } c.lineWidth = 4; c.beginPath(); c.moveTo(30, 280); c.quadraticCurveTo(130, 20, 230, 200); c.stroke(); }
    if (k === 3) { c.strokeRect(60, 110, 110, 110); c.beginPath(); c.moveTo(60, 110); c.lineTo(100, 70); c.lineTo(210, 70); c.lineTo(170, 110); c.moveTo(210, 70); c.lineTo(210, 180); c.lineTo(170, 220); c.stroke(); }
    c.strokeStyle = '#6b4a22'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
  });
}
function gradCanvas(stops, w = 64, h = 256, radial = false) {
  return cv(w, h, (c) => {
    const g = radial ? c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2) : c.createLinearGradient(0, 0, 0, h);
    stops.forEach(([o, col]) => g.addColorStop(o, col)); c.fillStyle = g; c.fillRect(0, 0, w, h);
  });
}

export function buildRoom(scene) {
  const M = {
    wood: new THREE.MeshStandardMaterial({ map: tex(woodCanvas([200, 142, 76], 3), 2, 1), roughness: 0.55 }),
    deskTop: new THREE.MeshStandardMaterial({ map: tex(woodCanvas([210, 150, 82], 5), 4, 0.5), roughness: 0.35, metalness: 0.0 }),
    panel: new THREE.MeshStandardMaterial({ map: tex(panelCanvas(), 1, 1), roughness: 0.5 }),
    dark: new THREE.MeshStandardMaterial({ map: tex(woodCanvas([120, 72, 36], 11), 2, 2), roughness: 0.6 }),
    riser: new THREE.MeshStandardMaterial({ map: tex(woodCanvas([150, 96, 48], 17), 6, 0.5), roughness: 0.6 }),
    carpet: new THREE.MeshStandardMaterial({ map: tex(carpetCanvas(), 1, 3), roughness: 0.95 }),
    wall: new THREE.MeshStandardMaterial({ map: tex(wallCanvas(), 4, 3), roughness: 0.9 }),
    wainscot: new THREE.MeshStandardMaterial({ map: tex(panelCanvas(), 5, 1), roughness: 0.55 }),
    parquet: new THREE.MeshStandardMaterial({ map: tex(parquetCanvas(), 5, 2), roughness: 0.32 }),
    board: new THREE.MeshStandardMaterial({ map: tex(boardCanvas(), 1, 1), roughness: 0.92 }),
    ceil: new THREE.MeshStandardMaterial({ map: tex(woodCanvas([110, 66, 32], 23), 3, 3), roughness: 0.7 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc79a45, roughness: 0.3, metalness: 0.85 }),
  };
  const box = (w, h, d, mat, x, y, z, cast = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  const plane = (w, h, mat, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; scene.add(m); return m; };
  const W2 = 5.3, BACK = Z0 + ROWS * RD + 0.4, CEIL = 6.6;
  // пол перед доской, стены, потолок
  plane(2 * W2, Z0 + 0.2, M.parquet, 0, 0, (Z0 + 0.2) / 2, 0, -Math.PI / 2);
  plane(2 * W2, CEIL, M.wall, 0, CEIL / 2, 0);                                // передняя
  plane(2 * W2, CEIL, M.wall, 0, CEIL / 2, BACK, Math.PI);                     // задняя
  plane(BACK, CEIL, M.wall, -W2, CEIL / 2, BACK / 2, Math.PI / 2);             // левая
  plane(BACK, CEIL, M.wall, W2, CEIL / 2, BACK / 2, -Math.PI / 2);             // правая
  plane(2 * W2, BACK, M.ceil, 0, CEIL, BACK / 2, 0, Math.PI / 2);
  for (let i = 0; i < 7; i++) box(2 * W2, 0.22, 0.25, M.dark, 0, CEIL - 0.11, 0.6 + i * 1.55, false);
  for (let i = 0; i < 4; i++) box(0.22, 0.2, BACK, M.dark, -3.9 + i * 2.6, CEIL - 0.1, BACK / 2, false);
  // панели (wainscot) вдоль стен у передней зоны
  box(2 * W2, 0.74, 0.04, M.wainscot, 0, 0.37, 0.02, false);
  // доска
  box(BOARD.x1 - BOARD.x0 + 0.24, BOARD.y1 - BOARD.y0 + 0.24, 0.05, M.dark, 0, (BOARD.y0 + BOARD.y1) / 2, 0.03);
  plane(BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0, M.board, 0, (BOARD.y0 + BOARD.y1) / 2, BOARD.z + 0.03);
  box(BOARD.x1 - BOARD.x0 + 0.1, 0.05, 0.14, M.wood, 0, BOARD.y0 - 0.06, 0.1);
  const chalkM = new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.9 });
  [[-1.2, 0], [-0.9, 0.3], [1.4, 0.1]].forEach(([x, r]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.08, 8), chalkM); m.rotation.set(0, r, Math.PI / 2); m.position.set(x, BOARD.y0 - 0.025, 0.12); scene.add(m); });
  box(0.16, 0.05, 0.07, new THREE.MeshStandardMaterial({ color: 0x3b3b40, roughness: 1 }), 0.6, BOARD.y0 - 0.01, 0.11);
  // часы над доской
  const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 40), new THREE.MeshStandardMaterial({ map: tex(cv(256, 256, (c) => { c.fillStyle = '#f4ecd8'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill(); c.strokeStyle = '#3a2a18'; c.lineWidth = 14; c.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; c.lineWidth = 6; c.beginPath(); c.moveTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); c.lineTo(128 + Math.cos(a) * 115, 128 + Math.sin(a) * 115); c.stroke(); } c.lineWidth = 8; c.beginPath(); c.moveTo(128, 128); c.lineTo(128, 60); c.moveTo(128, 128); c.lineTo(180, 140); c.stroke(); })), roughness: 0.4 }));
  clk.rotation.x = Math.PI / 2; clk.position.set(0.9, 3.55, 0.05); scene.add(clk);
  // стол учителя
  box(1.6, 0.06, 0.75, M.deskTop, 2.75, 0.78, 1.25); box(1.6, 0.72, 0.05, M.panel, 2.75, 0.39, 1.6); box(0.05, 0.72, 0.7, M.wood, 1.98, 0.39, 1.25); box(0.05, 0.72, 0.7, M.wood, 3.52, 0.39, 1.25);
  const book = (x, z, c, h) => box(0.28, h, 0.2, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }), x, 0.81 + h / 2, z);
  book(2.4, 1.2, 0x7a2a22, 0.05); book(2.42, 1.2, 0x2a4a6a, 0.04).position.y = 0.865; book(3.1, 1.3, 0x3d5a2a, 0.06);
  // ярусы, парты, скамьи
  const rows = [];
  for (let r = 0; r < ROWS; r++) {
    const y = rowY(r), z = rowZ(r);
    if (r > 0) { box(2 * W2, y, BACK - z, M.riser, 0, y / 2, z + (BACK - z) / 2, false); }
    const desk = [];
    [-1, 1].forEach(sd => {
      const cx = sd * 2.95, w = 4.5;
      desk.push(box(w, 0.05, 0.46, M.deskTop, cx, y + 0.79, z + 0.3));
      desk.push(box(w, 0.74, 0.05, M.panel, cx, y + 0.395, z + 0.08));
      box(w, 0.06, 0.3, M.wood, cx, y + 0.42, z + 0.9);
      box(w, 0.5, 0.05, M.dark, cx, y + 0.7, z + 1.08);
      box(w, 0.36, 0.05, M.dark, cx, y + 0.2, z + 0.82, false);
      // тетради/книги на партах
      for (let s = 0; s < 4; s++) if (R(r * 9 + s + sd * 4) > 0.35) { const b = box(0.24, 0.015, 0.17, new THREE.MeshStandardMaterial({ color: [0xe9e2cf, 0x3d6b4a, 0x8a3b2a, 0x2e4a74][Math.floor(R(r * 3 + s) * 4)], roughness: 0.8 }), sd * (1.2 + s) + (R(s + r) - 0.5) * 0.2, y + 0.82, z + 0.32); b.rotation.y = (R(r + s * 3) - 0.5) * 0.5; }
    });
    rows.push(desk);
    // проход: ступени с дорожкой
    for (let k = 0; k < 2; k++) {
      const sy = y + (k ? RH / 2 : 0), sz = z + (k ? RD / 2 : 0);
      if (r === 0 && k === 0) continue;
      box(1.3, RH / 2, RD / 2, M.riser, 0, sy - RH / 4 + (k ? 0 : 0), sz + RD / 4, false).visible = false;
      plane(1.2, RD / 2, M.carpet, 0, sy + 0.005, sz + RD / 4, 0, -Math.PI / 2);
      plane(1.2, RH / 2, M.carpet, 0, sy - RH / 4, sz + 0.002);
    }
    // перила прохода
    [-0.66, 0.66].forEach(x => box(0.06, 0.95, 0.06, M.dark, x, y + 0.48, z + 0.05));
  }
  // дорожка у доски и наверху
  plane(1.2, Z0, M.carpet, 0, 0.004, Z0 / 2, 0, -Math.PI / 2);
  // задняя дверь
  box(1.15, 2.3, 0.08, M.dark, 0, rowY(ROWS - 1) + 1.15, BACK - 0.05);
  box(1.0, 2.15, 0.05, new THREE.MeshStandardMaterial({ map: tex(panelCanvas(), 0.5, 2), roughness: 0.5 }), 0, rowY(ROWS - 1) + 1.1, BACK - 0.1);
  // постеры
  const posters = [];
  [[-3, 4.4, BACK - 0.03, Math.PI, 0], [-1.4, 4.6, BACK - 0.03, Math.PI, 1], [1.6, 4.6, BACK - 0.03, Math.PI, 2], [3.2, 4.4, BACK - 0.03, Math.PI, 3],
   [W2 - 0.03, 3.6, 5.2, -Math.PI / 2, 1], [W2 - 0.03, 4.2, 8.3, -Math.PI / 2, 0], [-2.4 + 6.4, 3.4, 0.03, 0, 3], [-4.6, 3.4, 0.03, 0, 2]].forEach(([x, y, z, ry, k]) => {
    posters.push(plane(0.72, 0.9, new THREE.MeshStandardMaterial({ map: tex(posterCanvas(k)), roughness: 0.85 }), x, y, z, ry));
  });
  // окна слева (светящиеся), лучи
  const winM = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });
  [1.6, 5.0, 8.4].forEach(z => {
    const m = plane(1.3, 2.8, winM, -W2 + 0.02, 3.4, z, Math.PI / 2); m.receiveShadow = false;
    box(0.12, 2.9, 0.12, M.dark, -W2 + 0.06, 3.4, z, false); box(0.12, 0.1, 1.35, M.dark, -W2 + 0.06, 3.0, z, false); box(0.12, 0.1, 1.35, M.dark, -W2 + 0.06, 4.0, z, false);
  });
  // светильники
  const lampGlow = [];
  const bulbM = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  [[-2.6, 2.2], [2.6, 2.2], [-2.6, 6.0], [2.6, 6.0]].forEach(([x, z]) => {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.0, 6), M.dark); cord.position.set(x, CEIL - 0.5, z); scene.add(cord);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 32, 1, true), M.brass); shade.position.set(x, CEIL - 1.1, z); shade.material.side = THREE.DoubleSide; scene.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), bulbM); bulb.position.set(x, CEIL - 1.2, z); scene.add(bulb);
    lampGlow.push(new THREE.Vector3(x, CEIL - 1.22, z));
  });
  // свет
  scene.add(new THREE.HemisphereLight(0xffe7c4, 0x4a2c16, 0.9));
  const sun = new THREE.DirectionalLight(0xffd59a, 2.6); sun.position.set(-11, 8.5, 3.5); sun.target.position.set(1, 0, 5.5); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; scene.add(sun);
  const p1 = new THREE.PointLight(0xffc27a, 9, 9, 1.6); p1.position.set(0, 4.8, 2.4); scene.add(p1);
  const p2 = new THREE.PointLight(0xffc27a, 7, 9, 1.6); p2.position.set(0, 4.8, 6.6); scene.add(p2);
  const front = new THREE.PointLight(0xffe0b0, 7, 7, 1.4); front.position.set(-1.6, 2.4, 2.4); scene.add(front);
  // лучи солнца: аддитивные полупрозрачные плоскости
  const beamTex = tex(gradCanvas([[0, 'rgba(255,225,160,0.0)'], [0.15, 'rgba(255,225,160,0.55)'], [1, 'rgba(255,225,160,0)']], 32, 256), 1, 1);
  const beamTexX = tex(cv(256, 32, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }));
  const beams = [];
  [1.6, 5.0, 8.4].forEach((z, i) => {
    for (let k = 0; k < 2; k++) {
      const mat = new THREE.MeshBasicMaterial({ map: beamTex, alphaMap: beamTexX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.11, side: THREE.DoubleSide, toneMapped: false });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 9), mat);
      m.position.set(-W2 + 3.6, 1.9, z + 0.2 + k * 0.3); m.rotation.set(0, k ? 0.25 : -0.15, -0.95);
      scene.add(m); beams.push(m);
    }
  });
  // пыль в лучах
  const N = 900, pos = new Float32Array(N * 3), base = [];
  for (let i = 0; i < N; i++) { base.push([-W2 + 0.3 + R(i) * 8.5, 0.6 + R(i * 3) * 4.6, 0.4 + R(i * 7) * 9.4, R(i * 11)]); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dotTex = tex(gradCanvas([[0, 'rgba(255,240,210,1)'], [1, 'rgba(255,240,210,0)']], 32, 32, true));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.022, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7, color: 0xffe6b0, toneMapped: false }));
  scene.add(dust);
  const updDust = t => { for (let i = 0; i < N; i++) { const b = base[i]; pos[i * 3] = b[0] + Math.sin(t * 0.21 + b[3] * 40) * 0.25; pos[i * 3 + 1] = b[1] + ((t * 0.05 * (0.3 + b[3])) % 1) * 0.4 - 0.2 + Math.sin(t * 0.3 + i) * 0.05; pos[i * 3 + 2] = b[2] + Math.cos(t * 0.17 + b[3] * 30) * 0.2; } dg.attributes.position.needsUpdate = true; };
  // ореолы ламп (спрайты)
  const haloTex = tex(gradCanvas([[0, 'rgba(255,214,140,0.95)'], [0.25, 'rgba(255,190,110,0.35)'], [1, 'rgba(255,170,90,0)']], 128, 128, true));
  lampGlow.forEach(p => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.85 })); s.position.copy(p); s.scale.set(1.3, 1.3, 1); scene.add(s); });
  scene.traverse(o => { if (o.isLight) o.layers.enableAll(); });
  return { M, rows, beams, updDust, sun, posters, BACK, CEIL, W2 };
}
