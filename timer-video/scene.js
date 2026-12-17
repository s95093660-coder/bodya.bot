// «Над каждым человеком появился таймер» — 68.5 с, 9:16. render(t) — кадр в момент t.
// Все таймеры считаются из момента нуля Z: цифра N горит в [Z − N; Z − N + 1). Никаких замедлений в кадрах с таймером.
const TOTAL = 68.5;
const Z = { cap: 764.5, corgi: 9054.0, seller: 67337.5, courier: 11732.0, woman: 23.5, coffee: 29.5, girl: 34.8, guy: 37.0, suit: 39.8, m1: 58.0, m2: 67.8 };
const WC = '#ffd8c4', MC = '#c4e6ff', RC = '#b8ffe0';
const SUBS = [
  [0.05, 3.13, 'Сегодня утром над каждым человеком появился таймер…'], [3.15, 4.44, '…и вижу их только я.'],
  [4.80, 5.72, 'Подождите…'], [5.74, 7.08, 'ЧТО ЭТО ТАКОЕ?!'],
  [13.40, 14.93, 'А вы видите эти цифры?!'],
  [15.05, 16.40, 'Какие цифры?', WC],
  [16.55, 17.55, 'Ладно…'], [17.58, 19.50, 'Я, кажется, начинаю сходить с ума.'],
  [29.55, 31.27, 'Ой! Я же на работу опоздаю!', MC],
  [31.30, 32.45, 'Подождите…'], [32.48, 34.34, 'так это таймеры до событий?!'],
  [39.80, 41.20, 'Алло? Да, мам…', MC],
  [41.22, 41.72, 'Ха!'], [41.74, 43.76, 'Я уже думал, что это конец света!'],
  [44.80, 45.40, 'Так!'], [45.42, 46.83, 'А что произойдёт со мной?!'],
  [58.35, 59.92, 'Эй! Молодой человек!', RC],
  [60.00, 60.86, 'Поздравляем!', RC], [60.88, 63.04, 'Вы — наш миллионный посетитель!', RC],
  [63.10, 64.69, 'Так я из-за этого паниковал?!'],
  [64.72, 65.30, 'Ой…', RC], [65.32, 67.00, 'Кажется, это уже другой таймер.', RC],
];
const WHIPS = [35.4, 59.45];
let CAP_Y = 1110;

// ---------- помощники ----------
const hop = (t, t0, h = 40, d = 0.4) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
function flash(t, t0, d = 0.18, col = '255,255,255') { if (t > t0 && t < t0 + d) { ctx.fillStyle = `rgba(${col},${1 - (t - t0) / d})`; ctx.fillRect(0, 0, W, H); } }
const spk = (t, a, b) => (t < a || t > b) ? 0 : clamp(Math.abs(Math.sin(t * 13.5)) * (0.55 + 0.45 * Math.sin(t * 5.3 + 1)) * 1.2) * clamp((t - a) / 0.05) * clamp((b - t) / 0.08);
const LINES = { m01: [4.8, 7.08], m02: [13.4, 14.93], w03: [15.05, 16.4], m04: [16.55, 19.5], c05: [29.55, 31.27], m06: [31.3, 34.34], s07: [39.8, 41.2], m08: [41.2, 43.76], m09: [44.8, 46.83], r10: [58.35, 59.92], r11: [60.0, 63.04], m12: [63.1, 64.69], r13: [64.72, 67.0] };
const talkK = (t, id) => spk(t, LINES[id][0], LINES[id][1]);
const mMouth = (t, id, rest = 'smile', loud = 'open') => talkK(t, id) > 0.35 ? loud : (talkK(t, id) > 0.1 ? 'o' : rest);
function mi(t, x, yf, s, p = {}) { misha(t, x, yf - 226 * s, { ...p, s }); }
const mHead = (x, yf, s) => [x, yf - 226 * s - 270 * s];
const mCapY = (yf, s) => yf - 226 * s - 505 * s;
function capM(t, x, yf, s, z, o = {}) { capsule(t, x, mCapY(yf, s), 250 * s, { Z: z, ...o }); }
function capN(t, x, yf, s, z, o = {}) { const [hx, hy] = headTop(x, yf, s); capsule(t, hx, hy - 85 * s, 245 * s, { Z: z, ...o }); }
const nCap = (x, yf, s) => { const [hx, hy] = headTop(x, yf, s); return [hx, hy - 85 * s]; };
// локальные координаты кисти Миши, чтобы дотянуться до мировой точки
function reach(x, yf, s, tx, ty, side = 1, maxL = 250) {
  const sx = side * 52, sy = -146, lx = (tx - x) / s, ly = (ty - (yf - 226 * s)) / s;
  let dx = lx - sx, dy = ly - sy; const d = Math.hypot(dx, dy); if (d > maxL) { dx *= maxL / d; dy *= maxL / d; }
  return [sx + dx, sy + dy];
}
// дешёвое размытие: рисуем в уменьшенный холст и растягиваем обратно
const BLC = document.createElement('canvas');
function blurred(px, fn) {
  if (px < 0.5) return fn();
  const k = clamp(1 / (1 + px * 0.6), 0.12, 1), bw = Math.round(W * k), bh = Math.round(H * k);
  if (BLC.width !== bw || BLC.height !== bh) { BLC.width = bw; BLC.height = bh; }
  const main = ctx, m = main.getTransform(), b = BLC.getContext('2d');
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, bw, bh); b.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
  ctx = b; try { fn(); } finally { ctx = main; }
  main.save(); main.setTransform(1, 0, 0, 1, 0, 0); main.imageSmoothingQuality = 'high'; main.drawImage(BLC, 0, 0, W, H); main.restore();
}
function world(t, fn, o = {}) {
  streetSky(t, o);
  layer(1, () => { streetMid(t, o); streetGround(t); fn(); });
}
// Миша со спины (для кадров «через плечо» и у витрины)
function mBack(t, x, yf, s, p = {}) {
  ctx.save(); ctx.translate(x, yf - 226 * s); ctx.scale(s, s);
  const wk = p.walk || 0, amp = p.walkAmp || 0;
  [-1, 1].forEach(k => { const sw = Math.sin(wk + (k > 0 ? Math.PI : 0)) * amp, fx = k * 28 + sw * 40, fy = 214 - Math.max(0, -Math.cos(wk + (k > 0 ? Math.PI : 0))) * 20 * amp;
    thick([k * 22, 0, (k * 22 + fx) / 2, 108, fx, fy - 16], 34, MS.jog); line([k * 36, 4, (k * 22 + fx) / 2 + k * 14, 108, fx + k * 12, fy - 22], 5, MS.stripe);
    ctx.save(); ctx.translate(fx, fy); rr(-30, -20, 60, 30, 14); ol(MS.shoe, 5); rr(-30, 4, 60, 12, 6); ol(MS.sole, 4); ctx.restore(); });
  ctx.translate(0, -Math.sin(t * 2.8) * 2.4);
  ctx.beginPath(); ctx.moveTo(-64, 16); ctx.lineTo(64, 16); ctx.lineTo(58, -160); ctx.quadraticCurveTo(0, -186, -58, -160); ctx.closePath(); ol(MS.hood);
  ctx.beginPath(); ctx.moveTo(-68, 10); ctx.lineTo(68, 10); ctx.lineTo(62, -152); ctx.quadraticCurveTo(0, -176, -62, -152); ctx.closePath(); ol(MS.vest);
  for (let i = 0; i < 5; i++) line([-62, -126 + i * 30, 62, -126 + i * 30], 3, MS.vestD);
  ctx.beginPath(); ctx.arc(0, -170, 44, Math.PI * 1.05, Math.PI * 1.95); ctx.lineWidth = 16; ctx.strokeStyle = MS.hoodD; ctx.stroke();
  const L = p.hands || [[-84, -10], [84, -10]];
  thick([0, -160, 0, -196], 20, MS.skin);
  ctx.save(); ctx.translate(0, -270); ctx.rotate(p.headRot || 0);
  ell(-60, 6, 12, 18); ol(MS.skin, 4); ell(60, 6, 12, 18); ol(MS.skin, 4);
  ell(0, -4, 58, 66); ol(MS.side);
  ctx.beginPath(); ctx.moveTo(-46, -30); ctx.bezierCurveTo(-56, -110, 10, -150, 46, -138); ctx.bezierCurveTo(70, -120, 62, -60, 46, -30); ctx.quadraticCurveTo(0, -46, -46, -30); ol(MS.blond);
  line([-20, -60, 10, -128], 5, MS.blondL); line([10, -50, 40, -118], 4, MS.blondD);
  ctx.restore();
  [[-52, L[0]], [52, L[1]]].forEach(([sx, h]) => { thick([sx, -146, (sx + h[0]) / 2 + Math.sign(sx) * 20, (-146 + h[1]) / 2 + 14, h[0], h[1]], 26, MS.hood); ell(h[0], h[1], 15, 15); ol(MS.skin, 5); });
  ctx.restore();
}
// фоновые прохожие с капсулами за главными героями
function bgCrowd(t, x0, x1, caps = 1, seed = 1) { crowd(t, x0, x1, 1010, 0.4, Math.round((x1 - x0) / 140), seed, caps, 0.8); }

