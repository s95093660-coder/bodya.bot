// chars.js: every character of «Семечко императора», drawn flat in 2-D like the original: thick ink
// outline, flat fills, round white heads, capsule bodies, stick limbs, sign-language faces.
// Pure functions of the pose passed in.
//
//   drawChar(ctx, kind, P)
//   kind  'boy' | 'kid' | 'neighbour' | 'emperor' | 'mom' | 'dad' | 'minister' | 'guard' | 'cook' | 'cat'
//   P.x, P.y   feet centre on screen (px);  P.s  head diameter (px)
//   P.expr     'dot' | 'smile' | 'happy' | 'laugh' | 'spiral' | 'O' | 'grit' | 'strain' | 'sad' | 'sob'
//              | 'smug' | 'stern' | 'shout' | 'sleepy' | 'glow' | 'talk' | 'calm'
//   P.armL / P.armR   hand target [dx, dy] in head units from the shoulder (screen-left / -right arm)
//   P.walk     walk phase (radians) or undefined;  P.lean radians;  P.bob  vertical bounce (head units)
//   P.turn     -1..1 shifts the face toward screen-left/right (3/4 view);  P.back true: seen from behind
//   P.robe, P.belt, P.hair ('bun' | 'twin')  for kids;  P.t  film time (spirals spin, hair strands shake)
//   P.tears    0..1 tear-stream length (sob);  P.tear  single tear 0..1;  P.sweat  0..1;  P.strands 0..1
//   P.mouth    0..1 talk opening (adds to the expression's mouth)
import * as M from '../lib/motion.js';

export const INK = '#151214';
const TAU = Math.PI * 2;
export const COL = {
  head: '#F7EEDD', headE: '#FCFAEE', hairShine: '#8A8A8A', band: '#D2261C',
  boyRobe: '#4373A8', boyRobeD: '#335C8C', collar: '#FFF7EA', belt: '#94532A', patch: '#C3A373',
  blush: '#F4A3A0', tear: '#7EC8F2', mouthIn: '#8E1E2A', tongue: '#F07C86',
  empRobe: '#3D2C45', empRobeD: '#2B1F33', sashR: '#D9442F', sashY: '#F2B233', empBelt: '#F98F7C', gold: '#F2C14E', emblem: '#F7D35A', jewel: '#D8262A',
  nbRobe: '#E8231B', nbRobeD: '#A3171A', nbGold: '#F2B848', nbBand: '#3DAA4A', nbBelt: '#1E1B3A',
  momDress: '#8E5A88', momDressD: '#6F4269', apron: '#FBE8C4', pin: '#C48A4E',
  dadRobe: '#CF9F62', dadRobeD: '#B5854A', dadCap: '#A8743F', dadBelt: '#7A5435',
  minRobe: '#5F8C63', minRobeD: '#4A7350', mail: '#9AA0A6', mailD: '#6E747A', plume: '#D8262A',
  cookApron: '#F4C78A', cookCloth: '#8A5A3A', cat: '#EF7A30', catD: '#C9561C', catChest: '#FBE6C8',
};
export const KID_ROBES = ['#3FB0A6', '#EC7FA0', '#F5C53A', '#5DB35A', '#8E6CC8', '#F28C3A', '#E2372B', '#5DA9E9'];
const darker = (hex, k = 0.8) => { const [r, g, b] = M.hexRgb(hex); return `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`; };

