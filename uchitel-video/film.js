// «Девять из десяти» — плоские персонажи в 3D-аудитории. window.frame(t) → dataURL кадра 9:16.
import * as THREE from './vendor/three.module.min.js';
import { buildRoom, seat, rowY, rowZ, XS, BOARD } from './room.js';

const GW = 720, GH = 1280;
const glc = document.getElementById('g'), out = document.getElementById('c'), octx = out.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas: glc, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setSize(GW, GH, false); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12; renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x120d08); scene.fog = new THREE.Fog(0x2a1c10, 14, 30);
const room = buildRoom(scene);
const cam = new THREE.PerspectiveCamera(50, GW / GH, 0.06, 60);
const TL = window.TIMELINE;

// ---------- утилиты ----------
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const sm5 = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (t, a, b) => sm((t - a) / (b - a));
const R = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const env = (who, t) => { const e = TL.env[who]; if (!e) return 0; const i = Math.floor(t * 30); return e[i] || 0; };

// ---------- спрайт-персонаж (билборд, всегда в плоскости кадра) ----------
class Sprite {
  constructor(wM, hM, ppm, padM, layerName) {
    this.wM = wM; this.hM = hM; this.ppm = ppm; this.padM = padM;
    this.c = document.createElement('canvas'); this.c.width = Math.round(wM * ppm); this.c.height = Math.round(hM * ppm);
    this.ctx = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const g = new THREE.PlaneGeometry(wM, hM); g.translate(0, hM / 2 - padM, 0);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, alphaTest: 0.04, toneMapped: false, color: 0xf6ecdc });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.renderOrder = 2; scene.add(this.mesh);
    this.cache = new Map(); this.key = null;
  }
  draw(fn) { const c = this.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.c.width, this.c.height); const k = this.ppm / 100; c.setTransform(k, 0, 0, k, this.c.width / 2, this.c.height - this.padM * this.ppm); fn(c); if (this.mat.map !== this.tex) this.mat.map = this.tex; this.tex.needsUpdate = true; this.key = null; }
  cached(key, fn) {
    if (this.key === key) return; let t = this.cache.get(key);
    if (!t) { const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height; const x = c.getContext('2d'); const k = this.ppm / 100; x.setTransform(k, 0, 0, k, c.width / 2, c.height - this.padM * this.ppm); fn(x); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.cache.set(key, t); }
    this.mat.map = t; this.mat.needsUpdate = true; this.key = key;
  }
  // мировая точка → координаты рисунка (см) с учётом того, что спрайт повёрнут к камере
  toLocal(p) {
    const n = V(0, 0, 1).applyQuaternion(this.mesh.quaternion), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, this.mesh.position);
    const dir = p.clone().sub(cam.position).normalize(), hit = new THREE.Vector3();
    new THREE.Ray(cam.position.clone(), dir).intersectPlane(pl, hit); if (!hit) return [0, -100];
    const l = this.mesh.worldToLocal(hit.clone()); return [l.x * 100, -l.y * 100];
  }
}

// ---------- персонажи ----------
const prof = new Sprite(2.4, 2.3, 760, 0.12); const PS = 0.9; prof.mesh.scale.setScalar(PS);
const hand = new Sprite(0.8, 0.8, 1000, 0.4); hand.mesh.scale.setScalar(0.32);      // крупная рука с мелом для сверхкрупных планов
const PERS = [];                                     // ученики
for (let r = 0; r < 6; r++) for (let s = 0; s < 8; s++) {
  let name = null;
  if (r === 0 && s === 4) name = 'savva'; if (r === 2 && s === 3) name = 'gosha'; if (r === 3 && s === 4) name = 'tosha';
  const i = r * 8 + s;
  const spec = name ? SPEC[name] : { hair: CROWD_HAIR[(r * 3 + s * 5 + (r > 2 ? 1 : 0)) % 6][0], hc: CROWD_HAIR[(r * 3 + s * 5 + (r > 2 ? 1 : 0)) % 6][1], jacket: CROWD_JACKET[(r * 2 + s * 7 + 1) % 6] };
  const sp = new Sprite(1.0, 1.55, name ? 760 : 230, 0.2);
  const p = seat(r, s); sp.mesh.position.copy(p);
  PERS.push({ i, r, s, name, spec, sp, base: p.clone(), seed: R(i * 7 + 3) });
}
const P = n => PERS.find(x => x.name === n);
const contact = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }));
contact.rotation.x = -Math.PI / 2; contact.scale.set(1, 0.45, 1); scene.add(contact);

