// «Моя тень начала жить собственной жизнью» — 79.5 с, 9:16. render(t) — кадр в момент t.
const TOTAL = 79.5;
const VO = [['01', 5.0], ['02', 8.3], ['03', 11.8], ['04', 13.2], ['05', 17.7], ['06', 18.8], ['07', 22.9], ['08', 24.6], ['09', 27.7], ['10', 30.6],
  ['11', 39.4], ['12', 44.8], ['13', 46.3], ['14', 49.3], ['15', 56.4], ['16', 58.0], ['17', 62.8], ['18', 65.8], ['19', 69.8], ['20', 74.5]];
const TC = '#dcc8ff', UC = '#c4e6ff';
const SUBS = [
  [5.0, 6.6, 'Я же… не двигался.'],
  [8.3, 9.2, 'Не ори.', TC], [9.24, 11.65, 'Соседи решат, что ты опять поёшь.', TC],
  [11.8, 12.25, 'Ты…'], [12.29, 13.1, 'ГОВОРИШЬ?!'],
  [13.2, 15.5, 'Двадцать лет молчал.', TC], [15.55, 17.45, 'Решил — хватит.', TC],
  [17.7, 18.6, 'Подними руку!'], [18.8, 20.0, 'Не хочу.', TC],
  [22.9, 24.45, 'Это вообще-то МОЯ тень!'], [24.6, 27.1, 'А стена — общая.', TC],
  [28.5, 30.3, 'Опять не получился.', TC],
  [30.6, 31.8, 'Знаешь что?', TC], [31.85, 32.9, 'Я выхожу.', TC],
  [39.4, 40.2, 'Ох…', TC], [40.25, 42.35, 'Двадцать лет в двэ-дэ.', TC], [42.4, 44.1, 'Спина затекла.', TC],
  [44.8, 46.1, 'Это мой жилет!'], [46.3, 47.2, 'Был твой.', TC], [47.25, 48.7, 'Теперь — наш.', TC],
  [49.3, 51.0, 'Двадцать лет работы.', TC], [51.02, 52.15, 'Без выходных.', TC], [52.17, 54.4, 'Ночные смены под фонарями.', TC], [54.44, 56.3, 'Я требую зарплату.', TC],
  [56.4, 57.9, 'И чем тебе платить?!'],
  [58.0, 59.25, 'Светом.', TC], [59.29, 60.84, 'Лампа получше…', TC], [60.86, 62.5, 'и отпуск в полдень.', TC],
  [62.8, 63.38, 'Всё.'], [63.4, 64.6, 'Свет выключен!'],
  [65.8, 66.6, '…Эй.', TC], [66.61, 68.1, 'Включи обратно.', TC], [68.12, 69.2, 'Я так не умею.', TC],
  [69.8, 70.75, 'Добрый вечер.', UC], [70.78, 71.95, 'Профсоюз теней.', UC], [71.98, 74.35, 'Поступила жалоба о невыплате зарплаты.', UC],
  [74.5, 75.7, 'Я же говорил.', TC], [75.72, 77.0, 'Наши пришли.', TC],
];
const WHIPS = [7.0, 30.4, 44.3, 62.7];
let CAP_Y = 1110;

// ---------- помощники ----------
const hop = (t, t0, h = 40, d = 0.4) => (t > t0 && t < t0 + d) ? Math.sin((t - t0) / d * Math.PI) * h : 0;
const wig = (t, f = 3, a = 1, ph = 0) => Math.sin(t * f + ph) * a;
function flash(t, t0, d = 0.18, col = '255,255,255') { if (t > t0 && t < t0 + d) { ctx.fillStyle = `rgba(${col},${1 - (t - t0) / d})`; ctx.fillRect(0, 0, W, H); } }
const spk = (t, a, b) => (t < a || t > b) ? 0 : clamp(Math.abs(Math.sin(t * 13.5)) * (0.55 + 0.45 * Math.sin(t * 5.3 + 1)) * 1.2) * clamp((t - a) / 0.05) * clamp((b - t) / 0.08);
const NOVEST = { vest: MS0.hood, vestD: MS0.hood };
function mi(t, x, yf, s, p = {}) { misha(t, x, yf - 226 * s, { ...p, s }); }
function handW(x, yf, s, h, flip) { return [x + h[0] * s * (flip ? -1 : 1), yf - 226 * s + h[1] * s]; }
function dancePose(t, amp = 1, f = 1) {
  const ph = t * Math.PI * 2 * f, a = Math.sin(ph), b = Math.cos(ph);
  return { hands: [[-92 - 30 * a * amp, -40 - 120 * Math.max(0, a) * amp], [92 + 30 * b * amp, -40 - 120 * Math.max(0, -a) * amp]],
    legs: [[-34 - 20 * a * amp, 214 - 28 * Math.max(0, a) * amp], [34 - 20 * a * amp, 214 - 28 * Math.max(0, -a) * amp]],
    lean: 0.12 * a * amp, bob: Math.abs(a) * 14 * amp, headRot: 0.1 * b * amp };
}
const lampAt = t => {
  if (t >= 33.0 && t < 33.7) return R(Math.floor(t * 22)) > 0.45 ? 1 : 0.15;
  if (t >= 64.62) return 0;
  return 1;
};
function lampSwing(t) { return t > 8.0 && t < 13 ? 0.11 * Math.exp(-(t - 8.0) * 1.2) * Math.sin((t - 8.0) * 7) : 0; }

