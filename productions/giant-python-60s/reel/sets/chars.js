// chars.js: the seven characters, drawn in 2-D (thick ink outline, round white heads, rubber-hose limbs)
// per the production package's character sheets. Everything is a pure function of the pose passed in.
//
//   drawChar(ctx, 'engineer', { x, y, s, turn, mouth, blink, brow, eyes, armL, armR, step, ... })
//   x, y   feet centre on screen (px);  s  head diameter (px);  turn -1..1 (3/4 view toward screen-left/right)
//   mouth  0..1 talk opening;  expr  'smirk'|'smile'|'grin'|'laugh'|'shout'|'frown'|'calm'|'shock'|'teeth'|'line'
//   eyes   'open'|'half'|'closed'|'happy'|'wide';  blink 0..1;  brow  -1 (angry) .. 1 (raised);  browR  one brow up
//   armL / armR  hand target [dx, dy] in head units relative to the shoulder (screen-left / screen-right arm)
//   step   walk phase (radians) or null;  lean  radians;  squash  0.0x;  face  head fill override (purple rage)
import * as M from '../lib/motion.js';
const INK = '#141414';
const TAU = Math.PI * 2;

const SPEC = {
  engineer: { h: 3.3, legs: 1.15, torso: [0.6, 1.08], body: 'jacket', skin: '#FFFFFF', shade: '#E3E6EA' },
  rival:    { h: 3.0, legs: 0.95, torso: [0.86, 1.05], body: 'vest', skin: '#FFFFFF', shade: '#E3E6EA' },
  oldboss:  { h: 2.8, legs: 0.72, torso: [1.12, 1.1], body: 'shirt', skin: '#FFFFFF', shade: '#E3E6EA' },
  bearded:  { h: 3.0, legs: 0.98, torso: [0.8, 1.05], body: 'olivevest', skin: '#FFFFFF', shade: '#E3E6EA' },
  yellowhat:{ h: 3.0, legs: 0.95, torso: [0.92, 1.08], body: 'khaki', skin: '#FFFFFF', shade: '#E3E6EA' },
  redcap:   { h: 3.2, legs: 1.1, torso: [0.72, 1.02], body: 'beige', skin: '#FFFFFF', shade: '#E3E6EA' },
  crew:     { h: 3.0, legs: 0.95, torso: [0.78, 1.08], body: 'coverall', skin: '#FFFFFF', shade: '#E3E6EA' },
};
export const CHAR_SPEC = SPEC;

// ---------------------------------------------------------------- helpers
function ell(c, x, y, rx, ry, rot = 0) { c.beginPath(); c.ellipse(x, y, Math.max(rx, 1e-4), Math.max(ry, 1e-4), rot, 0, TAU); }
function ink(c, lw) { c.lineWidth = lw; c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
function fillInk(c, col, lw) { c.fillStyle = col; c.fill(); ink(c, lw); }
// cel shade: fill `shape` with base, then darken the side away from the key light (upper-left)
function cel(c, shape, base, shade, lw, off = [0.07, 0.06]) {
  c.save(); shape(); c.clip();
  c.fillStyle = shade; c.fillRect(-5, -5, 10, 10);
  c.translate(-off[0], -off[1]); shape(); c.fillStyle = base; c.fill();
  c.restore();
  shape(); ink(c, lw);
}
function stripes(c, shape, col, step, w, x0 = -2, x1 = 2) {
  c.save(); shape(); c.clip(); c.strokeStyle = col; c.lineWidth = w;
  for (let x = x0; x <= x1; x += step) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, 4); c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- limbs
function limb(c, x0, y0, x1, y1, bend, lw) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx - (dy / L) * bend, my + (dx / L) * bend, x1, y1);
  c.lineWidth = lw; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
}
function mitten(c, x, y, r) { ell(c, x, y, r, r * 0.92); c.fillStyle = INK; c.fill(); }

