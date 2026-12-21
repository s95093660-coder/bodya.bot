// Обложка TikTok 1080×1920 -> oblozhka_tiktok.png (без денег и рублей): Миша в панике, тележка, таймер и «×10»
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(400);
  await p.evaluate(() => {
    const t = 24.0;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H); CAM.t = t;
    setWorld(250, 360, 1250);
    envMarket(t, { kind: 'food', red: 0.3, screen: null, signs: false, noTags: true });
    grade('#000', 0.15, 'source-over');
    sunburst(360, 700, 900, t, 'rgba(255,90,70,1)', 0.16);
    cartObj(t, 0.75, { k: 1.25, items: CART, noScreen: true });
    misha(t, 260, 1180 - 226 * 0.95 + 120, { s: 0.95, mouth: 'scream', jaw: 0.18, eyeBig: 1.45, raise: 1.2, hairUp: 1, noBlink: true, sweat: true, headRot: -0.08, hands: [[-170, -330], [170, -330]] });
    // таймер
    ctx.save(); ctx.translate(560, 560); ctx.rotate(0.06);
    rr(-120, -105, 240, 210, 36); ctx.fillStyle = '#16040a'; ctx.fill(); ctx.lineWidth = 10; ctx.strokeStyle = '#ff3b3b'; ctx.stroke();
    glow(0, 10, 160, 'rgba(255,40,30,.5)'); text('ОСТАЛОСЬ', 0, -70, 22, '#ff9a8a', 'rgba(0,0,0,0)', 'center', 0.01);
    text('3', 0, 20, 150, '#ff4b4b', 'rgba(0,0,0,0)', 'center', 0.01); ctx.restore();
    plate('×10', 560, 730, 74, '#ffd23a', INK, -0.08);
    // заголовок
    plate('КАЖДЫЕ 10 СЕКУНД', W / 2, 230, 50, '#ffffff', INK, -0.02);
    plate('ВСЁ ДОРОЖЕ В 10 РАЗ', W / 2, 340, 48, '#e3352a', '#ffffff', 0.02);
    vignette(0.35);
  });
  await p.screenshot({ path: path.join(__dirname, 'oblozhka_tiktok.png') });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
