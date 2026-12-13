// world.js: the desert, both pipelines, sky, clouds, trucks and props. Built once; update() poses it from t.
// Axes: x runs along both pipelines (east = +x), y is up, z points toward the default camera.
//   rival's straight orange line: z = 0          engineer's teal looped line: z = ZT (loops go to -z)
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
const { THREE } = G;

export const ZT = -46;                  // teal main line
export const TEAL = { y: 1.25, r: 0.62, period: 34, leg: 15, width: 9, fillet: 3.2, x0: -330, x1: 330 };
export const ORANGE = { y: 0.85, r: 0.58, x0: -420, x1: 420, seam: 12, span: 48 };

const C = (h) => new THREE.Color(h);
const rnd = (i, s = 1) => M.hash01(i, s);

// ------------------------------------------------------------------ sky
function skyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: C('#2F7DE1') }, mid: { value: C('#7DB8F0') }, hor: { value: C('#F4D9B0') },
      sunDir: { value: new THREE.Vector3(0.3, 0.6, -0.7).normalize() }, sunCol: { value: C('#FFF1C9') },
      stars: { value: 0 }, sunSize: { value: 1 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }`,
    fragmentShader: `uniform vec3 top, mid, hor, sunDir, sunCol; uniform float stars, sunSize; varying vec3 vDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){
        float y = clamp(vDir.y, -0.2, 1.0);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.22, y));
        c = mix(c, top, smoothstep(0.18, 0.85, y));
        float d = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
        c += sunCol * (pow(d, 900.0/sunSize) * 2.5 + pow(d, 18.0) * 0.28);
        if (stars > 0.0) {
          vec3 q = floor(vDir * 420.0);
          float s = step(0.9965, h(q)) * smoothstep(0.05, 0.3, y);
          c += vec3(s) * stars;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), mat);
  m.renderOrder = -10; m.frustumCulled = false;
  return m;
}

// ------------------------------------------------------------------ ground
function sandTexture() {
  // wind ripples + grain, deterministic
  const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, N, N);
  for (let i = 0; i < 70; i++) {
    const y0 = (i / 70) * N + rnd(i, 4) * 6;
    c.beginPath();
    for (let x = 0; x <= N; x += 8) {
      const y = y0 + Math.sin((x / N) * Math.PI * 2 * 2 + i * 0.7) * 5 + Math.sin((x / N) * Math.PI * 2 * 5 + i) * 1.6;
      x ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.strokeStyle = `rgba(150,90,40,${0.10 + rnd(i, 7) * 0.08})`; c.lineWidth = 2.2; c.stroke();
    c.strokeStyle = 'rgba(255,240,210,0.16)'; c.lineWidth = 1.4; c.translate(0, -2.4); c.stroke(); c.setTransform(1, 0, 0, 1, 0, 0);
  }
  for (let i = 0; i < 9000; i++) {
    const x = rnd(i, 11) * N, y = rnd(i, 12) * N, v = rnd(i, 13);
    c.fillStyle = v < 0.5 ? 'rgba(120,70,30,0.10)' : 'rgba(255,250,235,0.12)';
    c.fillRect(x, y, 1.3, 1.3);
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(70, 70); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// dune height; flattened along the two pipeline corridors so the pipes sit on graded ground
export function duneH(x, z) {
  let h = 2.2 * Math.sin(x * 0.021 + z * 0.013) + 1.4 * Math.sin(z * 0.047 - x * 0.017 + 1.3) + 0.7 * Math.sin(x * 0.063 + z * 0.041);
  h += 6 * M.clamp((-z - 140) / 200) * (0.6 + 0.4 * Math.sin(x * 0.012));   // big dunes far behind
  h += 3.5 * M.clamp((z - 60) / 90);
  const corr = (zc, w) => M.clamp((Math.abs(z - zc) - w) / 26);
  const f = Math.min(corr(0, 8), corr(ZT - TEAL.leg / 2, TEAL.leg / 2 + 10));
  return h * f - 0.15;
}
function ground() {
  const S = 1400, N = 220;
  const g = new THREE.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [];
  const sandL = C('#F2C38E'), sand = C('#E9B477'), sandD = C('#C98A4E'), road = C('#9A5A36');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = duneH(x, z);
    p.setY(i, h);
    const k = M.clamp(h / 4 * 0.5 + 0.5);
    const c = sandD.clone().lerp(sand, M.clamp(k * 1.6)).lerp(sandL, M.clamp(k * 1.6 - 0.8));
    // service roads: gravel strips beside each line
    const rd = Math.max(1 - Math.abs(z - 7.5) / 3.2, 1 - Math.abs(z - (ZT + 6.5)) / 3.0, 0);
    if (rd > 0) c.lerp(road, M.clamp(rd * 1.8) * 0.85);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, map: sandTexture() }));
  m.receiveShadow = true;
  return m;
}