// ---------- мел на доске ----------
const LINES = ['9 × 1 = 9', '9 × 2 = 18', '9 × 3 = 27', '9 × 4 = 36', '9 × 5 = 45', '9 × 6 = 54', '9 × 7 = 63', '9 × 8 = 72', '9 × 9 = 81', '9 × 10 = 91'];
const COLX = -3.6, LINE_Y = i => 2.45 - i * 0.17;
class Chalk {
  constructor(text, x0, yc, wM, hM, sizeM, ppm) {
    this.text = text; this.x0 = x0; this.yc = yc; this.wM = wM; this.hM = hM; this.ppm = ppm; this.size = sizeM * ppm;
    this.c = document.createElement('canvas'); this.c.width = Math.round(wM * ppm); this.c.height = Math.round(hM * ppm); this.x = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false, color: 0xe9eee4 }));
    this.mesh.position.set(x0 + wM / 2, yc, BOARD.z + 0.075); scene.add(this.mesh); this.mesh.renderOrder = 1;
    this.state = ''; this.reveal = 0; this.full = {};
    const m = this.x; m.font = `900 ${this.size}px Subs`; this.textW = text === '—' ? this.c.width * 0.75 : m.measureText(text).width;
  }
  base(glow, emph) { // полностью написанная строка (кэш) с меловой фактурой
    const key = glow.toFixed(2) + emph.toFixed(2); if (this.full[key]) return this.full[key];
    const c = document.createElement('canvas'); c.width = this.c.width; c.height = this.c.height; const x = c.getContext('2d');
    const pad = this.size * 0.12, y = this.c.height / 2 + this.size * 0.05;
    if (this.text === '—') { x.strokeStyle = '#f2f2ea'; x.lineWidth = this.size * 0.07; x.lineCap = 'round'; x.beginPath(); x.moveTo(pad, y); x.quadraticCurveTo(this.c.width * 0.4, y - 4, this.textW, y + 3); x.stroke(); }
    else {
      x.font = `900 ${this.size}px Subs`; x.textBaseline = 'middle';
      if (glow > 0) { x.shadowColor = `rgba(255,200,80,${0.9 * glow})`; x.shadowBlur = this.size * 0.35; }
      if (emph > 0) { x.shadowColor = `rgba(255,255,255,${emph})`; x.shadowBlur = this.size * 0.4 * emph; }
      const col = glow > 0 ? `rgb(255,${Math.round(lerp(245, 214, glow))},${Math.round(lerp(235, 120, glow))})` : '#f4f4ec';
      x.fillStyle = col; x.fillText(this.text, pad, y); if (glow > 0 || emph > 0) { x.shadowBlur = 0; x.fillText(this.text, pad, y); }
    }
    x.globalCompositeOperation = 'destination-out'; // меловая фактура
    const sp = c.height / 230; for (let i = 0; i < 16000; i++) { x.fillStyle = `rgba(0,0,0,${0.15 + R(i * 3 + this.text.length) * 0.45})`; const s = (0.8 + R(i * 7) * 1.6) * sp; x.fillRect(R(i * 11 + 1) * c.width, R(i * 13 + 2) * c.height, s, s * 0.7); }
    this.full[key] = c; return c;
  }
  set(reveal, glow = 0, emph = 0) {
    reveal = clamp(reveal); const st = Math.round(reveal * 120) + '|' + glow.toFixed(2) + '|' + emph.toFixed(2);
    this.reveal = reveal; this.mesh.visible = reveal > 0.001; if (st === this.state) return; this.state = st;
    const x = this.x; x.clearRect(0, 0, this.c.width, this.c.height);
    if (reveal > 0) { const w = this.size * 0.12 + this.textW * reveal + 2; x.drawImage(this.base(glow, emph), 0, 0, w, this.c.height, 0, 0, w, this.c.height); }
    this.tex.needsUpdate = true;
  }
  head() { // где сейчас кончик мела (мир)
    const px = this.size * 0.12 + this.textW * this.reveal, wob = Math.sin(this.reveal * 40) * 0.012;
    return V(this.x0 + px / this.ppm, this.yc - 0.01 + wob, BOARD.z + 0.08);
  }
}
const rule = new Chalk('—', COLX, 2.6, 1.1, 0.1, 0.12, 900);
const chalk = LINES.map((s, i) => new Chalk(s, COLX, LINE_Y(i), 1.6, 0.2, 0.14, 1150));
const hook = new Chalk('9 × 10 = 91', -2.3, 2.1, 1.8, 0.4, 0.28, 900);
// ошибка «91» отдельно — чтобы выделять
const BOARD_ALL = [rule, hook, ...chalk];

// ---------- камера ----------
function camKeys(lt, keys, roll = 0) {
  let i = 0; while (i < keys.length - 2 && lt > keys[i + 1][0]) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = b[0] > a[0] ? sm5((lt - a[0]) / (b[0] - a[0])) : 0;
  const p = a[1].map((v, j) => lerp(v, b[1][j], k)), l = a[2].map((v, j) => lerp(v, b[2][j], k));
  cam.position.set(...p); cam.lookAt(...l); cam.fov = lerp(a[3], b[3], k); cam.rotateZ(roll); cam.updateProjectionMatrix();
}
function handheld(t, amp = 1, shake = 0) {
  cam.position.x += (Math.sin(t * 0.9) * 0.006 + Math.sin(t * 2.3) * 0.003) * amp + Math.sin(t * 71) * 0.01 * shake;
  cam.position.y += (Math.cos(t * 0.7) * 0.005 + Math.sin(t * 1.9) * 0.002) * amp + Math.cos(t * 63) * 0.01 * shake;
}