// ---------- персонажи (одинаковы во всех сценах) ----------
const CAPMAN = { coat: '#7a5a3a', pants: '#3a3a48', head: { cap: '#e0283a', hairCol: '#4a3020', seed: 2 } };
const SELLER = { coat: '#ffffff', apron: '#5fd06a', pants: '#444', head: { mustache: true, hairCol: '#2a1a12', seed: 3 } };
const CORGIMAN = { coat: '#7a8a4a', pants: '#4a4a40', head: { hairCol: '#5a3a22', seed: 4 } };
const COURIER = { coat: '#3fae5a', pants: '#2a4a32', box: true, head: { helmet: '#3fae5a', seed: 5 } };
const WOMAN = { coat: '#d9c29a', long: true, belt: '#b89a6a', pants: '#3a3040', head: { hair: 'long', hairCol: '#a0602a', blush: true, seed: 6 } };
const COFFEEMAN = { coat: '#3f6fd0', pants: '#2a2e3a', bag: true, head: { hairCol: '#2a1a12', seed: 7 } };
const GIRL = { coat: '#ff8ab8', pants: '#4a6ad0', head: { hair: 'bun', hairCol: '#c9803a', blush: true, seed: 8 } };
const GUY = { coat: '#c0503a', check: true, pants: '#555a66', slippers: '#5ab0ff', hood: true, head: { hairCol: '#1a1a1a', seed: 9 } };
const SUIT = { coat: '#6a6e78', tie: '#c0392b', pants: '#5a5e68', watch: true, head: { hairCol: '#2a2a2a', seed: 10 } };
const P_ = (base, o) => ({ ...base, ...o, head: { ...base.head, ...(o.head || {}) } });

function capMan(t, x, yf, s, o = {}) {
  const wk = t * 7; person(t, x, yf, s, P_(CAPMAN, { walk: wk, hands: [[-70, -40], [74, -6 - Math.sin(wk) * 20]], ...o }));
  const [bx, by] = pAt(x, yf, s, -70, -60, o.flip); baguette(bx, by, s * 0.9, -1.1);
}
function woman(t, x, yf, s, o = {}) {
  const sip = o.sip || 0, cupH = [lerp(60, 30, sip), lerp(-40, -230, sip)];
  person(t, x, yf, s, P_(WOMAN, { hands: [[-70, -10], cupH], ...o }));
  if (!o.noCup) { const [cx, cy] = pAt(x, yf, s, cupH[0], cupH[1] - 34); coffeeCup(cx, cy, s * 0.95, { steam: 1 }); }
}
function corgiMan(t, x, yf, s, o = {}) {
  const wk = o.walk === undefined ? t * 6 : o.walk;
  person(t, x, yf, s, P_(CORGIMAN, { walk: wk, amp: o.amp === undefined ? 1 : o.amp, hands: o.hands || [[-74, -6 + Math.sin(wk) * 20], [76, 10]], ...o }));
  const [hx, hy] = pAt(x, yf, s, (o.hands || [0, [76, 10]])[1][0], (o.hands || [0, [76, 10]])[1][1], o.flip);
  const dx = x + (o.flip ? -1 : 1) * 190 * s, dy = yf;
  line([hx, hy, (hx + dx) / 2, (hy + dy) / 2 - 20 * s + 40 * s, dx + (o.flip ? -1 : 1) * 60 * s, dy - 90 * s], 3, '#c0392b');
  corgi(t, dx, dy, s * 0.8, { walk: wk * 1.6 * (o.amp === undefined ? 1 : o.amp), flip: o.flip, look: o.look || 0, bark: o.bark });
}
function kioskFront(t, x, y, s = 1) { // прилавок с апельсиновой пирамидой
  rr(x - 170, y, 340, 1000 - y, 8); ol('#fbf3e4'); rr(x - 180, y - 10, 360, 24, 6); ol('#3fae5a', 4);
  for (let r = 0; r < 4; r++) for (let c = 0; c <= 3 - r; c++) { ell(x - 110 + c * 48 + r * 24, y - 22 - r * 40, 23, 23); ol('#ff8a1a', 3); }
  for (let c = 0; c < 4; c++) { ell(x + 90 + (c % 2) * 30, y - 22 - Math.floor(c / 2) * 40, 22, 22); ol('#ffd23a', 3); }
}
function bench(x0, x1, yb) { rr(x0, yb - 120, x1 - x0, 20, 6); ol('#b07a4a', 4); rr(x0, yb - 190, x1 - x0, 16, 6); ol('#b07a4a', 4); line([x0 + 20, yb - 100, x0 + 20, yb], 8, '#555'); line([x1 - 20, yb - 100, x1 - 20, yb], 8, '#555'); }

// =================== СЦЕНА 1 · 0–7 ===================
const S1 = { mx: 760, myf: 1150, ms: 0.62, wx: 560, wyf: 1180, ws: 0.62 };
function scene1(t) {
  const capX = t => 520 + t * 60;
  if (t < 0.8) {
    camK(t, [[0, 0.95, 680, 900], [0.8, 1.12, 700, 880]]);
    world(t, () => {
      bgCrowd(t, -200, 1600, 0, 1);
      mi(t, S1.mx, S1.myf - 10, S1.ms * 0.9, { walk: t * 7, walkAmp: 0.8, prop: 'phone', hands: [[-84, -10], [40, -120]], eyeY: 1, mouth: 'smile' });
      capMan(t, capX(t), 1330, 0.85);
      // пролетающий на переднем плане прохожий
      const k = clamp((t - 0.05) / 0.5); if (k > 0 && k < 1) blurred(6, () => person(t, lerp(-200, 1100, k), 1650, 1.5, { coat: '#4a6ad0', walk: t * 9, head: { hairCol: '#222' } }));
    });
  } else if (t < 1.5) {
    const x = capX(t), [hx, hy] = headTop(x, 1330, 0.85);
    camK(t, [[0.8, 1.6, x, hy + 60], [1.5, 2.3, x, hy - 10]]);
    world(t, () => { bgCrowd(t, -200, 1600, 0, 1); capMan(t, x, 1330, 0.85); capN(t, x, 1330, 0.85, Z.cap, { asm: (t - 0.8) / 0.7 }); });
  } else if (t < 2.3) {
    const x = capX(t), [hx, hy] = headTop(x, 1330, 0.85);
    const k = smooth((t - 1.5) / 0.8);
    setCam(lerp(2.3, 0.5, k), lerp(x, 800, k), lerp(hy - 10, 760, k));
    world(t, () => {
      const caps = clamp((t - 1.52) / 0.35);
      crowd(t, -900, 2600, 1000, 0.36, 22, 3, caps, 0.8); crowd(t, -900, 2600, 1080, 0.45, 16, 7, caps, 0.8);
      mi(t, S1.mx, S1.myf, S1.ms, { walk: t * 7, walkAmp: 0.6, prop: 'phone', hands: [[-84, -10], [40, -120]], eyeY: 1 });
      capMan(t, x, 1330, 0.85); capN(t, x, 1330, 0.85, Z.cap);
    });
  } else if (t < 3.2) {
    // Миша замирает, телефон выскальзывает и пойман у колена (2.7)
    const [hx, hy] = mHead(S1.mx, S1.myf, S1.ms);
    camK(t, [[2.3, 1.75, S1.mx, hy + 110], [3.2, 1.85, S1.mx, hy + 100]]);
    world(t, () => {
      blurred(2.5, () => { crowd(t, 200, 1400, 1000, 0.36, 10, 3, 1, 0.8); capMan(t, 590, 1060, 0.45, { flip: true }); capN(t, 590, 1060, 0.45, Z.cap); });
      const drop = clamp((t - 2.4) / 0.3), caught = t > 2.7;
      const hand = caught ? [70, 60] : [lerp(40, 70, drop), lerp(-120, 40, drop)];
      mi(t, S1.mx, S1.myf, S1.ms, { legs: [[-50, 214], [40, 190]], hands: [[-84, -10], hand], eyeBig: 1.35, pupil: 0.6, mouth: 'o', hairUp: 0.8 * clamp((t - 2.3) / 0.15), raise: 1, noBlink: true });
      const [px, py] = pAt(S1.mx, S1.myf, S1.ms, hand[0], hand[1]);
      if (!caught && t > 2.4) phoneHand(px + 10, py + 10 + drop * 30, S1.ms * 1.2, drop * 2.4, 1); else phoneHand(px + 6, py - 20, S1.ms * 1.2, caught ? 0.3 : -0.15, 1);
    });
  } else if (t < 4.0) {
    // rack focus: Миша на переднем плане размыт, мужчина с корги в фокусе
    const k = clamp((t - 3.2) / 0.35), cx = lerp(1000, 940, (t - 3.2) / 0.8);
    camK(t, [[3.2, 1.2, 860, 930], [4.0, 1.25, 850, 930]]);
    world(t, () => {
      blurred(3 * (1 - k) + 0.5, () => bgCrowd(t, 400, 1500, 1, 2));
      blurred(k * 5, () => { corgiMan(t, cx, 1180, 0.62, { flip: true, look: -0.7 }); capN(t, cx, 1180, 0.62, Z.corgi); });
      pigeonF(t, lerp(1300, 500, (t - 3.2) / 0.8), 520 - Math.sin((t - 3.2) * 4) * 30, 0.6, { fly: true, flip: true });
      blurred(2 + k * 6, () => mi(t, 590, 1560, 1.0, { eyeBig: 1.3, mouth: 'o', hairUp: 0.6 }));
    });
  } else if (t < 4.25) {
    camK(t, [[4.0, 1.5, 0, 420], [4.25, 1.55, 0, 560]]);
    world(t, () => { person(t, 0, 900, 0.6, P_(SELLER, { hands: [[-70, -60], [60, -110]] })); capN(t, 0, 900, 0.6, Z.seller); kioskFront(t, 0, 850); });
  } else if (t < 4.5) {
    const cx = lerp(1050, 1320, (t - 4.25) / 0.25);
    setCam(1.4, cx - 30, 880);
    world(t, () => {
      blurred(5, () => bgCrowd(t, 700, 1700, 1, 4));
      scooter(cx, 1200, 0.62); person(t, cx, 1180, 0.62, P_(COURIER, { legs: [[-20, 200], [40, 200]], hands: [[60, -150], [70, -150]], lean: 0.12 })); capN(t, cx, 1180, 0.62, Z.courier);
    });
  } else if (t < 4.75) {
    const [hx, hy] = headTop(S1.wx, S1.wyf, S1.ws);
    camK(t, [[4.5, 1.6, S1.wx, hy + 80], [4.75, 2.1, S1.wx, hy + 40]]);
    world(t, () => { woman(t, S1.wx, S1.wyf, S1.ws, { sip: 0.9 }); capN(t, S1.wx, S1.wyf, S1.ws, Z.woman); });
  } else {
    const [hx, hy] = mHead(S1.mx, S1.myf, S1.ms), sh = t > 5.75 ? 3 : 0;
    camK(t, [[4.75, 2.35, S1.mx, hy + 70], [7.0, 2.8, S1.mx, hy + 40]], sh);
    world(t, () => {
      blurred(4, () => crowd(t, 300, 1300, 1000, 0.36, 9, 3, 1, 0.8));
      const shout = t > 5.75;
      mi(t, S1.mx, S1.myf, S1.ms, { hands: shout ? [[-150, -260], [150, -260]] : [[-84, -10], [70, 50]], eyeBig: shout ? 1.4 : 1.2, pupil: 0.6, mouth: shout ? (talkK(t, 'm01') > 0.2 ? 'scream' : 'open') : (talkK(t, 'm01') > 0.2 ? 'o' : 'flat'), jaw: shout ? 0.25 * talkK(t, 'm01') : 0, hairUp: shout ? 1 : 0.5, raise: 1.2, noBlink: true });
    });
  }
}