// ------------------------------------------------------------------ teal looped line
// Polyline with every corner filleted, sampled densely; loops open/close with `breath` (-1..1).
export function tealPath(breath = 0, x0 = TEAL.x0, x1 = TEAL.x1) {
  const { period, leg, width, fillet } = TEAL;
  const w = width * (1 + 0.32 * breath), L = leg * (1 - 0.07 * breath);
  const pts = [[x0, ZT]];
  for (let xs = x0 + period * 0.5; xs + w < x1; xs += period) {
    pts.push([xs, ZT], [xs, ZT - L], [xs + w, ZT - L], [xs + w, ZT]);
  }
  pts.push([x1, ZT]);
  const out = [];
  const push = (x, z) => out.push(new THREE.Vector3(x, TEAL.y, z));
  push(...pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], [cx, cz] = pts[i + 1];
    const d1 = Math.hypot(bx - ax, bz - az), d2 = Math.hypot(cx - bx, cz - bz);
    const r = Math.min(fillet, d1 / 2.05, d2 / 2.05);
    const p0 = [bx + ((ax - bx) / d1) * r, bz + ((az - bz) / d1) * r], p2 = [bx + ((cx - bx) / d2) * r, bz + ((cz - bz) / d2) * r];
    // straight run to p0, then quadratic fillet via b
    const prev = out[out.length - 1], run = Math.hypot(p0[0] - prev.x, p0[1] - prev.z), n = Math.max(1, Math.ceil(run / 4));
    for (let k = 1; k <= n; k++) push(M.lerp(prev.x, p0[0], k / n), M.lerp(prev.z, p0[1], k / n));
    for (let k = 1; k <= 8; k++) {
      const s = k / 8, a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s;
      push(a * p0[0] + b * bx + c * p2[0], a * p0[1] + b * bz + c * p2[1]);
    }
  }
  const last = pts[pts.length - 1], prev = out[out.length - 1];
  const n = Math.max(1, Math.ceil(Math.hypot(last[0] - prev.x, last[1] - prev.z) / 4));
  for (let k = 1; k <= n; k++) push(M.lerp(prev.x, last[0], k / n), M.lerp(prev.z, last[1], k / n));
  return out;
}
function tubeFrom(points, r, segPerPt = 2, radial = 18) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
  return { geo: new THREE.TubeGeometry(curve, points.length * segPerPt, r, radial, false), curve };
}

