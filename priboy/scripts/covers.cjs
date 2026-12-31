// Делает обложки из art/cover.html и чистого кадра игры: для Google Play и для ссылки в мессенджерах.
// Запуск: node scripts/covers.cjs   (нужен Chromium: npx playwright install chromium)
const path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), PAGE = 'file://' + path.join(ROOT, 'art/cover.html');
(async () => {
  const b = await chromium.launch();
  const shot = async (file, w, h, pos, type = 'png') => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 }); await p.goto(`${PAGE}?bg=store/cover-base.jpg&pos=${encodeURIComponent(pos)}`);
    await p.evaluate(async () => { await document.fonts.ready; const u = document.querySelector('.bg').style.backgroundImage.slice(5, -2), i = new Image(); i.src = u; await i.decode(); });
    await p.waitForTimeout(200); await p.screenshot({ path: path.join(ROOT, file), type, ...(type === 'jpeg' ? { quality: 88 } : {}) }); await p.close(); console.log(file, `${w}×${h}`);
  };
  await shot('art/store/cover-1024x500.png', 1024, 500, '50% 52%'); await shot('public/cover.jpg', 1200, 630, '50% 50%', 'jpeg');
  await b.close();
})();