// =================== СЦЕНА 2 · 7.0–18.6 ===================
const S2 = { wx: 640, wyf: 1180, ws: 0.62, myf: 1200, ms: 0.62 };
function scene2(t) {
  if (t < 8.5) {
    camK(t, [[7.0, 0.4, 1100, 560], [8.5, 0.62, 900, 820]]);
    world(t, () => {
      crowd(t, -900, 3200, 1000, 0.36, 26, 3, 1, 0.8); crowd(t, -900, 3200, 1090, 0.46, 18, 7, 1, 0.8);
      pigeonF(t, lerp(-200, 1700, (t - 7.0) / 1.5), 420 + Math.sin(t * 3) * 30, 0.9, { fly: true });
    });
  } else if (t < 9.2) {
    camK(t, [[8.5, 1.55, 0, 520], [9.2, 1.6, 0, 600]]);
    const k = clamp((t - 8.6) / 0.35), caught = t > 8.95;
    world(t, () => {
      person(t, 0, 900, 0.6, P_(SELLER, { hands: [[-70, -60], caught ? [100, -40] : [lerp(60, 100, k), lerp(-110, -40, k)]], head: { eyeX: 1, eyeY: 0.5, mouth: caught ? 'smile' : 'o' } }));
      capN(t, 0, 900, 0.6, Z.seller); kioskFront(t, 0, 850);
      const [hx, hy] = pAt(0, 900, 0.6, 100, -40); const ox = caught ? hx : lerp(30, hx, k), oy = caught ? hy - 10 : lerp(690, hy - 10, k) - Math.sin(k * Math.PI) * 30;
      ell(ox, oy, 15, 15); ol('#ff8a1a', 3);
    });
  } else if (t < 10.0) {
    const cx = lerp(1460, 1540, (t - 9.2) / 0.8);
    camK(t, [[9.2, 1.2, 1450, 820], [10.0, 1.22, 1520, 820]]);
    world(t, () => {
      bgCrowd(t, 1000, 2000, 1, 5);
      const land = clamp((t - 9.2) / 0.6);
      corgiMan(t, cx, 1200, 0.62, { look: -0.9 });
      pigeonF(t, lerp(1250, 1556, ease(land)), lerp(380, 480, ease(land)), 0.6, { fly: land < 1, peck: land >= 1 });
      capN(t, cx, 1200, 0.62, Z.corgi);
    });
  } else if (t < 11.0) {
    const k = (t - 10.0), cx = lerp(500, 1500, k);
    setCam(1.1, 1000, 900);
    world(t, () => {
      bgCrowd(t, 400, 1700, 1, 6);
      for (let j = 3; j >= 0; j--) { ctx.save(); ctx.globalAlpha = j ? 0.18 : 1; const xx = cx - j * 40; scooter(xx, 1330, 0.8); person(t, xx, 1305, 0.8, P_(COURIER, { legs: [[-20, 200], [40, 200]], hands: [[60, -150], [70, -150]], lean: 0.12 })); capN(t, xx, 1305, 0.8, Z.courier); ctx.restore(); }
      for (let i = 0; i < 8; i++) { const d = (t * 8 + i) % 1; ctx.fillStyle = `rgba(200,230,255,${0.6 * (1 - d)})`; ell(cx - 60 - d * 120 + i * 6, 1330 - d * 60 - (i % 3) * 10, 8, 5); ctx.fill(); }
    });
  } else if (t < 12.5) {
    const k = (t - 11.0) / 1.5, mx = lerp(360, 480, k);
    camK(t, [[11.0, 1.22, 440, 900], [12.5, 1.28, 540, 880]]);
    world(t, () => {
      bgCrowd(t, 0, 1200, 1, 7);
      woman(t, S2.wx, S2.wyf, S2.ws, { sip: t > 11.6 && t < 12.2 ? 0.9 : 0 }); capN(t, S2.wx, S2.wyf, S2.ws, Z.woman);
      mi(t, mx, S2.myf, S2.ms, { walk: t * 8, walkAmp: 0.8, eyeY: -1, eyeX: 0.6, brow: 1, mouth: 'flat' });
    });
  } else if (t < 13.4) {
    // тройной взгляд: таймер → женщина → таймер
    const ph = Math.floor((t - 12.5) / 0.3), up = ph % 2 === 0;
    camK(t, [[12.5, 1.75, 560, 760], [13.4, 1.8, 560, 750]]);
    world(t, () => {
      woman(t, S2.wx, S2.wyf, S2.ws); capN(t, S2.wx, S2.wyf, S2.ws, Z.woman);
      mi(t, 480, S2.myf, S2.ms, { eyeX: 1, eyeY: up ? -1.2 : 0.2, headRot: up ? -0.12 : 0.05, eyeBig: 1.15, mouth: 'flat', raise: up ? 1 : 0.3 });
    });
  } else if (t < 15.0) {
    const wx = 640, wyf = 1300, ws = 0.8, mx = 330, myf = 1250, msc = 0.7;
    const [cx, cy] = nCap(wx, wyf, ws);
    camK(t, [[13.4, 1.25, 500, 820], [15.0, 1.3, 500, 810]]);
    world(t, () => {
      mi(t, mx, myf, msc, { hands: [[-84, -10], reach(mx, myf, msc, cx - 40, cy + 30)], eyeX: 1, eyeY: -1, mouth: mMouth(t, 'm02', 'flat'), raise: 1, brow: -0.5, eyeBig: 1.15 });
      woman(t, wx, wyf, ws, { sip: t > 14.0 && t < 14.6 ? 0.9 : 0, head: { eyes: 'sleepy', eyeX: -1 } }); capN(t, wx, wyf, ws, Z.woman);
    });
  } else if (t < 16.0) {
    const [hx, hy] = headTop(S2.wx, S2.wyf, S2.ws);
    camK(t, [[15.0, 2.3, S2.wx, hy + 70], [16.0, 2.4, S2.wx, hy + 60]]);
    world(t, () => {
      woman(t, S2.wx, S2.wyf, S2.ws, { sip: t < 15.05 ? 0.9 : 0, head: { eyes: 'sleepy', eyeX: -1, mouth: talkK(t, 'w03') > 0.1 ? 'talk' : 'smile', talk: talkK(t, 'w03') }, headRot: -0.05 });
      capN(t, S2.wx, S2.wyf, S2.ws, Z.woman);
    });
    CAP_Y = 1150;
  } else if (t < 16.9) {
    camK(t, [[16.0, 0.95, 650, 870], [16.9, 0.97, 650, 870]]);
    const shrug = seg(t, 16.35, 16.55) - seg(t, 16.7, 16.85), walkOff = clamp((t - 16.6) / 0.3);
    world(t, () => {
      bgCrowd(t, 0, 1400, 1, 8);
      const [cx, cy] = nCap(S2.wx, S2.wyf, S2.ws);
      mi(t, 480, S2.myf, S2.ms, { hands: [[-160, -120 + Math.sin(t * 18) * 30 * seg(t, 16.1, 16.2)], reach(480, S2.myf, S2.ms, cx - 40, cy + 40)], eyeX: 1, mouth: 'flat', brow: -0.5 });
      woman(t, S2.wx, S2.wyf, S2.ws, { sip: 0.95, head: { eyes: 'closed' } }); capN(t, S2.wx, S2.wyf, S2.ws, Z.woman);
      const gx = 960 + walkOff * 80;
      corgiMan(t, gx, 1230, 0.62, { walk: walkOff > 0 ? t * 6 : 0, amp: walkOff, look: -0.9, hands: [[-74 - shrug * 50, -6 - shrug * 90], [76, 10]], head: { eyeY: -1.2 - (shrug ? 0 : 0), mouth: shrug > 0.5 ? 'flat' : 'o' }, headRot: -0.15 * shrug });
      capN(t, gx, 1230, 0.62, Z.corgi);
      pigeonF(t, 1556, 480, 0.6, { peck: true });
    });
  } else {
    const k = (t - 16.9) / 1.7, mx = lerp(480, 330, ease(k));
    camK(t, [[16.9, 1.45, 520, 800], [18.6, 1.05, 470, 860]]);
    world(t, () => {
      bgCrowd(t, -200, 1300, 1, 9);
      woman(t, S2.wx, S2.wyf, S2.ws); capN(t, S2.wx, S2.wyf, S2.ws, Z.woman);
      mi(t, mx, S2.myf, S2.ms, { walk: k < 1 ? -t * 6 : 0, walkAmp: 0.5, hands: [[-70, -300], [70, -300]], mouth: talkK(t, 'm04') > 0.3 ? 'laugh' : 'grin', eyes: 0, squint: t < 17.6, brow: 0.5 });
    });
  }
}

