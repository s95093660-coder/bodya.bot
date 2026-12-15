// Семечко императора: 9:16 cartoon short, exactly 60 s. A pure function of time: window.seek(T) paints T.
// The plan is productions/emperor-seeds-60s/README.md (§9 storyboard, §12.4 EDL: 52 shots, 1800 frames).
// Look: flat 2-D characters (sets/chars.js) standing IN toon-shaded, ink-edged 3-D sets (sets/*.js),
// projected from world positions every frame; soft depth of field on the set; 2-D inserts for the
// graphic beats (seed macro, calendar, cross-section ...). One word of narration on screen at a time.
import * as M from './lib/motion.js';
import * as G from './lib/gl.js';
import * as K from './sets/kit.js';
import { hallSet, HALL } from './sets/hall.js';
import { palaceSet, PAL } from './sets/palace.js';
import { villageSet, VIL } from './sets/village.js';
import { roomSet, ROOM } from './sets/room.js';
import * as I from './sets/inserts.js';
import { drawChar, porcelainPot, richPot, clayPot, flowerPot, seed, sparkle, KID_ROBES, FLOWER_COLS, HEIGHT } from './sets/chars.js';
const { W, H, E, prog, lerp, clamp } = M;
const { THREE } = G;
const TAU = Math.PI * 2;

let HL, PL, VL, RM, BGC, BGX, VO, WORDS;
let FT = 0;   // film time of the frame being drawn (ambient motion runs on it)

// ---------------------------------------------------------------- hits (seconds -> beats at 120 bpm)
const hit = (t, label, sfx, o = {}) => [t * 2, label, sfx, o];
const HITS = [];

// ---------------------------------------------------------------- clocks (two RubUP ad breaks)
// The story (VO, shots, hits) runs on a 60 s story clock. Two ad breaks of BREAK s (the client's
// RubUP banner, overlaid after the render at rows 746-1313) pause the narration after two punchlines:
// «…в истории.» (28.18) and «…ценники.» (44.18). The picture keeps living through them: the story
// window w0..w1 around each pause plays slower (picT), subtitles follow the voice (voT), ambient motion
// (blinks, walk cycles, handheld camera) runs on film time FT.
const BREAK = 6.1;
const INS = [{ a: 28.18, w0: 27.4, w1: 28.45 }, { a: 44.18, w0: 43.5, w1: 44.6 }];
const BREAKS = INS.map((b, i) => b.a + i * BREAK);   // film times the banners start: 28.18, 50.28
const inBreak = (T) => BREAKS.some((s) => T >= s && T < s + BREAK);
function voT(T) { let off = 0; for (const b of INS) { const s = b.a + off; if (T < s) return T - off; if (T < s + BREAK) return b.a; off += BREAK; } return T - off; }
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
function filmT(s) {   // story time -> film time (for the hit list)
  let off = 0;
  for (const b of INS) {
    if (s < b.w0) return s + off;
    if (s < b.w1) return b.w0 + off + ((s - b.w0) * (b.w1 - b.w0 + BREAK)) / (b.w1 - b.w0);
    off += BREAK;
  }
  return s + off;
}

// ---------------------------------------------------------------- helpers
const ease = E.inOutCubic;
const camLerp = (k, a, b) => a.map((v, i) => lerp(v, b[i], k));
const blink = (t, seed = 1) => { const per = 2.9 + (seed % 7) * 0.31, ph = (t + seed * 1.7) % per; return ph < 0.1 ? 1 : 0; };
const HEAD = 0.5;   // head diameter in metres
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
function proj(cam, x, y, z) {
  _v.set(x, y, z).project(cam);
  const d = Math.max(0.05, _w.set(x, y, z).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3())));
  const sz = (HEAD * H) / (2 * d * Math.tan((cam.fov * Math.PI) / 360));
  return { x: ((_v.x + 1) / 2) * W, y: ((1 - _v.y) / 2) * H, s: sz, z: _v.z, d };
}
function shakeCtx(ctx, t, t0, amp, decay = 0.3) {
  if (t < t0) return;
  const a = amp * Math.exp(-(t - t0) / decay);
  ctx.translate(a * M.noise1(t * 40, 3), a * M.noise1(t * 40, 9));
}
const hand = (a = 1) => [M.noise1(FT * 0.35, 11) * 0.05 * a, M.noise1(FT * 0.31, 12) * 0.035 * a, M.noise1(FT * 0.33, 13) * 0.04 * a];
function idle(P, seed) {
  return { t: FT, blink: P.expr === 'dot' || !P.expr ? blink(FT, seed) : 0, ...P, bob: (P.bob || 0) + (P.walk == null ? (Math.sin(FT * 2.4 + seed) * 0.5 + 0.5) * 0.015 : 0) };
}
function blit(ctx, src, blur = 0, alpha = 1) { ctx.save(); if (blur > 0.3) ctx.filter = `blur(${blur.toFixed(2)}px)`; ctx.globalAlpha = alpha; ctx.drawImage(src, 0, 0); ctx.restore(); }

// one drawable thing at a projected point: a character, a pot, a held flower
function thing(c, a, x, y, s) {
  const P = idle({ ...a.P, x, y, s }, a.seed ?? 1);
  switch (a.n) {
    case 'porcelain': porcelainPot(c, x, y, s * (a.P?.k ?? 1.1), a.P); break;
    case 'rich': richPot(c, x, y, s * (a.P?.k ?? 1.2), a.P); break;
    case 'clay': clayPot(c, x, y, s * (a.P?.k ?? 0.9), a.P?.col); break;
    case 'flower': flowerPot(c, x, y, s * (a.P?.k ?? 0.8), { t: FT, ...a.P }); break;
    case 'kidf': {   // a contestant holding a potted flower in front of the chest
      const sd = a.P.side ?? (a.seed % 2 ? 1 : -1), lift = a.P.lift ?? 0;
      drawChar(c, 'kid', { ...P, armL: sd < 0 ? [-0.2, 0.22 - lift] : [0.12, 0.3], armR: sd > 0 ? [0.2, 0.22 - lift] : [-0.12, 0.3] });
      flowerPot(c, x + sd * 0.5 * s, y - (0.62 + lift) * s, s * 0.46, { t: FT, kind: a.P.kind, col: a.P.col, wilt: a.P.wilt, tag: a.P.tag, potCol: a.P.potCol, stem: 2.0, lean: sd * 0.5, bloom: a.P.bloom ?? 1.35, glow: a.P.glow });
      break;
    }
    default: drawChar(c, a.n, P);
  }
}
// actors = [{ n, at:[x,y,z], P, seed }]: projected, sorted far to near, drawn
const RAY = new THREE.Raycaster(), RV = new THREE.Vector3();
function hidden(cam, a, occl) {   // an actor whose head is behind set geometry (2-D actors have no depth)
  RV.set(a.at[0], (a.at[1] ?? 0) + 0.9 * (a.k || 1), a.at[2]).sub(cam.position);
  const d = RV.length(); RAY.set(cam.position, RV.normalize()); RAY.far = d - 0.3; RAY.camera = cam;
  return RAY.intersectObjects(occl, false).length > 0;
}
function actors(c, cam, list, occl) {
  const L = list.map((a) => ({ a, p: proj(cam, a.at[0], a.at[1] ?? 0, a.at[2]) })).filter((e) => e.p.z < 1 && e.p.d > 0.1 && e.p.s > 1.5 && e.p.x > -800 && e.p.x < W + 800 && !(occl && hidden(cam, e.a, occl))).sort((x, y) => y.p.d - x.p.d);
  for (const { a, p } of L) thing(c, a, p.x, p.y, p.s * (a.k || 1));
  return L;
}
// one 3-D frame: set (+ background actors) blurred by o.blur, then focus actors, then o.after
function stage(ctx, set, t, o, list = []) {
  const h = hand(o.hand ?? 1);
  const v = { ...o, cam: o.cam.map((x, i) => x + h[i]), at: o.at.map((x, i) => x + h[i] * 0.4) };
  set.update(t, 2 * t, v);
  G.R.setClearColor(0x000000, 0); G.R.render(set.scene, set.camera);
  const cam = set.camera;
  if (o.blur > 0.3 || o.bg) {
    BGX.setTransform(1, 0, 0, 1, 0, 0); BGX.clearRect(0, 0, W, H); BGX.drawImage(G.R.domElement, 0, 0);
    if (o.bg) actors(BGX, cam, o.bg, o.occl);
    blit(ctx, BGC, o.blur || 0);
  } else ctx.drawImage(G.R.domElement, 0, 0);
  actors(ctx, cam, list, o.occl);
  if (o.after) o.after(ctx, cam);
  return cam;
}

// ---------------------------------------------------------------- the crowd in the hall
// kids line both sides of the carpet holding flowers, facing in; seeded, so every frame agrees
const KIDS = [];
for (let i = 0; i < 64; i++) {
  const side = i % 2 ? 1 : -1, row = Math.floor(i / 2) % 2, z = 7.5 - Math.floor(i / 4) * 1.55 - row * 0.6;
  KIDS.push({ i, side, at: [side * (2.15 + row * 0.95 + M.hash01(i, 2) * 0.2), 0, z], robe: KID_ROBES[i % 8], col: FLOWER_COLS[(i * 5) % 6], kind: ['round', 'peony', 'tulip'][(i * 7) % 3], hair: i % 5 === 2 ? 'twin' : 'bun' });
}
const BOYPOS = [-2.0, 0, -12.2];   // the boy's spot in the hall (screen-left of the carpet, near the dais)
function crowd(o = {}) {
  return KIDS.filter((k) => !(Math.abs(k.at[0] - BOYPOS[0]) < 0.8 && Math.abs(k.at[2] - BOYPOS[2]) < 0.9)).map((k) => ({
    n: 'kidf', at: k.at, seed: k.i,
    P: { side: k.side, robe: k.robe, hair: k.hair, turn: -k.side * 0.6, expr: o.expr ? o.expr(k) : 'grit', col: k.col, kind: k.kind, wilt: o.wilt ? o.wilt(k) : 0, lift: o.lift ? o.lift(k) : 0, glow: o.glow, tag: o.tag && o.tag(k) },
  }));
}

