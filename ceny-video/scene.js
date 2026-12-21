// «Я получил 1 000 000 рублей, но каждые 10 секунд всё становится в 10 раз дороже!» — 65.6 с, 9:16.
// render(t) — кадр в момент t. Игра: таймер с 5.0 до 65.0, скачки цен ×10 в 15, 25, 35, 45, 55.

const TOTAL = 65.6;
const VO = [['01', 0.3], ['02', 4.75], ['03', 8.5], ['04', 16.0], ['06', 25.15], ['05', 27.6], ['07', 31.9], ['08', 35.4], ['09', 38.3], ['10', 42.1], ['11', 46.6], ['12', 50.2], ['13', 51.6], ['14', 57.0], ['15', 62.4]];
const N = s => s.replace(/(\d) (\d)/g, '$1 $2');
const STORE = '#9fe8ff';
const SUBS = [
  [0.3, 1.58, 'Мне дали миллион рублей,'], [1.63, 2.66, N('но каждые 10 секунд')], [2.7, 4.7, N('всё здесь становится в 10 раз дороже!')],
  [4.75, 6.0, 'ВРЕМЯ ПОШЛО!', STORE],
  [9.25, 11.2, 'Да я тут весь магазин скуплю!'],
  [16.0, 17.02, 'ПОДОЖДИТЕ!'], [17.07, 18.5, 'Я ЖЕ ТОЛЬКО ЧТО СМОТРЕЛ!'],
  [25.15, 27.55, N('До следующего подорожания — 10 секунд!'), STORE],
  [27.6, 29.1, 'Миллион четыреста?!'], [29.15, 30.5, 'Всё, выкладываю!'],
  [31.9, 32.57, 'Приставка!'], [32.62, 33.57, N('500 000!')], [33.62, 34.3, 'Успеваю!'],
  [35.4, 36.15, 'НЕТ!'], [36.2, 37.45, 'ТОЛЬКО НЕ ЭТО!'],
  [38.3, 39.45, 'Спорткар…'], [39.5, 40.82, 'ровно миллион…'], [40.87, 42.0, 'ЭТО МОЙ ШАНС!'],
  [46.6, 47.65, '…Ну конечно.'],
  [50.2, 51.2, 'Миллион рублей.', '#ffc2cc'],
  [51.6, 53.05, 'Я, кажется…'], [53.1, 54.5, 'немного не рассчитал…'],
  [57.0, 59.1, 'Он пришёл с миллионом рублей…'], [59.25, 61.45, 'и даже шоколадку не смог купить!'],
];
const WHIPS = [5.2, 10.5, 31.8, 38.8, 48.5];
let CAP_Y = 1090, SHAKE = 0, HUD_ON = true, JFX = true;

// ---------- помощники ----------
const zP = (t, a, b, p0, p1) => p0 * Math.pow(p1 / p0, smooth(clamp((t - a) / (b - a))));
const hop = (t, t0, h = 40, d = 0.4) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
const wig = (t, f = 3, a = 1, ph = 0) => Math.sin(t * f + ph) * a;
function flash(t, t0, d = 0.18, col = '255,255,255') { if (t > t0 && t < t0 + d) { ctx.fillStyle = `rgba(${col},${1 - (t - t0) / d})`; ctx.fillRect(0, 0, W, H); } }
function mM(t, xm, o = {}, ym = 0) { const s = 1.85 * P / 640 * (o.k || 1); misha(t, X(xm), Y(ym) - 226 * s, { ...o, s }); return s; }
function loc(xm, ym, k, wx, wy, flip) { const s = 1.85 * P / 640 * k; return [(X(wx) - X(xm)) / s * (flip ? -1 : 1), (Y(wy) - (Y(ym) - 226 * s)) / s]; }
function flapStr(t, t0, a, b, d = 0.45) { if (t < t0) return a; if (t > t0 + d) return b; const sd = Math.floor(t * 26); return b.replace(/\d/g, (c, i) => String(Math.floor(R(sd * 3 + i * 7) * 10))); }
function speedLines(t, a = 1, dir = 1) { ctx.save(); ctx.globalAlpha = a; for (let i = 0; i < 16; i++) { const y = R(i * 3) * H, len = 120 + R(i) * 260, x = ((R(i * 7) * W * 2 - t * 2600 * dir) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, len, 3 + R(i * 5) * 4); } ctx.restore(); }
function stars(t, x, y, r) { for (let i = 0; i < 4; i++) { const a = t * 6 + i * Math.PI / 2; sparkle(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.4, 14, 1); } }
function popPlate(t, t0, s, x, y, size = 30, bg = '#ffd23a', fg = INK) { const k = (t - t0) / 0.8; if (k < 0 || k > 1) return; ctx.save(); ctx.globalAlpha = clamp(Math.min(k * 8, (1 - k) * 4)); plate(s, x, y - k * 40, size, bg, fg, -0.04, 1 + pulse(t, t0, 0.25) * 0.35); ctx.restore(); }
function fly(t, t0, d, name, a, b, sz, h = 1.0) { const k = (t - t0) / d; if (k < 0 || k > 1) return; const x = lerp(a[0], b[0], k), y = lerp(a[1], b[1], k) + Math.sin(k * Math.PI) * h; itemObj(name, X(x), Y(y), sz, k * 6); }
function arm(x0, y0, x1, y1, s) { thick([x0, y0, (x0 + x1) / 2, (y0 + y1) / 2 + 30 * s, x1, y1], 26 * s, MS.hood); ell(x1, y1, 15 * s, 15 * s); ol(MS.skin, 5 * s); }