// =================== СЦЕНА 3 · 18.6–33.0 · остановка ===================
const S3 = { mx: 1170, cx: 1330, s: 0.58 };
const seatYf = s => 1000 - 120 * s + 226 * s;
function stopBg(t, o = {}) { bench(1060, 1420, 1000); }
function coffeeMan(t, o = {}) {
  const s = S3.s, x = o.x === undefined ? S3.cx : o.x, sip = o.sip || 0;
  const cup = [lerp(-30, -20, sip), lerp(-20, -230, sip)];
  person(t, x, o.yf || seatYf(s), s, P_(COFFEEMAN, { sit: !o.stand, flip: true, hands: o.hands || [[-60, 20], cup], walk: o.walk, amp: o.amp, lean: o.lean || 0, bob: o.bob || 0, head: o.head || {}, headRot: o.headRot || 0 }));
  if (!o.noCup) { const [hx, hy] = pAt(x, o.yf || seatYf(s), s, (o.hands || [0, cup])[1][0], (o.hands || [0, cup])[1][1] - 34, true); coffeeCup(hx, hy, s, { steam: o.steam === undefined ? 1 : o.steam, frozen: o.frozen }); }
}
function farWoman(t, o = {}) { // женщина у кофейни на дальнем плане
  const x = 880, yf = 1030, s = 0.46;
  woman(t, x, yf, s, { sip: o.sip || 0, head: o.head || {} });
  capN(t, x, yf, s, Z.woman);
  if (t > 23.0 && t < 24.6) { const k = clamp((t - 23.0) / 0.5), [cx, cy] = pAt(x, yf, s, 60, -40 - 34 - 46); pigeonF(t, lerp(640, cx, ease(k)), lerp(560, cy - 14 * s, ease(k)), 0.42, { fly: k < 1, flip: true }); }
}
function scene3(t) {
  const s = S3.s, yfS = seatYf(s);
  if (t < 19.5) {
    camK(t, [[18.6, 1.0, 1080, 820], [19.5, 1.05, 1120, 820]]);
    const plop = clamp((t - 18.7) / 0.25);
    world(t, () => {
      bgCrowd(t, -100, 1000, 1, 10); farWoman(t);
      stopBg(t);
      coffeeMan(t, { sip: 0.2 + 0.1 * Math.sin(t) }); capN(t, S3.cx, yfS, s, Z.coffee, { asm: (t - 18.9) / 0.6 });
      if (plop < 1) mi(t, lerp(1100, S3.mx, plop), lerp(1000 + 20, yfS, plop) - Math.sin(plop * Math.PI) * 30, s, { walk: t * 7, walkAmp: 0.5 * (1 - plop), hands: [[-84, -40], [84, -40]], mouth: 'flat', eyes: 0 });
      else mi(t, S3.mx, yfS, s, { sit: true, mouth: 'flat', eyeX: 1, squashY: 1 - hop(t, 18.95, 0.08, 0.2) / 1 });
    });
  } else if (t < 20.5) {
    const [hx, hy] = headTop(S3.cx, yfS, s), k = clamp((t - 19.5) / 0.3);
    camK(t, [[19.5, 1.8, S3.cx - 40, hy + 40], [20.5, 1.9, S3.cx - 40, hy + 20]]);
    world(t, () => {
      stopBg(t);
      blurred(5 * (1 - k), () => { coffeeMan(t, { sip: 0.3 }); capN(t, S3.cx, yfS, s, Z.coffee); });
      blurred(1 + 5 * k, () => mi(t, S3.mx, yfS, s, { sit: true, mouth: 'flat', eyeX: 1 }));
    });
  } else if (t < 22.5) {
    const [hx, hy] = mHead(S3.mx, yfS, s);
    camK(t, [[20.5, 1.85, S3.mx + 60, hy - 20], [22.5, 2.3, S3.mx + 40, hy - 10]]);
    world(t, () => {
      stopBg(t); coffeeMan(t, { sip: 0.15, head: { eyes: 'happy' } }); capN(t, S3.cx, yfS, s, Z.coffee);
      mi(t, S3.mx, yfS, s, { sit: true, mouth: 'flat', eyeX: 1, eyeY: -0.6, raiseR: seg(t, 20.8, 21.4) * 1.2, brow: 0.6 });
    });
  } else if (t < 24.5) {
    camK(t, [[22.5, 1.0, 1080, 780], [24.5, 1.04, 1070, 780]]);
    world(t, () => {
      bgCrowd(t, -200, 1100, 1, 11);
      farWoman(t, { sip: t < 23.3 ? 0.6 : 0, head: t > 23.6 ? { eyes: 'happy', mouth: 'laugh' } : t > 23.5 ? { eyeBig: 1.3, mouth: 'o' } : {} });
      stopBg(t); coffeeMan(t, { sip: 0.2 }); capN(t, S3.cx, yfS, s, Z.coffee);
      mBack(t, 1150, 1580, 1.05, { headRot: 0.05 });
    });
  } else if (t < 25.5) {
    const [cx, cy] = nCap(S3.cx, yfS, s);
    camK(t, [[24.5, 4.2, cx, cy + 40], [25.5, 4.8, cx, cy + 20]]);
    world(t, () => { blurred(4, () => { stopBg(t); coffeeMan(t, { sip: 0.2 }); }); capN(t, S3.cx, yfS, s, Z.coffee); });
  } else if (t < 26.5) {
    const [hx, hy] = headTop(S3.cx, yfS, s);
    camK(t, [[25.5, 2.2, S3.cx, hy + 20], [26.5, 2.3, S3.cx, hy + 15]]);
    world(t, () => { stopBg(t); coffeeMan(t, { sip: t > 25.65 && t < 26.3 ? 0.95 : 0.3, head: { eyes: 'happy', mouth: 'smile', blush: true } }); capN(t, S3.cx, yfS, s, Z.coffee); });
  } else if (t < 27.5) {
    const [hx, hy] = mHead(S3.mx, yfS, s);
    camK(t, [[26.5, 2.6, S3.mx, hy + 10], [27.5, 2.7, S3.mx, hy + 5]], 1.5);
    world(t, () => { stopBg(t); coffeeMan(t, { sip: 0.3 }); mi(t, S3.mx, yfS, s, { sit: true, hands: [[-74, -275], [74, -275]], sweat: true, mouth: 'wavy', eyeX: 1, eyeBig: 1.25, pupil: 0.6, headDY: 18, brow: 1 }); });
  } else if (t < 29.5) {
    // медленный облёт + наезд на таймер; пар висит в воздухе, улица затихает
    const [cx, cy] = nCap(S3.cx, yfS, s), k = (t - 27.5) / 2;
    setCam(lerp(1.5, 2.7, smooth(k)), lerp(S3.cx - 120, cx, smooth(k)), lerp(cy + 160, cy + 50, smooth(k)), 0, lerp(-0.07, 0.05, k));
    world(t, () => {
      stopBg(t);
      coffeeMan(t, { sip: 0.35, frozen: true, head: { eyes: 'happy' } });
      mi(t, S3.mx, yfS, s, { sit: true, hands: [[-74, -275], [74, -275]], sweat: true, mouth: 'wavy', eyeX: 1, eyeY: -1, eyeBig: 1.25, pupil: 0.5, headDY: 18 });
      ctx.fillStyle = `rgba(10,10,30,${0.45 * seg(t, 27.5, 28.2)})`; ctx.fillRect(-3000, -3000, 9000, 9000);
      capN(t, S3.cx, yfS, s, Z.coffee);
    });
  } else if (t < 31.0) {
    const [cx, cy] = nCap(S3.cx, yfS, s);
    if (t < 29.62) { camK(t, [[29.5, 2.9, cx, cy + 40], [29.62, 3.0, cx, cy + 40]]); world(t, () => { stopBg(t); coffeeMan(t, { sip: 0.35 }); capN(t, S3.cx, yfS, s, Z.coffee); }); }
    else {
      camK(t, [[29.62, 1.35, S3.cx, 800], [31.0, 1.25, S3.cx + 60, 800]], 5);
      const jump = hop(t, 29.62, 60, 0.35), run = clamp((t - 30.3) / 0.7);
      world(t, () => {
        stopBg(t);
        mi(t, S3.mx, yfS, s, { sit: true, hands: [[-74, -275], [74, -275]], mouth: 'o', eyeBig: 1.4, eyeX: 1, hairUp: 0.6 });
        if (run <= 0) {
          coffeeMan(t, { stand: true, yf: 1000, hands: [[-80, -170], [-20, -200]], bob: jump, head: { eyeBig: 1.4, mouth: talkK(t, 'c05') > 0.3 ? 'scream' : 'open' } });
          const wave = clamp((t - 29.62) / 0.5); if (wave < 1) { const [hx, hy] = pAt(S3.cx, 1000, s, -20, -260, true); for (let i = 0; i < 7; i++) { ell(hx + (i - 3) * 6, hy - 40 - Math.sin(wave * Math.PI) * (60 + i * 6), 8, 10); ol('#8a5a32', 2); } }
          const [px, py] = pAt(S3.cx, 1000, s, -80, -200, true); phoneHand(px, py, s * 1.2, -0.2, 1);
          for (let i = 0; i < 3; i++) { ctx.save(); ctx.globalAlpha = 0.6; ctx.lineWidth = 3; ctx.strokeStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(px, py, 26 + i * 12 + ((t * 40) % 12), -0.6, 0.6); ctx.stroke(); ctx.restore(); }
        } else { const x = lerp(S3.cx, 1900, run); coffeeMan(t, { stand: true, x, yf: 1000, walk: t * 14, amp: 1.3, lean: -0.15, hands: [[-90, -150], [80, -60]], head: { eyeBig: 1.3, mouth: 'open' } }); }
      });
    }
  } else {
    const [hx, hy] = mHead(S3.mx, yfS, s), k = (t - 31.0) / 2;
    camK(t, [[31.0, 2.3, S3.mx, hy + 140], [33.0, 1.7, S3.mx, hy - 10]]);
    const real = seg(t, 31.6, 32.4), grin = t > 32.5;
    world(t, () => {
      stopBg(t);
      mi(t, S3.mx, yfS, s, { sit: true, hands: grin ? [[-150, -220], [150, -220]] : [[-84, -10], [84, -10]], mouth: talkK(t, 'm06') > 0.35 ? 'open' : (grin ? 'grin' : 'o'), eyeBig: lerp(1.35, 1.05, real), eyeY: lerp(-1, 0, real), raise: lerp(1.2, 0.4, real), hairUp: grin ? 0.4 : 0 });
    });
  }
}

