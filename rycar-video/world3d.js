// Турнирная арена, трибуны, замок, ворота, телега с сеном, бочки, небо, свет
import * as THREE from './vendor/three.module.min.js';
import { stone, slate, sand, grass, wood, hay, banner, linen, R } from './tex.js';
import { makeCrowd, M } from './chars3d.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
function mesh(geo, mat, parent, pos, rot, sc) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; if (pos) m.position.copy(pos); if (rot) m.rotation.set(rot[0], rot[1], rot[2]); if (sc) m.scale.copy(sc); parent.add(m); return m; }
export const SUN_DIR = V(-0.42, 0.13, -1).normalize();
export const GATE_X = 12.2;
export const CART = V(-5.6, 0, -6.2);

export function buildSky(scene) {
  const g = new THREE.SphereGeometry(400, 48, 24);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sun: { value: SUN_DIR } }, vertexShader: `varying vec3 vd; void main(){ vd = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 sun; varying vec3 vd; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} void main(){ float y = vd.y; vec3 hor = vec3(1.0,0.52,0.26), pink = vec3(0.92,0.42,0.5), mid = vec3(0.42,0.3,0.62), top = vec3(0.08,0.1,0.3);
      vec3 c = mix(hor, pink, smoothstep(0.0,0.12,y)); c = mix(c, mid, smoothstep(0.1,0.32,y)); c = mix(c, top, smoothstep(0.3,0.85,y)); if (y < 0.0) c = vec3(0.45,0.25,0.22);
      float d = max(dot(vd, sun), 0.0); c += vec3(1.0,0.55,0.25)*pow(d,6.0)*0.7 + vec3(1.0,0.85,0.55)*pow(d,400.0)*4.0 + vec3(1.,.7,.4)*pow(d,40.)*0.5; c += vec3(1.,.5,.3)*0.15*pow(1.-abs(y),8.);
      vec2 sp = floor(vd.xz/(0.2+y)*300.); float st = step(0.997, h(sp)) * smoothstep(0.35,0.7,y); c += vec3(st*0.8);
      gl_FragColor = vec4(c,1.); }` });
  const sky = new THREE.Mesh(g, m); sky.renderOrder = -10; scene.add(sky);
  // облака — мягкие спрайты
  const ct = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); for (let i = 0; i < 14; i++) { const gx = 40 + R(i) * 176, gy = 70 + (R(i + 5) - 0.5) * 30, r = 22 + R(i + 9) * 30; const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(255,170,150,0.85)'); gr.addColorStop(0.6, 'rgba(170,100,140,0.45)'); gr.addColorStop(1, 'rgba(120,80,130,0)'); x.fillStyle = gr; x.fillRect(0, 0, 256, 128); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.9, fog: false, depthWrite: false })); const a = -PI / 2 + (R(i * 3) - 0.5) * 4.2; s.position.set(Math.cos(a) * 250, 25 + R(i) * 70, Math.sin(a) * 250); s.scale.set(110 + R(i + 2) * 90, 25 + R(i + 4) * 20, 1); scene.add(s); }
  return sky;
}