// ---------- HUD: баланс, таймер, скачок ----------
function hud(t) {
  if (!HUD_ON || t < 5) return;
  const ap = clamp((t - 5) / 0.25), j = lastJump(t), jp = j !== undefined ? pulse(t, j, 0.4) : 0;
  ctx.save(); ctx.globalAlpha = ap;
  // баланс
  ctx.save(); ctx.translate(252, 140);
  rr(-206, -48, 412, 96, 26); ctx.fillStyle = 'rgba(14,18,32,.92)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#f2c14e'; ctx.stroke();
  rr(-196, -38, 392, 76, 20); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(242,193,78,.6)'; ctx.stroke();
  text('БАЛАНС', 0, -22, 17, '#f2c14e', 'rgba(0,0,0,0)', 'center', 0.01);
  text('1 000 000 ₽', 0, 14, 44, '#ffffff', INK, 'center', 6);
  ctx.restore();
  plate('ЦЕНЫ ×' + fmt(mult(t)), 252, 214, 22, '#ffd23a', INK, -0.03, 1 + jp * 0.4);
  // таймер
  const rem = Math.max(0, Math.ceil(65 - t - 1e-6)), nj = JUMPS.find(a => a > t), toJ = nj !== undefined ? nj - t : 99, hot = toJ < 3 || rem <= 3, bl = hot && (t % 0.5) < 0.25;
  ctx.save(); ctx.translate(614, 140); const tp = 1 + 0.12 * Math.max(0, 1 - ((t - 5) % 1) / 0.15) * (hot ? 1 : 0.4); ctx.scale(tp, tp);
  rr(-76, -48, 152, 96, 22); ctx.fillStyle = 'rgba(30,6,8,.94)'; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = bl ? '#ffffff' : '#ff3b3b'; ctx.stroke();
  text('ОСТАЛОСЬ', 0, -28, 14, '#ff9a8a', 'rgba(0,0,0,0)', 'center', 0.01);
  glow(0, 8, 70, 'rgba(255,50,40,.35)');
  text(String(rem), -10, 12, 50, hot ? '#ff4b4b' : '#ff7a5a', 'rgba(0,0,0,0)', 'center', 0.01);
  text('сек', 50, 22, 15, '#ff9a8a', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
  if (nj !== undefined) plate('×10 через ' + Math.ceil(toJ - 1e-6), 614, 214, 20, hot ? '#e3352a' : '#2a2f45', '#ffffff', 0.03, 1 + (hot ? pulse(t, Math.floor(t * 2) / 2, 0.25) * 0.2 : 0));
  ctx.restore();
}
function jumpFx(t) {
  if (!JFX) return;
  const j = lastJump(t); if (j === undefined) return;
  const k = (t - j) / 1.1; if (k < 0 || k > 1) return;
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(255,20,20,${0.55 * (1 - k)})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  if (j <= 35) { ctx.save(); ctx.globalAlpha = clamp((1 - k) * 4); bigNum('ЦЕНЫ ×10!', W / 2, 330, 92, pulse(t, j, 0.3), '#ff5a4a', 470, -0.04); ctx.restore(); }
}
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
  lines.forEach((l, i) => { ctx.font = `900 ${size}px ${FONT}`; const k = Math.min(1, 640 / ctx.measureText(l).width); ctx.save(); ctx.translate(0, (i - (lines.length - 1) / 2) * 58); ctx.scale(k, k); text(l, 0, 0, size, s[3] || (/\d|₽/.test(l) ? '#ffe14d' : '#ffffff'), INK, 'center', 12); ctx.restore(); });
  ctx.restore();
}

// ---------- монтаж ----------
const MB = document.createElement('canvas'); MB.width = W; MB.height = H; const MBX = MB.getContext('2d');
function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  CAM.t = t; setCam(1, W / 2, H / 2); CAP_Y = 1090; SHAKE = 0; HUD_ON = true; JFX = true;
  const wc = WHIPS.find(c => t >= c - 0.1 && t < c + 0.16);
  let dx = 0;
  if (wc !== undefined) dx = t < wc ? -smooth((t - (wc - 0.1)) / 0.1) * W * 0.45 : (1 - smooth((t - wc) / 0.16)) * W * 0.55;
  ctx.save(); ctx.translate(dx, 0); scene(t); ctx.restore();
  if (SHAKE > 0) { MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.drawImage(MB, Math.sin(t * 91) * SHAKE, Math.cos(t * 77) * SHAKE * 0.8); }
  if (wc !== undefined && Math.abs(dx) > 2) {
    MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0);
    ctx.globalAlpha = 0.28; for (let j = 1; j <= 4; j++) ctx.drawImage(MB, (dx > 0 ? 1 : -1) * j * Math.min(60, Math.abs(dx) * 0.12), 0); ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 14; i++) ctx.fillRect(0, R(i + wc) * H, W, 2 + R(i * 3) * 8);
  }
  jumpFx(t); hud(t); captions(t);
}
function frame(t, q) { render(t); return cv.toDataURL('image/jpeg', q); }

function scene(t) {
  if (t < 5.2) return sceneHook(t);
  if (t < 15) return sceneShop(t);
  if (t < 25) return sceneJump1(t);
  if (t < 38) return scenePanic(t);
  if (t < 50) return sceneCar(t);
  return sceneFinal(t);
}

