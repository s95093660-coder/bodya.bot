// «Зеркало» — 3D-декорации + плоские персонажи (стиль «Колокольчика»). window.frame(t) → JPEG dataURL 1080×1920
import * as THREE from './vendor/three.module.min.js';
import { canvasTex } from './tex.js';
import { SPRITES, toon, box, cyl, outline, planks, wallpaper, quiltTex, ringsTex, textTex, glowSprite, sprite, INKC } from './world.js';
import { person, head, ol, dot, INK } from './chars.js';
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
const LN = id => TL.lines.find(l => l.id === id), LS = id => LN(id).start, LE = id => LN(id).end;
const WT = (id, w) => { const l = LN(id); const k = l.words.findIndex(x => x[0].toLowerCase().replace(/[^а-яё]/g, '') === w.toLowerCase()); return k < 0 ? l.start : l.words[k][1]; };
const cam = new THREE.PerspectiveCamera(38, GW / GH, 0.05, 900);
function look(p, tgt, fov = 38, roll = 0) { cam.position.copy(p); cam.fov = fov; cam.updateProjectionMatrix(); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(tgt); }
const lerpV = (a, b, k) => a.clone().lerp(b, k);
function sunLight(sc, col, int, pos, tgt = V(0, 0, 0), size = 6) { const s = new THREE.DirectionalLight(col, int); s.position.copy(pos); s.target.position.copy(tgt); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.bias = -0.0005; s.shadow.normalBias = 0.02; const c = s.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 0.5; c.far = 60; sc.add(s, s.target); return s; }
const plaid = (a, b) => canvasTex(256, 256, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); x.fillStyle = b; for (let i = 0; i < 4; i++) { x.globalAlpha = 0.45; x.fillRect(i * 64 + 20, 0, 22, h); x.fillRect(0, i * 64 + 20, w, 22); } x.globalAlpha = 0.25; x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { x.fillRect(i * 64 + 50, 0, 3, h); x.fillRect(0, i * 64 + 50, w, 3); } x.globalAlpha = 1; }, { rep: [2, 2] });
const tiles = (c1, c2, rep) => canvasTex(256, 256, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? c1 : c2; x.fillRect(i * 64, j * 64, 64, 64); x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(i * 64 + 6, j * 64 + 6, 14, 5); } x.fillStyle = 'rgba(60,70,90,0.55)'; for (let i = 0; i <= 4; i++) { x.fillRect(i * 64 - 2, 0, 4, h); x.fillRect(0, i * 64 - 2, w, 4); } }, { rep });
// ---- реквизит ----
function lipstick(open = 1) { const g = new THREE.Group(); const base = cyl(0.022, 0.022, 0.06, toon(0xE0B040, null, { emissive: 0x3A2800 }), 12, 0.004); base.position.y = 0.03; g.add(base); const st = cyl(0.016, 0.016, 0.04, toon(0xD21E3C), 10, 0.003); st.position.y = 0.08; g.add(st); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6, 0, PI * 2, 0, PI / 2), toon(0xD21E3C)); tip.position.y = 0.1; tip.scale.y = 1.6; g.add(tip); g.st = st; g.tip = tip; return g; }
function phone3d() { const g = new THREE.Group(); g.add(box(0.09, 0.17, 0.012, toon(0x1A1A22), 0, 0, 0, 0.004)); const c = document.createElement('canvas'); c.width = 180; c.height = 340; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.155), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); scr.position.z = 0.0065; g.add(scr); const gl = glowSprite(0xFF3A3A, 0.25); gl.position.set(0, 0, 0.03); g.add(gl);
  g.draw = (on, rec, blink) => { const x = c.getContext('2d'); x.fillStyle = on ? '#16202A' : '#050508'; x.fillRect(0, 0, 180, 340); if (on) { x.fillStyle = '#2A3A4A'; x.fillRect(10, 60, 160, 200); if (rec) { x.fillStyle = blink ? '#FF2A2A' : '#6A1010'; x.beginPath(); x.arc(90, 300, 22, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.fillText('REC', 90, 40); } } t.needsUpdate = true; gl.visible = !!(on && rec && blink); };
  g.draw(0); return g; }
const HANDT = canvasTex(256, 384, (x, w, h) => { x.clearRect(0, 0, w, h); x.save(); x.translate(128, 330); x.fillStyle = '#F2EAF2'; ol(x, 7);
  x.beginPath(); x.moveTo(-55, 60); x.lineTo(-60, -60); x.lineTo(60, -60); x.lineTo(55, 60); x.closePath(); x.fill(); x.stroke();
  [[-48, -70, -0.15, 120], [-16, -80, -0.04, 150], [16, -80, 0.03, 160], [46, -70, 0.12, 135]].forEach(([fx, fy, a, L]) => { x.save(); x.translate(fx, fy); x.rotate(a); x.fillStyle = '#F2EAF2'; x.beginPath(); x.roundRect(-14, -L, 28, L + 20, 14); x.fill(); x.stroke(); x.fillStyle = '#D21E3C'; x.beginPath(); x.roundRect(-10, -L - 4, 20, 30, 10); x.fill(); ol(x, 3); x.stroke(); x.restore(); });
  x.save(); x.translate(-62, -20); x.rotate(-0.9); x.fillStyle = '#F2EAF2'; ol(x, 7); x.beginPath(); x.roundRect(-14, -90, 28, 100, 14); x.fill(); x.stroke(); x.fillStyle = '#D21E3C'; x.beginPath(); x.roundRect(-10, -94, 20, 26, 10); x.fill(); x.restore();
  x.fillStyle = 'rgba(150,60,170,0.25)'; x.fillRect(-50, -40, 100, 90); x.restore(); });