// ---------------------------------------------------------------- captions (one word at a time)
const KEY = new Set(['ЦВЕТОК', 'ТРОН', 'НИЧЕГО', 'ЭТОТ', 'НАСЛЕДНИК', 'ПОДДЕЛКОЙ', 'СВАРИЛ']);
function outlined(c, str, x, y, size, fill = '#fff') {
  c.font = `900 ${size}px Display`; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.lineJoin = 'round'; c.miterLimit = 2; c.lineWidth = size * 0.2; c.strokeStyle = '#111111'; c.strokeText(str, x, y);
  c.fillStyle = fill; c.fillText(str, x, y);
}
function captions(c, t, cut = -1) {   // cut: words that ended before an ad break already played
  let w = null;
  for (let i = 0; i < WORDS.length; i++) {
    const a = WORDS[i], nx = WORDS[i + 1];
    if (a.e <= cut) continue;
    if (t >= a.s - 0.03 && (!nx || t < nx.s - 0.03) && t < a.e + 0.45) { w = a; break; }
  }
  if (!w) return;
  const str = w.w.replace(/[«»,.!?:…—]/g, '').trim().toUpperCase();
  if (!str) return;
  const f = (t - (w.s - 0.03)) * 30;   // frames since the word appeared
  const sc = f < 2 ? lerp(0.85, 1.05, f / 2) : f < 4 ? lerp(1.05, 1, (f - 2) / 2) : 1;
  let size = 92 * (KEY.has(str) ? 1.15 : 1);
  c.font = `900 ${size}px Display`;
  const wd = c.measureText(str).width; if (wd > 940) size *= 940 / wd;
  c.save(); c.translate(W / 2, 1420); c.scale(sc, sc);
  c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 0; c.shadowOffsetY = 4;
  outlined(c, str, 0, 0, size);
  c.restore();
}

// ---------------------------------------------------------------- shots (EDL §12.4; times in seconds)
const F = (n) => n / 30;
const SHOTS = [];
const shot = (f0, f1, fn) => SHOTS.push([F(f0), F(f1 + 1), fn]);
function placeholder(label, col) {
  return (ctx, t, l, d) => { M.fill(ctx, col); ctx.fillStyle = '#fff'; ctx.font = '900 70px Display'; ctx.textAlign = 'center'; ctx.fillText(label, W / 2, H / 2); ctx.font = '700 40px Display'; ctx.fillText(`${t.toFixed(2)}s`, W / 2, H / 2 + 80); };
}

// yaw/pitch camera: direction (sin yaw cos p, sin p, cos yaw cos p)
const look = (pos, yaw, pitch, d = 10) => [pos[0] + Math.sin(yaw) * Math.cos(pitch) * d, pos[1] + Math.sin(pitch) * d, pos[2] + Math.cos(yaw) * Math.cos(pitch) * d];
const keys = (k, ks) => {   // piecewise eased interpolation of arrays: ks = [[k, value], ...]
  if (k <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (k <= ks[i][0]) { const q = ease((k - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])); return Array.isArray(ks[i][1]) ? ks[i][1].map((v, j) => lerp(ks[i - 1][1][j], v, q)) : lerp(ks[i - 1][1], ks[i][1], q); }
  return ks[ks.length - 1][1];
};
const at2 = (cam, p) => proj(cam, p[0], p[1], p[2]);
// draw shot B over shot A with alpha (crossfade): renders A into ctx, B into an offscreen, blends
let XC, XX;
function cross(ctx, k, drawA, drawB) {
  if (k <= 0) return drawA(ctx);
  if (k >= 1) return drawB(ctx);
  drawA(ctx);
  XX.setTransform(1, 0, 0, 1, 0, 0); XX.fillStyle = '#000'; XX.fillRect(0, 0, W, H);
  drawB(XX);
  ctx.save(); ctx.globalAlpha = k; ctx.drawImage(XC, 0, 0); ctx.restore();
}

// ================================================================ C01 the seed and the empty throne
// C01a  macro: one seed on red silk
shot(0, 3, (ctx, t, l, d) => I.seedMacro(ctx, t, l / d));
// C01b  the emperor on the throne raises his arm under 正大光明 (push in)
shot(4, 46, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, HL, t, { cam: camLerp(k, [0, 2.1, -10.2], [0, 2.2, -13.3]), at: [0, 2.15, -20], fov: 42, blur: 1.2 }, [
    { n: 'emperor', at: [0, 1.32, HALL.throneZ + 0.62], seed: 3, P: { sit: true, expr: l > 0.5 ? 'shout' : 'stern', armR: l > 0.38 ? [0.3, -1.0 - 0.06 * Math.sin(FT * 9)] : [0.25, 0.3], armL: [-0.25, 0.32] } },
    { n: 'guard', at: [-3.7, 0.66, -17.4], seed: 4, P: { turn: 0.4 } },
    { n: 'guard', at: [3.7, 0.66, -17.4], seed: 5, P: { turn: -0.4, flip: true } },
  ]);
});
// C01c  the empty 太子 HEIR chair, a cobweb on the dragon column, the sweating guard
shot(47, 71, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, HL, t, { cam: camLerp(k, [1.3, 1.45, -12.6], [1.5, 1.45, -13.3]), at: [3.5, 1.25, -17.3], fov: 40, blur: 1.5,
    after: (c, cam) => {
      const p = at2(cam, [4.6 - 0.45, 3.3, -16.4]);   // the dragon column behind the chair
      I.cobweb(c, p.x, p.y, p.s * 1.7, 0, 0.95); I.spider(c, p.x + p.s * 0.9, p.y + p.s * (1.2 + 0.1 * Math.sin(FT * 3)), p.s * 0.09);
      const q = at2(cam, [3.45, 1.15, -16.8]); I.cobweb(c, q.x - q.s * 0.5, q.y - q.s * 0.2, q.s * 0.8, 0.2, 0.8);
    } }, [
    { n: 'guard', at: [2.35, 0, -15.5], seed: 6, P: { turn: 0.35, expr: 'sad', sweat: 0.5 + 0.5 * Math.sin(FT * 3) } },
  ]);
});

// ================================================================ C02 the queue to the horizon
// the queue: from far out on the hill path, through the gate, across the plaza to the pouch table
const QUEUE = [];
function buildQueue() {
  for (let i = 0; i < 46; i++) QUEUE.push([1.0 + Math.sin(i * 1.3) * 0.12, 0, -15.3 + i * 0.95]);
  PL.pathPts.forEach((p, i) => { if (i < 6) return; QUEUE.push([p[0] + Math.sin(i * 1.7) * 0.4, p[1] - 0.05, p[2]]); });
}
const queueActors = (from = 1, high = false) => QUEUE.slice(from).filter((p) => !(high && p[2] > 15.5 && p[2] < 28.6)).map((p, i) => ({ n: 'kid', at: p, seed: i + 20, k: i > 38 ? 1.6 : 1, P: { robe: KID_ROBES[(i + 3) % 8], hair: i % 4 === 1 ? 'twin' : 'bun', back: true, walk: (i % 3 === 0) ? FT * 9 + i : undefined } }));
// C02a  the gate passage: a red-gold leaf in the foreground, the light at the end, a minister walks
shot(72, 85, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, PL, t, { cam: camLerp(k, [1.1, 1.6, 31.2], [0.7, 1.65, 29.4]), at: [-0.1, 2.2, 10], fov: 64, blur: 0, shadow: 30,
    after: (c, cam) => { const p = at2(cam, [0, 2.6, 15.6]); const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 420); g.addColorStop(0, 'rgba(255,250,225,0.85)'); g.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); } }, [
    { n: 'minister', at: [-0.8, 0, 22.2 + l * 1.6], seed: 8, P: { walk: FT * 7, tablet: true } },
  ]);
});
// C02b  one move: the queue up to the stairs between banners -> up over the hills and the Great Wall
//       (the queue to the horizon) -> high angle on the boy taking his pouch
shot(86, 126, (ctx, t, l, d) => {
  // two beats: the queue from the gate up the hills to the Great Wall (crane up), then on the beat
  // (3.5 s) the high angle on the boy taking his pouch
  const cut = 3.5 - 86 / 30;
  if (l < cut) {
    const k = l / cut, pos = [lerp(3.4, 3.0, k), lerp(30, 34, ease(k)), lerp(16, 18, k)];
    stage(ctx, PL, t, { cam: pos, at: look(pos, Math.PI * 2 + 0.07, lerp(-0.4, -0.34, ease(k))), fov: 46, blur: 0, shadow: 140, hand: 0.3, occl: PL.occl }, queueActors(1, true));
    return;
  }
  const k = (l - cut) / (d - cut);
  const pos = [lerp(1.7, 1.6, k), lerp(7.4, 6.4, ease(k)), lerp(-20.4, -19.6, ease(k))];
  const give = clamp((k - 0.35) / 0.35);
  stage(ctx, PL, t, { cam: pos, at: look(pos, Math.PI * 2 + 0.02, -1.0), fov: 46, blur: 0, shadow: 30, hand: 0.4,
    after: (c, cam) => { if (give > 0) { const p = at2(cam, [lerp(1.6, 1.15, give), 0.72, lerp(-16.9, -15.6, give)]); c.save(); c.translate(p.x, p.y); const s = p.s * 0.5; c.beginPath(); c.moveTo(-s * 0.4, s * 0.4); c.quadraticCurveTo(-s * 0.5, -s * 0.2, -s * 0.15, -s * 0.25); c.lineTo(s * 0.15, -s * 0.25); c.quadraticCurveTo(s * 0.5, -s * 0.2, s * 0.4, s * 0.4); c.closePath(); c.fillStyle = '#D8262A'; c.fill(); c.lineWidth = s * 0.06; c.strokeStyle = '#151214'; c.stroke(); c.restore(); } } }, [
    ...queueActors(1),
    { n: 'boy', at: QUEUE[0], seed: 1, P: { back: false, expr: 'smile', armR: give > 0 ? [-0.05, -0.05 + 0.2 * (1 - give)] : undefined } },
    { n: 'minister', at: [1.8, 0, -17.3], seed: 9, P: { armL: give > 0 ? [0.1, 0.15] : undefined, tablet: false } },
  ]);
});
// C02c  the boy close up: spiral eyes, round mouth, the seed in his hand; kids + banners behind
shot(127, 137, (ctx, t, l, d) => drawBoyCU(ctx, t, l / d));
function drawBoyCU(ctx, t, k) {
  stage(ctx, PL, t, { cam: [1.0 + k * 0.05, 0.92, -13.65 + k * 0.12], at: [1.05, 0.72, -15.6], fov: 40, blur: 5, shadow: 20,
    bg: queueActors(1).slice(0, 12),
    after: (c, cam) => { const p = at2(cam, [1.26, 0.55, -15.05]); seed(c, p.x, p.y, p.s * 0.22, 0.3); sparkle(c, p.x + p.s * 0.15, p.y - p.s * 0.14, p.s * 0.12 * (1 + 0.2 * Math.sin(FT * 25)), 1); } }, [
    { n: 'boy', at: [1.05, 0, -15.3], seed: 1, P: { expr: 'spiral', turn: 0.05, armR: [-0.12, -0.12], armL: [0.05, 0.4] } },
  ]);
}