// ---------------------------------------------------------------- primitives
const LW = 0.045;   // outline width in head units (head = 1)
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, TAU); }
function ink(c, lw = LW) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function fi(c, col, lw = LW) { c.fillStyle = col; c.fill(); if (lw) ink(c, lw); }
function line(c, x0, y0, x1, y1, lw = LW, col = INK) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.stroke(); }
function stick(c, x0, y0, x1, y1, bend = 0, lw = 0.05) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx - (dy / L) * bend, my + (dx / L) * bend, x1, y1);
  c.lineWidth = lw; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
}
function hand(c, x, y, r = 0.055) { ell(c, x, y, r, r); c.fillStyle = INK; c.fill(); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }
// capsule / bean body: bottom wider than top, round corners
function bean(c, cx, yTop, yBot, wTop, wBot, rTop = 0.26, rBot = 0.22) {
  const xt = wTop / 2, xb = wBot / 2;
  c.beginPath();
  c.moveTo(cx - xt + rTop, yTop);
  c.lineTo(cx + xt - rTop, yTop);
  c.quadraticCurveTo(cx + xt, yTop, cx + xt + (xb - xt) * 0.08, yTop + rTop);
  c.lineTo(cx + xb, yBot - rBot);
  c.quadraticCurveTo(cx + xb, yBot, cx + xb - rBot, yBot);
  c.lineTo(cx - xb + rBot, yBot);
  c.quadraticCurveTo(cx - xb, yBot, cx - xb, yBot - rBot);
  c.lineTo(cx - xt - (xb - xt) * 0.08, yTop + rTop);
  c.quadraticCurveTo(cx - xt, yTop, cx - xt + rTop, yTop);
  c.closePath();
}
// bell robe (emperor, minister, mom)
function bell(c, cx, yTop, yBot, wTop, wBot, flare = 0.12) {
  const xt = wTop / 2, xb = wBot / 2;
  c.beginPath();
  c.moveTo(cx - xt, yTop + 0.1);
  c.quadraticCurveTo(cx - xt, yTop, cx - xt + 0.12, yTop);
  c.lineTo(cx + xt - 0.12, yTop);
  c.quadraticCurveTo(cx + xt, yTop, cx + xt, yTop + 0.1);
  c.bezierCurveTo(cx + xt + 0.02, (yTop + yBot) / 2, cx + xb - flare, yBot - 0.3, cx + xb, yBot - 0.04);
  c.quadraticCurveTo(cx + xb, yBot, cx + xb - 0.06, yBot);
  c.lineTo(cx - xb + 0.06, yBot);
  c.quadraticCurveTo(cx - xb, yBot, cx - xb, yBot - 0.04);
  c.bezierCurveTo(cx - xb + flare, yBot - 0.3, cx - xt - 0.02, (yTop + yBot) / 2, cx - xt, yTop + 0.1);
  c.closePath();
}
function spiral(c, x, y, r, rot, col = INK, lw = 0.028) {
  c.save(); c.translate(x, y); c.rotate(rot);
  ell(c, 0, 0, r, r); c.fillStyle = '#fff'; c.fill(); ink(c, lw);
  c.beginPath();
  const turns = 3.2, n = 64;
  for (let i = 0; i <= n; i++) { const a = (i / n) * turns * TAU, rr2 = (i / n) * r * 0.9; const px = Math.cos(a) * rr2, py = Math.sin(a) * rr2; if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.lineWidth = lw; c.strokeStyle = col; c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- faces
// (cx, cy) head centre, r head radius = 0.5. Features scale with `fs` (face size factor).
function face(c, P, cx, cy, o = {}) {
  const e = P.expr || 'dot', t = P.t || 0, turn = (P.turn || 0) * 0.16;
  const fx = cx + turn, ex = (o.eyeX ?? 0.15) * (1 - Math.abs(P.turn || 0) * 0.15), ey = cy + (o.eyeY ?? 0.03), my = cy + (o.mouthY ?? 0.2);
  const blink = P.blink || 0;
  const eyes = (kind) => {
    for (const s of [-1, 1]) {
      const x = fx + s * ex;
      if (kind === 'dot') {
        if (blink > 0.5) line(c, x - 0.04, ey, x + 0.04, ey, 0.03);
        else { ell(c, x, ey, 0.04, 0.045); c.fillStyle = INK; c.fill(); }
      } else if (kind === 'happy') { c.beginPath(); c.moveTo(x - 0.06, ey + 0.025); c.lineTo(x, ey - 0.035); c.lineTo(x + 0.06, ey + 0.025); ink(c, 0.034); }
      else if (kind === 'squeeze') { c.beginPath(); c.moveTo(x - s * 0.06, ey - 0.04); c.lineTo(x + s * 0.03, ey); c.lineTo(x - s * 0.06, ey + 0.04); ink(c, 0.034); }
      else if (kind === 'spiral') spiral(c, x, ey - 0.01, 0.105, s * t * 6, INK, 0.022);
      else if (kind === 'glow') { c.save(); c.shadowColor = '#fff'; c.shadowBlur = 0.15; spiral(c, x, ey - 0.01, 0.11, s * t * 6, '#999', 0.02); c.restore(); }
      else if (kind === 'big') { ell(c, x, ey, 0.065, 0.075); c.fillStyle = INK; c.fill(); ell(c, x - 0.02, ey - 0.03, 0.022, 0.022); c.fillStyle = '#fff'; c.fill(); }
      else if (kind === 'half') { ell(c, x, ey + 0.012, 0.042, 0.03); c.fillStyle = INK; c.fill(); line(c, x - 0.07, ey - 0.012, x + 0.07, ey - 0.012, 0.034); }
      else if (kind === 'closed') { c.beginPath(); c.moveTo(x - 0.055, ey); c.quadraticCurveTo(x, ey + 0.035, x + 0.055, ey); ink(c, 0.032); }
    }
  };
  const brows = (tilt, lift = 0, w = 0.075, th = 0.035) => {
    for (const s of [-1, 1]) {
      const x = fx + s * ex, y = ey - 0.1 - lift;
      c.save(); c.translate(x, y); c.rotate(-tilt * s);
      line(c, -w, 0, w, 0, th); c.restore();
    }
  };
  const mouthArc = (w = 0.06, d = 0.03) => { c.beginPath(); c.moveTo(fx - w, my); c.quadraticCurveTo(fx, my + d * 2, fx + w, my); ink(c, 0.03); };
  const mouthOpen = (w, h) => {   // D-shaped open smile
    c.beginPath(); c.moveTo(fx - w, my - 0.01); c.lineTo(fx + w, my - 0.01); c.quadraticCurveTo(fx + w, my + h * 1.15, fx, my + h); c.quadraticCurveTo(fx - w, my + h * 1.15, fx - w, my - 0.01); c.closePath();
    c.fillStyle = COL.mouthIn; c.fill();
    c.save(); c.clip(); ell(c, fx, my + h * 0.95, w * 0.6, h * 0.4); c.fillStyle = COL.tongue; c.fill(); c.restore();
    c.beginPath(); c.moveTo(fx - w, my - 0.01); c.lineTo(fx + w, my - 0.01); c.quadraticCurveTo(fx + w, my + h * 1.15, fx, my + h); c.quadraticCurveTo(fx - w, my + h * 1.15, fx - w, my - 0.01); c.closePath(); ink(c, 0.03);
  };
  const teeth = (w, h) => {
    rr(c, fx - w, my - h / 2 + 0.02, w * 2, h, h * 0.35); c.fillStyle = '#fff'; c.fill(); ink(c, 0.028);
    c.save(); rr(c, fx - w, my - h / 2 + 0.02, w * 2, h, h * 0.35); c.clip();
    line(c, fx - w, my + 0.02, fx + w, my + 0.02, 0.018);
    for (let i = 1; i < 6; i++) { const x = fx - w + (i * 2 * w) / 6; line(c, x, my - h / 2 + 0.02, x, my + h / 2 + 0.02, 0.018); }
    c.restore();
  };
  const O = (r = 0.045) => { ell(c, fx, my + 0.02, r * 0.85, r); c.fillStyle = INK; c.fill(); };
  const talk = P.mouth || 0;
  switch (e) {
    case 'dot': eyes('dot'); if (talk > 0.15) mouthOpen(0.05, 0.03 + talk * 0.06); else mouthArc(0.05, 0.015); break;
    case 'smile': eyes('dot'); mouthArc(0.08, 0.035); break;
    case 'calm': eyes('dot'); line(c, fx - 0.045, my + 0.01, fx + 0.045, my + 0.01, 0.028); break;
    case 'happy': eyes('happy'); mouthOpen(0.1, 0.09 + talk * 0.04); break;
    case 'laugh': eyes('happy'); mouthOpen(0.15, 0.16 + talk * 0.05); break;
    case 'talk': eyes('happy'); mouthOpen(0.09, 0.05 + 0.08 * Math.abs(Math.sin(t * 22))); break;
    case 'spiral': eyes('spiral'); O(0.05); break;
    case 'glow': eyes('glow'); teeth(0.13, 0.09); break;
    case 'O': eyes('dot'); O(0.05); break;
    case 'grit': eyes('happy'); teeth(0.15, 0.1); break;
    case 'grin': eyes('dot'); teeth(0.14, 0.09); break;
    case 'strain': eyes('squeeze'); teeth(0.13, 0.09); break;
    case 'spiralgrit': eyes('spiral'); teeth(0.14, 0.09); break;
    case 'sad': eyes('big'); brows(-0.45, 0.02, 0.06, 0.03); { c.beginPath(); c.moveTo(fx - 0.07, my + 0.03); c.quadraticCurveTo(fx - 0.035, my - 0.02, fx, my + 0.02); c.quadraticCurveTo(fx + 0.035, my + 0.06, fx + 0.07, my + 0.01); ink(c, 0.028); } break;
    case 'sob': eyes('closed'); brows(-0.4, 0.0, 0.06, 0.03); mouthOpen(0.13, 0.17 + 0.03 * Math.sin(t * 18)); break;
    case 'smug': eyes('half'); c.beginPath(); c.moveTo(fx - 0.07, my + 0.02); c.quadraticCurveTo(fx + 0.02, my + 0.03, fx + 0.08, my - 0.005); ink(c, 0.03); break;
    case 'smuglaugh': eyes('happy'); mouthOpen(0.12, 0.12); break;
    case 'stern': eyes('dot'); brows(0.42, 0.0, 0.085, 0.06); break;
    case 'shout': eyes('dot'); brows(0.5, -0.01, 0.085, 0.06); break;
    case 'sly': eyes('half'); brows(0.3, 0.02, 0.085, 0.06); break;
    case 'sleepy': eyes('closed'); break;
  }
  if (P.blush) for (const s of [-1, 1]) { ell(c, fx + s * 0.27, ey + 0.11, 0.07, 0.04); c.fillStyle = COL.blush; c.globalAlpha *= 0.85; c.fill(); c.globalAlpha /= 0.85; }
  if (P.stubble) for (let i = 0; i < 14; i++) { const a = M.hash01(i, 5) * Math.PI * 0.8 + Math.PI * 0.1; const rr2 = 0.33 + M.hash01(i, 9) * 0.1; ell(c, fx + Math.cos(a) * rr2 * 0.8, cy + Math.sin(a) * rr2 * 0.9, 0.012, 0.012); c.fillStyle = '#6a6060'; c.fill(); }
  // tears
  if (P.tear) { const k = P.tear; c.save(); c.globalAlpha *= 0.95; const x = fx + ex + 0.02, y = ey + 0.07 + k * 0.12; c.beginPath(); c.moveTo(x, y - 0.06); c.quadraticCurveTo(x + 0.04, y, x, y + 0.03); c.quadraticCurveTo(x - 0.04, y, x, y - 0.06); c.fillStyle = COL.tear; c.fill(); ink(c, 0.018); c.restore(); }
  if (P.tears) for (const s of [-1, 1]) {
    const x0 = fx + s * ex, y0 = ey + 0.02, L = 0.25 + P.tears * 0.75;
    c.beginPath(); c.moveTo(x0 - 0.035, y0);
    const wob = Math.sin(t * 20 + s) * 0.01;
    c.bezierCurveTo(x0 - 0.04 + s * 0.08, y0 + L * 0.3, x0 + s * 0.12 + wob, y0 + L * 0.6, x0 + s * 0.1, y0 + L);
    c.lineTo(x0 + s * 0.18, y0 + L);
    c.bezierCurveTo(x0 + s * 0.2 + wob, y0 + L * 0.6, x0 + 0.04 + s * 0.1, y0 + L * 0.3, x0 + 0.035, y0);
    c.closePath(); c.fillStyle = COL.tear; c.fill(); ink(c, 0.018);
    for (let i = 0; i < 3; i++) { const ph = (t * 3 + i / 3 + (s > 0 ? 0.5 : 0)) % 1; ell(c, x0 + s * (0.14 + ph * 0.12), y0 + L + ph * 0.1, 0.02, 0.025); c.fillStyle = COL.tear; c.fill(); }
  }
  if (P.sweat) { const x = cx + 0.36, y = cy - 0.12 + P.sweat * 0.05; c.beginPath(); c.moveTo(x, y - 0.08); c.quadraticCurveTo(x + 0.05, y, x, y + 0.035); c.quadraticCurveTo(x - 0.05, y, x, y - 0.08); c.fillStyle = COL.tear; c.fill(); ink(c, 0.018); }
}

// ---------------------------------------------------------------- heads
// helmet hair + topknot bun (boy, kids, neighbour); hair = head minus the face window
function kidHead(c, P, cx, cy, o = {}) {
  const hairStyle = o.hair || 'bun';
  // buns first (behind the head outline)
  if (!P.back) {
    if (hairStyle === 'twin') for (const s of [-1, 1]) { ell(c, cx + s * 0.4, cy - 0.33, 0.13, 0.13); fi(c, INK, 0); }
  }
  if (hairStyle === 'bun' || P.back) { ell(c, cx + (P.turn || 0) * 0.03, cy - 0.58, 0.13, 0.12); fi(c, INK, 0); }
  ell(c, cx, cy, 0.5, 0.5); fi(c, o.skin || COL.head);
  // hair
  c.save(); ell(c, cx, cy, 0.5, 0.5); c.clip();
  c.beginPath(); c.rect(cx - 0.6, cy - 0.6, 1.2, 1.2);
  if (!P.back) { const fwx = cx + (P.turn || 0) * 0.1; c.ellipse(fwx, cy + 0.14, 0.44, 0.42, 0, 0, TAU); }
  c.fillStyle = INK; c.fill('evenodd');
  if (!P.back) { c.beginPath(); c.arc(cx - 0.03, cy - 0.02, 0.4, Math.PI * 1.2, Math.PI * 1.55); c.lineWidth = 0.05; c.strokeStyle = COL.hairShine; c.lineCap = 'round'; c.stroke(); }
  c.restore();
  ell(c, cx, cy, 0.5, 0.5); ink(c);
  // bun band
  if (hairStyle === 'bun' || P.back) {
    const bx = cx + (P.turn || 0) * 0.03;
    if (o.ring) { ell(c, bx, cy - 0.56, 0.15, 0.04); c.lineWidth = 0.04; c.strokeStyle = o.ring; c.stroke(); }
    else { rr(c, bx - 0.1, cy - 0.5, 0.2, 0.045, 0.02); fi(c, o.band || COL.band, 0.02); }
  }
  if (P.strands) {
    const k = P.strands, t = P.t || 0;
    for (let i = -2; i <= 2; i++) {
      const a = -Math.PI / 2 + i * 0.32 + Math.sin(t * 30 + i) * 0.06;
      const r0 = 0.62, r1 = 0.62 + 0.2 * k;
      line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0 - 0.05, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1 - 0.05, 0.035);
    }
  }
  if (!P.back) face(c, P, cx, cy, o.face || {});
}

// ---------------------------------------------------------------- kids (boy, crowd, neighbour)
function legs(c, P, yHip, len, spread = 0.13, foot = true) {
  const w = P.walk;
  for (const s of [-1, 1]) {
    let fx = s * spread, fy = 0;
    if (w !== undefined) { const ph = w + (s > 0 ? Math.PI : 0); fx += Math.sin(ph) * 0.13; fy = -Math.max(0, Math.cos(ph)) * 0.08; }
    if (P.legs) { fx = P.legs[s > 0 ? 1 : 0][0]; fy = P.legs[s > 0 ? 1 : 0][1]; }
    stick(c, s * spread * 0.8, yHip, fx, fy, 0, 0.05);
    if (foot) { ell(c, fx + s * 0.02, fy - 0.01, 0.055, 0.03); c.fillStyle = INK; c.fill(); }
  }
}
function arms(c, P, sx, sy, def = [[-0.14, 0.46], [0.14, 0.46]], lw = 0.05) {
  const A = [P.armL || def[0], P.armR || def[1]];
  [-1, 1].forEach((s, i) => {
    const a = A[i]; if (!a) return;
    const x0 = s * sx, y0 = sy, x1 = x0 + a[0], y1 = y0 + a[1];
    stick(c, x0, y0, x1, y1, a[2] || 0, lw);
    hand(c, x1, y1);
  });
}
function kidBody(c, P, o) {
  const yHip = -0.5, yTop = -1.18, wT = o.wT ?? 0.6, wB = o.wB ?? 0.72;
  legs(c, P, yHip + 0.04, 0.5);
  if (o.armsBehind) arms(c, P, wT / 2 - 0.02, yTop + 0.16);
  bean(c, 0, yTop, yHip, wT, wB);
  c.fillStyle = o.robe; c.fill();
  // soft shade on the right side
  c.save(); c.clip(); c.fillStyle = o.robeD || darker(o.robe, 0.86); c.fillRect(wB / 2 - 0.1, yTop, 0.3, 1); c.restore();
  bean(c, 0, yTop, yHip, wT, wB); ink(c);
  if (!P.back) {
    // white diagonal collar strip, from the neck down to the right
    c.save(); bean(c, 0, yTop, yHip, wT, wB); c.clip();
    c.beginPath(); c.moveTo(-0.07, yTop - 0.02); c.lineTo(0.02, yTop - 0.02); c.lineTo(0.2, yTop + 0.36); c.lineTo(0.11, yTop + 0.38); c.closePath();
    c.fillStyle = o.collar || COL.collar; c.fill(); ink(c, 0.025);
    // gold swirls (neighbour)
    if (o.swirls) for (const [x, y] of [[-0.18, -0.95], [0.2, -0.7], [-0.15, -0.62]]) { c.beginPath(); c.arc(x - 0.03, y, 0.03, Math.PI, 0); c.arc(x + 0.03, y, 0.03, Math.PI, 0); c.lineWidth = 0.022; c.strokeStyle = o.swirls; c.stroke(); }
    c.restore();
  }
  // belt
  const by = yHip - 0.2;
  c.save(); bean(c, 0, yTop, yHip, wT, wB); c.clip();
  c.beginPath(); c.rect(-0.5, by - 0.045, 1, 0.09); c.fillStyle = o.belt || COL.belt; c.fill(); ink(c, 0.025);
  c.restore();
  if (!P.back && o.knot !== false) {
    rr(c, -0.045, by - 0.05, 0.09, 0.1, 0.03); fi(c, o.belt || COL.belt, 0.025);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.02, by + 0.04); c.lineTo(s * 0.06, by + 0.2); c.lineTo(s * 0.0, by + 0.19); c.closePath(); fi(c, o.belt || COL.belt, 0.022); }
  }
  // patch (the hero only)
  if (o.patch && !P.back) {
    rr(c, -0.27, yHip - 0.16, 0.13, 0.12, 0.015); fi(c, COL.patch, 0.022);
    c.save(); c.setLineDash([0.018, 0.014]); rr(c, -0.255, yHip - 0.145, 0.1, 0.09, 0.01); c.lineWidth = 0.012; c.strokeStyle = '#7d6a4a'; c.stroke(); c.restore();
  }
  if (!o.armsBehind) arms(c, P, wT / 2 - 0.02, yTop + 0.16);
  kidHead(c, P, 0, yTop - 0.36, o);
}