// ------------------------------------------------------------------ props
function box(w, h, d, color, opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...opts }));
  m.castShadow = m.receiveShadow = true; return m;
}
function labelTex(w, h, draw) { const t = G.canvasTexture(w, h); t.draw(draw); return t; }
export function crateMesh(text, col = '#E2C08A') {
  const tex = labelTex(256, 256, (c, w, h) => {
    c.fillStyle = col; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(90,55,25,0.55)'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16);
    for (let i = 1; i < 4; i++) { c.fillStyle = 'rgba(120,80,40,0.25)'; c.fillRect(0, (h / 4) * i - 2, w, 4); }
    c.fillStyle = '#2b2118'; c.font = '900 34px Display'; c.textAlign = 'center'; c.fillText(text, w / 2, h / 2 + 4);
    c.font = '700 20px UI'; c.fillText('THIS SIDE UP ↑', w / 2, h / 2 + 40);
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.castShadow = m.receiveShadow = true; return m;
}
function cloud(seed, scale = 1) {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#FFF6E3', emissive: '#E9D6C0', emissiveIntensity: 0.38, fog: false });
  const n = 7 + Math.floor(rnd(seed, 3) * 5);
  for (let i = 0; i < n; i++) {
    const s = (5 + rnd(seed * 31 + i, 5) * 6) * scale;
    const m = new THREE.Mesh(new THREE.SphereGeometry(s, 18, 12), mat);
    m.position.set((i - n / 2) * 6.2 * scale + rnd(seed * 7 + i, 6) * 4, s * 0.35 + rnd(seed + i, 9) * 4 * scale, rnd(seed * 3 + i, 8) * 6 * scale);
    m.scale.y = 0.78;
    g.add(m);
  }
  return g;
}
export function truckMesh(motto) {
  const g = new THREE.Group();
  const rust = '#D9682A', dark = '#2A2A30', chrome = { color: '#D8DDE3', metalness: 0.9, roughness: 0.2 };
  const cab = box(2.6, 2.3, 2.5, rust, { roughness: 0.4, metalness: 0.25 }); cab.position.set(3.2, 2.05, 0); g.add(cab);
  const roof = box(2.4, 0.18, 2.3, '#B8501C'); roof.position.set(3.15, 3.28, 0); g.add(roof);
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.22, 16), new THREE.MeshStandardMaterial({ color: '#FFB000', emissive: '#FF8A00', emissiveIntensity: 0.6 })); beacon.position.set(3.0, 3.48, 0); g.add(beacon);
  const hood = box(1.5, 1.2, 2.3, rust, { roughness: 0.4, metalness: 0.25 }); hood.position.set(5.2, 1.55, 0); g.add(hood);
  const grille = box(0.08, 0.9, 1.6, '#2E2E33', { metalness: 0.6, roughness: 0.4 }); grille.position.set(5.97, 1.5, 0); g.add(grille);
  for (let i = 0; i < 5; i++) { const sl = box(0.1, 0.06, 1.5, '#C9CED6', chrome); sl.position.set(6.0, 1.15 + i * 0.18, 0); g.add(sl); }
  const bump = box(0.35, 0.35, 2.6, '#C9CED6', chrome); bump.position.set(6.05, 0.85, 0); g.add(bump);
  for (const z of [-0.85, 0.85]) { const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 18), new THREE.MeshStandardMaterial({ color: '#FFF6D8', emissive: '#FFE9A8', emissiveIntensity: 0.5 })); hl.rotation.z = Math.PI / 2; hl.position.set(6.0, 1.9, z); g.add(hl); }
  const win = box(0.05, 0.95, 2.1, '#7FB6E8', { roughness: 0.05, metalness: 0.6 }); win.position.set(4.52, 2.62, 0); g.add(win);
  for (const z of [-1.27, 1.27]) { const sw = box(1.2, 0.8, 0.04, '#7FB6E8', { roughness: 0.05, metalness: 0.6 }); sw.position.set(3.7, 2.65, z); g.add(sw); }
  const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.0, 12), new THREE.MeshStandardMaterial(chrome)); stack.position.set(1.75, 2.9, -1.1); g.add(stack);
  const bed = box(6.4, 0.5, 2.6, '#9A4418', { roughness: 0.6 }); bed.position.set(-1.4, 1.15, 0); g.add(bed);
  for (const z of [-1.25, 1.25]) { const rail = box(6.2, 0.4, 0.08, '#7A3412'); rail.position.set(-1.4, 1.6, z); g.add(rail); }
  const chassis = box(9.2, 0.45, 1.6, dark); chassis.position.set(0.4, 0.7, 0); g.add(chassis);
  const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.4, 28), new THREE.MeshStandardMaterial({ color: '#C77A3A', metalness: 0.7, roughness: 0.3 }));
  reel.rotation.x = Math.PI / 2; reel.position.set(-2.2, 2.3, 0); reel.castShadow = true; g.add(reel);
  const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.45, 22), wm = new THREE.MeshStandardMaterial({ color: '#1A1A1A', roughness: 0.9 }), hub = new THREE.MeshStandardMaterial(chrome);
  for (const x of [4.6, -1.0, -2.6]) for (const z of [-1.15, 1.15]) {
    const w = new THREE.Mesh(wheelGeo, wm); w.rotation.x = Math.PI / 2; w.position.set(x, 0.62, z); w.castShadow = true; g.add(w);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.47, 16), hub); h.rotation.x = Math.PI / 2; h.position.set(x, 0.62, z); g.add(h);
  }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  // welded steel motto plate on the door side (+z)
  const plateTex = labelTex(1024, 384, (c, w, h) => {
    const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#C9CED6'); gr.addColorStop(0.5, '#9EA6B1'); gr.addColorStop(1, '#7E8792');
    c.fillStyle = gr; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#5E6670'; c.lineWidth = 14; c.strokeRect(10, 10, w - 20, h - 20);
    for (let i = 0; i < 46; i++) { c.fillStyle = 'rgba(60,40,30,0.5)'; c.beginPath(); c.arc(18 + (i / 45) * (w - 36), 14, 7, 0, 7); c.fill(); c.beginPath(); c.arc(18 + (i / 45) * (w - 36), h - 14, 7, 0, 7); c.fill(); }
    c.fillStyle = '#1C1F24'; c.textAlign = 'center';
    c.font = '900 118px Display'; c.fillText(motto[0], w / 2, 170);
    c.font = '900 118px Display'; c.fillText(motto[1], w / 2, 300);
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.86), new THREE.MeshStandardMaterial({ map: plateTex, metalness: 0.55, roughness: 0.35 }));
  plate.position.set(3.15, 1.85, 1.27); g.add(plate);
  g.userData.plate = plate;
  return g;
}
export function sidebooom() {
  const g = new THREE.Group(), y = '#F2B705';
  const body = box(3.4, 1.6, 2.4, y, { roughness: 0.5 }); body.position.y = 1.4; g.add(body);
  const tr = box(4.0, 0.8, 0.7, '#2A2A2A'); tr.position.set(0, 0.4, 1.0); g.add(tr);
  const tr2 = tr.clone(); tr2.position.z = -1.0; g.add(tr2);
  const boom = box(0.3, 7.5, 0.3, y); boom.position.set(0, 4.6, 1.6); boom.rotation.x = 0.45; g.add(boom);
  return g;
}