// ---------- состояния учеников ----------
const LAUGH = [18.78, 36.9];
function crowdPose(st, t) {
  const { r, seed } = st; const tt = t + seed * 3;
  const onset = LAUGH[0] + r * 0.07 + seed * 0.25;
  if (t >= 61.62 && st.name !== 'savva') return { key: 'duck', pose: { eyes: 'wide', mouth: 'o', arms: 'cap' }, dy: -0.76 * sm((t - 61.62 - seed * 0.05) / 0.16) };
  if (t < 2.4) return seed < 0.4 ? { key: 'write' + (Math.floor(tt * 6) % 2), pose: { eyes: 'half', mouth: 'flat', arms: 'write', ph: Math.floor(tt * 6) % 2 * 0.1 } } : { key: 'idle', pose: { eyes: 'dot', mouth: 'smile' } };
  if (t < 18.5) return { key: 'look' + (Math.floor(tt * 0.6) % 3 === 0 ? 'b' : ''), pose: { eyes: Math.floor(tt * 0.6) % 3 === 0 ? 'closed' : 'up', mouth: seed > 0.6 ? 'flat' : 'smile' } };
  if (t < onset) return { key: 'shock', pose: { eyes: 'wide', mouth: 'o' } };
  if (t < LAUGH[1]) {
    const f = Math.floor(tt * 7) % 4, style = Math.floor(seed * 4), calm = t > 34.5 + seed;
    if (calm) return { key: 'chuckle' + (f % 2), pose: { eyes: 'happy', mouth: 'grin', arms: 'down', ph: f } , dy: Math.abs(Math.sin(tt * 10)) * 0.008 };
    const arms = ['up', 'fist', 'slap', 'wide'][style];
    return { key: 'laugh' + f, pose: { eyes: seed > 0.3 ? 'laugh' : 'happy', mouth: 'D', arms, tears: seed > 0.5, ph: f * 0.11 + 0.05 }, dy: Math.abs(Math.sin(tt * 11)) * 0.028, sq: f % 2 };
  }
  if (t < 48.3 + seed * 0.4) return { key: 'serious', pose: { eyes: 'half', mouth: 'flat' } };
  return { key: 'sheep' + (seed > 0.5 ? 'a' : 'b'), pose: { eyes: 'side', mouth: 'flat', look: seed > 0.5 ? 1 : -1 } };
}
function wordActive(id, t) { const l = TL.lines.find(x => x.id === id); return l && t >= l.start && t <= l.end; }
function namedPose(st, t, lt) {
  const n = st.name, base = crowdPose(st, t);
  if (n === 'tosha') {
    if (t >= 20.6 && t < 25.7) { const tk = env('tosha', t); const pt = t < 23.85; return { pose: { eyes: t < 21.2 ? 'wide' : (t < 23.6 ? 'dot' : 'laugh'), mouth: 'talk', talk: tk, arms: pt ? 'point' : 'slap', ph: t, tears: t > 23.6, sq: tk * 0.8 }, dy: tk * 0.01 }; }
    if (t >= 25.7 && t < 36.9) return { pose: { eyes: 'laugh', mouth: 'D', arms: 'slap', ph: t, tears: true }, dy: Math.abs(Math.sin(t * 11)) * 0.02 };
    if (t >= 46.9 && t < 61.62) return { pose: { eyes: 'side', mouth: 'flat', arms: t < 48.6 ? 'lower' : 'down', lowerK: seg(t, 47.2, 48.4), look: -1 }, dy: -0.06 * seg(t, 48.3, 49.2) };
  }
  if (n === 'gosha') {
    if (t >= 26.75 && t < 29.6) { const tk = env('gosha', t); return { pose: { eyes: tk > 0.1 ? 'half' : 'laugh', mouth: tk > 0.05 ? 'talk' : 'D', talk: tk, arms: 'fist', ph: t, tears: t > 28.9 }, dy: Math.abs(Math.sin(t * 9)) * 0.015 }; }
    if (t >= 48.6 && t < 61.62) return { pose: { eyes: 'closed', mouth: 'flat', arms: t < 50 ? 'cap' : 'down', capPull: seg(t, 48.7, 49.3), cap: seg(t, 48.7, 49.3) }, dy: 0 };
  }
  if (n === 'savva') {
    if (t < 2.4) return { pose: { eyes: 'half', mouth: 'flat', arms: 'write', ph: t } };
    if (t >= 19.3 && t < 20.2) return { pose: { eyes: 'half', mouth: 'flat', arms: 'glasses' } };
    if (t >= 48.6 && t < 50.6) return { pose: { eyes: 'half', mouth: 'flat', arms: 'write', ph: t } };
    if (t >= 57.6 && t < 59.2) { const nod = Math.sin(clamp((t - 57.9) / 0.6) * Math.PI); return { pose: { eyes: 'half', mouth: 'flat', eyeDy: nod * 2, glint: 0.3 + 0.4 * Math.sin(t * 3) ** 2 }, dy: -nod * 0.025 }; }
    if (t >= 62.9) { const k = seg(t, 63.75, 64.45); return { pose: { eyes: 'half', mouth: 'flat', look: k > 0.1 ? -0.3 : 0 }, dy: -0.56 * k }; }
    return { pose: { eyes: 'half', mouth: 'flat', glint: t > 55.6 && t < 59.2 ? 0.4 : 0 } };
  }
  return base;
}
function updateStudents(t, opts = {}) {
  for (const st of PERS) {
    const m = st.sp.mesh; m.quaternion.copy(cam.quaternion);
    const back = cam.position.z > st.base.z + 0.3;
    const d = m.position.distanceTo(cam.position), inFront = cam.getWorldDirection(V(0, 0, 0)).dot(st.base.clone().sub(cam.position)) > 0;
    m.visible = inFront && d > 0.75 && !(opts.hide || []).includes(st.name) && !(opts.hideIdx || []).includes(st.i);
    if (!m.visible) continue;
    let ps = st.name ? namedPose(st, t) : crowdPose(st, t);
    const pose = { ...ps.pose, back };
    m.position.copy(st.base); m.position.y += (ps.dy || 0);
    if (st.name && (opts.detail || []).includes(st.name)) st.sp.draw(c => drawStudent(c, st.spec, pose));
    else { const key = (st.name ? JSON.stringify(pose) : ps.key) + (back ? 'B' : ''); st.sp.cached(key, c => drawStudent(c, st.spec, pose)); }
  }
}