// ---------------------------------------------------------------- adults
function emperor(c, P) {
  const yTop = P.sit ? -1.75 : -2.0, yBot = P.sit ? -0.55 : -0.2;
  // legs + boots
  const w = P.walk;
  for (const s of [-1, 1]) {
    let fx = s * 0.16, fy = 0;
    if (w !== undefined) { const ph = w + (s > 0 ? Math.PI : 0); fx += Math.sin(ph) * 0.07; fy = -Math.max(0, Math.cos(ph)) * 0.05; }
    stick(c, s * 0.16, yBot, fx, fy - 0.06, 0, 0.055);
    rr(c, fx - 0.08 + s * 0.02, fy - 0.1, 0.17, 0.09, 0.04); fi(c, INK, 0);
    rr(c, fx - 0.08 + s * 0.02, fy - 0.025, 0.17, 0.03, 0.01); fi(c, COL.gold, 0.015);
  }
  if (P.armL || P.armR) arms(c, { armL: P.armL, armR: P.armR }, 0.3, yTop + 0.22, [null, null], 0.055);
  bell(c, 0, yTop, yBot, 0.66, 1.2, 0.1); fi(c, COL.empRobe);
  c.save(); bell(c, 0, yTop, yBot, 0.66, 1.2, 0.1); c.clip();
  c.fillStyle = COL.empRobeD; c.beginPath(); c.moveTo(0.25, yTop); c.lineTo(0.7, yTop); c.lineTo(0.7, yBot); c.lineTo(0.42, yBot); c.closePath(); c.fill();
  if (!P.back) {
    // X sash, striped red / yellow / navy
    for (const s of [-1, 1]) {
      c.save(); c.translate(s * 0.02, yTop + 0.32); c.rotate(s * 0.62);
      for (const [off, col] of [[-0.065, COL.sashY], [-0.022, COL.sashR], [0.022, COL.sashY], [0.065, COL.sashR]]) { c.beginPath(); c.rect(off - 0.022, -0.42, 0.044, 0.72); c.fillStyle = col; c.fill(); }
      c.beginPath(); c.rect(-0.088, -0.42, 0.176, 0.72); ink(c, 0.022);
      c.restore();
    }
    // belt
    const by = yTop + 0.62;
    c.beginPath(); c.rect(-0.7, by, 1.4, 0.1); c.fillStyle = COL.empBelt; c.fill(); ink(c, 0.022);
    // emblem
    ell(c, -0.1, by + 0.36, 0.075, 0.075); fi(c, COL.emblem, 0.022);
    rr(c, -0.13, by + 0.33, 0.06, 0.06, 0.01); ink(c, 0.016);
    // zigzag hem
    c.beginPath(); const zy = yBot - 0.28;
    for (let i = 0; i <= 18; i++) { const x = -0.6 + i * (1.2 / 18), y = zy + (i % 2 ? -0.03 : 0.03); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.lineWidth = 0.025; c.strokeStyle = COL.gold; c.stroke();
  }
  c.restore();
  bell(c, 0, yTop, yBot, 0.66, 1.2, 0.1); ink(c);
  if (P.armL || P.armR) arms(c, { armL: P.armL, armR: P.armR }, 0.3, yTop + 0.22, [null, null], 0.055);
  // head
  const cx = (P.turn || 0) * 0.02, cy = yTop - 0.4;
  ell(c, cx, cy, 0.52, 0.52); fi(c, COL.headE);
  // cap dome
  c.save(); ell(c, cx, cy, 0.52, 0.52); c.clip(); c.beginPath(); c.rect(cx - 0.6, cy - 0.7, 1.2, 0.48); c.fillStyle = INK; c.fill();
  c.beginPath(); c.rect(cx - 0.6, cy - 0.24, 1.2, 0.07); c.fillStyle = COL.gold; c.fill(); c.restore();
  if (P.back) { c.save(); ell(c, cx, cy, 0.52, 0.52); c.clip(); c.fillStyle = '#1d181b'; c.fillRect(cx - 0.6, cy - 0.2, 1.2, 0.8); c.restore(); }
  ell(c, cx, cy, 0.52, 0.52); ink(c);
  line(c, cx - 0.5, cy - 0.24, cx + 0.5, cy - 0.24, 0.02); line(c, cx - 0.5, cy - 0.17, cx + 0.5, cy - 0.17, 0.02);
  ell(c, cx, cy - 0.205, 0.045, 0.04); fi(c, COL.jewel, 0.018);
  // the flat board on top + bead strings
  const byb = cy - 0.6;
  c.beginPath(); c.moveTo(cx - 0.68, byb); c.lineTo(cx + 0.68, byb); c.lineTo(cx + 0.62, byb - 0.08); c.lineTo(cx - 0.62, byb - 0.08); c.closePath(); fi(c, INK, 0);
  line(c, cx - 0.68, byb, cx + 0.68, byb, 0.03, COL.gold);
  rr(c, cx - 0.12, byb, 0.24, 0.1, 0.02); fi(c, INK, 0);
  const beads = ['#D8262A', '#3DAA4A', '#FFFFFF'];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = cx + s * (0.66 - k * 0.07);
    line(c, x, byb, x, byb + 0.32, 0.01);
    for (let j = 0; j < 4; j++) { ell(c, x, byb + 0.06 + j * 0.075, 0.026, 0.026); fi(c, beads[(j + k) % 3], 0.012); }
  }
  if (!P.back) {
    const e = P.expr || 'stern';
    face(c, { ...P, expr: e === 'sly' ? 'sly' : e === 'shout' ? 'shout' : 'stern' }, cx, cy, { eyeY: 0.0, eyeX: 0.16, mouthY: 0.3 });
    // moustache
    const mx = cx + (P.turn || 0) * 0.08, my = cy + 0.14;
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(mx, my - 0.02);
      c.bezierCurveTo(mx + s * 0.18, my - 0.06, mx + s * 0.3, my + 0.0, mx + s * 0.3, my + 0.26);
      c.lineTo(mx + s * 0.22, my + 0.3);
      c.bezierCurveTo(mx + s * 0.22, my + 0.1, mx + s * 0.12, my + 0.06, mx, my + 0.06);
      c.closePath(); fi(c, INK, 0);
    }
    if (e === 'shout') { ell(c, mx, my + 0.14, 0.08, 0.06); fi(c, COL.mouthIn, 0.02); }
    c.beginPath(); c.moveTo(mx - 0.04, my + 0.2); c.lineTo(mx + 0.04, my + 0.2); c.lineTo(mx, my + 0.34); c.closePath(); fi(c, INK, 0);
  }
}