// ------------------------------------------------------------------ the set
export function worldSet() {
  const scene = new THREE.Scene();
  const cam = G.camera(50, 0.3, 2000);
  const sky = skyDome(); scene.add(sky);
  scene.fog = new THREE.Fog('#F4D9B0', 160, 900);

  const sun = new THREE.DirectionalLight('#FFF1D6', 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
  const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 400;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight('#BFE0FF', '#E0A860', 1.15); scene.add(hemi);
  const amb = new THREE.AmbientLight('#ffffff', 0.12); scene.add(amb);

  const gnd = ground(); scene.add(gnd);

  // environment for glossy pipes: a quick sky-coloured room
  const envScene = new THREE.Scene();
  envScene.background = C('#8EC3F0');
  const envGround = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshBasicMaterial({ color: '#E9B477', side: THREE.DoubleSide }));
  envGround.rotation.x = -Math.PI / 2; envGround.position.y = -5; envScene.add(envGround);
  const envSun = new THREE.Mesh(new THREE.SphereGeometry(6, 16, 8), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); envSun.position.set(30, 40, -40); envScene.add(envSun);
  const env = new THREE.PMREMGenerator(G.R).fromScene(envScene, 0.02).texture;

  // growth clipping: the race shot reveals each line up to its head
  G.R.localClippingEnabled = true;
  const clipT = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e5), clipO = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 1e5);
  // teal line
  const tealMat = new THREE.MeshStandardMaterial({ color: '#17A398', roughness: 0.28, metalness: 0.35, envMap: env, envMapIntensity: 0.9, clippingPlanes: [clipT], clipShadows: true });
  let tealBreath = null;
  const teal = new THREE.Mesh(tubeFrom(tealPath(0), TEAL.r).geo, tealMat);
  teal.castShadow = true; teal.receiveShadow = true; scene.add(teal);
  const setTeal = (b) => {
    const q = Math.round(b * 400) / 400;
    if (q === tealBreath) return;
    tealBreath = q; teal.geometry.dispose(); teal.geometry = tubeFrom(tealPath(q), TEAL.r).geo;
    placeTealHardware(q);
  };
  // sleepers, clamps and flanges along the teal line, instanced
  const tealPts = () => tealPath(tealBreath ?? 0);
  const NS = 900;
  const sleeper = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.75, 1.9), new THREE.MeshStandardMaterial({ color: '#D9C7A6', roughness: 0.95 , clippingPlanes: [clipT], clipShadows: true }), NS);
  const clamp = new THREE.InstancedMesh(new THREE.CylinderGeometry(TEAL.r * 1.07, TEAL.r * 1.07, 0.16, 20), new THREE.MeshStandardMaterial({ color: '#1F2E6B', roughness: 0.4, metalness: 0.4, envMap: env , clippingPlanes: [clipT], clipShadows: true }), NS * 2);
  const flange = new THREE.InstancedMesh(new THREE.CylinderGeometry(TEAL.r * 1.22, TEAL.r * 1.22, 0.32, 24), new THREE.MeshStandardMaterial({ color: '#145A4E', roughness: 0.35, metalness: 0.5, envMap: env , clippingPlanes: [clipT], clipShadows: true }), NS);
  for (const im of [sleeper, clamp, flange]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
  function placeTealHardware(b) {
    const curve = new THREE.CatmullRomCurve3(tealPath(b), false, 'centripetal');
    const len = curve.getLength(), n = Math.min(NS, Math.floor(len / 6.5));
    let ci = 0, fi = 0;
    for (let i = 0; i < NS; i++) {
      if (i >= n) { _m.makeScale(0, 0, 0); sleeper.setMatrixAt(i, _m); continue; }
      const u = (i + 0.5) / n, p = curve.getPointAt(u), tg = curve.getTangentAt(u);
      const yaw = Math.atan2(-tg.z, tg.x);
      _q.setFromAxisAngle(_up, yaw);
      _p.set(p.x, TEAL.y - TEAL.r - 0.3, p.z); _m.compose(_p, _q, _s); sleeper.setMatrixAt(i, _m);
      // a pair of clamps over every sleeper, a flange every third
      const rq = new THREE.Quaternion().setFromUnitVectors(_up, tg);
      for (const d of [-0.32, 0.32]) {
        const pp = p.clone().addScaledVector(tg, d);
        _m.compose(pp, rq, _s); clamp.setMatrixAt(ci++, _m);
      }
      if (i % 3 === 1) { const pp = curve.getPointAt(Math.min(1, u + 1.6 / len)); _m.compose(pp, rq, _s); flange.setMatrixAt(fi++, _m); }
    }
    for (; ci < NS * 2; ci++) { _m.makeScale(0, 0, 0); clamp.setMatrixAt(ci, _m); }
    for (; fi < NS; fi++) { _m.makeScale(0, 0, 0); flange.setMatrixAt(fi, _m); }
    sleeper.instanceMatrix.needsUpdate = clamp.instanceMatrix.needsUpdate = flange.instanceMatrix.needsUpdate = true;
  }
  setTeal(0);

  // orange line: one long straight tube whose vertices bow between anchors (heat) or pull tight (cold)
  const OL = ORANGE.x1 - ORANGE.x0;
  const orangeGeo = new THREE.CylinderGeometry(ORANGE.r, ORANGE.r, OL, 20, 700, true); orangeGeo.rotateZ(Math.PI / 2);
  const oBase = orangeGeo.attributes.position.array.slice();
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#F2672A', roughness: 0.25, metalness: 0.3, envMap: env, envMapIntensity: 0.9, clippingPlanes: [clipO], clipShadows: true });
  const orange = new THREE.Mesh(orangeGeo, orangeMat); orange.position.y = ORANGE.y; orange.castShadow = orange.receiveShadow = true; scene.add(orange);
  const oSup = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.55, 1.5), new THREE.MeshStandardMaterial({ color: '#CFC2AA', roughness: 0.95 , clippingPlanes: [clipO], clipShadows: true }), 80);
  const oSeam = new THREE.InstancedMesh(new THREE.CylinderGeometry(ORANGE.r * 1.05, ORANGE.r * 1.05, 0.12, 20), new THREE.MeshStandardMaterial({ color: '#B6431A', roughness: 0.4, metalness: 0.4 , clippingPlanes: [clipO], clipShadows: true }), 80);
  oSup.castShadow = oSup.receiveShadow = oSeam.castShadow = true; scene.add(oSup, oSeam);
  // stakes along the rival line
  const stakes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), new THREE.MeshLambertMaterial({ color: '#E03A2A' }), 70);
  for (let i = 0; i < 70; i++) { _m.makeTranslation(ORANGE.x0 + i * 12 + 3, 0.5, 10.6); stakes.setMatrixAt(i, _m); }
  stakes.castShadow = true; scene.add(stakes);
  const bowAt = (x, bow, tight) => {
    // lateral bow (z) and lift (y) between anchors every `span` m; tight pulls it into a slight sag-free line + shiver
    const ph = ((x - ORANGE.x0) / ORANGE.span) % 1, s = Math.sin(Math.PI * ph);
    return [bow * s * s * 1.0 + tight * 0.07 * s * Math.sin(x * 2.1 + shT * 95), bow * 0.35 * s * s * Math.sin(x * 0.37 + 0.6) + tight * 0.05 * s * Math.sin(x * 1.7 - shT * 83)];
  };
  let shT = 0;
  let oKey = null;
  function setOrange(bow, tight, t = 0) {
    shT = t;
    const key = `${bow.toFixed(3)}|${tight.toFixed(3)}|${tight > 0 ? t.toFixed(4) : 0}`;
    if (key !== oKey) {
      oKey = key;
      const a = orangeGeo.attributes.position.array;
      for (let i = 0; i < a.length; i += 3) {
        const x = oBase[i] + ORANGE.x0 + OL / 2, [dz, dy] = bowAt(x, bow, tight);
        a[i] = oBase[i]; a[i + 1] = oBase[i + 1] + dy; a[i + 2] = oBase[i + 2] + dz;
      }
      orangeGeo.attributes.position.needsUpdate = true;
      for (let i = 0; i < 80; i++) {
        const x = ORANGE.x0 + i * 10.5 + 2, [dz, dy] = bowAt(x, bow, tight);
        _m.makeTranslation(x, ORANGE.y - ORANGE.r - 0.22 + Math.max(0, dy) * 0, 0); oSup.setMatrixAt(i, _m);
        const sx = ORANGE.x0 + i * ORANGE.seam, [sz, sy] = bowAt(sx, bow, tight);
        _q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2); _p.set(sx, ORANGE.y + sy, sz); _m.compose(_p, _q, _s); oSeam.setMatrixAt(i, _m);
      }
      oSup.instanceMatrix.needsUpdate = oSeam.instanceMatrix.needsUpdate = true;
    }
  }
  setOrange(0, 0);

  // clouds: a far ring of puffy cumulus
  const clouds = [];
  for (let i = 0; i < 14; i++) {
    const c = cloud(i + 1, 1.6 + rnd(i, 21) * 1.4);
    const a = -Math.PI * 0.95 + (i / 14) * Math.PI * 1.9 + rnd(i, 22) * 0.2, R = 420 + rnd(i, 23) * 160;
    c.position.set(Math.sin(a) * R, 70 + rnd(i, 24) * 70, -Math.cos(a) * R);
    c.lookAt(0, c.position.y, 0);
    c.userData.home = c.position.clone(); clouds.push(c); scene.add(c);
  }
  // rocks
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.5, 0), new THREE.MeshStandardMaterial({ color: '#4A3A34', roughness: 0.9, flatShading: true }), 500);
  for (let i = 0; i < 500; i++) {
    const x = (rnd(i, 31) - 0.5) * 700, z = (rnd(i, 32) - 0.5) * 300 - 20;
    if (Math.abs(z) < 4 || Math.abs(z - ZT + TEAL.leg / 2) < TEAL.leg / 2 + 3 || (x > -24 && x < 32 && z > 3 && z < 34)) { _m.makeScale(0, 0, 0); rocks.setMatrixAt(i, _m); continue; }
    const s = 0.25 + rnd(i, 33) ** 3 * 2.2;
    _q.setFromEuler(new THREE.Euler(rnd(i, 34) * 3, rnd(i, 35) * 3, 0)); _p.set(x, duneH(x, z) + s * 0.2, z); _s.set(s, s * 0.7, s);
    _m.compose(_p, _q, _s); rocks.setMatrixAt(i, _m);
  }
  _s.set(1, 1, 1);
  rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);

  // camps: rival truck + crates by the orange line, engineer's crates by the teal line
  const truck = truckMesh(['ПРЯМАЯ —', 'КОРОЧЕ ВСЕГО']); truck.position.set(6, 0, 14); scene.add(truck);
  const crates = [];
  for (let i = 0; i < 5; i++) { const c = crateMesh('SHARPEDGE', '#E9B98A'); c.position.set(17 + (i % 3) * 1.15, 0.55 + Math.floor(i / 3) * 1.1, 12.0); scene.add(c); crates.push(c); }
  for (let i = 0; i < 4; i++) { const c = crateMesh('TRAILBLAZER'); c.position.set(-6 + (i % 2) * 1.15 + 4, 0.55 + Math.floor(i / 2) * 1.1, ZT + 9); scene.add(c); crates.push(c); }

  // extra hero objects scenes switch on
  const extras = new THREE.Group(); scene.add(extras);
  // anchors on the rival line: timber-cased block with hazard stripes + a heavy bolted clamp
  const anchorTex = labelTex(512, 256, (c, w, h) => {
    c.fillStyle = '#B98A55'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(80,50,20,0.25)'; c.fillRect(0, i * 44, w, 3); }
    for (let i = -4; i < 12; i++) { c.fillStyle = i % 2 ? '#F2C230' : '#1B1B1E'; c.beginPath(); c.moveTo(i * 60, 0); c.lineTo(i * 60 + 60, 0); c.lineTo(i * 60 + 20, 60); c.lineTo(i * 60 - 40, 60); c.fill(); }
    c.fillStyle = '#1B1B1E'; c.font = '900 64px Display'; c.textAlign = 'center'; c.fillText('ANCHOR A-1', w / 2, 170);
  });
  const anchors = [];
  for (const ax of [12, 60]) {
    const g = new THREE.Group();
    const blk = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 2.4), new THREE.MeshStandardMaterial({ map: anchorTex, roughness: 0.85 })); blk.position.y = 0.4; g.add(blk);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(ORANGE.r * 1.25, ORANGE.r * 1.25, 1.0, 24), new THREE.MeshStandardMaterial({ color: '#59606B', metalness: 0.8, roughness: 0.3, envMap: env }));
    ring.rotation.z = Math.PI / 2; ring.position.y = ORANGE.y; g.add(ring);
    for (const sz of [-0.75, 0.75]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 12), new THREE.MeshStandardMaterial({ color: '#C9CED6', metalness: 0.9, roughness: 0.25 })); b.position.set(0, 1.2, sz); g.add(b); }
    g.traverse((o) => { o.castShadow = o.receiveShadow = true; });
    g.position.x = ax; g.visible = false; scene.add(g); anchors.push(g);
  }
  const booms = [sidebooom(), sidebooom()];
  booms.forEach((b) => { b.traverse((o) => { o.castShadow = true; }); b.visible = false; scene.add(b); });
  // geysers: droplets fired from burst seams; each droplet replays a ballistic arc every `life` seconds
  const NG = 26, ND = 3200, life = 1.9, HERO = 700;
  const seams = [];
  for (let g = 0; g < NG; g++) seams.push({ x: -96 + g * 12 + 12 * Math.floor(M.hash01(g, 61) * 1.5), delay: g === 0 ? 0 : 0.12 + g * 0.11 + M.hash01(g, 62) * 0.25 });
  // the hero seam (the first BAH) is the one at x = 36, mid-span between the two anchors
  seams[0].x = 36;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: '#160F0A', roughness: 0.12, metalness: 0.25, envMap: env, envMapIntensity: 0.9 }), ND);
  drops.castShadow = true; drops.frustumCulled = false; scene.add(drops);
  const puddleGeo = new THREE.CircleGeometry(1, 32); puddleGeo.rotateX(-Math.PI / 2);
  const puddles = new THREE.InstancedMesh(puddleGeo, new THREE.MeshStandardMaterial({ color: '#120C08', roughness: 0.3, metalness: 0.1, envMap: env, envMapIntensity: 0.35 }), NG);
  puddles.receiveShadow = true; puddles.frustumCulled = false; scene.add(puddles);
  const DR = [];
  for (let i = 0; i < ND; i++) DR.push({ g: i < HERO ? 0 : i % NG, h: M.hash01(i, 71), vy: 12 + M.hash01(i, 72) * 10, vx: (M.hash01(i, 73) - 0.5) * (i < HERO ? 2.2 : 3.4), vz: (M.hash01(i, 74) - 0.5) * (i < HERO ? 2.2 : 3.4), s: 0.5 + M.hash01(i, 75) ** 2 * 1.6 });
  function updateExtras(t, o) {
    anchors.forEach((a) => { a.visible = !!o.anchors; });
    booms[0].visible = booms[1].visible = o.tealHead !== undefined;
    if (o.tealHead !== undefined) {
      booms[0].position.set(o.orangeHead + 3, 0, -4); booms[0].rotation.y = Math.PI;
      booms[1].position.set(o.tealHead + 3, 0, ZT + 4.5); booms[1].rotation.y = Math.PI;
    }
    const tb = o.burst;   // time of the first burst, or undefined
    for (let i = 0; i < ND; i++) {
      const d = DR[i], sm = seams[d.g];
      const tl = tb === undefined ? -1 : t - tb - sm.delay;
      const st = d.h * life;
      if (tl < st || d.g >= (o.geysers ?? NG)) { _m.makeScale(0, 0, 0); drops.setMatrixAt(i, _m); continue; }
      const age = (tl - st) % life;
      const boost = Math.min(1, (tl + 0.2) / 0.6);
      const y = ORANGE.y + d.vy * boost * age - 4.9 * age * age;
      if (y < -0.2) { _m.makeScale(0, 0, 0); drops.setMatrixAt(i, _m); continue; }
      const sc = d.s * (1.25 - age / life * 0.6);
      _p.set(sm.x + d.vx * age, y, d.vz * age); const vyn = Math.abs(d.vy * boost - 9.8 * age); _s.set(sc, sc * (1 + Math.min(2.2, vyn * 0.12)), sc);
      _q.identity(); _m.compose(_p, _q, _s); drops.setMatrixAt(i, _m);
    }
    _s.set(1, 1, 1);
    drops.instanceMatrix.needsUpdate = true;
    for (let g = 0; g < NG; g++) {
      const tl = tb === undefined ? -1 : t - tb - seams[g].delay;
      const r = tl > 0 && g < (o.geysers ?? NG) ? Math.min(9, 1 + tl * 2.2) : 0;
      _p.set(seams[g].x + 0.5, duneH(seams[g].x, 0) + 0.03 + g * 0.0005, 1.2); _s.set(r, 1, r * 0.8); _q.identity(); _m.compose(_p, _q, _s); puddles.setMatrixAt(g, _m);
    }
    _s.set(1, 1, 1);
    puddles.instanceMatrix.needsUpdate = true;
  }

  const set = {
    scene, camera: cam, sun, hemi, amb, sky, teal, orange, truck, extras, env, tealMat, orangeMat, clouds, seams, anchors,
    // view: { cam:[x,y,z], at:[x,y,z], fov, roll, tod, bow, tight, breath, shadowAt:[x,z] }
    update(t, u, o = {}) {
      const tod = o.tod || DAY;
      G.lookFrom(cam, o.cam || [0, 8, 30], o.at || [0, 2, 0], o.roll || 0);
      cam.fov = o.fov || 50; cam.updateProjectionMatrix();
      // sky / light by time of day
      const S = sky.material.uniforms;
      S.top.value.set(tod.top); S.mid.value.set(tod.mid); S.hor.value.set(tod.hor); S.stars.value = tod.stars || 0;
      S.sunCol.value.set(tod.sunCol || '#FFF1C9'); S.sunSize.value = tod.sunSize || 1;
      const sd = new THREE.Vector3(...(tod.sunDir || [0.35, 0.62, -0.7])).normalize();
      S.sunDir.value.copy(sd);
      const focus = o.shadowAt || [(o.at || [0, 0, 0])[0], (o.at || [0, 0, 0])[2]];
      sun.position.set(focus[0] + sd.x * 150, sd.y * 150, focus[1] + sd.z * 150);
      sun.target.position.set(focus[0], 0, focus[1]); sun.target.updateMatrixWorld();
      const sr = o.shadowR || 45; sc.left = -sr; sc.right = sr; sc.top = sr; sc.bottom = -sr; sc.updateProjectionMatrix();
      sun.color.set(tod.key); sun.intensity = tod.keyI;
      hemi.color.set(tod.skyL); hemi.groundColor.set(tod.gndL); hemi.intensity = tod.hemiI;
      scene.fog.color.set(tod.fog); scene.fog.near = tod.fogNear ?? 160; scene.fog.far = tod.fogFar ?? 900;
      tealMat.envMapIntensity = orangeMat.envMapIntensity = tod.env ?? 0.9;
      for (const c of clouds) { c.position.x = c.userData.home.x + t * 1.2; c.visible = !tod.noClouds; }
      setTeal(o.breath || 0);
      setOrange(o.bow || 0, o.tight || 0, t);
      clipT.constant = o.tealHead ?? 1e5; clipO.constant = o.orangeHead ?? 1e5;
      updateExtras(t, o);
      orange.visible = o.orange !== false; teal.visible = o.teal !== false;
      truck.visible = o.truck !== false; for (let i = 0; i < 5; i++) crates[i].visible = truck.visible;
      if (o.extra) o.extra(t, set);
    },
  };
  return set;
}

