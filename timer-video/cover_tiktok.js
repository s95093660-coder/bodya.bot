// Обложка 1080×1920 -> oblozhka_tiktok.png (без денег): Миша в шоке, над ним таймер 00:00:03, вокруг толпа с таймерами
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 45.6, x = 2450, yf = 1250, s = 0.7;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); CAM.t = t;
    const [hx, hy] = mHead(x, yf, s);
    setCam(1.45, x, hy - 45);
    world(t, () => {
      blurred(2.5, () => { crowd(t, 1900, 3000, 1000, 0.4, 9, 15, 1, 0.8); });
      mi(t, x, yf, s, { hands: [[-70, -300], [70, -300]], hairUp: 1, sweat: true, eyeBig: 1.45, pupil: 0.55, mouth: 'scream', jaw: 0.2, raise: 1.2, noBlink: true });
      capsule(t, x, mCapY(yf, s) - 25, 330, { Z: t + 2.5 });
    });
    grade('#ffb070', 0.1); vignette(0.45, '10,5,25');
    plate('НАД КАЖДЫМ', W / 2, 140, 64, '#ffffff', INK, -0.03);
    plate('ПОЯВИЛСЯ ТАЙМЕР', W / 2, 245, 56, '#FFC14D', INK, 0.02);
    plate('…А У МЕНЯ 3 СЕКУНДЫ?!', W / 2, 1150, 44, '#e3352a', '#ffffff', -0.02);
  });
  await p.screenshot({ path: path.join(__dirname, 'oblozhka_tiktok.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