export function buildArena(scene) {
  const W = new THREE.Group(); scene.add(W);
  const sandM = M.std(0xc9a07c, 0.95, 0, { map: sand([7, 7]) }), grassM = M.std(0x6a7458, 0.95, 0, { map: grass([40, 40]) });
  const woodM = M.std(0xffffff, 0.75, 0, { map: wood('#b98a55', '#6b4423', [1, 1]) }), plankM = M.std(0xffffff, 0.8, 0, { map: wood('#a8784a', '#5c3a1e', [6, 1], 4) });
  const stoneM = M.std(0xb8a8a8, 0.9, 0, { map: stone([3, 2]) }), slateM = M.std(0xffffff, 0.7, 0, { map: slate([6, 3]) });
  // земля
  const gr = mesh(new THREE.CircleGeometry(300, 64), grassM, W, V(0, -0.02, 0), [-PI / 2, 0, 0]); gr.castShadow = false;
  const sd = mesh(new THREE.CircleGeometry(12.2, 96), sandM, W, V(0, 0, 0), [-PI / 2, 0, 0]); sd.castShadow = false;
  // дорожка из брусчатки к воротам
  const cob = M.std(0xffffff, 0.9, 0, { map: stone([4, 1], '#b0a596') }); mesh(new THREE.PlaneGeometry(14, 4.2), cob, W, V(GATE_X + 7, 0.005, 0), [-PI / 2, 0, 0]).castShadow = false;
  // ограда
  const fence = new THREE.Group(); W.add(fence); const FR = 11;
  for (let a = 0; a < PI * 2; a += 0.11) { if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.2) continue; mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.15, 8), woodM, fence, V(Math.cos(a) * FR, 0.57, Math.sin(a) * FR)); }
  [0.45, 0.95].forEach(y => { const t = mesh(new THREE.TorusGeometry(FR, 0.05, 6, 160, PI * 2 - 0.4), woodM, fence, V(0, y, 0), [PI / 2, 0, 0.2]); });
  // трибуны: ярусы по кругу (кроме ворот)
  const st = new THREE.Group(); W.add(st); const seats = [];
  const A0 = 0.36, A1 = PI * 2 - 0.36;
  for (let k = 0; k < 6; k++) {
    const r0 = 12.4 + k * 1.05, h = 0.55 + k * 0.62;
    const ring = new THREE.Shape(); ring.absarc(0, 0, r0 + 1.05, A0, A1, false); ring.absarc(0, 0, r0, A1, A0, true);
    const tier = mesh(new THREE.ExtrudeGeometry(ring, { depth: h, bevelEnabled: false, curveSegments: 90 }), plankM, st, V(0, 0, 0), [-PI / 2, 0, 0]);
    // места
    const n = Math.floor((A1 - A0) * (r0 + 0.5) / 0.62);
    for (let i = 0; i < n; i++) { if (R(i * 7 + k * 131) < 0.12) continue; const a = A0 + (i + 0.5) / n * (A1 - A0) + (R(i + k) - 0.5) * 0.01; if (k === 0 && Math.abs(a - 1.57) < 0.2) continue; seats.push({ x: Math.cos(a) * (r0 + 0.55), y: h, z: -Math.sin(a) * (r0 + 0.55) }); }
  }
  // задняя стенка и навесы
  const back = new THREE.Shape(); back.absarc(0, 0, 19, A0, A1, false); back.absarc(0, 0, 18.7, A1, A0, true);
  mesh(new THREE.ExtrudeGeometry(back, { depth: 5.2, bevelEnabled: false, curveSegments: 90 }), plankM, st, V(0, 0, 0), [-PI / 2, 0, 0]);
  const awn = [linen('#f2b632', [1, 1]), linen('#2f5da8', [1, 1])];
  for (let i = 0; i < 14; i++) { const a = A0 + 0.15 + i / 13.0 * (A1 - A0 - 0.3); if (i % 3 === 1) continue; const c = V(Math.cos(a) * 16.6, 0, -Math.sin(a) * 16.6);
    const aw = new THREE.Group(); aw.position.copy(c); aw.rotation.y = a + PI / 2; st.add(aw);
    for (let s = 0; s < 5; s++) mesh(new THREE.BoxGeometry(0.62, 0.04, 4.6), M.std(0xffffff, 0.9, 0, { map: awn[s % 2] }), aw, V(-1.24 + s * 0.62, 6.6 + (2 - Math.abs(s - 2)) * 0.06, 0.4), [0.22, 0, 0]);
    [-1.5, 1.5].forEach(x => mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 8), woodM, aw, V(x, 4.6, -1.6)));
  }
  // знамёна на шестах
  const BAN = [['#c8302a', '#f2d36a', 'sun'], ['#2f5da8', '#f2d36a', 'leaf'], ['#f2b632', '#2f5da8', 'stripes'], ['#2f5da8', '#ffffff', 'sun'], ['#c8302a', '#ffffff', 'leaf'], ['#f2b632', '#c8302a', 'sun']].map(b => banner(...b));
  const banners = [];
  for (let i = 0; i < 18; i++) { const a = A0 + 0.05 + i / 17 * (A1 - A0 - 0.1), r = 19.2; const p = V(Math.cos(a) * r, 0, -Math.sin(a) * r);
    mesh(new THREE.CylinderGeometry(0.08, 0.1, 10.5, 8), woodM, W, p.clone().setY(5.25)); mesh(new THREE.SphereGeometry(0.16, 12, 8), M.std(0xd8a845, 0.3, 1), W, p.clone().setY(10.55));
    const geo = new THREE.PlaneGeometry(1.5, 3.6, 8, 16); const bm = new THREE.Mesh(geo, M.std(0xffffff, 0.85, 0, { map: BAN[i % BAN.length], side: THREE.DoubleSide, transparent: true, alphaTest: 0.5 })); bm.castShadow = true;
    bm.position.copy(p).setY(8.3); bm.rotation.y = a + PI / 2; bm.position.add(V(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(-0.85)); W.add(bm); banners.push({ m: bm, ph: i * 1.7, base: geo.attributes.position.array.slice() }); }
  // вымпелы на верёвках
  const pen = new THREE.Group(); W.add(pen); const pc = [0xf2b632, 0x2f5da8, 0xffffff, 0x6b9a4a];
  for (let i = 0; i < 17; i++) { const a0 = A0 + 0.05 + i / 17 * (A1 - A0 - 0.1), a1 = A0 + 0.05 + (i + 1) / 17 * (A1 - A0 - 0.1);
    for (let k = 0; k < 9; k++) { const u = (k + 0.5) / 9, a = a0 + (a1 - a0) * u, y = 10.2 - Math.sin(u * PI) * 1.1; const tri = new THREE.Shape(); tri.moveTo(-0.22, 0); tri.lineTo(0.22, 0); tri.lineTo(0, -0.55);
      const m = mesh(new THREE.ShapeGeometry(tri), M.std(pc[(i + k) % 4], 0.8, 0, { side: THREE.DoubleSide }), pen, V(Math.cos(a) * 19.2, y, -Math.sin(a) * 19.2), [0, a + PI / 2, 0]); m.castShadow = false; } }
  // ворота: каменная арка + тоннель + балка
  const gate = new THREE.Group(); W.add(gate); gate.position.set(GATE_X, 0, 0);
  [-1, 1].forEach(s => { mesh(new THREE.BoxGeometry(6, 5.6, 1.6), stoneM, gate, V(3, 2.8, s * 2.2)); mesh(new THREE.BoxGeometry(1.2, 7.2, 2.2), stoneM, gate, V(0, 3.6, s * 2.6)); });
  mesh(new THREE.BoxGeometry(6, 1.6, 6), stoneM, gate, V(3, 5.6, 0));
  const arch = new THREE.Shape(); arch.moveTo(-0.6, -1.5); arch.lineTo(-0.6, 3.6); arch.lineTo(0.6, 3.6); arch.lineTo(0.6, -1.5); // лицевая стенка над проёмом
  mesh(new THREE.BoxGeometry(1.2, 2.4, 5.4), stoneM, gate, V(0, 6.0, 0));
  mesh(new THREE.TorusGeometry(1.6, 0.35, 10, 24, PI), stoneM, gate, V(0, 3.0, 0), [0, PI / 2, 0]);
  // зубцы
  for (let z = -3.4; z <= 3.4; z += 1.0) mesh(new THREE.BoxGeometry(1.3, 0.7, 0.55), stoneM, gate, V(0, 7.55, z));
  const beam = mesh(new THREE.BoxGeometry(0.4, 0.34, 4.6), M.std(0xffffff, 0.8, 0, { map: wood('#8a5a32', '#4a2a14', [1, 1]) }), gate, V(0.3, 2.62, 0));
  mesh(new THREE.PlaneGeometry(6, 4.4), M.std(0x2a2018, 1), gate, V(6.0, 2.2, 0), [0, -PI / 2, 0]);
  // замок на холме
  const castle = new THREE.Group(); W.add(castle); castle.position.set(-6, 0, -78);
  const hill = mesh(new THREE.SphereGeometry(1, 48, 24), grassM, castle, V(0, -14, 4), null, V(70, 20, 34)); hill.castShadow = false;
  const C = (x, z, r, h, roof) => { mesh(new THREE.CylinderGeometry(r, r * 1.08, h, 32), M.std(0xffffff, 0.9, 0, { map: stone([Math.round(r * 1.6), Math.round(h / 3)]) }), castle, V(x, 5 + h / 2, z));
    mesh(new THREE.ConeGeometry(r * 1.3, roof, 32), slateM, castle, V(x, 5 + h + roof / 2, z));
    for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; mesh(new THREE.BoxGeometry(0.9, 0.9, 0.6), stoneM, castle, V(x + Math.cos(a) * r, 5 + h + 0.2, z + Math.sin(a) * r), [0, -a, 0]); }
    const fp = V(x, 5 + h + roof, z); mesh(new THREE.CylinderGeometry(0.08, 0.08, 4, 6), woodM, castle, fp.clone().add(V(0, 2, 0)));
    const fl = mesh(new THREE.PlaneGeometry(2.4, 1.3), M.std(0xffffff, 0.8, 0, { map: BAN[(x * 7 | 0) & 3 ? 1 : 3], side: THREE.DoubleSide }), castle, fp.clone().add(V(1.2, 3.3, 0))); fl.rotation.z = -PI / 2; flags.push(fl); };
  const flags = [];
  mesh(new THREE.BoxGeometry(46, 12, 4), M.std(0xffffff, 0.9, 0, { map: stone([12, 3]) }), castle, V(0, 11, 0));
  for (let x = -22.5; x <= 22.5; x += 1.5) mesh(new THREE.BoxGeometry(0.9, 1.0, 4.2), stoneM, castle, V(x, 17.4, 0));
  mesh(new THREE.BoxGeometry(14, 26, 12), M.std(0xffffff, 0.9, 0, { map: stone([4, 6]) }), castle, V(2, 18, -8));
  mesh(new THREE.ConeGeometry(11, 9, 4), slateM, castle, V(2, 35.5, -8), [0, PI / 4, 0]);
  C(-23, 1, 4, 20, 9); C(23, 1, 4, 20, 9); C(-9, 3, 3.2, 26, 8); C(13, 3, 3.6, 24, 9); C(-2, -16, 3, 34, 9);
  // окна
  const winM = M.std(0x2a2018, 0.9); [[-23, 15], [23, 15], [-9, 20], [13, 19], [2, 22], [2, 15]].forEach(([x, y]) => mesh(new THREE.BoxGeometry(1.0, 2.0, 0.3), winM, castle, V(x, y, x === 2 ? -1.9 : 5.2)));
  // деревья
  const leafM = [M.std(0x4f7d35, 0.85), M.std(0x6a9a3f, 0.85), M.std(0x3d6a30, 0.85)], trunkM = M.std(0x6b4a2a, 0.9);
  for (let i = 0; i < 70; i++) { const a = R(i * 3.1) * PI * 2, r = 24 + R(i * 5.7) * 30; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 10 && Math.abs(z) < 6) continue; const s = 0.8 + R(i) * 0.8;
    mesh(new THREE.CylinderGeometry(0.2 * s, 0.3 * s, 2 * s, 8), trunkM, W, V(x, s, z));
    if (R(i * 9) < 0.5) mesh(new THREE.ConeGeometry(1.8 * s, 5 * s, 10), leafM[i % 3], W, V(x, 4 * s, z)); else mesh(new THREE.SphereGeometry(2.2 * s, 14, 10), leafM[i % 3], W, V(x, 3.6 * s, z)); }
  // телега с сеном
  const cart = new THREE.Group(); W.add(cart); cart.position.copy(CART); cart.rotation.y = 0.5;
  const cw = M.std(0xffffff, 0.8, 0, { map: wood('#9a6a3a', '#5a3a1a', [2, 1], 3) });
  mesh(new THREE.BoxGeometry(3.0, 0.12, 1.8), cw, cart, V(0, 0.75, 0)); [-1, 1].forEach(s => { mesh(new THREE.BoxGeometry(3.0, 0.55, 0.08), cw, cart, V(0, 1.05, s * 0.88)); mesh(new THREE.BoxGeometry(0.08, 0.55, 1.8), cw, cart, V(s * 1.48, 1.05, 0)); });
  [-1, 1].forEach(s => { const wh = new THREE.Group(); wh.position.set(0.2, 0.62, s * 1.0); cart.add(wh); mesh(new THREE.TorusGeometry(0.58, 0.06, 8, 28), cw, wh); for (let k = 0; k < 8; k++) mesh(new THREE.BoxGeometry(0.04, 1.1, 0.04), cw, wh, null, [0, 0, k * PI / 8]); mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 12), cw, wh, null, [PI / 2, 0, 0]); });
  [-1, 1].forEach(s => mesh(new THREE.BoxGeometry(1.8, 0.08, 0.08), cw, cart, V(-2.3, 0.6, s * 0.4), [0, 0, 0.25]));
  const hayM = M.std(0xffffff, 0.95, 0, { map: hay([3, 2]) });
  const hayPile = mesh(new THREE.SphereGeometry(1, 32, 16), hayM, cart, V(0, 1.15, 0), null, V(1.6, 0.75, 1.0));
  // солома, торчащая из кучи
  const strawG = new THREE.CylinderGeometry(0.008, 0.008, 0.35, 4), strawM = M.std(0xe8c860, 0.8); for (let i = 0; i < 80; i++) { const a = R(i) * PI * 2, b = R(i + 50) * 1.2; mesh(strawG, strawM, cart, V(Math.cos(a) * 1.4 * Math.sin(b + 0.3), 1.15 + Math.cos(b) * 0.7, Math.sin(a) * 0.9 * Math.sin(b + 0.3)), [R(i + 7) * 3, R(i + 8) * 3, R(i + 9) * 3]).castShadow = false; }
  // бочки
  const barrelGeo = (() => { const pts = []; for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new THREE.Vector2(0.34 + Math.sin(y * PI) * 0.07, y * 0.95)); } return new THREE.LatheGeometry(pts, 28); })();
  const barM = M.std(0xffffff, 0.75, 0, { map: wood('#8a5a32', '#4a2a14', [6, 1]) }), hoopM = M.std(0x3a3a3a, 0.5, 0.8);
  const makeBarrel = (p) => { const b = new THREE.Group(); b.position.copy(p); W.add(b); mesh(barrelGeo, barM, b); [0.12, 0.83].forEach(y => mesh(new THREE.TorusGeometry(0.37, 0.018, 6, 28), hoopM, b, V(0, y, 0), [PI / 2, 0, 0])); [0.35, 0.6].forEach(y => mesh(new THREE.TorusGeometry(0.405, 0.018, 6, 28), hoopM, b, V(0, y, 0), [PI / 2, 0, 0])); mesh(new THREE.CircleGeometry(0.35, 24), barM, b, V(0, 0.95, 0), [-PI / 2, 0, 0]); return b; };
  const barrels = [makeBarrel(V(-3.4, 0, -7.6)), makeBarrel(V(-4.2, 0, -8.1)), makeBarrel(V(-8.2, 0, -4.4)), makeBarrel(V(2.4, 0, -9.0))];
  // тюк сена
  const bale = new THREE.Group(); W.add(bale); bale.position.set(3.2, 0, -3.5);
  const baleParts = [0, 1].map(s => { const h = new THREE.Group(); bale.add(h); mesh(new THREE.BoxGeometry(0.7, 0.75, 0.8), M.std(0xffffff, 0.95, 0, { map: hay([1, 1]) }), h, V(s ? 0.35 : -0.35, 0.37, 0)); return h; });
  for (let i = 0; i < 25; i++) mesh(strawG, strawM, baleParts[i % 2], V((R(i) - 0.5) * 0.4 + (i % 2 ? 0.2 : -0.2), 0.82, (R(i + 3) - 0.5) * 0.3), [R(i + 1) - 0.5, 0, R(i + 2) - 0.5]);
  // столб для удара мечом (у ограды)
  const post = mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.6, 10), woodM, W, V(-2.0, 0.8, 4.6));

  // шатры в красно-белую полоску за трибунами
  const stripeT = (a, b) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 16, 0, 16, 64); } x.fillStyle = 'rgba(0,0,0,0.08)'; for (let i = 0; i < 400; i++) x.fillRect(Math.random() * 256, Math.random() * 64, 2, 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tentM = [stripeT('#c8302a', '#f3ead8'), stripeT('#2f5da8', '#f3ead8'), stripeT('#d9a520', '#f3ead8'), stripeT('#3f7a48', '#f3ead8')].map(t => M.std(0xffffff, 0.85, 0, { map: t, side: THREE.DoubleSide }));
  for (let i = 0; i < 16; i++) { const a = R(i * 4.7 + 1) * PI * 2, r = 23 + R(i * 2.3) * 9; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 9 && Math.abs(z) < 7) continue; const s = 1.6 + R(i + 3) * 1.2, m = tentM[i % 4];
    const tg = new THREE.Group(); tg.position.set(x, 0, z); tg.rotation.y = R(i) * 6; W.add(tg);
    mesh(new THREE.CylinderGeometry(1.6 * s, 1.6 * s, 1.8 * s, 24, 1, true), m, tg, V(0, 0.9 * s, 0)); mesh(new THREE.ConeGeometry(1.85 * s, 1.7 * s, 24, 1, true), m, tg, V(0, 1.8 * s + 0.85 * s, 0));
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6), woodM, tg, V(0, 3.5 * s + 0.3, 0)); const pf = mesh(new THREE.PlaneGeometry(0.7, 0.4), M.std([0xc8302a, 0xf2b632, 0x2f5da8][i % 3], 0.8, 0, { side: THREE.DoubleSide }), tg, V(0.35, 3.5 * s + 0.7, 0)); flags.push(pf); }
  // факелы на ограде и у ворот
  const flameT = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 88, 2, 32, 76, 40); g.addColorStop(0, 'rgba(255,250,210,1)'); g.addColorStop(0.3, 'rgba(255,190,70,0.95)'); g.addColorStop(0.7, 'rgba(255,90,20,0.5)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(32, 4); x.quadraticCurveTo(62, 70, 52, 100); x.quadraticCurveTo(32, 128, 12, 100); x.quadraticCurveTo(2, 70, 32, 4); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glowT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,170,80,0.7)'); g.addColorStop(1, 'rgba(255,120,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const torches = [];
  const torchAt = (p) => { mesh(new THREE.CylinderGeometry(0.05, 0.035, 1.9, 8), M.std(0x4a2a14, 0.9), W, p.clone().setY(0.95)); mesh(new THREE.CylinderGeometry(0.09, 0.06, 0.18, 10), M.std(0x2a2420, 0.5, 0.7), W, p.clone().setY(1.95));
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); f.position.copy(p).setY(2.25); f.scale.set(0.32, 0.6, 1); W.add(f);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8, fog: false })); gl.position.copy(f.position); gl.scale.set(2.2, 2.2, 1); W.add(gl); torches.push({ f, gl, ph: torches.length * 1.9 }); };
  for (let a = 0.6; a < PI * 2 - 0.4; a += 0.62) torchAt(V(Math.cos(a) * 11.35, 0, Math.sin(a) * 11.35));
  [-2.4, 2.4].forEach(z => torchAt(V(GATE_X - 0.9, 0, z)));
  const tl = [V(-9, 2.3, 0), V(6, 2.3, -9), V(0, 2.3, 10)].map(p => { const l = new THREE.PointLight(0xff8a3a, 6, 9, 1.6); l.position.copy(p); W.add(l); return l; });
  // искры / угольки, поднимающиеся вверх
  const EN = 260, eg = new THREE.BufferGeometry(), ep = new Float32Array(EN * 3); eg.setAttribute('position', new THREE.BufferAttribute(ep, 3));
  const embers = new THREE.Points(eg, new THREE.PointsMaterial({ size: 0.07, map: dustT0(), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffa040 })); embers.frustumCulled = false; W.add(embers);
  // массовка
  const crowd = makeCrowd(seats); W.add(crowd.grp);
  // пыль в лучах
  const DN = 500, dg = new THREE.BufferGeometry(), dp = new Float32Array(DN * 3); for (let i = 0; i < DN; i++) { dp[i * 3] = (R(i) - 0.5) * 24; dp[i * 3 + 1] = R(i + 1e3) * 6; dp[i * 3 + 2] = (R(i + 2e3) - 0.5) * 24; } dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustT = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); return t; })();
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.05, map: dustT, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb070 })); W.add(dust);
  function update(t, mood) {
    crowd.update(t, mood);
    banners.forEach(b => { const p = b.m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = b.base[i * 3], y = b.base[i * 3 + 1]; const k = (1.8 - y) / 3.6; p.setZ(i, Math.sin(x * 3 + t * 3 + b.ph + y * 1.5) * 0.12 * k + Math.sin(t * 1.7 + b.ph) * 0.1 * k); } p.needsUpdate = true; b.m.geometry.computeVertexNormals(); });
    flags.forEach((f, i) => f.rotation.x = Math.sin(t * 4 + i) * 0.25);
    torches.forEach(o => { const k = 1 + Math.sin(t * 17 + o.ph) * 0.08 + Math.sin(t * 29 + o.ph * 2) * 0.06; o.f.scale.set(0.32 * k, 0.6 * (2 - k), 1); o.gl.material.opacity = 0.65 + (k - 1) * 2; });
    tl.forEach((l, i) => l.intensity = 6 * (1 + Math.sin(t * 13 + i) * 0.08));
    for (let i = 0; i < EN; i++) { const life = 4 + R(i) * 3, ph = (t + R(i + 7) * life) % life; const ox = (R(i + 1) - 0.5) * 22, oz = (R(i + 2) - 0.5) * 22; ep[i * 3] = ox + Math.sin(t * 1.3 + i) * 0.4 * ph; ep[i * 3 + 1] = ph * 1.1 + R(i + 3) * 0.5; ep[i * 3 + 2] = oz + Math.cos(t * 1.1 + i) * 0.4 * ph; }
    eg.attributes.position.needsUpdate = true;
    dust.rotation.y = t * 0.02; dust.position.y = Math.sin(t * 0.3) * 0.2;
  }
  return { W, update, torches, embers, gate, beam, cart, hayPile, barrels, bale, baleParts, post, crowd, castle, fence, dust, makeBarrel };
}