// ================= СПАЛЬНЯ + ЗАЗЕРКАЛЬЕ =================
const MX0 = 0.2, MX1 = 1.4, MY0 = 0.75, MY1 = 2.05, MZ = -2.5, MCX = (MX0 + MX1) / 2, MCY = (MY0 + MY1) / 2;
function buildBedroom(day) {
  const sc = new THREE.Scene(); const wm = toon(0xffffff, wallpaper(day ? '#F2D6E4' : '#3A2A5E', day ? '#E87AA0' : '#B868A8', [4, 2]));
  const W = (w, h, d, x, y, z, m = wm) => sc.add(box(w, h, d, m, x, y, z, 0));
  sc.add(box(7, 0.1, 7, toon(0xffffff, planks(day ? '#C8946A' : '#5A3A4A', [5, 1], 10)), 0, -0.05, 0.5, 0));
  // задняя стена с проёмом под зеркало
  W(3.2, 3, 0.1, MX0 - 1.6, 1.5, MZ - 0.05); W(1.6, 3, 0.1, MX1 + 0.8, 1.5, MZ - 0.05); W(MX1 - MX0, MY0, 0.1, MCX, MY0 / 2, MZ - 0.05); W(MX1 - MX0, 3 - MY1, 0.1, MCX, (3 + MY1) / 2, MZ - 0.05);
  W(0.1, 3, 7, -3, 1.5, 0.5); W(0.1, 3, 7, 2.6, 1.5, 0.5); sc.add(box(7, 0.18, 0.05, toon(day ? 0xF2EEE6 : 0x2A1A3A), 0, 0.09, MZ + 0.01, 0));
  // окно слева
  const outT = canvasTex(256, 384, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); if (day) { g.addColorStop(0, '#5AA8F0'); g.addColorStop(1, '#D8F0FF'); } else { g.addColorStop(0, '#0A1240'); g.addColorStop(1, '#3A4AA0'); } x.fillStyle = g; x.fillRect(0, 0, w, h); if (!day) { x.fillStyle = '#F4F0D8'; x.beginPath(); x.arc(170, 90, 34, 0, 7); x.fill(); x.fillStyle = '#0A1240'; x.beginPath(); x.arc(186, 80, 30, 0, 7); x.fill(); for (let i = 0; i < 40; i++) { x.fillStyle = '#fff'; x.fillRect((i * 97) % w, (i * 53) % 200, 2, 2); } } x.fillStyle = day ? '#3A8A4A' : '#141A3A'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(i * 60 - 20, h); x.lineTo(i * 60 + 10, h * 0.62); x.lineTo(i * 60 + 40, h); x.fill(); } });
  const wn = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.5), new THREE.MeshBasicMaterial({ map: outT, toneMapped: false })); wn.rotation.y = PI / 2; wn.position.set(-2.94, 1.6, 0.6); sc.add(wn);
  for (const [w, h, y, z] of [[0.1, 1.7, 1.6, -0.05], [0.1, 1.7, 1.6, 1.25], [0.1, 0.1, 2.45, 0.6], [0.1, 0.1, 0.75, 0.6], [0.06, 1.5, 1.6, 0.6]]) sc.add(box(0.12, h, h === 0.1 ? 1.4 : w, toon(0xF2EEE6), -2.92, y, z, 0.008));
  for (const s of [-1, 1]) sc.add(box(0.04, 2.2, 0.45, toon(day ? 0xF8C8D8 : 0x8A4A8A), -2.85, 1.55, 0.6 + s * 0.85, 0.006));
  // кровать
  const bm = toon(day ? 0xF2E6EE : 0xC8B8D8); sc.add(box(1.6, 0.3, 2.1, toon(0x6A3A4A), -1.2, 0.15, -1.4, 0.012)); sc.add(box(1.5, 0.15, 2.0, bm, -1.2, 0.37, -1.4, 0.01));
  sc.add(box(1.7, 1.1, 0.1, toon(0xB86A9A), -1.2, 0.55, MZ + 0.06, 0.014)); const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 24, 1, false, -PI / 2, PI), toon(0xB86A9A)); hb.rotation.x = PI / 2; hb.position.set(-1.2, 1.1, MZ + 0.06); outline(hb, 0.014); sc.add(hb);
  const pil = box(1.0, 0.12, 0.38, toon(0xFFF4F8), -1.2, 0.5, -2.2, 0.01); sc.add(pil);
  const girl = sprite('GIRL', 1.5); girl.g.position.set(-1.2, 0.6, -0.85); girl.m.rotation.set(-PI / 2, 0, 0); girl.set({ lie: 1 }); girl.sh.visible = false; sc.add(girl.g);
  const blanket = box(1.62, 0.12, 1.15, toon(0xffffff, plaid('#E890B8', '#FFF0F6')), -1.2, 0.62, -0.95, 0.012); sc.add(blanket);
  // тумбочка и ночник
  sc.add(box(0.5, 0.55, 0.42, toon(0x8A4A6A), -2.4, 0.275, -2.2, 0.01)); const lb = cyl(0.12, 0.16, 0.2, toon(0xFFD0E0, null, { emissive: day ? 0 : 0x6A3A2A }), 14, 0.008); lb.position.set(-2.4, 0.78, -2.2); sc.add(lb); const lst = cyl(0.02, 0.02, 0.2, toon(0x3A2A30), 6, 0); lst.position.set(-2.4, 0.62, -2.2); sc.add(lst);
  const lamp = new THREE.PointLight(0xFF9A6A, day ? 0 : 2.2, 3.5, 1.6); lamp.position.set(-2.3, 0.85, -2.0); sc.add(lamp); const lgl = glowSprite(0xFF9A6A, 0.9); lgl.position.set(-2.4, 0.8, -2.15); lgl.visible = !day; sc.add(lgl);
  // туалетный столик
  const tm = toon(0xF4E8F0), tz = MZ + 0.27; sc.add(box(1.5, 0.06, 0.5, tm, MCX, 0.6, tz, 0.012)); sc.add(box(1.5, 0.22, 0.46, tm, MCX, 0.48, tz, 0.01));
  for (const s of [-1, 1]) sc.add(box(0.06, 0.48, 0.06, tm, MCX + s * 0.68, 0.24, tz + 0.18, 0.006));
  const drw = box(0.5, 0.16, 0.02, toon(0xE8D0E0), MCX + 0.35, 0.48, tz + 0.235, 0.006); sc.add(drw); const lock = box(0.06, 0.07, 0.02, toon(0xD8A830, null, { emissive: 0x302000 }), MCX + 0.35, 0.47, tz + 0.25, 0.004); sc.add(lock);
  sc.add(box(0.5, 0.16, 0.02, toon(0xE8D0E0), MCX - 0.35, 0.48, tz + 0.235, 0.006));
  const pouf = cyl(0.22, 0.22, 0.4, toon(0xE890B8), 20, 0.01); pouf.position.set(MCX, 0.2, tz + 0.65); sc.add(pouf);
  const lip = lipstick(); lip.rotation.z = PI / 2; lip.position.set(MCX - 0.2, 0.65, tz + 0.05); sc.add(lip); const cap = cyl(0.024, 0.024, 0.07, toon(0xE0B040, null, { emissive: 0x3A2800 }), 12, 0.004); cap.rotation.z = PI / 2 - 0.3; cap.position.set(MCX - 0.42, 0.65, tz + 0.12); sc.add(cap);
  const cup = cyl(0.05, 0.045, 0.14, toon(0xC8E0F0), 12, 0.006); cup.position.set(MCX + 0.5, 0.7, tz - 0.08); sc.add(cup); for (let i = 0; i < 3; i++) { const br = cyl(0.008, 0.008, 0.22, toon([0x2A2A2A, 0xE0B040, 0xF0A8C8][i]), 6, 0.003); br.position.set(MCX + 0.48 + i * 0.02, 0.8, tz - 0.08); br.rotation.z = (i - 1) * 0.2; sc.add(br); }
  const pf = cyl(0.05, 0.05, 0.12, new THREE.MeshStandardMaterial({ color: 0xF0A0D0, transparent: true, opacity: 0.8, roughness: 0.1 }), 10, 0.005); pf.position.set(MCX + 0.25, 0.69, tz - 0.1); sc.add(pf);
  const cmp = cyl(0.06, 0.06, 0.02, toon(0xD8A0C0), 16, 0.004); cmp.position.set(MCX - 0.05, 0.64, tz + 0.08); sc.add(cmp);
  // рама зеркала + лампочки
  const fm = toon(0xE8B848, null, { emissive: 0x3A2800 });
  for (const [w, h, x, y] of [[MX1 - MX0 + 0.3, 0.12, MCX, MY1 + 0.08], [MX1 - MX0 + 0.3, 0.1, MCX, MY0 - 0.06], [0.12, MY1 - MY0 + 0.25, MX0 - 0.08, MCY], [0.12, MY1 - MY0 + 0.25, MX1 + 0.08, MCY]]) sc.add(box(w, h, 0.06, fm, x, y, MZ + 0.03, 0.01));
  const bulbs = []; const BP = []; for (let i = 0; i < 5; i++) { const y = MY0 + 0.1 + i * (MY1 - MY0 - 0.2) / 4; BP.push([MX0 - 0.08, y], [MX1 + 0.08, y]); } for (let i = 0; i < 4; i++) BP.push([MX0 + 0.15 + i * (MX1 - MX0 - 0.3) / 3, MY1 + 0.08]);
  for (const [x, y] of BP) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0x8A7A70, toneMapped: false })); b.position.set(x, y, MZ + 0.09); sc.add(b); const g = glowSprite(0xFFE0A0, 0.35); g.position.set(x, y, MZ + 0.12); sc.add(g); bulbs.push({ b, g }); }
  const mlight = new THREE.PointLight(0xFFE0B0, 0, 4, 1.5); mlight.position.set(MCX, 1.4, MZ + 0.6); sc.add(mlight);
  const setBulbs = (k) => bulbs.forEach(({ b, g }, i) => { const on = typeof k === 'function' ? k(i) : k; b.material.color.set(on > 0.5 ? 0xFFF4D0 : 0x6A5A58); g.visible = on > 0.5; g.material.opacity = on; }) || (mlight.intensity = (typeof k === 'number' ? k : 0.6) * 3);
  // стекло, блик, надпись помадой
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(MX1 - MX0, MY1 - MY0), new THREE.MeshBasicMaterial({ color: day ? 0xE8F0FF : 0x9AB0E8, transparent: true, opacity: day ? 0.22 : 0.12, depthWrite: false, toneMapped: false })); glass.position.set(MCX, MCY, MZ + 0.005); sc.add(glass);
  const glintT = canvasTex(256, 256, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.55)'; x.beginPath(); x.moveTo(40, h); x.lineTo(110, h); x.lineTo(220, 0); x.lineTo(150, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,0.3)'; x.beginPath(); x.moveTo(130, h); x.lineTo(150, h); x.lineTo(256, 30); x.lineTo(240, 20); x.fill(); });
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(MX1 - MX0, MY1 - MY0), new THREE.MeshBasicMaterial({ map: glintT, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glint.position.set(MCX, MCY, MZ + 0.01); sc.add(glint);
  const wc = document.createElement('canvas'); wc.width = 1024; wc.height = 600; const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace; let wk = -1;
  const writing = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.62), new THREE.MeshBasicMaterial({ map: wt, transparent: true, depthWrite: false, toneMapped: false })); writing.position.set(MCX, MCY + 0.15, MZ + 0.012); sc.add(writing);
  const setWriting = (k) => { k = Math.round(k * 60) / 60; if (k === wk) return; wk = k; const x = wc.getContext('2d'); x.clearRect(0, 0, 1024, 600); if (k <= 0) { writing.visible = false; return; } writing.visible = true;
    x.save(); x.beginPath(); x.rect(0, 0, k < 0.5 ? 1024 * k * 2 : 1024, k < 0.5 ? 300 : 300 + 300 * Math.min(1, (k - 0.5) * 2) * 1.0); if (k >= 0.5) x.rect(0, 0, 1024, 300); x.clip();
    x.save(); x.beginPath(); x.rect(0, 300, 1024 * clamp((k - 0.5) * 2), 300); x.rect(0, 0, k < 0.5 ? 1024 * k * 2 : 1024, 300); x.clip();
    x.font = '900 150px Subs'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.fillStyle = '#C8102E'; x.strokeStyle = 'rgba(120,0,20,0.6)'; x.lineWidth = 6;
    x.setTransform(1, 0, 0, 1, 0, 0); x.translate(512, 170); x.rotate(-0.05); x.fillText('СЕГОДНЯ', 0, 0); x.strokeText('СЕГОДНЯ', 0, 0); x.setTransform(1, 0, 0, 1, 0, 0); x.translate(512, 420); x.rotate(0.03); x.font = '900 120px Subs'; x.fillText('НЕ КРАСЬСЯ', 0, 0); x.strokeText('НЕ КРАСЬСЯ', 0, 0);
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#C8102E'; for (let i = 0; i < 9; i++) { const dx = 140 + i * 90, dy = 240 + (i % 3) * 200; x.fillRect(dx, dy, 7, 30 + (i * 37) % 60); } x.restore(); x.restore(); wt.needsUpdate = true; };
  setWriting(0);
  // покрывало (падает и выпирает изнутри)
  const CW = MX1 - MX0 + 0.5, CH = MY1 - MY0 + 0.3; const cg = new THREE.PlaneGeometry(CW, CH, 30, 34); cg.translate(0, -CH / 2, 0); const cbase = cg.attributes.position.array.slice();
  const cloth = new THREE.Mesh(cg, toon(0xffffff, plaid('#6A3A8A', '#C870B8'), { side: THREE.DoubleSide })); cloth.position.set(MCX, MY1 + 0.25, MZ + 0.16); cloth.castShadow = true; sc.add(cloth); cloth.visible = false;
  const setCloth = (k, bumps = []) => { cloth.visible = k > 0.01; const p = cg.attributes.position.array; for (let i = 0; i < p.length; i += 3) { const x = cbase[i], y = cbase[i + 1] * k; let z = Math.sin(x * 9 + y * 4) * 0.012 + (1 - k) * Math.sin(x * 6) * 0.05; for (const [bx, by, a, s] of bumps) { const gy = MY1 + 0.25 + y - MCY, d2 = (x - bx) ** 2 + (gy - by) ** 2; z += a * Math.exp(-d2 / (s * s)); } p[i + 1] = y; p[i + 2] = z + Math.max(0, -y - CH + 0.05) * 0; } cg.attributes.position.needsUpdate = true; cg.computeVertexNormals(); };
  const hand = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.54), new THREE.MeshBasicMaterial({ map: HANDT, transparent: true, alphaTest: 0.05, toneMapped: false, side: THREE.DoubleSide })); hand.visible = false; sc.add(hand);
  // зазеркалье (за проёмом)
  const dk = toon(0xffffff, wallpaper(day ? '#C8B0C8' : '#22183E', day ? '#B86A90' : '#6A3A7A', [3, 2])), mz0 = MZ - 0.1;
  sc.add(box(4.2, 0.1, 4.2, toon(0xffffff, planks(day ? '#9A7A6A' : '#3A2634', [3, 1], 10)), 0.8, -0.05, mz0 - 2.1, 0)); sc.add(box(4.2, 3, 0.1, dk, 0.8, 1.5, mz0 - 4.2, 0)); sc.add(box(0.1, 3, 4.2, dk, -1.3, 1.5, mz0 - 2.1, 0)); sc.add(box(0.1, 3, 4.2, dk, 2.9, 1.5, mz0 - 2.1, 0)); sc.add(box(4.2, 0.1, 4.2, dk, 0.8, 3, mz0 - 2.1, 0));
  sc.add(box(1.4, 0.3, 2.0, toon(0x4A2A3A), 1.35, 0.15, -4.85, 0.012)); sc.add(box(1.3, 0.12, 1.9, toon(day ? 0xC8B8C8 : 0x6A6088), 1.35, 0.36, -4.85, 0.01)); sc.add(box(1.4, 1.0, 0.1, toon(0x7A3A6A), 1.35, 0.5, -5.9, 0.012)); sc.add(box(0.9, 0.12, 0.34, toon(0xB8B0D0), 1.35, 0.46, -5.62, 0.01));
  const mblanket = box(1.36, 0.14, 1.2, toon(0xffffff, quiltTex()), 1.35, 0.5, -4.4, 0.012); mblanket.material.map.repeat.set(0.6, 0.6); mblanket.material.color.set(0x8A80A8); sc.add(mblanket);
  sc.add(box(1.4, 0.06, 0.4, toon(0x8A7A90), MCX, 0.6, MZ - 0.35, 0.01));
  const mlamp = new THREE.PointLight(0x7A6AFF, day ? 1.5 : 1.2, 5, 1.4); mlamp.position.set(0.8, 2.0, -3.6); sc.add(mlamp);
  const refl = sprite('REFL', 1.5); refl.sh.visible = false; sc.add(refl.g); const reflLie = sprite('REFL', 1.5); reflLie.g.position.set(1.35, 0.44, -3.95); reflLie.m.rotation.set(-PI / 2, 0, PI); reflLie.set({ lie: 1 }); reflLie.sh.visible = false; sc.add(reflLie.g);
  // свет
  if (day) { sc.add(new THREE.HemisphereLight(0xFFF4FA, 0xC89A8A, 1.5)); sunLight(sc, 0xFFF0E0, 2.0, V(-6, 5, 2), V(0, 0, -1), 5); }
  else { sc.add(new THREE.HemisphereLight(0x5A5AD0, 0x2A1A3A, 0.95)); sunLight(sc, 0x8AA0FF, 1.4, V(-6, 4, 1.2), V(0, 0, -1), 5); }
  // друзья, телефон на штативе, комод
  const fr1 = sprite('FR1', 1.5), fr2 = sprite('FR2', 1.5), girlUp = sprite('GIRL', 1.5); sc.add(fr1.g, fr2.g, girlUp.g); fr1.g.visible = fr2.g.visible = girlUp.g.visible = false;
  const dresser = box(1.0, 0.9, 0.5, toon(0xB87A9A), 0.9, 0.45, 1.6, 0.012); sc.add(dresser); const ph = phone3d(); ph.position.set(0.85, 1.12, 1.45); sc.add(ph); const tri = cyl(0.008, 0.008, 0.2, toon(0x2A2A2A), 6, 0); tri.position.set(0.85, 1.0, 1.47); sc.add(tri);
  return { sc, girl, girlUp, blanket, refl, reflLie, bulbs: setBulbs, glass, glint, setWriting, setCloth, cloth, hand, lip, cap, fr1, fr2, ph, lamp, lgl, dresser, tri, mlamp };
}
// ================= ВАННАЯ =================
function buildBath() {
  const sc = new THREE.Scene(); const tm = toon(0xffffff, tiles('#BFE8E0', '#E8F8F4', [4, 3]));
  sc.add(box(5, 0.1, 5, toon(0xffffff, tiles('#8AA8C8', '#C8D8E8', [5, 5])), 0, -0.05, 0, 0)); sc.add(box(5, 3, 0.1, tm, 0, 1.5, 2.3, 0)); sc.add(box(0.1, 3, 5, tm, -1.6, 1.5, 0, 0)); sc.add(box(0.1, 3, 5, tm, 1.6, 1.5, 0, 0)); sc.add(box(5, 3, 0.1, tm, 0, 1.5, -2.5, 0));
  const sink = new THREE.Group(); sink.add(box(0.9, 0.14, 0.5, toon(0xF8F8FF), 0, 0.72, 0, 0.012)); const ped = cyl(0.12, 0.16, 0.66, toon(0xF8F8FF), 14, 0.01); ped.position.y = 0.33; sink.add(ped);
  const bowl = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), toon(0xC8E0F0)); bowl.rotation.x = -PI / 2; bowl.position.set(0, 0.795, 0.02); sink.add(bowl);
  const fau = cyl(0.025, 0.025, 0.18, toon(0xC8CCD8, null, { emissive: 0x202428 }), 10, 0.005); fau.position.set(0, 0.88, 0.2); sink.add(fau); const sp = box(0.04, 0.04, 0.16, toon(0xC8CCD8, null, { emissive: 0x202428 }), 0, 0.96, 0.13, 0.005); sink.add(sp);
  const water = cyl(0.012, 0.016, 0.16, new THREE.MeshBasicMaterial({ color: 0xBFE8FF, transparent: true, opacity: 0.75, toneMapped: false }), 8, 0); water.position.set(0, 0.87, 0.06); sink.add(water);
  sink.position.set(0, 0, 1.7); sink.rotation.y = PI; sc.add(sink);
  const bar = cyl(0.015, 0.015, 0.8, toon(0xC8CCD8), 8, 0.004); bar.rotation.z = PI / 2; bar.position.set(-0.9, 1.3, 2.2); sc.add(bar);
  const towT = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#F4A8C4'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,0.3)'; for (let j = 0; j < h; j += 6) x.fillRect(0, j, w, 2); x.fillStyle = '#E888A8'; x.fillRect(0, h * 0.8, w, 20); });
  const towel = box(0.6, 0.7, 0.03, toon(0xffffff, towT), -0.9, 0.98, 2.18, 0.008); sc.add(towel);
  const shelf = box(0.5, 0.04, 0.16, toon(0xF8F8FF), 0.9, 1.25, 2.15, 0.006); sc.add(shelf); for (let i = 0; i < 3; i++) { const b = cyl(0.04, 0.04, 0.14, toon([0xF0A8C8, 0x8AD0E0, 0xF8E08A][i]), 10, 0.005); b.position.set(0.75 + i * 0.15, 1.34, 2.15); sc.add(b); }
  const girl = sprite('GIRL', 1.5); girl.g.position.set(0, 0, 1.12); girl.g.rotation.y = 0; girl.sh.visible = false; sc.add(girl.g);
  sc.add(new THREE.HemisphereLight(0xF8FFFF, 0xA8C8D8, 1.5)); sunLight(sc, 0xFFFFFF, 1.6, V(1, 4, -2), V(0, 0.8, 1.6), 3); const fl = new THREE.PointLight(0xFFFFFF, 2, 4, 1.5); fl.position.set(0, 2.2, 0); sc.add(fl);
  const drops = []; for (let i = 0; i < 14; i++) { const d = glowSprite(0xCFF0FF, 0.05); sc.add(d); drops.push(d); }
  return { sc, girl, water, drops };
}
const SETS = { night: buildBedroom(false), day: buildBedroom(true), bath: buildBath() };
// ================= 2D-планы (полотенце) =================
const C2 = document.createElement('canvas'); C2.width = GW; C2.height = GH; const Y = C2.getContext('2d');
function towel2d(t, d) {
  const k = ease(t / d); Y.save(); Y.translate(360, 640); Y.scale(lerp(1, 1.25, k), lerp(1, 1.25, k)); Y.rotate(lerp(-0.03, 0.02, k)); Y.translate(-360, -640);
  Y.fillStyle = '#F4A8C4'; Y.fillRect(-200, -200, 1120, 1700); Y.fillStyle = 'rgba(255,255,255,0.22)'; for (let j = -200; j < 1500; j += 14) Y.fillRect(-200, j, 1120, 5); Y.fillStyle = 'rgba(160,60,100,0.12)'; for (let i = -200; i < 920; i += 14) Y.fillRect(i, -200, 4, 1700);
  Y.fillStyle = '#E07898'; Y.fillRect(-200, 1080, 1120, 60);
  const a = io(t, 0.3, 1.2); Y.save(); Y.globalAlpha = a; Y.translate(370, 700); Y.rotate(0.12); Y.scale(2.1, 2.1);
  Y.fillStyle = 'rgba(214,170,140,0.85)'; Y.beginPath(); Y.ellipse(0, 40, 75, 90, 0, 0, 7); Y.fill();
  [[-55, -40, -0.25, 105], [-20, -70, -0.08, 130], [18, -72, 0.06, 135], [52, -50, 0.2, 110]].forEach(([fx, fy, an, L]) => { Y.save(); Y.translate(fx, fy); Y.rotate(an); Y.fillStyle = 'rgba(214,170,140,0.85)'; Y.beginPath(); Y.roundRect(-14, -L + 30, 28, L, 14); Y.fill(); Y.fillStyle = '#C8102E'; Y.beginPath(); Y.roundRect(-11, -L + 26, 22, 26, 10); Y.fill(); Y.restore(); });
  Y.save(); Y.translate(-80, 20); Y.rotate(-1.0); Y.fillStyle = 'rgba(214,170,140,0.85)'; Y.beginPath(); Y.roundRect(-14, -80, 28, 90, 14); Y.fill(); Y.fillStyle = '#C8102E'; Y.beginPath(); Y.roundRect(-11, -84, 22, 24, 10); Y.fill(); Y.restore();
  Y.fillStyle = 'rgba(150,60,170,0.35)'; Y.beginPath(); Y.ellipse(-10, 30, 40, 22, 0.3, 0, 7); Y.fill(); Y.fillStyle = 'rgba(200,20,50,0.55)'; Y.beginPath(); Y.ellipse(30, 70, 26, 12, -0.4, 0, 7); Y.fill();
  for (let i = 0; i < 40; i++) { Y.fillStyle = `rgba(230,200,170,${0.3 + (i % 3) * 0.2})`; Y.fillRect(-70 + (i * 37) % 150, -40 + (i * 53) % 170, 3, 3); } Y.restore(); Y.restore();
}
// ================= ПЛАНЫ =================
const SHOT = []; const sh = (a, b, f) => SHOT.push({ a, b, f });
const tk = T => Math.abs(Math.sin(T * 17));
const N = SETS.night, D = SETS.day, B = SETS.bath;
const RESET = (S) => { S.girlUp.g.visible = S.fr1.g.visible = S.fr2.g.visible = false; S.refl.g.visible = false; S.reflLie.g.visible = true; S.girl.g.visible = true; S.blanket.visible = true; S.setWriting(0); S.setCloth(0); S.hand.visible = false; S.bulbs(0); S.ph.draw(0); S.ph.visible = true; S.tri.visible = true; S.ph.position.set(0.85, 1.12, 1.45); S.ph.rotation.set(0, 0, 0); S.blanket.position.z = -0.95; };
const sleepP = (mk = 1) => ({ mk, face: { eyes: 'closed', mouth: 'smirk' }, armL: [0.3, 0.2], armR: [0.3, 0.2], lie: 1 });
const REC = (cpos, tgt, fov) => look(cpos, tgt, fov);
const RECCAM = (k = 0) => look(lerpV(V(1.9, 2.3, 2.3), V(1.0, 1.5, 0.3), k), lerpV(V(-0.2, 0.6, -2.0), V(MCX, 1.2, -3.0), k), lerp(66, 44, k));
// 01 крупно: спит накрашенная
sh(0, () => WT('N1', 'но'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xF0E0FF); look(lerpV(V(-1.2, 1.75, -0.95), V(-1.2, 1.45, -1.2), ease(t / d)), V(-1.2, 0.6, -1.85), 38); return { set: 'night', bloom: 0.45 }; });
// 02 запись: в зеркале открытые глаза
sh(() => WT('N1', 'но'), () => LS('N2'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xD8D8F0); N.reflLie.g.visible = false; N.refl.g.visible = true; N.refl.g.position.set(MCX, 0, -3.0); N.refl.set({ mk: 1, face: { eyes: 'void', mouth: 'grin' }, armL: [0.2, 0], armR: [0.2, 0] }, cam, 0xA8B0E0);
  look(lerpV(V(MCX, 1.15, -0.4), V(MCX, 1.15, -1.0), ease(t / d)), V(MCX, 1.0, -3.0), 40); return { set: 'night', bloom: 0.4, rec: '03:14:07', glitch: 0.25 + 0.5 * (Math.sin(T * 30) > 0.8) }; });