function minister(c, P) {
  const yTop = -1.75, yBot = -0.15;
  legs(c, P, yBot, 0.15, 0.12);
  if (P.armL || P.armR) arms(c, P, 0.26, yTop + 0.2, [null, null]);
  bell(c, 0, yTop, yBot, 0.6, 0.95, 0.08); fi(c, COL.minRobe);
  c.save(); bell(c, 0, yTop, yBot, 0.6, 0.95, 0.08); c.clip(); c.fillStyle = COL.minRobeD; c.fillRect(0.2, yTop, 0.6, 2); c.restore();
  bell(c, 0, yTop, yBot, 0.6, 0.95, 0.08); ink(c);
  ell(c, 0, yTop + 0.55, 0.13, 0.13); fi(c, '#E9E4C8', 0.025);
  ell(c, 0, yTop + 0.55, 0.07, 0.07); ink(c, 0.02); line(c, -0.08, yTop + 0.63, 0.08, yTop + 0.47, 0.02);
  line(c, -0.3, yTop + 0.95, 0.3, yTop + 0.95, 0.03);
  if (P.tablet) { rr(c, 0.12, yTop + 0.35, 0.1, 0.42, 0.02); fi(c, '#E6D6A8', 0.022); }
  if (P.armL || P.armR) arms(c, P, 0.26, yTop + 0.2, [null, null]);
  // long oval head + winged hat
  const cx = 0, cy = yTop - 0.42;
  for (const s of [-1, 1]) { rr(c, s > 0 ? cx + 0.3 : cx - 0.92, cy - 0.5, 0.62, 0.05, 0.02); fi(c, INK, 0); ell(c, cx + s * 0.9, cy - 0.475, 0.06, 0.08); fi(c, INK, 0); }
  ell(c, cx, cy, 0.42, 0.55); fi(c, COL.head);
  c.save(); ell(c, cx, cy, 0.42, 0.55); c.clip(); c.beginPath(); c.rect(cx - 0.5, cy - 0.7, 1, 0.42); c.fillStyle = INK; c.fill(); c.restore();
  ell(c, cx, cy, 0.42, 0.55); ink(c);
  rr(c, cx - 0.24, cy - 0.78, 0.48, 0.3, 0.1); fi(c, INK, 0);
  face(c, { ...P, expr: P.expr || 'calm' }, cx, cy + 0.05, { eyeX: 0.13, eyeY: 0.0, mouthY: 0.22 });
  if (P.expr === 'calm' || !P.expr) { line(c, cx - 0.1, cy - 0.13, cx - 0.02, cy - 0.1, 0.03); line(c, cx + 0.1, cy - 0.13, cx + 0.02, cy - 0.1, 0.03); }
}

