// Обложка для TikTok 1080×1920 -> oblozhka_tiktok.png. Всё важное — в центральной зоне 3:4 (её показывает сетка профиля)
// и вне зон интерфейса TikTok (правая колонка кнопок и подпись снизу).
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 3.4;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    CAM.t = t; setCam(1.0, 360, 560);
    envLux(t);
    layer(1, () => {
      for (let i = 0; i < 14; i++) noteTorn(40 + R(i * 3) * 640, 380 + R(i * 5) * 700, 80 + R(i) * 50, i * 0.7, [5000, 1000, 100][i % 3], 0.5 + R(i * 9) * 0.6);
      glow(250, 640, 300, 'rgba(255,60,80,.5)');
      tima(t, 230, 900, { s: 1.0, hands: [[-120, -230], [110, -250]], mouth: 'scream', jaw: 0.5, hairUp: 0.7, eyeBig: 1.45, pupil: 0.3, raise: 1.2, sweat: 1, noBlink: true, under: 'rgba(255,60,80,.45)', lean: -0.08 });
      phone(t, 470, 760, 1.1, { mode: 'btn', red: 1, rot: 0.12 });
    });
    postRed(0.35); vignette(0.6);
    ctx.save(); ctx.translate(W / 2, 300); ctx.rotate(-0.04);
    sunburst(0, 20, 480, 1.2, 'rgba(255,220,120,.5)', 0.7);
    bigNum('1 000 ₽', 0, -40, 110, 0, '#ffe14d', 560);
    text('КАЖДЫЙ ЧАС', 0, 52, 50, '#ffffff', INK, 'center', 11);
    ctx.restore();
    plate('НО БАЛАНС ПРОВЕРИЛ = ÷2', W / 2, 440, 32, '#e3352a', '#ffffff', 0.025);
    ctx.save(); ctx.translate(W / 2 - 20, 1010); ctx.rotate(-0.03);
    rr(-290, -50, 580, 100, 28); ol('#ffe14d', 8);
    text('СМОЖЕШЬ НЕ СМОТРЕТЬ?', 0, 2, 36, '#1d1612', 'rgba(0,0,0,0)', 'center', 0.01);
    ctx.restore();
  });
  await p.locator('#c').screenshot({ path: path.join(__dirname, 'oblozhka_tiktok.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
