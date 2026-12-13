// Гигантский питон: 9:16 cartoon short, a pure function of time. window.seek(t) paints frame t.
// Timed in SECONDS against the voice-over (timeline.json: word timings of the ElevenLabs take);
// the 120 bpm grid in beats.json only serves the harness (u = 2t). Shots follow the production
// package's storyboard C01–C18 (README.md §8), stretched to the natural length of the narration.
import * as M from './lib/motion.js';
import * as G from './lib/gl.js';
import * as WS from './sets/world.js';
import { officeSet } from './sets/office.js';
import { drawChar, steam, CHAR_SPEC } from './sets/chars.js';
import * as I from './sets/inserts.js';
const { W, H, E, prog, lerp, clamp } = M;
const { THREE } = G;
const { DAY, NOON, NIGHT, DAWN, SUNSET, todMix, ZT } = WS;

let WD, OF, TL, ENV;

// ---------------------------------------------------------------- ad banners (two placeholders)
// Swap title/sub/cta/icon/colours for the real advertisers; timing sits where the original ran its ads.
const BANNERS = [
  { t0: 28.2, t1: 33.0, title: 'ВАШ БАННЕР', sub: 'Здесь может быть ваша реклама', cta: 'УЗНАТЬ', icon: '★', c1: '#2F7DE1', c2: '#17A398' },
  { t0: 46.7, t1: 51.2, title: 'ВАШ БАННЕР', sub: 'Здесь может быть ваша реклама', cta: 'УЗНАТЬ', icon: '★', c1: '#F2672A', c2: '#FFC51E' },
];

// ---------------------------------------------------------------- SFX hit list (seconds -> beats on the 120 bpm grid)
const hit = (t, label, sfx, o = {}) => [t * 2, label, sfx, o];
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
  hit(11.0, 'board drops', 'thud', { gain: 0.5 }),
  hit(11.81, 'flip to 30', 'type', { len: 0.35, gain: 0.25 }),
  hit(12.5, 'no-leak stamp', 'thud+blip', { pitch: 'C6' }),
  hit(13.83, 'cut: truck', 'whoosh', { len: 0.4 }),
  hit(15.25, 'welding', 'type', { len: 0.9, gain: 0.3 }),
  hit(16.4, 'cut: plate', 'click'),
  hit(16.77, 'plate glint', 'bell', { pitch: 'E6', gain: 0.2 }),
  hit(18.37, 'cut: blade', 'whoosh', { len: 0.5, from: 2400, to: 500 }),
  hit(21.03, 'NO TURNS sign', 'thud+pop', { pitch: 'C5' }),
  hit(22.17, 'cut: boss spots', 'click'),
  hit(23.7, 'question mark', 'boing', { pitch: 'E5', to: 'A5' }),
  hit(24.03, 'red arrow', 'whoosh', { len: 0.35, from: 800, to: 2400, gain: 0.2 }),
  hit(25.2, 'cut: boss laughs', 'click'),
  hit(27.57, 'cut: engineer calm', 'whoosh', { len: 0.4 }),
  hit(28.2, 'banner 1 in', 'pop', { pitch: 'G5', gain: 0.2 }),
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
  hit(46.7, 'banner 2 in', 'pop', { pitch: 'G5', gain: 0.2 }),
  hit(51.1, 'calendar tear 7', 'whoosh', { len: 0.3, from: 1200, to: 300 }),
  hit(52.67, 'ribbon cut', 'click+pop', { pitch: 'C6' }),
  hit(52.7, 'confetti', 'crash', { len: 1.2, gain: 0.2 }),
  hit(53.8, 'gauge', 'pop', { pitch: 'A4' }),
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
  hit(79.75, 'board', 'thud', { gain: 0.4 }),
  hit(79.93, 'flip 30', 'type', { len: 0.3, gain: 0.25 }),
  hit(81.15, 'check', 'bell', { pitch: 'G6' }),
  hit(81.7, 'cut: celebration', 'crash', { len: 1.0, gain: 0.2 }),
  hit(84.5, 'pull-out', 'whoosh', { len: 1.4, from: 400, to: 1200, gain: 0.2 }),
  hit(85.09, 'title', 'impact', { gain: 0.6 }),
  hit(85.5, 'title 2', 'bell', { pitch: 'D6', gain: 0.3 }),
];