// ---------------------------------------------------------------- face
function face(c, P, S, cx, cy) {
  const t = P.turn || 0, lw = 0.05;
  const ex = 0.155, ey = 0.0, sx = t * 0.13;
  const eyes = P.eyes || 'open', bl = P.blink || 0;
  const brow = P.brow ?? 0;
  const hideEyes = P.sunglasses;
  // eyes
  if (!hideEyes) for (const side of [-1, 1]) {
    const x = cx + sx + side * ex * (1 - Math.abs(t) * 0.25 * (side * t > 0 ? 1.4 : 0.6)), y = cy + ey + (P.lookY || 0) * 0.03;
    const lx = (P.lookX || 0) * 0.025;
    const open = eyes === 'closed' || eyes === 'happy' ? 0 : (1 - bl) * (eyes === 'half' ? 0.45 : eyes === 'wide' ? 1.25 : 1);
    if (eyes === 'happy') { c.beginPath(); c.arc(x, y + 0.03, 0.05, Math.PI * 1.1, Math.PI * 1.9); ink(c, 0.035); }
    else if (open < 0.12) { c.beginPath(); c.moveTo(x - 0.05, y + 0.01); c.quadraticCurveTo(x, y + 0.04, x + 0.05, y + 0.01); ink(c, 0.032); }
    else {
      ell(c, x + lx, y, 0.037 * (eyes === 'wide' ? 1.25 : 1), 0.052 * open); c.fillStyle = INK; c.fill();
      if (eyes === 'wide') { ell(c, x + lx - 0.012, y - 0.02, 0.011, 0.011); c.fillStyle = '#fff'; c.fill(); }
      if (eyes === 'half') { c.beginPath(); c.moveTo(x - 0.055, y - 0.012); c.lineTo(x + 0.055, y - 0.012); ink(c, 0.03); }
    }
  }
  // brows: thick short strokes; brow<0 angry (inner ends down), >0 raised; browR raises screen-right brow only
  if (!P.noBrows) for (const side of [-1, 1]) {
    const x = cx + sx + side * ex * (1 - Math.abs(t) * 0.2), y = cy - 0.115 - Math.max(0, brow) * 0.05 - (side === 1 ? (P.browR || 0) * 0.07 : 0);
    const tilt = -brow * 0.32 * side * (brow < 0 ? 1.2 : 0.6) + (side === 1 ? -(P.browR || 0) * 0.25 : 0);
    const w = (P.browW || 0.075);
    c.save(); c.translate(x, y); c.rotate(tilt);
    c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.lineWidth = P.browT || 0.05; c.strokeStyle = P.browCol || INK; c.lineCap = 'round'; c.stroke();
    c.restore();
  }
  // mouth
  if (!P.noMouth) mouth(c, P, cx + t * 0.11, cy + 0.215);
}
function mouth(c, P, x, y) {
  const e = P.expr || 'line', m = M.clamp(P.mouth || 0);
  const lw = 0.035;
  const open = (w, h, teeth = false) => {
    c.beginPath(); c.moveTo(x - w, y - h * 0.15); c.quadraticCurveTo(x, y - h * 0.35, x + w, y - h * 0.15);
    c.quadraticCurveTo(x + w * 0.9, y + h, x, y + h); c.quadraticCurveTo(x - w * 0.9, y + h, x - w, y - h * 0.15);
    c.closePath(); c.fillStyle = '#3A0F12'; c.fill();
    c.save(); c.clip();
    ell(c, x, y + h * 0.95, w * 0.55, h * 0.45); c.fillStyle = '#E2626C'; c.fill();
    if (teeth) { c.fillStyle = '#fff'; c.fillRect(x - w, y - h * 0.4, w * 2, h * 0.38); }
    c.restore();
    c.beginPath(); c.moveTo(x - w, y - h * 0.15); c.quadraticCurveTo(x, y - h * 0.35, x + w, y - h * 0.15);
    c.quadraticCurveTo(x + w * 0.9, y + h, x, y + h); c.quadraticCurveTo(x - w * 0.9, y + h, x - w, y - h * 0.15); ink(c, lw);
  };
  if (m > 0.08 || e === 'shout' || e === 'laugh' || e === 'shock') {
    const base = e === 'shout' ? 0.12 : e === 'laugh' ? 0.1 : e === 'shock' ? 0.09 : 0.02;
    const h = base + m * 0.11, w = e === 'shock' ? 0.06 : 0.085 + m * 0.02 + (e === 'shout' ? 0.03 : 0);
    open(w, h, e === 'laugh' || e === 'shout');
    return;
  }
  c.beginPath();
  if (e === 'smirk') { c.moveTo(x - 0.07, y + 0.005); c.quadraticCurveTo(x + 0.02, y + 0.03, x + 0.085, y - 0.035); }
  else if (e === 'smile' || e === 'calm') { c.moveTo(x - 0.075, y - 0.012); c.quadraticCurveTo(x, y + 0.05, x + 0.075, y - 0.012); }
  else if (e === 'grin') { c.moveTo(x - 0.1, y - 0.02); c.quadraticCurveTo(x, y + 0.09, x + 0.1, y - 0.02); c.closePath(); c.fillStyle = '#fff'; c.fill(); }
  else if (e === 'frown') { c.moveTo(x - 0.07, y + 0.03); c.quadraticCurveTo(x, y - 0.03, x + 0.07, y + 0.03); }
  else if (e === 'teeth') {
    c.rect(x - 0.1, y - 0.035, 0.2, 0.07); c.fillStyle = '#fff'; c.fill(); ink(c, lw);
    c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(x + i * 0.04, y - 0.035); c.lineTo(x + i * 0.04, y + 0.035); } c.moveTo(x - 0.1, y); c.lineTo(x + 0.1, y);
  }
  else { c.moveTo(x - 0.06, y); c.lineTo(x + 0.06, y); }
  ink(c, lw);
}