// ---------- общий кадр комнаты ----------
function roomBack(t, o = {}) { drawRoom(t, o); }
function roomFloor(t, o = {}) { drawFloor(t, o); }

// ---------- 1 · 0–7: глаза на стене, танец с какао ----------
const MX1 = 300, SX1 = 505;
function scene1(t) {
  if (t < 2.4) camK(t, [[0, 2.5, 612, 520], [2.4, 2.25, 600, 540]]);
  else camK(t, [[2.4, 1.6, 520, 640], [3.1, 1.12, 400, 720], [7, 1.18, 410, 720]]);
  const lag = 0.32, dancing = t < 4.3, sdance = t < 4.3 + lag + 0.4;
  const dp = dancePose(t, 0.9), dps = dancePose(t - lag, 0.95);
  layer(1, () => {
    roomBack(t, { lamp: 1, ficusDance: dancing ? 0.4 : 0 });
    const sp = sdance ? dps : { hands: [[-84, -10], [84, -40]] };
    if (t < 2.4) { sp.headRot = lerp(-0.35, 0, seg(t, 0.5, 1.3)); sp.hands = [[-84, -10], [84, -40]]; sp.legs = undefined; sp.lean = 0; sp.bob = 0; }
    const eo = t < 2.4 ? (t < 0.95 ? 0 : t < 2.05 ? seg(t, 0.95, 1.15) : 1 - seg(t, 2.05, 2.3)) : 0;
    wallTem(t, SX1, 1.0, { ...sp, hands: [sp.hands[0], [sp.hands[1][0], sp.hands[1][1]]], prop: 'cup' }, { eyes: { open: eo, smile: t > 1.4 && t < 2.2 ? 0.6 : 0, noBlink: true } });
    drawLamp(t, { lamp: 1 }); drawFicus(t, -90, 1090, 0.9);
    roomFloor(t);
    shadow(MX1, 1132, 70, 0.35);
    const mp = dancing ? { ...dp, hands: [dp.hands[0], [84, -80 - 30 * Math.abs(Math.sin(t * Math.PI * 2))]] } : { hands: [[-84, -10], [84, -60]] };
    const look = seg(t, 4.5, 4.9);
    mi(t, MX1, 1130, 0.8, { ...mp, prop: 'cup', mouth: dancing ? 'grin' : talk(t, 5.0, 6.6, 'wavy'), eyeX: look * 10, lid: look * 0.35, brow: look * -0.4, headDX: look * 6 });
  });
  drawTitle(t);
}
function drawTitle(t) {
  const a = clamp(Math.min((t - 0.25) / 0.3, (3.0 - t) / 0.35)); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; const pop = 1 + 0.15 * (1 - seg(t, 0.25, 0.6));
  ctx.translate(W / 2, 190); ctx.scale(pop, pop);
  glow(0, 30, 330, 'rgba(150,110,255,.45)');
  ctx.font = `900 58px ${FONT}`; const fk = Math.min(1, 620 / ctx.measureText('ЖИТЬ СВОЕЙ ЖИЗНЬЮ').width); ctx.scale(fk, fk);
  text('МОЯ ТЕНЬ НАЧАЛА', 0, 0, 58, '#ffffff', '#2a1a4a', 'center', 14);
  text('ЖИТЬ СВОЕЙ ЖИЗНЬЮ', 0, 70, 58, '#ffd27a', '#2a1a4a', 'center', 14);
  ctx.restore();
}