// ===== 1 · ХУК 0–5.2 =====
function sceneHook(t) {
  if (t < 1.2) { // сверхобщий, кран сверху вниз
    const k = smooth(t / 1.2); setWorld(40, 360, lerp(1800, 1150, k));
    envMarket(t, { screen: t > 0.3 ? ['КАЖДЫЕ 10 СЕКУНД', 'ЦЕНЫ ×10'] : ['МЕГАЦЕНА'], red: t > 0.3 && t < 0.6 ? 0.3 : 0 });
    mM(t, 0.4, { k: 2.4, mouth: 'smirk', eyeY: -0.6, hands: [[-84, -10], [84, -10]] });
    flash(t, 0, 0.25); flash(t, 0.3, 0.12); vignette(0.45); return;
  }
  if (t < 2.4) { // рывок к ценнику шоколадки: 100 → 1 000
    const k = smooth(clamp((t - 1.2) / 0.22)), z = lerp(0.55, 1, k);
    ctx.fillStyle = '#2a3048'; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    shelves(t, -260, 1900, 560, -10, 10, 'sweet', 3, { noTags: true }); grade('#0a0c18', 0.45, 'source-over');
    rr(-50, 830, W + 100, 40, 6); ol('#e9edf3', 5);
    for (let i = 0; i < 5; i++) itemObj('choco', 90 + i * 135, 830, 560, 0);
    const s = flapStr(t, 1.75, '100 ₽', '1 000 ₽');
    elTag(t, W / 2, 640, 430, s, { label: 'ШОКОЛАДКА' });
    if (t > 1.75 && t < 2.3) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, d = (t - 1.75) * 700; sparkle(W / 2 + Math.cos(a) * d, 640 + Math.sin(a) * d * 0.6, 18, 1 - (t - 1.75) / 0.55); } }
    if (t > 1.95) plate('×10', 560, 470, 56, '#ff3b3b', '#ffffff', 0.12, 1 + pulse(t, 1.95, 0.3) * 0.5);
    ctx.restore();
    if (k < 1) speedLines(t, 1 - k);
    flash(t, 1.75, 0.12); vignette(0.5); return;
  }
  if (t < 4.6) { // Миша поворачивается к камере и говорит хук
    setWorld(260, 360, 1180);
    envMarket(t, { kind: 'sweet', screen: ['ЦЕНЫ ×10'], screenS: 0.08, screenH: 24, red: 0 });
    const turned = t > 2.62;
    mM(t, 0.1, { k: 1.15, flip: !turned, mouth: talk(t, 0.3, 4.67, 'smirk'), raise: turned ? 0.5 : 0, raiseR: 0.4, eyeX: turned ? 0.15 : 0.8, headRot: turned ? wig(t, 3, 0.05) : 0.3, lean: turned ? 0 : 0.1,
      hands: t > 3.3 ? [[-84, -10], [110, -250]] : [[-84, -10], [84, -10]], thumb: t > 3.3, bob: hop(t, 2.55, 30, 0.25) });
    vignette(0.45); CAP_Y = 1110; return;
  }
  // табло 60 и сирена старта
  ctx.fillStyle = '#1a0507'; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 3; i++) beam(W * (0.15 + i * 0.35), 0, Math.sin(t * 10 + i * 2) * 0.8, 1300, 40, 500, 'rgba(255,50,40,.9)', 0.4);
  const p = 1 + 0.15 * Math.max(0, 1 - (t - 4.6) / 0.15) + pulse(t, 5.0, 0.2) * 0.12;
  ctx.save(); ctx.translate(W / 2, 600); ctx.scale(p, p);
  rr(-260, -200, 520, 400, 50); ctx.fillStyle = '#120204'; ctx.fill(); ctx.lineWidth = 12; ctx.strokeStyle = '#ff3b3b'; ctx.stroke();
  glow(0, 0, 300, 'rgba(255,40,30,.45)');
  text('60', 0, 10, 250, '#ff4b4b', 'rgba(0,0,0,0)', 'center', 0.01);
  text('СЕКУНД', 0, 150, 40, '#ff9a8a', 'rgba(0,0,0,0)', 'center', 0.01);
  ctx.restore();
  if (t > 5.0) plate('СТАРТ!', W / 2, 920, 70, '#ffd23a', INK, -0.05, 1 + pulse(t, 5.0, 0.2) * 0.4);
  flash(t, 5.0, 0.1); vignette(0.5);
}

// ===== 2 · «ВЕСЬ МАГАЗИН СКУПЛЮ» 5.2–15 =====
const CK = 1.15; // масштаб тележки
const cxRide = t => 4.2 * (t - 5.2);
function rider(t, cx, o = {}) { // Миша на тележке
  const ym = (o.ym === undefined ? 0.2 : o.ym), xm = cx - 0.98;
  const h = loc(xm, ym, 1, cx - 0.64 * CK, 1.1 * CK + (o.cym || 0), false);
  const hands = o.hands || [[h[0] - 6, h[1] + 4], [h[0] + 16, h[1]]];
  mM(t, xm, { lean: 0.1, ...o, hands }, ym);
}
function rideCam(cx, p, gy, off = 0.2) { setWorld(p, 360 - (cx + off) * p, gy); }
function grabFx(t, cx) {
  CART.forEach((c, i) => {
    fly(t, c[0], 0.35, c[1], [cx + 0.15, 1.75], [cx + SLOT[i][0] * CK, SLOT[i][1] * CK + 0.15], P * CK * 1.1, 0.5);
    if (t > c[0] + 0.33 && t < c[0] + 0.6) { sparkle(X(cx), Y(1.0), 26, 1 - (t - c[0] - 0.33) / 0.27); text('ПИК', X(cx + 0.2), Y(1.3), 26, '#7dffb0', INK, 'center', 6); }
    popPlate(t, c[0] + 0.35, '+' + fmt(c[2]) + ' ₽', X(cx - 0.6), Y(2.05), 26);
    popPlate(t, c[0] + 0.35, 'В ТЕЛЕЖКЕ: ' + fmt(cartTotal(c[0] + 0.4)) + ' ₽', W / 2, 1230, 28, '#7dffb0', INK);
  });
}
function sceneShop(t) {
  if (t < 6.6) { // разбег, прыжок на тележку (низкий ракурс)
    const cx = cxRide(t); rideCam(cx, 290, 1210, 0.0);
    envMarket(t, { kind: 'food' });
    const jumpK = clamp((t - 5.75) / 0.3), ym = jumpK < 1 ? lerp(0, 0.2, jumpK) + Math.sin(jumpK * Math.PI) * 0.45 : 0.2;
    const onCart = t > 5.75;
    rider(t, cx, { ym, walk: onCart ? 0 : t * 20, walkAmp: onCart ? 0 : 1, mouth: onCart ? 'laugh' : 'grin', eyeBig: 1.1, lean: onCart ? 0.12 : 0.3, hairWind: 8 });
    cartObj(t, cx, { k: CK, items: cartItems(t), spin: cx / 0.08 });
    speedLines(t, 0.6); vignette(0.4); return;
  }
  if (t < 10.5) { // проезд вдоль полок, сгребает товары
    const cx = cxRide(t); rideCam(cx, 300, 1200, -0.1);
    envMarket(t, { kind: t < 8.5 ? 'food' : 'tech', kinds: t < 8.5 ? ['food'] : ['tech'] });
    const g = CART.find(c => t > c[0] - 0.25 && t < c[0] + 0.1);
    const h = loc(cx - 0.98, 0.2, 1, cx + 0.15, 1.75, false);
    const laugh = t > 8.5;
    rider(t, cx, { mouth: laugh ? talk(t, 8.5, 11.15, 'laugh', true) : (g ? 'o' : 'grin'), eyeBig: g ? 1.2 : 1, squint: laugh && t < 9.2, raise: 0.4, headRot: wig(t, 5, 0.06), hairWind: 10,
      hands: g ? [[-20, -150], h] : null, lean: g ? 0.2 : 0.1 });
    cartObj(t, cx, { k: CK, items: cartItems(t), spin: cx / 0.08 });
    grabFx(t, cx);
    speedLines(t, 0.35); vignette(0.4); CAP_Y = 1080; return;
  }
  if (t < 12) { // общий: мимо шоурума с «СУПЕРАКЦИЕЙ 1 000 ₽»
    setWorld(84, 380 + (t - 10.5) * 20, 1080);
    envMarket(t, { near: false, kind: 'tech' });
    shelves(t, GX, GY, P, -60, -4.6, 'tech', 7); shelves(t, GX, GY, P, 5.6, 60, 'tech', 9);
    showroom(t, 0.4, {});
    tagStand(t, 2.9, '1 000 ₽', { label: 'СУПЕРАКЦИЯ', k: 1.5 });
    sparkle(X(2.9) + 50, Y(2.5), 14 + 6 * Math.sin(t * 9), 0.9);
    const cx = lerp(-8, 8, (t - 10.5) / 1.5);
    rider(t, cx, { mouth: 'laugh', squint: true, headRot: 0.15, hairWind: 10 });
    cartObj(t, cx, { k: CK, items: cartItems(t), spin: cx / 0.08 });
    vignette(0.4); return;
  }
  { // боковое слежение, дрифт, танец
    const cx = 3.6 * (t - 12); rideCam(cx, 290, 1200, -0.1);
    envMarket(t, { kind: 'sweet', kinds: ['sweet', 'food'] });
    const dr = clamp((t - 13.2) / 0.8), drift = dr > 0 && dr < 1 ? Math.sin(dr * Math.PI) : 0;
    for (let i = 0; i < 2; i++) { ctx.save(); ctx.globalAlpha = 0.5 * clamp((t - 13.2) / 0.3); line([X(cx - 2.5), GY + 8 + i * 10, X(cx - 0.4), GY + 8 + i * 10 + drift * 12], 6, '#4b5163'); ctx.restore(); }
    const dance = Math.sin(t * 9);
    rider(t, cx, { mouth: (t % 0.8) < 0.4 ? 'laugh' : 'o', squint: (t % 0.8) < 0.4, headRot: dance * 0.12, lean: 0.08 + dance * 0.06, hairWind: 10, eyeY: t > 14.3 ? -1 : 0,
      hands: t > 14.3 ? null : [[-110, -250 + dance * 20], [110, -250 - dance * 20]], cym: 0, rot: -drift * 0.12 });
    cartObj(t, cx, { k: CK, items: cartItems(t), spin: cx / 0.08, tip: -drift * 0.12 });
    if (drift > 0.2) for (let i = 0; i < 6; i++) sparkle(X(cx + 0.3) + R(i + Math.floor(t * 20)) * 60, GY - R(i * 3 + Math.floor(t * 20)) * 30, 10, 0.9);
    if (t > 12.2 && t < 13.2) { const k = (t - 12.2) % 0.5; text('♪', X(cx - 0.6) + k * 60, Y(2.4) - k * 80, 40, '#ffd23a', INK, 'center', 6); }
    speedLines(t, 0.25); vignette(0.4); return;
  }
}

