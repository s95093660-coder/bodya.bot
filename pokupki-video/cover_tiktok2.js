// Обложка №2 TikTok 1080×1920 -> oblozhka_tiktok_2.png: «до/после» — стаканчик в руке и он же ×100
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 3.0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); CAM.t = t;
    setWorld(30, 500 - 4 * 30, 1130);
    envCafe(t, { barista: false });
    smallCar(X(-11), GY, 4.2 * P, '#ff5a5a');
    sunburst(500, 760, 900, t, 'rgba(255,240,180,1)', 0.18);
    cupObj(t, X(4), GY, 15 * P, { spill: 1, steam: 1 });
    vignette(0.35);
    // Миша: маленький стаканчик в руке, смотрит на гиганта
    shadowPx(170, 1140, 140);
    misha(t, 170, 1140 - 226 * 0.66, { s: 0.66, prop: 'cup', mouth: 'scream', jaw: 0.15, eyeBig: 1.4, eyeX: 0.9, eyeY: -0.6, raise: 1.2, hairUp: 1, noBlink: true, sweat: true, headRot: -0.12, hands: [[-170, -320], [120, -150]] });
    // подписи «до/после»
    plate('300 ₽', 262, 990, 30, '#ffffff', INK, -0.06);
    ctx.save(); ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(300, 860); ctx.quadraticCurveTo(330, 760, 410, 760); ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffd23a'; ctx.stroke(); ctx.restore();
    ctx.beginPath(); ctx.moveTo(432, 760); ctx.lineTo(404, 776); ctx.lineTo(404, 744); ctx.closePath(); ol('#ffd23a', 5);
    plate('×100', 560, 560, 70, '#ffd23a', INK, 0.06);
    // заголовок
    plate('КУПИЛ КОФЕ…', W / 2, 210, 52, '#ffffff', INK, -0.02);
    plate('ЧЕРЕЗ 5 СЕКУНД', W / 2, 315, 48, '#e3352a', '#ffffff', 0.02);
    bigNum('1 000 000 ₽', W / 2, 440, 64, 0, '#ffe14d', 520);
  });
  await p.screenshot({ path: path.join(__dirname, 'oblozhka_tiktok_2.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