// ---------- 2 · 7–17.5: нос к носу ----------
function scene2(t) {
  camK(t, [[7, 1.62, 470, 600], [8.0, 1.62, 470, 600], [8.4, 1.5, 450, 620], [17.5, 1.78, 455, 610]]);
  const sw = lampSwing(t), lean = t < 7.9 ? seg(t, 7.0, 7.7) * 0.14 : 0;
  const jump = t > 7.9, jb = seg(t, 7.9, 8.25);
  const mx = lerp(400, 350, jb), myf = 1040;
  layer(1, () => {
    roomBack(t, { lamp: 1, swing: sw });
    // тень наклоняется к Мише и разглядывает его
    const sp = { flip: true, lean: t < 7.9 ? 0.18 + lean : lerp(0.18, 0.02, seg(t, 8.0, 8.6)), hands: [[-84, -10], [84, -10]] };
    if (t > 8.6) sp.hands = [[40, -110], [-40, -100]];
    if (t > 13.2 && t < 15.4) { const k = seg(t, 13.2, 13.8) * (1 - seg(t, 15.0, 15.4)); sp.hands = [[lerp(40, -70, k), lerp(-110, -360, k)], [lerp(-40, 70, k), lerp(-100, -360, k)]]; sp.lean = -0.05 * k; }
    if (t > 15.4) sp.hands = [[-70, -40], [70, -40]];
    const eo = t < 7.9 ? 0 : seg(t, 7.9, 8.05) * (t > 8.6 && t < 11.7 ? 0.7 : 1);
    wallTem(t, 540, 0.95, sp, { shear: -0.12 + sw * 1.4, eyes: { open: eo, big: t < 8.4 ? 1.25 : 1, talk: spk(t, 8.3, 11.6) + spk(t, 13.2, 17.4), lookX: -4, smile: t > 15.6 ? 0.5 : 0 } });
    drawLamp(t, { lamp: 1, swing: sw });
    roomFloor(t);
    shadow(mx, myf + 2, 70, 0.35);
    const scared = t > 7.9;
    mi(t, mx, myf - hop(t, 7.9, 60, 0.4), 0.9, {
      lean: scared ? -0.08 : lean, eyeX: 9, lid: t < 7.9 ? 0.45 : 0, eyeBig: scared ? (t > 11.8 && t < 13.2 ? 1.45 : 1.25) : 1,
      hairUp: t > 7.9 && t < 8.6 ? 1 : (t > 12.2 && t < 13.2 ? 1 : 0),
      mouth: t > 7.9 && t < 8.3 ? 'scream' : t > 11.8 ? talk(t, 11.8, 13.1, 'o', true) : (scared ? 'o' : 'wavy'),
      hands: t > 7.9 && t < 8.6 ? [[-120, -260], [120, -260]] : [[-84, -10], [84, -40]], prop: 'cup', sweat: scared,
    });
  });
  flash(t, 7.9, 0.12, '255,220,150');
}