// ---------------------------------------------------------------- torsos
function torsoShape(c, spec, P) {
  const [w, h] = spec.torso, k = spec.body;
  return () => {
    c.beginPath();
    if (k === 'shirt') { ell(c, 0, h * 0.5, w * 0.5, h * 0.52); return; }                  // barrel belly
    if (k === 'vest' || k === 'khaki') {                                                   // egg, wider at the bottom
      c.moveTo(-w * 0.36, 0); c.bezierCurveTo(-w * 0.62, h * 0.3, -w * 0.62, h * 0.95, -w * 0.3, h);
      c.lineTo(w * 0.3, h); c.bezierCurveTo(w * 0.62, h * 0.95, w * 0.62, h * 0.3, w * 0.36, 0); c.closePath(); return;
    }
    if (k === 'coverall') { c.moveTo(-w * 0.4, 0); c.bezierCurveTo(-w * 0.58, h * 0.4, -w * 0.5, h, -w * 0.25, h); c.lineTo(w * 0.25, h); c.bezierCurveTo(w * 0.5, h, w * 0.58, h * 0.4, w * 0.4, 0); c.closePath(); return; }
    // jacket / beige / olive: long narrow oval to the hips
    c.moveTo(-w * 0.42, 0); c.bezierCurveTo(-w * 0.56, h * 0.35, -w * 0.54, h * 0.9, -w * 0.4, h);
    c.lineTo(w * 0.4, h); c.bezierCurveTo(w * 0.54, h * 0.9, w * 0.56, h * 0.35, w * 0.42, 0); c.closePath();
  };
}
function torso(c, name, spec, P, lw) {
  const [w, h] = spec.torso, shape = torsoShape(c, spec, P), t = P.turn || 0;
  const k = spec.body;
  if (k === 'jacket') {
    cel(c, shape, '#1F9C8E', '#157A6F', lw, [0.09, 0.05]);
    stripes(c, shape, 'rgba(15,94,86,0.55)', 0.075, 0.012);
    shape(); ink(c, lw);
    // zip, collar, pocket, badge, diagonal strap (right shoulder -> left hip: screen-left shoulder to screen-right hip)
    c.beginPath(); c.moveTo(t * 0.1, 0.06); c.lineTo(t * 0.1, h - 0.02); ink(c, 0.022);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(t * 0.1, 0.02); c.lineTo(s * 0.17 + t * 0.1, 0.0); c.lineTo(s * 0.06 + t * 0.1, 0.17); c.closePath(); c.fillStyle = '#1F9C8E'; c.fill(); ink(c, 0.028); }
    c.beginPath(); c.rect(0.08 + t * 0.08, 0.3, 0.14, 0.12); ink(c, 0.022);
    ell(c, 0.16 + t * 0.08, 0.22, 0.035, 0.035); c.fillStyle = '#F3E6C4'; c.fill(); ink(c, 0.02);
    c.save(); shape(); c.clip();
    c.beginPath(); c.moveTo(-0.3 + t * 0.06, -0.02); c.lineTo(0.34 + t * 0.06, h * 0.86); c.lineWidth = 0.075; c.strokeStyle = INK; c.stroke();
    c.lineWidth = 0.045; c.strokeStyle = '#8A5A2B'; c.stroke();
    c.restore();
  } else if (k === 'vest') {
    // navy shirt under an orange hi-vis vest with two silver bands and vertical straps
    cel(c, shape, '#1F2A44', '#141C30', lw);
    c.save(); shape(); c.clip();
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 0.06 + t * 0.08, -0.1); c.lineTo(s * 0.62, -0.1); c.lineTo(s * 0.62, h + 0.1); c.lineTo(s * 0.06 + t * 0.08, h + 0.1); c.closePath();
      c.fillStyle = '#F57C1F'; c.fill();
      c.save(); c.clip(); c.fillStyle = 'rgba(200,90,18,0.9)'; c.beginPath(); c.rect(s > 0 ? 0.3 : -0.62, -0.1, 0.32, h + 0.2); c.fill(); c.restore();
      c.fillStyle = '#E8EEF2'; c.fillRect(s > 0 ? 0.1 : -0.5, h * 0.48, 0.4, 0.075); c.fillRect(s > 0 ? 0.1 : -0.5, h * 0.7, 0.4, 0.075);
      c.fillRect(s * 0.2 - 0.035 + t * 0.05, -0.1, 0.07, h * 0.5);
      c.beginPath(); c.rect(s > 0 ? 0.13 : -0.33, h * 0.8, 0.2, 0.12); ink(c, 0.02);
    }
    c.restore();
    shape(); ink(c, lw);
    c.beginPath(); c.moveTo(-0.06 + t * 0.08, 0); c.lineTo(-0.06 + t * 0.08, h); c.moveTo(0.06 + t * 0.08, 0); c.lineTo(0.06 + t * 0.08, h); ink(c, 0.025);
    // gauge badge on the right chest (screen-left), radio on the strap
    ell(c, -0.21 + t * 0.06, 0.26, 0.045, 0.045); c.fillStyle = '#fff'; c.fill(); ink(c, 0.018);
    c.beginPath(); c.moveTo(-0.21 + t * 0.06, 0.26); c.lineTo(-0.185 + t * 0.06, 0.235); ink(c, 0.012);
    c.beginPath(); c.roundRect(0.22 + t * 0.05, 0.12, 0.09, 0.17, 0.02); c.fillStyle = '#1A1A1A'; c.fill(); ink(c, 0.018);
    c.beginPath(); c.moveTo(0.29 + t * 0.05, 0.12); c.lineTo(0.29 + t * 0.05, 0.0); ink(c, 0.018);
  } else if (k === 'shirt') {
    cel(c, shape, '#AEB4BD', '#8F959E', lw, [0.1, 0.07]);
    stripes(c, shape, 'rgba(110,116,126,0.55)', 0.065, 0.012);
    shape(); ink(c, lw);
    const tx = t * 0.12;
    // collar + tie + clip + pens + badge + belt
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(tx, 0.03); c.lineTo(tx + s * 0.2, 0.0); c.lineTo(tx + s * 0.08, 0.15); c.closePath(); c.fillStyle = '#FAFAFA'; c.fill(); ink(c, 0.026); }
    c.beginPath(); c.moveTo(tx - 0.045, 0.06); c.lineTo(tx + 0.045, 0.06); c.lineTo(tx + 0.07, 0.62); c.lineTo(tx, 0.7); c.lineTo(tx - 0.07, 0.62); c.closePath(); c.fillStyle = '#1E3A6E'; c.fill(); ink(c, 0.024);
    c.fillStyle = '#D9C27A'; c.fillRect(tx - 0.08, 0.36, 0.16, 0.03);
    c.beginPath(); c.rect(-0.38 + tx, 0.22, 0.17, 0.15); ink(c, 0.02);
    for (const [px, col] of [[-0.35, '#2B5DB8'], [-0.31, '#C9302C'], [-0.27, '#222']]) { c.fillStyle = col; c.fillRect(px + tx, 0.15, 0.022, 0.1); }
    c.beginPath(); c.roundRect(0.18 + tx, 0.6, 0.15, 0.1, 0.015); c.fillStyle = '#F4F4F4'; c.fill(); ink(c, 0.018);
    c.save(); shape(); c.clip(); c.fillStyle = '#6B3F1F'; c.fillRect(-1, h * 0.86, 2, 0.08); c.restore();
    c.beginPath(); c.rect(tx - 0.06, h * 0.855, 0.12, 0.09); c.fillStyle = '#C9A24A'; c.fill(); ink(c, 0.02);
  } else if (k === 'olivevest') {
    cel(c, shape, '#C9B98A', '#A8986A', lw);
    c.save(); shape(); c.clip();
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 0.08, -0.1); c.lineTo(s * 0.6, -0.1); c.lineTo(s * 0.6, 1.2); c.lineTo(s * 0.08, 1.2); c.closePath(); c.fillStyle = '#6B6B3A'; c.fill();
      for (const yy of [0.3, 0.6]) { c.beginPath(); c.rect(s > 0 ? 0.12 : -0.34, yy, 0.22, 0.17); c.fillStyle = '#5E5E30'; c.fill(); ink(c, 0.018); }
    }
    c.restore(); shape(); ink(c, lw);
  } else if (k === 'khaki' || k === 'beige') {
    const base = k === 'khaki' ? '#8C8455' : '#C9B98A', sh = k === 'khaki' ? '#6E673F' : '#A8986A';
    cel(c, shape, base, sh, lw);
    c.beginPath(); c.moveTo(t * 0.1, 0.05); c.lineTo(t * 0.1, h); ink(c, 0.02);
    for (let i = 0; i < 4; i++) { ell(c, t * 0.1 + 0.035, 0.18 + i * 0.2, 0.014, 0.014); c.fillStyle = INK; c.fill(); }
    c.beginPath(); c.rect(-0.3 + t * 0.08, 0.22, 0.17, 0.15); ink(c, 0.02);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(t * 0.1, 0.03); c.lineTo(t * 0.1 + s * 0.18, 0.0); c.lineTo(t * 0.1 + s * 0.07, 0.14); c.closePath(); c.fillStyle = base; c.fill(); ink(c, 0.024); }
    c.save(); shape(); c.clip(); c.fillStyle = '#6B3F1F'; c.fillRect(-1, h * 0.84, 2, 0.08); c.restore();
    c.beginPath(); c.rect(t * 0.1 - 0.055, h * 0.835, 0.11, 0.09); c.fillStyle = '#C9A24A'; c.fill(); ink(c, 0.02);
  } else if (k === 'coverall') {
    cel(c, shape, '#E26A22', '#B8521A', lw);
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(t * 0.1, 0.03); c.lineTo(t * 0.1 + s * 0.2, 0.0); c.lineTo(t * 0.1 + s * 0.08, 0.15); c.closePath(); c.fillStyle = '#1F2A44'; c.fill(); ink(c, 0.024); }
    c.beginPath(); c.moveTo(t * 0.1, 0.12); c.lineTo(t * 0.1, h); ink(c, 0.02);
    c.beginPath(); c.rect(0.1 + t * 0.08, 0.25, 0.16, 0.13); ink(c, 0.02);
  }
}

