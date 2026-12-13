// inserts.js: the 2-D graphic devices of the original, rebuilt clean: tear-off calendar, DAY | LEAKS
// flip board, race chart, newspaper, thermometer, gauge, prize card, NO TURNS sign, red arrow,
// subtitles and the two ad banners. Every function is a pure function of its arguments.
import * as M from '../lib/motion.js';
const { W, H, E, prog, lerp, clamp, springU, SPRING } = M;
const INK = '#141414';
const TAU = Math.PI * 2;
export const DISPLAY = 'Display', UI = 'UI';
// springU works in beats; the film is timed in seconds, so feed it t * 2 (grid is 120 bpm)
export const sp = (t, t0, preset = SPRING.bouncy) => springU(t * 2, t0 * 2, preset);

function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function shadowed(c, blur, dy, fn, col = 'rgba(20,10,0,0.35)') { c.save(); c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetY = dy; fn(); c.restore(); }
export function outlinedText(c, str, x, y, size, fill = '#fff', stroke = INK, sw = 0.14, align = 'center', weight = 900, fam = DISPLAY) {
  c.font = `${weight} ${size}px ${fam}`; c.textAlign = align; c.textBaseline = 'alphabetic';
  c.lineJoin = 'round'; c.miterLimit = 2;
  c.lineWidth = size * sw; c.strokeStyle = stroke; c.strokeText(str, x, y);
  c.fillStyle = fill; c.fillText(str, x, y);
}

// ---------------------------------------------------------------- subtitles: one word at a time
const ACCENT = new Set(['ПИТОН', 'БАХ', 'ТЫСЯЧУ', 'ПЕТЕЛЬ', 'КАРАКУЛИ', 'КРЕНДЕЛЬКИ', 'ГЕЙЗЕРОМ', 'ГАРМОШКА', 'КАПЛИ', 'ЛИНЕЙКЕ', 'УЗЛАМИ']);
export function subtitles(c, t, words, y = 1365) {
  let w = null;
  for (const x of words) { if (t >= x.s - 0.04 && t < x.e + 0.25) w = x; if (x.s > t) break; }
  // hold the word until the next one starts (no flicker in short gaps)
  for (let i = 0; i < words.length; i++) {
    if (t >= words[i].s - 0.04 && (i + 1 >= words.length || t < words[i + 1].s - 0.04) && t < words[i].e + 0.6) w = words[i];
  }
  if (!w) return;
  const str = w.w.replace(/[«»,.!?:—]/g, '').trim().toUpperCase();
  if (!str) return;
  const k = sp(t, w.s - 0.04, SPRING.snappy);
  const big = str === 'БАХ';
  let size = big ? 190 : 104;
  c.font = `900 ${size}px ${DISPLAY}`;
  const wd = c.measureText(str).width;
  if (wd > 920) size = Math.floor(size * 920 / wd);
  const sc = lerp(0.82, 1, Math.min(1.08, k));
  c.save(); c.translate(W / 2, y); c.scale(sc, sc);
  if (big) c.rotate(-0.06);
  shadowed(c, 18, 8, () => outlinedText(c, str, 0, 0, size, ACCENT.has(str) ? '#FFD23F' : '#FFFFFF', INK, 0.16), 'rgba(0,0,0,0.45)');
  c.restore();
}

