// ПРЕВЬЮ (временный файл): кадры-образцы стиля. t=0 хук, 1 Миша у кофейни, 2 рост, 3 предметы.
function hud(v) {
  rr(170, 100, 380, 92, 26); ctx.fillStyle = 'rgba(15,20,35,.78)'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#ffd23a'; ctx.stroke();
  text('БАЛАНС', 360, 124, 20, '#ffd23a', 'rgba(0,0,0,0)', 'center', 0.01);
  text(v + ' ₽', 360, 162, 44, '#ffffff', INK, 'center', 8);
}
function timer(n, k) {
  ell(360, 420, 110, 110); ol('#ffffff', 8);
  ctx.beginPath(); ctx.arc(360, 420, 96, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.lineWidth = 16; ctx.strokeStyle = '#ff3b3b'; ctx.stroke();
  text(String(n), 360, 428, 150, '#ff3b3b', INK, 'center', 12);
}
function cap(s, y = 1060) { ctx.font = `900 50px ${FONT}`; const k = Math.min(1, 640 / ctx.measureText(s).width); ctx.save(); ctx.translate(360, y); ctx.scale(k, k); text(s, 0, 0, 50, /\d/.test(s) ? '#ffe14d' : '#ffffff', INK, 'center', 12); ctx.restore(); }

function render(t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); CAM.t = t;
  const f = Math.floor(t);
  if (f === 0) { // хук: стакан 15 м посреди улицы
    setWorld(28, 300, 1040);
    envCafe(t, { barista: false });
    busObj(X(16), GY, 12 * P);
    cupObj(t, X(4), GY, 15 * P, { lid: 1, spill: 1 });
    mishaW(t, -3, { mouth: 'o', eyeBig: 1.3, raise: 1, hands: [[-120, -260], [120, -260]] });
    for (let i = 0; i < 5; i++) person(-10 + i * 2.6, 1.7, ['#e04848', '#3b7bff', '#ffd23a'][i % 3], i);
    vignette(0.35);
    bigNum('1 000 000 ₽', 360, 260, 96, 0, '#ffe14d', 620);
    plate('КАЖДАЯ ПОКУПКА ×100', 360, 370, 34, '#e3352a', '#fff', -0.02);
    cap('в 100 раз больше!');
    return;
  }
  if (f === 1) { // кофейня: Миша с кофе, таймер
    setWorld(300, 330, 1180);
    envCafe(t);
    cafeTable(t, 0.7);
    cupObj(t, X(0.7), Y(0.75) - 3, 0.15 * P * 1.0, { steam: 1 });
    misha(t, 200, 770, { s: 0.85, mouth: 'grin', eyeX: 0.7, hands: [[-80, -10], [110, -120]], thumb: true });
    vignette(0.3);
    hud('999 700'); timer(3, 0.4);
    cap('Кофе с собой, пожалуйста!');
    return;
  }
  if (f === 2) { // рост: стакан ломает столик
    const g = 0.55, p = 350 * Math.pow(28 / 350, g);
    setWorld(p, 360, 1080);
    envCafe(t, { barista: false });
    cafeTable(t, 4, 0.5, 0.6);
    cupObj(t, X(4), GY, 0.15 * Math.pow(100, g) * P, { wob: 1, steam: 0.5 });
    mishaW(t, -1.5, { mouth: 'scream', eyeBig: 1.4, raise: 1, hairUp: 1, lean: -0.2, hands: [[-140, -300], [140, -300]] });
    debris(t, 1.9, 14, X(4), Y(1), 600, ['#ffffff', '#cbc3b6'], 3, 16);
    vignette(0.4); hud('999 700');
    bigNum('×100', 360, 430, 150, 0.3, '#ff5a3a');
    return;
  }
  // предметы и герой
  skyFill([[0, '#2a2f6a'], [1, '#ff9a7a']]);
  misha(t, 160, 760, { s: 0.75, mouth: 'smirk', shades: true, prop: 'card', hands: [[-80, -10], [100, -140]] });
  cupObj(t, 560, 420, 150, { steam: 1 });
  phoneObj(t, 420, 330, 0.55, {});
  phoneObj(t, 600, 620, 0.5, { back: true });
  sofaObj(t, 470, 860, 380);
  carObj(t, 360, 1140, 560, { spin: 0.4 });
  broomObj(t, 660, 1200, 0.9, -0.12);
  text('МИША И ПОКУПКИ', 360, 1230, 40, '#ffffff', INK, 'center', 8);
}
function frame(t, q) { render(t); return cv.toDataURL('image/jpeg', q); }