// 03 спит всю ночь — и просыпается накрашенной
sh(() => LS('N2'), () => WT('N2', 'и'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xF0E0FF); look(lerpV(V(0.2, 1.9, 0.9), V(0.0, 1.75, 0.5), ease(t / d)), V(-1.2, 0.5, -1.6), 44); return { set: 'night', bloom: 0.45, streaks: 0.12 }; });
sh(() => WT('N2', 'и'), () => LS('N3'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.85; const up = io(t, 0.1, 0.7); D.girlUp.g.visible = true; D.girlUp.g.position.set(-1.2, 0.3, -1.65); D.girlUp.set({ mk: 1, face: { eyes: up > 0.6 ? 'half' : 'closed', mouth: 'smirk', brow: -0.2, blush: 1 }, armL: [lerp(0.3, 2.8, up), 0.3], armR: [lerp(0.3, 2.8, up), 0.3] }, cam);
  look(lerpV(V(-0.7, 1.35, 1.2), V(-0.85, 1.3, 0.8), ease(t / d)), V(-1.2, 1.05, -1.6), 40); return { set: 'day', bloom: 0.35 }; });
// 04 подруги смеются: «готова к фотосессии»
sh(() => LS('N3'), () => LS('N4'), (t, d, T) => { RESET(D); D.blanket.position.z = -0.95; D.girl.set({ ...sleepP(1), face: { eyes: 'closed', mouth: 'smirk', blush: 1 } }, cam); D.fr1.g.visible = D.fr2.g.visible = true; D.fr1.g.position.set(-0.15, 0, -1.25); D.fr2.g.position.set(0.15, 0, -0.45);
  const fl = (t % 1.1) < 0.12; D.fr1.set({ face: { eyes: 'half', mouth: 'grin', brow: 0.3, lx: -0.6 }, armR: [1.6, 0.9], armL: [1.4, 1.0], prop: 'phone', flash: fl }, cam); D.fr2.set({ face: { eyes: 'closed', mouth: 'open', brow: 0.6 }, armL: [2.4, 0.4], armR: [0.6, 1.6], bob: Math.abs(Math.sin(T * 12)) * -6 }, cam);
  look(lerpV(V(0.7, 2.4, 0.9), V(0.6, 2.3, 0.6), ease(t / d)), V(-0.9, 0.6, -1.5), 46); return { set: 'day', bloom: 0.35, flash: fl ? 0.55 : 0 }; });
