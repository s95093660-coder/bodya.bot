// Обложка №2 для TikTok 1080×1920 -> oblozhka_tiktok_2.png (важное — в центральной зоне 3:4, y 160–1120 при 720×1280)
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 2.2;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    CAM.t = t; setCam(1.0, 360, 640);
    envOffice(t, {});
    layer(1, () => {
      // клоны за стеклом смеются
      const L = [];
      for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const k = r, s = lerp(0.32, 0.44, k); L.push([360 + (i - 2.5) * lerp(120, 140, k) + r * 30, lerp(700, 790, k), s, { seed: 0, mouth: 'grin', squint: true, hands: [[-92, -20], [92, -60]], prop: i % 2 ? 'money' : 'mug' }]); }
      crowd(t, L);
      ctx.fillStyle = 'rgba(190,225,255,.35)'; ctx.fillRect(-50, 420, 820, 480); line([-50, 420, 770, 420], 10, '#ffffff');
      glow(340, 820, 330, 'rgba(255,80,80,.35)');
      kostya(t, 300, 1020, { s: 1.0, prop: 'box', mouth: 'scream', jaw: 0.25, eyeBig: 1.4, raise: 1.2, sweat: 1, tear: 0.4, noBlink: true, droop: 1, hands: [[-80, -60], [80, -60]] });
      // «Главный» выставляет за дверь
      kostya(t, 560, 1000, { s: 0.85, flip: true, badge: 'РУКОВОДИТЕЛЬ', mouth: 'smirk', lid: 0.35, hands: [[-150, -170], [70, -120]], prop: 'mug' });
    });
    vignette(0.5);
    ctx.save(); ctx.translate(W / 2 - 20, 250); ctx.rotate(-0.04);
    sunburst(0, 20, 480, 1.2, 'rgba(255,220,120,.5)', 0.7);
    text('МЕНЯ УВОЛИЛИ', 0, -50, 70, '#ffffff', INK, 'center', 14);
    bigNum('МОИ КЛОНЫ', 0, 40, 92, 0, '#ffe14d', 600);
    ctx.restore();
    ctx.save(); ctx.translate(W / 2 - 20, 1070); ctx.rotate(-0.03);
    rr(-270, -46, 540, 92, 28); ol('#e3352a', 8);
    text('6 400 000 ₽ В ДЕНЬ…', 0, 2, 38, '#ffffff', 'rgba(0,0,0,0)', 'center', 0.01);
    ctx.restore();
  });
  await p.locator('#c').screenshot({ path: path.join(__dirname, 'oblozhka_tiktok_2.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