// ---------------------------------------------------------------- helpers
const vo = (t) => (ENV ? ENV[Math.max(0, Math.min(ENV.length - 1, Math.round(t * 100)))] : 0);
const talk = (t, a, b, k = 1) => (t >= a && t <= b ? clamp(vo(t) * 1.25 * k) : 0);
const blink = (t, seed = 1) => { const per = 3.1 + seed * 0.37, ph = (t + seed * 1.7) % per; return ph < 0.13 ? Math.sin((ph / 0.13) * Math.PI) : 0; };
const ease = E.inOutCubic;
const feet = (n, s, hy) => hy + (CHAR_SPEC[n].legs + CHAR_SPEC[n].torso[1] + 0.42) * s;
const camLerp = (k, a, b) => a.map((v, i) => lerp(v, b[i], k));
const _v = new THREE.Vector3();
function proj(cam, x, y, z) {
  _v.set(x, y, z).project(cam);
  const d = cam.position.distanceTo(new THREE.Vector3(x, y, z));
  const sz = (0.52 * H) / (2 * d * Math.tan((cam.fov * Math.PI) / 360));
  return { x: ((_v.x + 1) / 2) * W, y: ((1 - _v.y) / 2) * H, s: sz, z: _v.z };
}
function handPos(name, P, side, tgt) {
  const sp = CHAR_SPEC[name], [tw, th] = sp.torso;
  const torsoTop = -sp.legs - (P.bob || 0) - th, shY = torsoTop + 0.16, shX = side * tw * 0.42;
  return [P.x + (shX + tgt[0]) * P.s, P.y + (shY + tgt[1]) * P.s];
}
function world(ctx, t, o, blur = 0) {
  ctx.save();
  if (blur) ctx.filter = `blur(${blur}px)`;
  G.renderSet(ctx, WD, t, 2 * t, o);
  ctx.restore();
}
function office(ctx, t, o, blur = 0) {
  ctx.save();
  if (blur) ctx.filter = `blur(${blur}px)`;
  G.renderSet(ctx, OF, t, 2 * t, o);
  ctx.restore();
}
function shakeCtx(ctx, t, t0, amp, decay = 0.35) {
  if (t < t0) return;
  const a = amp * Math.exp(-(t - t0) / decay);
  ctx.translate(a * M.noise1(t * 40, 3), a * M.noise1(t * 40, 9));
}
// a held prop in a mitten (drawn in character units)
const newspaperProp = (c, x, y) => { c.save(); c.translate(x, y - 0.25); c.rotate(-0.15); c.fillStyle = '#F2ECDD'; c.fillRect(-0.22, -0.3, 0.44, 0.55); c.lineWidth = 0.03; c.strokeStyle = '#141414'; c.strokeRect(-0.22, -0.3, 0.44, 0.55); c.fillStyle = '#141414'; c.fillRect(-0.17, -0.24, 0.34, 0.06); c.lineWidth = 0.07; c.strokeStyle = '#17A398'; c.beginPath(); c.moveTo(-0.15, 0.1); c.bezierCurveTo(-0.05, -0.15, 0.1, -0.1, 0.0, 0.05); c.bezierCurveTo(-0.08, 0.15, 0.1, 0.18, 0.16, 0.1); c.stroke(); c.restore(); };
const scissorsProp = (k) => (c, x, y) => {
  c.save(); c.translate(x, y); c.rotate(-0.5);
  const a = 0.05 + (1 - k) * 0.4;
  for (const s of [-1, 1]) { c.save(); c.rotate(s * a); c.fillStyle = '#F2C230'; c.beginPath(); c.moveTo(0, -0.03); c.lineTo(0.75, -0.01); c.lineTo(0, 0.03); c.fill(); c.lineWidth = 0.025; c.strokeStyle = '#141414'; c.stroke(); c.beginPath(); c.arc(-0.12, s * 0.07, 0.08, 0, 7); c.lineWidth = 0.05; c.strokeStyle = '#F2C230'; c.stroke(); c.restore(); }
  c.restore();
};
const cardProp = (c, x, y) => { c.save(); c.translate(x + 0.05, y - 0.2); c.rotate(0.1); c.fillStyle = '#fff'; c.fillRect(-0.18, -0.24, 0.36, 0.42); c.lineWidth = 0.025; c.strokeStyle = '#141414'; c.strokeRect(-0.18, -0.24, 0.36, 0.42); c.fillStyle = '#999'; for (let i = 0; i < 4; i++) c.fillRect(-0.13, -0.16 + i * 0.08, 0.26, 0.025); c.restore(); };

// the crew dancing on top of the teal pipe (celebration + pull-out)
function crewOnPipe(ctx, t, cam) {
  for (const [n, x, ph] of [['redcap', 10.6, 0], ['bearded', 12.0, 1.3], ['yellowhat', 13.4, 2.1]]) {
    const p = proj(cam, x, WS.TEAL.y + WS.TEAL.r - 0.05, ZT), j = Math.abs(Math.sin(t * 7 + ph));
    if (p.z > 1 || p.s < 6) continue;
    drawChar(ctx, n, { x: p.x, y: p.y - j * p.s * 0.5, s: p.s, expr: 'smile', eyes: 'happy', mouth: 0.3 + 0.3 * j, armL: [-0.38, -0.7, 1], armR: [0.38, -0.7, 1], shadow: false });
  }
}