// 05 никто не знал причину — наезд на тёмное зеркало
sh(() => LS('N4'), () => LS('N5'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xD8D0F0); N.reflLie.g.visible = false; look(lerpV(V(MCX + 0.2, 1.35, 1.6), V(MCX + 0.05, 1.35, 0.3), ease(t / d)), V(MCX, 1.3, -2.5), 40); return { set: 'night', bloom: 0.3, dark: 0.25 }; });
// 06 утро: открытая помада, ящик заперт
sh(() => LS('N5'), () => LS('N6'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.95; const k = ease(t / d); look(lerpV(V(MCX - 0.45, 0.88, -1.55), V(MCX + 0.4, 0.82, -1.6), k), lerpV(V(MCX - 0.2, 0.64, -2.25), V(MCX + 0.35, 0.5, -2.2), io(t, d * 0.45, d * 0.85)), 34); return { set: 'day', bloom: 0.35 }; });
// 07 надпись на зеркале
sh(() => LS('N6'), () => LS('N8'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.95; D.reflLie.g.visible = false; D.setWriting(io(T, LS('N7') - 0.1, LE('N7') + 0.2)); look(lerpV(V(MCX, 1.45, 1.1), V(MCX, 1.45, 0.6), ease(t / d)), V(MCX, 1.42, -2.5), 46); return { set: 'day', bloom: 0.3 }; });
// 08 «глупая шутка»
sh(() => LS('N8'), () => LS('N9'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.95; D.reflLie.g.visible = false; D.setWriting(1); D.girlUp.g.visible = true; D.girlUp.g.position.set(MX1 + 0.15, 0, -1.55); const sh = io(t, 0.4, 0.8);
  D.girlUp.set({ mk: 1, face: { eyes: 'half', mouth: 'smirk', brow: -0.4, lx: -0.5 }, armL: [lerp(0.3, 1.9, sh), lerp(0, 1.4, sh)], armR: [lerp(0.3, 1.9, sh), lerp(0, 1.4, sh)], flip: 1 }, cam); D.refl.g.visible = true; D.refl.g.position.set(MX1 - 0.3, 0, -3.3); D.refl.set({ mk: 1, face: { eyes: 'half', mouth: 'line', lx: 0.5 }, armL: [0.2, 0], armR: [0.2, 0] }, cam, 0xC8C8E8);
  look(lerpV(V(0.7, 1.3, 1.0), V(0.75, 1.25, 0.6), ease(t / d)), V(1.15, 1.05, -2.0), 44); return { set: 'day', bloom: 0.3 }; });