function guard(c, P) {
  const yTop = -1.25, yHip = -0.5;
  legs(c, P, yHip, 0.5);
  if (P.halberd !== false) {
    const hx = 0.42; line(c, hx, -0.05, hx, -2.6, 0.045, '#7A5435'); line(c, hx, -0.05, hx, -2.6, 0.012, INK);
    c.beginPath(); c.moveTo(hx, -2.6); c.lineTo(hx + 0.02, -2.95); c.lineTo(hx - 0.02, -2.6); fi(c, '#D9DDE2', 0.02);
    c.beginPath(); c.moveTo(hx, -2.45); c.quadraticCurveTo(hx - 0.32, -2.55, hx - 0.3, -2.25); c.quadraticCurveTo(hx - 0.12, -2.35, hx, -2.3); fi(c, '#D9DDE2', 0.022);
  }
  bean(c, 0, yTop, yHip, 0.66, 0.76); fi(c, COL.mail);
  c.save(); bean(c, 0, yTop, yHip, 0.66, 0.76); c.clip();
  for (let x = -0.4; x < 0.4; x += 0.06) line(c, x, yTop, x + 0.3, yHip, 0.008, COL.mailD);
  for (let x = -0.1; x < 0.7; x += 0.06) line(c, x, yTop, x - 0.3, yHip, 0.008, COL.mailD);
  c.restore(); bean(c, 0, yTop, yHip, 0.66, 0.76); ink(c);
  arms(c, P, 0.31, yTop + 0.16, [[-0.12, 0.45], [0.38, 0.2]]);
  const cx = 0, cy = yTop - 0.36;
  ell(c, cx, cy - 0.62, 0.08, 0.14, 0.2); fi(c, COL.plume, 0.025);
  ell(c, cx, cy, 0.55, 0.56); fi(c, COL.mail);
  c.save(); ell(c, cx, cy, 0.55, 0.56); c.clip();
  for (let y = cy - 0.6; y < cy + 0.6; y += 0.055) line(c, cx - 0.6, y, cx + 0.6, y, 0.008, COL.mailD);
  for (let x = cx - 0.6; x < cx + 0.6; x += 0.055) line(c, x, cy - 0.6, x, cy + 0.6, 0.008, COL.mailD);
  c.restore(); ell(c, cx, cy, 0.55, 0.56); ink(c);
  ell(c, cx, cy + 0.08, 0.36, 0.36); fi(c, COL.head);
  line(c, cx - 0.36, cy - 0.12, cx + 0.36, cy - 0.12, 0.04, '#C9A54A');
  face(c, { ...P, expr: P.expr || 'sad' }, cx, cy + 0.1, { eyeX: 0.12, mouthY: 0.17 });
}