// ---------- 3 · 17.5–30.4: непослушная тень, танец, селфи ----------
const MX3 = 300, SX3 = 505;
function scene3(t) {
  camK(t, [[17.5, 1.2, 420, 700], [20, 1.14, 420, 720], [26, 1.18, 400, 700], [30.4, 1.25, 390, 690]]);
  const sdance = t > 20.6 && t < 22.75, mdance = t > 20.6 && t < 22.35;
  layer(1, () => {
    roomBack(t, { lamp: 1, ficusDance: sdance ? 1 : 0 });
    let sp = { hands: [[40, -110], [-40, -100]], headRot: t > 18.8 && t < 20.2 ? -0.22 : 0 };
    let sx = SX3;
    if (sdance) { const d = dancePose(t, 1.5, 1.6); sp = { ...d, flip: Math.floor((t - 20.6) / 0.55) % 2 === 1 }; sx += Math.sin((t - 20.6) * 3) * 40; }
    if (t > 24.6 && t < 27.1) { const k = seg(t, 24.6, 25.1); sp = { hands: [[-84, -10], [lerp(-40, 190, k), lerp(-100, -180, k)]], lean: 0.06 * k }; }
    if (t > 26.4) sp = { hands: [[-84, -10], [84, -10]] };
    const ey = { open: 1, talk: spk(t, 18.8, 19.95) + spk(t, 24.6, 27.1), smile: (t > 19.9 && t < 22.9) || (t > 25.0 && t < 27.2) ? 0.6 : 0, smirk: true, lookX: -4 };
    if (t > 26.4 && t < 27.6) ey.open = 0.25; // прячется от камеры: щурится
    wallTem(t, sx, 1.0, sp, { eyes: ey });
    drawLamp(t, { lamp: 1 }); drawFicus(t, -90, 1090, 0.9);
    roomFloor(t);
    const jy = hop(t, 20.0, 90, 0.45);
    shadow(MX3, 1132, 70 - jy * 0.3, 0.35);
    let mp = { hands: [[-84, -10], [84, -10]] };
    if (t < 19.9) { const k = seg(t, 17.6, 17.9); mp.hands = [[-84, -10], [lerp(84, 70, k), lerp(-10, -350, k)]]; }
    if (mdance) mp = dancePose(t, 0.55, 1.1);
    if (t > 22.35 && t < 26.3) mp = { hands: [[-100, -80], [lerp(84, 170, seg(t, 22.9, 23.1)), lerp(-10, -200, seg(t, 22.9, 23.1))]] };
    if (t > 26.3) { const k = seg(t, 26.3, 26.7); mp = { hands: [[-84, -10], [lerp(84, 150, k), lerp(-10, -330, k)]], prop: 'phone' }; }
    const angry = t > 22.35 && t < 26.3;
    mi(t, MX3, 1130 - jy, 0.8, { ...mp, eyeX: t > 18.0 ? 9 : 4, brow: angry ? -1 : 0,
      mouth: t > 26.6 ? 'grin' : (talk(t, 17.7, 18.6, angry ? 'sad' : 'wavy', true) !== 'wavy' && t < 18.7 ? talk(t, 17.7, 18.6, 'wavy', true) : talk(t, 22.9, 24.45, mdance ? 'grin' : (angry ? 'sad' : 'wavy'), true)),
      hairUp: jy > 10 ? 0.8 : 0, thumb: t > 26.6 });
  });
  flash(t, 27.3, 0.25);
  if (t > 27.4 && t < 30.4) selfieInsert(t);
}
function selfieInsert(t) {
  const k = seg(t, 27.4, 27.65), out = seg(t, 30.05, 30.35), sc = (0.6 + 0.4 * k) * (1 - out * 0.3);
  ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.5 * k * (1 - out)})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 1 - out; ctx.translate(W / 2, 600); ctx.scale(sc, sc); ctx.rotate(-0.04);
  rr(-190, -340, 380, 680, 44); ol('#1b1b22', 8);
  ctx.save(); rr(-170, -310, 340, 620, 30); ctx.clip();
  ctx.fillStyle = vgrad(-310, 310, [[0, '#ead9bd'], [1, '#d8c19c']]); ctx.fillRect(-170, -310, 340, 620);
  glow(-120, -200, 260, 'rgba(255,240,200,.7)');
  // размытое пятно вместо тени: «опять не получился»
  ctx.save(); ctx.filter = 'blur(14px)'; ell(90, 20, 70, 170, 0.2); ctx.fillStyle = 'rgba(42,34,51,.8)'; ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(92, -70); ctx.globalAlpha = 0.9; [-1, 1].forEach(q => { ctx.beginPath(); ctx.arc(q * 16, 0, 9, Math.PI + 0.3, -0.3); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd27a'; ctx.stroke(); }); ctx.restore();
  ctx.save(); ctx.translate(-50, 60); ctx.scale(0.95, 0.95); misha(t, 0, 230, { s: 1, mouth: 'grin', eyeX: 0, hands: [[-84, -10], [60, -300]], thumb: true, noBlink: true }); ctx.restore();
  ctx.restore();
  ell(0, -322, 8, 8); ctx.fillStyle = '#333'; ctx.fill();
  ctx.restore();
}

// ---------- 4 · 30.4–44.3: выход из стены ----------
const MX4 = 290, SX4 = 510;
function scene4(t) {
  camK(t, [[30.4, 1.3, 430, 680], [33.0, 1.22, 430, 690], [35.5, 1.12, 440, 720], [39.4, 1.08, 520, 720], [41.5, 1.08, 560, 720], [44.3, 1.12, 560, 720]], t > 33.6 && t < 35.2 ? 3 : 0);
  const lp = lampAt(t), rip = t > 33.6 && t < 35.4 ? seg(t, 33.6, 34.4) * 9 : 0;
  const peel = seg(t, 35.0, 36.6), inf = seg(t, 36.6, 37.5), land = seg(t, 37.5, 38.8);
  const markFn = () => withPal(TEM_PAL, () => { ctx.save(); ctx.translate(SX4, WALLY + 4); ctx.transform(1, 0, -0.12, 1, 0, 0); ctx.translate(-SX4, -WALLY - 4); misha(t, SX4, WALLY + 4 - 226, { ...temParams(t, { hands: [[-84, -10], [84, -10]] }), s: 1 }); ctx.restore(); });
  layer(1, () => {
    roomBack(t, { lamp: lp, mark: t > 35.0 ? seg(t, 35.0, 36.0) : 0, markFn });
    // плоская тень: щёлкает шеей, рябит, отслаивается
    const fa = 1 - inf;
    if (fa > 0) {
      const sp = { hands: t < 33.0 ? [[40, -110], [-40, -100]] : [[-84, -10], [84, -10]], headRot: t > 31.85 && t < 32.6 ? Math.sin((t - 31.85) * 18) * 0.12 : 0 };
      const base = lerp(WALLY, 1112, peel), s = lerp(1.0, 0.82, peel), shear = lerp(-0.12, 0, peel);
      wallTem(t, SX4, s, sp, { a: 0.86 * fa * (0.25 + 0.75 * lp), base, shear, ripple: rip * (1 - peel), sy: 1 - Math.sin(peel * Math.PI) * 0.12,
        eyes: { open: 1, talk: spk(t, 30.6, 32.8), smile: t < 33 ? 0.5 : 0, big: t > 33.6 ? 1.15 : 1 } });
    }
    droplets(t, 35.0, SX4, 1000, 220, 420);
    drawLamp(t, { lamp: lp }); drawFicus(t, -90, 1090, 0.9);
    roomFloor(t);
    drawSofa(t);
    drawTable(t, SOFAX - 20, 1235, { noMug: true });
    // объёмный Тёмыч
    if (inf > 0) {
      const bounce = 1 + Math.sin(inf * Math.PI) * 0.1, hov = t < 38.8 ? lerp(60, 0, land) + Math.sin(t * 3) * 8 * (1 - land) : 0;
      const sq = t > 38.8 && t < 39.1 ? 1 - Math.sin((t - 38.8) / 0.3 * Math.PI) * 0.06 : 1;
      let tp = { hands: [[-84, -10], [84, -10]] };
      if (t > 39.4 && t < 41.0) { tp = { hands: [[-58, -40], [58, -40]], lean: -0.22 * seg(t, 39.4, 39.9) }; }
      if (t > 41.0) { const w = Math.sin((t - 41.0) * 4) * (1 - seg(t, 43.4, 44.0)); tp = { hands: [[-110, -230], [110, -230]], lean: w * 0.14, headRot: -w * 0.1 }; }
      if (hov > 1) glow(SX4, 1130, 140, 'rgba(140,110,220,.35)', 1 - land);
      tem3(t, SX4, 1130 - hov, 0.82 * bounce, { ...tp, squashY: sq }, { a: inf, eyes: { open: 1, talk: spk(t, 39.4, 44.0), smile: t > 42.4 ? 0.4 : 0, lookX: t > 41 ? 6 : 0 } });
      if (inf < 1) glow(SX4, 900, 330 * inf, 'rgba(170,140,255,.6)', 1 - inf);
      if (t > 38.8 && t < 39.6) dustCloud(t, 38.8, SX4, 1132, 60, 0.8, '200,190,220');
      if (t > 40.0 && t < 40.8) { stars2(t, SX4 - 10, 860); }
    }
    // Миша: пятится, удирает за диван и выглядывает
    let mx = MX4, myf = 1130, mp = { hands: [[-84, -10], [84, -10]], prop: 'phone' }, crouch = 0, walk = 0;
    if (t > 33.6) { mx = lerp(MX4, 230, seg(t, 33.6, 35.0)); mp.hands = [[-110, -200], [110, -200]]; mp.prop = undefined; }
    if (t > 38.9) { const k = seg(t, 38.9, 40.2); mx = lerp(230, 790, k); myf = 1130 + Math.sin(k * Math.PI) * 90; walk = t * 22; crouch = seg(t, 40.0, 40.4) * 0.6; }
    const behind = t > 40.1;
    const drawM = () => {
      if (!behind) shadow(mx, myf + 2, 70, 0.35 * (t < 35 ? 1 : 0)); // после выхода тени у Миши тени нет
      mi(t, mx, myf + crouch * 230, 0.8, { ...mp, walk, walkAmp: walk ? 1 : 0, eyeBig: t > 33.6 ? 1.35 : 1, sweat: t > 33.6, eyeX: t > 40 ? -9 : 8,
        mouth: t > 33.6 && t < 39.0 ? 'scream' : (t > 39 ? 'o' : 'wavy'), hairUp: t > 35.0 && t < 39 ? 1 : 0, lean: walk ? 0.15 : 0, flip: false });
    };
    if (behind) { ctx.save(); ctx.beginPath(); ctx.rect(-900, -600, 2600, 1525); ctx.clip(); drawM(); ctx.restore(); drawSofa(t); drawTable(t, SOFAX - 20, 1235, { noMug: true }); }
    else drawM();
  });
  if (lp < 1) { ctx.fillStyle = `rgba(6,4,14,${(1 - lp) * 0.8})`; ctx.fillRect(0, 0, W, H); }
  flash(t, 36.6, 0.3, '200,180,255');
}
function stars2(t, x, y) { for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.1; sparkle(x + Math.cos(a) * 60, y + Math.sin(a) * 18, 12, 1); } }