// 09 ночь: телефон на запись
sh(() => LS('N9'), () => LS('N10'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE8E0FF); N.ph.draw(1, t > 1.2, (T * 2 % 1) < 0.6); look(lerpV(V(1.0, 1.3, 2.35), V(0.95, 1.25, 2.05), ease(t / d)), V(0.2, 0.9, -1.0), 44); return { set: 'night', bloom: 0.5 }; });
// 10 утро: смотрит видео
sh(() => LS('N10'), () => WT('N10', 'всю'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.95; D.girlUp.g.visible = true; D.girlUp.g.position.set(-1.2, 0.3, -1.0); D.girlUp.set({ mk: 1, face: { eyes: 'dot', mouth: 'line', ly: 0.5, lx: 0.4 }, armL: [1.2, 1.4], armR: [1.2, 1.4], prop: 'phone' }, cam);
  look(lerpV(V(-0.5, 1.45, 0.6), V(-0.6, 1.42, 0.3), ease(t / d)), V(-1.2, 1.05, -1.0), 40); return { set: 'day', bloom: 0.35 }; });
// 11 запись: перемотка всей ночи
sh(() => WT('N10', 'всю'), () => LS('N11'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE0E0F0); RECCAM(0); const m = Math.floor(lerp(23 * 60 + 41, 27 * 60 + 13, ease(t / d))) % 1440; return { set: 'night', bloom: 0.3, rec: `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:${String((T * 47 | 0) % 60).padStart(2, '0')}`, ff: 1 }; });
// 12 ровно в 03:14
sh(() => LS('N11'), () => LS('N12'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE0E0F0); RECCAM(ease(t / d) * 0.35); const fl = (Math.sin(T * 40) > 0.3 && t > d * 0.6) ? 1 : 0; N.bulbs(fl * 0.8); return { set: 'night', bloom: 0.4, rec: `03:14:0${Math.min(9, Math.floor(t * 2))}`, glitch: t > d * 0.6 ? 0.3 : 0 }; });
// 13 отражение открывает глаза, встаёт, идёт к столику
sh(() => LS('N12'), () => LS('N13'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE0E0F0); N.bulbs(0.7); const ph1 = d * 0.3, ph2 = d * 0.5; const k = ease(t / d);
  look(lerpV(V(0.95, 1.2, 0.9), V(0.9, 1.25, 0.1), k), lerpV(V(0.75, 1.0, -3.0), V(MCX + 0.05, 1.05, -3.6), k), lerp(55, 42, k));
  if (t < ph1) { N.reflLie.set({ mk: 1, face: { eyes: t > ph1 * 0.4 ? 'void' : 'closed', mouth: 'smirk' }, armL: [0.3, 0.2], armR: [0.3, 0.2], lie: 1 }, cam, 0xA8B0E0); N.refl.g.visible = false; }
  else { N.reflLie.g.visible = false; N.refl.g.visible = true; const w = io(t, ph2, d - 0.2); N.refl.g.position.set(lerp(1.6, MCX, w), 0, lerp(-4.5, -2.95, w)); const st = Math.sin(t * 9) * (w > 0 && w < 1 ? 1 : 0); N.refl.set({ mk: 0.4, face: { eyes: 'void', mouth: 'line' }, armL: [0.1 + st * 0.2, 0], armR: [0.1 - st * 0.2, 0], bob: -Math.abs(st) * 6 }, cam, 0xA8B0E0); }
  return { set: 'night', bloom: 0.45, rec: `03:14:${String(10 + Math.floor(t * 3)).padStart(2, '0')}`, glitch: 0.12 }; });