// ===== 3 · ПЕРВЫЙ СКАЧОК 15–25 =====
function sceneJump1(t) {
  if (t < 16) { // сверхобщий: тревога, все ценники перещёлкиваются
    setWorld(lerp(30, 34, t - 15), 360, 900);
    envMarket(t, { screen: ['ЦЕНЫ ×10!'], red: 0.6 + 0.4 * Math.sin(t * 25) });
    mM(t, -0.6, { k: 2.4, mouth: 'o', eyeBig: 1.3, raise: 1, hands: [[-120, -220], [120, -220]] });
    cartObj(t, 0.9, { k: CK * 2.0, items: cartItems(t), noScreen: true });
    flash(t, 15, 0.15, '255,60,40'); SHAKE = 4; return;
  }
  if (t < 18.5) { // ЭКП: «ПОДОЖДИТЕ! Я ЖЕ ТОЛЬКО ЧТО СМОТРЕЛ!»
    setWorld(170, 360, 1250); envMarket(t, { kind: 'food', red: 0.25 + 0.15 * Math.sin(t * 12) });
    const z = lerp(1.85, 2.15, smooth((t - 16) / 2.5));
    misha(t, 360, 640 + 270 * z, { s: z, mouth: talk(t, 16.0, 18.47, 'scream', true), jaw: 0.15, eyeBig: 1.45, raise: 1.2, hairUp: 1, sweat: true, headRot: wig(t, 30, 0.03), hands: [[-150, -300], [150, -300]] });
    SHAKE = t < 16.4 ? 10 : 4; flash(t, 16.0, 0.1); CAP_Y = 1150; return;
  }
  if (t < 20) { // пролёт вдоль ценников: «было / стало»
    ctx.fillStyle = '#2a3048'; ctx.fillRect(0, 0, W, H);
    const off = (t - 18.5) * 700;
    shelves(t, -off * 0.5 - 300, 1700, 480, -20, 40, 'food', 11, { noTags: true }); grade('#0a0c18', 0.5, 'source-over');
    rr(-50, 880, W + 100, 36, 6); ol('#e9edf3', 5);
    [['coffee', 300], ['chips', 150], ['kettle', 3000], ['phones', 5000]].forEach(([n, b], i) => {
      const x = 560 + i * 520 - off; if (x < -300 || x > W + 300) return;
      itemObj(n, x, 880, 900, 0);
      elTag(t, x, 640, 330, fmt(b * 10) + ' ₽', { label: 'БЫЛО ' + fmt(b) + ' ₽', labelCol: '#5c616c', red: true });
      plate('×10', x + 140, 520, 34, '#ff3b3b', '#ffffff', 0.15);
    });
    speedLines(t, 0.5); vignette(0.5); return;
  }
  if (t < 21.5) { // крупно: улыбка сползает, глаз дёргается
    setWorld(170, 360, 1250); envMarket(t, { kind: 'food' });
    const k = clamp((t - 20) / 1.2), side = t < 20.6 ? -1 : 1, tw = t > 20.9 && (t * 12 % 1) < 0.5;
    misha(t, 360, 1180, { s: 1.95, mouth: k < 0.35 ? 'grin' : (k < 0.7 ? 'flat' : 'wavy'), eyeX: side, raise: k * 0.6, raiseR: tw ? 0.8 : 0, lid: tw ? 0.45 : 0, sweat: k > 0.5, headRot: side * 0.06, hands: [[-84, -10], [84, -10]] });
    vignette(0.55); return;
  }
  if (t < 23) { // экран тележки крупно: 14 800 → 148 000
    ctx.fillStyle = '#2a3048'; ctx.fillRect(0, 0, W, H);
    setWorld(150, 360, 1300); envMarket(t, { kind: 'food', near: true }); grade('#0a0c18', 0.45, 'source-over');
    line([-40, 1100, 200, 760], 40, '#e3352a'); line([200, 760, 560, 760], 30, '#22252e');
    cartScreen(t, W / 2, 620, 520, { str: flapStr(t, 21.75, '14 800 ₽', '148 000 ₽', 0.5), total: 148000 });
    arm(-60, 1300, 250, 800, 2.2);
    if (t > 22.25) plate('×10', 600, 400, 48, '#ff3b3b', '#ffffff', 0.12, 1 + pulse(t, 22.25, 0.3) * 0.4);
    vignette(0.55); return;
  }
  { // средний: нервный смех, катит быстрее
    const cx = 2.0 + 2.5 * (t - 23) + 0.8 * Math.pow(t - 23, 2); setWorld(280, 360 - (cx - 0.45) * 280, 1200);
    envMarket(t, { kind: 'food' });
    const h = loc(cx - 1.05, 0, 1, cx - 0.64 * CK, 1.1 * CK, false);
    mM(t, cx - 1.05, { walk: t * 14, walkAmp: 0.9, lean: 0.22, mouth: (t * 5 % 1) < 0.5 ? 'grin' : 'wavy', sweat: true, raise: 0.7, eyeX: 0.6, hands: [[h[0] - 6, h[1] + 4], [h[0] + 16, h[1]]] });
    cartObj(t, cx, { k: CK, items: cartItems(t), spin: cx / 0.08 });
    if (t > 23.3 && t < 24.6) text('ХЕ-ХЕ…', X(cx - 1.5), Y(2.5), 30, '#ffffff', INK, 'center', 6);
    plate('В ТЕЛЕЖКЕ: 148 000 ₽', W / 2, 1230, 30, '#ff8a6a', INK, 0);
    vignette(0.4); return;
  }
}