function dustT0() { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,240,210,1)'); g.addColorStop(0.4, 'rgba(255,200,120,0.6)'); g.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); }
export function buildLights(scene) {
  const sun = new THREE.DirectionalLight(0xffa060, 4.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 120; scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0x8a7ad0, 0x7a4a3a, 0.75); scene.add(hemi);
  const fill = new THREE.DirectionalLight(0x9ab0ff, 1.5); scene.add(fill); scene.add(fill.target);
  const kick = new THREE.DirectionalLight(0xffc890, 1.3); scene.add(kick); scene.add(kick.target);
  function focus(c, size = 14) { fill.target.position.copy(c); fill.position.copy(c).add(V(6, 5, 9)); kick.target.position.copy(c); kick.position.copy(c).add(V(-7, 3, 6)); sun.target.position.copy(c); sun.position.copy(c).add(SUN_DIR.clone().multiplyScalar(50)); sc.left = sc.bottom = -size; sc.right = sc.top = size; sc.updateProjectionMatrix(); }
  focus(V(0, 0, 0));
  return { sun, hemi, fill, kick, focus };
}

export function buildEnv(renderer) {
  const es = new THREE.Scene(); const sk = buildSky(es); es.children.filter(c => c.isSprite).forEach(c => es.remove(c));
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(200, 32), new THREE.MeshBasicMaterial({ color: 0x9a7068 })); gnd.rotation.x = -PI / 2; gnd.position.y = -1; es.add(gnd);
  const cols = [0xa07a60, 0x806050, 0xb89070, 0x8a6a60, 0xa08070, 0xc09a70, 0x7a6a7a, 0x6a7aa8];
  for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; const b = new THREE.Mesh(new THREE.BoxGeometry(14, 6 + (i % 3) * 3, 2), new THREE.MeshBasicMaterial({ color: cols[i % cols.length] })); b.position.set(Math.cos(a) * 30, 2, Math.sin(a) * 30); b.lookAt(0, 2, 0); es.add(b); }
  const pm = new THREE.PMREMGenerator(renderer); return pm.fromScene(es, 0.02, 0.1, 1000).texture;
}