// ---------------------------------------------------------------- heads: hair behind / hat / face extras
function headBack(c, name, P) {
  const t = P.turn || 0;
  if (name === 'engineer') {
    // glossy blue-black bob: covers crown, back and sides down to the cheeks
    c.beginPath(); c.ellipse(-t * 0.04, 0.02, 0.6, 0.6, 0, Math.PI * 0.92, Math.PI * 2.08); c.lineTo(0.6 - t * 0.04, 0.32); c.quadraticCurveTo(0.45, 0.4, 0.38, 0.3); c.lineTo(-0.38, 0.3); c.quadraticCurveTo(-0.45, 0.4, -0.6 - t * 0.04, 0.32); c.closePath();
    c.fillStyle = '#111111'; c.fill(); ink(c, 0.05);
  }
  if (name === 'bearded') {
    c.beginPath(); c.moveTo(-0.56, -0.1); c.quadraticCurveTo(-0.68, 0.45, -0.55, 0.78); c.lineTo(0.55, 0.78); c.quadraticCurveTo(0.68, 0.45, 0.56, -0.1); c.closePath();
    c.fillStyle = '#6B4024'; c.fill(); ink(c, 0.05);
  }
  if (name === 'rival' || name === 'redcap') {
    for (const s of [-1, 1]) { ell(c, s * 0.49, 0.05, 0.07, 0.13); c.fillStyle = name === 'rival' ? '#7A4A2A' : '#6B4024'; c.fill(); ink(c, 0.04); }
  }
}
function headFront(c, name, P) {
  const t = P.turn || 0, lw = 0.05;
  if (name === 'engineer') {
    // long diagonal fringe across the forehead + parting + white gloss arc
    c.beginPath(); c.moveTo(-0.56 - t * 0.04, 0.08); c.bezierCurveTo(-0.58, -0.45, 0.2, -0.64, 0.55 - t * 0.02, -0.2);
    c.bezierCurveTo(0.42 + t * 0.05, -0.3, 0.2 + t * 0.06, -0.3, 0.0 + t * 0.08, -0.22);
    c.bezierCurveTo(-0.2 + t * 0.05, -0.16, -0.36, -0.1, -0.46, 0.1); c.closePath();
    c.fillStyle = '#111111'; c.fill(); ink(c, lw);
    c.beginPath(); c.arc(-0.05 - t * 0.04, -0.03, 0.43, Math.PI * 1.22, Math.PI * 1.42); c.lineWidth = 0.03; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.stroke();
    // yellow pencil behind the RIGHT ear: screen-left in a front view, tip up
    c.save(); c.translate(-0.5 - t * 0.05, -0.08); c.rotate(-0.5);
    c.beginPath(); c.rect(-0.035, -0.28, 0.07, 0.36); c.fillStyle = '#F7C531'; c.fill(); ink(c, 0.025);
    c.beginPath(); c.moveTo(-0.035, -0.28); c.lineTo(0, -0.38); c.lineTo(0.035, -0.28); c.closePath(); c.fillStyle = '#E9C9A0'; c.fill(); ink(c, 0.022);
    c.beginPath(); c.moveTo(-0.012, -0.345); c.lineTo(0, -0.38); c.lineTo(0.012, -0.345); c.closePath(); c.fillStyle = INK; c.fill();
    c.restore();
  }
  const up = (fn) => { c.save(); c.translate(0, -0.11); fn(); c.restore(); };
  if (name === 'rival') up(() => hardHat(c, '#EBD48C', '#C9B060', t, true, '#F2672A'));
  if (name === 'yellowhat') up(() => hardHat(c, '#FFC51E', '#D9A300', t, false));
  if (name === 'crew') {
    for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sd * 0.47, -0.17); c.quadraticCurveTo(sd * 0.5, 0.2, sd * 0.36, 0.33); c.lineWidth = 0.03; c.strokeStyle = '#5A3A1A'; c.stroke(); }
    c.beginPath(); c.ellipse(0, 0.0, 0.47, 0.45, 0, Math.PI * 0.22, Math.PI * 0.78); c.lineWidth = 0.03; c.strokeStyle = '#5A3A1A'; c.stroke();
    up(() => hardHat(c, '#F2862A', '#C9651A', t, false));
  }
  if (name === 'oldboss') {
    for (const s of [-1, 1]) {   // flat grey side tufts like ear-muffs
      c.beginPath(); c.ellipse(s * 0.5, 0.03, 0.1, 0.17, s * 0.15, 0, TAU); c.fillStyle = '#C9CDD2'; c.fill(); ink(c, 0.04);
      c.beginPath(); c.moveTo(s * 0.47, -0.08); c.lineTo(s * 0.55, -0.02); c.moveTo(s * 0.46, 0.05); c.lineTo(s * 0.56, 0.1); ink(c, 0.018);
    }
  }
  if (name === 'bearded') {
    // cap with sunglasses on top + beard
    c.save(); c.translate(0, -0.1);
    c.beginPath(); c.moveTo(-0.5, -0.12); c.bezierCurveTo(-0.5, -0.62, 0.5, -0.62, 0.5, -0.12); c.closePath(); c.fillStyle = '#4E5A2E'; c.fill(); ink(c, lw);
    c.beginPath(); c.ellipse(0.12 + t * 0.12, -0.11, 0.42, 0.07, 0, 0, Math.PI); c.fillStyle = '#3E4824'; c.fill(); ink(c, 0.04);
    ell(c, t * 0.1, -0.33, 0.055, 0.055); c.fillStyle = '#fff'; c.fill(); ink(c, 0.02);
    for (const s of [-1, 1]) { ell(c, s * 0.13, -0.5, 0.1, 0.06); c.fillStyle = '#151515'; c.fill(); ink(c, 0.025); }
    c.restore();
    c.save(); c.translate(0, 0.09);
    c.beginPath(); c.moveTo(-0.37, 0.05); c.bezierCurveTo(-0.45, 0.62, -0.18, 0.82, t * 0.08, 0.84); c.bezierCurveTo(0.18, 0.82, 0.45, 0.62, 0.37, 0.05);
    c.bezierCurveTo(0.3, 0.2, 0.2, 0.15, 0.12 + t * 0.1, 0.17); c.quadraticCurveTo(t * 0.1, 0.12, -0.12 + t * 0.1, 0.17); c.bezierCurveTo(-0.2, 0.15, -0.3, 0.2, -0.37, 0.05);
    c.fillStyle = '#6B4024'; c.fill(); ink(c, 0.045);
    c.restore();
  }
  if (name === 'redcap') {
    c.save(); c.translate(0, -0.1);
    c.beginPath(); c.moveTo(-0.5, -0.1); c.bezierCurveTo(-0.5, -0.6, 0.5, -0.6, 0.5, -0.1); c.closePath(); c.fillStyle = '#D23B2E'; c.fill(); ink(c, lw);
    c.beginPath(); c.ellipse(0.16 + t * 0.15, -0.1, 0.4, 0.065, 0, 0, Math.PI); c.fillStyle = '#A82A20'; c.fill(); ink(c, 0.04);
    ell(c, t * 0.1, -0.5, 0.04, 0.025); c.fillStyle = '#A82A20'; c.fill(); ink(c, 0.02);
    c.restore();
  }
}
function hardHat(c, col, sh, t, badge, badgeCol) {
  c.beginPath(); c.moveTo(-0.52, -0.08); c.bezierCurveTo(-0.54, -0.66, 0.54, -0.66, 0.52, -0.08); c.closePath();
  c.fillStyle = col; c.fill();
  c.save(); c.clip(); c.fillStyle = sh; c.beginPath(); c.ellipse(0.2, -0.05, 0.5, 0.3, 0, 0, TAU); c.fill(); c.restore();
  c.beginPath(); c.moveTo(-0.52, -0.08); c.bezierCurveTo(-0.54, -0.66, 0.54, -0.66, 0.52, -0.08); c.closePath(); ink(c, 0.05);
  c.beginPath(); c.moveTo(t * 0.1 - 0.05, -0.52); c.quadraticCurveTo(t * 0.1, -0.3, t * 0.1 - 0.03, -0.1); c.lineWidth = 0.07; c.strokeStyle = sh; c.stroke(); ink(c, 0.018);
  c.beginPath(); c.ellipse(t * 0.06, -0.08, 0.6, 0.08, 0, 0, TAU); c.fillStyle = col; c.fill(); ink(c, 0.045);
  c.beginPath(); c.arc(-0.18, -0.35, 0.2, Math.PI * 1.15, Math.PI * 1.45); c.lineWidth = 0.035; c.strokeStyle = 'rgba(255,255,255,0.8)'; c.stroke();
  if (badge) { ell(c, 0.2 + t * 0.12, -0.24, 0.06, 0.05); c.fillStyle = badgeCol; c.fill(); ink(c, 0.018); }
}
function faceExtras(c, name, P) {
  const t = P.turn || 0;
  if (name === 'rival') {
    // black rounded aviators with a sky highlight; pink blush; toothpick
    for (const s of [-1, 1]) {
      c.beginPath(); c.ellipse(t * 0.13 + s * 0.17, 0.02, 0.15, 0.11, s * -0.12, 0, TAU); c.fillStyle = '#0D0D0D'; c.fill(); ink(c, 0.035);
      c.beginPath(); c.ellipse(t * 0.13 + s * 0.17 - 0.05, -0.02, 0.05, 0.025, -0.5, 0, TAU); c.fillStyle = P.glint || 'rgba(156,201,242,0.9)'; c.fill();
    }
    c.beginPath(); c.moveTo(t * 0.13 - 0.03, -0.01); c.lineTo(t * 0.13 + 0.03, -0.01); ink(c, 0.03);
    for (const s of [-1, 1]) { ell(c, t * 0.13 + s * 0.31, 0.17, 0.07, 0.045); c.fillStyle = 'rgba(245,154,166,0.95)'; c.fill(); }
    if (!P.noPick) {
      const a = 0.35 + Math.sin(P.pick || 0) * 0.25;
      const mx = t * 0.11 + 0.07, my = 0.22;
      c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(a) * 0.2, my - Math.sin(a) * 0.2 + 0.03); c.lineWidth = 0.028; c.strokeStyle = '#E8CFA0'; c.lineCap = 'round'; c.stroke();
    }
  }
  if (name === 'oldboss') {
    for (const s of [-1, 1]) { ell(c, t * 0.13 + s * 0.16, 0.0, 0.11, 0.1); c.lineWidth = 0.025; c.strokeStyle = '#2B2B2B'; c.stroke(); c.fillStyle = 'rgba(200,230,255,0.15)'; c.fill(); }
    c.beginPath(); c.moveTo(t * 0.13 - 0.05, -0.01); c.lineTo(t * 0.13 + 0.05, -0.01); c.lineWidth = 0.022; c.stroke();
    // walrus moustache covers the mouth
    const mc = P.mustache || '#E4E6EA', x = t * 0.12;
    c.beginPath(); c.moveTo(x, 0.13);
    c.bezierCurveTo(x - 0.1, 0.08, x - 0.3, 0.12, x - 0.31, 0.3); c.bezierCurveTo(x - 0.25, 0.27, x - 0.2, 0.33, x - 0.15, 0.29); c.bezierCurveTo(x - 0.1, 0.34, x - 0.04, 0.3, x, 0.3);
    c.bezierCurveTo(x + 0.04, 0.3, x + 0.1, 0.34, x + 0.15, 0.29); c.bezierCurveTo(x + 0.2, 0.33, x + 0.25, 0.27, x + 0.31, 0.3); c.bezierCurveTo(x + 0.3, 0.12, x + 0.1, 0.08, x, 0.13);
    c.fillStyle = mc; c.fill(); ink(c, 0.035);
  }
  if (name === 'yellowhat') {
    const x = t * 0.12, mc = '#D9DCE0';
    c.beginPath(); c.moveTo(x, 0.16); c.bezierCurveTo(x - 0.12, 0.1, x - 0.26, 0.14, x - 0.32, 0.08); c.bezierCurveTo(x - 0.3, 0.22, x - 0.18, 0.26, x, 0.22);
    c.bezierCurveTo(x + 0.18, 0.26, x + 0.3, 0.22, x + 0.32, 0.08); c.bezierCurveTo(x + 0.26, 0.14, x + 0.12, 0.1, x, 0.16); c.fillStyle = mc; c.fill(); ink(c, 0.03);
  }
  if (name === 'redcap') {
    const x = t * 0.12;
    c.beginPath(); c.moveTo(x - 0.12, 0.17); c.quadraticCurveTo(x, 0.12, x + 0.12, 0.17); c.quadraticCurveTo(x, 0.22, x - 0.12, 0.17); c.fillStyle = '#C9CDD2'; c.fill(); ink(c, 0.025);
  }
  if (name === 'crew') {
    const x = t * 0.12;   // thick block "П" moustache framing a down-turned mouth
    c.beginPath(); c.moveTo(x - 0.15, 0.32); c.lineTo(x - 0.15, 0.15); c.lineTo(x + 0.15, 0.15); c.lineTo(x + 0.15, 0.32); c.lineTo(x + 0.09, 0.32); c.lineTo(x + 0.09, 0.2); c.lineTo(x - 0.09, 0.2); c.lineTo(x - 0.09, 0.32); c.closePath();
    c.fillStyle = INK; c.fill();
  }
}