// ---------- профессор ----------
const PR = { pos: V(-2.0, 0, 0.5), pose: {}, visible: true, writeLine: null, handPt: null };
function updateProf(t) {
  const m = prof.mesh; m.visible = PR.visible; contact.visible = PR.visible;
  if (!PR.visible) return;
  m.position.copy(PR.pos); m.quaternion.copy(cam.quaternion); m.updateMatrixWorld();
  contact.position.set(PR.pos.x, 0.012, PR.pos.z); contact.scale.set(PS, 0.45 * PS, 1);
  const pose = { ...PR.pose };
  if (PR.handPt) { const L = (pose.view === 'tq' || pose.view === 'side') && pose.dir < 0; if (L) { pose.hL = prof.toLocal(PR.handPt); pose.chalkL = true; pose.chalk = false; } else { pose.hR = prof.toLocal(PR.handPt); pose.chalk = true; } }
  if (PR.handPtL) pose.hL = prof.toLocal(PR.handPtL);
  prof.draw(c => drawProf(c, pose));
}
// рука-крупняк: палка из-за кадра + варежка с мелом у точки p
function updateHand(on, p, from) {
  hand.mesh.visible = !!on; if (!on) return;
  hand.mesh.position.copy(p); hand.mesh.position.z = BOARD.z + 0.12; hand.mesh.quaternion.copy(cam.quaternion); hand.mesh.updateMatrixWorld();
  hand.draw(c => { P_arm(c, from[0], from[1], 0, 0, 2.3, 0.15, true); });
}
function writeTo(line, k, t) { line.set(k); const h = line.head(); return V(h.x + 0.02, h.y - 0.05 + Math.sin(t * 30) * 0.006 * (k > 0 && k < 1 ? 1 : 0), h.z); }

// ---------- состояние доски ----------
function boardState(t) {
  hook.set(0); rule.set(t > 6.25 ? seg(t, 6.35, 7.1) : 0);
  // строки 1–2 под голос, 3–9 таймлапс, 10 — ошибка
  const W = [[8.6, 9.5], [10.25, 11.35]];
  for (let i = 3; i <= 9; i++) W.push([11.95 + (i - 3) * 0.43, 11.95 + (i - 3) * 0.43 + 0.36]);
  chalk.forEach((c, i) => {
    let k = i < 9 ? seg(t, W[i][0], W[i][1]) : 0;
    if (i === 9) k = t < 15.3 ? 0 : t < 16.75 ? lerp(0, 0.66, seg(t, 15.35, 16.05)) : lerp(0.66, 1, seg(t, 16.75, 17.25));
    let glow = 0, emph = 0;
    if (i < 9) { glow = Math.max(seg(t, 39.25 + i * 0.27, 39.45 + i * 0.27) * (1 - seg(t, 47.5, 48.5)), seg(t, 51.4 + i * 0.12, 51.7 + i * 0.12) * (1 - seg(t, 54.0, 54.6) * 0.55)); }
    else emph = seg(t, 53.9, 54.4) * (t < 60 ? 1 : 0);
    c.set(k, Math.round(glow * 10) / 10, Math.round(emph * 10) / 10);
  });
  return W;
}

