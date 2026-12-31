// Сборка для Android с подставной оболочкой: касса Google Play в одиночной игре и в онлайне, реклама, сборка без кассы.
// Запуск: npm run build:android && node tests/e2e/android.cjs [play|online|other] — без слова идут все три части по очереди, около двух минут
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), assert = require('node:assert');
const DIR = path.resolve(__dirname, '../../dist/android'), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

/** Подставная оболочка: те же методы, что в MainActivity. «Касса» переживает перезагрузку. */
function shell(store) {
  const L = (window.__log = []), db = () => JSON.parse(sessionStorage.getItem('gp') || '{"list":[],"n":0}'), put = (d) => sessionStorage.setItem('gp', JSON.stringify(d)), say = (...a) => L.push(a.join(' ')), back = (id, ok, data = '', ms = 60) => setTimeout(() => window.__priboyNative?.(id, ok, data), ms);
  window.__gp = { db, put, failConsume: false, cancel: false };
  window.PriboyAndroid = {
    store: () => store, hasBilling: () => !!store, hasAds: () => true, ready: () => say('ready'), vibrate: () => undefined, hasAdPrivacy: () => !!store, adPrivacy: () => say('adPrivacy'),
    prices: (id, skus) => { say('prices', skus.split(',').length); back(id, true, JSON.stringify(Object.fromEntries(skus.split(',').map((s) => [s, '1,99 €'])))); },
    purchase: (id, sku, acct) => { say('purchase', sku, acct); if (window.__gp.cancel) return back(id, false, 'Покупка отменена'); const d = db(), token = `tok${++d.n}.AO-J1Ox_test-token-0123456789`; d.list.push({ sku, token, acct }); put(d); void window.__bought(token, sku, acct).then(() => back(id, true, token)); },
    pending: (id) => { say('pending'); back(id, true, JSON.stringify(db().list)); },
    consume: (id, token) => { say('consume', token.split('.')[0]); if (window.__gp.failConsume) return back(id, false); const d = db(); d.list = d.list.filter((p) => p.token !== token); put(d); back(id, true); },
    showRewarded: (id) => { say('rewarded'); back(id, true, '', 300); }, showInterstitial: (id) => { say('fullscreen'); back(id, false); }, share: (id) => back(id, true),
  };
}
(async () => {
  assert(fs.existsSync(DIR + '/index.html'), 'сначала собери: npm run build:android'); const data = fs.mkdtempSync(path.join(os.tmpdir(), 'priboy-and-'));
  const G = await (await import('../google.mjs')).fakeGoogle(), S = await (await import('../../server/index.ts')).start({ PORT: '18131', HOST: '127.0.0.1', DATA_DIR: data, SERVERS: 'Бриз', PAY_TEST: '1', ...G.env });
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(DIR, u === '/' ? 'index.html' : path.normalize(u)); if (!f.startsWith(DIR) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f)); }).listen(0);
  await new Promise((r) => srv.once('listening', r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), bad = [], step = (n) => console.log('ok  ' + n);
  const seed = { v: 1, name: 'Саша Бриз', made: true, story: 14, xp: 30000, rub: 50000, pearl: 10, cars: [{ id: 'volna', paint: '#d8c79a', plate: 'М017ОР', rim: 0, spoiler: 0, neon: '', kit: 0, parts: { engine: 0, gear: 0, grip: 0, brake: 0 }, fuel: 0.6, hp: 82, km: 41 }], active: 0, last: Date.now() };
  const open = async (store) => { const c = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => bad.push(e.message)); await p.exposeFunction('__bought', (token, sku, acct) => { G.bought.set(token, { sku, acct }); }); await p.addInitScript(shell, store); await p.goto(url); return p; };
  const until = async (f, why, ms = 30000) => { const T = Date.now() + ms; for (;;) { if (await f()) return; assert(Date.now() < T, why); await new Promise((r) => setTimeout(r, 100)); } };
  const kit = (p) => ({
    log: () => p.evaluate(() => window.__log), save: () => p.evaluate(() => JSON.parse(localStorage.getItem('priboy.save.v1'))), text: () => p.evaluate(() => document.querySelector('.sheet')?.innerText ?? ''),
    title: () => p.waitForSelector('.title [data-k=go]', { timeout: 60000 }), enter: async () => { await p.waitForSelector('.title [data-k=go]', { timeout: 60000 }); await p.waitForTimeout(700); await p.click('.title [data-k=go]'); await p.waitForSelector('.title', { state: 'detached', timeout: 30000 }); await p.waitForTimeout(1500); },
    shop: async () => { await p.tap('[data-h=phone]').catch(() => undefined); await p.waitForTimeout(500); await (await p.$('text=Жемчуг')).click(); await p.waitForTimeout(700); }, buy: async (sku) => { const e = await p.$(`[data-a="buy:${sku}"]`); assert(e, 'нет кнопки покупки ' + sku); await e.click(); },
  });

  // ── Сборка для Google Play ──
  const play = async () => {
    const p = await open('gplay'), K = kit(p); await p.evaluate((s) => { window.__gp.put({ list: [{ sku: 'pearl_80', token: 'old.AO-J1Ox_test-token-0123456789', acct: 'local' }, { sku: 'pearl_3000', token: 'alien.AO-J1Ox_test-token-0123456789', acct: 'ffff0000ffff0000ffff0000ffff0000' }], n: 0 }); localStorage.setItem('priboy.save.v1', JSON.stringify(s)); localStorage.setItem('priboy.set.v1', JSON.stringify({ quality: 'low', auto: false })); }, seed); await p.reload();
    await K.title(); await until(async () => (await K.log()).includes('consume old'), 'прошлая покупка не погашена'); assert.equal((await K.save()).pearl, 170, 'первая покупка удваивается: 10 + 80 + 80'); assert(!(await K.log()).includes('consume alien'), 'погашена покупка другого профиля'); step('одиночная игра: оплаченная раньше покупка выдана, покупка другого профиля не тронута');
    await K.enter(); await K.shop(); const T = await K.text(); assert(T.includes('1,99 €') && !/₽/.test((await p.$eval('[data-a="buy:pearl_600"]', (e) => e.innerText))), 'цены не из Google Play'); assert(!/онлайне: там покупки|ЮKassa/.test(T), 'в сборке для Google Play упомянута другая оплата'); step('цены в валюте игрока, другой оплаты не предлагается');
    await K.buy('pearl_80'); await until(async () => (await K.log()).includes('consume tok1'), 'покупка не погашена'); assert.equal((await K.save()).pearl, 250); assert((await K.log()).includes('purchase pearl_80 local')); step('покупка в одиночной игре выдана и погашена');
    await p.evaluate(() => { window.__gp.cancel = true; }); await K.buy('pearl_80'); await p.waitForTimeout(400); assert.equal((await K.save()).pearl, 250); await p.evaluate(() => { window.__gp.cancel = false; window.__gp.failConsume = true; }); await K.buy('pearl_80'); await until(async () => (await K.log()).includes('consume tok2'), 'покупку не пробовали погасить'); await p.waitForTimeout(300); assert.equal((await K.save()).pearl, 330);
    await p.reload(); await K.title(); await until(async () => (await K.log()).includes('consume tok2'), 'при входе покупку не погасили'); await p.waitForTimeout(300); assert.equal((await K.save()).pearl, 330); step('отмена ничего не выдаёт, обрыв при выдаче не удваивает жемчуг');
    await K.enter(); await K.shop(); const was = (await K.save()).rub; await (await p.$('[data-a="ad"]')).click(); await until(async () => (await K.save()).rub > was, 'награда за ролик не пришла', 6000); step('ролик за награду');
    await p.evaluate(() => { const d = window.__gp.db(); d.list.push({ sku: 'pearl_80', token: 'promo.AO-J1Ox_test-token-0123456789', acct: '' }); window.__gp.put(d); window.__priboyPaid(); }); await until(async () => (await K.save()).pearl === 410, 'покупка, оплаченная вне игры, не пришла', 6000); step('оплата, которая прошла позже или по промокоду, выдаётся без перезапуска');
  };
  // ── Та же сборка в онлайне: товар выдаёт сервер ──
  const online = async () => {
    const p = await open('gplay'), K = kit(p); await p.evaluate((s) => { localStorage.setItem('priboy.save.v1', JSON.stringify(s)); localStorage.setItem('priboy.set.v1', JSON.stringify({ quality: 'low', auto: false, server: '127.0.0.1:18131' })); }, seed); await p.reload();
    await K.enter(); await until(async () => S.hub.live.size === 1, 'игра не вошла на сервер'); await p.waitForTimeout(600); const me = () => [...S.hub.live.values()][0], was = me().save.pearl, local = (await K.save()).pearl;
    await K.shop(); await K.buy('pearl_250'); await until(async () => (await K.log()).includes('consume tok1'), 'покупка не погашена'); assert.equal(me().save.pearl, was + 520, 'сервер выдал 250 + 20 и столько же за первую покупку'); assert.equal((await K.save()).pearl, local, 'покупка попала в одиночное сохранение'); assert((await K.log()).includes(`purchase pearl_250 ${S.db.mark(me().player)}`), 'метка профиля не та'); step('онлайн: сервер проверил оплату у Google, выдал жемчуг, игра погасила покупку');
    // Google не отвечает: игроку честно сказано, товар приходит при следующем входе
    G.down = true; await K.buy('pearl_250'); await p.waitForTimeout(900); assert.equal(me().save.pearl, was + 520); G.down = false; await p.reload(); await K.enter(); await until(async () => me()?.save?.pearl === was + 790, 'отложенная покупка не пришла'); await until(async () => (await K.log()).includes('consume tok2'), 'отложенная покупка не погашена'); step('сбой у Google: покупка дождалась и пришла при входе');
  };
  // ── Сборка для RuStore и сайта: кассы внутри нет ──
  const other = async () => { const p = await open(''), K = kit(p); await p.evaluate((s) => { localStorage.setItem('priboy.save.v1', JSON.stringify(s)); localStorage.setItem('priboy.set.v1', JSON.stringify({ quality: 'low', auto: false })); }, seed); await p.reload(); await K.enter(); await K.shop(); assert(!(await p.$('[data-a^="buy:"]')) && /продаётся в онлайне/.test(await K.text())); assert(!(await K.log()).some((x) => /purchase|prices/.test(x))); step('сборка без кассы: жемчуг за деньги только в онлайне'); };
  for (const [k, f] of Object.entries({ play, other, online })) if (!process.argv[2] || process.argv[2] === k) await f(); // по очереди: три города сразу медленной машине не под силу
  assert.deepEqual(bad, []); step('ошибок нет'); await b.close(); srv.close(); await S.close(); await G.close(); fs.rmSync(data, { recursive: true, force: true }); process.exit(0);
})().catch((e) => { console.error('ОШИБКА', e.message); process.exit(1); });
