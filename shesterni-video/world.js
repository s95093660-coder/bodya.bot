// 3D-мир «Сотая шестерёнка»: цех (кирпич, высокие окна, ёлочка-пол, тёмно-синие балки) с рядом из 100 золотых шестерёнок,
// и улица: холм на закате с заводом, который катится. Процедурные текстуры, контуры, свет.
import * as THREE from './vendor/three.module.min.js';

const R = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function tex(c, rx = 1, ry = 1, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; }
const INKC = 0x16110d;
export const lineMat = new THREE.LineBasicMaterial({ color: INKC });
export function outline(mesh, ang = 30, mat = lineMat) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, ang), mat); mesh.add(l); return l; }

// ---------- текстуры ----------
function brickCanvas(dark = 0) {
  return cv(512, 512, (c, w, h) => {
    c.fillStyle = '#d6bf9c'; c.fillRect(0, 0, w, h);
    const bw = 64, bh = 26;
    for (let y = 0; y < h / bh; y++) for (let x = -1; x < w / bw + 1; x++) {
      const ox = (y % 2) * bw / 2, k = R(x * 17 + y * 31), l = 36 + k * 12 - dark * 10;
      c.fillStyle = `hsl(${9 + R(x + y * 7) * 10},${52 + R(y * 3 + x) * 14}%,${l}%)`;
      c.fillRect(x * bw + ox + 3, y * bh + 3, bw - 6, bh - 6);
      c.fillStyle = 'rgba(255,220,180,.13)'; c.fillRect(x * bw + ox + 3, y * bh + 3, bw - 6, 4);
      c.fillStyle = 'rgba(60,15,5,.18)'; c.fillRect(x * bw + ox + 3, y * bh + bh - 7, bw - 6, 4);
    }
    for (let i = 0; i < 5000; i++) { c.fillStyle = `rgba(${R(i) > .5 ? '255,230,200' : '40,10,0'},${R(i * 3) * 0.12})`; c.fillRect(R(i * 7) * w, R(i * 11) * h, 2, 2); }
  });
}
function floorCanvas() { // жёлтая брусчатка «ёлочкой»
  return cv(512, 512, (c, w, h) => {
    c.fillStyle = '#9b6a2a'; c.fillRect(0, 0, w, h);
    const W = 64, H = 32;
    for (let col = 0; col < w / W; col++) for (let r = -2; r < h / H + 2; r++) {
      const d = col % 2 ? 1 : -1, x0 = col * W, y0 = r * H + (col % 2 ? H / 2 : 0);
      const k = R(col * 13 + r * 7), L = 54 + k * 12;
      c.fillStyle = `hsl(${38 + R(col + r * 3) * 6},${62 + k * 10}%,${L}%)`;
      c.beginPath(); c.moveTo(x0 + 2, y0 + 2); c.lineTo(x0 + W - 2, y0 + 2 + d * W * 0.5); c.lineTo(x0 + W - 2, y0 + H - 2 + d * W * 0.5); c.lineTo(x0 + 2, y0 + H - 2); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,250,220,.18)'; c.beginPath(); c.moveTo(x0 + 2, y0 + 2); c.lineTo(x0 + W - 2, y0 + 2 + d * W * 0.5); c.lineTo(x0 + W - 2, y0 + 6 + d * W * 0.5); c.lineTo(x0 + 2, y0 + 6); c.fill();
    }
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(80,40,0,${R(i * 3) * 0.1})`; c.fillRect(R(i * 7) * w, R(i * 11) * h, 2, 2); }
  });
}
function windowCanvas() {
  return cv(256, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff8e6'); g.addColorStop(0.6, '#ffe7b4'); g.addColorStop(1, '#f6c987'); c.fillStyle = g;
    c.beginPath(); c.moveTo(14, h - 10); c.lineTo(14, 128); c.arc(w / 2, 128, w / 2 - 14, Math.PI, 0); c.lineTo(w - 14, h - 10); c.closePath(); c.fill();
    c.strokeStyle = '#26314a'; c.lineWidth = 14; c.stroke();
    c.lineWidth = 7; c.beginPath(); c.moveTo(w / 2, 22); c.lineTo(w / 2, h - 10); for (let y = 128; y < h; y += 92) { c.moveTo(14, y); c.lineTo(w - 14, y); } c.stroke();
    c.beginPath(); c.arc(w / 2, 128, 46, Math.PI, 0); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(40, 420); c.lineTo(80, 180); c.lineTo(96, 180); c.lineTo(56, 420); c.fill();
  });
}
function clockCanvas() {
  return cv(256, 256, (c, w, h) => {
    c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = '#2c2a28'; c.stroke();
    c.fillStyle = '#2c2a28'; c.font = '600 30px serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((s, i) => { const a = i / 12 * Math.PI * 2 - Math.PI / 2; c.fillText(s, 128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); });
  });
}
function tagCanvas(n) {
  return cv(128, 80, (c, w, h) => { c.fillStyle = '#fbf6e8'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = '#1c1712'; c.stroke(); c.fillStyle = '#1c1712'; c.font = '900 50px Subs'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n), w / 2, h / 2 + 3); });
}
function beamCanvas() { // жёлтая база с надписью «1 000 000 …»
  return cv(2048, 64, (c, w, h) => {
    c.fillStyle = '#f0b62c'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, h - 10, w, 10); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, 0, w, 6);
    c.fillStyle = '#1c1712'; c.font = '900 40px Subs'; c.textBaseline = 'middle'; c.fillText('1 ' + '0'.repeat(120), 16, h / 2 + 2);
  });
}
function crackCanvas() {
  return cv(512, 512, (c, w, h) => {
    c.strokeStyle = '#120a06'; c.lineCap = 'round';
    const br = (x, y, a, l, wd, d) => { if (d > 6 || l < 6) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2); c.stroke(); br(x2, y2, a + (R(d * 7 + x) - .5) * 0.9, l * 0.82, wd * 0.8, d + 1); if (R(x * 3 + d) > 0.45) br(x2, y2, a + (R(y + d) > .5 ? 0.9 : -0.9), l * 0.6, wd * 0.65, d + 2); };
    for (let k = 0; k < 9; k++) br(256, 256, k / 9 * Math.PI * 2 + R(k) * 0.4, 46, 7, 0);
  });
}
function glowCanvas(col = '255,200,120') { return cv(128, 128, (c, w, h) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(0.35, `rgba(${col},.45)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, w, h); }); }
function blurDiscCanvas() { // размазанная шестерёнка (вращение): кольцо зубьев + концентрические полосы
  return cv(256, 256, (c, w, h) => {
    for (let r = 128; r > 0; r -= 2) { const k = r / 128; const a = k > 0.86 ? 0.55 : k > 0.8 ? 0.95 : k > 0.25 ? 0.5 + 0.25 * Math.sin(r * 0.7) : 0.95; c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(128, 128, 12, 0, 7); c.fill();
  });
}

// ---------- шестерёнка ----------
function gearShape(Rr, teeth, depth, hole, spokes) {
  const s = new THREE.Shape(), N = teeth, Ri = Rr - depth;
  for (let i = 0; i < N; i++) {
    const a0 = i / N * Math.PI * 2, da = Math.PI * 2 / N;
    const pts = [[Ri, a0], [Ri, a0 + da * 0.12], [Rr, a0 + da * 0.27], [Rr, a0 + da * 0.55], [Ri, a0 + da * 0.7]];
    pts.forEach(([r, a], k) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0 && k === 0) s.moveTo(x, y); else s.lineTo(x, y); });
  }
  s.closePath();
  const hp = new THREE.Path(); hp.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(hp);
  if (spokes) { // окна между спицами
    const n = 6, rin = hole * 2.2, rout = Ri * 0.8, gap = 0.18;
    for (let k = 0; k < n; k++) {
      const a0 = k / n * Math.PI * 2 + gap, a1 = (k + 1) / n * Math.PI * 2 - gap, p = new THREE.Path();
      p.moveTo(Math.cos(a0) * rin, Math.sin(a0) * rin); p.absarc(0, 0, rout, a0, a1, false); p.lineTo(Math.cos(a1) * rin, Math.sin(a1) * rin); p.absarc(0, 0, rin, a1, a0, true);
      s.holes.push(p);
    }
  }
  return s;
}
export function makeGear(Rr, th, mat, opts = {}) {
  const teeth = opts.teeth || Math.max(10, Math.round(Rr * 36)), depth = Math.min(0.11, Rr * 0.12);
  const g = new THREE.ExtrudeGeometry(gearShape(Rr, teeth, depth, Math.max(0.008, Rr * 0.09), Rr > 0.28), { depth: th, bevelEnabled: false, curveSegments: Rr > 0.3 ? 24 : 10 });
  g.translate(0, 0, -th / 2);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true;
  if (!opts.noLine) outline(m, 35);
  return m;
}

