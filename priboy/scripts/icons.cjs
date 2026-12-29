// Делает из art/icon.html все иконки: для сайта, Яндекс Игр, магазинов и Android.
// Запуск: node scripts/icons.cjs   (нужен Chromium: npx playwright install chromium)
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), PAGE = 'file://' + path.join(ROOT, 'art/icon.html'), RES = path.join(ROOT, 'android/app/src/main/res');
(async () => {
  const b = await chromium.launch();
  /** part: full — картинка целиком; back — только фон; front — только машина. scale и dy подгоняют под безопасную зону. */
  const shot = async (file, size, part, { scale = 1, dy = 0, type = 'png', round = 0, car = 1 } = {}) => {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 }); await p.goto(PAGE + '?part=' + part); await p.evaluate(() => document.getElementById('car')?.decode?.());
    await p.addStyleTag({ content: `svg{width:${size}px;height:${size}px;transform:translateY(${dy * size}px) scale(${scale});transform-origin:50% 50%;border-radius:${round * 100}%}#front{transform:scale(${car});transform-origin:512px 600px}` }); await p.waitForTimeout(250);
    fs.mkdirSync(path.dirname(file), { recursive: true }); await p.screenshot({ path: file, omitBackground: part === 'front' || round > 0, type, ...(type === 'jpeg' ? { quality: 92 } : {}) }); await p.close(); console.log(path.relative(ROOT, file), size);
  };
  for (const s of [192, 512]) await shot(path.join(ROOT, `public/icon-${s}.png`), s, 'full');
  await shot(path.join(ROOT, 'public/icon-mask.png'), 512, 'full', { car: 0.76 }); await shot(path.join(ROOT, 'public/apple-touch-icon.png'), 180, 'full');
  await shot(path.join(ROOT, 'art/store/icon-512.png'), 512, 'full'); await shot(path.join(ROOT, 'art/store/icon-1024.png'), 1024, 'full');
  // Android: слои по 108 dp, крайние 18 dp система может срезать
  for (const [d, k] of [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]]) {
    await shot(path.join(RES, `mipmap-${d}/ic_back.png`), 108 * k, 'back'); await shot(path.join(RES, `mipmap-${d}/ic_front.png`), 108 * k, 'front', { scale: 0.64, dy: -0.045 }); await shot(path.join(RES, `mipmap-${d}/ic_launcher.png`), 48 * k, 'full', { round: 0.22 });
  }
  await b.close();
})();
