// Тёмыч — тень Миши: на стене плоский силуэт, после «выхода» — бархатно-чёрная объёмная фигура.
// Глаза — тёплые светящиеся овалы, когда говорит — светящаяся щель-улыбка. Никаких монстров.
const MS0 = { ...MS };
const TEM_PAL = { skin: '#2c2638', blond: '#2c2638', blondL: '#3a3249', blondD: '#221d2c', root: '#1e1a27', side: '#1e1a27', vest: '#29233a', vestD: '#211c2c',
  hood: '#262033', hoodD: '#1f1a2a', jog: '#1c1824', stripe: '#2c2638', shoe: '#2a2436', sole: '#1c1824', chain: '#2c2638', eye: '#ffd27a' };
function withPal(pal, fn) { const bak = { ...MS }; Object.assign(MS, pal); try { fn(); } finally { Object.assign(MS, bak); } }
let HEADM = null;
// голова-силуэт (без лица): (0,0) — центр головы, как у mishaHead
function temHead(t, p) {
  ctx.beginPath(); ctx.moveTo(-56, -26); ctx.bezierCurveTo(-60, 30, -30, 70, 0, 84); ctx.bezierCurveTo(30, 70, 60, 30, 56, -26); ctx.bezierCurveTo(52, -66, -52, -66, -56, -26); ol(MS.skin);
  ell(-62, 10, 13, 19, -0.2); ol(MS.skin, 4); ell(62, 10, 13, 19, 0.2); ol(MS.skin, 4);
  // кок-волна
  const up = p.hairUp || 0, sw = Math.sin(t * 4) * 3;
  ctx.beginPath(); ctx.moveTo(-54, -36); ctx.bezierCurveTo(-70, -100 - up * 20, 10, -150 - up * 30, 70 + sw, -112 - up * 20); ctx.bezierCurveTo(50, -92, 66, -70, 52, -40); ctx.quadraticCurveTo(0, -64, -54, -36); ol(MS.blond);
  if (p.rim) { ctx.save(); ctx.globalAlpha = p.rim; ctx.beginPath(); ctx.arc(0, 0, 62, Math.PI * 0.75, Math.PI * 1.35); ctx.lineWidth = 5; ctx.strokeStyle = '#8f7fc0'; ctx.stroke(); ctx.restore(); }
  if (p.tie) { /* галстук для теней-юристов не нужен */ }
  HEADM = ctx.getTransform();
}
// глаза и улыбка — поверх, в системе координат головы
function temEyes(t, o = {}) {
  if (!HEADM) return;
  const open = o.open === undefined ? 1 : o.open, talk = o.talk || 0, lx = o.lookX || 0, ly = o.lookY || 0, a = o.a === undefined ? 1 : o.a;
  if (a <= 0) return;
  ctx.save(); ctx.setTransform(HEADM); ctx.globalAlpha = a;
  const blink = !o.noBlink && (t % 3.7) < 0.12 ? 0.1 : 1, op = open * blink;
  [-1, 1].forEach(k => {
    const ex = k * 22 + lx, ey = -2 + ly;
    if (op > 0.02) {
      glow(ex, ey, 46, 'rgba(255,190,90,.75)', op);
      ell(ex, ey, 11 * (o.big || 1), 15 * op * (o.big || 1)); ctx.fillStyle = '#fff3c9'; ctx.fill();
      ell(ex, ey, 6, 9 * op); ctx.fillStyle = '#ffd27a'; ctx.fill();
      if (o.angry) { ctx.fillStyle = MS.hood; ctx.beginPath(); ctx.moveTo(ex - 16, ey - 20 + (k > 0 ? 0 : 6)); ctx.lineTo(ex + 16, ey - 20 + (k > 0 ? 6 : 0)); ctx.lineTo(ex + 16, ey - 30); ctx.lineTo(ex - 16, ey - 30); ctx.fill(); }
    }
  });
  const sm = Math.max(talk, o.smile || 0);
  if (sm > 0.02) {
    const w = 18 + sm * 14, d = 4 + talk * 12;
    glow(0, 38, 40, 'rgba(255,190,90,.6)', sm);
    ctx.beginPath(); ctx.moveTo(-w, 32); ctx.quadraticCurveTo(0, 32 + d * 2, w, 30 - (o.smirk ? 6 : 0)); ctx.quadraticCurveTo(0, 32 + d * 0.6, -w, 32); ctx.fillStyle = '#ffe3a0'; ctx.fill();
  }
  ctx.restore();
}
// поза-параметры → параметры misha() для тени
function temParams(t, p) { return { ...p, shade: true, headFn: temHead, noBlink: true }; }

