// Прогон игры в браузере: node scripts/play.cjs <сценарий.js> — сценарий получает { page, shot, sleep, ev }.
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const W = +(process.env.W || 844), H = +(process.env.H || 390), OUT = process.env.OUT || '/tmp', S = +(process.env.S || 1);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: S, hasTouch: process.env.TOUCH !== '0', isMobile: process.env.TOUCH !== '0', locale: 'ru-RU' }), page = await ctx.newPage();
  const errs = []; page.on('console', (m) => { const t = m.text(); if (m.type() === 'error') errs.push(t); if (process.env.V || m.type() === 'error') console.log('[' + m.type() + ']', t.slice(0, 600)); }); page.on('pageerror', (e) => { errs.push(String(e)); console.log('[pageerror]', String(e.stack || e).slice(0, 1200)); });
  if (process.env.INIT) await page.addInitScript(process.env.INIT);
  await page.goto(process.env.URL || 'http://localhost:5173/?dbg', { waitUntil: 'load', timeout: 60000 });
  const sleep = (ms) => page.waitForTimeout(ms), shot = async (n) => { await page.screenshot({ path: path.join(OUT, n + '.png'), timeout: 120000 }); console.log('shot', n); }, ev = (f, ...a) => page.evaluate(f, ...a);
  try { await require(path.resolve(process.argv[2]))({ page, ctx, shot, sleep, ev, W, H, browser: b }); } catch (e) { console.log('SCRIPT FAILED', String(e.stack || e).slice(0, 1500)); await shot('failed').catch(() => 0); process.exitCode = 1; }
  console.log('errors:', errs.length); await b.close();
})();