// ---------- ЦЕХ ----------
export const ROW = { n: 100, gears: [] };
export function buildFactory(scene) {
  const world = new THREE.Group(); scene.add(world);
  const M = {
    brick: new THREE.MeshStandardMaterial({ map: tex(brickCanvas(), 17, 5), roughness: 0.85 }),
    brickS: new THREE.MeshStandardMaterial({ map: tex(brickCanvas(), 0.45, 5), roughness: 0.85 }),
    floor: new THREE.MeshStandardMaterial({ map: tex(floorCanvas(), 26, 10), roughness: 0.6 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x27324c, roughness: 0.45, metalness: 0.55 }),
    yellow: new THREE.MeshStandardMaterial({ map: tex(beamCanvas(), 1, 1), roughness: 0.5 }),
    ceil: new THREE.MeshStandardMaterial({ color: 0x3a2a22, roughness: 0.9 }),
    win: new THREE.MeshBasicMaterial({ map: tex(windowCanvas()), transparent: true, toneMapped: false }),
    wood: new THREE.MeshStandardMaterial({ color: 0x8a5a2c, roughness: 0.7 }),
    axle: new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.25, metalness: 0.9 }),
    clock: new THREE.MeshBasicMaterial({ map: tex(clockCanvas()), toneMapped: false, color: 0xf0e6d0 }),
  };
  const add = (m, parent = world) => { parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, line = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (line) outline(m, 30); return add(m); };
  const plane = (w, h, mat, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; return add(m); };
  const X0 = -7, X1 = 28, D = 14, H = 10;
  plane(X1 - X0, D, M.floor, (X0 + X1) / 2, 0, D / 2, 0, -Math.PI / 2);
  plane(X1 - X0, H, M.brick, (X0 + X1) / 2, H / 2, 0);
  plane(D, H, M.brick, X0, H / 2, D / 2, Math.PI / 2); plane(D, H, M.brick, X1, H / 2, D / 2, -Math.PI / 2);
  plane(X1 - X0, H, M.brick, (X0 + X1) / 2, H / 2, D, Math.PI);
  plane(X1 - X0, D, M.ceil, (X0 + X1) / 2, H, D / 2, 0, Math.PI / 2);
  // окна задней стены (высокие, арочные) и левой стены
  const wins = [];
  for (let x = -4.5; x < 27; x += 4.2) { const w = plane(2.0, 4.6, M.win, x, 6.1, 0.02); wins.push(w); }
  for (let z = 2.5; z < D; z += 4) { const w = plane(2.0, 4.6, M.win, X0 + 0.02, 6.1, z, Math.PI / 2); wins.push(w); }
  // пилястры между окнами
  for (let x = -6.6; x < 28; x += 4.2) box(0.5, H, 0.25, M.brickS, x, H / 2, 0.12);
  // фермы потолка
  for (let x = X0 + 1; x < X1; x += 3.5) { box(0.22, 0.4, D, M.steel, x, H - 0.4, D / 2); }
  box(X1 - X0, 0.3, 0.3, M.steel, (X0 + X1) / 2, 8.9, 0.6);
  // часы
  const clk = new THREE.Mesh(new THREE.CircleGeometry(0.8, 48), M.clock); clk.position.set(-2.8, 3.1, 0.3); add(clk); outline(clk, 10);
  const hand = (l, w) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.02), new THREE.MeshBasicMaterial({ color: 0x1c1712 })); m.geometry.translate(0, l / 2, 0); m.position.set(-2.8, 3.1, 0.33); return add(m); };
  const hh = hand(0.45, 0.06), mh = hand(0.68, 0.04); hh.rotation.z = -1.2; mh.rotation.z = -3.4;
  // реквизит: бочки, ящики, верстак
  const barrel = (x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.95, 20), M.wood); m.position.set(x, 0.475, z); m.castShadow = m.receiveShadow = true; outline(m, 40); add(m); [0.18, 0.77].forEach(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.025, 6, 24), M.steel); r.rotation.x = Math.PI / 2; r.position.set(x, y, z); add(r); }); };
  barrel(-5.6, 1.2); barrel(-4.8, 1.0); barrel(-5.2, 1.9); barrel(25.5, 3.5);
  box(0.9, 0.8, 0.9, M.wood, -6.0, 0.4, 3.0); box(0.7, 0.6, 0.7, M.wood, -6.1, 1.1, 3.0);
  box(2.2, 0.12, 0.9, M.wood, 26.0, 0.95, 1.2); box(0.1, 0.9, 0.8, M.steel, 25.0, 0.45, 1.2); box(0.1, 0.9, 0.8, M.steel, 27.0, 0.45, 1.2);
  // лампы-абажуры
  const lampM = new THREE.MeshStandardMaterial({ color: 0x2f7a4f, roughness: 0.5, side: THREE.DoubleSide });
  const halos = [];
  for (let x = -3; x < 27; x += 6) {
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.38, 24, 1, true), lampM); sh.position.set(x, 6.6, 3.2); add(sh); outline(sh, 40);
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 3.2), M.steel); wire.position.set(x, 8.4, 3.2); add(wire);
    const hs = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(glowCanvas('255,214,150')), blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.55, toneMapped: false })); hs.scale.set(1.4, 1.4, 1); hs.position.set(x, 6.35, 3.2); add(hs); halos.push(hs);
  }

  // ---------- РЯД ШЕСТЕРЁНОК ----------
  // каждая следующая в 10 раз быстрее: шестерня i зацепляет малую шестерню (1/10) на оси i+1. Два слоя по z.
  const gearsG = new THREE.Group(); add(gearsG);
  const B0 = 1.25, K = 0.93, BMIN = 0.06, BOT = 0.62, ZL = [0.5, 0.78];
  let x = 0; const G = ROW.gears;
  const blurTex = tex(blurDiscCanvas());
  for (let i = 0; i < ROW.n; i++) {
    const B = Math.max(BMIN, B0 * Math.pow(K, i)), th = Math.min(0.12, Math.max(0.03, B * 0.13)), z = ZL[i % 2];
    const y = BOT + B;
    if (i > 0) { const pB = G[i - 1].B, d = 1.1 * pB, dy = pB - B; x += Math.sqrt(Math.max(0.0001, d * d - dy * dy)); }
    const mat = new THREE.MeshStandardMaterial({ color: 0xffc23c, roughness: 0.42, metalness: 0.18, emissive: 0x000000 });
    const grp = new THREE.Group(); grp.position.set(x, y, 0); gearsG.add(grp);
    const big = makeGear(B, th, mat); big.position.z = z; grp.add(big);
    let pin = null;
    if (i > 0) { const pr = Math.max(0.018, G[i - 1].B * 0.1); pin = makeGear(pr, Math.max(0.03, th * 0.9), mat, { teeth: 9 }); pin.position.z = ZL[(i - 1) % 2]; grp.add(pin); }
    const axL = Math.max(z, ZL[(i + 1) % 2]) + th / 2 + 0.04; const ax = new THREE.Mesh(new THREE.CylinderGeometry(Math.max(0.01, B * 0.085), Math.max(0.01, B * 0.085), axL, 12), M.axle); ax.rotation.x = Math.PI / 2; ax.position.z = axL / 2; grp.add(ax);
    const blur = new THREE.Mesh(new THREE.CircleGeometry(B, 40), new THREE.MeshBasicMaterial({ map: blurTex, transparent: true, depthWrite: false, color: 0xf2c04a, toneMapped: false }));
    blur.position.z = z + th / 2 + 0.004; blur.visible = false; grp.add(blur);
    G.push({ i, B, th, z, x, y, grp, big, pin, mat, blur, dir: i % 2 ? -1 : 1 });
  }
  ROW.len = x;
  // номерки на шестерёнках
  [1, 5, 10, 20, 50, 100].forEach(n => { const g = G[n - 1]; const t = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.19), new THREE.MeshBasicMaterial({ map: tex(tagCanvas(n)), transparent: true, toneMapped: false })); t.position.set(g.x, 0.36, 1.215); gearsG.add(t); g.tag = t; });
  // жёлтая база под рядом
  const base = new THREE.Mesh(new THREE.BoxGeometry(x + 3, 0.32, 0.5), [M.steel, M.steel, M.steel, M.steel, M.yellow, M.steel]); base.position.set(x / 2, 0.36, 0.95); base.castShadow = base.receiveShadow = true; outline(base, 30); gearsG.add(base);
  for (let px = -1; px < x + 1.5; px += 2.4) gearsG.add(box(0.12, 0.2, 0.12, M.steel, px, 0.1, 0.95));
  // П-образные стойки над рядом (тёмно-синий металл)
  for (let px = -1.4; px < x + 1.6; px += 4.6) { gearsG.add(box(0.16, 3.6, 0.16, M.steel, px, 1.8, 1.25)); }
  gearsG.add(box(x + 3.2, 0.18, 0.18, M.steel, x / 2, 3.6, 1.25));
  // рукоятка на первой шестерёнке
  const g0 = G[0];
  const crank = new THREE.Group(); crank.position.set(0, 0, g0.z + g0.th / 2); g0.big.add(crank);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.07), M.steel); arm.position.set(0, -0.5, 0.06); arm.castShadow = true; outline(arm); crank.add(arm);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.42, 16), new THREE.MeshStandardMaterial({ color: 0xf0b62c, roughness: 0.4 })); handle.rotation.x = Math.PI / 2; handle.position.set(0, -0.95, 0.3); handle.castShadow = true; outline(handle, 40); crank.add(handle);
  ROW.handle = handle;
  // кирпичный столб в конце ряда + кронштейн, к которому приварена сотая
  const gL = G[ROW.n - 1];
  const px = gL.x + gL.B + 0.45;
  const pillar = box(0.8, H, 1.3, M.brickS, px + 0.4, H / 2, 0.65);
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: tex(crackCanvas()), transparent: true, opacity: 0, depthWrite: false })); crack.rotation.y = -Math.PI / 2; crack.position.set(px - 0.005, gL.y, 0.65); add(crack);
  const crack2 = crack.clone(); crack2.material = crack.material; crack2.rotation.y = 0; crack2.position.set(gL.x + 0.2, gL.y + 0.3, 0.012); crack2.scale.setScalar(1.4); add(crack2);
  // сотая и её кронштейн вынесены отдельно: они не вращаются, когда крутится завод
  const fixed = new THREE.Group(); scene.add(fixed);
  gL.grp.removeFromParent(); fixed.add(gL.grp);
  const brk = new THREE.Mesh(new THREE.BoxGeometry(px - gL.x, 0.03, 0.03), M.steel); brk.position.set(gL.x + (px - gL.x) / 2, gL.y, gL.z); outline(brk); fixed.add(brk);
  const weld = new THREE.Mesh(new THREE.IcosahedronGeometry(0.013, 1), new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.5, metalness: 0.3 })); weld.position.set(gL.x + gL.B * 0.9, gL.y, gL.z + 0.02); weld.scale.set(1.3, 0.8, 0.8); fixed.add(weld);
  const weld2 = weld.clone(); weld2.position.set(px - 0.02, gL.y, gL.z); fixed.add(weld2);
  // свет: солнце из левых окон, полусфера, тёплые лампы; источники жара
  const hemi = new THREE.HemisphereLight(0xfff0d8, 0x6a4020, 1.25); world.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd9a0, 2.6); sun.position.set(-14, 16, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  world.add(sun); world.add(sun.target);
  const fill = new THREE.PointLight(0xffc98a, 18, 18, 1.6); fill.position.set(6, 6, 6); world.add(fill);
  const heatL = [new THREE.PointLight(0xff6a20, 0, 14, 1.4), new THREE.PointLight(0xffd0a0, 0, 16, 1.3)];
  heatL.forEach(l => world.add(l));
  // лучи из окон и пыль
  const beamM = new THREE.MeshBasicMaterial({ map: tex(cv(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,225,170,.9)'); g.addColorStop(1, 'rgba(255,225,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); const g2 = c.createLinearGradient(0, 0, w, 0); g2.addColorStop(0, 'rgba(0,0,0,1)'); g2.addColorStop(.25, 'rgba(0,0,0,0)'); g2.addColorStop(.75, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, w, h); })), transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (let z = 2.5; z < D; z += 4) { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 12), beamM); b.position.set(X0 + 4.5, 4.2, z + 0.5); b.rotation.set(0, Math.PI / 2 - 0.3, 0.95); add(b); }
  const dN = 900, dg = new THREE.BufferGeometry(), dp = new Float32Array(dN * 3);
  for (let i = 0; i < dN; i++) { dp[i * 3] = X0 + R(i) * (X1 - X0); dp[i * 3 + 1] = R(i * 3) * 8; dp[i * 3 + 2] = R(i * 7) * D; }
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe0b0, size: 0.025, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })); add(dust);
  const updDust = t => { const a = dg.attributes.position; for (let i = 0; i < dN; i++) { a.array[i * 3 + 1] = (R(i * 3) * 8 + t * 0.05 * (0.5 + R(i))) % 8; a.array[i * 3] = X0 + R(i) * (X1 - X0) + Math.sin(t * 0.3 + i) * 0.2; } a.needsUpdate = true; };
  return { world, fixed, gearsG, M, sun, hemi, fill, heatL, halos, wins, crack, crack2, pillarX: px, updDust, clockHands: [hh, mh] };
}

