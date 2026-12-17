// Обложка для TikTok 1080×1920 -> oblozhka_tiktok.png. Важное — в центральной зоне 3:4 (y 160–1120 в координатах 720×1280)
// и вне правой колонки кнопок и подписи снизу.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 3.1;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    CAM.t = t; setCam(1.0, 360, 640);
    envOffice(t, {});
    layer(1, () => {
      const L = [];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const k = r / 2, s = lerp(0.3, 0.5, k); L.push([360 + (i - 3) * lerp(105, 150, k) + (r % 2) * 40, lerp(640, 820, k), s, { seed: 0, mouth: 'smirk', lid: 0.3, eyeX: (i < 3 ? 0.6 : -0.6), hands: [[-92, -20], [92, -20]] }]); }
      crowd(t, L);
      rainCash(t, 12, 4);
      glow(330, 760, 320, 'rgba(255,220,120,.5)');
      kostya(t, 330, 1000, { s: 0.95, prop: 'pizza', mouth: 'scream', jaw: 0.3, eyeBig: 1.4, raise: 1.2, sweat: 1, noBlink: true, hands: [[-130, -240], [100, -160]], droop: 0.5 });
    });
    vignette(0.5);
    ctx.save(); ctx.translate(W / 2 - 20, 270); ctx.rotate(-0.04);
    sunburst(0, 20, 480, 1.2, 'rgba(255,220,120,.5)', 0.7);
    bigNum('64 КЛОНА', 0, -40, 104, 0, '#ffe14d', 560);
    text('ПО 100 000 ₽ В ДЕНЬ', 0, 50, 42, '#ffffff', INK, 'center', 10);
    ctx.restore();
    ctx.save(); ctx.translate(W / 2 - 20, 1060); ctx.rotate(-0.03);
    rr(-280, -48, 560, 96, 28); ol('#e3352a', 8);
    text('…И ОНИ МЕНЯ УВОЛИЛИ', 0, 2, 36, '#ffffff', 'rgba(0,0,0,0)', 'center', 0.01);
    ctx.restore();
  });
  await p.locator('#c').screenshot({ path: path.join(__dirname, 'oblozhka_tiktok.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