// =================== СЦЕНА 4 · 33.0–44.0 ===================
function scene4(t) {
  if (t < 34.6) {
    const mx = lerp(1560, 1650, (t - 33) / 1.6), gx = lerp(1900, 1450, (t - 33) / 1.6);
    camK(t, [[33.0, 1.15, mx, 880], [34.6, 1.15, mx + 40, 880]]);
    world(t, () => {
      bgCrowd(t, 1000, 2400, 1, 12);
      person(t, gx, 1220, 0.5, P_(GIRL, { walk: t * 9, bob: Math.abs(Math.sin(t * 9)) * 30, flip: true, hands: [[-74, -40], [74, -150]], head: { mouth: 'smile' } }));
      const [hx, hy] = pAt(gx, 1220, 0.5, 74, -150, true), [cx, cy] = nCap(gx, 1220, 0.5);
      heartBalloon(t, hx - 50, cy + 30, 0.5, hx, hy); capN(t, gx, 1220, 0.5, Z.girl);
      mi(t, mx, 1250, 0.66, { walk: t * 7, walkAmp: 0.8, eyeX: 0.6, mouth: 'grin', hands: [[-84, -10], [84, -10]] });
    });
  } else if (t < 35.4) {
    const gx = 1440, [cx, cy] = nCap(gx, 1220, 0.5);
    camK(t, [[34.6, 2.2, gx - 30, cy + 60], [35.4, 2.3, gx - 30, cy + 60]]);
    world(t, () => {
      const [hx, hy] = pAt(gx, 1220, 0.5, 74, -150, true);
      person(t, gx, 1220, 0.5, P_(GIRL, { flip: true, hands: [[-74, -40], [74, -150]], head: t > 34.95 ? { eyes: 'happy', mouth: 'laugh' } : t > 34.8 ? { eyeBig: 1.3, mouth: 'o' } : {} }));
      heartBalloon(t, hx - 50, cy + 30, 0.5, hx, hy, t >= 34.8 ? 1 : -1); capN(t, gx, 1220, 0.5, Z.girl);
    });
    // конфетти летит в объектив
    if (t >= 34.8) { const k = t - 34.8; ctx.save(); ctx.translate(W / 2, H * 0.42); ctx.scale(1 + k * 2.5, 1 + k * 2.5); confettiBurst(t, 34.8, 0, 0, 260, 70, 3, 0.2); ctx.restore(); flash(t, 34.8, 0.1); }
  } else if (t < 37.8) {
    const gx = 1850, cx = t < 36.7 ? 2600 : lerp(2600, 2010, ease((t - 36.7) / 0.3)), happy = t > 37.05;
    camK(t, [[35.4, 1.25, 1880, 840], [37.8, 1.3, 1920, 840]], t > 36.98 && t < 37.15 ? 6 : 0);
    world(t, () => {
      person(t, gx, 1200, 0.62, P_(GUY, { bob: happy ? hop(t, 37.05, 50, 0.35) : 0, hands: happy ? [[-90, -230], [110, -110]] : [[-60, -110], [60, -120]], head: happy ? { eyes: 'happy', mouth: 'laugh' } : { eyeY: 1, mouth: 'flat' } }));
      if (!happy) { const [px, py] = pAt(gx, 1200, 0.62, 0, -130); phoneHand(px, py, 0.7, 0, 1); }
      capN(t, gx, 1200, 0.62, Z.guy);
      scooter(cx + 20, 1225, 0.62); person(t, cx, 1205, 0.62, P_(COURIER, { legs: [[-20, 200], [40, 200]], hands: [[-110, -120], [-60, -130]], lean: t < 37.0 ? -0.2 : 0, flip: true, head: { mouth: 'smile' } }));
      const [bx, by] = pAt(cx, 1205, 0.62, -100, -140, true); pizzaBox(bx, by, 0.62);
      if (t >= 37.0) capN(t, cx, 1205, 0.62, Z.courier);
      if (t > 36.95 && t < 37.6) for (let i = 0; i < 10; i++) { const d = clamp((t - 36.95) / 0.6); ctx.fillStyle = `rgba(210,200,190,${0.6 * (1 - d)})`; ell(cx + 60 + i * 12 + d * 80, 1225 - (i % 3) * 14 - d * 30, 14 + d * 20, 8 + d * 10); ctx.fill(); }
    });
  } else if (t < 40.8) {
    const k = (t - 37.8) / 3, mx = lerp(1960, 2140, k), sx = 2230;
    camK(t, [[37.8, 1.2, 2080, 850], [40.8, 1.22, 2150, 850]]);
    const ring = t > 39.8, ans = t > 40.0;
    world(t, () => {
      bgCrowd(t, 1700, 2800, 1, 13);
      person(t, sx, 1180, 0.62, P_(SUIT, { flip: true, hands: ans ? [[-60, -40], [40, -250]] : [[-20, -130], [50, -40]], headRot: ans ? 0 : 0.12, head: { eyeY: ans ? 0 : 1, eyeX: ans ? 0 : 0.6, mouth: talkK(t, 's07') > 0.1 ? 'talk' : 'flat', talk: talkK(t, 's07'), sweat: !ring } }));
      if (ring) { const [px, py] = pAt(sx, 1180, 0.62, ans ? 40 : 50, ans ? -250 : -40, true); phoneHand(px, py, 0.7, ans ? 0.3 : 0, 1); if (!ans) for (let i = 0; i < 3; i++) { ctx.lineWidth = 3; ctx.strokeStyle = '#7DFFB0'; ctx.beginPath(); ctx.arc(px, py, 24 + i * 12 + ((t * 40) % 12), -0.6, 0.6); ctx.stroke(); } }
      capN(t, sx, 1180, 0.62, Z.suit);
      mi(t, mx, 1260, 0.66, { walk: t * 7, walkAmp: 0.8, eyeX: 1, mouth: 'smirk', headRot: ans ? 0.08 * Math.sin(t * 10) : 0 });
    });
  } else if (t < 42.6) {
    const mx = 2300;
    camK(t, [[40.8, 1.5, mx - 60, 820], [42.6, 1.55, mx + 60, 830, 0.05]]);
    world(t, () => {
      bgCrowd(t, 1800, 2900, 1, 14);
      const sp = Math.sin((t - 40.8) * 5);
      mi(t, mx, 1260, 0.66, { flip: sp < 0, hands: [[-200, -200], [200, -200]], mouth: talkK(t, 'm08') > 0.3 ? 'laugh' : 'grin', squint: true, lean: 0.1 * sp });
    });
  } else {
    // витрина «ВОЛЬТ»: Миша со спины, в стекле — его отражение, и только там появляется таймер
    const [wx, wy, ww, wh] = VOLT.win, rx = wx + ww * 0.5, ryf = wy + wh - 4, rs = 0.44;
    if (t < 43.0) camK(t, [[42.6, 1.25, 2470, 780], [43.0, 1.3, 2460, 760]]);
    else camK(t, [[43.0, 1.4, 2470, 730], [44.0, 2.4, rx, mCapY(ryf, rs) + 110]]);
    const stopK = clamp((t - 43.0) / 0.6), fade = seg(t, 43.0, 43.8);
    world(t, () => {
      ctx.save(); rr(wx, wy, ww, wh, 6); ctx.clip();
      ctx.fillStyle = 'rgba(20,30,50,.55)'; ctx.fillRect(wx, wy, ww, wh); ctx.fillStyle = 'rgba(255,220,180,.18)'; ctx.fillRect(wx, wy, ww, wh * 0.4);
      ctx.globalAlpha = 0.85; mi(t, rx, ryf, rs, { walk: (1 - stopK) * t * 6, walkAmp: 0.6 * (1 - stopK), mouth: fade < 0.5 ? (talkK(t, 'm08') > 0.3 ? 'open' : 'grin') : (fade < 0.9 ? 'smile' : 'flat'), eyeY: -fade, eyeBig: 1 + 0.25 * fade, raise: fade });
      ctx.globalAlpha = 1; capM(t, rx, ryf, rs, Z.m1, { asm: (t - 42.6) / 0.4 });
      line([wx + 20, wy + 20, wx + 90, wy + wh - 20], 10, 'rgba(255,255,255,.35)');
      ctx.restore();
      mBack(t, 2400, 1420, 0.85, { walk: (1 - stopK) * t * 6, walkAmp: 0.6 * (1 - stopK) });
    });
  }
}