// ---------- УЛИЦА: холм на закате и завод ----------
export const HILL = x => { // высота рельефа вдоль X (завод стоит на вершине x=0, склон вправо)
  const a = 9 * Math.exp(-Math.pow(x / 26, 2)), b = -0.06 * Math.max(0, x - 10);
  return Math.max(-14, a + b + 2.5 * Math.sin(x * 0.05));
};
export function buildOutside(scene) {
  const grp = new THREE.Group(); scene.add(grp);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.MeshBasicMaterial({ side: THREE.BackSide, toneMapped: false, map: tex(cv(16, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3e6fb5'); g.addColorStop(0.36, '#8fb2d6'); g.addColorStop(0.47, '#ffd19a'); g.addColorStop(0.5, '#ffb070'); g.addColorStop(1, '#e88a50'); c.fillStyle = g; c.fillRect(0, 0, w, h); })) }));
  grp.add(sky);
  const sunS = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(glowCanvas('255,236,190')), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sunS.scale.set(160, 160, 1); sunS.position.set(240, 30, -250); grp.add(sunS);
  // земля — полоса рельефа + дальние холмы
  const gw = 420, gd = 260, geo = new THREE.PlaneGeometry(gw, gd, 210, 60); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 120, z = pos.getZ(i) - 60; pos.setX(i, x); pos.setZ(i, z);
    const far = Math.max(0, -z - 30) / 120; let h = HILL(x) * (1 - Math.min(1, far * 1.4)) + far * 26 * (0.6 + 0.4 * Math.sin(x * 0.02 + 1));
    pos.setY(i, h);
    const band = (Math.floor((x + z * 0.6) / 7) % 2 === 0) ? 1 : 0.92; const g = [0.30 * band, 0.55 * band, 0.20 * band];
    col.push(g[0] * (1 - far * 0.3) + far * 0.25, g[1] * (1 - far * 0.3) + far * 0.3, g[2] + far * 0.2);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: false })); ground.receiveShadow = true; grp.add(ground);
  // деревья
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.9 }), leafM = [0x3f7d3a, 0x4f8f3e, 0x2f6a34].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  for (let k = 0; k < 46; k++) {
    const x = -40 + R(k * 3) * 200, z = -50 + R(k * 7) * 70; if (Math.abs(z - 9) < 5 || (x > -16 && x < 18 && z > -14)) continue;
    const s = 1.4 + R(k) * 1.6, y = HILL(x) * (1 - Math.min(1, Math.max(0, -z - 30) / 120 * 1.4)) + Math.max(0, -z - 30) / 120 * 26 * (0.6 + 0.4 * Math.sin(x * 0.02 + 1));
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.25 * s, 1.6 * s, 8), trunkM); tr.position.set(x, y + 0.8 * s, z); grp.add(tr);
    const lf = new THREE.Mesh(R(k * 5) > 0.5 ? new THREE.ConeGeometry(1.3 * s, 3.4 * s, 10) : new THREE.SphereGeometry(1.4 * s, 12, 10), leafM[k % 3]); lf.position.set(x, y + 2.8 * s, z); lf.castShadow = true; outline(lf, 50); grp.add(lf);
  }
  // ЗАВОД
  const fac = new THREE.Group(); grp.add(fac);
  const body = new THREE.Group(); fac.add(body); // body: центр — середина прямоугольника силуэта
  const FW = 24, FH = 12, FD = 12;
  const facade = cv(1024, 512, (c, w, h) => {
    c.drawImage(brickCanvas(), 0, 0, 512, 512); c.drawImage(brickCanvas(), 512, 0, 512, 512);
    for (let k = 0; k < 6; k++) { const x = 60 + k * 160; c.fillStyle = '#ffe2a6'; c.beginPath(); c.moveTo(x, 420); c.lineTo(x, 170); c.arc(x + 45, 170, 45, Math.PI, 0); c.lineTo(x + 90, 420); c.closePath(); c.fill(); c.lineWidth = 9; c.strokeStyle = '#26314a'; c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(x + 45, 125); c.lineTo(x + 45, 420); c.moveTo(x, 250); c.lineTo(x + 90, 250); c.moveTo(x, 335); c.lineTo(x + 90, 335); c.stroke(); }
    c.fillStyle = '#26314a'; c.fillRect(0, 470, w, 42);
    c.fillStyle = '#f0b62c'; c.beginPath(); c.roundRect(330, 18, 364, 74, 10); c.fill(); c.lineWidth = 6; c.strokeStyle = '#1c1712'; c.stroke();
    c.fillStyle = '#1c1712'; c.font = '900 54px Subs'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ЗАВОД № 100', 512, 58);
  });
  const fm = new THREE.MeshStandardMaterial({ map: tex(facade), roughness: 0.85 }), sm2 = new THREE.MeshStandardMaterial({ map: tex(brickCanvas(), 3, 3), roughness: 0.85 });
  const fb = new THREE.Mesh(new THREE.BoxGeometry(FW, FH, FD), [sm2, sm2, new THREE.MeshStandardMaterial({ color: 0x3a3f4c }), sm2, fm, fm]); fb.castShadow = fb.receiveShadow = true; outline(fb, 30); body.add(fb);
  const roofM = new THREE.MeshStandardMaterial({ color: 0x41495c, roughness: 0.6 });
  for (let k = 0; k < 4; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(6, 0); sh.lineTo(6, 2.6); sh.closePath(); const rg2 = new THREE.ExtrudeGeometry(sh, { depth: FD, bevelEnabled: false }); const r = new THREE.Mesh(rg2, roofM); r.position.set(-FW / 2 + k * 6, FH / 2, -FD / 2); r.castShadow = true; outline(r, 30); body.add(r); }
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.25, 11, 20), new THREE.MeshStandardMaterial({ map: tex(cv(64, 256, (c, w, h) => { c.drawImage(brickCanvas(1), 0, 0, 64, 256); c.fillStyle = '#f2ede2'; c.fillRect(0, 20, w, 18); c.fillRect(0, 60, w, 18); })), roughness: 0.85 }));
  chim.position.set(-FW / 2 + 3.5, FH / 2 + 5.5, -2); chim.castShadow = true; outline(chim, 40); body.add(chim);
  const emb = makeGear(2.0, 0.3, new THREE.MeshStandardMaterial({ color: 0xf0b83a, metalness: 0.6, roughness: 0.35 })); emb.position.set(FW / 2 - 3.5, FH / 2 + 1.4, FD / 2 - 0.4); body.add(emb);
  // дым
  const smokeTex = tex(cv(128, 128, (c) => { c.fillStyle = '#f4f0ea'; [[64, 70, 40], [40, 60, 26], [88, 58, 28], [64, 44, 30]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(120,110,100,.35)'; c.fillRect(0, 80, 128, 48); }));
  const smoke = []; for (let k = 0; k < 9; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, depthWrite: false })); grp.add(s); smoke.push(s); }
  // пыль от ударов
  const dustTex = tex(cv(128, 128, (c) => { c.fillStyle = 'rgba(214,186,140,1)'; [[64, 74, 40], [38, 70, 28], [92, 68, 30], [62, 48, 28]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }); }));
  const puffs = []; for (let k = 0; k < 16; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0 })); grp.add(s); puffs.push(s); }
  // свет заката
  const hemi = new THREE.HemisphereLight(0xffe6c8, 0x4a6a30, 1.3); grp.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc488, 3.0); sun.position.set(60, 40, 50); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 }); sun.shadow.bias = -0.0008; grp.add(sun); grp.add(sun.target);
  return { grp, fac, body, FW, FH, FD, smoke, puffs, sun, chim };
}
// поза кувыркающегося завода: Phi — суммарный угол поворота (по часовой, рад). Опорная грань чередуется FW/FH.
export function tumble(Phi, FW, FH, x0 = -6) {
  const q = Math.PI / 2; let k = Math.floor(Phi / q), ph = Phi - k * q; if (Phi < 0) { k = 0; ph = Phi; }
  let px = x0 + FW / 2; for (let j = 0; j < k; j++) px += (j % 2 === 0 ? FH : FW); // правый нижний угол после j переворотов
  const bw = k % 2 === 0 ? FW : FH, bh = k % 2 === 0 ? FH : FW;
  const vx = -bw / 2, vy = bh / 2, c = Math.cos(-ph), s = Math.sin(-ph);
  const py = HILL(px) - 0.15;
  return { x: px + vx * c - vy * s, y: py + vx * s + vy * c, rot: -(k * q + ph), k, ph, px, py };
}
