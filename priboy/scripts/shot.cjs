// Снимки сцены для визуальной проверки: node scripts/shot.cjs out.png "x,y,z,tx,ty,tz,hour,fov" ...
const { chromium } = require('playwright');
(async () => {
  const [, , prefix, ...views] = process.argv;
  const W = +(process.env.W || 1100), H = +(process.env.H || 560);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H } });
  p.on('console', (m) => { if (process.env.V || m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 1500)); });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message, (e.stack || '').split('\n').slice(0, 4).join('\n')));
  await p.goto(process.env.URL || 'http://localhost:5173/', { waitUntil: 'load' });
  await p.waitForFunction('window.dbg', null, { timeout: 90000 });
  console.log(JSON.stringify(await p.evaluate('window.dbg.info')));
  let i = 0;
  for (const v of views) {
    const r = await p.evaluate((a) => window.dbg.shot(...a), v.split(',').map(Number));
    await p.screenshot({ path: `${prefix}${i}.png` });
    console.log(i++, JSON.stringify(r));
  }
  await b.close();
})();