// ---------------------------------------------------------------- ad banners (placeholders, swap in BANNERS)
export function banner(c, t, B) {
  const { t0, t1 } = B;
  if (t < t0 - 0.1 || t > t1 + 0.6) return;
  const kin = sp(t, t0, SPRING.gentle), kout = E.inBack(prog(t, t1, t1 + 0.45), 1.4);
  const x = lerp(W + 40, 80, Math.min(kin, 1.04)) + kout * (W + 100), y = 270, w = 920, h = 200;
  shadowed(c, 30, 12, () => { rr(c, x, y, w, h, 40); c.fillStyle = '#FFFFFF'; c.fill(); });
  c.save(); rr(c, x, y, w, h, 40); c.clip();
  const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, B.c1); g.addColorStop(1, B.c2);
  c.fillStyle = g; c.fillRect(x, y, 230, h);
  // product tile: icon
  c.fillStyle = 'rgba(255,255,255,0.95)'; c.beginPath(); c.arc(x + 115, y + 100, 62, 0, TAU); c.fill();
  c.fillStyle = B.c1; c.font = `900 70px ${DISPLAY}`; c.textAlign = 'center'; c.fillText(B.icon, x + 115, y + 125);
  // shimmer sweep
  const sh = ((t - t0) * 0.6) % 1.6 - 0.3;
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.moveTo(x + sh * w, y); c.lineTo(x + sh * w + 60, y); c.lineTo(x + sh * w - 40, y + h); c.lineTo(x + sh * w - 100, y + h); c.fill();
  c.restore();
  rr(c, x + 260, y + 28, 150, 40, 20); c.fillStyle = '#F2F2F2'; c.fill();
  c.fillStyle = '#7A7A7A'; c.font = `700 24px ${UI}`; c.textAlign = 'center'; c.fillText('РЕКЛАМА', x + 335, y + 56);
  c.textAlign = 'left'; c.fillStyle = INK; c.font = `900 50px ${DISPLAY}`; c.fillText(B.title, x + 260, y + 122);
  c.fillStyle = '#555'; c.font = `700 28px ${UI}`; c.fillText(B.sub, x + 262, y + 166, w - 200 - 262 - 18);
  // CTA pill
  rr(c, x + w - 200, y + 120, 170, 56, 28); c.fillStyle = B.c1; c.fill();
  c.fillStyle = '#fff'; c.font = `900 28px ${DISPLAY}`; c.textAlign = 'center'; c.fillText(B.cta, x + w - 115, y + 158);
}