function mom(c, P) {
  const yTop = -1.55, yBot = -0.12;
  legs(c, P, yBot, 0.12, 0.1);
  bell(c, 0, yTop, yBot, 0.56, 0.86, 0.06); fi(c, COL.momDress);
  c.save(); bell(c, 0, yTop, yBot, 0.56, 0.86, 0.06); c.clip(); c.fillStyle = COL.momDressD; c.fillRect(0.22, yTop, 0.6, 2); c.restore();
  bell(c, 0, yTop, yBot, 0.56, 0.86, 0.06); ink(c);
  rr(c, -0.2, yTop + 0.2, 0.4, 0.85, 0.05); fi(c, COL.apron, 0.03);
  arms(c, P, 0.25, yTop + 0.18);
  const cx = 0, cy = yTop - 0.4;
  line(c, cx - 0.22, cy - 0.78, cx + 0.2, cy - 0.5, 0.04, COL.pin);
  ell(c, cx, cy - 0.6, 0.18, 0.16); fi(c, INK, 0);
  ell(c, cx, cy, 0.5, 0.5); fi(c, COL.head);
  c.save(); ell(c, cx, cy, 0.5, 0.5); c.clip(); c.beginPath(); c.rect(cx - 0.6, cy - 0.6, 1.2, 1.2); c.ellipse(cx, cy + 0.17, 0.42, 0.42, 0, 0, TAU); c.fillStyle = INK; c.fill('evenodd'); c.restore();
  ell(c, cx, cy, 0.5, 0.5); ink(c);
  face(c, { ...P, expr: P.expr || 'laugh', blush: true }, cx, cy, { eyeY: 0.06, mouthY: 0.2 });
}

function dad(c, P) {
  const yTop = -1.3, yHip = -0.55;
  legs(c, P, yHip, 0.55);
  bean(c, 0, yTop, yHip, 0.62, 0.72); fi(c, COL.dadRobe);
  c.save(); bean(c, 0, yTop, yHip, 0.62, 0.72); c.clip(); c.fillStyle = COL.dadRobeD; c.fillRect(0.24, yTop, 0.3, 1);
  c.beginPath(); c.moveTo(-0.07, yTop - 0.02); c.lineTo(0.02, yTop - 0.02); c.lineTo(0.2, yTop + 0.36); c.lineTo(0.11, yTop + 0.38); c.closePath(); c.fillStyle = '#8a6a44'; c.fill();
  c.beginPath(); c.rect(-0.5, yHip - 0.26, 1, 0.09); c.fillStyle = COL.dadBelt; c.fill(); ink(c, 0.025);
  c.restore(); bean(c, 0, yTop, yHip, 0.62, 0.72); ink(c);
  rr(c, -0.07, yHip - 0.2, 0.13, 0.12, 0.015); fi(c, '#E8D6B0', 0.02);
  arms(c, P, 0.29, yTop + 0.16, [[-0.2, 0.5], [0.3, 0.42]]);
  const cx = 0, cy = yTop - 0.38;
  ell(c, cx, cy, 0.5, 0.5); fi(c, COL.head);
  c.save(); ell(c, cx, cy, 0.5, 0.5); c.clip(); c.beginPath(); c.rect(cx - 0.6, cy - 0.62, 1.2, 0.42); c.fillStyle = COL.dadCap; c.fill(); c.restore();
  ell(c, cx, cy, 0.5, 0.5); ink(c);
  c.beginPath(); c.moveTo(cx - 0.5, cy - 0.2); c.quadraticCurveTo(cx, cy - 0.28, cx + 0.5, cy - 0.2); ink(c, 0.03);
  c.beginPath(); c.moveTo(cx + 0.35, cy - 0.42); c.lineTo(cx + 0.55, cy - 0.55); c.lineTo(cx + 0.5, cy - 0.36); c.closePath(); fi(c, COL.dadCap, 0.025);
  face(c, { ...P, expr: P.expr || 'laugh', blush: true, stubble: true }, cx, cy, { eyeY: 0.04, mouthY: 0.17 });
}

function cook(c, P) {
  const yTop = -1.3, yHip = -0.55;
  legs(c, P, yHip, 0.55);
  bean(c, 0, yTop, yHip, 0.66, 0.76); fi(c, COL.cookCloth);
  rr(c, -0.24, yTop + 0.12, 0.48, 0.7, 0.06); fi(c, COL.cookApron, 0.028);
  arms(c, P, 0.31, yTop + 0.16);
  const cx = 0, cy = yTop - 0.38;
  // tall puffy chef hat
  ell(c, cx, cy - 0.72, 0.38, 0.26); fi(c, '#FFFFFF');
  rr(c, cx - 0.3, cy - 0.7, 0.6, 0.36, 0.04); fi(c, '#FFFFFF');
  ell(c, cx, cy, 0.5, 0.5); fi(c, COL.head);
  rr(c, cx - 0.42, cy - 0.46, 0.84, 0.18, 0.05); fi(c, '#FFFFFF', 0.035);
  face(c, { ...P, expr: P.expr || 'grit' }, cx, cy, { eyeY: 0.02, mouthY: 0.2 });
}

function cat(c, P) {
  const t = P.t || 0;
  c.beginPath(); c.moveTo(0.3, -0.1); c.bezierCurveTo(0.75, -0.1, 0.7, -0.75 + Math.sin(t * 2) * 0.05, 0.5, -0.85); ink(c, 0.13); c.lineWidth = 0.08; c.strokeStyle = COL.cat; c.stroke();
  ell(c, 0, -0.42, 0.38, 0.45); fi(c, COL.cat);
  ell(c, 0, -0.3, 0.2, 0.3); fi(c, COL.catChest, 0.025);
  for (const s of [-1, 1]) line(c, s * 0.12, -0.05, s * 0.12, -0.25, 0.05);
  const cy = -1.05;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.15, cy - 0.25); c.lineTo(s * 0.36, cy - 0.5); c.lineTo(s * 0.38, cy - 0.12); c.closePath(); fi(c, COL.cat); }
  ell(c, 0, cy, 0.42, 0.36); fi(c, COL.cat);
  for (const [x, y, r] of [[-0.12, -0.3, 0.3], [0.12, -0.3, -0.3], [0, -0.33, 0]]) { c.save(); c.translate(x, cy + y); c.rotate(r); line(c, 0, 0, 0, 0.1, 0.03, COL.catD); c.restore(); }
  const ey = cy + 0.0;
  for (const s of [-1, 1]) {
    if (P.expr === 'sleepy') { c.beginPath(); c.arc(s * 0.15, ey, 0.06, 0.1 * Math.PI, 0.9 * Math.PI); ink(c, 0.03); }
    else { ell(c, s * 0.15, ey, 0.08, 0.08); fi(c, '#F6E7A0', 0.025); ell(c, s * 0.15, ey, 0.025, 0.06); c.fillStyle = INK; c.fill(); }
    line(c, s * 0.2, ey + 0.12, s * 0.5, ey + 0.08, 0.015); line(c, s * 0.2, ey + 0.15, s * 0.5, ey + 0.18, 0.015);
  }
  c.beginPath(); c.moveTo(-0.04, ey + 0.1); c.lineTo(0.04, ey + 0.1); c.lineTo(0, ey + 0.15); c.closePath(); fi(c, '#E86A7A', 0.015);
}