// ===== 4 · ПАНИКА 25–38 =====
function kneelLegs(k) { return { legs: [[-70, lerp(214, 96, k)], [70, lerp(214, 96, k)]] }; }
function scenePanic(t) {
  if (t < 26.2) { // экран тележки: 148 000 → 1 480 000, НЕ ХВАТАЕТ
    setWorld(150, 360, 1300); envMarket(t, { kind: 'food', red: 0.35 }); grade('#0a0c18', 0.35, 'source-over');
    line([-40, 1100, 200, 760], 40, '#e3352a'); line([200, 760, 560, 760], 30, '#22252e');
    cartScreen(t, W / 2, 640, 540, { str: flapStr(t, 25.0, '148 000 ₽', '1 480 000 ₽', 0.5), total: t < 25.5 ? 148000 : 1480000 });
    SHAKE = t < 25.4 ? 6 : 0; vignette(0.55); return;
  }
  if (t < 27.6) { // замер, глаз дёргается, свет экрана снизу
    setWorld(170, 360, 1250); envMarket(t, { kind: 'food' }); grade('#1a0606', 0.35, 'source-over');
    const tw = (t * 9 % 1) < 0.4;
    misha(t, 360, 1180, { s: 1.95, mouth: 'flat', eyeBig: 1.15, pupil: 0.45, lid: tw ? 0.4 : 0, raise: 0.3, sweat: true, headRot: 0, noBlink: true, hands: [[-84, -10], [84, -10]] });
    glow(360, 1280, 500, 'rgba(255,40,30,.35)');
    vignette(0.6); return;
  }
  if (t < 30.3) { // «Миллион четыреста?! Всё, выкладываю!» — опрокидывает тележку
    setWorld(250, 360 - 0.55 * 250, 1200); envMarket(t, { kind: 'food' });
    const cx = 1.0, tipK = smooth(clamp((t - DUMP + 0.25) / 0.35)), shove = t > DUMP - 0.4;
    const items = t < DUMP ? cartItems(DUMP - 0.01) : [];
    mM(t, -0.3, { mouth: talk(t, 27.6, 30.49, 'scream', true), eyeBig: 1.3, raise: 1, sweat: true, lean: shove ? 0.3 : 0, walk: 0, hands: shove ? [[60, -150], [130, -150]] : [[-140, -260], [140, -260]], hairUp: 0.6 });
    cartObj(t, cx, { k: CK, items, tip: tipK * 1.25, total: 1480000 });
    CART.forEach((c, i) => { // лавина товаров
      const k = (t - DUMP) / 0.7; if (k < 0) return; const kk = clamp(k), x = cx + 0.4 + kk * (0.4 + i * 0.22), y = 0.9 + Math.sin(kk * Math.PI * 0.9) * 0.8 - kk * 0.9;
      itemObj(c[1], X(x), Y(Math.max(0, y)), P * 1.25, kk * (3 + i));
    });
    debris(t, DUMP, 12, X(cx + 1), Y(0.3), 500, ['#ffd23a', '#e94b3c', '#3fb56b', '#2f86ff'], 5, 14);
    dustCloud(t, DUMP + 0.3, X(cx + 1.5), GY, 120, 1.0);
    SHAKE = t > DUMP + 0.1 && t < DUMP + 0.5 ? 8 : 0; vignette(0.4); return;
  }
  if (t < 31.8) { // бежит, банки падают, прыгает через лужу сока
    const xm = 6 * (t - 30.3); setWorld(250, 360 - (xm + 0.3) * 250, 1200);
    envMarket(t, { kind: 'food' });
    ell(X(6.7), GY + 6, 0.5 * P, 0.06 * P); ctx.fillStyle = '#ff9a2a'; ctx.fill(); itemObj('can', X(6.3), GY + 4, P * 1.2, 1.4);
    for (let i = 0; i < 6; i++) { const t0 = 30.3 + i * 0.22, k = t - t0; if (k < 0 || k > 0.9) continue; const fx = 6 * (t0 - 30.3) + 1.0; itemObj('can', X(fx + k * 0.3), Math.min(GY, Y(1.8) + 1600 * k * k), P * 1.2, k * 8); }
    const jh = hop(t, 31.25, 0.6, 0.4);
    mM(t, xm, { walk: t * 22, walkAmp: 1.2, lean: 0.35, mouth: 'scream', eyeBig: 1.2, raise: 0.8, hairWind: 14, hands: [[-120, -60], [120, -200]] }, jh);
    speedLines(t, 0.5); vignette(0.4); return;
  }
  if (t < 33.6) { // приставка на постаменте: 500 000 ₽
    setWorld(250, 360 - 0.6 * 250, 1200); envMarket(t, { kind: 'tech', kinds: ['tech'] });
    const grab = t > 33.15;
    pedestal(t, 1.2, { empty: grab });
    elTag(t, X(1.25), Y(2.2), 1.15 * P, flapNum(5000, t) + ' ₽', { label: 'ИГРОВАЯ ПРИСТАВКА' });
    for (let i = 0; i < 6; i++) sparkle(X(1.2) + Math.cos(t * 2 + i) * 90, Y(1.4) + Math.sin(t * 3 + i) * 40, 12, 0.7);
    const xm = lerp(-1.5, -0.1, smooth(clamp((t - 31.8) / 0.4)));
    mM(t, xm, { mouth: talk(t, 31.9, 34.29, 'grin', true), eyeBig: 1.3, money: false, raise: 0.8, lean: 0.05, hands: grab ? [[60, -120], [150, -120]] : [[-84, -10], [190, -230]], walk: t < 32.2 ? t * 20 : 0, walkAmp: t < 32.2 ? 1 : 0 });
    if (grab) itemObj('console', X(xm) + 0.32 * P, Y(0.95), P * 1.2, -0.05);
    vignette(0.4); return;
  }
  if (t < 34.5) { // врезается в «поезд» тележек
    const hitT = 34.05, xm = t < hitT ? -1 + 6 * (t - 33.6) : -1 + 6 * 0.45 - (t - hitT) * 2.5;
    setWorld(250, 360 - 1.5 * 250, 1200); envMarket(t, { kind: 'food' });
    for (let i = 0; i < 6; i++) cartObj(t, 2.55 + i * 0.75 + (t > hitT ? 0.05 * Math.sin(t * 40) * (1 - (t - hitT) * 2) : 0), { k: 1.0, noScreen: true });
    const hit = t > hitT;
    mM(t, xm, { walk: hit ? 0 : t * 22, walkAmp: hit ? 0 : 1.2, lean: hit ? -0.35 : 0.3, rot: hit ? -0.2 : 0, mouth: hit ? 'o' : 'grin', eyeBig: hit ? 0.8 : 1.2, closed: hit && t < hitT + 0.2, hands: [[40, -120], [140, -120]] });
    itemObj('console', X(xm) + 0.3 * P, Y(0.95) - (hit ? hop(t, hitT, 40, 0.3) : 0), P * 1.2, hit ? -0.3 : -0.05);
    if (hit) { stars(t, X(xm), Y(2.0), 50); text('БДЫЩ!', X(xm + 1.2), Y(2.4), 46, '#ffd23a', INK, 'center', 8); }
    SHAKE = hit && t < hitT + 0.25 ? 9 : 0; flash(t, hitT, 0.1); vignette(0.4); return;
  }
  if (t < 35.4) { // касса: 500 000 → 5 000 000
    setWorld(230, 360 + 0.0 * 230, 1200); envMarket(t, { kind: 'food' });
    const red = t > 35;
    checkout(t, 0.6, { tag: flapNum(5000, t) + ' ₽', tagRed: red, cMouth: red ? 'o' : 'smile' });
    const xm = lerp(-2.4, -1.0, smooth(clamp((t - 34.5) / 0.5)));
    mM(t, xm, { mouth: red ? 'o' : 'grin', eyeBig: red ? 1.4 : 1.1, raise: red ? 1.2 : 0.3, eyeY: red ? -1 : 0, hands: [[60, -140], [170, -140]], lean: 0.1 });
    itemObj('console', X(xm) + 0.42 * P, Y(1.0), P * 1.2, 0);
    flash(t, 35, 0.12, '255,60,40'); vignette(0.45); return;
  }
  { // ЭКП: «НЕТ! ТОЛЬКО НЕ ЭТО!», падает на колени, приставка выпадает
    setWorld(150, 360, 1250); envMarket(t, { kind: 'food', red: 0.25 });
    const kn = smooth(clamp((t - 36.6) / 0.5)), s = 1.55, py = 1060 + kn * 110 * s;
    const dropK = clamp((t - 36.9) / 1.0);
    misha(t, 360, py, { s, mouth: talk(t, 35.4, 37.43, 'sad', true), jaw: 0.1, eyeBig: 1.35, raise: 1.1, brow: -0.2, sweat: true, hairUp: 0.8, headRot: wig(t, 25, 0.03), ...kneelLegs(kn),
      hands: t < 36.9 ? [[-150, -300], [150, -300]] : [[-90, -60], [90, -60]] });
    if (t < 36.9) itemObj('console', 360, py - 330 * s, 150 * s, 0);
    else itemObj('console', 360 + dropK * 60, py - 50 * s + dropK * dropK * 280, 150 * s, dropK * 0.8);
    SHAKE = t < 37.4 ? 7 : 2; vignette(0.55); CAP_Y = 1120; return;
  }
}

