// Гигантский питон: 9:16 cartoon short, a pure function of time. window.seek(T) paints film frame T.
// Clocks: the narration (timeline.json, the ElevenLabs take) is the story clock. Two ad breaks (the
// RubUP banner, composited after the render by audio/build_audio.py + the ffmpeg overlay) pause the
// narration for BREAK seconds each, where the original ran its ads; the picture keeps living through
// them because the shot around each break plays slower (picT) while lips and subtitles follow the
// voice (voT). Ambient motion (breathing, blinks, handheld camera, blowing sand) runs on film time.
// Look: characters stand IN the 3-D desert (projected from world positions every frame), the camera
// is low and always drifting, the background is soft (depth of field), props sit right in front of
// the lens (layer 1), machines and crews work in the distance, flags and sand move in the wind.
import * as M from './lib/motion.js';
import * as G from './lib/gl.js';
import * as WS from './sets/world.js';
import { officeSet } from './sets/office.js';
import { addLife } from './sets/life.js';
import { drawChar, steam, CHAR_SPEC } from './sets/chars.js';
import * as I from './sets/inserts.js';
const { W, H, E, prog, lerp, clamp } = M;
const { THREE } = G;
const { DAY, NOON, NIGHT, DAWN, SUNSET, todMix, ZT } = WS;

let WD, OF, TL, ENV, LIFE, BGC, BGX;

// ---------------------------------------------------------------- clocks (two ad breaks)
const BREAK = 6.1;                                   // length of the RubUP banner clip
const INS = [{ a: 31.22, w0: 27.57, w1: 31.29 }, { a: 48.31, w0: 46.19, w1: 50.93 }];   // a: pauses after «петли.» and «песок.»
const BREAKS = INS.map((b, i) => b.a + i * BREAK);   // film times the banners start: 31.22, 54.41
function voT(T) { let off = 0; for (const b of INS) { const s = b.a + off; if (T < s) return T - off; if (T < s + BREAK) return b.a; off += BREAK; } return T - off; }
const inBreak = (T) => BREAKS.some((s) => T >= s && T < s + BREAK);
function picT(T) {
  let off = 0;
  for (const b of INS) {
    const f0 = b.w0 + off, f1 = b.w1 + off + BREAK;
    if (T < f0) return T - off;
    if (T < f1) return b.w0 + ((T - f0) * (b.w1 - b.w0)) / (f1 - f0);
    off += BREAK;
  }
  return T - off;
}
function filmT(s) {   // picture (story) time -> film time, for the hit list
  let off = 0;
  for (const b of INS) {
    if (s < b.w0) return s + off;
    if (s < b.w1) return b.w0 + off + ((s - b.w0) * (b.w1 - b.w0 + BREAK)) / (b.w1 - b.w0);
    off += BREAK;
  }
  return s + off;
}
let VT = 0, FT = 0, BRK = false;
// 0..1: the camera tilts down to clear the banner strip (rows ~746-1314) while an ad plays, so the
// face stays visible above it; eases in over the 0.6 s before the banner and out after it
const adRoom = () => Math.max(0, ...BREAKS.map((s) => E.inOutCubic(prog(FT, s - 0.6, s)) * (1 - E.inOutCubic(prog(FT, s + BREAK, s + BREAK + 0.6)))));

// ---------------------------------------------------------------- SFX hit list (story seconds -> film beats)
const hit = (t, label, sfx, o = {}) => [filmT(t) * 2, label, sfx, o];
const HITS = [
  hit(0.0, 'open: aerial swoop', 'whoosh', { len: 1.2, from: 300, to: 1600, gain: 0.25 }),
  hit(2.2, 'cut: engineer', 'click'),
  hit(3.09, 'brow up: тысячу', 'boing', { pitch: 'C5', to: 'G5', gain: 0.2 }),
  hit(4.25, 'cut: race aerial', 'whoosh', { len: 0.5 }),
  hit(7.01, '300 km pops', 'pop', { pitch: 'A5' }),
  hit(8.79, 'cut: rival boss', 'click'),
  hit(9.0, 'prize card', 'pop', { pitch: 'E5' }),
  hit(9.55, 'coins', 'coins', { gain: 0.35 }),
  hit(10.37, 'thumbs up', 'tok', { pitch: 'G4' }),
  hit(11.0, 'cut: board', 'whoosh', { len: 0.35, gain: 0.25 }),
  hit(11.81, 'flip to 30', 'type', { len: 0.35, gain: 0.25 }),
  hit(12.5, 'no-leak stamp', 'thud+blip', { pitch: 'C6' }),
  hit(13.83, 'cut: truck', 'whoosh', { len: 0.4 }),
  hit(13.95, 'welding', 'type', { len: 1.4, gain: 0.22 }),
  hit(16.4, 'cut: plate', 'click'),
  hit(16.77, 'plate glint', 'bell', { pitch: 'E6', gain: 0.2 }),
  hit(18.37, 'cut: blade', 'whoosh', { len: 0.5, from: 2400, to: 500 }),
  hit(21.03, 'NO TURNS sign', 'thud+pop', { pitch: 'C5' }),
  hit(22.17, 'cut: boss spots', 'click'),
  hit(23.55, 'cut: tele', 'whoosh', { len: 0.3, from: 1800, to: 600, gain: 0.2 }),
  hit(23.7, 'question mark', 'boing', { pitch: 'E5', to: 'A5' }),
  hit(24.03, 'red arrow', 'whoosh', { len: 0.35, from: 800, to: 2400, gain: 0.2 }),
  hit(25.2, 'cut: boss laughs', 'click'),
  hit(27.57, 'cut: engineer calm', 'whoosh', { len: 0.4 }),
  hit(31.29, 'cut: office', 'thud', { gain: 0.35 }),
  hit(32.6, 'turns purple', 'riser', { len: 0.8, gain: 0.25 }),
  hit(33.4, 'steam', 'whoosh', { len: 0.6, from: 3000, to: 6000, gain: 0.18 }),
  hit(35.75, 'calendar tear', 'whoosh', { len: 0.3, from: 1200, to: 300 }),
  hit(37.3, 'gap arrow', 'whoosh', { len: 0.5, from: 600, to: 2000, gain: 0.25 }),
  hit(38.6, '+180 km', 'pop', { pitch: 'D5' }),
  hit(39.45, 'stomp', 'thud', { gain: 0.6 }),
  hit(40.05, 'stomp 2', 'thud', { gain: 0.5 }),
  hit(41.6, 'newspaper slam', 'whoosh+thud', { len: 0.5 }),
  hit(43.8, 'cut: foremen', 'click'),
  hit(46.19, 'cut: sand', 'whoosh', { len: 0.4, from: 1800, to: 400, gain: 0.2 }),
  hit(51.1, 'calendar tear 7', 'whoosh', { len: 0.3, from: 1200, to: 300 }),
  hit(52.67, 'ribbon cut', 'click+pop', { pitch: 'C6' }),
  hit(52.7, 'confetti', 'crash', { len: 1.2, gain: 0.2 }),
  hit(53.9, 'gauge', 'pop', { pitch: 'A4' }),
  hit(55.21, 'cut: heat', 'whoosh', { len: 0.5 }),
  hit(56.05, 'mercury up', 'riser', { len: 0.8, gain: 0.25 }),
  hit(57.85, 'frost', 'whoosh', { len: 0.6, from: 4000, to: 800, gain: 0.25 }),
  hit(58.97, 'cut: anchors', 'click'),
  hit(59.5, 'expand arrows', 'boing', { pitch: 'C4', to: 'G4', gain: 0.25 }),
  hit(60.5, 'contract arrows', 'boing', { pitch: 'G4', to: 'C4', gain: 0.25 }),
  hit(61.6, 'locks', 'thud+blip', { pitch: 'E4' }),
  hit(63.11, 'cut: day bow', 'whoosh', { len: 0.5 }),
  hit(64.95, 'cut: night', 'swell', { len: 0.6, gain: 0.2 }),
  hit(66.85, 'cut: dawn seam', 'click'),
  hit(68.0, 'tension', 'riser', { len: 0.5, gain: 0.35 }),
  hit(68.5, 'BAH', 'impact', { gain: 0.9 }),
  hit(69.17, 'geysers', 'crash', { len: 2.0, gain: 0.3 }),
  hit(71.2, 'cut: podium', 'click'),
  hit(72.6, 'drenched', 'thud', { gain: 0.45 }),
  hit(74.19, 'cut: breathing loops', 'whoosh', { len: 0.6 }),
  hit(77.33, 'day open', 'boing', { pitch: 'C4', to: 'C5', gain: 0.25 }),
  hit(78.71, 'night close', 'boing', { pitch: 'C5', to: 'C4', gain: 0.25 }),
  hit(79.75, 'cut: board', 'click'),
  hit(79.93, 'flip 30', 'type', { len: 0.3, gain: 0.25 }),
  hit(81.15, 'check', 'bell', { pitch: 'G6' }),
  hit(81.7, 'cut: celebration', 'crash', { len: 1.0, gain: 0.2 }),
  hit(83.2, 'paper tear', 'whoosh', { len: 0.25, from: 2500, to: 5000, gain: 0.2 }),
  hit(84.5, 'pull-out', 'whoosh', { len: 1.4, from: 400, to: 1200, gain: 0.2 }),
  hit(85.09, 'title', 'impact', { gain: 0.6 }),
  hit(85.5, 'title 2', 'bell', { pitch: 'D6', gain: 0.3 }),
];