// ---------------------------------------------------------------- the whole figure
export function drawChar(ctx, name, P) {
  const spec = SPEC[name], s = P.s;
  if (!spec || s < 1) return;
  const lw = 0.05;
  const step = P.step;
  const bob = (step != null ? Math.abs(Math.sin(step)) * 0.06 : 0) + (P.bob || 0);
  const H = spec.h, legL = spec.legs, [tw, th] = spec.torso;
  const hipY = -legL - bob, torsoTop = hipY - th, headY = torsoTop - 0.42 + (P.headDy || 0);
  ctx.save();
  ctx.translate(P.x, P.y); ctx.scale(s * (P.flip ? -1 : 1), s);
  if (P.lean) ctx.rotate(P.lean);
  if (P.squash) ctx.scale(1 + P.squash, 1 - P.squash);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // ground shadow
  if (P.shadow !== false) { ell(ctx, 0, 0.02, 0.55, 0.1); ctx.fillStyle = 'rgba(60,30,10,0.28)'; ctx.fill(); }
  // legs
  const legW = 0.065;
  for (const side of [-1, 1]) {
    const ph = step != null ? Math.sin(step + (side > 0 ? Math.PI : 0)) : 0;
    const hx = side * tw * 0.22, fx = side * 0.2 + ph * 0.22 + (P.stance || 0) * side, fy = step != null ? -Math.max(0, Math.cos(step + (side > 0 ? Math.PI : 0))) * 0.1 : 0;
    limb(ctx, hx, hipY + 0.02, fx, fy - 0.04, (P.legBend || 0.06) * side, legW);
    ell(ctx, fx + (P.turn || 0) * 0.06 + side * 0.03, fy - 0.035, 0.13, 0.065); ctx.fillStyle = INK; ctx.fill();
  }
  // arms behind
  const shY = torsoTop + 0.16, shX = tw * 0.42;
  const arm = (side, target, front) => {
    if (!target || !!target[2] !== !front) return;
    const sx = side * shX, sy = shY;
    const hx = sx + target[0], hy = sy + target[1];
    limb(ctx, sx, sy, hx, hy, (target[3] ?? 0.12) * side, 0.06);
    mitten(ctx, hx, hy, 0.085);
    if (target[4]) target[4](ctx, hx, hy);   // prop in hand
  };
  arm(-1, P.armL || [-0.12, 0.62, 1], false); arm(1, P.armR || [0.12, 0.62, 1], false);
  // torso
  ctx.save(); ctx.translate((P.turn || 0) * 0.03, torsoTop); torso(ctx, name, spec, P, lw);
  if (P.oil) {
    const sh = torsoShape(ctx, spec, P); ctx.save(); sh(); ctx.clip();
    ctx.fillStyle = 'rgba(26,18,13,0.93)'; ctx.beginPath(); ctx.moveTo(-1, -0.1);
    for (let i = 0; i <= 10; i++) { const x = -1 + i * 0.2; ctx.lineTo(x, P.oil * (0.5 + 0.45 * Math.sin(i * 1.9 + 0.5)) * th); }
    ctx.lineTo(1, -0.1); ctx.closePath(); ctx.fill();
    ctx.restore(); sh(); ink(ctx, lw);
  }
  ctx.restore();
  // arms in front (target[2] truthy)
  arm(-1, P.armL || [-0.12, 0.62, 1], true); arm(1, P.armR || [0.12, 0.62, 1], true);
  // head
  ctx.save(); ctx.translate((P.turn || 0) * 0.05, headY);
  if (P.headTilt) ctx.rotate(P.headTilt);
  headBack(ctx, name, P);
  const skin = P.face || spec.skin, shade = P.faceShade || spec.shade;
  const headShape = () => { ctx.beginPath(); ctx.ellipse(0, 0, 0.52, 0.48, 0, 0, TAU); };
  cel(ctx, headShape, skin, shade, lw, [0.08, 0.07]);
  face(ctx, { ...P, sunglasses: name === 'rival', noBrows: name === 'rival' || P.noBrows, noMouth: name === 'oldboss' && !(P.mouth > 0.08 || ['shout', 'shock'].includes(P.expr)) }, spec, 0, 0);
  faceExtras(ctx, name, P);
  headFront(ctx, name, P);
  if (P.oil) { // drenched in crude: dark drips over head
    ctx.save(); headShape(); ctx.clip();
    ctx.fillStyle = 'rgba(26,18,13,0.92)'; ctx.beginPath(); ctx.moveTo(-0.6, -0.6); ctx.lineTo(0.6, -0.6);
    for (let i = 0; i <= 8; i++) { const x = 0.6 - i * 0.15, d = -0.2 + P.oil * (0.35 + 0.25 * Math.sin(i * 2.3)); ctx.lineTo(x, d); }
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.restore();
  ctx.restore();
}

// steam puffs over an angry head (pure in t)
export function steam(ctx, x, y, s, t, k) {
  if (k <= 0) return;
  for (let i = 0; i < 6; i++) {
    const ph = ((t * 0.9 + i / 6) % 1), side = i % 2 ? 1 : -1;
    const px = x + side * s * (0.35 + ph * 0.25), py = y - s * (0.35 + ph * 0.9), r = s * (0.08 + ph * 0.12);
    ctx.globalAlpha = k * (1 - ph) * 0.95;
    ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.arc(px + r * 0.8, py + r * 0.2, r * 0.7, 0, TAU); ctx.arc(px - r * 0.7, py + r * 0.3, r * 0.6, 0, TAU);
    ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.lineWidth = s * 0.03; ctx.strokeStyle = 'rgba(20,20,20,0.6)'; ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