// 14 отражение красится
sh(() => LS('N13'), () => LS('N14'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE0E0F0); N.bulbs(0.8); N.reflLie.g.visible = false; N.refl.g.visible = true; N.refl.g.position.set(MCX, 0, -2.95); const br = Math.sin(T * 7);
  N.refl.set({ mk: lerp(0.4, 1, ease(t / d)), face: { eyes: 'void', mouth: 'smirk', lx: 0.2 }, armR: [2.3 + br * 0.15, 1.6 + br * 0.2], armL: [0.3, 0.1], prop: 'brush' }, cam, 0xA8B0E0);
  look(lerpV(V(MCX + 0.1, 1.15, -0.6), V(MCX + 0.05, 1.12, -1.3), ease(t / d)), V(MCX, 1.0, -3.0), 40); return { set: 'night', bloom: 0.5, rec: `03:15:${String(Math.floor(t * 4) % 60).padStart(2, '0')}`, glitch: 0.08 }; });
// 15 перемотка назад: каждую ночь
sh(() => LS('N14'), () => LS('N15'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE0E0F0); N.bulbs(0.8); N.reflLie.g.visible = false; N.refl.g.visible = true; const n = Math.floor(t * 2.2); N.refl.g.position.set(MCX + (n % 2 ? 0.08 : -0.06), 0, -2.95); const br = Math.sin(T * 9 + n);
  N.refl.set({ mk: 0.8, face: { eyes: 'void', mouth: n % 2 ? 'grin' : 'smirk' }, armR: [2.3 + br * 0.15, 1.6 + br * 0.2], armL: [0.3, 0.1], prop: 'brush' }, cam, 0xA8B0E0); look(V(MCX + 0.12, 1.15, -0.9 - (n % 3) * 0.12), V(MCX, 1.0, -3.0), 40);
  return { set: 'night', bloom: 0.45, rec: '03:14:22', rw: 1, date: `${String(12 - n).padStart(2, '0')}.12`, glitch: 0.2 }; });
// 16 самое страшное впереди
sh(() => LS('N15'), () => LS('N16'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.95; D.girlUp.g.visible = true; D.girlUp.g.position.set(-1.2, 0.3, -1.0); D.girlUp.set({ mk: 1, face: { eyes: 'wide', mouth: 'o', brow: 0.8, sweat: 1 }, armL: [1.2, 1.4], armR: [1.2, 1.4], prop: 'phone' }, cam, 0xD8D0F0);
  look(lerpV(V(-1.05, 1.4, -0.05), V(-1.12, 1.35, -0.3), ease(t / d)), V(-1.2, 1.28, -1.0), 38); return { set: 'day', bloom: 0.3, dark: 0.35, red: 0.12 }; });
// 17 отражение смотрит в камеру
sh(() => LS('N16'), () => LS('R1'), (t, d, T) => { RESET(N); N.girl.set(sleepP(1), cam, 0xE0E0F0); N.bulbs(0.8); N.reflLie.g.visible = false; N.refl.g.visible = true; N.refl.g.position.set(MCX, 0, -2.95); const turn = io(t, 0.4, 1.0);
  N.refl.set({ mk: 1, face: { eyes: 'void', mouth: 'smirk', lx: lerp(0.2, 0, turn) }, armR: [lerp(2.3, 0.3, turn), lerp(1.6, 0.1, turn)], armL: [0.3, 0.1] }, cam, 0xA8B0E0);
  look(lerpV(V(MCX + 0.05, 1.12, -1.1), V(MCX, 1.05, -2.05), io(t, d * 0.5, d)), V(MCX, 1.0, -3.0), 40); return { set: 'night', bloom: 0.45, rec: '03:21:40', glitch: 0.1 + io(t, d * 0.7, d) * 0.3 }; });
// 18 «Она не должна проснуться без меня»
sh(() => LS('R1'), () => LS('N17'), (t, d, T) => { RESET(N); N.bulbs((i) => (Math.sin(T * 23 + i * 1.7) > -0.2 ? 0.9 : 0)); N.reflLie.g.visible = false; N.refl.g.visible = true; N.refl.g.position.set(MCX, 0, -2.95); const talking = T < LE('R1');
  N.refl.set({ mk: 1, face: { eyes: 'glow', mouth: talking ? 'talk' : 'grin' }, talk: Math.abs(Math.sin(T * 9)), armR: [0.3, 0.1], armL: [0.3, 0.1] }, cam, 0xB8B8E8);
  look(lerpV(V(MCX, 1.02, -2.2), V(MCX, 1.0, -2.42), ease(t / d)).add(V(Math.sin(T * 41) * 0.004, Math.sin(T * 37) * 0.004, 0)), V(MCX, 1.0, -3.0), 34); return { set: 'night', bloom: 0.55, rec: '03:21:44', glitch: 0.35 + 0.4 * (Math.sin(T * 13) > 0.7), red: 0.15 }; });