// ---------------------------------------------------------------- entry
export const HEIGHT = { boy: 2.3, kid: 2.3, neighbour: 2.3, emperor: 3.05, minister: 2.75, guard: 2.25, mom: 2.55, dad: 2.25, cook: 2.6, cat: 1.5 };
export function drawChar(ctx, kind, P) {
  ctx.save();
  ctx.translate(P.x, P.y);
  const s = P.s;
  ctx.scale(P.flip ? -s : s, s);
  if (P.lean) ctx.rotate(P.lean);
  if (P.alpha !== undefined) ctx.globalAlpha *= P.alpha;
  if (P.squash) ctx.scale(1 + P.squash, 1 - P.squash);
  const bob = P.walk !== undefined ? -Math.abs(Math.sin(P.walk)) * 0.05 : 0;
  ctx.translate(0, bob - (P.bob || 0));
  const Q = P.flip ? { ...P, turn: -(P.turn || 0) } : P;
  switch (kind) {
    case 'boy': kidBody(ctx, Q, { robe: COL.boyRobe, robeD: COL.boyRobeD, patch: true }); break;
    case 'kid': kidBody(ctx, Q, { robe: Q.robe || KID_ROBES[0], belt: Q.belt || darker(Q.robe || KID_ROBES[0], 0.55), hair: Q.hair || 'bun', band: Q.band || INK }); break;
    case 'neighbour': kidBody(ctx, Q, { robe: COL.nbRobe, robeD: COL.nbRobeD, belt: COL.nbBelt, ring: COL.nbBand, swirls: COL.nbGold, wT: 0.68, wB: 0.84, collar: '#F2B848' }); break;
    case 'emperor': emperor(ctx, Q); break;
    case 'minister': minister(ctx, Q); break;
    case 'guard': guard(ctx, Q); break;
    case 'mom': mom(ctx, Q); break;
    case 'dad': dad(ctx, Q); break;
    case 'cook': cook(ctx, Q); break;
    case 'cat': cat(ctx, Q); break;
  }
  ctx.restore();
}

// ---------------------------------------------------------------- props drawn flat (pots, seed, sacks)
export function seed(c, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(rot);
  c.beginPath(); c.moveTo(0, -0.5); c.bezierCurveTo(0.42, -0.3, 0.38, 0.35, 0, 0.5); c.bezierCurveTo(-0.38, 0.35, -0.42, -0.3, 0, -0.5); c.closePath();
  c.fillStyle = '#8A5A2B'; c.fill();
  c.save(); c.clip(); c.beginPath(); c.ellipse(-0.12, -0.05, 0.12, 0.38, 0.1, 0, TAU); c.fillStyle = '#D8B07A'; c.fill(); c.restore();
  c.beginPath(); c.moveTo(0, -0.5); c.bezierCurveTo(0.42, -0.3, 0.38, 0.35, 0, 0.5); c.bezierCurveTo(-0.38, 0.35, -0.42, -0.3, 0, -0.5); c.closePath(); ink(c, 0.07);
  c.restore();
}
export function sparkle(c, x, y, r, a = 1) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.globalAlpha *= a; c.beginPath();
  for (let i = 0; i < 8; i++) { const rr2 = i % 2 ? r * 0.22 : r, ang = (i * Math.PI) / 4; c.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); }
  c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = r * 0.08; c.strokeStyle = '#F7D35A'; c.stroke(); c.restore();
}
// the boy's blue-and-white porcelain pot. (x, y) bottom centre, s = height px. soil 0..1 dome height.
export function porcelainPot(c, x, y, s, { soil = 0.6, rot = 0, xray = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  const body = () => { c.beginPath(); c.moveTo(-0.36, -1); c.bezierCurveTo(-0.44, -0.7, -0.4, -0.25, -0.28, -0.02); c.quadraticCurveTo(-0.26, 0, -0.22, 0); c.lineTo(0.22, 0); c.quadraticCurveTo(0.26, 0, 0.28, -0.02); c.bezierCurveTo(0.4, -0.25, 0.44, -0.7, 0.36, -1); c.closePath(); };
  if (soil > 0) { c.save(); c.beginPath(); c.rect(-1, -2, 2, 1.0); c.clip(); ell(c, 0, -1.0, 0.37, 0.07 + soil * 0.25); c.fillStyle = '#5A3A22'; c.fill(); ink(c, 0.035); for (let i = 0; i < 26; i++) { ell(c, (M.hash01(i, 3) - 0.5) * 0.6, -1.0 - M.hash01(i, 4) * soil * 0.22, 0.012, 0.012); c.fillStyle = '#8a6040'; c.fill(); } c.restore(); }
  body(); c.fillStyle = '#FFFFFF'; c.fill();
  c.save(); body(); c.clip();
  c.lineCap = 'round';
  for (const [x0, k] of [[-0.3, 1], [0.12, -1]]) { c.beginPath(); c.moveTo(x0, -0.85); c.bezierCurveTo(x0 + 0.25 * k, -0.7, x0 - 0.15 * k, -0.45, x0 + 0.2 * k, -0.2); c.lineWidth = 0.09; c.strokeStyle = '#1F4FBF'; c.stroke(); c.lineWidth = 0.03; c.strokeStyle = '#6E95E8'; c.stroke(); }
  c.fillStyle = 'rgba(40,40,70,0.08)'; c.fillRect(0.12, -1.1, 0.4, 1.2);
  c.restore();
  body(); ink(c, 0.035);
  rr(c, -0.39, -1.07, 0.78, 0.1, 0.04); fi(c, '#E8B84A', 0.035);
  c.restore();
}
// the neighbour's red-and-gold 富 pot on its red cube stand. (x, y) bottom of the stand.
export function richPot(c, x, y, s, { stand = true } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  let base = 0;
  if (stand) { rr(c, -0.42, -0.45, 0.84, 0.45, 0.03); fi(c, '#9C1C0E', 0.035); line(c, -0.42, -0.38, 0.42, -0.38, 0.02, '#6a1208'); base = -0.45; }
  c.translate(0, base);
  c.beginPath(); c.moveTo(-0.5, -0.85); c.lineTo(0.5, -0.85); c.lineTo(0.38, 0); c.lineTo(-0.38, 0); c.closePath(); fi(c, '#D5170F');
  c.save(); c.clip(); c.fillStyle = '#A3110A'; c.fillRect(0.2, -1, 0.4, 1.1);
  for (const yy of [-0.75, -0.12]) { c.fillStyle = '#E7B163'; c.fillRect(-0.6, yy - 0.04, 1.2, 0.07); }
  c.save(); c.translate(0.18, -0.42); c.scale(0.01, 0.01); c.fillStyle = '#F2C14E'; c.font = '900 36px "Noto Serif SC", "WenQuanYi Zen Hei", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('富', 0, 2); c.restore();
  c.lineWidth = 0.03; c.strokeStyle = '#F2C14E'; c.beginPath(); c.arc(-0.24, -0.42, 0.06, Math.PI, 0); c.arc(-0.12, -0.42, 0.06, Math.PI, 0); c.stroke();
  c.restore();
  c.beginPath(); c.moveTo(-0.5, -0.85); c.lineTo(0.5, -0.85); c.lineTo(0.38, 0); c.lineTo(-0.38, 0); c.closePath(); ink(c, 0.035);
  ell(c, 0, -0.85, 0.5, 0.09); fi(c, '#5A3A22', 0.035);
  c.restore();
}
export function clayPot(c, x, y, s, col = '#D9773A') {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-0.42, -0.8); c.lineTo(0.42, -0.8); c.lineTo(0.3, 0); c.lineTo(-0.3, 0); c.closePath(); fi(c, col, 0.05);
  rr(c, -0.46, -0.86, 0.92, 0.14, 0.03); fi(c, col, 0.05);
  c.restore();
}

