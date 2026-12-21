// Обложка TikTok 1080×1920 -> oblozhka_tiktok.png (без денег): испуганный Миша и его ожившая тень с горящими глазами
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 12.6;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); CAM.t = t; HEADM = null;
    setCam(1.5, 430, 560);
    layer(1, () => {
      drawRoom(t, { lamp: 1 });
      wallTem(t, 520, 1.05, { flip: true, lean: 0.12, hands: [[40, -110], [-40, -100]] }, { eyes: { open: 1, big: 1.25, smile: 1, talk: 0.45, smirk: true, lookX: -5 } });
      drawLamp(t, { lamp: 1 }); drawFloor(t);
      misha(t, 335, 1060 - 226 * 0.92, { s: 0.92, mouth: 'scream', jaw: 0.15, eyeBig: 1.45, raise: 1.2, hairUp: 1, noBlink: true, sweat: true, eyeX: 9, hands: [[-150, -300], [120, -40]], prop: 'cup' });
    });
    grade('#ffb070', 0.12); vignette(0.45, '10,5,25');
    plate('МОЯ ТЕНЬ', W / 2, 170, 70, '#ffffff', INK, -0.03);
    plate('ОЖИЛА!', W / 2, 280, 78, '#7b4fd6', '#ffffff', 0.03);
  });
  await p.screenshot({ path: path.join(__dirname, 'oblozhka_tiktok.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