// 19 закрывает зеркало покрывалом
sh(() => LS('N17'), () => LS('N18'), (t, d, T) => { RESET(D); D.girl.g.visible = false; D.blanket.position.z = -0.95; D.reflLie.g.visible = false; D.setWriting(1); D.girlUp.g.visible = true; const run = io(t, 0, 0.8), thr = io(t, 0.7, 1.6);
  D.girlUp.g.position.set(lerp(2.0, MX1 + 0.25, run), 0, lerp(-0.2, -1.7, run)); D.girlUp.set({ mk: 1, face: { eyes: 'wide', mouth: 'open', brow: 0.9, sweat: 1, lx: -0.6 }, armL: [lerp(0.6, 2.9, thr), 0.2], armR: [lerp(0.6, 2.9, thr), 0.2], flip: 1, bob: run < 1 ? -Math.abs(Math.sin(t * 14)) * 10 : 0 }, cam, 0xE8E0F0);
  D.setCloth(io(t, 0.9, 1.7)); look(lerpV(V(MCX + 0.6, 1.4, 1.3), V(MCX + 0.5, 1.35, 0.9), ease(t / d)), V(MCX + 0.4, 1.15, -2.3), 46); return { set: 'day', bloom: 0.3 }; });
// 20 смывает макияж
sh(() => LS('N18'), () => LS('N19'), (t, d, T) => { const S = B; const sc = Math.sin(T * 10); S.girl.set({ mk: 1 - io(t, 0.3, d - 0.2), face: { eyes: 'closed', mouth: 'line', brow: 0.2 }, armL: [2.6 + sc * 0.1, 2.2], armR: [2.6 - sc * 0.1, 2.2] }, cam);
  S.water.visible = true; S.drops.forEach((p, i) => { const ph = (T * 1.7 + i * 0.37) % 1; p.position.set(Math.sin(i * 2.3) * 0.12 * ph, 0.82 + Math.sin(ph * PI) * 0.12, 1.65 - Math.cos(i * 1.7) * 0.1); p.visible = true; });
  look(lerpV(V(0, 1.2, -0.1), V(0, 1.15, 0.2), ease(t / d)), V(0, 0.95, 1.4), 40); return { set: 'bath', bloom: 0.4 }; });
// 21 лицо чистое
sh(() => LS('N19'), () => LS('N20'), (t, d, T) => { const S = B; S.drops.forEach(p => p.visible = false); S.water.visible = false; const op = io(t, 0.3, 0.7); S.girl.set({ mk: 0, face: { eyes: op > 0.5 ? 'dot' : 'closed', mouth: op > 0.5 ? 'smirk' : 'line', blush: 1 }, armL: [1.0, 1.4], armR: [1.0, 1.4], prop: 'towel' }, cam);
  look(lerpV(V(0, 1.12, -0.15), V(0, 1.1, 0.0), ease(t / d)), V(0, 0.95, 1.12), 40); return { set: 'bath', bloom: 0.4 }; });
// 22 отпечаток ладони на полотенце (2D)
sh(() => LS('N20'), () => LS('N21'), (t, d) => { towel2d(t, d); return { flat: 1, red: io(t, d * 0.5, d) * 0.15 }; });
// 23 телефон сам включил запись
sh(() => LS('N21'), () => LS('N22'), (t, d, T) => { RESET(N); N.girl.g.visible = false; N.blanket.position.z = -0.95; N.setCloth(1); N.tri.visible = false; N.ph.position.set(MCX - 0.25, 0.64, MZ + 0.35); N.ph.rotation.set(-PI / 2, 0, 0.4); const on = t > 0.7; N.ph.draw(on, on, (T * 2 % 1) < 0.6);
  look(lerpV(V(MCX - 0.05, 0.95, -1.75), V(MCX - 0.15, 0.85, -1.9), ease(t / d)), V(MCX - 0.25, 0.64, MZ + 0.35), 38); return { set: 'night', bloom: 0.55, dark: 0.2 }; });
// 24 рука из-под покрывала
sh(() => LS('N22'), () => LS('N23'), (t, d, T) => { RESET(N); N.girl.g.visible = false; N.blanket.position.z = -0.95; const k = io(t, 0.4, d); N.setCloth(1, [[0.15, -0.35 + k * 0.25, 0.08 * k, 0.12]]); N.hand.visible = true; N.hand.position.set(MCX + 0.12, lerp(0.78, 1.12, k), MZ + 0.24); N.hand.rotation.z = lerp(0.3, 0.05, k); N.hand.material.color.set(0xD8D8F0);
  look(lerpV(V(MCX + 0.2, 0.95, -0.5), V(MCX + 0.15, 0.9, -0.9), ease(t / d)), V(MCX + 0.1, 0.95, -2.4), 44); return { set: 'night', bloom: 0.4, rec: '03:14:00', glitch: 0.1 }; });
// 25 стучит изнутри
const KN = () => [0.35, 0.95, 1.5, 2.0, 2.45, 2.85].map(h => LS('N23') + h);
sh(() => LS('N23'), () => TL.dur + 1, (t, d, T) => { RESET(N); N.girl.g.visible = false; N.blanket.position.z = -0.95; let hit = 0; for (const k of KN()) { const u = T - k; if (u > 0 && u < 0.35) hit = Math.max(hit, Math.exp(-u * 10)); }
  N.setCloth(1, [[0.0 + Math.sin(T * 3) * 0.1, 0.05, 0.12 * hit + 0.02, 0.14]]); N.hand.visible = true; N.hand.position.set(MCX + 0.12, 1.12, MZ + 0.24); N.hand.rotation.z = 0.05; N.bulbs(hit > 0.3 ? 0.9 : 0);
  look(V(MCX + 0.1 + (Math.random() - 0.5) * 0.02 * hit, 1.15 + (Math.random() - 0.5) * 0.02 * hit, -0.8 + hit * 0.05), V(MCX, 1.2, -2.4), 44); const end = TL.dur - 0.5;
  return { set: 'night', bloom: 0.4 + hit * 0.1, rec: '03:14:00', glitch: 0.15 + hit * 0.5, black: io(T, end - 0.3, end) }; });