// ===== 5 · ПОСЛЕДНИЙ ШАНС 38–50 =====
function sceneCar(t) {
  if (t < 38.8) { // поднимает голову
    setWorld(150, 360, 1250); envMarket(t, { kind: 'food' }); grade('#000', 0.2, 'source-over');
    const k = smooth(clamp((t - 38.0) / 0.6));
    misha(t, 360, 1060 + 110 * 1.55, { s: 1.55, mouth: k > 0.6 ? 'o' : 'sad', eyeY: lerp(1, -0.8, k), eyeBig: lerp(0.9, 1.35, k), raise: k, headRot: 0, headDY: lerp(30, 0, k), ...kneelLegs(1), hands: [[-90, -60], [90, -60]] });
    if (k > 0.6) { sparkle(330, 1230 - 420, 16, 1); sparkle(395, 1230 - 420, 16, 1); }
    beam(360, 0, 0, 1300, 60, 500, 'rgba(255,240,200,.9)', 0.25 * k);
    vignette(0.6); return;
  }
  if (t < 40) { // шоурум: спорткар, ровно миллион
    setWorld(zP(t, 38.8, 40, 95, 108), 360 - 0.6 * zP(t, 38.8, 40, 95, 108), 1120);
    envMarket(t, { near: false, kind: 'tech', people: false }); grade('#0a0c18', 0.3, 'source-over');
    shelves(t, GX, GY, P, -60, -4.4, 'tech', 7); shelves(t, GX, GY, P, 4.6, 60, 'tech', 9);
    showroom(t, 0, {});
    tagStand(t, 2.85, flapNum(1000, t) + ' ₽', { label: 'СУПЕРАКЦИЯ', k: 1.4 });
    for (let i = 0; i < 8; i++) sparkle(X(0) + Math.cos(i * 0.8 + t) * 2.4 * P, Y(1.2) + Math.sin(i * 1.3 + t * 2) * 0.6 * P, 14, 0.8);
    vignette(0.45); return;
  }
  if (t < 42) { // облёт, Миша скользит на коленях к терминалу
    const k = (t - 40) / 2; setWorld(170, 360 - lerp(-1.2, 2.6, smooth(k)) * 170, 1150);
    envMarket(t, { near: false, kind: 'tech', people: false }); grade('#0a0c18', 0.3, 'source-over');
    showroom(t, 0, { flip: t > 41.0, spin: t * 2 });
    terminal(t, 3.2, 1.1, 'КАРТУ', {});
    tagStand(t, 4.3, flapNum(1000, t) + ' ₽', { label: 'СУПЕРАКЦИЯ', k: 1.0 });
    if (t > 41.0) { const sk = smooth(clamp((t - 41.0) / 0.9)), xm = lerp(-1, 2.7, sk);
      mM(t, xm, { mouth: talk(t, 38.3, 41.98, 'grin', true), eyeBig: 1.3, raise: 1, hairWind: 14, lean: 0.25, ...kneelLegs(1), hands: [[-100, -120], [200, -180]], prop: 'card' }, -0.38);
      if (sk < 1) for (let i = 0; i < 4; i++) sparkle(X(xm - 0.3) - R(i + Math.floor(t * 30)) * 50, GY - 4, 10, 0.9); }
    flash(t, 41.0, 0.08); vignette(0.45); return;
  }
  if (t < 45) { // сплит: таймер / рука с картой
    HUD_ON = true;
    ctx.fillStyle = '#120a10'; ctx.fillRect(0, 0, W, H);
    // верх: лицо крупно + большая цифра
    ctx.save(); ctx.beginPath(); ctx.rect(0, 250, W, 470); ctx.clip();
    ctx.fillStyle = vgrad(250, 720, [[0, '#2a1d38'], [1, '#4a2030']]); ctx.fillRect(0, 250, W, 470);
    misha(t, 470, 1080, { s: 1.5, mouth: 'flat', eyeX: 0.9, eyeY: 0.7, raise: 0.6, sweat: true, noBlink: true, headRot: wig(t, 40, 0.015) });
    const n = t < 43.22 ? 3 : (t < 44.34 ? 2 : 1), t0 = [42.1, 43.22, 44.34][3 - n];
    bigNum(String(n), 170, 480, 260, pulse(t, t0, 0.3), '#ff5a4a', 300);
    ctx.restore();
    // низ: рука с картой у терминала
    ctx.save(); ctx.beginPath(); ctx.rect(0, 730, W, 550); ctx.clip();
    ctx.fillStyle = vgrad(730, 1280, [[0, '#1d2236'], [1, '#2a3048']]); ctx.fillRect(0, 730, W, 550);
    setWorld(900, 520, 1700); terminal(t, 0, 0.62, 'КАРТУ', { k: 1 });
    const k = smooth(clamp((t - 42) / 3)), tr = Math.sin(t * 45) * 4, hx = lerp(150, 330, k) + tr, hy = 1000 + tr * 0.6;
    arm(-80, 1250, hx - 30, hy + 20, 2.2);
    ctx.save(); ctx.translate(hx + 40, hy - 40); ctx.rotate(-0.35 + tr * 0.01); rr(-75, -48, 150, 96, 12); ol('#1f2b4a', 6); rr(-55, -20, 34, 26, 4); ctx.fillStyle = '#ffd23a'; ctx.fill(); ctx.restore();
    ell(hx, hy, 34, 34); ol(MS.skin, 6);
    ctx.restore();
    line([0, 725, W, 725], 10, '#ffd23a');
    vignette(0.45); CAP_Y = 1180; return;
  }
  if (t < 46.6) { // 1 000 000 → 10 000 000, ОТКАЗ, тишина
    ctx.fillStyle = '#100a12'; ctx.fillRect(0, 0, W, H);
    setWorld(120, 360, 1250); envMarket(t, { near: false, people: false, signs: false }); grade('#000', 0.55, 'source-over');
    const red = t > 45.0;
    elTag(t, W / 2, 560, 560, flapNum(1000, t) + ' ₽', { label: 'СУПЕРАКЦИЯ', red });
    setWorld(380, 560, 1500); terminal(t, 0, 0.75, t > 45.3 ? 'ОТКАЗ' : 'КАРТУ', { k: 1 });
    if (t > 45.3) { glow(560, 1260, 200, 'rgba(255,40,30,.5)'); plate('ОТКАЗ', 560, 1000, 48, '#e3352a', '#ffffff', -0.05, 1 + pulse(t, 45.3, 0.25) * 0.5); }
    flash(t, 45.0, 0.12, '255,60,40'); SHAKE = t < 45.4 ? 6 : 0; vignette(0.6); return;
  }
  if (t < 48.5) { // медленный поворот головы: «…Ну конечно.»
    setWorld(150, 360, 1250); envMarket(t, { near: false, kind: 'tech', people: false }); grade('#000', 0.35, 'source-over');
    showroom(t, -1.5, { beams: false });
    const k = smooth(clamp((t - 46.0) / 0.9));
    misha(t, 360, 1080 + 110 * 1.6, { s: 1.6, mouth: talk(t, 46.6, 47.62, 'flat'), lid: 0.55, eyeX: lerp(-1, 0, k), headRot: lerp(-0.35, 0, k), raise: 0, brow: 0.3, ...kneelLegs(1), hands: [[-90, -60], [90, -60]] });
    if (t > 47.0) { ctx.save(); ctx.globalAlpha = 0.8; text('*сверчок*', 540, 430, 34, '#ffffff', INK, 'center', 5); ctx.restore(); }
    vignette(0.65); return;
  }
  { // общий: пустой проход, берёт шоколадку за миллион
    setWorld(220, 360 - 0.6 * 220, 1200); envMarket(t, { kind: 'sweet', kinds: ['sweet'], people: false }); grade('#0a0c18', 0.25, 'source-over');
    const xm = lerp(-1.4, 0.25, smooth(clamp((t - 48.5) / 1.0))), take = t > 49.45;
    elTag(t, X(1.35), Y(1.95), 0.95 * P, flapNum(100, t) + ' ₽', { label: 'ШОКОЛАДКА' });
    if (!take) itemObj('choco', X(0.95), Y(1.32), P * 1.3, 0);
    mM(t, xm, { walk: t < 49.5 ? t * 7 : 0, walkAmp: t < 49.5 ? 0.5 : 0, mouth: 'sad', eyeY: 0.5, headDY: 12, headRot: -0.08, lean: -0.05, hands: take ? [[-60, 10], [120, -170]] : [[-60, 20], [60, 20]] });
    if (take) itemObj('choco', X(xm) + 0.42 * P, Y(1.4), P * 1.3, -0.2);
    vignette(0.45); return;
  }
}

