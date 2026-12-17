// Превью (обложка) 1080×1920 -> oblozhka.png: герой в шоке на горе денег, крупный заголовок
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 66.3;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    CAM.t = t; setCam(1.15, 360, 262);
    envVault(t, 1);
    const top = mountainTop(1, 1), hy = top - 150;
    layer(1, () => {
      mountain(t, 1, 1);
      glow(360, hy - 170, 260, 'rgba(255,240,180,.55)');
      hero(t, 360, hy, { s: 0.78, eyeBig: 1.6, mouth: 'shock', brow: 1, raise: 0, hands: [[-150, -300], [150, -300]], noBlink: true, lean: -0.03 });
      notesBurst(0.5, 0, 26, 360, hy - 60, 5, 1.1);
    });
    rainNotes(t, 14, 8, 320, 0.95, 1.0);
    grade('#ffb040', 0.15); vignette(0.55, '40,15,0');
    // заголовок
    ctx.save(); ctx.translate(W / 2, 175); ctx.rotate(-0.04);
    sunburst(0, 40, 520, 1.2, 'rgba(255,220,120,.55)', 0.7);
    bigNum('1 КОПЕЙКА', 0, -70, 96, 0, '#ffd24d', 690);
    text('или', 0, 10, 46, '#ffffff', INK, 'center', 10);
    bigNum('1 000 000 ₽?', 0, 96, 96, 0, '#7dff9a', 690);
    ctx.restore();
    // монета слева и чемодан справа
    glow(115, 980, 140, 'rgba(255,210,100,.7)'); coin(115, 980, 82, '1 коп.', -0.15, 0);
    ctx.save(); ctx.translate(605, 990); ctx.rotate(0.08); suitcase(0, 0, 0.5, 1, t); ctx.restore();
    // плашка снизу
    ctx.save(); ctx.translate(W / 2, 1160); ctx.rotate(-0.03);
    rr(-310, -58, 620, 116, 30); ol('#e3352a', 8);
    text('ЧТО ВЫБЕРЕШЬ ТЫ?', 0, 2, 54, '#ffffff', INK, 'center', 11);
    ctx.restore();
  });
  await p.locator('#c').screenshot({ path: path.join(__dirname, 'oblozhka.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