// реквизит
window.PROPS = {
  phone: (x, hl, hr, P) => { x.save(); x.translate((hl[0] + hr[0]) / 2, (hl[1] + hr[1]) / 2 - 10); x.fillStyle = '#1A1A22'; x.beginPath(); x.roundRect(-20, -34, 40, 64, 6); x.fill(); ol(x, 3); x.stroke(); x.fillStyle = '#8AC8FF'; x.fillRect(-15, -28, 30, 50); if (P.flash) { x.fillStyle = 'rgba(255,255,240,0.9)'; x.beginPath(); x.arc(0, -40, 26, 0, 7); x.fill(); } x.restore(); },
  brush: (x, hl, hr) => { x.save(); x.translate(hr[0], hr[1]); x.rotate(-0.6); x.fillStyle = '#2A2A2A'; x.fillRect(-3, -50, 6, 50); x.fillStyle = '#E0B040'; x.fillRect(-4, -58, 8, 10); x.fillStyle = '#F0A8C8'; x.beginPath(); x.ellipse(0, -70, 7, 14, 0, 0, 7); x.fill(); ol(x, 2); x.stroke(); x.restore(); },
  towel: (x, hl, hr) => { x.fillStyle = '#F4A8C4'; x.beginPath(); x.roundRect(hl[0] - 10, hl[1] - 20, hr[0] - hl[0] + 20, 70, 10); x.fill(); ol(x, 3); x.stroke(); },
  lipstick: (x, hl, hr) => { x.fillStyle = '#E0B040'; x.fillRect(hr[0] - 5, hr[1] - 20, 10, 16); x.fillStyle = '#D21E3C'; x.fillRect(hr[0] - 4, hr[1] - 32, 8, 12); },
};
// ================= субтитры и пост =================
const WORDS = []; TL.lines.forEach(l => l.words.forEach(w => WORDS.push({ w: w[0], t: w[1] }))); WORDS.forEach((w, i) => { const n = WORDS[i + 1]; w.e = Math.min(n ? n.t : w.t + 0.8, w.t + 0.9); });
const SC = ['#3FE6FF', '#FFE14A', '#5BFF4A', '#FFFFFF'];
function subs(T) { const i = WORDS.findIndex(w => T >= w.t && T < w.e); if (i < 0) return; const w = WORDS[i], txt = w.w.replace(/[«»"„“]/g, '').replace(/[.,!?…:;—]+$/g, '').toUpperCase(); if (!txt) return;
  const s = lerp(1.18, 1, ease((T - w.t) / 0.08)); X.save(); X.translate(540, 1110); X.scale(s, s); let fs = 84; X.font = `900 ${fs}px Subs`; while (X.measureText(txt).width > 920 && fs > 40) { fs -= 3; X.font = `900 ${fs}px Subs`; } X.textAlign = 'center'; X.textBaseline = 'middle';
  X.lineJoin = 'round'; X.lineWidth = 19; X.strokeStyle = '#000'; X.strokeText(txt, 0, 0); X.fillStyle = SC[i % 4]; X.fillText(txt, 0, 0); X.restore(); }
const SM = document.createElement('canvas'); SM.width = 180; SM.height = 320; const SMX = SM.getContext('2d');
const TMP = document.createElement('canvas'); TMP.width = 1080; TMP.height = 1920; const TX = TMP.getContext('2d');
const GR = document.createElement('canvas'); GR.width = 360; GR.height = 640; { const g = GR.getContext('2d'), im = g.createImageData(360, 640); let s = 7; for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = 128 + ((s / 2147483647) - 0.5) * 90; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }
function streaks(t, a) { X.save(); X.globalCompositeOperation = 'screen'; for (let i = 0; i < 3; i++) { const p = ((t * 0.22 + i * 0.37) % 1.4) - 0.2; X.globalAlpha = a * Math.sin(clamp(p, 0, 1) * PI); X.fillStyle = '#CFE0FF'; X.beginPath(); X.moveTo(-300 + p * 1650, 0); X.lineTo(-180 + p * 1650, 0); X.lineTo(-780 + p * 1650, 1920); X.lineTo(-900 + p * 1650, 1920); X.fill(); } X.restore(); }
let gseed = 1; const gr = () => { gseed = (gseed * 16807) % 2147483647; return gseed / 2147483647; };
function glitch(a, T) { if (a <= 0.02) return; gseed = 1 + Math.floor(T * 30) * 7; TX.clearRect(0, 0, 1080, 1920); TX.drawImage(out, 0, 0);
  const n = Math.floor(a * 9); for (let i = 0; i < n; i++) { const y = gr() * 1920, h = 10 + gr() * 90 * a, dx = (gr() - 0.5) * 140 * a; X.drawImage(TMP, 0, y, 1080, h, dx, y, 1080, h); }
  X.save(); X.globalCompositeOperation = 'screen'; X.globalAlpha = 0.35 * a; X.filter = 'sepia(1) hue-rotate(-50deg) saturate(6)'; X.drawImage(TMP, 10 * a + 4, 0); X.filter = 'sepia(1) hue-rotate(150deg) saturate(6)'; X.drawImage(TMP, -10 * a - 4, 0); X.restore(); X.filter = 'none'; }
function recUI(o, T) {
  X.save(); X.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < 1920; y += 6) X.fillRect(0, y, 1080, 2);
  ol(X, 6); X.strokeStyle = 'rgba(255,255,255,0.85)'; const m = 70, L = 80; for (const [x, y, sx, sy] of [[m, m + 120, 1, 1], [1080 - m, m + 120, -1, 1], [m, 1920 - m - 220, 1, -1], [1080 - m, 1920 - m - 220, -1, -1]]) { X.beginPath(); X.moveTo(x, y + sy * L); X.lineTo(x, y); X.lineTo(x + sx * L, y); X.stroke(); }
  X.font = '700 54px monospace'; X.textBaseline = 'middle'; X.fillStyle = '#fff'; X.shadowColor = '#000'; X.shadowBlur = 8;
  if ((T * 1.6 % 1) < 0.6) { X.fillStyle = '#FF2A2A'; X.beginPath(); X.arc(m + 40, m + 170, 18, 0, 7); X.fill(); } X.fillStyle = '#fff'; X.fillText('REC', m + 72, m + 172);
  X.textAlign = 'right'; X.fillText(o.rec, 1080 - m - 20, m + 172); if (o.date) X.fillText(o.date, 1080 - m - 20, m + 236);
  X.textAlign = 'left'; X.font = '700 44px monospace'; X.fillText(o.ff ? '▶▶ x32' : o.rw ? '◀◀ x16' : '▶', m + 30, 1920 - m - 270);
  X.restore(); }
const resolve = v => typeof v === 'function' ? v() : v;
window.frame = (T, q = 0.92) => {
  const shots = SHOT.map(s => ({ a: resolve(s.a), b: resolve(s.b), f: s.f })); let i = shots.findIndex(s => T >= s.a && T < s.b); if (i < 0) i = shots.length - 1; const s = shots[i], t = T - s.a, d = s.b - s.a;
  X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.filter = 'none';
  Y.setTransform(1, 0, 0, 1, 0, 0); Y.clearRect(0, 0, GW, GH);
  const o = s.f(t, d, T);
  if (o.flat) X.drawImage(C2, 0, 0, 1080, 1920);
  else { SPRITES.forEach(s => s.face(cam)); renderer.render(SETS[o.set].sc, cam); if (o.rec) X.filter = 'grayscale(0.75) sepia(0.35) hue-rotate(70deg) saturate(1.6) brightness(1.45) contrast(1.1)'; X.drawImage(glc, 0, 0, 1080, 1920); X.filter = 'none'; }
  SMX.filter = 'blur(6px) brightness(1.1)'; SMX.drawImage(out, 0, 0, 180, 320); SMX.filter = 'none';
  X.globalCompositeOperation = 'screen'; X.globalAlpha = o.bloom ?? 0.35; X.drawImage(SM, 0, 0, 1080, 1920); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  if (o.streaks) streaks(t + i, o.streaks);
  if (o.dark) { X.fillStyle = `rgba(8,0,20,${o.dark})`; X.fillRect(0, 0, 1080, 1920); }
  if (o.red) { X.save(); X.globalCompositeOperation = 'multiply'; X.globalAlpha = o.red * 3; X.fillStyle = '#FF5060'; X.fillRect(0, 0, 1080, 1920); X.restore(); }
  if (o.flash) { X.fillStyle = `rgba(255,255,245,${o.flash})`; X.fillRect(0, 0, 1080, 1920); }
  X.save(); X.globalCompositeOperation = 'overlay'; X.globalAlpha = o.rec ? 0.2 : 0.08; const f = Math.floor(T * 30); X.drawImage(GR, -(f * 37 % 300), -(f * 53 % 500), 1440, 2560); X.restore();
  const v = X.createRadialGradient(540, 900, 520, 540, 960, 1350); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(10,0,25,${o.rec ? 0.7 : 0.5})`); X.fillStyle = v; X.fillRect(0, 0, 1080, 1920);
  glitch(o.glitch || 0, T);
  if (o.rec) recUI(o, T);
  if (i > 0 && t < 0.07) { X.globalAlpha = 0.4 * (1 - t / 0.07); X.drawImage(out, -27, -48, 1134, 2016); X.globalAlpha = 1; }
  if (o.black) { X.fillStyle = `rgba(0,0,0,${o.black})`; X.fillRect(0, 0, 1080, 1920); }
  if (!window.NOSUB) subs(T);
  return out.toDataURL('image/jpeg', q);
};
window.SETS = SETS; window.CAM = cam;
window.ready = true;
