// life.js: what makes the desert set feel lived-in, added to worldSet().
//   gravel and stones near the camps, oil drums, a line-pressure gauge on a post, a DAY/LEAKS board
//   (its face is drawn into a canvas texture every frame), pipe stacks, a windsock and flags that
//   move in the wind, working sidebooms with a slung pipe joint, a supply truck driving with a dust
//   plume, and a pool of foreground props on layer 1 that a shot places right in front of the lens.
// update(t, o): o.gauge (0..1 needle), o.board ({...leakBoard opts} | null), o.fg ([[kind, x, y, z, yaw], ...]),
//   o.work (false hides the machines), o.supply (false hides the truck)
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
import { ZT, TEAL, ORANGE, duneH, crateMesh } from './world.js';
const { THREE } = G;
const rnd = (i, s = 1) => M.hash01(i, s);
const C = (h) => new THREE.Color(h);

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o });
function shadows(g, cast = true) { g.traverse((m) => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } }); return g; }

// ------------------------------------------------------------------ props
export function barrelMesh(col = '#8E2F1F') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.92, 28), std(col, { roughness: 0.45, metalness: 0.35 }));
  body.position.y = 0.46; g.add(body);
  for (const y of [0.12, 0.32, 0.6, 0.8]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.018, 8, 32), std('#5E1E14', { roughness: 0.4, metalness: 0.5 }));
    r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r);
  }
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 28), std('#C9B38A', { roughness: 0.9 }));
  lid.position.y = 0.93; g.add(lid);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), std('#3A3A3A', { metalness: 0.7 }));
  cap.position.set(0.15, 0.955, 0.05); g.add(cap);
  return shadows(g);
}
function gaugeTex() {
  const t = G.canvasTexture(512, 512);
  t.drawNeedle = (v) => t.draw((c, w, h) => {
    const cx = w / 2, cy = h / 2;
    c.fillStyle = '#F4EFE4'; c.beginPath(); c.arc(cx, cy, 236, 0, 7); c.fill();
    const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
    c.lineWidth = 26; c.strokeStyle = '#D23B2A'; c.beginPath(); c.arc(cx, cy, 170, M.lerp(a0, a1, 0.8), a1); c.stroke();
    c.fillStyle = '#1B1B1E'; c.textAlign = 'center'; c.font = '700 40px UI';
    for (let i = 0; i <= 10; i++) {
      const a = M.lerp(a0, a1, i / 10);
      c.save(); c.translate(cx, cy); c.rotate(a); c.fillRect(150, -4, i % 5 ? 26 : 44, 8); c.restore();
      if (i % 2 === 0) c.fillText(String(i * 10), cx + Math.cos(a) * 112, cy + Math.sin(a) * 112 + 14);
    }
    c.font = '900 34px Display'; c.fillStyle = '#2D6FB6'; c.fillText('CRUDE LINE', cx, cy - 52);
    c.font = '900 40px Display'; c.fillStyle = '#1B1B1E'; c.fillText('BAR', cx, cy + 92);
    const a = M.lerp(a0, a1, M.clamp(v));
    c.save(); c.translate(cx, cy); c.rotate(a); c.fillStyle = '#D23B2A'; c.beginPath(); c.moveTo(-28, -10); c.lineTo(168, 0); c.lineTo(-28, 10); c.fill(); c.restore();
    c.fillStyle = '#1B1B1E'; c.beginPath(); c.arc(cx, cy, 22, 0, 7); c.fill();
  });
  t.drawNeedle(0.08);
  return t;
}
function gaugePost(tex) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 14), std('#2B2B2F', { metalness: 0.6, roughness: 0.4 })); post.position.y = 0.8; g.add(post);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 40), std('#C9A24A', { metalness: 0.85, roughness: 0.25 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 1.85; g.add(ring);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.31, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.0 }));
  face.position.set(0, 1.85, 0.075); g.add(face);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.32, 40), new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.3 }));
  glass.position.set(0, 1.85, 0.085); g.add(glass);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 10), std('#9AA0A8', { metalness: 0.8 })); pipe.position.y = 1.6; g.add(pipe);
  return shadows(g);
}
function boardSign(tex) {
  const g = new THREE.Group();
  for (const x of [-0.75, 0.75]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), std('#6B4A2E', { roughness: 0.9 })); p.position.set(x, 1.3, -0.08); g.add(p); }
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.08), std('#3A3A3E', { metalness: 0.4 })); back.position.set(0, 2.15, -0.06); g.add(back);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.13), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
  face.position.set(0, 2.15, -0.015); g.add(face);
  return shadows(g);
}
function pipeStack(col, r, len, rows = 3) {
  const g = new THREE.Group();
  const mat = std(col, { roughness: 0.35, metalness: 0.3 }), endMat = std('#2A2A2A', { roughness: 0.6 });
  let n = 0;
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < rows - row + 1; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 24, 1, true), mat);
      m.rotation.z = Math.PI / 2; m.position.set(rnd(n++, 41) * 0.4, r + row * r * 1.75, (i - (rows - row) / 2) * r * 2.02); g.add(m);
      const cap = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 24), endMat); cap.rotation.y = Math.PI / 2; cap.position.set(m.position.x + len / 2 - 0.01, m.position.y, m.position.z); g.add(cap);
    }
  }
  for (const x of [-len * 0.3, len * 0.3]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, rows * r * 2.6), std('#8C6A44')); s.position.set(x, 0.09, 0); g.add(s); }
  return shadows(g);
}
function windsock() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 5, 10), std('#D8DDE3', { metalness: 0.7 })); pole.position.y = 2.5; g.add(pole);
  const sock = new THREE.Group(); sock.position.y = 4.85; g.add(sock);
  const segs = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34 - i * 0.045, 0.34 - (i + 1) * 0.045, 0.42, 16, 1, true), std(i % 2 ? '#FFFFFF' : '#F2672A', { side: THREE.DoubleSide, roughness: 0.9 }));
    m.rotation.z = Math.PI / 2; m.position.x = 0.25 + i * 0.42; sock.add(m); segs.push(m);
  }
  g.userData.sock = sock; g.userData.segs = segs;
  return shadows(g);
}
function flagStake(col) {
  const g = new THREE.Group();
  const p = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.6, 8), std('#E9E9E9')); p.position.y = 0.8; g.add(p);
  const geo = new THREE.PlaneGeometry(0.5, 0.32, 8, 2); geo.translate(0.25, 0, 0);
  const f = new THREE.Mesh(geo, std(col, { side: THREE.DoubleSide, roughness: 0.9 })); f.position.y = 1.42; g.add(f);
  g.userData.flag = f; g.userData.base = geo.attributes.position.array.slice();
  return shadows(g);
}
export function sideboomMesh(pipeCol) {
  const g = new THREE.Group(), y = '#F2B705', dk = '#232326';
  const body = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.3, 2.2), std(y, { roughness: 0.45 })); body.position.set(0, 1.5, 0); g.add(body);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.9), std(y, { roughness: 0.45 })); hood.position.set(1.9, 1.35, 0); g.add(hood);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.6), std(y, { roughness: 0.45 })); cab.position.set(-0.6, 2.8, 0); g.add(cab);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.75, 1.5), std('#6FA7D8', { roughness: 0.05, metalness: 0.6 })); glass.position.set(-0.6, 2.95, 0); g.add(glass);
  const cw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, 2.0), std(dk, { metalness: 0.5 })); cw.position.set(-1.7, 1.6, -1.3); g.add(cw);
  for (const z of [-1.0, 1.0]) {
    const tr = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.75, 0.62), std(dk, { roughness: 0.9 })); tr.position.set(0, 0.4, z); g.add(tr);
    for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.64, 14), std('#4A4A4F', { metalness: 0.5 })); w.rotation.x = Math.PI / 2; w.position.set(-1.5 + i, 0.38, z); g.add(w); }
  }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), std('#1A1A1A')); stack.position.set(1.8, 2.3, 0.5); g.add(stack);
  // the side boom on +z, leaning out over the trench
  const boom = new THREE.Group(); boom.position.set(0.2, 0.9, 1.25); g.add(boom);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.2, 0.28), std(y, { roughness: 0.45 })); arm.position.y = 3.1; boom.add(arm);
  boom.rotation.x = 0.5;
  const hook = new THREE.Group(); g.add(hook);
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 6), std('#1A1A1A')); hook.add(cable);
  const sling = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 5.5, 20), std(pipeCol, { roughness: 0.3, metalness: 0.3 }));
  sling.rotation.z = Math.PI / 2; hook.add(sling);
  g.userData = { boom, hook, cable, sling };
  return shadows(g);
}
function supplyTruck() {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 2.2), std('#E9E3D6', { roughness: 0.5 })); cab.position.set(3.2, 1.6, 0); g.add(cab);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 1.9), std('#6FA7D8', { roughness: 0.05, metalness: 0.6 })); win.position.set(4.22, 2.05, 0); g.add(win);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(5.0, 1.6, 2.3), std('#3E7F86', { roughness: 0.6 })); bed.position.set(-0.6, 1.6, 0); g.add(bed);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.4, 1.6), std('#222')); ch.position.set(0.8, 0.7, 0); g.add(ch);
  for (const x of [3.3, -0.4, -2.0]) for (const z of [-1.0, 1.0]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 16), std('#151515', { roughness: 0.9 })); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z); g.add(w); }
  return shadows(g);
}
function dustTex() {
  const t = G.canvasTexture(128, 128);
  t.draw((c, w, h) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(236,200,150,0.85)'); g.addColorStop(0.5, 'rgba(226,186,138,0.35)'); g.addColorStop(1, 'rgba(226,186,138,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  return t;
}

// ------------------------------------------------------------------ add to the world set
export function addLife(set) {
  const { scene, sun, hemi, amb, env } = set;
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  // lights also light the foreground layer
  for (const l of [sun, hemi, amb]) l.layers.enable(1);

  // gravel: dense round the two camps and along the service roads, sparse elsewhere
  const NG = 16000, gravel = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), NG);
  const NB = 1400, stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true }), NB);
  const pal = ['#5A4638', '#7A5E48', '#3E302A', '#8C7A6A', '#A0826A', '#6B5444', '#4B3A30'].map(C);
  const place = (im, i, x, z, s, seed) => {
    _q.setFromEuler(new THREE.Euler(rnd(i, seed) * 6, rnd(i, seed + 1) * 6, rnd(i, seed + 2) * 6));
    _p.set(x, duneH(x, z) + s * 0.25, z); _s.set(s, s * (0.45 + rnd(i, seed + 3) * 0.35), s * (0.8 + rnd(i, seed + 4) * 0.4));
    _m.compose(_p, _q, _s); im.setMatrixAt(i, _m); im.setColorAt(i, pal[Math.floor(rnd(i, seed + 5) * pal.length)]);
  };
  const zone = (i, seed) => {
    const r = rnd(i, seed);
    if (r < 0.3) return [-30 + rnd(i, seed + 1) * 80, 1.6 + rnd(i, seed + 2) * 30];          // rival camp
    if (r < 0.6) return [-30 + rnd(i, seed + 1) * 80, -44.5 + rnd(i, seed + 2) * 22];        // engineer's camp
    if (r < 0.72) return [-160 + rnd(i, seed + 1) * 320, -62 - rnd(i, seed + 2) * 30];        // beyond the loops
    return [-200 + rnd(i, seed + 1) * 400, -90 + rnd(i, seed + 2) * 160];
  };
  for (let i = 0; i < NG; i++) {
    let [x, z] = zone(i, 101);
    if (Math.abs(z) < 0.9) z += 1.8;
    place(gravel, i, x, z, 0.025 + rnd(i, 120) ** 3 * 0.12, 130);
  }
  for (let i = 0; i < NB; i++) {
    let [x, z] = zone(i, 201);
    if (Math.abs(z) < 1.6) z += 3;
    if (x > -4 && x < 30 && z > 3 && z < 26) x -= 40;          // keep the truck camp walkable
    if (x > 4 && x < 24 && z > -44 && z < -30) x += 40;        // and the engineer's
    place(stones, i, x, z, 0.12 + rnd(i, 220) ** 2.5 * 0.55, 230);
  }
  gravel.instanceMatrix.needsUpdate = stones.instanceMatrix.needsUpdate = true;
  gravel.receiveShadow = true; stones.castShadow = stones.receiveShadow = true;
  scene.add(gravel, stones);

  // rival camp (by the orange line, z > 0)
  const barrels = [];
  for (const [x, z, r] of [[13.2, 9.4, 0], [13.95, 9.05, 1], [14.4, 9.95, 2], [-3.5, 9.0, 3]]) { const b = barrelMesh(); b.position.set(x, 0, z); b.rotation.y = r; scene.add(b); barrels.push(b); }
  const gTex = gaugeTex(), gauge = gaugePost(gTex); gauge.position.set(8.3, 0, 7.4); gauge.rotation.y = 0.35; scene.add(gauge);
  const bTexY = G.canvasTexture(800, 452), boardY = boardSign(bTexY); boardY.position.set(10.9, 0, 6.4); boardY.rotation.y = 0.1; scene.add(boardY);
  const stackO = pipeStack('#F2672A', ORANGE.r, 11); stackO.position.set(19.5, 0, 11.0); scene.add(stackO);
  const sock = windsock(); sock.position.set(-2.5, 0, 5.4); scene.add(sock);
  const flags = [];
  for (let i = 0; i < 9; i++) { const f = flagStake(i % 2 ? '#F2672A' : '#FFD23F'); f.position.set(-30 + i * 9, 0, 4.6); scene.add(f); flags.push(f); }
  // engineer's camp (between the lines, just off the teal pipe)
  const tealCrates = [];
  for (const [x, y, z, r] of [[11.1, 0.55, -40.4, 0.05], [13.7, 0.55, -39.4, -0.1], [14.85, 0.55, -39.3, 0.08], [14.2, 1.65, -39.35, 0.3]]) { const c = crateMesh('TRAILBLAZER'); c.position.set(x, y, z); c.rotation.y = r; scene.add(c); tealCrates.push(c); }
  const bp = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.7), new THREE.MeshStandardMaterial({ map: blueprintTex(), roughness: 0.8 })); bp.position.set(11.1, 1.115, -40.4); bp.rotation.y = 0.2; bp.castShadow = true; scene.add(bp);
  for (const [x, z] of [[9.7, -39.6], [9.2, -40.3]]) { const b = barrelMesh('#7E2A1C'); b.position.set(x, 0, z); scene.add(b); }
  const bTexT = G.canvasTexture(800, 452), boardT = boardSign(bTexT); boardT.position.set(16.6, 0, -40.8); boardT.rotation.y = -0.25; scene.add(boardT);
  const stackT = pipeStack('#17A398', TEAL.r, 11); stackT.position.set(24, 0, -33); stackT.rotation.y = 0.3; scene.add(stackT);
  const sockT = windsock(); sockT.position.set(4, 0, -36); scene.add(sockT);

  // working machines: two on the orange line, two on the teal line, crawling east with a slung joint
  const machines = [
    { m: sideboomMesh('#F2672A'), x0: 96, z: -3.6, v: 0.35, line: 'o' },
    { m: sideboomMesh('#F2672A'), x0: 140, z: -3.6, v: 0.3, line: 'o' },
    { m: sideboomMesh('#17A398'), x0: 44, z: ZT + 4.2, v: 0.25, line: 't' },
    { m: sideboomMesh('#17A398'), x0: -60, z: ZT + 4.2, v: 0.28, line: 't' },
  ];
  for (const k of machines) scene.add(k.m);
  // supply truck on the service road with a dust plume
  const supply = supplyTruck(); scene.add(supply);
  const dTex = dustTex(), dustMat = new THREE.SpriteMaterial({ map: dTex, transparent: true, depthWrite: false, fog: true });
  const dust = [];
  for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(dustMat.clone()); scene.add(s); dust.push(s); }

  // foreground props on layer 1 (rendered in a second pass, in front of the drawn characters)
  const fgPool = { barrel: [], crate: [], tealpipe: [], orangepipe: [], stone: [] };
  const toFG = (g) => { g.traverse((o) => o.layers.set(1)); g.visible = false; scene.add(g); return g; };
  for (let i = 0; i < 3; i++) fgPool.barrel.push(toFG(barrelMesh(i === 1 ? '#7E2A1C' : '#8E2F1F')));
  for (let i = 0; i < 2; i++) fgPool.crate.push(toFG(crateMesh('TRAILBLAZER')));
  for (let i = 0; i < 2; i++) fgPool.tealpipe.push(toFG(shadows(new THREE.Mesh(new THREE.CylinderGeometry(TEAL.r, TEAL.r, 6, 28), new THREE.MeshStandardMaterial({ color: '#17A398', roughness: 0.28, metalness: 0.35, envMap: env }))).rotateZ(Math.PI / 2)));
  fgPool.orangepipe.push(toFG(shadows(new THREE.Mesh(new THREE.CylinderGeometry(ORANGE.r, ORANGE.r, 6, 28), new THREE.MeshStandardMaterial({ color: '#F2672A', roughness: 0.25, metalness: 0.3, envMap: env }))).rotateZ(Math.PI / 2)));
  for (let i = 0; i < 3; i++) fgPool.stone.push(toFG(shadows(new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), new THREE.MeshStandardMaterial({ color: pal[i * 2], roughness: 0.9, flatShading: true })))));

  function update(t, o = {}) {
    // wind: one gusty value drives the sock, the flags and the 2-D sand
    const gust = 0.65 + 0.35 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
    for (const s of [sock, sockT]) {
      s.userData.sock.rotation.set(0, 0.35 + Math.sin(t * 1.3) * 0.12, -0.5 * (1 - gust) + Math.sin(t * 7.1) * 0.03);
      s.userData.segs.forEach((g, i) => { g.position.y = Math.sin(t * 9 - i * 0.9) * 0.03 * i; });
    }
    for (let k = 0; k < flags.length; k++) {
      const f = flags[k].userData.flag, a = f.geometry.attributes.position.array, b = flags[k].userData.base;
      for (let i = 0; i < a.length; i += 3) { const x = b[i]; a[i + 2] = Math.sin(t * 8 + x * 9 + k) * 0.07 * x * 2 * gust; a[i + 1] = b[i + 1] - x * 0.15 * (1 - gust); }
      f.geometry.attributes.position.needsUpdate = true;
    }
    // gauge needle and the leak boards
    gTex.drawNeedle(o.gauge ?? 0.08 + Math.sin(t * 3) * 0.004);
    const drawBoard = (tex, B) => { if (B) tex.draw((c, w, h) => o.leakBoard(c, t, { ...B, x: w / 2, y: h / 2 + 10, scale: 1.02, noPost: true, t0: -10 })); };
    if (o.leakBoard) { drawBoard(bTexY, o.boardY ?? { day: [2, 2, -10], leaks: '00', color: '#E3B53A' }); drawBoard(bTexT, o.boardT ?? { day: [2, 2, -10], leaks: '00', color: '#1C8C86', ink: '#FFFFFF' }); }
    // machines
    const work = o.work !== false;
    for (const k of machines) {
      const { m } = k; m.visible = work && !(k.line === 'o' && o.orangeDone);
      const x = k.x0 + t * k.v;
      m.position.set(x, duneH(x, k.z) * 0.2, k.z); m.rotation.y = 0;
      const sw = Math.sin(t * 0.8 + k.x0) * 0.04, U = m.userData;
      U.boom.rotation.x = 0.5 + sw * 0.5;
      const tipY = 0.9 + Math.cos(U.boom.rotation.x) * 6.2, tipZ = 1.25 + Math.sin(U.boom.rotation.x) * 6.2;
      const pipeY = (k.line === 'o' ? ORANGE.y : TEAL.y) + 0.9 + Math.sin(t * 0.6 + k.x0) * 0.25;
      U.cable.scale.y = Math.max(0.2, tipY - pipeY - 0.62); U.cable.position.set(0.2, (tipY + pipeY + 0.62) / 2, tipZ);
      U.sling.position.set(0.2 + sw * 3, pipeY, tipZ); U.sling.rotation.y = sw;
    }
    // supply truck: drives east along the rival service road, loops every 70 s
    const tx = -120 + ((t * 7) % 490);
    supply.visible = o.supply !== false; supply.position.set(tx, 0, -20);
    for (let i = 0; i < dust.length; i++) {
      const s = dust[i], age = ((i / dust.length) * 2.4 + t * 1.0) % 2.4;
      const px = tx - 3.5 - age * 5.5 + Math.sin(i * 7.1) * 0.6, py = 0.6 + age * 1.1, pz = -20 + Math.sin(i * 3.3 + age) * 1.2 * age;
      s.position.set(px, py, pz); const sc = 1.4 + age * 2.6; s.scale.set(sc, sc, 1);
      s.material.opacity = 0.55 * (1 - age / 2.4); s.visible = supply.visible;
    }
    // foreground placement
    for (const k of Object.keys(fgPool)) fgPool[k].forEach((g) => { g.visible = false; });
    const used = {};
    for (const [kind, x, y, z, yaw = 0] of o.fg || []) {
      const i = used[kind] = (used[kind] ?? -1) + 1, g = fgPool[kind]?.[i];
      if (!g) continue;
      g.visible = true; g.position.set(x, y, z); g.rotation.y = yaw;
    }
  }
  return { update, barrels, gauge, boardY, boardT, machines, supply, tealCrates };
}

function blueprintTex() {
  const t = G.canvasTexture(512, 380);
  t.draw((c, w, h) => {
    c.fillStyle = '#2A5DA8'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1;
    for (let x = 0; x < w; x += 24) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y < h; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    c.strokeStyle = '#EAF3FF'; c.lineWidth = 7; c.lineJoin = 'round'; c.beginPath(); c.moveTo(20, 250);
    for (let i = 0; i < 4; i++) { const x = 60 + i * 110; c.lineTo(x, 250); c.lineTo(x, 90); c.lineTo(x + 40, 90); c.lineTo(x + 40, 250); }
    c.lineTo(w - 20, 250); c.stroke();
    c.fillStyle = '#EAF3FF'; c.font = '900 30px Display'; c.fillText('EXPANSION LOOP', 24, 330);
  });
  return t;
}