// a potted flower held by a contestant (or standing): (x, y) = pot bottom centre, s = pot height px.
// kind: 'round' (petal ring) | 'peony' (spiral layers) | 'tulip'; wilt 0..1 droops and greys it;
// tag: draws the 花市 ¥9.99 price tag on a string; potCol: pot colour
const FLOWER = { pink: ['#F06FA8', '#FFB3D1'], red: ['#E2372B', '#FF8A7A'], yellow: ['#F7D35A', '#FFF0A8'], white: ['#FFFFFF', '#F4F4F4'], lilac: ['#B58AE8', '#E2CCFF'], orange: ['#F28C3A', '#FFC48A'] };
export const FLOWER_COLS = Object.keys(FLOWER);
export function flowerPot(c, x, y, s, { kind = 'round', col = 'pink', wilt = 0, tag = false, potCol = '#D9773A', stem = 1.6, lean = 0, bloom = 1, t = 0, glow = 0 } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const [pc, pl] = FLOWER[col] || FLOWER.pink;
  const sx = lean * 0.3 + wilt * 0.6, top = -0.85 - stem * (1 - wilt * 0.35), hx = sx + wilt * 0.35, hy = top + wilt * 0.9;
  // stem + leaves
  c.beginPath(); c.moveTo(0, -0.8); c.quadraticCurveTo(sx * 0.2, (top - 0.8) / 2, hx, hy); c.lineWidth = 0.09; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke(); c.lineWidth = 0.05; c.strokeStyle = wilt > 0.5 ? '#8C7A3A' : '#3FAE3A'; c.stroke();
  for (const sd of [-1, 1]) {
    c.save(); c.translate(sx * 0.1 + sd * 0.02, -1.0 - stem * 0.18); c.rotate(sd * (0.9 + wilt * 0.8));
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.18, -0.16, 0.42, 0); c.quadraticCurveTo(0.18, 0.12, 0, 0); c.closePath();
    c.fillStyle = wilt > 0.5 ? '#9C8A4A' : '#4FBF3F'; c.fill(); ink(c, 0.03); c.restore();
  }
  // bloom
  if (bloom > 0) {
    c.save(); c.translate(hx, hy); c.rotate(wilt * 1.6 + lean * 0.2); c.scale(bloom, bloom * (1 - wilt * 0.3));
    const grey = (h) => (wilt > 0 ? M.mix(h, '#8a7a6a', wilt * 0.8) : h);
    if (glow) { c.save(); c.shadowColor = '#fff'; c.shadowBlur = 0.3 * s; }
    if (kind === 'peony') {
      for (let ring = 0; ring < 3; ring++) {
        const n = 9 - ring * 2, R = 0.62 - ring * 0.17;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + ring * 0.4;
          ell(c, Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.5, R * 0.48, R * 0.36, a);
          fi(c, grey(ring % 2 ? pl : pc), 0.035);
        }
      }
      ell(c, 0, 0, 0.13, 0.12); fi(c, grey('#F7D35A'), 0.03);
    } else if (kind === 'tulip') {
      c.beginPath(); c.moveTo(-0.32, -0.1); c.lineTo(-0.36, -0.5); c.lineTo(-0.14, -0.32); c.lineTo(0, -0.56); c.lineTo(0.14, -0.32); c.lineTo(0.36, -0.5); c.lineTo(0.32, -0.1); c.quadraticCurveTo(0, 0.25, -0.32, -0.1); c.closePath(); fi(c, grey(pc), 0.035);
    } else {
      const n = 8;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU; ell(c, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.24, 0.17, a); fi(c, grey(pc), 0.035); }
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.4; ell(c, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.13, 0.09, a); fi(c, grey(pl), 0.025); }
      ell(c, 0, 0, 0.12, 0.12); fi(c, grey('#F7D35A'), 0.03);
    }
    if (glow) c.restore();
    c.restore();
  }
  // pot
  c.beginPath(); c.moveTo(-0.42, -0.8); c.lineTo(0.42, -0.8); c.lineTo(0.3, 0); c.lineTo(-0.3, 0); c.closePath(); fi(c, potCol, 0.05);
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(0.12, -0.9, 0.4, 1); c.restore();
  rr(c, -0.47, -0.88, 0.94, 0.14, 0.03); fi(c, potCol, 0.05);
  if (tag) {
    c.save(); c.translate(hx + 0.35, hy + 0.35); c.rotate(0.15 + Math.sin(t * 3) * 0.08);
    line(c, -0.32, -0.42, 0, 0, 0.015);
    rr(c, -0.02, -0.04, 0.62, 0.44, 0.04); fi(c, '#FFFFFF', 0.03);
    c.fillStyle = '#D8262A'; c.font = '900 13px "Noto Serif SC", "WenQuanYi Zen Hei", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(0.29, 0.05); c.scale(0.01, 0.01); c.fillText('花市', 0, 0); c.restore();
    c.save(); c.translate(0.29, 0.2); c.scale(0.01, 0.01); c.fillStyle = INK; c.font = '900 17px Display, sans-serif'; c.fillText('¥9.99', 0, 0); c.restore();
    c.save(); c.translate(0.29, 0.33); c.scale(0.01, 0.01); c.fillStyle = INK; c.font = '800 6.5px Display, sans-serif'; c.fillText('FLOWER MARKET', 0, 0); c.restore();
    c.restore();
  }
  c.restore();
}