// ---------- 5 · 44.3–62.7: диван, жилет, свиток ----------
const TX5 = 945;
function scene5(t) {
  camK(t, [[44.3, 1.38, 880, 820], [48.6, 1.32, 870, 840], [49.3, 1.22, 860, 860], [56.3, 1.4, 900, 800], [58.0, 1.3, 880, 760], [62.7, 1.36, 890, 760]]);
  layer(1, () => {
    roomBack(t, { lamp: 1, mark: 1, markFn: () => withPal(TEM_PAL, () => { ctx.save(); ctx.translate(SX4, WALLY + 4); ctx.transform(1, 0, -0.12, 1, 0, 0); ctx.translate(-SX4, -WALLY - 4); misha(t, SX4, WALLY + 4 - 226, { ...temParams(t, {}), s: 1 }); ctx.restore(); }) });
    drawLamp(t, { lamp: 1 });
    roomFloor(t);
    // кот на спинке дивана таращится и уходит
    drawSofa(t);
    const cx = t < 45.3 ? 1050 : lerp(1050, 1260, seg(t, 45.3, 45.9)), cy = 918 - hop(t, 45.3, 70, 0.5);
    cat(t, cx, cy, 0.45, { fright: 1, flip: true });
    // Тёмыч сидит в жилете Миши
    const s = 0.8, pelvY = 1030;
    const munch = (t > 45.9 && t < 46.3) || (t > 47.5 && t < 47.9);
    let hands = [[-80, -30], munch ? [30, -250] : [80, -20]];
    let scroll = 0;
    if (t > 48.6 && t < 56.4) { hands = [[-80, -30], [70, -330]]; scroll = seg(t, 48.8, 49.6); }
    if (t > 58.0) hands = [[-80, -30], [-20, -330 + Math.sin(t * 2) * 6]];
    const yf = pelvY + 226 * s;
    ctx.save();
    tem3(t, TX5, yf, s, { vest: true, hands, legs: [[-52, 122], [52, 122]], headRot: t > 58.6 ? -0.12 : 0 },
      { smoke: 0.6, eyes: { open: t > 58.6 && t < 62.5 ? 0.55 : 1, talk: spk(t, 46.3, 48.7) + spk(t, 49.3, 56.3) + spk(t, 58.0, 62.5), smile: t < 48.6 || t > 58.4 ? 0.45 : 0, smirk: true, lookX: t > 58.6 ? 4 : -6, lookY: t > 58.6 ? -5 : 0 } });
    ctx.restore();
    const [rx, ry] = handW(TX5, yf, s, hands[0]); ctx.save(); ctx.translate(rx, ry - 6); ctx.rotate(-0.4); rr(-28, -8, 56, 16, 5); ol('#2a2a30', 3); ell(-16, 0, 3, 3); ctx.fillStyle = '#ff4a4a'; ctx.fill(); ctx.restore();
    if (munch) { const [hx, hy] = handW(TX5, yf, s, hands[1]); ell(hx + 6, hy - 10, 12, 8, 0.5); ol('#ffcf4a', 2.5); if (t % 0.2 < 0.1) debris(t, Math.floor(t * 5) / 5, 4, hx, hy, 30, '#ffcf4a', 3, 6, 0.4); }
    drawTable(t, SOFAX - 30, 1235, { noMug: false });
    if (scroll > 0) drawScroll(t, handW(TX5, yf, s, hands[1]), scroll);
    // Миша без жилета
    const ms = 0.82, mx = 738;
    let mp = { hands: [[-84, -10], [84, -10]], eyeX: 9 };
    if (t > 44.8 && t < 46.5) mp.hands = [[-84, -10], [190, -200]];
    if (t > 56.4 && t < 58.0) mp.hands = [[-150, -230], [150, -230]];
    withPal(NOVEST, () => mi(t, mx, 1160, ms, { ...mp, brow: t < 48.8 ? -1 : 0, eyeBig: t > 49.3 && t < 56.4 ? 1.2 : 1,
      mouth: talk(t, 44.8, 46.1, talk(t, 56.4, 57.9, t > 49 && t < 56.4 ? 'o' : 'sad', true), true), sweat: t > 52 && t < 58 }));
    // ТВ-отсвет справа
    glow(1260, 760, 360, 'rgba(110,160,255,.35)', 0.6 + 0.4 * Math.sin(t * 9) * Math.sin(t * 3.1));
    if (t > 59.0) thoughtBubble(t, 1010, 500);
  });
}
function drawScroll(t, h, k) {
  const [hx, hy] = h, w = 120, bottom = lerp(hy + 20, 1150, k), fl = clamp((k - 0.55) / 0.45);
  ctx.save();
  // вертикальная часть
  rr(hx - w / 2, hy - 10, w, bottom - hy + 10, 4); ol('#fffaf0', 4);
  const lines = ['ТРЕБОВАНИЯ', 'ТЕНИ', '', '1. Свет', '2. Выходные', '3. Лампа', '4. Отпуск', '5. Жилет'];
  ctx.save(); rr(hx - w / 2, hy - 10, w, bottom - hy + 10, 4); ctx.clip();
  lines.forEach((l, i) => { const yy = hy + 22 + i * 26; if (!l) return; ctx.font = `900 ${i < 2 ? 17 : 14}px ${FONT}`; ctx.fillStyle = i < 2 ? '#7a3a1a' : '#3a2a22'; ctx.textAlign = 'center'; ctx.fillText(l, hx, yy); });
  for (let i = 0; i < 6; i++) line([hx - 40, hy + 240 + i * 20, hx + 30, hy + 240 + i * 20], 3, '#bbb');
  ctx.restore();
  // по полу — к Мише
  if (fl > 0) {
    const ex = lerp(hx, 760, fl), ey = lerp(1150, 1290, fl);
    ctx.beginPath(); ctx.moveTo(hx - w / 2, 1150); ctx.lineTo(hx + w / 2, 1150); ctx.lineTo(ex + w * 0.7, ey); ctx.lineTo(ex - w * 0.7, ey); ctx.closePath(); ol('#fffaf0', 4);
    for (let i = 1; i < 6; i++) { const q = i / 6; line([lerp(hx - 30, ex - 50, q), lerp(1150, ey, q), lerp(hx + 30, ex + 50, q), lerp(1150, ey, q)], 3, '#ccc'); }
    if (fl < 1) { ell(ex, ey, w * 0.75, 26); ol('#f1eadc', 4); }
  }
  ctx.restore();
}
function thoughtBubble(t, x, y) {
  const k = seg(t, 59.0, 59.4), out = seg(t, 62.3, 62.6); if (k <= 0 || out >= 1) return;
  ctx.save(); ctx.globalAlpha = 1 - out; ctx.translate(x, y); ctx.scale(k, k);
  [[30, 210, 14], [10, 175, 22]].forEach(([bx, by, r]) => { ell(bx, by, r, r); ol('#ffffff', 4); });
  ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; ctx.arc(Math.cos(a) * 130, Math.sin(a) * 90, 42, 0, Math.PI * 2); } ctx.fillStyle = '#fff'; ctx.fill();
  ell(0, 0, 150, 108); ol('#ffffff', 5); ell(0, 0, 150, 108); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.save(); ell(0, 0, 140, 98); ctx.clip();
  ctx.fillStyle = vgrad(-100, 100, [[0, '#7fd0ff'], [0.65, '#c8ecff'], [0.66, '#ffe0a0'], [1, '#f2c470']]); ctx.fillRect(-150, -110, 300, 220);
  glow(0, -60, 90, 'rgba(255,240,150,.9)'); ell(0, -60, 26, 26); ol('#ffe14d', 4); // солнце в зените
  line([-6, -66, 6, -66], 5, INK); ell(-12, -66, 9, 6); ctx.fillStyle = INK; ctx.fill(); ell(12, -66, 9, 6); ctx.fill(); // очки у солнца
  rr(-70, 28, 120, 14, 6); ol('#ff7a5a', 3); line([-60, 42, -70, 60], 4, INK); line([40, 42, 50, 60], 4, INK);
  ell(-14, 26, 34, 9); ctx.fillStyle = '#231e2c'; ctx.fill(); [-1, 1].forEach(q => { ell(-14 + q * 8, 22, 3, 2); ctx.fillStyle = '#ffd27a'; ctx.fill(); }); // крошечная тень загорает
  line([90, 70, 96, -20], 6, '#7a4a26'); for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.5; line([96, -20, 96 + Math.cos(a) * 50, -20 + Math.sin(a) * 30 + 14], 8, '#3f9a54'); }
  ctx.restore(); ctx.restore();
}