// ---------------------------------------------------------------- tear-off calendar
export function calendar(c, t, t0, label, prevLabel, cx = W / 2, cy = 820, scale = 1) {
  const kin = sp(t, t0 - 0.35, SPRING.bouncy);
  c.save(); c.translate(cx, cy + (1 - Math.min(1, kin)) * 900); c.scale(scale, scale);
  const w = 640, h = 720;
  shadowed(c, 40, 20, () => { rr(c, -w / 2, -h / 2, w, h, 36); c.fillStyle = '#FFF8EA'; c.fill(); });
  const page = (str, rot, alpha) => {
    c.save(); c.globalAlpha = alpha; c.translate(0, -h / 2 + 130); c.rotate(rot); c.translate(0, h / 2 - 130);
    rr(c, -w / 2 + 14, -h / 2 + 120, w - 28, h - 134, 24); c.fillStyle = '#FFFDF6'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#E7DCC4'; c.stroke();
    const [a, b] = str.split(' ');
    c.fillStyle = '#2A2A2A'; c.textAlign = 'center'; c.font = `900 78px ${DISPLAY}`; c.fillText(a, 0, -h / 2 + 250);
    c.font = `900 330px ${DISPLAY}`; c.fillText(b, 0, h / 2 - 120);
    c.fillStyle = '#CFC6B3'; for (let i = 0; i < 3; i++) rr(c, -200, h / 2 - 90 + i * 0, 400, 14, 7), c.fill();
    c.restore();
  };
  page(label, 0, 1);
  // the previous page tears off and falls
  const f = prog(t, t0, t0 + 0.45);
  if (f < 1) {
    c.save(); c.translate(-w * 0.3 * E.inQuad(f), 900 * E.inQuad(f));
    page(prevLabel, -0.9 * E.inQuad(f), 1 - f * 0.6);
    c.restore();
  }
  // red header with two rings
  c.save(); rr(c, -w / 2, -h / 2, w, 140, [36, 36, 0, 0]); c.fillStyle = '#D83A2E'; c.fill(); c.restore();
  for (const s of [-1, 1]) { rr(c, s * 150 - 16, -h / 2 - 50, 32, 100, 16); c.fillStyle = '#C9CED6'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#6E7681'; c.stroke(); }
  c.restore();
}

// ---------------------------------------------------------------- DAY | LEAKS flip board
function flipDigit(c, x, y, w, h, ch, prevCh, f) {
  rr(c, x, y, w, h, 12); c.fillStyle = '#1B1B1E'; c.fill();
  c.save(); rr(c, x, y, w, h, 12); c.clip();
  // flap: the old digit folds flat, the new one unfolds (scaleY through the hinge)
  const first = f < 0.5, k = first ? 1 - f * 2 : f * 2 - 1;
  c.translate(x + w / 2, y + h / 2); c.scale(1, Math.max(0.02, k));
  c.fillStyle = first ? '#E8E8E8' : '#fff'; c.font = `900 ${h * 0.78}px ${DISPLAY}`; c.textAlign = 'center';
  c.fillText(first ? prevCh : ch, 0, h * 0.3);
  c.restore();
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(x, y + h / 2 - 2, w, 4);
}
export function leakBoard(c, t, o) {
  // o: { t0, day:[from,to,tFlip], leaks:'0', color:'#E3B53A'|'#1C8C86', title, x, y, scale }
  const k = sp(t, o.t0, SPRING.bouncy);
  c.save(); c.translate(o.x ?? W / 2, (o.y ?? 760) + (1 - Math.min(1, k)) * -1100); c.scale(o.scale || 1, o.scale || 1); c.rotate((1 - Math.min(1, k)) * 0.15);
  // post + gauge on top
  if (!o.noPost) { c.fillStyle = '#6B4A2E'; c.fillRect(-26, 200, 52, 700); }
  const w = 760, h = 430;
  shadowed(c, 40, 18, () => { rr(c, -w / 2, -h / 2, w, h, 30); c.fillStyle = o.color; c.fill(); });
  c.lineWidth = 10; c.strokeStyle = 'rgba(0,0,0,0.25)'; rr(c, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 22); c.stroke();
  for (const [x, y] of [[-w / 2 + 30, -h / 2 + 30], [w / 2 - 30, -h / 2 + 30], [-w / 2 + 30, h / 2 - 30], [w / 2 - 30, h / 2 - 30]]) { c.fillStyle = '#9AA0A8'; c.beginPath(); c.arc(x, y, 10, 0, TAU); c.fill(); }
  c.fillStyle = o.ink || '#1B1B1E'; c.textAlign = 'center'; c.font = `900 64px ${DISPLAY}`;
  c.fillText(o.lab1 || 'ДЕНЬ', -w / 4, -h / 2 + 105); c.fillText(o.lab2 || 'УТЕЧКИ', w / 4, -h / 2 + 105);
  c.fillRect(-5, -h / 2 + 50, 10, h - 100);
  const [d0, d1, tf] = o.day;
  const f = prog(t, tf, tf + 0.35);
  const prev = String(d0).padStart(2, '0'), nxt = String(d1).padStart(2, '0');
  for (let i = 0; i < 2; i++) flipDigit(c, -w / 4 - 125 + i * 130, -h / 2 + 140, 120, 190, nxt[i], prev[i], nxt[i] === prev[i] ? 1 : prog(t, tf + i * 0.06, tf + 0.3 + i * 0.06));
  for (let i = 0; i < 2; i++) flipDigit(c, w / 4 - 125 + i * 130, -h / 2 + 140, 120, 190, (o.leaks || '00')[i], (o.leaks || '00')[i], 1);
  if (o.check) {
    const kc = sp(t, o.check, SPRING.bouncy);
    if (kc > 0) {
      c.save(); c.translate(w / 2 - 20, -h / 2 + 10); c.scale(kc, kc);
      c.beginPath(); c.arc(0, 0, 70, 0, TAU); c.fillStyle = '#2DBE60'; c.fill(); c.lineWidth = 10; c.strokeStyle = '#fff'; c.stroke();
      c.beginPath(); c.moveTo(-30, 2); c.lineTo(-8, 26); c.lineTo(34, -24); c.lineWidth = 16; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
      c.restore();
    }
  }
  if (o.drop) {   // crossed-out droplet stamp: "no leaks"
    const kd = sp(t, o.drop, SPRING.bouncy);
    if (kd > 0) {
      c.save(); c.translate(0, h / 2 + 150); c.scale(kd, kd); c.rotate(-0.08);
      shadowed(c, 20, 8, () => { rr(c, -300, -80, 600, 160, 30); c.fillStyle = '#fff'; c.fill(); });
      c.fillStyle = '#1A120D'; c.beginPath(); c.moveTo(-210, -50); c.quadraticCurveTo(-170, 0, -170, 20); c.arc(-210, 20, 40, 0, Math.PI); c.quadraticCurveTo(-250, 0, -210, -50); c.fill();
      c.strokeStyle = '#E03A2A'; c.lineWidth = 14; c.beginPath(); c.arc(-210, 5, 62, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(-252, -38); c.lineTo(-168, 48); c.stroke();
      c.fillStyle = INK; c.textAlign = 'left'; c.font = `900 64px ${DISPLAY}`; c.fillText(o.dropText || '0 УТЕЧЕК', -120, 24);
      c.restore();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------- race chart (wall board)
export function raceChart(c, w, h, k, gapK = 0) {
  c.fillStyle = '#F6F3EA'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#5B4A3A'; c.lineWidth = 18; c.strokeRect(9, 9, w - 18, h - 18);
  c.fillStyle = '#1B1B1E'; c.font = `900 ${h * 0.11}px ${DISPLAY}`; c.textAlign = 'center'; c.fillText('ГОНКА ДО 300 КМ', w / 2, h * 0.16);
  const x0 = w * 0.1, x1 = w * 0.92, y0 = h * 0.86, y1 = h * 0.25;
  c.strokeStyle = '#B8B0A0'; c.lineWidth = 3;
  for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.fillStyle = '#6B6255'; c.font = `700 ${h * 0.05}px ${UI}`; c.fillText(String(i * 50), x, y0 + h * 0.07); }
  // finish flag
  c.fillStyle = '#1B1B1E'; c.fillRect(x1 - 3, y1 - h * 0.04, 6, y0 - y1 + h * 0.04);
  const line = (col, km, y, lab) => {
    const xe = lerp(x0, x1, (km / 300) * k);
    c.strokeStyle = col; c.lineWidth = h * 0.045; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(xe, y); c.stroke();
    c.fillStyle = col; c.beginPath(); c.arc(xe, y, h * 0.04, 0, TAU); c.fill();
    c.fillStyle = col; c.font = `900 ${h * 0.065}px ${DISPLAY}`; c.textAlign = 'left'; c.fillText(lab, x0, y - h * 0.05);
  };
  line('#F2672A', 240, h * 0.47, 'SHARPEDGE');
  line('#17A398', 60, h * 0.72, 'TRAILBLAZER');
  if (gapK > 0) {  // translucent red arrow: the gap
    const xa = lerp(x0, x1, (60 / 300) * k), xb = lerp(x0, x1, (240 / 300) * k), y = h * 0.6;
    const xe = lerp(xa, xb, E.outCubic(gapK));
    c.fillStyle = 'rgba(225,40,40,0.8)'; c.beginPath(); c.moveTo(xa, y - 16); c.lineTo(xe - 40, y - 16); c.lineTo(xe - 40, y - 40); c.lineTo(xe, y); c.lineTo(xe - 40, y + 40); c.lineTo(xe - 40, y + 16); c.lineTo(xa, y + 16); c.closePath(); c.fill();
    if (gapK > 0.6) { c.fillStyle = '#E02828'; c.font = `900 ${h * 0.09}px ${DISPLAY}`; c.textAlign = 'center'; c.globalAlpha = clamp((gapK - 0.6) / 0.3); c.fillText('+180 КМ', (xa + xb) / 2, y + h * 0.13); c.globalAlpha = 1; }
  }
}

// ---------------------------------------------------------------- newspaper
export function newspaper(c, t, t0, cx = W / 2, cy = 860, scale = 1) {
  const k = clamp((t - t0) / 0.55);
  const spin = (1 - E.outCubic(k)) * TAU * 1.5, s = lerp(0.05, 1, E.outBack(k, 1.3)) * scale;
  if (k <= 0) return;
  c.save(); c.translate(cx, cy); c.rotate(spin - 0.06); c.scale(s, s);
  const w = 860, h = 1040;
  shadowed(c, 50, 24, () => { c.fillStyle = '#F2ECDD'; c.fillRect(-w / 2, -h / 2, w, h); });
  c.fillStyle = '#1B1B1E'; c.textAlign = 'center';
  c.font = `900 64px ${DISPLAY}`; c.fillText('ПУСТЫННЫЙ ВЕСТНИК', 0, -h / 2 + 100);
  c.fillRect(-w / 2 + 40, -h / 2 + 125, w - 80, 6); c.fillRect(-w / 2 + 40, -h / 2 + 140, w - 80, 2);
  c.font = `900 118px ${DISPLAY}`; c.fillText('ТРУБА-МЕЧТА?', 0, -h / 2 + 275);
  // cartoon: a teal pipe tied in a knot
  c.save(); c.translate(0, 40); c.fillStyle = '#E6DFCC'; c.fillRect(-w / 2 + 60, -180, w - 120, 380);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const knot = () => { c.beginPath(); c.moveTo(-340, 120); c.bezierCurveTo(-150, 120, -60, 60, -40, -40); c.bezierCurveTo(-20, -150, 120, -150, 110, -40); c.bezierCurveTo(100, 50, -110, 40, -100, -60); c.bezierCurveTo(-90, -150, 60, -120, 80, 20); c.bezierCurveTo(100, 110, 200, 120, 340, 120); };
  knot(); c.lineWidth = 62; c.strokeStyle = INK; c.stroke(); knot(); c.lineWidth = 48; c.strokeStyle = '#17A398'; c.stroke();
  knot(); c.lineWidth = 10; c.strokeStyle = 'rgba(255,255,255,0.45)'; c.translate(-6, -10); c.stroke();
  c.restore();
  c.fillStyle = '#9A937F'; for (let i = 0; i < 7; i++) { c.fillRect(-w / 2 + 60, h / 2 - 270 + i * 34, (i % 3 === 2 ? 0.6 : 1) * (w / 2 - 90), 14); c.fillRect(30, h / 2 - 270 + i * 34, (i % 4 === 3 ? 0.5 : 1) * (w / 2 - 90), 14); }
  c.restore();
}

// ---------------------------------------------------------------- thermometer
export function thermometer(c, t, t0, val, cx = 230, cy = 820, scale = 1) {
  const k = sp(t, t0, SPRING.bouncy);
  if (k <= 0) return;
  c.save(); c.translate(cx - (1 - Math.min(1, k)) * 500, cy); c.scale(scale, scale);
  const hot = val > 15, col = hot ? '#E8342A' : '#3B7BE8';
  shadowed(c, 30, 12, () => { rr(c, -95, -520, 190, 760, 95); c.fillStyle = '#FFFFFF'; c.fill(); });
  rr(c, -95, -520, 190, 760, 95); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
  rr(c, -26, -460, 52, 560, 26); c.fillStyle = '#E9EEF3'; c.fill();
  const yv = (v) => lerp(60, -440, (v + 20) / 80);
  c.fillStyle = INK; c.font = `700 30px ${UI}`; c.textAlign = 'right';
  for (let v = -20; v <= 60; v += 10) { c.fillRect(30, yv(v) - 2, 22, 4); c.textAlign = 'left'; c.fillText(String(v), 58, yv(v) + 10); }
  rr(c, -20, yv(val), 40, 120 - yv(val), 20); c.fillStyle = col; c.fill();
  c.beginPath(); c.arc(0, 150, 62, 0, TAU); c.fillStyle = col; c.fill(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke();
  // big readout
  const s = `${val > 0 ? '+' : ''}${Math.round(val)}°C`;
  outlinedText(c, s, 0, -560, 120, hot ? '#FFD23F' : '#BFE3FF', INK, 0.16);
  c.restore();
}

// ---------------------------------------------------------------- pressure gauge
export function gauge(c, t, t0, v, cx, cy, r = 170, label = 'НЕФТЬ') {
  const k = sp(t, t0, SPRING.bouncy);
  if (k <= 0) return;
  c.save(); c.translate(cx, cy); c.scale(k, k);
  shadowed(c, 26, 10, () => { c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = '#C9A24A'; c.fill(); });
  c.beginPath(); c.arc(0, 0, r * 0.88, 0, TAU); c.fillStyle = '#FBFBF7'; c.fill();
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  c.lineWidth = r * 0.1; c.strokeStyle = '#E03A2A'; c.beginPath(); c.arc(0, 0, r * 0.7, lerp(a0, a1, 0.8), a1); c.stroke();
  c.fillStyle = INK; for (let i = 0; i <= 10; i++) { const a = lerp(a0, a1, i / 10); c.save(); c.rotate(a); c.fillRect(r * 0.62, -3, r * 0.16, 6); c.restore(); }
  c.font = `900 ${r * 0.2}px ${DISPLAY}`; c.textAlign = 'center'; c.fillText(label, 0, r * 0.45);
  const a = lerp(a0, a1, clamp(v));
  c.save(); c.rotate(a); c.fillStyle = '#E03A2A'; c.beginPath(); c.moveTo(-r * 0.1, -8); c.lineTo(r * 0.72, 0); c.lineTo(-r * 0.1, 8); c.fill(); c.restore();
  c.beginPath(); c.arc(0, 0, r * 0.08, 0, TAU); c.fillStyle = INK; c.fill();
  c.restore();
}

// ---------------------------------------------------------------- prize card
export function prizeCard(c, t, t0, cx = W / 2, cy = 560) {
  const k = sp(t, t0, SPRING.bouncy);
  if (k <= 0) return;
  c.save(); c.translate(cx, cy); c.scale(k, k); c.rotate(-0.04);
  shadowed(c, 30, 14, () => { rr(c, -400, -150, 800, 300, 40); c.fillStyle = '#FFF4D2'; c.fill(); });
  rr(c, -400, -150, 800, 300, 40); c.lineWidth = 12; c.strokeStyle = '#C99A1E'; c.stroke();
  // trophy
  c.save(); c.translate(-270, 10);
  c.fillStyle = '#F2C230'; c.beginPath(); c.moveTo(-70, -90); c.lineTo(70, -90); c.quadraticCurveTo(70, 20, 0, 40); c.quadraticCurveTo(-70, 20, -70, -90); c.fill();
  c.lineWidth = 12; c.strokeStyle = '#F2C230'; c.beginPath(); c.arc(-75, -50, 32, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(75, -50, 32, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
  c.fillRect(-14, 40, 28, 40); c.fillRect(-55, 80, 110, 26);
  c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-45, -80, 16, 80);
  c.restore();
  c.fillStyle = '#7A5A10'; c.font = `900 56px ${DISPLAY}`; c.textAlign = 'left'; c.fillText('ПРИЗ:', -160, -40);
  c.fillStyle = INK; c.font = `900 86px ${DISPLAY}`; c.fillText('15 ЛЕТ', -160, 50);
  c.font = `900 50px ${DISPLAY}`; c.fillText('ПРИБЫЛИ', -160, 110);
  c.restore();
  // coins burst (precomputed arcs)
  const f = t - t0;
  if (f > 0 && f < 1.6) for (let i = 0; i < 18; i++) {
    const a = -Math.PI / 2 + (M.hash01(i, 5) - 0.5) * 2.4, v = 900 + M.hash01(i, 6) * 700;
    const x = cx + Math.cos(a) * v * f, y = cy + Math.sin(a) * v * f + 1400 * f * f;
    c.save(); c.translate(x, y); c.scale(Math.cos(f * 12 + i), 1);
    c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fillStyle = '#F2C230'; c.fill(); c.lineWidth = 6; c.strokeStyle = '#B8860B'; c.stroke();
    c.restore();
  }
}

// ---------------------------------------------------------------- NO TURNS sign (crossed turn arrow)
export function noTurns(c, t, t0, x, y, s = 1) {
  const k = sp(t, t0, SPRING.bouncy);
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(s, s * k); c.rotate((1 - Math.min(1, k)) * 0.3);
  c.fillStyle = '#6B4A2E'; c.fillRect(-12, 0, 24, 330);
  c.translate(0, -140);
  shadowed(c, 20, 10, () => { c.beginPath(); c.arc(0, 0, 150, 0, TAU); c.fillStyle = '#fff'; c.fill(); });
  c.lineWidth = 30; c.strokeStyle = '#E03A2A'; c.beginPath(); c.arc(0, 0, 128, 0, TAU); c.stroke();
  c.lineWidth = 26; c.strokeStyle = INK; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(-30, 80); c.lineTo(-30, -10); c.quadraticCurveTo(-30, -40, 0, -40); c.lineTo(40, -40); c.stroke();
  c.fillStyle = INK; c.beginPath(); c.moveTo(40, -80); c.lineTo(85, -40); c.lineTo(40, 0); c.fill();
  c.strokeStyle = '#E03A2A'; c.lineWidth = 30; c.beginPath(); c.moveTo(-88, -88); c.lineTo(88, 88); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------- translucent red arrow (infographic)
export function redArrow(c, k, x0, y0, x1, y1, w = 60) {
  if (k <= 0) return;
  const xe = lerp(x0, x1, E.outCubic(k)), ye = lerp(y0, y1, E.outCubic(k));
  const a = Math.atan2(ye - y0, xe - x0), L = Math.hypot(xe - x0, ye - y0);
  c.save(); c.translate(x0, y0); c.rotate(a);
  c.fillStyle = 'rgba(230,30,30,0.72)';
  c.beginPath(); c.moveTo(0, -w * 0.32); c.lineTo(Math.max(0, L - w), -w * 0.32); c.lineTo(Math.max(0, L - w), -w * 0.75); c.lineTo(L, 0); c.lineTo(Math.max(0, L - w), w * 0.75); c.lineTo(Math.max(0, L - w), w * 0.32); c.lineTo(0, w * 0.32); c.closePath(); c.fill();
  c.restore();
}

// ---------------------------------------------------------------- sparks, sand, confetti, sweat (pure in t)
export function sparks(c, t, x, y, n = 26, seed = 1) {
  for (let i = 0; i < n; i++) {
    const ph = ((t * 2.2 + M.hash01(i, seed)) % 1);
    const a = -Math.PI * 0.5 + (M.hash01(i, seed + 1) - 0.5) * 2.6, v = 500 + M.hash01(i, seed + 2) * 600;
    const px = x + Math.cos(a) * v * ph * 0.5, py = y + Math.sin(a) * v * ph * 0.5 + 900 * ph * ph * 0.5;
    c.strokeStyle = `rgba(255,${200 - ph * 120},80,${1 - ph})`; c.lineWidth = 5 * (1 - ph) + 1;
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(a) * 26, py - Math.sin(a) * 26 - 10 * ph); c.stroke();
  }
  const g = c.createRadialGradient(x, y, 0, x, y, 90); g.addColorStop(0, 'rgba(255,255,230,0.95)'); g.addColorStop(0.3, 'rgba(160,210,255,0.6)'); g.addColorStop(1, 'rgba(160,210,255,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y, 90 * (0.8 + 0.2 * Math.sin(t * 40)), 0, TAU); c.fill();
}
export function sandStream(c, t, x, y, s, k = 1) {
  if (k <= 0) return;
  for (let i = 0; i < 90; i++) {
    const ph = ((t * 1.3 + M.hash01(i, 41)) % 1), dx = (M.hash01(i, 42) - 0.5) * s * 0.12 * (0.3 + ph);
    const py = y + ph * s * 2.4, px = x + dx + Math.sin(ph * 6 + i) * s * 0.01;
    c.fillStyle = `rgba(${210 + (i % 3) * 12},${150 + (i % 4) * 10},80,${k * (0.95 - ph * 0.4)})`;
    c.fillRect(px, py, s * 0.022, s * 0.022);
  }
}
export function confetti(c, t, t0, n = 120) {
  const f = t - t0; if (f < 0) return;
  const cols = ['#17A398', '#FFD23F', '#F2672A', '#FFFFFF', '#E03A2A', '#2F7DE1'];
  for (let i = 0; i < n; i++) {
    const x0 = M.hash01(i, 51) * W, vy = 250 + M.hash01(i, 52) * 350, delay = M.hash01(i, 53) * 0.8;
    const ff = f - delay; if (ff < 0) continue;
    const x = x0 + Math.sin(ff * 3 + i) * 60, y = -40 + vy * ff;
    if (y > H + 40) continue;
    c.save(); c.translate(x, y); c.rotate(ff * 5 + i); c.scale(1, Math.cos(ff * 7 + i));
    c.fillStyle = cols[i % cols.length]; c.fillRect(-12, -7, 24, 14); c.restore();
  }
}
export function sweat(c, t, x, y, s, k) {
  if (k <= 0) return;
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 1.4 + i / 3) % 1), px = x + (i - 1) * s * 0.35, py = y + ph * s * 0.6;
    c.globalAlpha = k * (1 - ph);
    c.fillStyle = '#9FD8FF'; c.beginPath(); c.moveTo(px, py - s * 0.08); c.quadraticCurveTo(px + s * 0.05, py, px, py + s * 0.04); c.quadraticCurveTo(px - s * 0.05, py, px, py - s * 0.08); c.fill();
    c.lineWidth = s * 0.012; c.strokeStyle = INK; c.stroke();
  }
  c.globalAlpha = 1;
}
export function shiver(c, t, x, y, s, k) {   // little cold puffs + frost lines
  if (k <= 0) return;
  for (let i = 0; i < 4; i++) {
    const ph = ((t * 1.1 + i / 4) % 1);
    c.globalAlpha = k * (1 - ph) * 0.8;
    c.fillStyle = '#EAF6FF'; c.beginPath(); c.arc(x + s * (0.3 + ph * 0.4), y - ph * s * 0.2, s * (0.05 + ph * 0.08), 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
// sun / moon badge used for the day-night beats
export function sunMoon(c, x, y, r, day, k = 1) {
  if (k <= 0) return;
  c.save(); c.translate(x, y); c.scale(k, k);
  if (day) {
    c.fillStyle = '#FFD23F'; for (let i = 0; i < 12; i++) { c.save(); c.rotate(i / 12 * TAU); c.fillRect(-8, -r * 1.55, 16, r * 0.45); c.restore(); }
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
  } else {
    c.fillStyle = '#E9EEFF'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
    c.fillStyle = '#0E1B3D'; c.beginPath(); c.arc(r * 0.45, -r * 0.3, r * 0.85, 0, TAU); c.fill();
  }
  c.restore();
}
// big title card at the end
export function title(c, t, t0, str, y = 470) {
  const parts = str.split(' ');
  parts.forEach((p, i) => {
    const k = sp(t, t0 + i * 0.18, SPRING.bouncy);
    if (k <= 0) return;
    c.font = `900 170px ${DISPLAY}`; const fs = Math.min(170, Math.floor(170 * 930 / c.measureText(p).width));
    c.save(); c.translate(W / 2, y + i * 175); c.scale(k, k); c.rotate((i ? 0.03 : -0.03));
    shadowed(c, 26, 12, () => outlinedText(c, p, 0, 0, fs, i ? '#17A398' : '#FFD23F', INK, 0.15), 'rgba(0,0,0,0.5)');
    c.restore();
  });
}
