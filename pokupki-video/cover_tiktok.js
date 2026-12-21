// Обложка TikTok 1080×1920 -> oblozhka_tiktok.png (важное — в центральной зоне 3:4, y 160–1120 при 720×1280)
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 3.0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); CAM.t = t;
    setWorld(34, 470 - 4 * 34, 1120);
    envCafe(t, { barista: false });
    busObj(X(-12), GY, 12 * P);
    cupObj(t, X(4), GY, 15 * P, { lid: 1, spill: 1 });
    sunburst(470, 700, 900, t, 'rgba(255,240,180,1)', 0.15);
    shadowPx(200, 1130, 160);
    misha(t, 200, 1130 - 226 * 0.72, { s: 0.72, mouth: 'scream', jaw: 0.2, eyeBig: 1.45, raise: 1.2, hairUp: 1, noBlink: true, sweat: true, headRot: -0.15, hands: [[-170, -330], [170, -330]] });
    vignette(0.4);
    plate('КАЖДАЯ ПОКУПКА', W / 2, 220, 44, '#ffffff', INK, -0.03);
    plate('×100', W / 2, 330, 96, '#ffd23a', INK, 0.04);
    bigNum('1 000 000 ₽', W / 2, 470, 92, 0, '#ffe14d', 620);
  });
  await p.screenshot({ path: path.join(__dirname, 'oblozhka_tiktok.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