// ================================================================ C03 the empty medallion (ancestral hall, 2-D)
function ancestors(ctx, t, k) {
  I.ancestralBG(ctx, t, lerp(0, 0, k), lerp(-120, 40, ease(k)), lerp(1.1, 1.18, k), 0);
  drawChar(ctx, 'emperor', { x: 330, y: 1640, s: 250, t, expr: 'stern', turn: 0.45, armL: [0.2, 0.25], armR: [-0.1, 0.3] });
  drawChar(ctx, 'minister', { x: 800, y: 1680, s: 215, t, expr: 'calm', turn: -0.4, tablet: true, armL: [0.25, 0.2] });
}
shot(138, 215, (ctx, t, l, d) => {
  const kx = clamp(l / 0.3);
  cross(ctx, kx, (c) => drawBoyCU(c, t, 1), (c) => ancestors(c, t, l / d));
});

// ================================================================ C04 the decree
// C04a  over the emperor's shoulder: he lifts the seed with two fingers; 太子? HEIR?
shot(216, 229, (ctx, t, l, d) => {
  const k = ease(l / d);
  I.ancestralBG(ctx, t, 60, -80, 1.3, 7, true);
  drawChar(ctx, 'emperor', { x: 130, y: 3150, s: 900, t, back: true });
  I.pinch(ctx, lerp(640, 680, k), lerp(980, 820, k), 190, t, [460, 1900]);
});
// C04b  low angle: the hand with the seed against the sky and the painted eave
shot(230, 239, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, PL, t, { cam: [2.5, 2.2, -21.5], at: [0.5, 14, -30], fov: 50, blur: 1, shadow: 40 });
  I.pinch(ctx, W * 0.52, lerp(980, 920, k), 170, t, [W * 0.95, H + 40]);
});
// C04c  the terrace: guard with 一年 ONE YEAR, the emperor, the laughing minister, 最美之花, 聖旨 on the
//       red wall; heads and flowers of the children in the foreground
const TER = PAL.terraceY;
function terrace(ctx, t, l, rise = 0) {
  const cam = [0.0, 2.0 + rise * 9, -14.2 + rise * 2], at = [-0.2, 5.3 + rise * 2, -25];
  stage(ctx, PL, t, { cam, at, fov: 42, blur: 1.2, shadow: 30, table: false,
    after: (c, cam2) => {
      const g = at2(cam2, [-2.1 + 0.45, TER + 1.05, -24.6]);
      c.save(); c.translate(g.x, g.y); c.rotate(-0.06 + 0.03 * Math.sin(FT * 4)); I.signboard(c, 0, 0, g.s * 1.35, g.s * 0.62, '一年', 'ONE YEAR', { bg: '#FFFDF6', fg: '#D8262A', frame: '#8E5A32' }); c.restore();
    } }, [
    { n: 'guard', at: [-2.1, TER, -24.7], seed: 4, P: { turn: 0.2, expr: 'sad', armR: [0.3, -0.25], halberd: false } },
    { n: 'emperor', at: [-0.25, TER, -24.75], seed: 3, P: { expr: 'shout', armR: [0.35, -1.0 + 0.05 * Math.sin(FT * 7)], armL: [-0.2, 0.3] } },
    { n: 'minister', at: [1.55, TER, -24.6], seed: 8, P: { expr: 'laugh', turn: -0.3, bob: Math.abs(Math.sin(FT * 12)) * 0.05, tablet: true } },
    ...[[-1.5, -17.9, 0], [0.1, -17.6, 2], [1.4, -17.9, 4], [-0.7, -17.0, 6], [0.8, -16.9, 1]].map(([x, z, i]) => ({ n: 'kidf', at: [x, 0, z], seed: 40 + i, P: { robe: KID_ROBES[i], back: true, col: FLOWER_COLS[i % 6], kind: ['round', 'peony', 'tulip'][i % 3], lean: (i % 2 ? 1 : -1) * 0.5 } })),
  ]);
}
shot(240, 296, (ctx, t, l, d) => terrace(ctx, t, l, ease(clamp((l - (d - 0.35)) / 0.35)) * 0.4));
// C05a  the camera rises over the red wall: a sea of children with potted flowers
const SEA = [];
for (let i = 0; i < 26; i++) for (let j = 0; j < 24; j++) { const n = i * 24 + j; SEA.push([-28.5 - i * 1.45 + (M.hash01(n, 61) - 0.5) * 0.6, 0, -18 + j * 1.5 + (M.hash01(n, 62) - 0.5) * 0.6, n]); }
shot(297, 311, (ctx, t, l, d) => {
  const k = ease(l / d);
  const pos = camLerp(k, [-19.5, 5.5, -1], [-23.5, 15, -1]);
  stage(ctx, PL, t, { cam: pos, at: camLerp(k, [-40, 7, -1], [-42, -2, -1]), fov: 48, blur: 0, shadow: 60 },
    SEA.map(([x, y, z, n]) => ({ n: 'kidf', at: [PL.height(x, z) > 0 ? x : x, Math.max(0, PL.height(x, z)), z], seed: n, P: { robe: KID_ROBES[n % 8], hair: n % 5 ? 'bun' : 'twin', expr: n % 3 ? 'grit' : 'happy', col: FLOWER_COLS[n % 6], kind: ['round', 'peony', 'tulip'][n % 3], lift: 0.2 + 0.1 * Math.sin(FT * 6 + n) } })));
});
// C05b+c  steam dissolve into the imperial kitchen: two cooks cackling over a wok of seeds
shot(312, 356, (ctx, t, l, d) => {
  const kk = clamp(l / 0.3);
  if (l < 0.15) { const k = ease((l + 0.5) / d); stage(ctx, PL, t, { cam: [-23.5, 15 + l * 2, -1], at: [-42, -2, -1], fov: 48, blur: 0 }, []); }
  else I.kitchen(ctx, t, l, { zoom: lerp(1.08, 1.0, ease(l / d)) });
  I.steamWipe(ctx, Math.sin(clamp(l / 0.3) * Math.PI), t);
});

