// Обложка 1080x1920: node cover.js out.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  await p.goto('file://' + path.join(__dirname, 'scene.html'));
  await p.evaluate(() => {
    const t = 70.2;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    const st = { frost: 0.9, temp: 0.02, crossed: 29 };
    ctx.save(); camera(1.32, 330, 760, 0, t);
    drawRoom(t, st);
    drawThermo(t, 0.0, st, 0.35, 0.6);
    snowman(560, 1060, 3, t, { turn: -0.4 }); duck(555, 770, 0.6, 0, 0, t);
    const f = hero(t, 290, BENCH_Y, { hood: true, blue: 0.4, browFrost: true, shiver: 0, mouth: 'teeth', brow: 1, eyeBig: 1.3, eyeX: 0, eyeY: 0, hands: [[-60, -120], [60, -120]] });
    duck(290, BENCH_Y - 105, 0.95, 0, 0, t, { frost: 1 });
    breath(0.35, f.mx + 20, f.my + 10, 1);
    const [vx, vy] = VENT(); puffs(1.3, vx, vy, { n: 16, life: 3, vy: 55, vx: -25, spread: 200, size: 24, alpha: .7 });
    ctx.restore();
    light(0.3); screenFrost(0.75, 21);
    // заголовок
    ctx.save(); ctx.translate(W / 2, 150); ctx.rotate(-0.04);
    text('30 ДНЕЙ', 0, 0, 120, '#ffd22e', INK, 'center', 22);
    ctx.restore();
    ctx.save(); ctx.translate(W / 2, 255); ctx.rotate(-0.04);
    rr(-310, -46, 620, 92, 24); ol('#1d2b45', 7);
    text('В ЛЕДЯНОЙ КОМНАТЕ', 0, 2, 52, '#bfe9ff', INK, 'center', 10);
    ctx.restore();
    // бейджи
    ctx.save(); ctx.translate(590, 1060); ctx.rotate(0.12);
    ell(0, 0, 105, 105); ol('#e3241a', 8); text('−60°', 0, -12, 56, '#ffffff', INK, 'center', 9); text('ВЫДЕРЖИТ?', 0, 42, 22, '#ffffff', INK, 'center', 6);
    ctx.restore();
    text('?', 140, 1080, 150, '#e3241a', INK, 'center', 20);
  });
  await p.locator('canvas').screenshot({ path: process.argv[2] || 'cover.png' });
  await b.close();
})();
