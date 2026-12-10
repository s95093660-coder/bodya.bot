// Обложка: кадр хука без субтитров, 1080×1920 -> oblozhka.png
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1.5 });
  await p.addInitScript(() => { window.SUBS_OVERRIDE = []; });
  await p.goto('file://' + path.join(__dirname, 'index.html')); await p.waitForTimeout(500);
  await p.evaluate(() => render(2.2)); await p.locator('#c').screenshot({ path: path.join(__dirname, 'oblozhka.png') });
  await b.close();
})();