// ================================================================ C06 home and the best pot
const BOY_RUN = (k) => [lerp(-13, -1.2, k), 0, 10.3 - k * 0.3];
// C06a  the boy runs down the street past the rice shop 米店 and the notice board; chickens, a farmer
shot(357, 377, (ctx, t, l, d) => {
  const k = l / d, b = BOY_RUN(k);
  stage(ctx, VL, t, { cam: [b[0] + 0.7 - k * 0.3, 0.72, 7.2], at: [b[0] - 0.9, 1.2, 14], fov: 44, blur: 1.2, shadow: 16 }, [
    { n: 'boy', at: b, seed: 1, P: { expr: 'happy', walk: FT * 20, lean: -0.12, turn: -0.4, flip: true, armL: [0.25, 0.1], armR: [-0.3, 0.15] } },
    { n: 'dad', at: [-7.5, 0, 13.6], seed: 11, P: { expr: 'smile', turn: 0.3 } },
    { n: 'cat', at: [-4.2, 0, 13.2], seed: 12, k: 0.6, P: {} },
  ]);
});
// C06b  through the moon gate 家; a puff of dust; the camera follows through
shot(378, 389, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, VL, t, { cam: camLerp(k, [0.25, 1.35, 11.6], [0.05, 1.45, 7.6]), at: [0, 1.1, 0], fov: 44, blur: 0, shadow: 16,
    after: (c, cam) => { const p = at2(cam, [0, 0.2, 7.6]); I.puff(c, p.x, p.y, p.s * 0.6, clamp(l / d * 1.3)); } }, [
    { n: 'boy', at: [0, 0, lerp(8.2, 2.6, l / d)], seed: 1, P: { back: true, walk: FT * 20 } },
  ]);
});
// C06c  the courtyard: the red striped pot on its stool; he pokes the seed in with a stick
shot(390, 404, (ctx, t, l, d) => {
  const k = ease(l / d), poke = Math.max(0, Math.sin(l * 22)) * 0.12;
  stage(ctx, VL, t, { cam: camLerp(k, [3.1, 1.5, 3.7], [2.8, 1.4, 3.3]), at: [1.15, 0.72, 0.5], fov: 40, blur: 2, shadow: 10,
    after: (c, cam) => { const h = at2(cam, [1.05, 1.4 - poke, 0.6]), tip = at2(cam, [1.5, 0.98 - poke, 0.45]); c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(tip.x, tip.y); c.lineWidth = h.s * 0.07; c.strokeStyle = '#151214'; c.lineCap = 'round'; c.stroke(); c.lineWidth = h.s * 0.04; c.strokeStyle = '#A0703A'; c.stroke(); } }, [
    { n: 'boy', at: [0.65, 0, 0.75], seed: 1, P: { expr: 'happy', turn: 0.5, armR: [0.42, -0.02 + poke], armL: [0.1, 0.4] } },
  ]);
});
// C06d  top-down: the seed pressed into the soil
shot(405, 419, (ctx, t, l, d) => I.potTop(ctx, t, l / d));
// C06e  mum presents the blue-and-white porcelain pot (sparkles); the boy's eyes spiral
shot(420, 425, (ctx, t, l, d) => {
  stage(ctx, VL, t, { cam: [0.0, 1.2, -0.2], at: [-0.75, 1.0, -3.6], fov: 42, blur: 3, shadow: 10,
    after: (c, cam) => { const p = at2(cam, [-1.25, 1.55, -4.05]); porcelainPot(c, p.x, p.y, p.s * 0.95, { soil: 0 }); for (let i = 0; i < 5; i++) sparkle(c, p.x + Math.cos(i * 1.3 + FT * 3) * p.s * 0.75, p.y - p.s * 0.5 + Math.sin(i * 2.1) * p.s * 0.6, p.s * 0.12, 1); } }, [
    { n: 'mom', at: [-1.25, 0, -4.2], seed: 13, P: { expr: 'laugh', armL: [0.18, -0.38], armR: [-0.18, -0.38] } },
    { n: 'boy', at: [-0.15, 0, -2.0], seed: 1, P: { expr: 'spiral', turn: -0.6 } },
  ]);
});
// C06f  dad laughs out loud with pride
shot(426, 449, (ctx, t, l, d) => {
  stage(ctx, VL, t, { cam: [0.9, 1.15, -1.6 - l * 0.4], at: [1.5, 0.82, -4.5], fov: 40, blur: 3.5, shadow: 10 }, [
    { n: 'dad', at: [1.5, 0, -4.35], seed: 14, P: { expr: 'laugh', bob: Math.abs(Math.sin(FT * 14)) * 0.06, lean: Math.sin(FT * 7) * 0.04, armL: [-0.3, -0.1], armR: [0.35, 0.3] } },
  ]);
});

// ================================================================ C07 twice a day
const POT_ON_STOOL = [VIL.potAt[0], 0.58, VIL.potAt[2]];
// C07a  the well under its little tiled roof, the pink tree in bloom
shot(450, 466, (ctx, t, l, d) => {
  stage(ctx, VL, t, { cam: camLerp(ease(l / d), [-1.2, 1.6, 4.2], [-1.6, 1.65, 3.4]), at: [-4.6, 1.5, -2.8], fov: 42, blur: 0, shadow: 12, redPot: false,
    after: (c, cam) => { const b = at2(cam, [-3.1, 0, -1.6]); I.bucket(c, b.x, b.y, b.s * 0.55); I.petals(c, FT, -80, -120, W * 0.9, H * 0.85, 16); } }, []);
});
function watering(ctx, t, l, tod) {
  const night = tod > 1.5;
  stage(ctx, VL, t, { cam: night ? [1.0, 1.25, 4.0] : [1.7, 1.15, 3.7], at: night ? [1.3, 0.95, -1.5] : [1.05, 0.8, 0.4], fov: 42, blur: night ? 1.5 : 2, shadow: 10, tod, redPot: false, cal: night ? 3 : undefined,
    after: (c, cam) => {
      const pot = at2(cam, POT_ON_STOOL); porcelainPot(c, pot.x, pot.y, pot.s * 0.95, { soil: 0.5 });
      const h = at2(cam, [1.25, 1.25, 0.55]);
      c.save(); c.translate(h.x, h.y); c.rotate(0.9); const s = h.s * 0.28; c.beginPath(); c.moveTo(-s, -s * 0.5); c.lineTo(s, -s * 0.5); c.lineTo(s * 0.7, s * 0.6); c.lineTo(-s * 0.7, s * 0.6); c.closePath(); c.fillStyle = '#F4F1EA'; c.fill(); c.lineWidth = s * 0.15; c.strokeStyle = '#151214'; c.stroke(); c.restore();
      c.beginPath(); c.moveTo(h.x + h.s * 0.25, h.y - h.s * 0.05); c.quadraticCurveTo(h.x + h.s * 0.45, h.y + h.s * 0.1, pot.x - pot.s * 0.05, pot.y - pot.s * 1.0); c.lineWidth = h.s * 0.07; c.strokeStyle = 'rgba(150,215,255,0.9)'; c.lineCap = 'round'; c.stroke();
      if (night) { const m = { x: W * 0.78, y: H * 0.13 }; c.save(); c.fillStyle = '#FFF6D8'; c.shadowColor = '#FFF6D8'; c.shadowBlur = 40; c.beginPath(); c.arc(m.x, m.y, 70, 0, TAU); c.fill(); c.restore(); }
    } }, [
    { n: 'boy', at: [0.95, 0, 1.05], seed: 1, P: { expr: 'happy', turn: 0.5, armR: [0.3, -0.15], armL: [0.1, 0.4] } },
  ]);
}
// C07b  day: he waters the pot from a cup;  C07c  night, the moon: again; calendar «3» on the wall
shot(467, 481, (ctx, t, l) => watering(ctx, t, l, 0));
shot(482, 499, (ctx, t, l) => watering(ctx, t, l, 2));
// C07d  the calendar tears off 3 -> 28; the pot on its stool behind
shot(500, 524, (ctx, t, l, d) => {
  stage(ctx, VL, t, { cam: [2.9, 1.15, 2.0], at: [1.6, 0.8, 0.3], fov: 40, blur: 9, shadow: 10, redPot: false,
    after: (c, cam) => { const pot = at2(cam, POT_ON_STOOL); porcelainPot(c, pot.x, pot.y, pot.s * 0.95, { soil: 0.5 }); } });
  const k = l / d, nums = [3, 5, 8, 11, 14, 17, 20, 23, 26, 28], i = Math.min(nums.length - 1, Math.floor(k * nums.length * 1.15));
  I.calendar(ctx, W / 2, 330, 560, nums[i]);
  const f = (k * nums.length * 1.15) % 1;
  if (i < nums.length - 1) { ctx.save(); ctx.translate(W / 2 + f * 500, 330 - f * 300); ctx.rotate(f * 1.6); ctx.globalAlpha = 1 - f; I.calendar(ctx, 0, 0, 560, nums[i]); ctx.restore(); }
});
// C07e  eye to eye with the pot: spiral eyes, gritted teeth; an ant crosses the soil
shot(525, 533, (ctx, t, l, d) => I.antClose(ctx, t, l / d));

// ================================================================ C08 four sacks
shot(534, 623, (ctx, t, l, d) => {
  if (l < 2.2) {   // he hauls the sacks in, one by one
    const n = Math.min(4, 1 + Math.floor(l / 0.55)), ph = (l % 0.55) / 0.55;
    stage(ctx, VL, t, { cam: [2.4, 1.6, 5.2], at: [0.7, 0.6, 0.2], fov: 44, blur: 1.5, shadow: 12, redPot: false,
      after: (c, cam) => {
        const pot = at2(cam, POT_ON_STOOL); porcelainPot(c, pot.x, pot.y, pot.s * 0.95, { soil: 0.6 + n * 0.12 });
        for (let i = 0; i < n - 1; i++) { const p = at2(cam, [0.4 + i * 0.5, 0, 0.0 - i * 0.2]); I.sack(c, p.x, p.y, p.s * 1.2, { torn: 0.8, rot: 0.1 }); }
        if (ph < 0.8) { const bx = lerp(-0.05, 0.35 + (n - 1) * 0.5, ease(ph / 0.8)), sp = at2(cam, [bx + 0.05, 1.32, 0.7]); I.sack(c, sp.x, sp.y, sp.s * 1.1, { rot: -0.2 + 0.1 * Math.sin(FT * 14) }); }
      } }, [
      { n: 'boy', at: [lerp(-0.05, 0.35 + (n - 1) * 0.5, ease(Math.min(1, ph / 0.8))) - 0.05, 0, 0.7], seed: 1, P: { expr: 'strain', walk: FT * 14, lean: 0.12, armL: [-0.45, 0.15], armR: [-0.4, 0.25], flip: false } },
    ]);
  } else if (l < 2.6) {   // the soil erupts out of the pot
    const k = (l - 2.2) / 0.4;
    stage(ctx, VL, t, { cam: [3.0, 1.3, 2.7], at: [1.5, 0.95, 0.3], fov: 42, blur: 2, shadow: 10, redPot: false,
      after: (c, cam) => { const pot = at2(cam, POT_ON_STOOL); porcelainPot(c, pot.x, pot.y, pot.s * 0.95, { soil: 1.2 }); I.soilBurst(c, pot.x, pot.y - pot.s * 1.1, pot.s * 1.6, k); for (let i = 0; i < 4; i++) { const p = at2(cam, [0.2 + i * 0.4, 0, -0.1 - i * 0.15]); I.sack(c, p.x, p.y, p.s * 1.2, { torn: 1, rot: 0.2 * i }); } } });
    shakeCtx(ctx, t, t - (l - 2.2), 14);
  } else {   // the sad face beside the pot
    stage(ctx, VL, t, { cam: [1.6, 1.0, 3.0], at: [1.1, 0.8, 0.4], fov: 50, blur: 4, shadow: 8, redPot: false,
      after: (c, cam) => { const pot = at2(cam, POT_ON_STOOL); porcelainPot(c, pot.x, pot.y, pot.s * 0.95, { soil: 1.0 }); } }, [
      { n: 'boy', at: [0.95, 0, 1.0], seed: 1, P: { expr: 'sad', turn: 0.3, tear: clamp((l - 2.6) / 0.2) } },
    ]);
  }
});

