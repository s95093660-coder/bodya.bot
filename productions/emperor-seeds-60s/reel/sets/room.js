// room.js: the room with the sunny window (ENV-10). The back wall at z = 0 holds a wooden lattice
// window (opening x -1.1..1.1, y 1.2..2.8) with the sill in front; outside: sky by time of day (tod 0
// day, 1 sunset, 2 night), the sun / moon; the tally-mark wall on the right; a candle on the sill.
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
import * as K from './kit.js';
const { THREE } = G;

export const ROOM = { sillY: 1.15, sillZ: 0.35, potAt: [0.35, 1.2, 0.42], candleAt: [-0.42, 1.2, 0.4] };

export function roomSet() {
  const scene = new THREE.Scene();
  const camera = G.camera(40, 0.05, 200);
  const L = K.lights(scene, { amb: 1.3, key: 2.4, dir: [2, 8, -14], shadowSize: 6 });
  L.sun.position.set(2, 8, -14);
  // outside: a big sky card behind the window (redrawn per tod), a hill line
  const out = K.tex(512, 512, () => {});
  const outMesh = K.plane(14, 14, K.flat(0xffffff, { map: out, fog: false }), { at: [0, 2, -6], parent: scene });
  function drawOut(tod) {
    const c = out.userData.ctx, w = 512, h = 512;
    const top = M.mix(M.mix('#4FBFF2', '#F48A6A', M.clamp(tod)), '#2A2470', M.clamp(tod - 1));
    const bot = M.mix(M.mix('#D8F4FF', '#FFD9A0', M.clamp(tod)), '#7E58B8', M.clamp(tod - 1));
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(0.7, bot); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // sun sinks, moon rises
    const sy = 120 + M.clamp(tod) * 230, sa = 1 - M.clamp(tod - 0.9);
    if (sa > 0) { c.globalAlpha = sa; const sg = c.createRadialGradient(330, sy, 10, 330, sy, 110); sg.addColorStop(0, tod > 0.5 ? '#FFE0A0' : '#FFFFFF'); sg.addColorStop(0.35, tod > 0.5 ? '#FFB36B' : '#FFF6C8'); sg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    const ma = M.clamp(tod - 1.2);
    if (ma > 0) { c.globalAlpha = ma; c.fillStyle = '#FFF6D8'; c.beginPath(); c.arc(170, 150, 42, 0, 7); c.fill(); c.fillStyle = top; c.beginPath(); c.arc(188, 138, 38, 0, 7); c.fill(); for (let i = 0; i < 30; i++) { c.fillStyle = '#fff'; c.fillRect(M.hash01(i, 1) * w, M.hash01(i, 2) * h * 0.6, 3, 3); } c.globalAlpha = 1; }
    c.fillStyle = M.mix(M.mix('#5FAE2E', '#9A6A4A', M.clamp(tod)), '#2E2A5A', M.clamp(tod - 1));
    c.beginPath(); c.moveTo(0, 380); for (let x = 0; x <= w; x += 16) c.lineTo(x, 370 + Math.sin(x * 0.02) * 26 + Math.sin(x * 0.051) * 12); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    out.needsUpdate = true;
  }
  // walls: back wall with the window hole (4 boxes), side wall, floor, ceiling beam
  const wall = '#E9D2A8';
  K.box(6, 1.2, 0.3, wall, { at: [0, 0, 0], parent: scene, lw: 0.03 });
  K.box(6, 1.6, 0.3, wall, { at: [0, 2.8, 0], parent: scene, lw: 0.03 });
  for (const s of [-1, 1]) K.box(1.9, 1.6, 0.3, wall, { at: [s * 2.05, 1.2, 0], parent: scene, lw: 0.03 });
  K.box(0.3, 4.4, 6, '#E2C89A', { at: [3.1, 0, 3], parent: scene, lw: 0.03 });
  K.box(0.3, 4.4, 6, '#E2C89A', { at: [-3.1, 0, 3], parent: scene, lw: 0.03 });
  K.plane(7, 7, K.toon('#B98A5A'), { floor: true, at: [0, 0, 3], parent: scene, receive: true });
  // the lattice frame (bars) + sill
  const frame = K.group({ parent: scene });
  for (const x of [-1.1, -0.55, 0, 0.55, 1.1]) K.box(0.07, 1.6, 0.12, '#6B3E1E', { at: [x, 1.2, 0.05], parent: frame, lw: 0.02 });
  for (const y of [1.2, 1.6, 2.0, 2.4, 2.8]) K.box(2.27, 0.07, 0.12, '#6B3E1E', { at: [0, y - 0.035, 0.05], parent: frame, lw: 0.02 });
  K.box(2.8, 0.12, 0.6, '#8E5A32', { at: [0, ROOM.sillY - 0.06, 0.32], parent: scene, lw: 0.03 });
  // tally marks on the wall under the sill, right of the boy (a canvas decal: count set per frame)
  const tally = K.tex(512, 256, () => {});
  const tallyMesh = K.plane(0.9, 0.45, K.flat(0xffffff, { map: tally, transparent: true }), { at: [0.58, 0.66, 0.16], parent: scene });
  function drawTally(n) {
    const c = tally.userData.ctx; c.clearRect(0, 0, 512, 256); c.strokeStyle = '#3a2a1a'; c.lineWidth = 7; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const g = Math.floor(i / 5), k = i % 5, gx = 20 + (g % 8) * 60, gy = 20 + Math.floor(g / 8) * 74;
      c.beginPath(); if (k < 4) { c.moveTo(gx + k * 11, gy); c.lineTo(gx + k * 11 + 2, gy + 56); } else { c.moveTo(gx - 6, gy + 44); c.lineTo(gx + 44, gy + 10); } c.stroke();
    }
    tally.needsUpdate = true;
  }
  // a shelf, a scroll, a lamp-less candle on the sill (the flame is drawn in 2-D), the candle tower
  K.box(1.4, 0.08, 0.4, '#8E5A32', { at: [-2.0, 2.6, 0.35], parent: scene, lw: 0.02 });
  K.cyl(0.12, 0.12, 0.3, '#D8262A', { at: [-2.3, 2.68, 0.35], parent: scene });
  K.cyl(0.1, 0.1, 0.24, '#2F6E6A', { at: [-1.9, 2.68, 0.35], parent: scene });
  const candles = [];
  for (let i = 0; i < 6; i++) { const cd = K.cyl(0.07 - i * 0.004, 0.08 - i * 0.004, 0.22, '#FFF4DC', { at: [ROOM.candleAt[0] + (i % 2) * 0.03, ROOM.candleAt[1] + i * 0.2, ROOM.candleAt[2]], parent: scene, seg: 12, hw: 0.012 }); candles.push(cd); }
  const melt = []; for (let i = 0; i < 10; i++) melt.push(K.sphere(0.035, '#FFF4DC', { at: [ROOM.candleAt[0] + (M.hash01(i, 3) - 0.5) * 0.16, ROOM.candleAt[1] + 0.05 + M.hash01(i, 4) * 1.0, ROOM.candleAt[2] + 0.07], parent: scene, seg: 8, hw: 0.01, sy: 1.6 }));
  const warm = new THREE.PointLight(0xffb060, 0, 6, 1.5); warm.position.set(...ROOM.candleAt); warm.position.y += 0.4; scene.add(warm);

  function update(t, u, o = {}) {
    G.lookFrom(camera, o.cam, o.at, o.roll ?? 0);
    camera.fov = o.fov ?? 40; camera.updateProjectionMatrix();
    const tod = o.tod ?? 0;
    const q = Math.round(tod * 40) / 40;
    if (q !== drawOut.last) { drawOut(q); drawOut.last = q; }
    const day = Math.max(0, 1 - tod), set = Math.max(0, 1 - Math.abs(tod - 1)), night = M.clamp(tod - 1);
    L.sun.color.setRGB(1, 0.95 - set * 0.3, 0.86 - set * 0.45).multiplyScalar(day + set * 0.8 + night * 0.15);
    L.hemi.color.setRGB(1 - night * 0.55, 0.95 - night * 0.55, 0.88 - night * 0.2);
    L.hemi.intensity = 1.3 - night * 0.2;
    const n = o.tally ?? 0;
    if (n !== drawTally.last) { drawTally(n); drawTally.last = n; }
    tallyMesh.visible = n > 0;
    const ct = o.candles ?? 0;   // 0 none, 1 one candle, 6 a tower
    candles.forEach((c, i) => (c.visible = i < ct));
    melt.forEach((m, i) => (m.visible = ct > 2 && M.hash01(i, 4) * 6 < ct));
    warm.intensity = ct > 0 ? 6 + night * 10 : 0;
    warm.position.y = ROOM.candleAt[1] + ct * 0.2 + 0.1;
  }
  return { scene, camera, update, L };
}