// плоская тень на стене. xw — таз по x, ноги на линии плинтуса. o: a, ripple, shear, eyes{}
function wallTem(t, xw, s, p = {}, o = {}) {
  const yb = (o.base || WALLY) + 4, a = o.a === undefined ? 0.9 : o.a;
  ctx.save(); ctx.translate(xw, yb); ctx.transform(1, 0, o.shear === undefined ? -0.12 : o.shear, 1, 0, 0); ctx.scale(1, o.sy || 1); ctx.translate(-xw, -yb);
  silh(() => withPal(TEM_PAL, () => misha(t, xw, yb - 226 * s, { ...temParams(t, p), s })), '#1c1724', { a, soft: 9, core: 0.95, ripple: o.ripple });
  if (o.eyes) temEyes(t, { a: a > 0.3 ? 1 : a / 0.3, ...o.eyes });
  ctx.restore();
}
// бархатная объёмная фигура. (x, yf) — ноги
function tem3(t, x, yf, s, p = {}, o = {}) {
  const pal = { ...TEM_PAL }; if (p.vest) { pal.vest = MS0.vest; pal.vestD = MS0.vestD; }
  const a = o.a === undefined ? 1 : o.a; if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const draw = () => withPal(pal, () => misha(t, x, yf - 226 * s, { ...temParams(t, p), s, rim: o.rim === undefined ? 0.8 : o.rim }));
  // мягкая дымка по краю
  silh(draw, '#1a1522', { a: a * 0.6, soft: 14, core: 0 });
  draw();
  // объём: светлый блик слева сверху (свет торшера), по силуэту
  const [sx, sy] = scr(x - 90 * s, yf - 470 * s), [ex, ey] = scr(x + 60 * s, yf - 120 * s);
  const g = ctx.createLinearGradient(sx, sy, ex, ey); g.addColorStop(0, 'rgba(150,130,200,.55)'); g.addColorStop(0.45, 'rgba(70,60,100,.12)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
  if (!p.vest) silh(draw, g, { a: a * (o.sheen === undefined ? 0.7 : o.sheen) });
  else { silh(draw, g, { a: a * 0.35 }); }
  ctx.restore();
  // струйки дыма с краёв
  if (o.smoke !== 0) smokeWisps(t, x, yf, s, a * (o.smoke || 1));
  if (o.eyes) temEyes(t, { a, ...o.eyes });
}
function smokeWisps(t, x, yf, s, a) {
  ctx.save();
  for (let i = 0; i < 10; i++) {
    const ph = (t * 0.45 + R(i * 3)) % 1, side = i % 2 ? 1 : -1;
    const px = x + side * (60 + R(i) * 30) * s + Math.sin(t * 2 + i) * 14 * s, py = yf - (120 + R(i * 7) * 330) * s - ph * 160 * s;
    ctx.globalAlpha = a * 0.35 * Math.sin(ph * Math.PI); ell(px, py, (10 + ph * 24) * s, (10 + ph * 24) * s); ctx.fillStyle = '#2a2236'; ctx.fill();
  }
  ctx.restore();
}
// чёрные капли, всплывающие вверх при отслаивании
function droplets(t, t0, x, y, w, h, n = 26) {
  if (t < t0) return;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const st = t0 + R(i * 5) * 1.6, k = (t - st) / 2.2; if (k < 0 || k > 1) continue;
    const px = x + (R(i) - 0.5) * w + Math.sin(t * 3 + i) * 10, py = y - R(i * 3) * h - k * 260;
    ctx.globalAlpha = Math.sin(k * Math.PI) * 0.85; const r = 4 + R(i * 9) * 7;
    ctx.beginPath(); ctx.moveTo(px, py - r * 1.8); ctx.quadraticCurveTo(px + r, py, px, py + r); ctx.quadraticCurveTo(px - r, py, px, py - r * 1.8); ctx.fillStyle = '#251f30'; ctx.fill();
  }
  ctx.restore();
}