// ---------------------------------------------------------------- helpers
const vo = (t) => (ENV ? ENV[Math.max(0, Math.min(ENV.length - 1, Math.round(t * 100)))] : 0);
// lips follow the voice clock (a, b are story seconds); silent through the ad breaks
const talk = (_t, a, b, k = 1) => (!BRK && VT >= a && VT <= b ? clamp(vo(VT) * 1.25 * k) : 0);
const blink = (t, seed = 1) => { const per = 3.1 + seed * 0.37, ph = (t + seed * 1.7) % per; return ph < 0.13 ? Math.sin((ph / 0.13) * Math.PI) : 0; };
const ease = E.inOutCubic;
const headY = (n, s, fy) => fy - (CHAR_SPEC[n].legs + CHAR_SPEC[n].torso[1] + 0.42) * s;
const camLerp = (k, a, b) => a.map((v, i) => lerp(v, b[i], k));
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function proj(cam, x, y, z) {
  _v.set(x, y, z).project(cam);
  const d = cam.position.distanceTo(_w.set(x, y, z));
  const sz = (0.52 * H) / (2 * d * Math.tan((cam.fov * Math.PI) / 360));
  return { x: ((_v.x + 1) / 2) * W, y: ((1 - _v.y) / 2) * H, s: sz, z: _v.z, d };
}
function handPos(name, P, side, tgt) {
  const sp = CHAR_SPEC[name], [tw, th] = sp.torso;
  const torsoTop = -sp.legs - (P.bob || 0) - th, shY = torsoTop + 0.16, shX = side * tw * 0.42;
  return [P.x + (shX + tgt[0]) * P.s, P.y + (shY + tgt[1]) * P.s];
}
function shakeCtx(ctx, t, t0, amp, decay = 0.35) {
  if (t < t0) return;
  const a = amp * Math.exp(-(t - t0) / decay);
  ctx.translate(a * M.noise1(t * 40, 3), a * M.noise1(t * 40, 9));
}
// handheld: the camera always breathes a few centimetres (film time, so it never stalls)
const hand = (a = 1) => [M.noise1(FT * 0.35, 11) * 0.06 * a, M.noise1(FT * 0.31, 12) * 0.04 * a, M.noise1(FT * 0.33, 13) * 0.05 * a];
// idle life on every figure: breathing, a drifting head, blinks
function idle(n, P) {
  const seed = (P.seed ?? n.length) * 1.37;
  return { blink: blink(FT, seed), ...P, bob: (P.bob || 0) + (P.step == null ? (Math.sin(FT * 2.3 + seed) * 0.5 + 0.5) * 0.012 : 0), headTilt: (P.headTilt || 0) + Math.sin(FT * 0.83 + seed) * 0.022 };
}
function blit(ctx, src, blur) { ctx.save(); if (blur > 0.2) ctx.filter = `blur(${blur.toFixed(2)}px)`; ctx.drawImage(src, 0, 0); ctx.restore(); }
// actors = [{ n, at:[x,y,z], P:{drawChar opts}, k }]: projected, sorted far to near, drawn
function drawActors(c, cam, list) {
  const L = list.map((a) => ({ a, p: proj(cam, a.at[0], a.at[1] ?? 0, a.at[2]) })).filter((e) => e.p.z < 1 && e.p.s > 2.5 && e.p.x > -900 && e.p.x < W + 900).sort((x, y) => y.p.d - x.p.d);
  for (const { a, p } of L) drawChar(c, a.n, idle(a.n, { ...a.P, x: p.x, y: p.y, s: p.s * (a.k || 1) }));
  return L;
}
// background crews working beside the sidebooms (drawn into the soft background layer)
function crews() {
  const out = [];
  LIFE.machines.forEach((k, i) => {
    if (!k.m.visible) return;
    const x = k.m.position.x, z = k.m.position.z;
    out.push({ n: 'crew', at: [x + 3.2, 0, z + 3.4], P: { seed: i, turn: -0.4, armL: [-0.2, 0.55, 1], armR: [0.42, -0.5 + Math.sin(FT * 2.6 + i) * 0.12, 1] } });
    out.push({ n: 'crew', at: [x - 2.6, 0, z + 3.0], P: { seed: i + 5, turn: 0.5, step: FT * 6 + i, armR: [0.2, 0.55, 1], armL: [-0.2, 0.55, 1] } });
  });
  return out;
}
// wind: veils of sand low over the ground + out-of-focus dust right at the lens
function windSand(ctx, amt) {
  if (!(amt > 0)) return;
  const t = FT;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < 46; i++) {
    const sp = 600 + M.hash01(i, 301) * 900, len = 40 + M.hash01(i, 302) * 220;
    const y = H * (0.6 + M.hash01(i, 303) * 0.4) + Math.sin(t * 2 + i) * 12;
    const x = ((M.hash01(i, 304) * (W + 500) + t * sp) % (W + 500)) - 250;
    ctx.strokeStyle = `rgba(246,218,172,${amt * (0.05 + M.hash01(i, 305) * 0.11)})`; ctx.lineWidth = 1.5 + M.hash01(i, 306) * 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + len * 0.5, y - 7 * Math.sin(t * 3 + i), x + len, y + 2); ctx.stroke();
  }
  for (let i = 0; i < 16; i++) {
    const r = 5 + M.hash01(i, 311) * 18, sp = 50 + M.hash01(i, 312) * 140;
    const x = ((M.hash01(i, 313) * (W + 200) + t * sp) % (W + 200)) - 100, y = M.hash01(i, 314) * H + Math.sin(t * 0.7 + i) * 30;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,238,204,${0.2 * amt})`); g.addColorStop(1, 'rgba(255,238,204,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// a foreground prop `dist` metres in front of the camera, `side` half-frame-widths off the axis
// (±1 = straddling the frame edge); placed from the shot's opening camera so the dolly gives parallax
const FGY = { barrel: 0, crate: 0.55, stone: 0.1, tealpipe: WS.TEAL.r, orangepipe: WS.ORANGE.r };
function fgPlace(from, at, fov, kind, dist, side, yaw = 0) {
  let fx = at[0] - from[0], fz = at[2] - from[2]; const n = Math.hypot(fx, fz); fx /= n; fz /= n;
  const off = side * dist * Math.tan((fov * Math.PI) / 360) * (W / H);
  return [kind, from[0] + fx * dist - fz * off, FGY[kind], from[2] + fz * dist + fx * off, yaw === 'auto' ? Math.atan2(-fx, -fz) : yaw];
}

// One exterior frame:
//   world + background crews + o.bg actors + o.bgDraw, blurred by o.blur (depth of field)
//   -> actors in focus -> o.after (2-D overlays tied to the world) -> foreground props (layer 1,
//   blurred by o.fgBlur) -> wind-blown sand.
function ext(ctx, t, o, actors = []) {
  const h = hand(o.hand ?? 1);
  const v = { tod: DAY, ...o, cam: o.cam.map((x, i) => x + h[i]), at: o.at.map((x, i) => x + h[i] * 0.5), leakBoard: I.leakBoard, orangeDone: t > 52.6 };
  if (o.fgRel) v.fg = [...(o.fg || []), ...o.fgRel.map((e) => fgPlace(o.fgFrom || o.cam, o.at, o.fov, ...e))];
  WD.update(t, 2 * t, v); LIFE.update(t, v);
  const cam = WD.camera;
  cam.layers.set(0); G.R.shadowMap.autoUpdate = true; G.R.setClearColor(0x000000, 0);
  G.R.render(WD.scene, cam);
  BGX.setTransform(1, 0, 0, 1, 0, 0); BGX.clearRect(0, 0, W, H); BGX.drawImage(G.R.domElement, 0, 0);
  if (o.crews !== false) {
    const L = drawActors(BGX, cam, crews());
    for (const { a, p } of L) if (a.P.step == null && p.s > 5) {   // the welder's sparks at the slung joint
      const sp = proj(cam, a.at[0] - 3.0, 1.6, a.at[2] - 3.2);
      if (sp.z < 1) { BGX.save(); BGX.translate(sp.x, sp.y); const k = clamp(sp.s / 260, 0.04, 1); BGX.scale(k, k); I.sparks(BGX, FT, 0, 0, 14, 7); BGX.restore(); }
    }
  }
  if (o.bg) drawActors(BGX, cam, o.bg);
  if (o.bgDraw) o.bgDraw(BGX, cam);
  blit(ctx, BGC, o.blur || 0);
  drawActors(ctx, cam, actors);
  if (o.after) o.after(ctx, cam);
  if (v.fg && v.fg.length) {
    cam.layers.set(1); G.R.shadowMap.autoUpdate = false; G.R.render(WD.scene, cam);
    blit(ctx, G.R.domElement, o.fgBlur ?? 10);
    cam.layers.set(0); G.R.shadowMap.autoUpdate = true;
  }
  windSand(ctx, o.sand ?? 0.5);
  return cam;
}
// interior (the site office): room blurred by `blur`, actors in focus
function inner(ctx, t, o, actors = [], blur = 0) {
  const h = hand(o.hand ?? 0.6);
  OF.update(t, 2 * t, { ...o, cam: o.cam.map((x, i) => x + h[i] * 0.4), at: o.at.map((x, i) => x + h[i] * 0.2) });
  G.R.setClearColor(0x000000, 0); G.R.render(OF.scene, OF.camera);
  blit(ctx, G.R.domElement, blur);
  drawActors(ctx, OF.camera, actors);
  return OF.camera;
}
// a held prop in a mitten (drawn in character units)
const newspaperProp = (c, x, y) => { c.save(); c.translate(x, y - 0.25); c.rotate(-0.15); c.fillStyle = '#F2ECDD'; c.fillRect(-0.22, -0.3, 0.44, 0.55); c.lineWidth = 0.03; c.strokeStyle = '#141414'; c.strokeRect(-0.22, -0.3, 0.44, 0.55); c.fillStyle = '#141414'; c.fillRect(-0.17, -0.24, 0.34, 0.06); c.lineWidth = 0.07; c.strokeStyle = '#17A398'; c.beginPath(); c.moveTo(-0.15, 0.1); c.bezierCurveTo(-0.05, -0.15, 0.1, -0.1, 0.0, 0.05); c.bezierCurveTo(-0.08, 0.15, 0.1, 0.18, 0.16, 0.1); c.stroke(); c.restore(); };
const halfPaper = (side) => (c, x, y) => { c.save(); c.translate(x, y - 0.2); c.rotate(side * 0.35); c.fillStyle = '#F2ECDD'; c.beginPath(); c.moveTo(-0.11, -0.28); c.lineTo(0.11, -0.28); c.lineTo(0.06 * side, 0.27); c.lineTo(-0.11, 0.27); c.closePath(); c.fill(); c.lineWidth = 0.03; c.strokeStyle = '#141414'; c.stroke(); c.restore(); };
const scissorsProp = (k) => (c, x, y) => {
  c.save(); c.translate(x, y); c.rotate(-0.5);
  const a = 0.05 + (1 - k) * 0.4;
  for (const s of [-1, 1]) { c.save(); c.rotate(s * a); c.fillStyle = '#F2C230'; c.beginPath(); c.moveTo(0, -0.03); c.lineTo(0.75, -0.01); c.lineTo(0, 0.03); c.fill(); c.lineWidth = 0.025; c.strokeStyle = '#141414'; c.stroke(); c.beginPath(); c.arc(-0.12, s * 0.07, 0.08, 0, 7); c.lineWidth = 0.05; c.strokeStyle = '#F2C230'; c.stroke(); c.restore(); }
  c.restore();
};
const cardProp = (c, x, y) => { c.save(); c.translate(x + 0.05, y - 0.2); c.rotate(0.1); c.fillStyle = '#fff'; c.fillRect(-0.18, -0.24, 0.36, 0.42); c.lineWidth = 0.025; c.strokeStyle = '#141414'; c.strokeRect(-0.18, -0.24, 0.36, 0.42); c.fillStyle = '#999'; for (let i = 0; i < 4; i++) c.fillRect(-0.13, -0.16 + i * 0.08, 0.26, 0.025); c.restore(); };
const toothpick = (t) => t * 5;
// the NO TURNS road sign planted in the world, `hm` metres tall
function worldSign(ctx, cam, t, t0, x, z, hm = 3) {
  const p = proj(cam, x, 0, z); if (p.z > 1) return;
  const sc = (hm * p.s) / 0.52 / 620;
  I.noTurns(ctx, t, t0, p.x, p.y - 330 * sc, sc);
}

// ---------------------------------------------------------------- places
const R1 = [9.6, 0, 8.4];          // the rival's spot: his gauge behind-left, his yellow board behind-right
const E1 = [11.0, 0, -38.9];       // the engineer's camp: TRAILBLAZER crates + blueprint behind her
const E2 = [24.0, 0, -44.3];       // the engineer by the teal pipe, a loop turning away behind her
const ME = (x, z, d, yaw, h = 1.0) => [x + Math.sin(yaw) * d, h, z + Math.cos(yaw) * d];   // camera d metres from a spot
const head = (P, y = 1.3) => [P[0], y, P[2]];
// the crew dancing on top of the teal pipe (celebration + pull-out)
function crewOnPipe() {
  return [['redcap', 10.4, 0], ['bearded', 12.0, 1.3], ['yellowhat', 13.6, 2.1]].map(([n, x, ph]) => {
    const j = Math.abs(Math.sin(FT * 7 + ph));
    return { n, at: [x, WS.TEAL.y + WS.TEAL.r - 0.05 + j * 0.25, ZT], P: { seed: ph * 3, expr: 'smile', eyes: 'happy', mouth: 0.3 + 0.3 * j, armL: [-0.38, -0.7, 1], armR: [0.38, -0.7, 1], shadow: false } };
  });
}

// ---------------------------------------------------------------- shots (story time)
const SHOTS = [
  // C01 hook: aerial swoop over the chain of loops, sidebooms working
  [0, 2.2, (ctx, t, l, d) => {
    const k = E.outCubic(l / d);
    ext(ctx, t, { cam: camLerp(k, [-78, 66, 2], [-38, 30, -14]), at: camLerp(k, [-8, 0, -52], [14, 0, -54]), fov: 52, roll: lerp(0.08, 0, k), shadowAt: [-10, -50], shadowR: 70, sand: 0, hand: 3 });
  }],
  // the engineer by her pipe, a loop turning away behind her
  [2.2, 4.25, (ctx, t, l, d) => {
    const k = ease(l / d), brow = E.outBack(prog(t, 3.0, 3.35), 2) * (1 - prog(t, 3.9, 4.2));
    ext(ctx, t, { cam: camLerp(k, ME(E2[0], E2[2], 3.9, -0.42, 1.0), ME(E2[0], E2[2], 3.3, -0.3, 1.05)), at: head(E2, 1.3), fov: 38, blur: 8, shadowAt: [E2[0], E2[2]], shadowR: 18,
      fgFrom: ME(E2[0], E2[2], 3.9, -0.42, 1.0), fgRel: [['barrel', 2.2, 1.3, 0.5]], sand: 0.8 },
    [{ n: 'engineer', at: E2, P: { turn: 0.25, expr: 'smirk', eyes: 'half', brow: -0.15, browR: brow, armL: [0.42, 0.3, 1, -0.05], armR: [-0.42, 0.22, 1, 0.05] } }]);
  }],
  // C02 the race: steep aerial, the lanes run up the screen, the teal one winds
  [4.25, 8.79, (ctx, t, l, d) => {
    const k = ease(l / d);
    const g = E.outQuad(l / d), tealHead = lerp(-272, -215, g), orangeHead = lerp(-272, -140, g);
    const cam = ext(ctx, t, { cam: camLerp(k, [-336, 142, -23], [-326, 134, -23]), at: [-190, 0, -23], fov: 46, tealHead, orangeHead, shadowAt: [-240, -20], shadowR: 80, sand: 0, crews: false, hand: 2 });
    // dust kicked up at both pipe heads
    for (const [hx, hz] of [[orangeHead, 0], [tealHead, ZT]]) for (let i = 0; i < 6; i++) {
      const ph = (FT * 0.8 + i / 6) % 1, p = proj(cam, hx + 2 - ph * 8, 0.5 + ph * 2, hz + 3 + Math.sin(i) * 2);
      const r = 10 + ph * 40, gg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gg.addColorStop(0, `rgba(236,200,150,${0.5 * (1 - ph)})`); gg.addColorStop(1, 'rgba(236,200,150,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    }
    const tag = (x, z, label, col, t0) => {
      const p = proj(cam, x, 6, z), kk = I.sp(t, t0, M.SPRING.bouncy);
      if (kk <= 0) return;
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(kk, kk);
      ctx.font = `900 44px ${I.DISPLAY}`; const w = ctx.measureText(label).width + 50;
      ctx.beginPath(); ctx.roundRect(-w / 2, -70, w, 70, 35); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#141414'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, 22); ctx.lineTo(14, 0); ctx.fillStyle = col; ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(label, 0, -20);
      ctx.restore();
    };
    tag(orangeHead, 0, 'SHARPEDGE', '#F2672A', 4.5); tag(tealHead, ZT, 'TRAILBLAZER', '#17A398', 4.7);
    const kr = I.sp(t, 4.4, M.SPRING.gentle);
    ctx.save(); ctx.globalAlpha = clamp(kr);
    const x0 = 110, x1 = 970, y = 330;
    ctx.beginPath(); ctx.roundRect(x0 - 30, y - 60, x1 - x0 + 60, 120, 60); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
    ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.strokeStyle = '#D9CDB8'; ctx.beginPath(); ctx.moveTo(x0 + 20, y); ctx.lineTo(x1 - 20, y); ctx.stroke();
    const pr = (hh) => clamp((hh + 290) / 400);
    for (const [hh, col, dy] of [[orangeHead, '#F2672A', -16], [tealHead, '#17A398', 16]]) {
      ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x0 + 20, y + dy); ctx.lineTo(lerp(x0 + 20, x1 - 20, pr(hh)), y + dy); ctx.stroke();
    }
    const k3 = I.sp(t, 7.0, M.SPRING.bouncy);
    if (k3 > 0) { ctx.save(); ctx.translate(x1 - 60, y - 95); ctx.scale(k3, k3); I.outlinedText(ctx, '300 КМ', 0, 0, 78, '#FFD23F', '#141414', 0.16); ctx.restore(); }
    ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.moveTo(x1 - 20, y - 50); ctx.lineTo(x1 - 20, y + 50); ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
  }],
  // C03 the rival boss by his gauge and board: the prize
  [8.79, 11.0, (ctx, t, l, d) => {
    const k = ease(l / d), up = clamp((t - 10.3) / 0.25);
    ext(ctx, t, { cam: camLerp(k, ME(R1[0], R1[2], 3.7, -0.16, 0.95), ME(R1[0], R1[2], 3.15, -0.1, 1.0)), at: head(R1, 1.2), fov: 38, blur: 8, shadowAt: [R1[0], R1[2]], shadowR: 16,
      fgFrom: ME(R1[0], R1[2], 3.7, -0.16, 0.95), fgRel: [['barrel', 2.1, 1.22, 0.4]], sand: 0.7 },
    [{ n: 'rival', at: R1, P: { turn: 0.2, expr: up > 0 ? 'grin' : 'smirk', pick: toothpick(t), armR: up > 0 ? [lerp(0.15, 0.42, up), lerp(0.6, -0.3, up), 1, 0.1] : [0.15, 0.6, 1], armL: [-0.2, 0.5, 1] } }]);
    ctx.save(); ctx.translate(660, 400); ctx.scale(0.74, 0.74); I.prizeCard(ctx, t, 9.0, 0, 0); ctx.restore();
  }],
  // the condition, on his yellow DAY / LEAKS board: 30 days, not one leak
  [11.0, 13.83, (ctx, t, l, d) => {
    const k = ease(l / d);
    const cam = ext(ctx, t, { cam: camLerp(k, [10.0, 1.55, 13.6], [10.3, 1.65, 12.4]), at: [10.95, 1.95, 6.4], fov: 34, blur: 0.8, shadowAt: [11, 7], shadowR: 14,
      boardY: { day: [0, 30, 11.81], leaks: '00', color: '#E3B53A' }, sand: 0.5 },
    []);
    const kk = I.sp(t, 11.05, M.SPRING.gentle);
    ctx.save(); ctx.globalAlpha = clamp(kk); I.outlinedText(ctx, 'УСЛОВИЕ:', W / 2, 330 - (1 - Math.min(1, kk)) * 60, 96, '#FFFFFF', '#141414', 0.16); ctx.restore();
    const ks = I.sp(t, 12.5, M.SPRING.bouncy);
    if (ks > 0) {
      const p = proj(cam, 10.95, 2.95, 6.5);
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(ks, ks); ctx.rotate(-0.08);
      ctx.beginPath(); ctx.roundRect(-230, -62, 460, 124, 62); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#141414'; ctx.stroke();
      ctx.beginPath(); ctx.arc(-160, 0, 40, 0, 7); ctx.fillStyle = '#E03A2A'; ctx.fill();
      ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.moveTo(-160, -26); ctx.quadraticCurveTo(-140, 0, -160, 22); ctx.quadraticCurveTo(-180, 0, -160, -26); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-188, -28); ctx.lineTo(-132, 28); ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.font = `900 58px ${I.DISPLAY}`; ctx.textAlign = 'left'; ctx.fillText('0 УТЕЧЕК', -105, 20);
      ctx.restore();
    }
  }],
  // C04 the motto welded to his truck: he walks up and pats it while a welder finishes the plate
  [13.83, 16.4, (ctx, t, l, d) => {
    const k = ease(l / d), wk = clamp((t - 13.9) / 1.4), bx = lerp(2.8, 7.2, E.outQuad(wk)), bz = lerp(18.6, 16.9, wk), patting = t > 15.6;
    ext(ctx, t, { cam: camLerp(k, [1.4, 1.3, 23.2], [3.8, 1.25, 21.0]), at: camLerp(k, [6.8, 1.6, 15], [8.2, 1.7, 15.3]), fov: 44, blur: 1.5, shadowAt: [6, 15], shadowR: 18, supply: false,
      fg: [['stone', 2.6, 0.12, 20.4], ['barrel', 0.9, 0, 19.4, 1]], sand: 0.6,
      after: (c, cam) => { if (t < 16.3) { const s = proj(cam, 10.25, 1.55, 15.35); if (s.z < 1) { c.save(); c.translate(s.x, s.y); const kk = clamp(s.s / 160, 0.3, 1.2); c.scale(kk, kk); I.sparks(c, t, 0, 0, 26, 3); c.restore(); } } } },
    [{ n: 'rival', at: [bx, 0, bz], P: { turn: patting ? 0.6 : 0.4, step: wk < 1 ? t * 11 : null, expr: 'smirk', pick: toothpick(t), armR: patting ? [0.5, -0.25 + Math.abs(Math.sin(t * 9)) * 0.08, 1] : [0.15, 0.6, 1], armL: [-0.15, 0.6, 1] } },
     { n: 'crew', at: [11.0, 0, 16.4], P: { turn: -0.8, expr: 'line', armL: [-0.5, -0.1, 1], armR: [-0.35, 0.05, 1] } }]);
  }],
  [16.4, 18.37, (ctx, t, l, d) => {
    const k = ease(l / d);
    ext(ctx, t, { cam: camLerp(k, [9.7, 2.0, 22.8], [9.3, 1.92, 21.0]), at: [9.15, 1.85, 15.27], fov: 40, supply: false, sand: 0.4, shadowAt: [9, 15], shadowR: 12 });
    const g = prog(t, 16.75, 17.5);
    if (g > 0 && g < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const x = lerp(-200, W + 200, g), grd = ctx.createLinearGradient(x - 120, 0, x + 120, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd; ctx.fillRect(0, 500, W, 900); ctx.restore();
    }
  }],
  // C05 "like a ruler": low along the blade-straight orange line, his crew marching, the sign pops up
  [18.37, 22.17, (ctx, t, l, d) => {
    const k = ease(l / d);
    const crew = [];
    for (let i = 2; i >= 0; i--) { const x = -19 - (t - 18.37) * 1.2 + i * 3.2; crew.push({ n: 'crew', at: [x, 0, 4.8], P: { seed: i, turn: -0.35, step: t * 9.5 + i, expr: 'frown', brow: -0.6, armL: [-0.2, 0.55 + Math.sin(t * 9.5) * 0.08, 1], armR: [0.2, 0.55 - Math.sin(t * 9.5) * 0.08, 1] } }); }
    ext(ctx, t, { cam: camLerp(k, [-34, 1.3, 3.7], [-30, 1.25, 3.6]), at: camLerp(k, [60, 0.9, 0.2], [70, 0.9, 0.2]), fov: 46, shadowAt: [-10, 2], shadowR: 30, sand: 0.8,
      bgDraw: (c, cam) => worldSign(c, cam, t, 21.03, -14, 5.1, 3.0) }, crew);
  }],
  // C06 the boss shades his eyes...
  [22.17, 23.55, (ctx, t, l, d) => {
    const k = ease(l / d);
    ext(ctx, t, { cam: camLerp(k, ME(R1[0], R1[2], 3.1, 0.45, 0.85), ME(R1[0], R1[2], 2.8, 0.38, 0.9)), at: head(R1, 1.3), fov: 38, blur: 8, shadowAt: [R1[0], R1[2]], shadowR: 16,
      fgFrom: ME(R1[0], R1[2], 3.1, 0.45, 0.85), fgRel: [['barrel', 2.0, 1.22]], sand: 0.7 },
    [{ n: 'rival', at: R1, P: { turn: -0.7, expr: 'smirk', pick: toothpick(t), armL: [-0.1, -0.62, 1, -0.2], armR: [0.15, 0.6, 1], headTilt: -0.05 } }]);
  }],
  // ...and through the heat haze, far away, the winding line
  [23.55, 25.2, (ctx, t, l, d) => {
    const k = ease(l / d);
    const cam = ext(ctx, t, { cam: camLerp(k, [-6, 9, 14], [-7, 9.5, 13]), at: [-43, 1.0, -53], fov: lerp(24, 20, k), blur: 0.6, shadowAt: [-30, -50], shadowR: 40, sand: 0.3, hand: 2.5 });
    const kq = I.sp(t, 23.65, M.SPRING.bouncy);
    if (kq > 0) { ctx.save(); ctx.translate(250, 560); ctx.scale(kq, kq); ctx.rotate(-0.12); I.outlinedText(ctx, '?', 0, 0, 260, '#FFD23F', '#141414', 0.14); ctx.restore(); }
    const q = proj(cam, -36.5, 1.2, -55); I.redArrow(ctx, prog(t, 24.0, 24.6), 330, 1250, q.x - 60, q.y + 70, 90);
  }],
  [25.2, 27.57, (ctx, t, l, d) => {
    const k = ease(l / d), laugh = t > 27.15;
    ext(ctx, t, { cam: camLerp(k, ME(R1[0], R1[2], 3.2, -0.25, 0.9), ME(R1[0], R1[2], 2.9, -0.32, 0.95)), at: head(R1, 1.25), fov: 38, blur: 8, shadowAt: [R1[0], R1[2]], shadowR: 16,
      fgFrom: ME(R1[0], R1[2], 3.2, -0.25, 0.9), fgRel: [['barrel', 2.1, -1.22, 2]], sand: 0.7 },
    [{ n: 'rival', at: R1, P: { turn: -0.2, expr: laugh ? 'laugh' : 'smirk', mouth: laugh ? 0.5 + 0.3 * Math.abs(Math.sin(t * 16)) : talk(t, 25.35, 27.2), pick: toothpick(t) * 1.2,
      armL: [-0.05, 0.42, 1, -0.1], armR: laugh ? [0.3, -0.1, 1] : [0.38, 0.1 + Math.sin(t * 4) * 0.05, 1], bob: laugh ? Math.abs(Math.sin(t * 16)) * 0.03 : 0 } }]);
  }],
  // C07 the youngest engineer: calm, arms crossed, by her crates (the first ad break plays over this shot)
  [27.57, 31.29, (ctx, t, l, d) => {
    const k = ease(l / d);
    ext(ctx, t, { cam: camLerp(k, ME(E1[0], E1[2], 3.8, 0.3, 1.0), ME(E1[0], E1[2], 3.3, -0.12, 1.05)), at: head(E1, lerp(1.3, 0.9, adRoom())), fov: 38, blur: 8, shadowAt: [E1[0], E1[2]], shadowR: 16,
      fgRel: [['crate', 2.4, -1.85, 0.3], ['barrel', 2.0, 1.3]], sand: 0.7 },
    [{ n: 'engineer', at: E1, P: { turn: lerp(0.1, -0.15, k), expr: 'smile', eyes: 'closed', brow: 0.1, armL: [0.42, 0.3, 1, -0.05], armR: [-0.42, 0.22, 1, 0.05] } }]);
  }],
  // C08 the old boss goes purple (site office)
  [31.29, 35.59, (ctx, t, l, d) => {
    const k = ease(l / d), pk = clamp((t - 32.45) / 0.8), shouting = t > 33.35;
    const face = M.mix('#FFFFFF', '#8E4FC9', pk), shade = M.mix('#E3E6EA', '#6C34A8', pk), must = M.mix('#E4E6EA', '#6A5A78', pk);
    const B = [-0.15, 0, -0.8];
    const cam = inner(ctx, t, { cam: camLerp(k, [0.5, 1.05, 2.0], [0.35, 1.0, 1.6]), at: [0.3, 1.1, -1.0], fov: 50, board: (c, w, h) => I.raceChart(c, w, h, 1, 0) }, [
      { n: 'engineer', at: [0.95, 0, -1.95], P: { turn: -0.5, expr: 'smirk', eyes: 'half', armL: [-0.1, 0.6, 1], armR: [0.1, 0.6, 1] } },
      { n: 'oldboss', at: B, P: { turn: 0.35, face, faceShade: shade, mustache: must, brow: lerp(-0.4, -1, pk), expr: shouting ? 'shout' : 'frown', mouth: talk(t, 33.35, 35.4),
        armR: shouting ? [0.36, -0.55 + Math.sin(t * 14) * 0.08, 1] : [0.2, 0.5, 1], armL: [-0.25, 0.4, 1], bob: shouting ? Math.abs(Math.sin(t * 7)) * 0.02 : 0 } },
    ], 1.2);
    const p = proj(cam, ...B);
    steam(ctx, p.x, headY('oldboss', p.s, p.y) - 0.28 * p.s, p.s, t, clamp((t - 33.2) / 0.4));
  }],
  // C09 month 5: calendar, the race chart, the purple boss
  [35.59, 36.75, (ctx, t) => {
    inner(ctx, t, { cam: [0, 1.5, 2.6], at: [0, 1.4, -2.6], fov: 58, board: (c, w, h) => I.raceChart(c, w, h, 1, 0) }, [], 8);
    I.calendar(ctx, t, 35.8, 'МЕСЯЦ 5', 'МЕСЯЦ 4', W / 2, 860);
  }],
  [36.75, 39.45, (ctx, t, l, d) => {
    const k = ease(l / d);
    inner(ctx, t, { cam: camLerp(k, [-0.9, 1.55, 0.6], [-1.0, 1.55, 0.2]), at: [-1.25, 1.55, -2.6], fov: 48, board: (c, w, h) => I.raceChart(c, w, h, clamp((t - 36.75) / 0.6), prog(t, 37.3, 38.7)) });
  }],
  [39.45, 41.45, (ctx, t, l, d) => {
    const stomp = Math.abs(Math.sin((t - 39.45) * 5.2)), B = [0.0, 0, -0.7];
    ctx.save(); shakeCtx(ctx, t, 39.45, 18); shakeCtx(ctx, t, 40.05, 14);
    const cam = inner(ctx, t, { cam: camLerp(ease(l / d), [0.15, 0.7, 1.75], [0.05, 0.72, 1.45]), at: [0, 1.2, -0.7], fov: 54, board: (c, w, h) => I.raceChart(c, w, h, 1, 1) }, [
      { n: 'oldboss', at: B, P: { face: '#8E4FC9', faceShade: '#6C34A8', mustache: '#6A5A78', brow: -1, expr: 'shout', mouth: talk(t, 39.55, 41.3), bob: stomp * 0.05,
        armL: [-0.36, -0.6 + stomp * 0.1, 1], armR: [0.36, -0.6 + (1 - stomp) * 0.1, 1], stance: 0.05 } }], 1.5);
    const p = proj(cam, ...B);
    steam(ctx, p.x, headY('oldboss', p.s, p.y) - 0.28 * p.s, p.s, t, 1);
    ctx.restore();
  }],
  // C10 the papers draw cartoons: the bearded foreman shoves one at the camera
  [41.45, 43.8, (ctx, t, l, d) => {
    const k = ease(l / d), F = [E1[0] - 0.6, 0, E1[2] + 0.6];
    ext(ctx, t, { cam: camLerp(k, ME(F[0], F[2], 3.3, -0.35, 1.05), ME(F[0], F[2], 3.0, -0.22, 1.05)), at: head(F, 1.3), fov: 38, blur: 8, shadowAt: [F[0], F[2]], shadowR: 16,
      fgFrom: ME(F[0], F[2], 3.3, -0.35, 1.05), fgRel: [['barrel', 2.0, -1.08, 1]], sand: 0.6 },
    [{ n: 'bearded', at: F, P: { turn: 0.35, brow: -0.7, expr: 'frown', armR: [0.36, -0.3, 1, 0.1, newspaperProp], armL: [-0.15, 0.55, 1] } }]);
    I.newspaper(ctx, t, 41.55, W / 2 + 190, 560, 0.56);
  }],
  // the foremen corner the kid by her crates
  [43.8, 46.19, (ctx, t, l, d) => {
    const k = ease(l / d), m1 = talk(t, 44.65, 45.3), m2 = talk(t, 45.1, 46.1);
    ext(ctx, t, { cam: camLerp(k, [11.05, 1.3, -31.2], [11.0, 1.25, -31.8]), at: [11.0, 1.25, -38.0], fov: 46, blur: 3, shadowAt: [11, -39], shadowR: 16,
      fgFrom: [11.05, 1.3, -31.2], fgRel: [['barrel', 2.1, -1.45]], sand: 0.6 },
    [{ n: 'engineer', at: E1, P: { turn: 0, expr: 'line', eyes: 'half', armL: [-0.1, 0.6, 1], armR: [0.1, 0.6, 1] } },
     { n: 'bearded', at: [10.2, 0, -36.4], P: { turn: 0.45, brow: -0.8, expr: 'frown', mouth: m1, armR: [0.42, -0.25, 1, 0.1, newspaperProp], armL: [-0.15, 0.55, 1], lean: 0.05 } },
     { n: 'yellowhat', at: [11.85, 0, -36.3], P: { turn: -0.45, brow: -0.8, expr: 'frown', mouth: m2, armL: [-0.4, -0.05, 1], armR: [0.15, 0.5, 1], lean: -0.05 } }]);
  }],
  // C11 a handful of sand by the pipe (the second ad break plays over this shot)
  [46.19, 50.93, (ctx, t, l, d) => {
    const k = ease(l / d);
    const cam = ext(ctx, t, { cam: camLerp(k, ME(E2[0], E2[2], 3.4, 0.35, 0.95), ME(E2[0], E2[2], 3.0, -0.2, 1.0)), at: head(E2, lerp(1.3, 0.9, adRoom())), fov: 38, blur: 8, tod: todMix(DAY, SUNSET, 0.35), shadowAt: [E2[0], E2[2]], shadowR: 16,
      fgRel: [['barrel', 2.0, -1.35, 2]], sand: 1.0 },
    [{ n: 'engineer', at: E2, P: { turn: -0.2, expr: 'calm', eyes: 'closed', brow: 0.15, mouth: talk(t, 48.3, 50.6, 0.8), armR: [0.28, -0.42, 1, 0.1], armL: [-0.1, 0.55, 1], headTilt: -0.03 } }]);
    const p = proj(cam, ...E2);
    const [hx, hy] = handPos('engineer', { x: p.x, y: p.y, s: p.s }, 1, [0.28, -0.42]);
    I.sandStream(ctx, FT, hx + 6, hy + 25, p.s, clamp((t - 46.6) / 0.3));
  }],
  // C12 month 7: the rival finishes first
  [50.93, 52.1, (ctx, t) => {
    ext(ctx, t, { cam: ME(R1[0], R1[2], 4.5, -0.2, 1.4), at: head(R1, 1.3), fov: 46, blur: 8, sand: 0.4 });
    I.calendar(ctx, t, 51.12, 'МЕСЯЦ 7', 'МЕСЯЦ 6', W / 2, 860);
  }],
  [52.1, 55.21, (ctx, t, l, d) => {
    const k = ease(l / d), cut = clamp((t - 52.62) / 0.12), after = t > 52.75, gv = clamp((t - 53.9) / 0.9) * 0.78;
    const cheer = (i) => ({ seed: i + 3, turn: i ? -0.3 : 0.3, expr: after ? 'smile' : 'calm', eyes: after ? 'happy' : 'open', armL: after ? [-0.38, -0.7 + Math.sin(t * 9 + i) * 0.08, 1] : [-0.2, 0.55, 1], armR: after ? [0.38, -0.7 + Math.cos(t * 9 + i) * 0.08, 1] : [0.2, 0.55, 1], bob: after ? Math.abs(Math.sin(t * 8 + i)) * 0.06 : 0 });
    ext(ctx, t, { cam: camLerp(k, ME(R1[0] - 0.35, R1[2], 3.5, -0.08, 0.95), ME(R1[0] - 0.35, R1[2], 3.2, -0.04, 1.0)), at: head([R1[0] - 0.3, 0, R1[2]], 1.25), fov: 38, blur: 2.5, gauge: 0.08 + gv, shadowAt: [R1[0], R1[2]], shadowR: 16, sand: 0.6,
      bg: [{ n: 'crew', at: [8.0, 0, 5.6], P: cheer(0) }, { n: 'crew', at: [10.6, 0, 5.3], P: cheer(1) }] },
    [{ n: 'rival', at: R1, P: { turn: 0.05, expr: after ? 'laugh' : 'grin', mouth: after ? 0.4 + 0.3 * Math.abs(Math.sin(t * 14)) : 0, pick: toothpick(t) * 1.2,
      armR: [0.45, lerp(-0.25, 0.05, cut), 1, 0.1, scissorsProp(cut)], armL: after ? [-0.4, -0.55, 1] : [-0.2, 0.5, 1] } }]);
    if (!after) { ctx.fillStyle = '#E03A2A'; ctx.fillRect(0, 1480, W, 46); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 1484, W, 8); }
    else for (const s of [-1, 1]) {
      const a = E.outBack(clamp((t - 52.75) / 0.6), 1.6) * 1.05;
      ctx.save(); ctx.translate(s < 0 ? 0 : W, 1480); ctx.rotate(s < 0 ? a : -a);
      ctx.fillStyle = '#E03A2A'; ctx.fillRect(s < 0 ? 0 : -W / 2, 0, W / 2, 46); ctx.restore();
    }
    I.confetti(ctx, t, 52.7, 140);
    I.gauge(ctx, t, 53.75, gv, 840, 540, 130, 'НЕФТЬ');
  }],
  // C13 +50 at noon, frost at midnight (time-lapse: shadows swing, the sky goes dark)
  [55.21, 58.97, (ctx, t, l, d) => {
    const n = prog(t, 57.45, 58.1), tod = n < 0.5 ? todMix(NOON, SUNSET, n * 2) : todMix(SUNSET, NIGHT, n * 2 - 1);
    tod.sunDir = n < 0.5 ? [lerp(0.12, -0.8, n * 2), lerp(0.95, 0.15, n * 2), -0.4] : [-0.4, 0.55, -0.7];
    const hot = t < 57.7, cold = t > 58.0, RP = [R1[0] + 0.3, 0, R1[2]];
    const cam = ext(ctx, t, { cam: camLerp(ease(l / d), ME(R1[0], R1[2], 3.5, -0.3, 1.0), ME(R1[0], R1[2], 3.2, -0.38, 1.0)), at: head([R1[0] - 0.05, 0, R1[2]], 1.25), fov: 38, blur: 7, tod, shadowAt: [R1[0], R1[2]], shadowR: 16, sand: n < 0.5 ? 0.6 : 0.2, work: n < 0.5 },
    [{ n: 'rival', at: RP, P: { turn: -0.2, expr: hot ? 'teeth' : 'frown', pick: toothpick(t) * 0.6, face: cold ? '#DCEBFF' : '#FFFFFF', faceShade: cold ? '#B8CDEB' : '#E3E6EA',
      armL: cold ? [0.3, 0.2, 1] : [-0.3, -0.2, 1], armR: cold ? [-0.3, 0.25, 1] : [0.2, 0.55, 1], squash: cold ? 0.02 : 0, bob: cold ? Math.abs(M.noise1(t * 30, 4)) * 0.01 : 0 } }]);
    const v = t < 57.7 ? lerp(24, 50, E.outCubic(prog(t, 56.0, 56.9))) : lerp(50, -5, E.outCubic(prog(t, 57.72, 58.2)));
    I.thermometer(ctx, t, 55.3, v, 200, 1020, 0.9);
    const p = proj(cam, ...RP), hy = headY('rival', p.s, p.y);
    I.sweat(ctx, t, p.x, hy - 0.42 * p.s, p.s, hot ? clamp((t - 56.3) / 0.3) : 0);
    I.shiver(ctx, t, p.x, hy + 0.16 * p.s, p.s, cold ? 1 : 0);
  }],
  // C14 steel grows in heat, shrinks in cold, but the anchors hold it
  [58.97, 63.11, (ctx, t, l, d) => {
    const heat = prog(t, 59.4, 60.2) * (1 - prog(t, 60.4, 60.7)), cold = prog(t, 60.5, 61.0) * (1 - prog(t, 61.5, 61.7));
    const trap = prog(t, 61.6, 62.0);
    const bow = heat * 0.9 + trap * 0.45 * Math.sin((t - 61.6) * 9) * (1 - prog(t, 62.6, 63.1));
    const tod = cold > 0.3 ? todMix(DAY, NIGHT, cold * 0.8) : DAY;
    const cam = ext(ctx, t, { cam: camLerp(ease(l / d), [-14, 10, 16], [-11, 9, 14.5]), at: [36, 0.5, -1], fov: 46, tod, bow, tight: cold * 0.7, anchors: true, orangeHead: 1e5, truck: false, shadowAt: [36, 0], shadowR: 35, sand: 0.3, crews: false });
    const a = proj(cam, 12, 1.0, 0), b = proj(cam, 60, 1.0, 0), m = proj(cam, 36, 1.0, 0);
    const up = 150, toward = (p, q, f) => [lerp(p.x, q.x, f), lerp(p.y, q.y, f) - up];
    if (heat > 0) { ctx.globalAlpha = heat; const [m1x, m1y] = toward(m, a, 0.08), [a1x, a1y] = toward(m, a, 0.85), [m2x, m2y] = toward(m, b, 0.08), [b1x, b1y] = toward(m, b, 0.8);
      I.redArrow(ctx, heat, m1x, m1y, a1x, a1y, 70); I.redArrow(ctx, heat, m2x, m2y, b1x, b1y, 55); ctx.globalAlpha = 1; }
    if (cold > 0) {
      ctx.save(); ctx.globalAlpha = cold; ctx.filter = 'hue-rotate(210deg) saturate(1.4)';
      const [a1x, a1y] = toward(a, m, 0.1), [m1x, m1y] = toward(a, m, 0.85), [b1x, b1y] = toward(b, m, 0.1), [m2x, m2y] = toward(b, m, 0.85);
      I.redArrow(ctx, cold, a1x, a1y, m1x, m1y, 70); I.redArrow(ctx, cold, b1x, b1y, m2x, m2y, 55); ctx.restore();
    }
    I.sunMoon(ctx, 160, 420, 70, true, I.sp(t, 59.45, M.SPRING.bouncy) * (1 - prog(t, 60.35, 60.5)));
    I.sunMoon(ctx, 160, 420, 70, false, I.sp(t, 60.5, M.SPRING.bouncy) * (1 - prog(t, 61.5, 61.6)));
    for (const p of [a, b]) {
      const kk = I.sp(t, 61.6, M.SPRING.bouncy) * (1 + 0.08 * Math.sin(t * 14));
      if (kk <= 0) continue;
      const ls = clamp(p.s / 110, 0.55, 1.3); ctx.save(); ctx.translate(p.x, p.y - 260 * ls); ctx.scale(kk * ls, kk * ls);
      ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fillStyle = '#E03A2A'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, -8, 18, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-26, -8, 52, 38);
      ctx.restore();
    }
  }],
  // C15 by day it bows, by night it's a cable... and before dawn: BANG
  [63.11, 64.95, (ctx, t, l, d) => {
    const bow = lerp(0.8, 4.2, E.outCubic(clamp((t - 63.2) / 1.2)));
    ext(ctx, t, { cam: camLerp(ease(l / d), [-12, 5, 11], [-9, 4.4, 9.5]), at: [40, 1.0, -3], fov: 40, tod: NOON, truck: false, bow, anchors: true, shadowAt: [0, 0], shadowR: 60, sand: 0.5 });
    I.sunMoon(ctx, 160, 420, 70, true, I.sp(t, 63.25, M.SPRING.bouncy));
  }],
  [64.95, 66.85, (ctx, t, l, d) => {
    ext(ctx, t, { cam: camLerp(ease(l / d), [-22, 3.4, 12], [-18, 3.0, 10]), at: [40, 0.9, 0], fov: 44, tod: NIGHT, tight: 1, anchors: true, truck: false, shadowAt: [0, 0], shadowR: 40, sand: 0.15, work: false, supply: false });
    I.sunMoon(ctx, 160, 420, 70, false, I.sp(t, 65.05, M.SPRING.bouncy));
  }],
  [66.85, 69.17, (ctx, t, l, d) => {
    const tense = clamp((t - 66.85) / 1.65);
    ctx.save(); shakeCtx(ctx, t, 68.5, 34, 0.5);
    if (t < 68.5) ctx.translate(M.noise1(t * 60, 2) * tense * 5, M.noise1(t * 60, 7) * tense * 5);
    const cam = ext(ctx, t, { cam: camLerp(ease(l / d), [29, 1.9, 8.2], [30.5, 1.7, 7.0]), at: [36, 0.95, 0], fov: 42, tod: DAWN, tight: 0.6 + tense * 0.8, bow: t > 68.5 ? 0.6 : 0, burst: t > 68.4 ? 68.45 : undefined, geysers: 1, anchors: true, shadowAt: [36, 0], shadowR: 20, sand: 0.2, work: false, supply: false, crews: false, hand: 0.5 });
    ctx.restore();
    if (t > 67.6 && t < 68.5) {
      const p = proj(cam, 36, 1.0, 0);
      ctx.strokeStyle = '#141414'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const a = -2.2 + i * 0.5 + Math.sin(t * 30) * 0.05, r0 = 120, r1 = 170; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); ctx.stroke(); }
    }
    const fl = prog(t, 68.5, 68.62);
    if (fl > 0 && fl < 1) { ctx.fillStyle = `rgba(255,248,230,${1 - fl})`; ctx.fillRect(0, 0, W, H); }
  }],
  // C16 dozens of seams pop; his crew runs; oil rains on the victory speech
  [69.17, 71.2, (ctx, t, l, d) => {
    const run = [0, 1, 2].map((i) => ({ n: 'crew', at: [6 - (t - 69.17) * 4.5 - i * 2.2, 0, 8.5 + i * 0.9], P: { seed: i, turn: 0.6, step: t * 16 + i, expr: 'shock', eyes: 'wide', armL: [-0.45, -0.6, 1], armR: [0.45, -0.6, 1] } }));
    ext(ctx, t, { cam: camLerp(ease(l / d), [-74, 13, 44], [-66, 12, 40]), at: [10, 4, -5], fov: 46, tod: todMix(DAWN, DAY, 0.3), burst: 68.45, bow: 0.6, anchors: true, shadowAt: [-20, 0], shadowR: 60, sand: 0.2, work: false, crews: false }, run);
  }],
  [71.2, 74.19, (ctx, t, l, d) => {
    const oil = clamp((t - 72.45) / 0.5), P0 = [-6.0, 0, 9.6];
    const cam = ext(ctx, t, { cam: camLerp(ease(l / d), [-5.6, 1.45, 14.4], [-5.85, 1.4, 13.8]), at: head(P0, 1.3), fov: 44, tod: todMix(DAWN, DAY, 0.4), burst: 68.45, bow: 0.6, blur: 3, shadowAt: [0, 4], shadowR: 30, sand: 0.2, work: false, crews: false },
      [{ n: 'rival', at: P0, P: { turn: 0, expr: oil > 0.3 ? 'shock' : 'grin', mouth: oil > 0.3 ? 0.4 : talk(t, 71.3, 72.4), pick: toothpick(t), noPick: oil > 0.6, oil, glint: 'rgba(255,214,160,0.95)',
        armL: [-0.28, -0.1, 1, -0.1, cardProp], armR: oil > 0.3 ? [0.35, -0.5, 1] : [0.3, 0.1, 1] } }]);
    // the podium stands just in front of him: 0.82 m tall, its face 0.3 m nearer the lens
    const pt = proj(cam, P0[0], 0.82, P0[2] + 0.3), pb = proj(cam, P0[0], 0, P0[2] + 0.3), ks = (pb.y - pt.y) / 420;
    ctx.save(); ctx.translate(pt.x, pt.y); ctx.scale(ks, ks);
    ctx.beginPath(); ctx.moveTo(-260, 0); ctx.lineTo(260, 0); ctx.lineTo(220, 380); ctx.lineTo(-220, 380); ctx.closePath(); ctx.fillStyle = '#F2672A'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#141414'; ctx.stroke();
    ctx.fillStyle = '#C85A12'; ctx.fillRect(-260, 0, 520, 40); ctx.strokeRect(-260, 0, 520, 40);
    ctx.fillStyle = '#fff'; ctx.font = `900 64px ${I.DISPLAY}`; ctx.textAlign = 'center'; ctx.fillText('SHARPEDGE', 0, 150);
    ctx.font = `900 44px ${I.DISPLAY}`; ctx.fillText('ПОБЕДА!', 0, 220);
    if (oil > 0) { ctx.fillStyle = 'rgba(26,18,13,0.9)'; for (let i = 0; i < 9; i++) { const x = -230 + i * 56, h = oil * (60 + M.hash01(i, 91) * 220); ctx.beginPath(); ctx.roundRect(x, -10, 34, h, 17); ctx.fill(); } }
    ctx.restore();
    if (t > 72.2) for (let i = 0; i < 70; i++) {
      const ph = ((t * 1.6 + M.hash01(i, 81)) % 1), x = M.hash01(i, 82) * W, y = -100 + ph * (H + 200);
      ctx.fillStyle = '#1A120D'; ctx.beginPath(); ctx.ellipse(x, y, 9, 22, 0, 0, Math.PI * 2); ctx.fill();
    }
  }],
  // C17 the engineer's loops just breathe: open by day, close by night
  [74.19, 79.75, (ctx, t, l, d) => {
    const k = ease(l / d), day = t < 78.55;
    const breath = t < 77.2 ? Math.sin((t - 74.19) * 2.1) * 0.5 : t < 78.6 ? lerp(Math.sin((77.2 - 74.19) * 2.1) * 0.5, 1, E.outBack(prog(t, 77.25, 77.9), 1.3)) : lerp(1, -1, E.outBack(prog(t, 78.65, 79.3), 1.3));
    ext(ctx, t, { cam: camLerp(k, [-40, 24, 2], [-30, 22, -2]), at: camLerp(k, [10, 0, -54], [18, 0, -54]), fov: 40, tod: day ? DAY : NIGHT, breath, shadowAt: [0, -52], shadowR: 50, sand: 0.2, hand: 2, work: day, supply: day });
    I.sunMoon(ctx, 160, 420, 70, true, I.sp(t, 77.3, M.SPRING.bouncy) * (t < 78.6 ? 1 : 0));
    I.sunMoon(ctx, 160, 420, 70, false, I.sp(t, 78.68, M.SPRING.bouncy));
  }],
  // C18 thirty days, not a drop: her teal board flips to 30
  [79.75, 81.7, (ctx, t, l, d) => {
    const cam = ext(ctx, t, { cam: camLerp(ease(l / d), [14.5, 1.6, -33.4], [14.8, 1.7, -34.3]), at: [16.3, 1.85, -40.8], fov: 40, blur: 0.8, tod: todMix(DAY, SUNSET, 0.6), shadowAt: [16, -40], shadowR: 14, sand: 0.5,
      boardT: { day: [29, 30, 79.95], leaks: '00', color: '#1C8C86', ink: '#FFFFFF' } },
    [{ n: 'engineer', at: [15.05, 0, -37.6], P: { turn: 0.45, expr: 'smile', eyes: 'half', armL: [0.42, 0.3, 1, -0.05], armR: [-0.42, 0.22, 1, 0.05] } }]);
    const kc = I.sp(t, 81.1, M.SPRING.bouncy);
    if (kc > 0) {
      const p = proj(cam, 16.6 + Math.cos(-0.25) * 0.7, 2.6, -40.8 - Math.sin(-0.25) * 0.7);
      ctx.save(); ctx.translate(p.x, p.y); ctx.scale(kc * 1.2, kc * 1.2);
      ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.fillStyle = '#2DBE60'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-30, 2); ctx.lineTo(-8, 26); ctx.lineTo(34, -24); ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
    }
  }],
  // the crew dances on the pipe; the old boss quietly tears up the cartoon; the kid just smiles
  [81.7, 84.5, (ctx, t, l, d) => {
    const k = ease(l / d), torn = t > 83.2;
    ext(ctx, t, { cam: camLerp(k, [12.4, 1.2, -33.9], [12.2, 1.15, -34.6]), at: [12.3, 1.9, -46], fov: 50, blur: 3, tod: todMix(DAY, SUNSET, 0.6), shadowAt: [12, -42], shadowR: 15, sand: 0.4, crews: false, fgFrom: [12.4, 1.2, -33.9], fgRel: [['barrel', 2.0, -1.4]],
      bg: crewOnPipe() },
    [{ n: 'oldboss', at: [11.85, 0, -37.3], P: { turn: 0.3, expr: torn ? 'smile' : 'calm', eyes: torn ? 'happy' : 'half', brow: 0.3, armL: torn ? [-0.45, 0.05, 1, 0, halfPaper(-1)] : [-0.12, 0.1, 1, 0, newspaperProp], armR: torn ? [0.45, 0.05, 1, 0, halfPaper(1)] : [0.12, 0.1, 1] } },
     { n: 'engineer', at: [12.75, 0, -37.6], P: { turn: -0.25, expr: 'smile', eyes: 'half', brow: 0.1, armL: [0.42, 0.3, 1, -0.05], armR: [-0.42, 0.22, 1, 0.05] } }]);
    I.confetti(ctx, t, 81.75, 120);
  }],
  [84.5, 88.0, (ctx, t, l) => {
    const k = E.inOutCubic(clamp(l / 3.0));
    ext(ctx, t, { cam: camLerp(k, [13, 4.0, -30], [-46, 76, 36]), at: camLerp(k, [12, 1.6, -46], [24, 0, -62]), fov: lerp(46, 52, k), tod: todMix(DAY, SUNSET, lerp(0.6, 0.8, k)), shadowAt: [10, -46], shadowR: lerp(25, 90, k), sand: 0, hand: 2,
      bg: crewOnPipe() });
    I.title(ctx, t, 85.09, 'ГИГАНТСКИЙ ПИТОН', 460);
  }],
];

M.film({
  fonts: [M.font(100, 900, 'Display'), M.font(40, 700, 'UI')],
  hits: HITS,
  samples: 1,
  async init() {
    await Promise.all([document.fonts.load(`900 40px Display`, 'ЁЙЦУКЕН ПРЯМАЯ'), document.fonts.load(`700 40px UI`, 'ЁЙЦУКЕН РЕКЛАМА')]);
    [TL, ENV] = await Promise.all([fetch('timeline.json').then((r) => r.json()), fetch('vo_env.json').then((r) => r.json())]);
    await G.initGL({ exposure: 1.0 });
    WD = WS.worldSet(); OF = officeSet(); LIFE = addLife(WD);
    BGC = document.createElement('canvas'); BGC.width = W; BGC.height = H; BGX = BGC.getContext('2d');
    window.BREAKS = BREAKS;
  },
  draw(ctx, u, T) {
    FT = T; VT = voT(T); BRK = inBreak(T);
    const t = picT(T);
    M.fill(ctx, '#000');
    const shot = SHOTS.find((s) => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
    shot[2](ctx, t, t - shot[0], shot[1] - shot[0]);
    if (t < 85.0 && !window.NOSUBS) I.subtitles(ctx, BRK ? VT - 0.06 : VT, TL.words, t >= 81.7 && t < 84.5 ? 1740 : 1365);
  },
  post(ctx) {
    // warm grade + soft vignette (after the blur accumulation so it never smears)
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,196,120,0.14)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,10,0,0.3)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
});