// =================== СЦЕНА 5 · 44.0–58.0 ===================
const S5 = { x: 2450, yf: 1250, s: 0.7 };
function scene5(t) {
  const { x, yf, s } = S5;
  if (t < 44.8) {
    const [hx, hy] = mHead(x, yf, s);
    camK(t, [[44.0, 5.5, x, hy - 8], [44.8, 6.2, x, hy - 8]]);
    world(t, () => {
      mi(t, x, yf, s, { eyeBig: 1.2, pupil: lerp(1, 0.45, seg(t, 44.1, 44.5)), noBlink: true, mouth: 'flat' });
      [-1, 1].forEach(k => { const ex = x + k * 25 * s - 2 * s, ey = hy - 8 * s; ctx.save(); rr(ex - 8 * s, ey - 2.5 * s, 16 * s, 5 * s, 2.5 * s); ctx.fillStyle = '#ffe2a0'; ctx.shadowColor = TC_AMB; ctx.shadowBlur = 12; ctx.fill(); ctx.restore(); glow(ex, ey, 18 * s, 'rgba(255,193,77,.6)'); });
    });
  } else if (t < 47.0) {
    const [hx, hy] = mHead(x, yf, s);
    camK(t, [[44.8, 1.45, x, hy - 60], [47.0, 1.5, x, hy - 70]], 3.5 + 2 * Math.sin(t * 7.5));
    world(t, () => {
      bgCrowd(t, 1900, 3000, 1, 15);
      mi(t, x, yf, s, { hands: [[-70, -300], [70, -300]], hairUp: 1, sweat: true, eyeBig: 1.35, pupil: 0.55, mouth: mMouth(t, 'm09', 'wavy', 'scream'), jaw: 0.2 * talkK(t, 'm09'), raise: 1.2, noBlink: true });
      capM(t, x, yf, s, Z.m1);
    });
  } else if (t < 49.0) {
    const c = t < 47.67 ? 0 : t < 48.33 ? 1 : 2;
    if (c === 0) {
      camK(t, [[47.0, 2.4, x, yf - 226 * s - 60], [47.67, 2.5, x, yf - 226 * s - 60]]);
      world(t, () => {
        mi(t, x, yf, s, { hands: [[-110, 20 + Math.sin(t * 20) * 8], [110, 20 - Math.sin(t * 20) * 8]], mouth: 'wavy' });
        [-1, 1].forEach(k => { const [px, py] = pAt(x, yf, s, k * 100, 20); ctx.save(); ctx.translate(px, py); ctx.rotate(k * 0.4); rr(-22 * s * 1.2, 0, 44 * s * 1.2, 60 * s * 1.2, 10); ol('#ffffff', 4); ctx.restore(); });
      });
    } else if (c === 1) {
      camK(t, [[47.67, 2.6, x, yf - 40], [48.33, 2.7, x, yf - 40]]);
      world(t, () => {
        mi(t, x, yf, s, { hands: [[-110, 20], [110, 20]] });
        const k = clamp((t - 47.67) / 0.35), ky = yf - 200 + k * k * 190 - hop(t, 48.02, 30, 0.2), kx = x + 50;
        ctx.save(); ctx.translate(kx, ky); ctx.rotate(t * 9); ctx.lineWidth = 5; ctx.strokeStyle = '#c9c9c9'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke(); rr(8, -6, 46, 12, 4); ol('#d8d8d8', 3); rr(-10, 10, 14, 40, 4); ol('#ffd23a', 3); ctx.restore();
      });
    } else {
      const [hx, hy] = mHead(x, yf, s);
      camK(t, [[48.33, 1.4, x, hy - 30], [49.0, 1.45, x, hy - 30]]);
      world(t, () => {
        mi(t, x, yf, s, { hands: [[-84, -10], [60, -330]], eyeX: 0.6, eyeY: -0.6, mouth: 'wavy', sweat: true, brow: 1 });
        const [px, py] = pAt(x, yf, s, 60, -360); rr(px - 24, py - 14, 48, 22, 3); ol('#e0e8ff', 3); line([px - 18, py - 3, px + 18, py - 3], 3, '#ff4d5e');
        capM(t, x, yf, s, Z.m1);
      });
    }
  } else if (t < 51.0) {
    // фронтальная камера телефона
    const sh = Math.sin(t * 40) * 10 * (t > 49.5 && t < 50.4 ? 1 : 0.2);
    ctx.fillStyle = '#2a3040'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = vgrad(0, H, [[0, '#a7c4e8'], [1, '#d9b8a0']]); ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2 + sh, H / 2 + sh * 0.5); ctx.rotate(sh * 0.004);
    rr(-300, -560, 600, 1120, 70); ol('#121418', 10);
    ctx.save(); rr(-280, -540, 560, 1080, 56); ctx.clip();
    ctx.fillStyle = vgrad(-540, 540, [[0, '#9fc6ff'], [0.6, '#ffe0c0'], [1, '#c8b8a8']]); ctx.fillRect(-300, -560, 600, 1120);
    ctx.save(); ctx.filter = 'blur(6px)'; for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#cfd9ea', '#e9c7b6', '#2c3a52'][i % 3]; ctx.fillRect(-300 + i * 130, -200 - R(i) * 200, 120, 800); } ctx.restore();
    misha(t, 0, 420, { s: 1.6, hands: [[-200, 200], [200, 200]], eyeBig: 1.3, pupil: 0.55, mouth: 'wavy', sweat: true, eyeX: -0.3, raise: 1, hairUp: 0.6 });
    capsule(t, 0, 420 - 505 * 1.6 + 20, 330, { Z: Z.m1 });
    ctx.restore();
    rr(-60, -530, 120, 26, 13); ctx.fillStyle = '#121418'; ctx.fill();
    ell(0, 470, 40, 40); ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.restore();
    ell(W / 2 + 290 + sh, H / 2 + 120, 50, 80); ol(MS.skin, 5);
  } else if (t < 53.0) {
    // вид сверху: капсула догоняет Мишу с пружинистым запозданием
    const target = t < 51.2 ? 0 : t < 52.2 ? -170 : 170;
    const jumpK = t < 51.2 ? 1 : t < 52.2 ? clamp((t - 51.2) / 0.18) : clamp((t - 52.2) / 0.18);
    const from = t < 52.2 ? 0 : -170, mxs = W / 2 + lerp(from, target, ease(jumpK));
    const lag = (tt) => { const tgt = tt < 51.4 ? 0 : tt < 52.4 ? -170 : 170; return tgt; };
    const spring = (tt) => { const base = tt < 51.4 ? 0 : tt < 52.4 ? -170 : 170, prev = tt < 51.4 ? 0 : tt < 52.4 ? 0 : -170, t0 = tt < 52.4 ? 51.4 : 52.4, k = tt - t0; if (tt < 51.4) return 0; return base + (prev - base) * Math.exp(-k * 7) * Math.cos(k * 16); };
    const cxs = W / 2 + spring(t);
    ctx.fillStyle = '#cfc4b4'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) line([0, i * 120 - (t * 20 % 120), W, i * 120 - (t * 20 % 120)], 3, 'rgba(0,0,0,.08)');
    for (let i = 0; i < 7; i++) line([i * 120, 0, i * 120, H], 3, 'rgba(0,0,0,.06)');
    [[150, 300, 90], [560, 980, 120], [260, 1120, 70]].forEach(([px, py, r]) => { ell(px, py, r, r * 0.5); ctx.fillStyle = 'rgba(150,190,230,.55)'; ctx.fill(); ell(px - r * 0.3, py - r * 0.1, r * 0.3, r * 0.1); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(); });
    [[90, (t * 140) % 1500 - 100], [640, 1300 - (t * 120) % 1500]].forEach(([px, py], i) => { shadow(px + 20, py + 20, 70, 0.3); ell(px, py, 46, 30); ol(['#d85a5a', '#5a8ad8'][i], 5); ell(px, py, 24, 24); ol('#4a3020', 4); capsule(t, px, py - 70, 120, { noise: true, col: TC_LONG }); });
    const air = Math.sin(clamp(jumpK) * Math.PI) * (jumpK < 1 ? 1 : 0), ms = 1 + air * 0.15;
    shadow(mxs + 30, 700 + 30, 130 * (1 - air * 0.3), 0.35);
    ctx.save(); ctx.translate(mxs, 700); ctx.scale(ms, ms);
    [[-30, 70], [30, 70]].forEach(([fx, fy]) => { rr(fx - 16, fy - 10, 32, 46, 14); ol('#ffffff', 4); });
    ell(0, 0, 110, 62); ol(MS.vest); for (let i = -2; i <= 2; i++) line([i * 36, -54, i * 36, 54], 3, MS.vestD);
    ell(0, 8, 46, 34); ol(MS.hood);
    [[-112, 10, -150, 40], [112, 10, 150, 40]].forEach(([a, b, c, d]) => { thick([a, b, c, d], 26, MS.hood); ell(c, d, 15, 15); ol(MS.skin, 4); });
    ell(0, -10, 54, 50); ol(MS.side); ctx.beginPath(); ctx.moveTo(-34, -10); ctx.bezierCurveTo(-40, -70, 30, -90, 40, -40); ctx.bezierCurveTo(44, 0, 10, 20, -34, -10); ol(MS.blond); line([-10, -20, 20, -60], 4, MS.blondL);
    ctx.restore();
    for (let i = 0; i < 8; i++) { const k = i / 8, px = lerp(cxs, mxs, k * 0.6); ctx.fillStyle = `rgba(255,193,77,${0.5 * (1 - k)})`; ctx.fillRect(px - 3, 560 + Math.sin(i + t * 10) * 8, 6, 6); }
    capsule(t, cxs, 560, 270, { Z: Z.m1 });
  } else if (t < 54.5) {
    const k = (t - 53.0) / 1.5, mx = lerp(2150, 2560, k);
    camK(t, [[53.0, 1.2, mx + 80, 860], [54.5, 1.25, 2560 + 40, 860]], 2);
    world(t, () => {
      bgCrowd(t, 1800, 3000, 1, 16);
      mi(t, mx, 1250, 0.62, { walk: t * 13, walkAmp: 1.3, lean: 0.15, hands: [[-120, -60 + Math.sin(t * 13) * 40], [120, -60 - Math.sin(t * 13) * 40]], mouth: 'scream', jaw: 0.15, eyeX: 1, hairUp: 0.7, sweat: true, noBlink: true });
      capM(t, mx, 1250, 0.62, Z.m1);
    });
  } else if (t < 55.0) {
    // камера в тамбуре: внешние двери разъезжаются, Миша влетает
    const k = clamp((t - 54.5) / 0.25), mk = clamp((t - 54.6) / 0.4);
    ctx.fillStyle = '#d6dbe4'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); ctx.rect(60, 180, 600, 900); ctx.clip();
    ctx.fillStyle = vgrad(180, 1080, [[0, '#ffd9b0'], [0.6, '#e9d6c0'], [1, '#c8b8a8']]); ctx.fillRect(60, 180, 600, 900);
    ctx.filter = 'blur(4px)'; for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#cfd9ea', '#e9c7b6', '#efd0b2'][i % 3]; ctx.fillRect(40 + i * 110, 200 + R(i) * 100, 100, 700); } ctx.filter = 'none';
    const ms = lerp(0.55, 1.3, ease(mk)), myf = lerp(1060, 1700, ease(mk));
    mi(t, W / 2, myf, ms, { walk: t * 13, walkAmp: 1.2, hands: [[-140, -120], [140, -120]], mouth: 'scream', eyeBig: 1.3, hairUp: 0.8, noBlink: true });
    capM(t, W / 2, myf, ms, Z.m1);
    ctx.restore();
    [-1, 1].forEach(sd => { const off = k * 300; rr(W / 2 + (sd < 0 ? -300 - off : off), 180, 300, 900, 4); ctx.fillStyle = 'rgba(200,230,255,.35)'; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = '#9aa8bc'; ctx.stroke(); });
    ctx.fillStyle = '#b8c0cc'; ctx.fillRect(0, 0, W, 180); ctx.fillRect(0, 1080, W, 200); ctx.fillRect(0, 0, 60, H); ctx.fillRect(660, 0, 60, H);
    rr(160, 1100, 400, 120, 10); ctx.fillStyle = '#5a5e68'; ctx.fill();
  } else {
    // ECU: Миша прижался спиной к внутренней двери тамбура, за стеклом — магазин и рамка-счётчик
    const open = clamp((t - 57.9) / 0.1), fl = [55, 56, 57].reduce((a, c) => a + hop(t, c, 1, 0.2), 0);
    camK(t, [[55.0, 1.0, W / 2, H / 2], [58.0, 1.08, W / 2, H / 2 - 20]]);
    blurred(7, () => { storeInterior(t, 380); sensorGate(t, 380, 980, 0); });
    [-1, 1].forEach(sd => { const off = open * 260; ctx.fillStyle = 'rgba(210,235,255,.25)'; ctx.fillRect(W / 2 + (sd < 0 ? -380 - off : off), 0, 380, H); line([W / 2 + sd * (4 + off), 0, W / 2 + sd * (4 + off), H], 10, '#9aa8bc'); });
    layer(1, () => {
      const s = 1.55, yf = 1560 + 226 * s * 0 + fl * 10;
      glow(W / 2, 360, 420, `rgba(255,193,77,${0.35 + 0.2 * fl})`);
      mi(t, W / 2, 1530, s, { closed: true, mouth: 'wavy', sweat: true, headDY: fl * 14, headRot: -open * 0.25, hands: [[-140, -60], [140, -60]], raise: 0.6, brow: 1.2, rot: -open * 0.08 });
      ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,193,77,.5)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      capM(t, W / 2, 1530, s, Z.m1);
    });
  }
}