// ---------- тень из «Профсоюза теней»: пиджак, галстук, папка, контур очков ----------
function unionShadow(t, x, yb, s, o = {}) {
  const a = o.a === undefined ? 0.85 : o.a; if (a <= 0) return;
  const fig = () => {
    ctx.save(); ctx.translate(x, yb); ctx.scale(s, s);
    // ноги
    rr(-58, -300, 48, 300, 14); ctx.fill(); rr(10, -300, 48, 300, 14); ctx.fill();
    // пиджак
    ctx.beginPath(); ctx.moveTo(-110, -330 + 40); ctx.lineTo(-96, -640); ctx.quadraticCurveTo(0, -690, 96, -640); ctx.lineTo(110, -290); ctx.closePath(); ctx.fill();
    // руки, папка под мышкой
    rr(-150, -640, 48, 300, 22); ctx.fill(); ctx.save(); ctx.translate(120, -560); ctx.rotate(-0.25 + Math.sin(t * 1.2) * 0.03); rr(-20, 0, 46, 250, 22); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(150, -500); ctx.rotate(0.12); rr(-14, -30, 30, 190, 6); ctx.fill(); ctx.restore();
    // шея, голова с аккуратной причёской
    rr(-26, -700, 52, 60, 12); ctx.fill(); ell(0, -770, 70, 84); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-72, -790); ctx.quadraticCurveTo(-40, -880, 40, -860); ctx.quadraticCurveTo(80, -840, 72, -790); ctx.fill();
    ctx.restore();
  };
  silh(fig, '#232a3c', { a, soft: 10, core: 0.92 });
  // светлые контуры: лацканы, галстук, очки — как просветы в тени
  ctx.save(); ctx.translate(x, yb); ctx.scale(s, s); ctx.globalAlpha = a;
  const pale = 'rgba(190,220,255,.55)';
  line([-40, -660, 0, -560, 40, -660], 4, pale);
  ctx.beginPath(); ctx.moveTo(0, -650); ctx.lineTo(-14, -620); ctx.lineTo(0, -470); ctx.lineTo(14, -620); ctx.closePath(); ctx.lineWidth = 4; ctx.strokeStyle = pale; ctx.stroke();
  const gl = 0.7 + 0.3 * Math.sin(t * 2.5);
  [-1, 1].forEach(k => { glow(k * 28, -775, 40, 'rgba(170,210,255,.5)', gl); ell(k * 28, -775, 22, 18); ctx.lineWidth = 5; ctx.strokeStyle = '#cfe6ff'; ctx.stroke(); });
  line([-6, -775, 6, -775], 4, '#cfe6ff');
  // глаза за очками (спокойные, скучающие — полуприкрытые)
  [-1, 1].forEach(k => { ell(k * 28, -772, 8, 4); ctx.fillStyle = '#eaf4ff'; ctx.fill(); });
  if (o.talk) { ctx.beginPath(); ctx.ellipse(0, -722, 14, 3 + o.talk * 8, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(220,236,255,.85)'; ctx.fill(); }
  ctx.restore();
}
// кот-силуэт на стене с плакатом
function catShadowSign(t, x, yb, s, raise, a) {
  const fig = () => {
    ctx.save(); ctx.translate(x, yb); ctx.scale(s, s);
    ell(0, -60, 50, 60); ctx.fill(); ell(0, -140, 42, 38); ctx.fill();
    [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(k * 36, -156); ctx.lineTo(k * 28, -196); ctx.lineTo(k * 8, -170); ctx.fill(); });
    ctx.beginPath(); ctx.moveTo(40, -20); ctx.quadraticCurveTo(100, -40, 80, -110); ctx.lineWidth = 16; ctx.strokeStyle = '#000'; ctx.stroke();
    // лапа держит палку с плакатом
    const up = raise * 140;
    rr(-62, -120 - up * 0.6, 20, 80 + up * 0.4, 10); ctx.fill();
    rr(-58, -330 - up, 8, 230, 3); ctx.fill();
    rr(-200, -420 - up, 290, 110, 8); ctx.fill();
    ctx.restore();
  };
  if (a <= 0) return;
  silh(fig, '#232a3c', { a: a * 0.85, soft: 8, core: 0.92 });
  ctx.save(); ctx.translate(x, yb); ctx.scale(s, s); ctx.globalAlpha = a;
  const up = raise * 140; ctx.font = `900 34px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(200,225,255,.8)';
  ctx.fillText('КОРМ', -55, -385 - up); ctx.fillText('ВОВРЕМЯ!', -55, -342 - up);
  [-1, 1].forEach(k => { ell(k * 15, -142, 8, 5); ctx.fillStyle = '#eaf4ff'; ctx.fill(); });
  ctx.restore();
}