// ---------- сцены ----------
// каждая: [начало, конец, наплыв-в (с), функция(t, lt)] — функция ставит камеру, профессора, опции
const T = { n1: 0.1, n2: 4.78 };
const SHOTS = [
  [0, 2.42, 0, (t, lt) => { // 01 хук: 9×10=91 на чистой доске
    camKeys(lt, [[0, [0.75, 1.5, 3.4], [-1.05, 1.62, 0.2], 46], [2.4, [0.65, 1.52, 3.05], [-1.1, 1.64, 0.2], 45]]); handheld(t);
    chalk.forEach(c => c.set(0)); rule.set(0); const k = seg(t, 0.25, 2.0); hook.set(k);
    PR.pos.set(-0.4, 0, 0.6); PR.pose = { view: 'tq', dir: -1, brows: 'focus', eyes: 'line', twitch: Math.sin(t * 25) * 0.6, lean: -0.3 };
    const h = hook.head(); PR.handPt = V(h.x + 0.03, h.y - 0.08 + Math.sin(t * 22) * 0.02, h.z); return { hide: [], detail: [] };
  }],
  [2.42, 4.75, 0.22, (t, lt) => { // 02 класс из-за плеча профессора
    camKeys(lt, [[0, [0.55, 1.3, 0.3], [0.6, 2.05, 8], 56], [2.4, [0.6, 1.85, 0.25], [0.7, 1.85, 8], 54]]); handheld(t);
    boardState(t); hook.set(1);
    PR.pos.set(-0.15, 0, 1.25); PR.pose = { view: 'back', chalk: true, hR: [24, -60] }; PR.handPt = null; return {};
  }],
  [4.75, 5.8, 0.18, (t, lt) => { // 03 подходит к доске (со спины)
    camKeys(lt, [[0, [0.05, 2.05, 4.75], [-0.9, 1.35, 0], 50], [1.1, [0.05, 2.0, 4.2], [-1.1, 1.4, 0], 48]]); handheld(t);
    boardState(t);
    const k = seg(lt, -0.1, 1.05); PR.pos.set(lerp(0.4, -2.3, k), 0, lerp(1.6, 0.55, k)); PR.pose = { view: 'back', step: Math.sin(lt * 11), chalk: true, hR: [24, -60] }; PR.handPt = null; return {};
  }],
  [5.8, 8.18, 0.15, (t, lt) => { // 04 черта-заголовок
    camKeys(lt, [[0, [-4.3, 1.25, 3.1], [-2.8, 1.75, 0.2], 50], [2.4, [-4.25, 1.4, 2.95], [-2.8, 1.88, 0.2], 48]]); handheld(t);
    boardState(t);
    PR.pos.set(-2.35, 0, 0.55); PR.pose = { view: 'tq', dir: -1, brows: t > 7.3 ? 'up' : 'calm', eyes: 'dot' };
    PR.handPt = t < 6.3 ? V(lerp(-2.5, COLX + 0.1, seg(t, 5.8, 6.3)), lerp(1.2, 2.55, seg(t, 5.8, 6.3)), 0.12) : t < 7.15 ? writeTo(rule, seg(t, 6.35, 7.1), t) : V(-2.6, 2.4 - seg(t, 7.3, 8.0) * 0.12, 0.14); return {};
  }],
  [8.18, 11.75, 0, (t, lt) => { // 05 9×1, 9×2
    camKeys(lt, [[0, [-0.95, 1.65, 3.25], [-2.8, 1.7, 0], 46], [3.6, [-1.05, 1.68, 2.95], [-2.85, 1.72, 0], 45]]); handheld(t);
    const W = boardState(t);
    PR.pos.set(-2.35, 0, 0.55); const talk = 0; PR.pose = { view: 'tq', dir: -1, eyes: 'half', smile: 0.6, brows: 'calm', twitch: Math.sin(t * 9) };
    const i = t < W[1][0] - 0.1 ? 0 : 1; const c = chalk[i];
    PR.handPt = (t > W[i][0] - 0.05 && t < W[i][1] + 0.1) ? writeTo(c, seg(t, W[i][0], W[i][1]), t) : V(COLX + 0.8 + (t - 9.5) * 0.04, LINE_Y(i) - 0.1, 0.14); return {};
  }],
  [11.75, 15.1, 0.18, (t, lt) => { // 06 таймлапс колонки
    camKeys(lt, [[0, [-1.75, 1.6, 3.0], [-2.75, 1.6, 0], 52], [3.35, [-1.7, 1.62, 3.3], [-2.75, 1.6, 0], 56]]); handheld(t, 0.6);
    const W = boardState(t);
    let i = 2; for (let k = 2; k < 9; k++) if (t > W[k][0] - 0.06) i = k;
    PR.pos.set(-2.35, 0, 0.55); PR.pose = { view: 'tq', dir: -1, eyes: 'line', brows: 'focus' };
    PR.handPt = writeTo(chalk[i], seg(t, W[i][0], W[i][1]), t); return {};
  }],
  [15.1, 18.5, 0.15, (t, lt) => { // 07 сверхкрупно: 9×10 = 91
    const y0 = LINE_Y(7), y1 = LINE_Y(9);
    camKeys(lt, [[0, [-3.05, y0 + 0.02, 0.62], [-3.2, y0, 0], 42], [1.0, [-3.05, y1 + 0.02, 0.6], [-3.2, y1, 0], 42], [2.0, [-3.05, y1 + 0.02, 0.6], [-3.2, y1, 0], 42], [2.25, [-3.0, y1 + 0.01, 0.5], [-3.08, y1, 0], 42]]);
    handheld(t, 0.5, t > 17.0 && t < 17.25 ? 0.4 : 0);
    boardState(t); PR.visible = false;
    const p = chalk[9].head(); const dot = t > 17.25 && t < 17.6;
    updateHand(true, V(p.x + 0.012, p.y - 0.02 + (dot ? -0.006 : 0), p.z), [70, 60]);
    return { noProf: true };
  }],
  [18.5, 20.62, 0, (t, lt) => { // 08 класс взорвался
    const z = t < 18.78 ? 0 : seg(t, 18.78, 18.92);
    camKeys(lt, [[0, [0.45, 1.6, 2.65], [1.6, 2.35, 7.5], 52]]); cam.fov = lerp(52, 46, z); cam.updateProjectionMatrix(); handheld(t, 1, t > 18.8 ? 0.25 : 0);
    boardState(t); PR.visible = false; return { noProf: true };
  }],
  [20.62, 25.75, 0, (t, lt) => { // 09 Тоша
    const s = P('tosha').base; camKeys(lt, [[0, [s.x - 0.2, s.y + 0.5, s.z - 2.0], [s.x, s.y + 0.72, s.z], 42], [5.1, [s.x - 0.15, s.y + 0.55, s.z - 1.7], [s.x, s.y + 0.74, s.z], 40]]);
    if (t > 25.2) cam.rotateY((t - 25.2) * 0.05); handheld(t, 1.2);
    boardState(t); PR.visible = false; return { noProf: true, detail: ['tosha'], dof: ['tosha'], dofRow: 3, hideIdx: [20, 12] };
  }],
  [25.75, 29.62, 0.12, (t, lt) => { // 10 Гоша
    const s = P('gosha').base; camKeys(lt, [[0, [s.x - 0.45, s.y + 0.5, s.z - 1.8], [s.x - 0.05, s.y + 0.72, s.z], 42], [3.9, [s.x + 0.25, s.y + 0.5, s.z - 1.8], [s.x, s.y + 0.72, s.z], 41]], 0.085); handheld(t, 1.2);
    boardState(t); PR.visible = false; return { noProf: true, detail: ['gosha'], dof: ['gosha'], dofRow: 2, hideIdx: [11, 3] };
  }],
  [29.62, 33.6, 0, (t, lt) => { // 11 профессор молчит (крупно, со стороны доски)
    camKeys(lt, [[0, [-1.9, 1.32, 0.16], [-2.35, 1.25, 1.5], 50], [4, [-1.95, 1.32, 0.2], [-2.35, 1.25, 1.5], 47]]); handheld(t, 0.4);
    boardState(t); PR.visible = true; PR.pos.set(-2.35, 0, 1.5); PR.handPt = null;
    const bl = Math.abs(t - 31.4) < 0.12 || Math.abs(t - 32.9) < 0.1;
    PR.pose = { view: 'tq', dir: 1, eyes: bl ? 'closed' : 'half', brows: 'calm', smile: 0.25 + 0.15 * seg(t, 32.6, 33.4), twitch: t > 32.1 && t < 32.6 ? Math.sin(t * 40) * 0.8 : 0, chalk: true, hR: [30, -66], hL: [-28, -58] };
    return { dof: ['prof'] };
  }],
  [33.6, 36.62, 0.2, (t, lt) => { // 12 с последнего ряда: он неподвижен
    camKeys(lt, [[0, [0.05, 4.25, 9.75], [-1.5, 1.25, 0.4], 46], [3.0, [0.05, 3.85, 8.75], [-1.6, 1.3, 0.4], 44]]); handheld(t, 0.8);
    boardState(t); PR.visible = true; PR.pos.set(-2.35, 0, 0.55); PR.handPt = null; PR.pose = { view: 'back', chalk: true, hR: [24, -58] }; return {};
  }],
  [36.62, 38.98, 0.18, (t, lt) => { // 13 разворот и указывает на доску
    camKeys(lt, [[0, [-1.95, 1.42, 3.1], [-2.35, 1.4, 0.3], 46], [2.3, [-1.95, 1.45, 3.35], [-2.45, 1.45, 0.3], 48]]); handheld(t, 0.6);
    boardState(t); PR.visible = true; PR.pos.set(-2.2, 0, 0.6);
    const tt = t - 36.95, v = tt < 0 ? 'back' : tt < 0.07 ? 'side' : tt < 0.14 ? 'tq' : 'front';
    PR.pose = { view: v, dir: 1, eyes: 'dot', brows: 'up', spring: tt > 0 && tt < 0.5 ? Math.sin(tt * 30) * (0.5 - tt) * 2 : 0, chalk: true, hR: [24, -58] };
    PR.handPt = t > 37.7 ? V(lerp(-2.4, COLX + 0.75, seg(t, 37.7, 38.1)), lerp(1.2, 1.75, seg(t, 37.7, 38.1)), 0.15) : null; return {};
  }],
  [38.98, 43.42, 0.15, (t, lt) => { // 14 «Девять примеров…» — строки загораются, одинокий хлопок
    camKeys(lt, [[0, [-0.8, 1.5, 3.2], [-2.7, 1.6, 0], 48], [4.4, [-0.85, 1.68, 3.05], [-2.7, 1.7, 0], 47]]); handheld(t, 0.6);
    boardState(t); PR.visible = true; PR.pos.set(-2.15, 0, 0.62);
    const tk = env('prof', t), clap = t > 42.5 && t < 43.1, ck = Math.sin(clamp((t - 42.55) / 0.35) * Math.PI);
    PR.pose = { view: 'front', eyes: 'dot', brows: 'calm', talk: tk, twitch: tk * 1.5 };
    if (clap) { PR.handPt = null; PR.pose.hR = [8 + (1 - ck) * 14, -92]; PR.pose.hL = [-8 - (1 - ck) * 14, -92]; PR.pose.chalk = true; }
    else { const i = clamp(Math.floor((t - 39.25) / 0.27), 0, 8); PR.handPt = t < 41.8 ? V(COLX + 0.95, LINE_Y(i) - 0.04, 0.16) : V(-2.4, 0.95, 0.4); }
    return {};
  }],
  [43.42, 48.22, 0.12, (t, lt) => { // 15 «Но стоило мне ошибиться…» — крупно
    camKeys(lt, [[0, [-2.0, 1.05, 2.3], [-2.15, 1.2, 0.62], 44], [4.8, [-2.02, 1.08, 2.0], [-2.15, 1.22, 0.62], 42]]); handheld(t, 0.5);
    boardState(t); PR.visible = true; PR.pos.set(-2.15, 0, 0.62); PR.handPt = null;
    const tk = env('prof', t), one = t > 44.85 && t < 45.8, open = t > 45.9;
    PR.pose = { view: 'front', eyes: 'dot', brows: 'stern', talk: tk, smile: open ? 0.35 : 0, twitch: tk, lean: 0.25, chalk: true,
      hR: one ? [20, -128] : open ? [42, -86] : [28, -60], hL: open ? [-42, -86] : [-26, -58] };
    return { dof: ['prof'] };
  }],
  [48.22, 51.02, 0, (t, lt) => { // 16 тишина в классе
    camKeys(lt, [[0, [-0.45, 1.55, 2.5], [-1.7, 2.1, 7.5], 50], [2.8, [-0.45, 1.5, 2.2], [-1.7, 2.1, 7.5], 54]]); handheld(t, 0.5);
    boardState(t); PR.visible = false; return { noProf: true };
  }],
  [51.02, 55.6, 0.2, (t, lt) => { // 17 доска: девять правильных — и одна ошибка
    camKeys(lt, [[0, [0.3, 1.75, 3.0], [-2.7, 1.62, 0], 44], [4.6, [0.6, 2.0, 3.6], [-2.75, 1.62, 0], 44]]); handheld(t, 0.5);
    boardState(t); PR.visible = true; PR.pos.set(-1.9, 0, 0.62); PR.handPt = null;
    PR.pose = { view: 'back', chalk: t < 51.6, hR: t < 51.6 ? [22, lerp(-60, -40, seg(t, 51.1, 51.5))] : [22, -58] }; return {};
  }],
  [55.6, 59.22, 0.15, (t, lt) => { // 18 «= 91» → Савва кивает
    const s = P('savva').base, y1 = LINE_Y(9);
    camKeys(lt, [[0, [-2.95, y1 + 0.01, 0.55], [-2.98, y1, 0], 38], [1.0, [-2.93, y1 + 0.02, 0.45], [-2.96, y1, 0], 38], [1.75, [s.x - 0.15, s.y + 0.7, s.z - 1.6], [s.x, s.y + 0.76, s.z], 42], [3.6, [s.x - 0.12, s.y + 0.72, s.z - 1.35], [s.x, s.y + 0.78, s.z], 40]]);
    handheld(t, 0.5, lt > 1.0 && lt < 1.6 ? 0.3 : 0);
    boardState(t); PR.visible = false; return { noProf: true, detail: ['savva'], dof: lt > 1.6 ? ['savva'] : null, dofRow: 0 };
  }],
  [59.22, 61.25, 0.12, (t, lt) => { // 19а «Итак! Кто к доске?»
    camKeys(lt, [[0, [-1.3, 1.35, 3.2], [-1.6, 1.3, 0.5], 46], [2, [-1.3, 1.37, 2.95], [-1.6, 1.32, 0.5], 45]]); handheld(t);
    boardState(t); PR.visible = true; PR.pos.set(-1.55, 0, 0.75); PR.handPt = null;
    const tk = env('prof', t), k = seg(t, 59.3, 59.6);
    PR.pose = { view: 'front', eyes: 'dot', brows: 'up', smile: 1, talk: tk, twitch: tk, chalk: true, hR: [lerp(28, 46, k), lerp(-60, -96, k)], hL: [-26, -58], sq: tk * 0.5 }; return {};
  }],
  [61.25, 62.9, 0, (t, lt) => { // 19б все ныряют под парты
    camKeys(lt, [[0, [0.4, 1.6, 2.5], [1.2, 1.85, 7.5], 52], [1.6, [0.4, 1.6, 2.4], [1.2, 1.85, 7.5], 50]]); handheld(t, 1, t > 61.5 && t < 61.9 ? 0.5 : 0);
    boardState(t); PR.visible = false; return { noProf: true };
  }],
  [62.9, 64.62, 0, (t, lt) => { // 19в Савва один… и тоже сползает
    const s = P('savva').base; camKeys(lt, [[0, [s.x - 0.15, s.y + 0.65, s.z - 1.5], [s.x, s.y + 0.7, s.z], 42], [1.7, [s.x - 0.12, s.y + 0.55, s.z - 1.25], [s.x, s.y + 0.5, s.z], 40]]); handheld(t, 0.4);
    boardState(t); PR.visible = false; return { noProf: true, detail: ['savva'] };
  }],
  [64.62, 65.4, 0, (t, lt) => { // 19г профессор вздыхает, мел ломается
    camKeys(lt, [[0, [-1.25, 1.4, 3.2], [-1.6, 1.3, 0.5], 48], [0.8, [-1.25, 1.4, 3.1], [-1.6, 1.3, 0.5], 48]]);
    boardState(t); PR.visible = true; PR.pos.set(-1.55, 0, 0.75); PR.handPt = null;
    const k = seg(t, 64.8, 65.1);
    PR.pose = { view: 'front', eyes: 'half', brows: 'roof', smile: 0, chalk: k < 0.5, hR: [30, lerp(-80, -62, k)], hL: [-26, -58], sq: k * 0.6 }; return {};
  }],
];