// =================== СЦЕНА 6 · 58.0–68.5 · магазин ===================
const SGX = 380;
function scene6(t) {
  if (t < 58.15) {
    camK(t, [[58.0, 1, W / 2, H / 2], [58.15, 1, W / 2, H / 2]]);
    blurred(7, () => storeInterior(t, 380));
    layer(1, () => { mi(t, W / 2, 1530, 1.55, { closed: true, mouth: 'o', headRot: -0.3, rot: -0.12, hands: [[-200, -200], [200, -200]] }); capM(t, W / 2, 1530, 1.55, Z.m1); });
    flash(t, 58.0, 0.12, '255,220,150');
  } else if (t < 59.45) {
    const fall = clamp((t - 58.15) / 0.35), sat = fall >= 1, sh = seg(t, 58.6, 59.3);
    camK(t, [[58.15, 1.0, W / 2, 700], [58.7, 1.0, W / 2, 700], [59.45, 1.6, 420, 860]]);
    layer(1, () => {
      storeInterior(t, SGX); counterBoard(t, SGX, 430, 1, counterVal(t));
      const gf = clamp(1 - (t - 58.0) / 0.8);
      sensorGate(t, SGX, 980, gf);
      const mx = lerp(140, 420, ease(fall)), myf = lerp(1000, 1020, fall);
      if (!sat) mi(t, mx, myf, 0.62, { rot: -0.5 * fall, hands: [[-150, -250], [150, -250]], mouth: 'o', eyeBig: 1.3, hairUp: 0.8 });
      else mi(t, 420, 1000 - 120 * 0.62 + 226 * 0.62, 0.62, { sit: true, flip: true, hands: [[-100, 40], [100, 40]], mouth: 'o', eyeBig: 1.3, eyeY: -1, eyeX: 0.5, squashY: 1 - hop(t, 58.5, 0.1, 0.2) });
      confettiBurst(t, 58.0, SGX, 520, 300, 40, 5);
      if (sh > 0) { ctx.save(); ctx.globalAlpha = 0.45 * sh; ctx.fillStyle = '#1a1e30'; ctx.beginPath(); ctx.ellipse(lerp(900, 560, sh), 760, 240, 520, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    });
    flash(t, 58.15, 0.1, '150,210,255');
  } else if (t < 60.0) {
    camK(t, [[59.45, 1.6, 460, 860], [60.0, 1.6, 520, 860]]);
    layer(1, () => { storeInterior(t, SGX); sensorGate(t, SGX, 980, 0); mi(t, 420, 1000 - 120 * 0.62 + 226 * 0.62, 0.62, { sit: true, flip: true, hands: [[-100, 40], [100, 40]], mouth: 'o', eyeBig: 1.35, eyeX: 1, headRot: 0.2 }); });
  } else if (t < 62.8) {
    // низкий ракурс на робота
    camK(t, [[60.0, 0.9, 400, 760], [62.8, 0.95, 420, 740]]);
    const pop = t > 60.1;
    layer(1, () => {
      storeInterior(t, SGX);
      robot(t, 470, 1180, 1.0, { popper: true, arms: [[-90, -150], [230, -330 + (pop ? 0 : 20)]], talk: talkK(t, 'r11'), mouth: 1 });
      giftBox(t, 370, 1070, 250, {});
      confettiBurst(t, 60.1, 640, 420, 520, 90, 7, 0.6);
      mi(t, 160, 1480, 0.85, { flip: true, hands: [[-90, 40], [90, 40]], eyeBig: 1.35, eyeY: -1.2, mouth: 'o', hairUp: 0.4 });
    });
    flash(t, 60.1, 0.12, '255,240,200');
  } else if (t < 64.6) {
    camK(t, [[62.8, 1.1, 380, 800], [64.6, 1.15, 380, 790]]);
    layer(1, () => {
      storeInterior(t, SGX);
      robot(t, 640, 1180, 0.95, { arms: [[-120, -150], [220, -200]], mouth: 1 });
      const mx = 330, yf = 1220, s = 0.66;
      mi(t, mx, yf, s, { hands: [[-180, 70], [180, 70]], legs: [[-40, 214 + Math.sin(t * 20) * 4], [40, 214]], mouth: talkK(t, 'm12') > 0.3 ? 'laugh' : 'grin', squint: talkK(t, 'm12') > 0.2, eyeX: 0.4, brow: 0.6, lean: Math.sin(t * 9) * 0.04 });
      giftBox(t, mx, yf + 50, 250, {});
      confettiBurst(t, 62.0, 380, 300, 500, 60, 9, 0.3);
    });
  } else if (t < 67.0) {
    const mx = 330, yf = 1220, s = 0.66, [hx, hy] = mHead(mx, yf, s), cy = mCapY(yf, s);
    if (t < 64.8) camK(t, [[64.6, 1.15, 380, 790], [64.8, 1.95, mx + 30, hy - 20]]);
    else if (t < 66.8) camK(t, [[64.8, 1.95, mx + 30, hy - 20], [66.8, 2.1, mx + 40, hy - 25]]);
    else camK(t, [[66.8, 2.2, mx, 860], [67.0, 2.3, mx, 860]]);
    const shake = t < 64.8 ? 0 : t < 65.8 ? 0.4 : t < 66.8 ? 1.0 : 1.3, lid = t > 66.8 ? clamp((t - 66.8) / 0.12) : 0;
    const flat = seg(t, 64.9, 65.6), lean = seg(t, 65.0, 65.5);
    layer(1, () => {
      storeInterior(t, SGX);
      ctx.fillStyle = `rgba(10,12,30,${0.45 * seg(t, 64.6, 65.0)})`; ctx.fillRect(-2000, -2000, 6000, 6000);
      robot(t, 640 - lean * 120, 1180, 0.95, { arms: [[-120, -150], [220, -200]], mouth: 1 - flat, lean: -lean * 0.25, headRot: -lean * 0.2, talk: talkK(t, 'r13') * 0.6 });
      mi(t, mx, yf, s, { hands: [[-180, 70], [180, 70]], mouth: t < 64.7 ? 'grin' : 'flat', eyeY: t > 65.0 ? -1.2 : 0, eyeBig: t > 65.0 ? 1.25 : 1, pupil: t > 65.8 ? 0.6 : 1, noBlink: t > 64.8 });
      giftBox(t, mx, yf + 50, 250, { shake, lid, light: lid });
      capM(t, mx, yf, s, Z.m2, { asm: (t - 64.6) / 0.2 });
      if (t > 64.75) glow(mx, yf - 226 * s - 120 * s, 300, 'rgba(160,220,255,.15)');
    });
  } else {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const k = seg(t, 67.2, 67.4);
    if (k > 0) { ctx.save(); ctx.globalAlpha = k; text('А ТЫ БЫ ХОТЕЛ', W / 2, H / 2 - 70, 58, '#ffffff', '#000000', 'center', 2); text('УВИДЕТЬ', W / 2, H / 2, 58, '#ffffff', '#000000', 'center', 2); text('СВОЙ ТАЙМЕР?', W / 2, H / 2 + 70, 58, TC_AMB, '#000000', 'center', 2); ctx.restore(); }
  }
}

// ---------- субтитры ----------
function wrap(s, maxW, size) {
  ctx.font = `900 ${size}px ${FONT}`; const words = s.split(' '), out = []; let cur = '';
  words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (ctx.measureText(tst).width > maxW && cur) { out.push(cur); cur = w; } else cur = tst; });
  if (cur) out.push(cur); return out;
}
function captions(t) {
  const s = SUBS.find(q => t >= q[0] && t < q[1]); if (!s) return;
  const a = clamp(Math.min((t - s[0]) / 0.1, (s[1] - t) / 0.08)), size = 48, lines = wrap(s[2], 600, size);
  ctx.save(); ctx.globalAlpha = a; const pop = 1 + 0.12 * (1 - clamp((t - s[0]) / 0.15));
  ctx.translate(W / 2, CAP_Y); ctx.scale(pop, pop);
  lines.forEach((l, i) => { ctx.font = `900 ${size}px ${FONT}`; const k = Math.min(1, 640 / ctx.measureText(l).width); ctx.save(); ctx.translate(0, (i - (lines.length - 1) / 2) * 58); ctx.scale(k, k); text(l, 0, 0, size, s[3] || '#ffffff', s[3] ? '#1c1030' : INK, 'center', 12); ctx.restore(); });
  ctx.restore();
}