// times of day
export const DAY = { top: '#2F7DE1', mid: '#78B6F0', hor: '#F4D9B0', key: '#FFF1D6', keyI: 2.9, skyL: '#BFE0FF', gndL: '#E3A862', hemiI: 1.05, fog: '#F1D9B6', sunDir: [0.55, 0.62, 0.56] };
export const NOON = { top: '#3B8BE8', mid: '#A9D2F5', hor: '#FFF1D2', key: '#FFFFFF', keyI: 3.4, skyL: '#DCEEFF', gndL: '#F0B870', hemiI: 1.25, fog: '#FBE9C8', fogNear: 90, fogFar: 600, sunDir: [0.12, 0.95, -0.3], sunSize: 1.6 };
export const NIGHT = { top: '#0A1636', mid: '#14275A', hor: '#3A5A9E', key: '#A9C6FF', keyI: 1.7, skyL: '#5A7CC8', gndL: '#2A2850', hemiI: 1.0, fog: '#16244A', fogNear: 80, fogFar: 520, sunDir: [0.45, 0.6, 0.5], sunCol: '#DDE8FF', sunSize: 0.6, stars: 1, env: 0.4, noClouds: true };
export const DAWN = { top: '#3E3A8F', mid: '#6E5BC7', hor: '#F6B37D', key: '#FFB27A', keyI: 2.0, skyL: '#B79BE0', gndL: '#B9733F', hemiI: 0.85, fog: '#E7A1B5', fogNear: 110, fogFar: 700, sunDir: [0.75, 0.08, -0.66], sunCol: '#FFD2A0', sunSize: 2.2, env: 0.6 };
export const SUNSET = { top: '#2B4FA8', mid: '#E58C6A', hor: '#FFC27A', key: '#FFB066', keyI: 2.2, skyL: '#F2B8A0', gndL: '#C9803F', hemiI: 0.9, fog: '#F7B98A', fogNear: 120, fogFar: 760, sunDir: [-0.8, 0.12, -0.58], sunCol: '#FFD08A', sunSize: 2.0, env: 0.7 };
export function todMix(a, b, k) {
  const o = {};
  for (const key of Object.keys(a)) {
    const va = a[key], vb = b[key] ?? va;
    if (typeof va === 'string' && va[0] === '#') o[key] = M.mix(va, vb, k);
    else if (Array.isArray(va)) o[key] = va.map((v, i) => M.lerp(v, vb[i], k));
    else if (typeof va === 'number') o[key] = M.lerp(va, vb, k);
    else o[key] = k < 0.5 ? va : vb;
  }
  for (const key of Object.keys(b)) if (!(key in o)) o[key] = k < 0.5 ? a[key] : b[key];
  if (o.stars === undefined) o.stars = 0;
  o.stars = M.lerp(a.stars || 0, b.stars || 0, k);
  return o;
}