// ---------- 6 · 62.7–79.5: темнота, луна, профсоюз ----------
function scene6(t) {
  camK(t, [[62.7, 1.12, 380, 700], [64.4, 1.22, 330, 690], [65.0, 1.22, 360, 700], [69.2, 1.0, 380, 650], [74.4, 1.06, 380, 680], [77.0, 1.0, 355, 650]]);
  const lp = lampAt(t), dark = t < 64.75 ? 0 : (t < 69.2 ? 0.985 : lerp(0.985, 0.5, seg(t, 69.2, 70.2))), moon = seg(t, 69.2, 70.2);
  let eyesTem = null;
  const MXs = 255;
  layer(1, () => {
    roomBack(t, { lamp: lp, mark: 1, switchOff: t > 64.6, moon, lights: t > 64.7 ? 0.25 : 1,
      markFn: () => withPal(TEM_PAL, () => { ctx.save(); ctx.translate(SX4, WALLY + 4); ctx.transform(1, 0, -0.12, 1, 0, 0); ctx.translate(-SX4, -WALLY - 4); misha(t, SX4, WALLY + 4 - 226, { ...temParams(t, {}), s: 1 }); ctx.restore(); }) });
    // профсоюз появляется на стене в лунном свете
    if (moon > 0) unionShadow(t, 345, WALLY + 4, 0.72, { a: 0.85 * seg(t, 69.4, 70.3), talk: spk(t, 69.8, 74.3) });
    if (moon > 0) catShadowSign(t, 640, WALLY + 4, 0.62, seg(t, 77.1, 77.6), seg(t, 69.6, 70.4));
    drawLamp(t, { lamp: lp });
    roomFloor(t);
    // плед на полу
    ctx.save(); ctx.translate(150, 1170); ctx.rotate(-0.06); rr(-120, -26, 240, 52, 14); ol('#d0504a', 4); ctx.restore();
    cat(t, 690, 1150, 0.5, { flip: true });
    // Тёмыч в жилете
    const tx = 470, ty = 1135;
    const tp = { vest: true, hands: [[40, -110], [-40, -100]] };
    tem3(t, tx, ty, 0.8, tp, { smoke: 0.6 });
    eyesTem = { open: t > 65.2 && t < 65.45 ? 0.05 : 1, talk: spk(t, 65.8, 69.0) + spk(t, 74.5, 76.9), smile: t > 74.3 ? 0.6 : 0, smirk: t > 74.3, big: t > 65.8 && t < 69.2 ? 1.2 : 1,
      lookX: t > 65.8 && t < 69.2 ? Math.sin(t * 3) * 7 : (t > 70 ? -6 : -8), noBlink: true };
    temEyes(t, eyesTem);
    // Миша идёт к выключателю, щёлк, потом обморок
    const walkK = seg(t, 62.7, 63.6), mx = lerp(380, MXs, walkK);
    const reach = seg(t, 64.0, 64.4) * (1 - seg(t, 65.0, 65.4));
    const hs = [[lerp(-84, (SWX - mx) / 0.8, reach), lerp(-10, (SWY - (1130 - 181)) / 0.8, reach)], [84, -10]];
    const faint = seg(t, 77.0, 77.5);
    withPal(NOVEST, () => mi(t, mx, 1130, 0.8, { hands: faint > 0 ? [[-140, -260], [140, -260]] : hs, walk: walkK > 0 && walkK < 1 ? t * 20 : 0, walkAmp: walkK > 0 && walkK < 1 ? 1 : 0,
      rot: -faint * 1.35, eyeX: t > 69.5 ? 9 : -6, eyeBig: t > 69.5 ? 1.4 : 1, sweat: t > 69.5, closed: faint > 0.3,
      mouth: faint > 0.3 ? 'wavy' : talk(t, 62.8, 64.6, t > 69.5 ? 'o' : 'smirk', true), hairUp: t > 70 && t < 77 ? 0.7 : 0, brow: t < 64.6 ? -0.6 : 0 }));
  });
  lightOverlay({ dark, moon });
  if (moon > 0) { ctx.save(); ctx.globalAlpha = moon; beam(-40, -60, -0.55, 1500, 160, 520, 'rgba(150,185,255,.22)', 0.55); ctx.restore(); }
  // в темноте видны только глаза
  if (dark > 0.5 && eyesTem) temEyes(t, eyesTem);
  if (t > 77.3) endCard(t);
}
function endCard(t) {
  const k = seg(t, 77.3, 77.8);
  ctx.save(); ctx.fillStyle = `rgba(8,6,20,${0.55 * k})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = k; const pop = 1 + 0.12 * (1 - seg(t, 77.3, 77.7));
  ctx.translate(W / 2, 240); ctx.scale(pop, pop); glow(0, 0, 320, 'rgba(150,110,255,.5)');
  text('ПРОДОЛЖЕНИЕ', 0, -36, 62, '#ffffff', '#2a1a4a', 'center', 14); text('СЛЕДУЕТ…', 0, 38, 62, '#ffd27a', '#2a1a4a', 'center', 14);
  ctx.restore();
  const k2 = seg(t, 78.0, 78.4);
  if (k2 > 0) { ctx.save(); ctx.globalAlpha = k2; text('Чья это тень?', W / 2, 1060, 50, '#dcc8ff', INK, 'center', 12); text('Пиши в комментариях', W / 2, 1125, 44, '#ffffff', INK, 'center', 12); ctx.restore(); }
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
  CAM.t = t; setCam(1, W / 2, H / 2); CAP_Y = 1110; HEADM = null;
  const wc = WHIPS.find(c => t >= c - 0.1 && t < c + 0.16);
  let dx = 0;
  if (wc !== undefined) dx = t < wc ? -smooth((t - (wc - 0.1)) / 0.1) * W * 0.45 : (1 - smooth((t - wc) / 0.16)) * W * 0.55;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(dx, 0); scene(t); ctx.restore();
  if (wc !== undefined && Math.abs(dx) > 2) {
    MBX.clearRect(0, 0, W, H); MBX.drawImage(cv, 0, 0);
    ctx.globalAlpha = 0.28; for (let j = 1; j <= 4; j++) ctx.drawImage(MB, (dx > 0 ? 1 : -1) * j * Math.min(60, Math.abs(dx) * 0.12), 0); ctx.globalAlpha = 1;
  }
  // тёплый киношный грейд и виньетка
  if (t < 64.7) grade('#ffb070', 0.12);
  vignette(0.5, '10,5,25');
  captions(t);
}
function frame(t, q) { render(t); return cv.toDataURL('image/jpeg', q); }
function scene(t) {
  if (t < 7.0) return scene1(t);
  if (t < 17.5) return scene2(t);
  if (t < 30.4) return scene3(t);
  if (t < 44.3) return scene4(t);
  if (t < 62.7) return scene5(t);
  return scene6(t);
}