// ---------- монтаж ----------
const MB = document.createElement('canvas'); MB.width = W; MB.height = H; const MBX = MB.getContext('2d');
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.filter = 'none';
  CAM.t = t; setCam(1, W / 2, H / 2); CAP_Y = 1110;
  const wc = WHIPS.find(c => t >= c - 0.1 && t < c + 0.16);
  let dx = 0;
  if (wc !== undefined) dx = t < wc ? -smooth((t - (wc - 0.1)) / 0.1) * W * 0.45 : (1 - smooth((t - wc) / 0.16)) * W * 0.55;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(dx, 0); scene(t); ctx.restore();
  if (wc !== undefined && Math.abs(dx) > 2) {
    MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0);
    ctx.globalAlpha = 0.28; for (let j = 1; j <= 4; j++) ctx.drawImage(MB, (dx > 0 ? 1 : -1) * j * Math.min(60, Math.abs(dx) * 0.12), 0); ctx.globalAlpha = 1;
  }
  if (t < 67.0) {
    if (t < 44.0) grade('#ffb070', 0.14);
    else if (t < 58.0) { grade('#4a7ad0', 0.22); grade('#ffc14d', 0.06, 'overlay'); }
    else if (t < 64.6) grade('#ffd070', 0.12);
    else grade('#3a5ab0', 0.2);
    vignette(t >= 44 && t < 58 ? 0.6 : 0.45, '10,5,25');
  }
  captions(t);
}
function frame(t, q) { render(t); return cv.toDataURL('image/jpeg', q); }
function scene(t) {
  if (t < 7.0) return scene1(t);
  if (t < 18.6) return scene2(t);
  if (t < 33.0) return scene3(t);
  if (t < 44.0) return scene4(t);
  if (t < 58.0) return scene5(t);
  return scene6(t);
}