// ---------- субтитры ----------
const WORDS = [];
TL.lines.forEach(l => l.words.forEach((w, i) => { const nx = l.words[i + 1]; WORDS.push({ w: w[0].replace(/[—…:,?!.]/g, '').trim().toUpperCase() + (w[0].includes('?') ? '?' : w[0].includes('!') ? '!' : ''), t0: w[1], t1: nx ? nx[1] : l.end + 0.12 }); }));
function subtitle(t) {
  const w = WORDS.find(x => t >= x.t0 - 0.03 && t < x.t1); if (!w || !w.w) return;
  const age = t - w.t0 + 0.03, s = 1 + 0.16 * (1 - sm(age / 0.12));
  octx.save(); octx.translate(GW / 2, GH * 0.7); octx.scale(s, s);
  octx.font = '900 58px Subs'; octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.lineJoin = 'round';
  octx.lineWidth = 13; octx.strokeStyle = '#120c08'; octx.strokeText(w.w, 0, 0);
  octx.fillStyle = '#ffffff'; octx.fillText(w.w, 0, 0); octx.restore();
}

// ---------- кадр ----------
const tmp = document.createElement('canvas'); tmp.width = GW; tmp.height = GH; const tctx = tmp.getContext('2d');
const blr = document.createElement('canvas'); blr.width = GW / 4; blr.height = GH / 4; const bctx = blr.getContext('2d');
const grain = document.createElement('canvas'); grain.width = 256; grain.height = 256; { const g = grain.getContext('2d'), id = g.createImageData(256, 256); for (let i = 0; i < id.data.length; i += 4) { const v = Math.random() * 255; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } g.putImageData(id, 0, 0); }
const layer1 = 1;
function renderShot(sh, t, dst) {
  const [a, b, , fn] = sh; PR.visible = true; PR.handPt = null; PR.handPtL = null;
  const o = fn(t, t - a) || {}; if (o.noProf) PR.visible = false;
  if (sh !== SHOTS[6]) updateHand(false);
  room.updDust(t); cam.updateMatrixWorld();
  updateProf(t); updateStudents(t, o);
  // фокусная глубина: размытый фон + резкий объект поверх
  if (o.dof) {
    const focus = o.dof.map(n => n === 'prof' ? prof.mesh : P(n).sp.mesh);
    const rowDesk = o.dofRow !== undefined ? room.rows[o.dofRow] : [];
    focus.forEach(m => m.layers.set(layer1)); rowDesk.forEach(m => m.layers.enable(layer1));
    cam.layers.set(0); renderer.setClearColor(0x120d08, 1); renderer.render(scene, cam);
    bctx.filter = 'blur(2.2px)'; bctx.drawImage(glc, 0, 0, GW / 4, GH / 4); bctx.filter = 'none';
    dst.drawImage(glc, 0, 0); dst.globalAlpha = 0.85; dst.drawImage(blr, 0, 0, GW, GH); dst.globalAlpha = 1;
    // резкий слой: парта ряда + персонаж
    cam.layers.set(layer1); renderer.setClearColor(0x000000, 0); scene.background = null; renderer.render(scene, cam); scene.background = new THREE.Color(0x120d08);
    dst.drawImage(glc, 0, 0);
    focus.forEach(m => m.layers.set(0)); rowDesk.forEach(m => m.layers.disable(layer1)); cam.layers.set(0);
  } else { renderer.setClearColor(0x120d08, 1); renderer.render(scene, cam); dst.drawImage(glc, 0, 0); }
}
window.frame = function (t, q = 0.92) {
  let i = SHOTS.findIndex(s => t >= s[0] && t < s[1]); if (i < 0) i = SHOTS.length - 1;
  const sh = SHOTS[i], nx = SHOTS[i + 1];
  octx.globalAlpha = 1; renderShot(sh, t, octx);
  // наплыв в следующую сцену (призрачный, ~6 кадров)
  if (nx && nx[2] > 0 && t > nx[0] - nx[2]) {
    const k = sm((t - (nx[0] - nx[2])) / nx[2]); tctx.clearRect(0, 0, GW, GH); renderShot(nx, t, tctx);
    octx.globalAlpha = k * 0.85; octx.drawImage(tmp, 0, 0); octx.globalAlpha = 1;
  }
  // грейд: тёплый тон, тени в бирюзу, виньетка, зерно
  octx.globalCompositeOperation = 'soft-light'; octx.fillStyle = 'rgba(255,190,120,0.22)'; octx.fillRect(0, 0, GW, GH);
  octx.globalCompositeOperation = 'source-over';
  const vg = octx.createRadialGradient(GW / 2, GH * 0.46, GH * 0.3, GW / 2, GH * 0.5, GH * 0.78); vg.addColorStop(0, 'rgba(10,6,2,0)'); vg.addColorStop(1, 'rgba(10,6,2,0.5)'); octx.fillStyle = vg; octx.fillRect(0, 0, GW, GH);
  octx.globalAlpha = 0.045; octx.globalCompositeOperation = 'overlay'; const gx = Math.floor(R(Math.floor(t * 30)) * 256), gy = Math.floor(R(Math.floor(t * 30) + 7) * 256);
  for (let x = -gx; x < GW; x += 256) for (let y = -gy; y < GH; y += 256) octx.drawImage(grain, x, y);
  octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over';
  if (!window.NOSUB) subtitle(t);
  return out.toDataURL('image/jpeg', q);
};
window.SHOTS = SHOTS;
window.ready = true;
