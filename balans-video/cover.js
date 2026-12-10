// Превью (обложка) 1080×1920 -> oblozhka.png: Тима в ужасе перед телефоном, купюры рвутся пополам, крупный заголовок
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 3.4;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    CAM.t = t; setCam(1.0, 360, 600);
    envLux(t);
    layer(1, () => {
      for (let i = 0; i < 12; i++) noteTorn(60 + R(i * 3) * 600, 420 + R(i * 5) * 620, 80 + R(i) * 50, i * 0.7, [5000, 1000, 100][i % 3], 0.5 + R(i * 9) * 0.6);
      glow(270, 600, 300, 'rgba(255,60,80,.45)');
      tima(t, 250, 900, { s: 1.15, hands: [[-120, -230], [110, -250]], mouth: 'scream', jaw: 0.5, hairUp: 0.7, eyeBig: 1.45, pupil: 0.3, raise: 1.2, sweat: 1, noBlink: true, under: 'rgba(255,60,80,.45)', lean: -0.08 });
      phone(t, 540, 720, 1.35, { mode: 'btn', red: 1, rot: 0.12 });
    });
    postRed(0.35); vignette(0.6);
    ctx.save(); ctx.translate(W / 2, 175); ctx.rotate(-0.04);
    sunburst(0, 30, 520, 1.2, 'rgba(255,220,120,.5)', 0.7);
    bigNum('1 000 ₽', 0, -48, 120, 0, '#ffe14d', 640);
    text('КАЖДЫЙ ЧАС', 0, 54, 58, '#ffffff', INK, 'center', 12);
    ctx.restore();
    plate('НО ПРОВЕРКА БАЛАНСА = ÷2', W / 2, 330, 34, '#e3352a', '#ffffff', 0.025);
    ctx.save(); ctx.translate(W / 2, 1170); ctx.rotate(-0.03);
    rr(-320, -58, 640, 116, 30); ol('#ffe14d', 8);
    text('СМОЖЕШЬ НЕ СМОТРЕТЬ?', 0, 2, 40, '#1d1612', 'rgba(0,0,0,0)', 'center', 0.01);
    ctx.restore();
  });
  await p.locator('#c').screenshot({ path: path.join(__dirname, 'oblozhka.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