// ---------------------------------------------------------------- shots
// E1: the engineer's spot on the teal line (between two loops)
const E1 = [12, 0, ZT + 2.2];
const SHOTS = [
  // C01 hook: aerial over the chain of loops ("the giant python"), then the engineer
  [0, 2.2, (ctx, t, l, d) => {
    const k = E.outCubic(l / d);
    world(ctx, t, { cam: camLerp(k, [-78, 66, 2], [-38, 30, -14]), at: camLerp(k, [-8, 0, -52], [14, 0, -54]), fov: 52, roll: lerp(0.08, 0, k), tod: DAY, shadowAt: [-10, -50], shadowR: 70 });
  }],
  [2.2, 4.25, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [24, 6.5, -29], [22.5, 6.0, -30.5]), at: [4, 0.4, -55], fov: 38, tod: DAY, shadowAt: [12, -46], shadowR: 20 }, 2.5);
    const tap = t > 2.5 && t < 3.0 ? Math.abs(Math.sin((t - 2.5) * 18)) : 0;
    drawChar(ctx, 'engineer', { x: 540, y: feet('engineer', 470, 700), s: 470, turn: -0.15, expr: 'smirk', eyes: t > 3.0 ? 'open' : 'half', brow: -0.15, browR: t > 3.05 ? Math.min(1, (t - 3.05) * 6) : 0, blink: blink(t, 1),
      armL: [-0.22 - tap * 0.04, -0.66 + tap * 0.06, 1, -0.25], armR: [0.14, 0.62, 1], headTilt: -0.04 + Math.sin(t * 1.3) * 0.02 });
  }],
  // C02 the race: both lines grow across the desert, orange ahead
  [4.25, 8.79, (ctx, t, l, d) => {
    const k = ease(l / d);
    const g = E.outQuad(l / d), tealHead = lerp(-272, -215, g), orangeHead = lerp(-272, -140, g);
    world(ctx, t, { cam: camLerp(k, [-336, 142, -23], [-326, 134, -23]), at: [-190, 0, -23], fov: 46, tod: DAY, tealHead, orangeHead, shadowAt: [-240, -20], shadowR: 80 });
    const cam = WD.camera;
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
    // the 300 km ruler across the top
    const kr = I.sp(t, 4.4, M.SPRING.gentle);
    ctx.save(); ctx.globalAlpha = clamp(kr);
    const x0 = 110, x1 = 970, y = 330;
    ctx.beginPath(); ctx.roundRect(x0 - 30, y - 60, x1 - x0 + 60, 120, 60); ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.fill();
    ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.strokeStyle = '#D9CDB8'; ctx.beginPath(); ctx.moveTo(x0 + 20, y); ctx.lineTo(x1 - 20, y); ctx.stroke();
    const pr = (h) => clamp((h + 290) / 400);
    for (const [h, col, dy] of [[orangeHead, '#F2672A', -16], [tealHead, '#17A398', 16]]) {
      ctx.strokeStyle = col; ctx.beginPath(); ctx.moveTo(x0 + 20, y + dy); ctx.lineTo(lerp(x0 + 20, x1 - 20, pr(h)), y + dy); ctx.stroke();
    }
    const k3 = I.sp(t, 7.0, M.SPRING.bouncy);
    if (k3 > 0) { ctx.save(); ctx.translate(x1 - 60, y - 95); ctx.scale(k3, k3); I.outlinedText(ctx, '300 КМ', 0, 0, 78, '#FFD23F', '#141414', 0.16); ctx.restore(); }
    ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.moveTo(x1 - 20, y - 50); ctx.lineTo(x1 - 20, y + 50); ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
  }],
  // C03 prize + condition
  [8.79, 11.0, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [-6.5, 2.0, 16.5], [-6.0, 1.9, 15.4]), at: [-1, 1.5, 0], fov: 44, tod: DAY, shadowAt: [0, 8], shadowR: 20 }, 2.5);
    const up = clamp((t - 10.3) / 0.25);
    drawChar(ctx, 'rival', { x: 400, y: feet('rival', 430, 900), s: 430, turn: 0.25, expr: up > 0 ? 'grin' : 'smirk', pick: t * 5, armR: up > 0 ? [lerp(0.15, 0.42, up), lerp(0.6, -0.3, up), 1, 0.1] : [0.15, 0.6, 1], armL: [-0.2, 0.5, 1], bob: Math.sin(t * 3) * 0.01 });
    if (up > 0) { const [hx, hy] = handPos('rival', { x: 400, y: feet('rival', 430, 900), s: 430 }, 1, [0.42, -0.3]); ctx.save(); ctx.translate(hx, hy); ctx.scale(430, 430); ctx.beginPath(); ctx.roundRect(-0.03, -0.2, 0.07, 0.18, 0.03); ctx.fillStyle = '#141414'; ctx.fill(); ctx.restore(); }
    ctx.save(); ctx.translate(640, 420); ctx.scale(0.78, 0.78); I.prizeCard(ctx, t, 9.0, 0, 0); ctx.restore();
  }],
  [11.0, 13.83, (ctx, t, l, d) => {
    world(ctx, t, { cam: [-8, 2.0, 18], at: [0, 3.5, 0], fov: 46, tod: DAY, shadowAt: [-2, 8], shadowR: 25 }, 7);
    const k = I.sp(t, 11.05, M.SPRING.gentle);
    ctx.save(); ctx.globalAlpha = clamp(k); I.outlinedText(ctx, 'УСЛОВИЕ:', W / 2, 400 - (1 - Math.min(1, k)) * 60, 96, '#FFFFFF', '#141414', 0.16); ctx.restore();
    I.leakBoard(ctx, t, { t0: 11.0, day: [0, 30, 11.81], leaks: '00', color: '#E3B53A', x: W / 2, y: 760, drop: 12.5, dropText: '0 УТЕЧЕК' });
  }],
  // C04 the motto welded to the truck
  [13.83, 16.4, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [0.5, 2.6, 28], [4.5, 2.2, 23.5]), at: camLerp(k, [6, 1.6, 14], [7.5, 1.6, 15]), fov: 46, tod: DAY, shadowAt: [6, 14], shadowR: 20 });
    const cam = WD.camera;
    const wk = clamp((t - 13.9) / 1.4), bx = lerp(2.5, 7.2, E.outQuad(wk)), bz = lerp(18.2, 16.7, wk);
    const p = proj(cam, bx, 0, bz);
    const patting = t > 15.6;
    drawChar(ctx, 'rival', { x: p.x, y: p.y, s: p.s, turn: patting ? 0.6 : 0.4, step: wk < 1 ? t * 11 : null, expr: 'smirk', pick: t * 5,
      armR: patting ? [0.5, -0.25 + Math.abs(Math.sin(t * 9)) * 0.08, 1] : [0.15, 0.6, 1], armL: [-0.15, 0.6, 1] });
    if (t > 15.2 && t < 16.3) { const s = proj(cam, 10.2, 2.25, 15.3); I.sparks(ctx, t, s.x, s.y, 24, 3); }
  }],
  [16.4, 18.37, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [9.7, 2.0, 22.8], [9.3, 1.92, 21.0]), at: [9.15, 1.85, 15.27], fov: 40, tod: DAY, shadowAt: [9, 15], shadowR: 12 });
    // a glint sweeps the plate as the motto is spoken
    const g = prog(t, 16.75, 17.5);
    if (g > 0 && g < 1) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const x = lerp(-200, W + 200, g), grd = ctx.createLinearGradient(x - 120, 0, x + 120, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.55)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd; ctx.fillRect(0, 500, W, 900); ctx.restore();
    }
  }],
  // C05 "like a ruler": low along the blade-straight orange line, crew marching
  [18.37, 22.17, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [-34, 1.3, 3.7], [-30, 1.25, 3.6]), at: camLerp(k, [60, 0.9, 0.2], [70, 0.9, 0.2]), fov: 46, tod: DAY, shadowAt: [-10, 2], shadowR: 30 });
    const cam = WD.camera;
    for (let i = 2; i >= 0; i--) {
      const x = -19 - (t - 18.37) * 1.2 + i * 3.2, p = proj(cam, x, 0, 4.8);
      if (p.z < 1) drawChar(ctx, 'crew', { x: p.x, y: p.y, s: p.s, turn: -0.35, step: t * 9.5, expr: 'frown', brow: -0.6, armL: [-0.2, 0.55 + Math.sin(t * 9.5) * 0.08, 1], armR: [0.2, 0.55 - Math.sin(t * 9.5) * 0.08, 1] });
    }
    I.noTurns(ctx, t, 21.03, 820, 640, 0.9);
  }],
  // C06 the boss spots the winding line far away
  [22.17, 25.2, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [-6, 9, 14], [-7, 9.5, 13]), at: [-43, 1.0, -53], fov: 30, tod: DAY, shadowAt: [-14, -40], shadowR: 40 });
    drawChar(ctx, 'rival', { x: 240, y: feet('rival', 400, 900), s: 400, turn: 0.75, expr: t > 23.6 ? 'line' : 'smirk', pick: t * 4, armR: [0.24, -0.6, 1, 0.15], armL: [-0.15, 0.6, 1], headTilt: 0.05 });
    const kq = I.sp(t, 23.65, M.SPRING.bouncy);
    if (kq > 0) { ctx.save(); ctx.translate(430, 860); ctx.scale(kq, kq); ctx.rotate(0.12); I.outlinedText(ctx, '?', 0, 0, 220, '#FFD23F', '#141414', 0.14); ctx.restore(); }
    { const q = proj(WD.camera, -36.5, 1.2, -55); I.redArrow(ctx, prog(t, 24.0, 24.6), 470, 1180, q.x - 60, q.y + 70, 90); }
  }],
  [25.2, 27.57, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [-3.5, 1.8, 14.5], [-3.0, 1.75, 13.6]), at: [3, 1.5, 2], fov: 42, tod: DAY, shadowAt: [0, 8], shadowR: 20 }, 2.5);
    const laugh = t > 27.15;
    drawChar(ctx, 'rival', { x: 560, y: feet('rival', 470, 730), s: 470, turn: -0.2, expr: laugh ? 'laugh' : 'smirk', mouth: laugh ? 0.5 + 0.3 * Math.abs(Math.sin(t * 16)) : talk(t, 25.35, 27.2), pick: t * 6,
      armL: [-0.05, 0.42, 1, -0.1], armR: laugh ? [0.3, -0.1, 1] : [0.38, 0.1 + Math.sin(t * 4) * 0.05, 1], bob: laugh ? Math.abs(Math.sin(t * 16)) * 0.03 : 0 });
  }],
  // C07 the youngest engineer: calm, arms crossed, the camera circles him
  [27.57, 31.29, (ctx, t, l, d) => {
    const a = lerp(-0.25, 0.35, ease(l / d)), r = 24;
    world(ctx, t, { cam: [6 + Math.sin(a) * r, 6.5, -55 + Math.cos(a) * r], at: [6, 0.6, -55], fov: 38, tod: DAY, shadowAt: [12, -46], shadowR: 20 }, 2.5);
    drawChar(ctx, 'engineer', { x: 540, y: feet('engineer', 450, 720), s: 450, turn: -a * 0.9, expr: 'smile', eyes: 'closed', brow: 0.1, armL: [0.42, 0.3, 1, -0.05], armR: [-0.42, 0.22, 1, 0.05], headTilt: Math.sin(t * 1.2) * 0.03 });
  }],
  // C08 the old boss goes purple
  [31.29, 35.59, (ctx, t, l, d) => {
    const k = ease(l / d);
    office(ctx, t, { cam: camLerp(k, [0.5, 1.5, 3.1], [0.25, 1.45, 2.5]), at: [0, 1.3, -2.6], fov: 58, board: (c, w, h) => I.raceChart(c, w, h, 1, 0) }, 1.5);
    const pk = clamp((t - 32.45) / 0.8), face = M.mix('#FFFFFF', '#8E4FC9', pk), shade = M.mix('#E3E6EA', '#6C34A8', pk), must = M.mix('#E4E6EA', '#6A5A78', pk);
    const shouting = t > 33.35;
    const P = { x: 400, y: feet('oldboss', 430, 820), s: 430, turn: 0.35, face, faceShade: shade, mustache: must, brow: lerp(-0.4, -1, pk), expr: shouting ? 'shout' : 'frown', mouth: talk(t, 33.35, 35.4), blink: blink(t, 2),
      armR: shouting ? [0.36, -0.55 + Math.sin(t * 14) * 0.08, 1] : [0.2, 0.5, 1], armL: [-0.25, 0.4, 1], bob: shouting ? Math.abs(Math.sin(t * 7)) * 0.02 : 0 };
    drawChar(ctx, 'engineer', { x: 880, y: feet('engineer', 300, 1000), s: 300, turn: -0.5, expr: 'smirk', eyes: 'half', blink: blink(t, 4), armL: [-0.1, 0.6, 1], armR: [0.1, 0.6, 1] });
    drawChar(ctx, 'oldboss', P);
    steam(ctx, 400, 820 - 120, 430, t, clamp((t - 33.2) / 0.4));
  }],
  // C09 month 5: calendar, the race chart, the purple boss
  [35.59, 36.75, (ctx, t) => {
    office(ctx, t, { cam: [0, 1.5, 2.6], at: [0, 1.4, -2.6], fov: 58, board: (c, w, h) => I.raceChart(c, w, h, 1, 0) }, 8);
    I.calendar(ctx, t, 35.8, 'МЕСЯЦ 5', 'МЕСЯЦ 4', W / 2, 860);
  }],
  [36.75, 39.45, (ctx, t, l, d) => {
    const k = ease(l / d);
    office(ctx, t, { cam: camLerp(k, [-0.9, 1.55, 0.6], [-1.0, 1.55, 0.2]), at: [-1.25, 1.55, -2.6], fov: 48, board: (c, w, h) => I.raceChart(c, w, h, clamp((t - 36.75) / 0.6), prog(t, 37.3, 38.7)) });
  }],
  [39.45, 41.45, (ctx, t) => {
    ctx.save(); shakeCtx(ctx, t, 39.45, 18); shakeCtx(ctx, t, 40.05, 14);
    office(ctx, t, { cam: [0.6, 1.05, 2.3], at: [0, 1.55, -2.6], fov: 60, board: (c, w, h) => I.raceChart(c, w, h, 1, 1) }, 2);
    ctx.restore();
    const stomp = Math.abs(Math.sin((t - 39.45) * 5.2));
    drawChar(ctx, 'oldboss', { x: 540, y: feet('oldboss', 500, 800), s: 500, face: '#8E4FC9', faceShade: '#6C34A8', mustache: '#6A5A78', brow: -1, expr: 'shout', mouth: talk(t, 39.55, 41.3), bob: stomp * 0.05,
      armL: [-0.36, -0.6 + stomp * 0.1, 1], armR: [0.36, -0.6 + (1 - stomp) * 0.1, 1], stance: 0.05 });
    steam(ctx, 540, 800 - 150, 500, t, 1);
  }],
  // C10 newspapers + the foremen
  [41.45, 43.8, (ctx, t) => {
    world(ctx, t, { cam: [6, 1.8, -34], at: [0, 1.5, -46], fov: 46, tod: DAY, shadowAt: [0, -40], shadowR: 20 }, 8);
    I.newspaper(ctx, t, 41.55, W / 2, 900, 1);
  }],
  [43.8, 46.19, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [7, 1.3, -27], [6.5, 1.25, -28]), at: [-4, 2.4, -46], fov: 50, tod: DAY, shadowAt: [0, -38], shadowR: 20 }, 2);
    drawChar(ctx, 'engineer', { x: 545, y: feet('engineer', 270, 1010), s: 270, turn: 0, expr: 'line', eyes: 'half', blink: blink(t, 6), armL: [-0.1, 0.6, 1], armR: [0.1, 0.6, 1] });
    const m1 = talk(t, 44.65, 45.3), m2 = talk(t, 45.1, 46.1);
    drawChar(ctx, 'bearded', { x: 165, y: feet('bearded', 350, 820), s: 350, turn: 0.45, brow: -0.8, expr: 'frown', mouth: m1, blink: blink(t, 3), armR: [0.42, -0.25, 1, 0.1, newspaperProp], armL: [-0.15, 0.55, 1], lean: 0.05 });
    drawChar(ctx, 'yellowhat', { x: 920, y: feet('yellowhat', 350, 850), s: 350, turn: -0.45, brow: -0.8, expr: 'frown', mouth: m2, blink: blink(t, 5), armL: [-0.4, -0.05, 1], armR: [0.15, 0.5, 1], lean: -0.05 });
  }],
  // C11 a handful of sand
  [46.19, 50.93, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [23, 5.5, -30], [21.5, 5.0, -31.5]), at: [5, 0.5, -55], fov: 38, tod: todMix(DAY, SUNSET, 0.35), shadowAt: [12, -46], shadowR: 20 }, 2.5);
    const P = { x: 560, y: feet('engineer', 470, 720), s: 470, turn: -0.2, expr: 'calm', eyes: 'closed', brow: 0.15, mouth: talk(t, 48.3, 50.6, 0.8), armR: [0.28, -0.42, 1, 0.1], armL: [-0.1, 0.55, 1], headTilt: -0.03 };
    drawChar(ctx, 'engineer', P);
    const [hx, hy] = handPos('engineer', P, 1, [0.28, -0.42]);
    I.sandStream(ctx, t, hx + 6, hy + 25, 470, clamp((t - 46.6) / 0.3));
  }],
  // C12 month 7: the rival finishes first
  [50.93, 52.1, (ctx, t) => {
    world(ctx, t, { cam: [-6, 2, 20], at: [4, 1.5, 4], fov: 46, tod: DAY, shadowAt: [0, 8], shadowR: 25 }, 8);
    I.calendar(ctx, t, 51.12, 'МЕСЯЦ 7', 'МЕСЯЦ 6', W / 2, 860);
  }],
  [52.1, 55.21, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [-7, 1.85, 15.5], [-6.5, 1.8, 14.6]), at: [0, 1.6, 2], fov: 44, tod: DAY, shadowAt: [0, 8], shadowR: 20 }, 2.5);
    const cut = clamp((t - 52.62) / 0.12), after = t > 52.75;
    drawChar(ctx, 'rival', { x: 560, y: feet('rival', 440, 760), s: 440, turn: 0.05, expr: after ? 'laugh' : 'grin', mouth: after ? 0.4 + 0.3 * Math.abs(Math.sin(t * 14)) : 0, pick: t * 6,
      armR: [0.45, lerp(-0.25, 0.05, cut), 1, 0.1, scissorsProp(cut)], armL: after ? [-0.4, -0.55, 1] : [-0.2, 0.5, 1] });
    // ribbon across the frame
    if (!after) { ctx.fillStyle = '#E03A2A'; ctx.fillRect(0, 1480, W, 46); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 1484, W, 8); }
    else for (const s of [-1, 1]) {
      const f = clamp((t - 52.75) / 0.6);
      const a = E.outBack(f, 1.6) * 1.05;
      ctx.save(); ctx.translate(s < 0 ? 0 : W, 1480); ctx.rotate(s < 0 ? a : -a);
      ctx.fillStyle = '#E03A2A'; ctx.fillRect(s < 0 ? 0 : -W / 2, 0, W / 2, 46); ctx.restore();
    }
    I.confetti(ctx, t, 52.7, 140);
    I.gauge(ctx, t, 53.75, clamp((t - 53.9) / 0.9) * 0.78, 820, 560, 160, 'НЕФТЬ');
  }],
  // C13 +50 at noon, frost at midnight
  [55.21, 58.97, (ctx, t) => {
    const n = prog(t, 57.45, 58.1), tod = n < 0.5 ? todMix(NOON, SUNSET, n * 2) : todMix(SUNSET, NIGHT, n * 2 - 1);
    tod.sunDir = n < 0.5 ? [lerp(0.12, -0.8, n * 2), lerp(0.95, 0.15, n * 2), -0.4] : [-0.4, 0.55, -0.7];
    world(ctx, t, { cam: [-22, 6.5, 32], at: [12, 1.2, 0], fov: 46, tod, shadowAt: [0, 10], shadowR: 40 });
    const v = t < 57.7 ? lerp(24, 50, E.outCubic(prog(t, 56.0, 56.9))) : lerp(50, -5, E.outCubic(prog(t, 57.72, 58.2)));
    I.thermometer(ctx, t, 55.3, v, 235, 1020, 1);
    const hot = t < 57.7, cold = t > 58.0;
    const bx = 780 + (cold ? M.noise1(t * 30, 4) * 6 : 0), by = feet('rival', 380, 900);
    drawChar(ctx, 'rival', { x: bx, y: by, s: 380, turn: -0.2, expr: hot ? 'teeth' : 'frown', pick: t * 3, face: cold ? '#DCEBFF' : '#FFFFFF', faceShade: cold ? '#B8CDEB' : '#E3E6EA',
      armL: cold ? [0.3, 0.2, 1] : [-0.3, -0.2, 1], armR: cold ? [-0.3, 0.25, 1] : [0.2, 0.55, 1], squash: cold ? 0.02 : 0 });
    I.sweat(ctx, t, bx, 900 - 160, 380, hot ? clamp((t - 56.3) / 0.3) : 0);
    I.shiver(ctx, t, bx, 900 + 60, 380, cold ? 1 : 0);
  }],
  // C14 steel grows in heat, shrinks in cold, but the anchors hold it
  [58.97, 63.11, (ctx, t, l, d) => {
    const heat = prog(t, 59.4, 60.2) * (1 - prog(t, 60.4, 60.7)), cold = prog(t, 60.5, 61.0) * (1 - prog(t, 61.5, 61.7));
    const trap = prog(t, 61.6, 62.0);
    const bow = heat * 0.9 + trap * 0.45 * Math.sin((t - 61.6) * 9) * (1 - prog(t, 62.6, 63.1));
    const tod = cold > 0.3 ? todMix(DAY, NIGHT, cold * 0.8) : DAY;
    world(ctx, t, { cam: camLerp(ease(l / d), [-14, 10, 16], [-11, 9, 14.5]), at: [36, 0.5, -1], fov: 46, tod, bow, tight: cold * 0.7, anchors: true, orangeHead: 1e5, truck: false, shadowAt: [36, 0], shadowR: 35 });
    const cam = WD.camera, a = proj(cam, 12, 1.0, 0), b = proj(cam, 60, 1.0, 0), m = proj(cam, 36, 1.0, 0);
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
    for (const p of [a, b]) {   // the anchors hold: red locks pulse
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
    world(ctx, t, { cam: camLerp(ease(l / d), [-12, 5, 11], [-9, 4.4, 9.5]), at: [40, 1.0, -3], fov: 40, tod: NOON, truck: false, bow, anchors: true, shadowAt: [0, 0], shadowR: 60 });
    I.sunMoon(ctx, 160, 420, 70, true, I.sp(t, 63.25, M.SPRING.bouncy));
  }],
  [64.95, 66.85, (ctx, t, l, d) => {
    world(ctx, t, { cam: camLerp(ease(l / d), [-22, 3.4, 12], [-18, 3.0, 10]), at: [40, 0.9, 0], fov: 44, tod: NIGHT, tight: 1, anchors: true, truck: false, shadowAt: [0, 0], shadowR: 40 });
    I.sunMoon(ctx, 160, 420, 70, false, I.sp(t, 65.05, M.SPRING.bouncy));
  }],
  [66.85, 69.17, (ctx, t, l, d) => {
    const tense = clamp((t - 66.85) / 1.65);
    ctx.save(); shakeCtx(ctx, t, 68.5, 34, 0.5);
    if (t < 68.5) ctx.translate(M.noise1(t * 60, 2) * tense * 5, M.noise1(t * 60, 7) * tense * 5);
    world(ctx, t, { cam: camLerp(ease(l / d), [29, 1.9, 8.2], [30.5, 1.7, 7.0]), at: [36, 0.95, 0], fov: 42, tod: DAWN, tight: 0.6 + tense * 0.8, bow: t > 68.5 ? 0.6 : 0, burst: t > 68.4 ? 68.45 : undefined, geysers: 1, anchors: true, shadowAt: [36, 0], shadowR: 20 });
    ctx.restore();
    if (t > 67.6 && t < 68.5) { // creak marks around the seam
      const cam = WD.camera, p = proj(cam, 36, 1.0, 0);
      ctx.strokeStyle = '#141414'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) { const a = -2.2 + i * 0.5 + Math.sin(t * 30) * 0.05, r0 = 120, r1 = 170; ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0); ctx.lineTo(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1); ctx.stroke(); }
    }
    const fl = prog(t, 68.5, 68.62);
    if (fl > 0 && fl < 1) { ctx.fillStyle = `rgba(255,248,230,${1 - fl})`; ctx.fillRect(0, 0, W, H); }
  }],
  // C16 dozens of seams pop; oil rains on the victory speech
  [69.17, 71.2, (ctx, t, l, d) => {
    world(ctx, t, { cam: camLerp(ease(l / d), [-74, 13, 44], [-66, 12, 40]), at: [10, 4, -5], fov: 46, tod: todMix(DAWN, DAY, 0.3), burst: 68.45, bow: 0.6, anchors: true, shadowAt: [-20, 0], shadowR: 60 });
  }],
  [71.2, 74.19, (ctx, t, l, d) => {
    world(ctx, t, { cam: [-9, 2.4, 19], at: [4, 4.5, 0], fov: 46, tod: todMix(DAWN, DAY, 0.4), burst: 68.45, bow: 0.6, shadowAt: [0, 4], shadowR: 30 }, 2);
    const oil = clamp((t - 72.45) / 0.5);
    // oil rain in front
    if (t > 72.2) for (let i = 0; i < 70; i++) {
      const ph = ((t * 1.6 + M.hash01(i, 81)) % 1), x = M.hash01(i, 82) * W, y = -100 + ph * (H + 200);
      ctx.fillStyle = '#1A120D'; ctx.beginPath(); ctx.ellipse(x, y, 9, 22, 0, 0, Math.PI * 2); ctx.fill();
    }
    drawChar(ctx, 'rival', { x: 560, y: feet('rival', 440, 780), s: 440, turn: 0, expr: oil > 0.3 ? 'shock' : 'grin', mouth: oil > 0.3 ? 0.4 : 0, pick: t * 5, noPick: oil > 0.6, oil, glint: 'rgba(255,214,160,0.95)',
      armL: [-0.28, -0.1, 1, -0.1, cardProp], armR: oil > 0.3 ? [0.35, -0.5, 1] : [0.3, 0.1, 1] });
    // podium in front of him
    ctx.save(); ctx.translate(W / 2, 1640);
    ctx.beginPath(); ctx.moveTo(-260, 0); ctx.lineTo(260, 0); ctx.lineTo(220, 380); ctx.lineTo(-220, 380); ctx.closePath(); ctx.fillStyle = '#F2672A'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#141414'; ctx.stroke();
    ctx.fillStyle = '#C85A12'; ctx.fillRect(-260, 0, 520, 40); ctx.strokeRect(-260, 0, 520, 40);
    ctx.fillStyle = '#fff'; ctx.font = `900 64px ${I.DISPLAY}`; ctx.textAlign = 'center'; ctx.fillText('SHARPEDGE', 0, 150);
    ctx.font = `900 44px ${I.DISPLAY}`; ctx.fillText('ПОБЕДА!', 0, 220);
    if (oil > 0) { ctx.fillStyle = 'rgba(26,18,13,0.9)'; for (let i = 0; i < 9; i++) { const x = -230 + i * 56, h = oil * (60 + M.hash01(i, 91) * 220); ctx.beginPath(); ctx.roundRect(x, -10, 34, h, 17); ctx.fill(); } }
    ctx.restore();
    // oil sheet over his body
  }],
  // C17 the engineer's loops just breathe: open by day, close by night
  [74.19, 79.75, (ctx, t, l, d) => {
    const k = ease(l / d);
    const day = t < 78.55;
    const breath = t < 77.2 ? Math.sin((t - 74.19) * 2.1) * 0.5 : t < 78.6 ? lerp(Math.sin((77.2 - 74.19) * 2.1) * 0.5, 1, E.outBack(prog(t, 77.25, 77.9), 1.3)) : lerp(1, -1, E.outBack(prog(t, 78.65, 79.3), 1.3));
    const tod = day ? DAY : NIGHT;
    world(ctx, t, { cam: camLerp(k, [-40, 24, 2], [-30, 22, -2]), at: camLerp(k, [10, 0, -54], [18, 0, -54]), fov: 40, tod, breath, shadowAt: [0, -52], shadowR: 50 });
    I.sunMoon(ctx, 160, 420, 70, true, I.sp(t, 77.3, M.SPRING.bouncy) * (t < 78.6 ? 1 : 0));
    I.sunMoon(ctx, 160, 420, 70, false, I.sp(t, 78.68, M.SPRING.bouncy));
  }],
  // C18 thirty days, not a drop. The giant python.
  [79.75, 81.7, (ctx, t) => {
    world(ctx, t, { cam: [16, 2.2, -36], at: [10, 1.5, -47], fov: 46, tod: todMix(DAY, SUNSET, 0.6), shadowAt: [12, -46], shadowR: 25 }, 7);
    I.leakBoard(ctx, t, { t0: 79.75, day: [29, 30, 79.95], leaks: '00', color: '#1C8C86', ink: '#FFFFFF', x: W / 2, y: 780, check: 81.1 });
  }],
  [81.7, 84.5, (ctx, t, l, d) => {
    const k = ease(l / d);
    world(ctx, t, { cam: camLerp(k, [12.3, 1.5, -39.9], [12.0, 1.45, -40.4]), at: [12, 2.8, -46], fov: 50, tod: todMix(DAY, SUNSET, 0.6), shadowAt: [12, -46], shadowR: 15 });
    const cam = WD.camera;
    crewOnPipe(ctx, t, WD.camera);
    const hy = 1180, bob = (ph) => Math.abs(Math.sin(t * 6 + ph)) * 0.04;
    drawChar(ctx, 'oldboss', { x: 270, y: feet('oldboss', 380, hy), s: 380, turn: 0.3, expr: 'laugh', eyes: 'happy', brow: 0.4, mouth: 0.4 + 0.2 * Math.abs(Math.sin(t * 12)), armL: [-0.45, -0.55, 1], armR: [0.45, -0.55, 1], bob: bob(0.4) });
    drawChar(ctx, 'engineer', { x: 790, y: feet('engineer', 380, hy - 30), s: 380, turn: -0.25, expr: 'smile', eyes: 'half', brow: 0.1, armL: [0.42, 0.3, 1, -0.05], armR: [-0.42, 0.22, 1, 0.05], blink: blink(t, 7) });
    I.confetti(ctx, t, 81.75, 120);
  }],
  [84.5, 88.0, (ctx, t, l) => {
    const k = E.inOutCubic(clamp(l / 3.0));
    world(ctx, t, { cam: camLerp(k, [14, 4.5, -31], [-46, 76, 36]), at: camLerp(k, [12, 1.6, -46], [24, 0, -62]), fov: lerp(46, 52, k), tod: todMix(DAY, SUNSET, lerp(0.6, 0.8, k)), shadowAt: [10, -50], shadowR: lerp(25, 90, k) });
    crewOnPipe(ctx, t, WD.camera);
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
    WD = WS.worldSet(); OF = officeSet();
  },
  draw(ctx, u, t) {
    M.fill(ctx, '#000');
    const shot = SHOTS.find((s) => t >= s[0] && t < s[1]) || SHOTS[SHOTS.length - 1];
    shot[2](ctx, t, t - shot[0], shot[1] - shot[0]);
    for (const B of BANNERS) I.banner(ctx, t, B);
    if (t < 85.0) I.subtitles(ctx, t, TL.words, t >= 81.7 && t < 84.5 ? 1740 : 1365);
  },
  post(ctx) {
    // soft vignette (after the blur accumulation so it never smears)
    const g = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.35, W / 2, H * 0.5, H * 0.78);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,10,0,0.28)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  },
});