// ================================================================ C09 the sunny window
// C09a  he carries the pot heaped with soil; a tear
shot(624, 641, (ctx, t, l, d) => {
  const k = l / d, x = lerp(1.2, -0.6, k);
  stage(ctx, VL, t, { cam: [x + 0.45, 0.95, 1.4], at: [x + 0.05, 0.8, -3], fov: 42, blur: 2.5, shadow: 10, redPot: false, stool: false,
    after: (c, cam) => { const h = at2(cam, [x + 0.04, 0.3, -0.72]); porcelainPot(c, h.x, h.y, h.s * 0.62, { soil: 1.0 }); } }, [
    { n: 'boy', at: [x, 0, -1.0], seed: 1, P: { expr: 'sad', tear: 0.5 + 0.5 * ((FT * 2) % 1), walk: FT * 9, armL: [0.2, 0.45], armR: [-0.2, 0.45] } },
  ]);
});
// C09b+c  the sunny window: he sets the pot on the sill and glows; day -> sunset -> night, a candle
const SILL = ROOM.potAt;
function room(ctx, t, o, list, extra) {
  return stage(ctx, RM, t, { fov: 46, blur: 1.2, shadow: 6, hand: 0.5, ...o,
    after: (c, cam) => {
      const p = at2(cam, SILL); porcelainPot(c, p.x, p.y, p.s * 0.85, { soil: 0.9 });
      if (o.candles) { const f = at2(cam, [ROOM.candleAt[0], ROOM.candleAt[1] + o.candles * 0.2 + 0.02, ROOM.candleAt[2]]); I.candleFlame(c, f.x, f.y, f.s * 0.12, FT); }
      if (extra) extra(c, cam);
    } }, list);
}
shot(642, 704, (ctx, t, l, d) => {
  const tod = l < 1.5 ? 0 : (l - 1.5) / 0.6 * 2;
  const place = clamp(l / 0.45);
  room(ctx, t, { cam: camLerp(ease(l / d), [0.2, 1.45, 3.7], [0.16, 1.45, 3.45]), at: [0.15, 1.5, 0], tod, candles: tod > 1.6 ? 1 : 0 }, [
    { n: 'boy', at: [-0.1, 0.5, 1.35], seed: 1, P: { expr: place < 1 ? 'smile' : 'happy', turn: 0.5, blush: true, armR: [0.4, -0.15 + place * 0.1] } },
  ], (c, cam) => {
    if (tod < 0.6) {   // warm light shafts through the lattice + a star glint
      c.save(); c.globalCompositeOperation = 'screen'; const o = at2(cam, [0.4, 2.6, -0.5]);
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(o.x - 120 + i * 80, o.y - 40); c.lineTo(o.x + 200 + i * 140, H); c.lineTo(o.x + 120 + i * 140, H); c.lineTo(o.x - 160 + i * 80, o.y - 40); c.fillStyle = `rgba(255,236,170,${0.16 * (1 - tod)})`; c.fill(); }
      c.restore(); sparkle(c, o.x + 60, o.y + 40, 80 * (1 - tod) * (0.8 + 0.2 * Math.sin(FT * 9)), 1);
    }
  });
});
// C10 eleven months of nights: the boy talks to the pot (ghosted time-lapse), tally marks fill the
//     wall, cobwebs grow, his hair stands up, the cat comes and falls asleep, the candles tower up
shot(705, 839, (ctx, t, l, d) => {
  const k = l / d;
  const cats = clamp((k - 0.45) / 0.2);
  room(ctx, t, { cam: camLerp(ease(k), [0.2, 1.45, 3.75], [0.15, 1.45, 3.3]), at: [0.15, 1.5, 0], tod: 2, tally: Math.floor(k * 60), candles: 1 + Math.floor(k * 5.5) }, [
    ...[0, 1, 2].map((g) => ({ n: 'boy', at: [-0.1 + Math.sin(FT * 3 + g * 2) * 0.16, 0.5, 1.35 + Math.cos(FT * 2 + g) * 0.1], seed: 1, P: { alpha: g ? 0.35 : 0.85, expr: 'talk', turn: 0.5, strands: clamp(k * 2), armL: [-0.3 + Math.sin(FT * 9 + g) * 0.1, -0.25], armR: [0.25, -0.2 + Math.sin(FT * 11 + g) * 0.15], t: FT + g * 0.3 } })),
    ...(cats > 0 ? [{ n: 'cat', at: [lerp(2.2, 0.74, cats), ROOM.sillY - 0.02, 0.5], seed: 30, k: 0.55, P: { expr: k > 0.7 ? 'sleepy' : 'dot' } }] : []),
  ], (c, cam) => {
    const w1 = at2(cam, [-0.62, 2.85, 0.2]); I.cobweb(c, 0, w1.y - w1.s * 0.3, w1.s * 1.6 * clamp(k * 1.5), 0, 0.85);
    const w2 = at2(cam, [0.95, 2.85, 0.2]); I.cobweb(c, W, w2.y - w2.s * 0.3, w2.s * 1.3 * clamp(k * 1.3 - 0.2), Math.PI / 2, 0.85);
    if (k > 0.72) { const z = at2(cam, [0.74, ROOM.sillY + 0.5, 0.5]); I.zzz(c, z.x, z.y, z.s * 0.3, FT); }
  });
});
// C11a  dawn: the cat, the pot, the candle tower; the boy wrecked, spiral-eyed
shot(840, 854, (ctx, t, l, d) => {
  room(ctx, t, { cam: [0.15, 1.45, 3.2], at: [0.15, 1.5, 0], tod: 0.75, candles: 6, tally: 60 }, [
    { n: 'boy', at: [-0.1, 0.5, 1.3], seed: 1, P: { expr: 'spiral', turn: 0.4, strands: 1, lean: -0.08 } },
    { n: 'cat', at: [0.74, ROOM.sillY - 0.02, 0.5], seed: 30, k: 0.55, P: { expr: 'sleepy' } },
  ]);
});

// ================================================================ C11 the neighbour's sprout
// C11b  glide along the ridge of the shared wall; the neighbour's yard below, bamboo
// C11c  the smug neighbour by his red 富 pot; the sprout pops at 29.6
shot(855, 911, (ctx, t, l, d) => {
  const k = l / d;
  const g = t < 29.6 ? 0 : Math.min(1, (t - 29.6) / 0.25);
  const cam = keys(k, [[0, [6.9, 4.4, 5.4]], [0.55, [7.4, 3.6, 2.4]], [1, [8.9, 2.1, 2.9]]]);
  const at = keys(k, [[0, [7.0, 3.5, -4]], [0.55, [12.2, 1.4, -0.6]], [1, [12.0, 1.6, -0.6]]]);
  stage(ctx, VL, t, { cam, at, fov: 42, blur: k > 0.5 ? 1.5 : 0, shadow: 14, grow: g,
    after: (c, cam2) => { if (g > 0 && g < 1) { const p = at2(cam2, [12.5, 1.75, -0.5]); sparkle(c, p.x, p.y - p.s * 0.4, p.s * 0.4 * (1 - g), 1); } } }, [
    { n: 'neighbour', at: [11.5, 0, 0.5], seed: 15, P: { expr: g > 0 ? 'smuglaugh' : 'smug', turn: 0.4, armR: [0.4, -0.1] } },
  ]);
});
// C12a+b  the bush, then the gigantic pink flower; the neighbour roars with laughter
shot(912, 977, (ctx, t, l, d) => {
  const k = l / d, g = k < 0.5 ? 1 + ease(k / 0.5) : 2 + ease((k - 0.5) / 0.5);
  stage(ctx, VL, t, { cam: camLerp(ease(k), [9.8, 1.5, 4.0], [8.6, 2.2, 5.4]), at: camLerp(ease(k), [12.4, 2.0, -0.5], [12.6, 6.2, -0.5]), fov: lerp(44, 66, ease(k)), blur: 0.8, shadow: 16, grow: g }, [
    { n: 'neighbour', at: [11.4, 0, 0.7], seed: 15, P: { expr: 'smuglaugh', turn: 0.4, bob: Math.abs(Math.sin(FT * 12)) * 0.05, armR: [0.42, -0.5], armL: [-0.4, -0.45] } },
  ]);
});
// C12c  wide: the flower is taller than the roofs
shot(978, 995, (ctx, t, l, d) => {
  stage(ctx, VL, t, { cam: camLerp(ease(l / d), [-5, 8.5, 17], [-6, 9.5, 18]), at: [9, 4.5, -1], fov: 46, blur: 0, shadow: 26, grow: 3 });
});
// C13a  the flower rides a wooden cart out through the red gate; the neighbour pushes
shot(996, 1019, (ctx, t, l, d) => {
  const k = l / d, cz = lerp(3.0, 9.2, k);
  stage(ctx, VL, t, { cam: [10.8, 1.3, 13.8], at: [14.4, 4.6, 4], fov: 58, blur: 0.8, shadow: 18, grow: 3, cart: [14.5, 0, cz], cartYaw: Math.PI / 2 }, [
    { n: 'neighbour', at: [14.6, 0, cz - 1.7], seed: 15, P: { expr: 'strain', walk: FT * 10, lean: 0.15, armL: [-0.1, 0.25], armR: [0.1, 0.25] } },
  ]);
});
// C13b  he pops up over the wall: «Братан, ты вырастил горшок!» -> whip down at 35.2
shot(1020, 1061, (ctx, t, l, d) => {
  const whip = clamp((t - 35.2) / 0.2), up = E.outBack(clamp(l * 4), 1.6);
  const cam = stage(ctx, VL, t, { cam: [4.4, 2.1 - whip * 1.5, 2.2], at: [7.0, 3.55 - whip * 4.5, -0.1], fov: 42, blur: 1, shadow: 10, grow: 0, redPot: false }, [
    { n: 'boy', at: [5.0, 0, 1.4], seed: 1, P: { back: true } },
  ]);
  const ridge = at2(cam, [VIL.wallX, 3.45, -0.1]), nb = at2(cam, [VIL.wallX + 0.35, 2.15 + up * 1.15, -0.1]);
  const ra = at2(cam, [VIL.wallX, 3.45, -6]), rb = at2(cam, [VIL.wallX, 3.45, 6]);
  ctx.save(); ctx.beginPath(); ctx.moveTo(ra.x, ra.y); ctx.lineTo(rb.x, rb.y); ctx.lineTo(rb.x, -10); ctx.lineTo(ra.x, -10); ctx.closePath(); ctx.clip();
  const st = at2(cam, [VIL.wallX + 1.6, 3.4, -2.6]); I.stalk(ctx, st.x, st.y + 40, st.x - 160, -60, st.s * 0.9, FT);
  drawChar(ctx, 'neighbour', { x: nb.x, y: nb.y, s: nb.s, t: FT, expr: 'smuglaugh', turn: -0.4, mouth: 0.5 + 0.5 * Math.sin(FT * 20) });
  ctx.restore();
  for (const sd of [-1, 1]) { const h = at2(cam, [VIL.wallX - 0.05, 3.5, -0.1 + sd * 0.32]); ctx.beginPath(); ctx.arc(h.x, h.y, h.s * 0.07, 0, TAU); ctx.fillStyle = '#151214'; ctx.fill(); }
  if (whip > 0) { ctx.save(); ctx.globalAlpha = whip * 0.6; ctx.filter = 'blur(8px)'; ctx.drawImage(ctx.canvas, 0, -60 * whip); ctx.restore(); }
});