// ===== 6 · ФИНАЛ 50–65.6 =====
function sceneFinal(t) {
  if (t < 51.6) { // касса: «Миллион рублей.»
    setWorld(220, 360 - 0.15 * 220, 1200); envMarket(t, { kind: 'food' });
    checkout(t, 0.6, { tag: flapNum(100, t) + ' ₽', cMouth: talk(t, 50.2, 51.14, 'smile') });
    const cx = lerp(-0.5, 0.55, smooth(clamp((t - 50) / 0.8)));
    itemObj('choco', X(cx), Y(0.92), P * 1.3, 0);
    if (t > 50.8 && t < 51.1) { glow(X(0.7), Y(0.95), 60, 'rgba(255,40,40,.7)'); text('ПИК', X(0.7), Y(1.3), 28, '#7dffb0', INK, 'center', 6); }
    mM(t, -1.05, { mouth: 'flat', eyeX: 0.8, raise: 0.4, hands: [[-60, 20], [60, 20]] });
    vignette(0.4); return;
  }
  if (t < 55) { // медленно достаёт кошелёк
    setWorld(160, 360, 1250); envMarket(t, { kind: 'food' });
    const pull = clamp((t - 51.8) / 2.8), stuck = Math.sin(t * 16) * (pull < 0.85 ? 1 : 0);
    const out = smooth(clamp((pull - 0.8) / 0.2));
    misha(t, 360, 1160, { s: 1.85, mouth: talk(t, 51.6, 54.48, 'wavy'), eyeX: t < 52.8 ? 0.9 : 0, eyeY: t < 52.8 ? 0.6 : 0, raise: 0.5, sweat: true, headRot: t < 52.8 ? 0.12 : 0, hands: [[-84, -10], [lerp(40, 150, out) + stuck * 6, lerp(-70, -40, out)]] });
    if (out > 0) itemObj('wallet', 360 + lerp(40, 150, out) * 1.85, 1160 + lerp(-70, -40, out) * 1.85 + 30, 900, -0.2);
    if (t > 54.2) text('ТИК', 600, 520, 30, '#ff7a5a', INK, 'center', 6);
    vignette(0.5); return;
  }
  if (t < 57) { // ценник над кассой: 1 000 000 → 10 000 000; кладёт шоколадку обратно
    setWorld(220, 360 - 0.15 * 220, 1200); envMarket(t, { kind: 'food' }); grade('#000', clamp((t - 55.4) * 0.4) * 0.35, 'source-over');
    const red = t > 55;
    checkout(t, 0.6, { tag: flapNum(100, t) + ' ₽', tagRed: red, cMouth: red ? 'flat' : 'smile', cEye: -0.5 });
    const back = smooth(clamp((t - 55.6) / 1.2));
    mM(t, -1.05, { mouth: 'sad', eyeY: 0.6, headDY: 12, raise: 0.3, brow: -0.3, hands: [[-60, 20], [lerp(80, 170, back), lerp(-60, -100, back)]] });
    itemObj('choco', X(-1.05) + lerp(0.25, 0.5, back) * P, lerp(Y(1.1), Y(0.92), back), P * 1.3, 0);
    flash(t, 55, 0.12, '255,60,40'); vignette(0.45); return;
  }
  if (t < 57.8) { // наезд: глаз дёргается
    setWorld(170, 360, 1250); envMarket(t, { kind: 'food' }); grade('#000', 0.25, 'source-over');
    const z = lerp(2.0, 2.7, smooth((t - 57) / 0.35)), tw = (t * 10 % 1) < 0.5;
    misha(t, 360, 640 + 270 * z, { s: z, mouth: 'flat', lid: tw ? 0.5 : 0.1, raiseR: tw ? 0.9 : 0, brow: 0.2, noBlink: true });
    vignette(0.6); CAP_Y = 1150; return;
  }
  if (t < 62.4) { // отъезд: Миша один в огромном зале с полным кошельком
    const p = zP(t, 57.8, 62.2, 170, 22); setWorld(p, 360, lerp(1250, 900, smooth(clamp((t - 57.8) / 4.4))));
    envMarket(t, { kind: 'sweet', kinds: ['food', 'sweet', 'tech'], people: false, screen: P < 70 ? ['ИГРА ОКОНЧЕНА?'] : null }); grade('#0a0c18', 0.2, 'source-over');
    const s = mM(t, 0, { k: lerp(1, 2.2, smooth(clamp((t - 58.5) / 3.5))), mouth: 'sad', eyeY: 0.5, headDY: 10, hands: [[-60, 20], [100, -60]] });
    itemObj('wallet', X(0) + 100 * s * lerp(1, 2.2, smooth(clamp((t - 58.5) / 3.5))) * 0.95, Y(0) - 226 * s * lerp(1, 2.2, smooth(clamp((t - 58.5) / 3.5))) + 10, P * 1.3 * lerp(1, 2.2, smooth(clamp((t - 58.5) / 3.5))), 0);
    beam(X(0), 0, 0, Y(0), 40, 2 * P + 80, 'rgba(255,240,200,.9)', 0.45); ell(X(0), Y(0), P + 50, 0.3 * P + 14); ctx.fillStyle = 'rgba(255,240,200,.25)'; ctx.fill();
    vignette(0.55); return;
  }
  { // финал: «А ТЫ БЫ УСПЕЛ?»
    setWorld(24, 360, 960); const end = t > 65;
    envMarket(t, { kind: 'food', people: false, screen: end ? ['ИГРА ОКОНЧЕНА'] : ['А ТЫ БЫ УСПЕЛ?'], red: end ? 0.3 : 0 });
    mM(t, 0, { k: 2.6, mouth: 'sad', eyeY: -0.6, hands: [[-60, 20], [60, 20]] });
    const k = clamp((t - 62.4) / 0.3);
    ctx.save(); ctx.globalAlpha = k; bigNum('А ТЫ БЫ', W / 2, 520, 96, pulse(t, 62.4, 0.3), '#ffffff', 640, -0.03); bigNum('УСПЕЛ?', W / 2, 640, 128, pulse(t, 62.6, 0.3), '#ffe14d', 640, -0.03); ctx.restore();
    if (t > 63.3) plate('ПИШИ В КОММЕНТАРИЯХ', W / 2, 800, 30, '#ffffff', INK, 0.02, 1 + pulse(t, 63.3, 0.3) * 0.3);
    flash(t, 65.0, 0.2); vignette(0.45); return;
  }
}