// ================================================================ C14 365 days and the palace doors
shot(1062, 1172, (ctx, t, l, d) => {
  if (l < 1.6) {   // the courtyard through the moon gate: the calendar flies, the seasons turn
    const k = l / 1.6;
    const season = k < 0.25 ? k / 0.25 : k < 0.5 ? 1 + (k - 0.25) / 0.25 : k < 0.72 ? 2 : 2 + (k - 0.72) / 0.28 * 1.0;
    stage(ctx, VL, t, { cam: [0, 1.45, 10.8 - k * 0.8], at: [0, 1.2, 0], fov: 42, blur: 0, shadow: 14, season: Math.min(3, season), redPot: false, cal: undefined,
      after: (c, cam) => { const p = at2(cam, POT_ON_STOOL); porcelainPot(c, p.x, p.y, p.s * 0.95, { soil: 0.9 }); } }, [
      { n: 'boy', at: [0.6, 0, 0.9], seed: 1, P: { expr: 'talk', turn: 0.5, armL: [0.3, -0.2], t: FT * 3 } },
    ]);
    if (t >= 36.2 && t < 36.7) for (let i = 0; i < 120; i++) { const x = (M.hash01(i, 601) * W + Math.sin(FT * 2 + i) * 30), y = (M.hash01(i, 602) * H + FT * 300 * (0.6 + M.hash01(i, 603))) % H; ctx.beginPath(); ctx.arc(x, y, 4 + M.hash01(i, 604) * 6, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
    const nums = [2, 6, 84, 224, 271, 365], i = Math.min(5, Math.floor(k * 6));
    I.calendar(ctx, W / 2, 250, 430, nums[i], { rot: Math.sin(i * 2.1) * 0.05 });
  } else if (l < 2.1) {   // the boy walks out of the gate with his pot; the camera lifts
    const k = (l - 1.6) / 0.5;
    stage(ctx, VL, t, { cam: [0, 1.4 + ease(k) * 6, 10 + ease(k) * 3], at: [0, 1.0 - k, 5], fov: 44, blur: 0, shadow: 14, redPot: false, stool: false,
      after: (c, cam) => { const h = at2(cam, [0.04, 0.62, lerp(5.2, 8.2, k) + 0.25]); porcelainPot(c, h.x, h.y, h.s * 0.85, { soil: 0.9 }); } }, [
      { n: 'boy', at: [0, 0, lerp(5.2, 8.2, k)], seed: 1, P: { expr: 'smile', walk: FT * 10, armL: [0.2, 0.05], armR: [-0.2, 0.05] } },
    ]);
  } else if (l < 2.95) {   // fly over the plaza to the doors of 金鑾殿; they swing open
    const k = (l - 2.1) / 0.85;
    const cam = keys(k, [[0, [0, 22, 10]], [0.55, [0, 6.5, -21]], [1, [0, 6.0, -27.4]]]);
    stage(ctx, PL, t, { cam, at: keys(k, [[0, [0, 6, -30]], [1, [0, 6.6, -31.5]]]), fov: 46, blur: 0, shadow: 40, doors: ease(clamp((k - 0.5) / 0.5)), table: false }, []);
  } else {   // through the doors: the hall has become a jungle
    const k = (l - 2.95) / (d - 2.95);
    stage(ctx, HL, t, { cam: camLerp(ease(k), [0, 2.6, 11.5], [0, 1.9, 6.5]), at: [0, 1.5, -18], fov: 46, blur: 0.8, jungle: 1, heir: false, doors: 1 }, crowd());
    if (k < 0.25) { ctx.save(); ctx.globalAlpha = 1 - k / 0.25; ctx.fillStyle = '#FFE9B8'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  }
});

// ================================================================ C15 thousands of flowers; price tags
const TAGKID = KIDS.find((k) => k.side < 0 && k.at[0] > -2.5 && k.at[2] < 1.5 && k.at[2] > -1.5) || KIDS[20];
const SPIRALKID = KIDS.find((k) => k.side < 0 && k.at[0] > -2.5 && k.at[2] < TAGKID.at[2] - 1) || KIDS[24];
shot(1173, 1286, (ctx, t, l, d) => {
  const k = l / d, z = lerp(5.0, TAGKID.at[2] + 1.5, ease(clamp(k / 0.5))) - (k > 0.5 ? (k - 0.5) * 0.8 : 0);
  stage(ctx, HL, t, { cam: [-0.3, 1.25, z], at: [-2.6, 1.05, z - 1.6], fov: 42, blur: 1.5, jungle: 1, heir: false, hand: 0.6 },
    crowd({ tag: (kk) => kk === TAGKID && t > 40.9, expr: (kk) => (kk === SPIRALKID ? 'spiral' : kk === TAGKID ? 'grin' : (kk.i % 3 ? 'grit' : 'happy')) }));
});
// C16  the boy sobs in the corner over a pot of bare soil; dissolve to the emperor at the end
function boyCorner(ctx, t, l) {
  stage(ctx, HL, t, { cam: [BOYPOS[0] + 0.9, 0.85, BOYPOS[2] + 1.9], at: [BOYPOS[0] - 0.1, 0.7, BOYPOS[2] - 0.2], fov: 40, blur: 3, jungle: 1, heir: false, hand: 0.5, bg: crowd(),
    after: (c, cam) => { const p = at2(cam, [BOYPOS[0] + 0.35, 0, BOYPOS[2] + 0.45]); porcelainPot(c, p.x, p.y, p.s * 0.85, { soil: 0.9 }); } }, [
    { n: 'boy', at: BOYPOS, seed: 1, P: { expr: 'sob', tears: 1, turn: 0.25, bob: Math.abs(Math.sin(FT * 9)) * 0.03 } },
  ]);
}
// C17a  the emperor walks slowly down the carpet, hands behind his back, frowning
function emperorWalk(ctx, t, k) {
  const ez = lerp(-15.5, -9.6, k);
  stage(ctx, HL, t, { cam: [0.1, 1.35, ez + 3.8], at: [0, 1.25, ez - 6], fov: 42, blur: 1.2, jungle: 1, heir: false },
    [...crowd({ expr: (kk) => (kk.i % 4 ? 'grit' : 'grin') }), { n: 'emperor', at: [0, 0, ez], seed: 3, P: { expr: 'stern', walk: FT * 3.2 } }]);
}
shot(1287, 1346, (ctx, t, l, d) => {
  const kx = clamp((l - (d - 0.5)) / 0.5);
  cross(ctx, kx, (c) => boyCorner(c, t, l), (c) => emperorWalk(c, t, 0));
});
shot(1347, 1405, (ctx, t, l, d) => emperorWalk(ctx, t, l / (d + 0.6)));
// C17b  the children grin nervously and lift their pots
shot(1406, 1421, (ctx, t, l, d) => {
  stage(ctx, HL, t, { cam: [0.3, 1.1, -3.0], at: [2.6, 1.05, -5.6], fov: 40, blur: 2, jungle: 1, heir: false },
    crowd({ expr: () => 'grit', lift: (kk) => 0.1 + 0.15 * Math.abs(Math.sin(FT * 9 + kk.i)) }).map((a) => ({ ...a, P: { ...a.P, sweat: 0.6 } })));
});
// C17c  his dark robe slides past right in front of the lens
shot(1422, 1445, (ctx, t, l, d) => {
  const k = l / d;
  stage(ctx, HL, t, { cam: [-0.85, 0.75, -7.8], at: [2.6, 0.8, -8.6], fov: 40, blur: 1.5, jungle: 1, heir: false },
    [...crowd({ expr: () => 'grit' }), { n: 'emperor', at: [0.15, 0, lerp(-6.0, -10.4, k)], seed: 3, P: { expr: 'stern', walk: FT * 3.2, turn: 0.6 } }]);
});

// ================================================================ C18 «Этот. Это мой наследник»
const EMP_STOP = [BOYPOS[0] + 0.85, 0, BOYPOS[2] + 0.15];
const POT_FLOOR = [BOYPOS[0] + 0.35, 0, BOYPOS[2] + 0.45];
// C18a  his boots stop beside the porcelain pot (floor level)
shot(1446, 1455, (ctx, t, l, d) => {
  const k = ease(clamp(l / d * 1.3));
  stage(ctx, HL, t, { cam: [BOYPOS[0] + 1.5, 0.22, BOYPOS[2] + 1.9], at: [BOYPOS[0] + 0.4, 0.25, BOYPOS[2] + 0.1], fov: 42, blur: 2.5, jungle: 1, heir: false,
    after: (c, cam) => { const p = at2(cam, POT_FLOOR); porcelainPot(c, p.x, p.y, p.s * 0.85, { soil: 0.9 }); } }, [
    { n: 'emperor', at: [EMP_STOP[0] + 0.1, 0, lerp(EMP_STOP[2] + 1.3, EMP_STOP[2], k)], seed: 3, P: { expr: 'stern', walk: k < 1 ? FT * 3.2 : undefined } },
  ]);
});
// C18b  three hard punch-ins on the emperor over the pot; the third holds for «Этот»
function overPot(ctx, t, z, point = 0) {
  const tgt = [EMP_STOP[0], 1.45, EMP_STOP[2]];
  const cam = [tgt[0] + 0.6 + 1.6 * z, 1.25 + 0.15 * z, tgt[2] + 1.2 + 2.2 * z];
  stage(ctx, HL, t, { cam, at: [tgt[0] - 0.2, lerp(1.45, 1.0, z), tgt[2]], fov: 40, blur: 2.5, jungle: 1, heir: false, hand: 0.3,
    after: (c, cam2) => { const p = at2(cam2, POT_FLOOR); porcelainPot(c, p.x, p.y, p.s * 0.85, { soil: 0.9 }); } }, [
    { n: 'boy', at: BOYPOS, seed: 1, P: { expr: 'sad', tears: 0.3, turn: 0.4 } },
    { n: 'emperor', at: EMP_STOP, seed: 3, P: { expr: 'stern', turn: -0.4, armR: point ? [-0.45 * point, 0.35] : undefined } },
  ]);
}
shot(1456, 1465, (ctx, t) => overPot(ctx, t, 1.0));
shot(1466, 1475, (ctx, t) => overPot(ctx, t, 0.55));
shot(1476, 1514, (ctx, t, l) => overPot(ctx, t, 0.18, clamp((t - 49.95) / 0.12)));
// C18c  he lifts the pot high over his head with both hands; the boy is stunned
shot(1515, 1544, (ctx, t, l, d) => {
  const k = ease(clamp(l / 0.45));
  stage(ctx, HL, t, { cam: [BOYPOS[0] + 2.6, 1.0, BOYPOS[2] + 3.3], at: [BOYPOS[0] + 0.4, 1.6, BOYPOS[2]], fov: 42, blur: 2, jungle: 1, heir: false,
    after: (c, cam) => { const e = at2(cam, [EMP_STOP[0], 0, EMP_STOP[2]]); porcelainPot(c, e.x - e.s * 0.05, lerp(e.y - e.s * 1.1, e.y - e.s * 3.55, k), e.s * 0.85, { soil: 0.9 }); if (k > 0.9) for (let i = 0; i < 6; i++) sparkle(c, e.x + Math.cos(i + FT * 2) * e.s * 0.8, e.y - e.s * 4 + Math.sin(i * 2) * e.s * 0.5, e.s * 0.12, 1); } }, [
    { n: 'boy', at: BOYPOS, seed: 1, P: { expr: 'spiral', turn: 0.3 } },
    { n: 'emperor', at: EMP_STOP, seed: 3, P: { expr: 'shout', armL: [0.12, lerp(0.25, -1.05, k)], armR: [-0.12, lerp(0.25, -1.05, k)] } },
  ]);
});

// ================================================================ C19 the laughter and the cauldron
// C19a  straight down on the hall: the emperor with the pot in the middle
shot(1545, 1570, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, HL, t, { cam: [0.0, 9.0 + k * 1.5, -9.2 + 0.01], at: [0, 0, -9.2], fov: 70, blur: 0, jungle: 1, heir: false, roll: 0,
    after: (c, cam) => { const e = at2(cam, [-0.2, 0, -9.6]); porcelainPot(c, e.x, e.y - e.s * 3.5, e.s * 0.85, { soil: 0.9 }); } },
    [...crowd({ expr: (kk) => (kk.i % 2 ? 'laugh' : 'happy') }), { n: 'emperor', at: [-0.2, 0, -9.6], seed: 3, P: { expr: 'stern', armL: [0.12, -1.05], armR: [-0.12, -1.05] } }]);
});
// C19b  Dutch angle: the children laugh so hard they fall onto the carpet
shot(1571, 1589, (ctx, t, l, d) => {
  const k = l / d;
  stage(ctx, HL, t, { cam: [0.6, 1.0, -2.6], at: [-2.2, 0.8, -5.6], fov: 44, blur: 1.5, jungle: 1, heir: false, roll: 0.22 },
    crowd({ expr: () => 'laugh' }).map((a, i) => ({ ...a, P: { ...a.P, lean: (i % 2 ? 1 : -1) * ease(clamp(k * 2 - (i % 5) * 0.12)) * 1.1, bob: Math.abs(Math.sin(FT * 13 + i)) * 0.06 } })));
});
// C19c  macro: boiling water, the seeds tumbling;  C19d  sepia flashback: the emperor stirs the cauldron
shot(1590, 1609, (ctx, t, l, d) => I.boiling(ctx, t, l / d));
shot(1610, 1634, (ctx, t, l, d) => I.kitchen(ctx, t, l, { sepia: true, stir: true, zoom: lerp(1.0, 1.06, l / d) }));

// ================================================================ C20 nothing could grow
shot(1635, 1679, (ctx, t, l, d) => {
  const kx = clamp(l / 0.3);
  cross(ctx, kx, (c) => I.kitchen(c, t, 0.83, { sepia: true, stir: true, zoom: 1.06 }), (c) => I.crossSection(c, t, l / d));
});
// C20b  the children freeze, eyes glowing white spirals; an x-ray outline of a pot shows the dead seed
shot(1680, 1709, (ctx, t, l, d) => {
  const k = ease(l / d);
  stage(ctx, HL, t, { cam: camLerp(k, [0.2, 1.15, -1.0], [0.3, 1.25, 0.4]), at: [-2.6, 1.0, -3.4], fov: 42, blur: 1.5, jungle: 1, heir: false,
    after: (c, cam) => {
      const kk = KIDS.find((q) => q.side < 0 && q.at[2] < -2.2 && q.at[0] > -2.5) || KIDS[30], p = at2(cam, kk.at);
      const px = p.x + 0.05 * p.s, py = p.y - 0.5 * p.s, ps = p.s * 0.5;
      c.save(); c.globalCompositeOperation = 'screen'; c.shadowColor = '#9FE8FF'; c.shadowBlur = 24; c.strokeStyle = '#BFF2FF'; c.lineWidth = 6;
      c.beginPath(); c.moveTo(px - 0.42 * ps, py - 0.8 * ps); c.lineTo(px + 0.42 * ps, py - 0.8 * ps); c.lineTo(px + 0.3 * ps, py); c.lineTo(px - 0.3 * ps, py); c.closePath(); c.stroke(); c.restore();
      c.save(); c.globalAlpha = 0.85; seed(c, px, py - 0.3 * ps, ps * 0.3, 0.2); c.restore();
    } }, crowd({ expr: () => 'glow', glow: 1 }));
});

// ================================================================ C21 the fakes fall. The end
shot(1710, 1751, (ctx, t, l, d) => {
  const k = l / d;
  stage(ctx, HL, t, { cam: camLerp(ease(k), [0.4, 4.2, 6.5], [0.2, 4.6, 4.8]), at: [0, 1.0, -12], fov: 46, blur: 0.6, jungle: 1, wilt: ease(k), heir: false },
    [...crowd({ expr: () => 'sad', wilt: (kk) => ease(clamp(k * 1.5 - (kk.i % 7) * 0.06)) }), { n: 'emperor', at: [-0.2, 0, -9.6], seed: 3, P: { expr: 'stern' } }]);
});
// C21b  by the throne: the emperor, the porcelain pot on a red-gold pedestal, the boy (lost -> smiling)
shot(1752, 1799, (ctx, t, l, d) => {
  const k = ease(l / d), ped = [-2.2, 0.66 + 1.12, HALL.daisZ - 0.2];
  stage(ctx, HL, t, { cam: camLerp(k, [-2.2, 1.8, -12.6], [-2.25, 1.78, -13.4]), at: [-2.25, 1.6, -17.6], fov: 42, blur: 1.4, jungle: 0, heir: false, pedestal: true,
    after: (c, cam) => { const p = at2(cam, ped); porcelainPot(c, p.x, p.y, p.s * 0.85, { soil: 0.9 }); for (let i = 0; i < 4; i++) sparkle(c, p.x + Math.cos(i * 1.7 + FT * 2) * p.s * 0.6, p.y - p.s + Math.sin(i * 2.3 + FT) * p.s * 0.4, p.s * 0.1, 1); } }, [
    { n: 'emperor', at: [-2.9, 0.66, HALL.daisZ - 0.4], seed: 3, P: { expr: l < 0.9 ? 'stern' : 'calm', turn: 0.25 } },
    { n: 'boy', at: [-1.72, 0.66, HALL.daisZ + 0.5], seed: 1, P: { expr: l < 0.7 ? 'O' : 'happy', blush: l > 0.7, turn: -0.4 } },
  ]);
});
// ---------------------------------------------------------------- sound accents (sfx.mjs voices them on their frames)
const hx = (t, label, sfx, o = {}) => HITS.push([filmT(t) * 2, label, sfx, o]);
hx(0.02, 'seed sparkle', 'bell', { pitch: 'D6', gain: 0.16, verb: 0.4 });
hx(0.13, 'throne', 'whoosh', { gain: 0.12, len: 0.4 });
hx(1.57, 'heir chair', 'tok', { pitch: 'E4', gain: 0.22 });
hx(1.9, 'guard gulp', 'boing', { pitch: 300, to: 180, gain: 0.12 });
hx(2.4, 'gate', 'whoosh', { gain: 0.18, len: 0.5 });
hx(2.87, 'queue crane', 'whoosh', { gain: 0.16, len: 0.6, from: 300, to: 2400 });
hx(3.5, 'cut to the boy', 'click', { gain: 0.2 });
hx(3.82, 'pouch', 'pop', { pitch: 520, to: 700, gain: 0.25 });
hx(4.23, 'spiral eyes', 'boing', { pitch: 260, to: 620, gain: 0.2 });
hx(4.6, 'ancestors', 'swell', { gain: 0.14, len: 0.5 });
hx(7.2, 'pinch the seed', 'bell', { pitch: 'B6', gain: 0.16 });
hx(7.67, 'low angle', 'whoosh', { gain: 0.14, len: 0.35 });
hx(8.0, 'ONE YEAR sign', 'thud', { gain: 0.3 });
hx(9.9, 'sea of children', 'whoosh', { gain: 0.2, len: 0.6, from: 400, to: 3000 });
hx(10.4, 'steam wipe', 'whoosh', { gain: 0.16, len: 0.7, from: 2000, to: 500 });
hx(11.9, 'run', 'pop', { pitch: 600, to: 900, gain: 0.2 });
hx(12.6, 'moon gate puff', 'thud', { pitch: 120, to: 60, gain: 0.25 });
hx(13.05, 'poke', 'tok', { pitch: 'G5', gain: 0.2 });
hx(13.25, 'poke 2', 'tok', { pitch: 'A5', gain: 0.18 });
hx(13.5, 'seed in the soil', 'pop', { pitch: 300, to: 180, gain: 0.25 });
hx(14.0, 'porcelain pot', 'bell+coins', { pitch: 'E6', gain: 0.2 });
hx(14.1, 'spiral eyes', 'boing', { pitch: 300, to: 700, gain: 0.16 });
hx(15.57, 'water by day', 'pop', { pitch: 420, to: 260, gain: 0.2 });
hx(16.07, 'water by night', 'pop', { pitch: 380, to: 240, gain: 0.18 });
for (let i = 0; i < 9; i++) hx(16.67 + i * 0.087, 'calendar page', 'tick', { gain: 0.14, pan: 0.3 });
hx(17.5, 'stupor ding', 'bell', { pitch: 'E5', gain: 0.22 });
for (let i = 0; i < 4; i++) hx(17.8 + 0.55 * i + 0.44, 'sack drop', 'thud', { pitch: 90, to: 50, gain: 0.35 });
hx(20.0, 'soil burst', 'impact', { gain: 0.35 });
hx(20.8, 'carry', 'whoosh', { gain: 0.1, len: 0.3 });
hx(21.4, 'the sunny window', 'bell', { pitch: 'G6', gain: 0.14, verb: 0.5 });
hx(23.5, 'months pass', 'whoosh', { gain: 0.14, len: 0.6 });
hx(28.0, 'dawn, wrecked', 'boing', { pitch: 420, to: 200, gain: 0.16 });
hx(28.5, 'ridge glide', 'whoosh', { gain: 0.16, len: 0.6 });
hx(29.6, 'sprout', 'pop', { pitch: 400, to: 1200, gain: 0.3 });
hx(30.4, 'bush', 'boing', { pitch: 200, to: 500, gain: 0.25 });
hx(31.5, 'giant flower', 'boing+sub', { pitch: 150, to: 600, gain: 0.3, len: 0.6 });
hx(32.6, 'taller than the roofs', 'whoosh', { gain: 0.14, len: 0.5 });
hx(33.2, 'cart', 'thud', { pitch: 110, to: 70, gain: 0.25 });
hx(34.0, 'pops up over the wall', 'boing', { pitch: 250, to: 520, gain: 0.25 });
hx(35.2, 'whip down', 'whoosh', { gain: 0.24, len: 0.4, from: 3000, to: 300 });
[35.4, 35.67, 35.93, 36.2, 36.47, 36.73].forEach((t) => hx(t, 'calendar', 'tick', { gain: 0.16 }));
hx(37.0, 'he walks out', 'pop', { pitch: 500, to: 700, gain: 0.15 });
hx(37.5, 'fly to the palace', 'whoosh', { gain: 0.24, len: 0.9, from: 300, to: 3000 });
hx(37.93, 'doors', 'thud', { pitch: 80, to: 45, gain: 0.3 });
hx(38.35, 'the jungle hall', 'crash+bell', { pitch: 'G6', gain: 0.22, len: 1.4 });
hx(39.1, 'crowd glide', 'whoosh', { gain: 0.1, len: 0.5 });
hx(40.9, 'price tag', 'coins', { gain: 0.22 });
hx(42.9, 'the boy in the corner', 'tok', { pitch: 'E4', gain: 0.14 });
for (let i = 0; i < 4; i++) hx(44.95 + i * 0.5, 'step', 'thud', { pitch: 70, to: 45, gain: 0.18 });
hx(46.87, 'pots up', 'pop', { pitch: 600, to: 800, gain: 0.18 });
hx(47.4, 'robe past the lens', 'whoosh', { gain: 0.26, len: 0.45, from: 200, to: 1200 });
hx(48.2, 'boots stop', 'thud', { pitch: 90, to: 50, gain: 0.4 });
[48.53, 48.87, 49.2].forEach((t, i) => hx(t, 'punch-in ' + (i + 1), 'thud+sub', { pitch: 100 - i * 10, to: 50, gain: 0.35 + i * 0.08, len: 0.4 }));
hx(49.95, 'Этот', 'bell', { pitch: 'B5', gain: 0.2 });
hx(50.5, 'the heir: lift', 'impact', { gain: 0.45 });
hx(51.5, 'top-down', 'whoosh', { gain: 0.12, len: 0.4 });
hx(52.37, 'laughter', 'boing', { pitch: 300, to: 150, gain: 0.2 });
for (let i = 0; i < 6; i++) hx(53.0 + i * 0.1, 'bubbles', 'blip', { pitch: 600 + 120 * ((i * 3) % 5), gain: 0.08 });
hx(53.67, 'sepia flashback', 'whoosh', { gain: 0.14, len: 0.5, from: 1200, to: 300 });
hx(54.5, 'cross-section', 'sub', { gain: 0.25, len: 0.8 });
hx(56.0, 'glow / x-ray', 'swell+bell', { pitch: 'E6', gain: 0.16, len: 0.6 });
hx(57.0, 'fakes wilt', 'boing', { pitch: 500, to: 160, gain: 0.2, len: 0.6 });
hx(58.4, 'by the throne', 'bell', { pitch: 'G5', gain: 0.18, verb: 0.6 });
hx(59.0, 'he smiles', 'bell', { pitch: 'D6', gain: 0.14, verb: 0.6 });
SHOTS.sort((a, b) => a[0] - b[0]);

M.film({
  fonts: [M.font(100, 900, 'Display')],
  hits: HITS,
  samples: 1,
  async init() {
    await Promise.all([document.fonts.load('900 40px Display', 'ЁЙЦУКЕН ЭТОТ'), document.fonts.load('900 60px "Noto Serif SC"', '正大光明太子祖宗之位聖旨最美之花一年御膳房米店告示家福勤儉平安新土日历富金鑾殿花市第天')]);
    VO = await fetch('audio/vo_timeline.json').then((r) => r.json());
    WORDS = VO.flatMap((p) => p.words.map((w) => ({ s: w.t0, e: w.t1, w: w.w })));
    await G.initGL({ exposure: 1.0 });
    G.R.toneMapping = THREE.NoToneMapping;
    HL = hallSet(); PL = palaceSet(); VL = villageSet(); RM = roomSet();
    buildQueue();
    window.DBG = { HL, PL, VL, RM, G, stage, proj };
    XC = document.createElement('canvas'); XC.width = W; XC.height = H; XX = XC.getContext('2d');
    BGC = document.createElement('canvas'); BGC.width = W; BGC.height = H; BGX = BGC.getContext('2d');
  },
  draw(ctx, u, T) {
    FT = T;
    M.fill(ctx, '#000');
    const st = picT(T);
    const s = SHOTS.find((x) => st >= x[0] && st < x[1]) || SHOTS[SHOTS.length - 1];
    s[2](ctx, st, st - s[0], s[1] - s[0]);
    if (!window.NOSUBS && !inBreak(T)) captions(ctx, voT(T), INS.reduce((c, b, i) => (T >= BREAKS[i] + BREAK ? b.a : c), -1));
  },
  post(ctx) {
    const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.4, W / 2, H * 0.5, H * 0.8);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,10,0,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
});
