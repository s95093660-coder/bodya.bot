// Сборка для Яндекс Игр с подставным SDK: реклама, покупки, облако, таблица лидеров.
// Запуск: npm run build:yandex && node tests/e2e/yandex.cjs
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const DIR = path.resolve(__dirname, '../../dist/yandex'), TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };

/** Подставной SDK: ведёт журнал и хранит «облако» и «кассу» между перезагрузками. */
function sdk() {
  const L = (window.__log = []), db = () => JSON.parse(sessionStorage.getItem('ya') || '{"cloud":null,"bought":[],"n":0}'), put = (d) => sessionStorage.setItem('ya', JSON.stringify(d)), say = (...a) => L.push(a.join(' '));
  window.__ya = { db, put, failConsume: false };
  window.YaGames = { init: async () => (say('init'), {
    features: { LoadingAPI: { ready: () => say('ready') }, GameplayAPI: { start: () => say('play'), stop: () => say('pause') } },
    getPlayer: async () => ({ getData: async () => { say('getData'); const c = db().cloud; return c ? { save: c } : {}; }, setData: async (d, flush) => { say('setData', !!flush); const x = db(); x.cloud = d.save; put(x); }, getName: () => 'Гость' }),
    getPayments: async () => ({
      getCatalog: async () => [{ id: 'pearl_80', price: '79 ₽' }], getPurchases: async () => (say('getPurchases'), db().bought),
      purchase: async ({ id }) => { const d = db(), p = { productID: id, purchaseToken: 'tok' + ++d.n }; d.bought.push(p); put(d); say('purchase', id); return p; },
      consumePurchase: async (t) => { say('consume', t); if (window.__ya.failConsume) throw new Error('нет связи'); const d = db(); d.bought = d.bought.filter((p) => p.purchaseToken !== t); put(d); },
    }),
    leaderboards: { setScore: async (n, v) => say('score', n, v) },
    adv: {
      showRewardedVideo: ({ callbacks: c }) => { say('rewarded'); c.onOpen?.(); window.__sound = window.__ctx?.state; setTimeout(() => { c.onRewarded(); c.onClose(); }, 300); },
      showFullscreenAdv: ({ callbacks: c }) => { say('fullscreen'); c.onOpen?.(); setTimeout(() => c.onClose(true), 300); },
    },
  }) };
}
(async () => {
  assert(fs.existsSync(DIR + '/index.html'), 'сначала собери: npm run build:yandex');
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; if (u === '/sdk.js') return r.writeHead(200, { 'Content-Type': 'text/javascript' }).end(`(${sdk})();`); const f = path.join(DIR, u === '/' ? 'index.html' : path.normalize(u)); if (!f.startsWith(DIR) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f)); }).listen(0);
  await new Promise((r) => srv.once('listening', r)); const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), bad = [], out = [];
  p.on('pageerror', (e) => bad.push(e.message)); p.on('request', (r) => { if (!r.url().startsWith(url) && !/^(data|blob):/.test(r.url())) out.push(r.url()); });
  const log = () => p.evaluate(() => window.__log), save = () => p.evaluate(() => JSON.parse(localStorage.getItem('priboy.save.v1'))), cloud = () => p.evaluate(() => JSON.parse(window.__ya.db().cloud)), step = (n) => console.log('ok  ' + n);
  const until = async (f, why, ms = 30000) => { const T = Date.now() + ms; for (;;) { if (await f()) return; assert(Date.now() < T, why); await new Promise((r) => setTimeout(r, 100)); } };
  const enter = async () => { await p.waitForSelector('.title [data-k=go]', { timeout: 60000 }); await p.waitForTimeout(700); await p.click('.title [data-k=go]'); await p.waitForSelector('.title', { state: 'detached', timeout: 30000 }); await p.waitForTimeout(1500); };
  const seed = { v: 1, name: 'Саша Бриз', made: true, story: 14, xp: 30000, rub: 50000, pearl: 10, cars: [{ id: 'volna', paint: '#d8c79a', plate: 'М017ОР', rim: 0, spoiler: 0, neon: '', kit: 0, parts: { engine: 0, gear: 0, grip: 0, brake: 0 }, fuel: 0.6, hp: 82, km: 41 }], active: 0, last: Date.now() };

  // сохранение из облака новее, чем на устройстве
  await p.goto(url); await p.evaluate((s) => { window.__ya.put({ cloud: JSON.stringify({ ...s, name: 'Из Облака' }), bought: [{ productID: 'pearl_80', purchaseToken: 'old1' }], n: 0 }); localStorage.setItem('priboy.save.v1', JSON.stringify({ ...s, last: s.last - 9e6 })); localStorage.setItem('priboy.set.v1', JSON.stringify({ quality: 'low', auto: false })); }, seed); await p.reload();
  await p.waitForSelector('.title [data-k=go]', { timeout: 60000 }); await until(async () => (await log()).includes('ready'), 'LoadingAPI.ready не вызван'); step('SDK запущен, игра сообщила о готовности');
  await until(async () => (await log()).includes('consume old1'), 'неполученная покупка не погашена'); assert.equal((await save()).name, 'Из Облака'); assert.equal((await save()).pearl, 170, 'первая покупка удваивается: 10 + 80 + 80'); const L = await log(); assert(L.indexOf('setData true') < L.indexOf('consume old1'), 'покупку погасили до записи в облако'); assert.equal((await cloud()).pearl, 170); step('взято сохранение из облака; оплаченная раньше покупка выдана, записана и погашена');
  await enter(); await until(async () => (await log()).includes('play'), 'GameplayAPI.start не вызван'); step('старт игрового процесса отмечен');

  // покупка из магазина
  await p.tap('[data-h=phone]').catch(() => undefined); await p.waitForTimeout(500); const shop = await p.$('text=Жемчуг'); assert(shop, 'в телефоне нет магазина'); await shop.click(); await p.waitForTimeout(600);
  const buy = await p.$('[data-a="buy:pearl_80"]'); assert(buy, 'нет кнопки покупки'); await buy.click(); await until(async () => (await log()).includes('consume tok1'), 'покупка не погашена'); assert.equal((await save()).pearl, 250); assert.equal((await cloud()).pearl, 250); step('покупка: жемчуг выдан, облако записано, покупка погашена');

  // связь пропала между выдачей и гашением: второй раз не начисляется
  await p.evaluate(() => { window.__ya.failConsume = true; }); await (await p.$('[data-a="buy:pearl_80"]')).click(); await until(async () => (await log()).includes('consume tok2'), 'покупку не пробовали погасить'); await p.waitForTimeout(400); assert.equal((await save()).pearl, 330);
  await p.reload(); await p.waitForSelector('.title [data-k=go]', { timeout: 60000 }); await until(async () => (await log()).includes('consume tok2'), 'при входе покупку не погасили'); await p.waitForTimeout(300); assert.equal((await save()).pearl, 330); assert.equal((await p.evaluate(() => window.__ya.db().bought.length)), 0); step('обрыв связи при покупке не удваивает жемчуг');

  // реклама за награду
  await enter(); await p.tap('[data-h=phone]').catch(() => undefined); await p.waitForTimeout(500); await (await p.$('text=Жемчуг')).click(); await p.waitForTimeout(500); const ad = await p.$('[data-a="ad"]'); assert(ad, 'нет кнопки рекламы'); const was = await save(); await ad.click(); await until(async () => (await log()).includes('rewarded'), 'реклама не открылась'); await until(async () => (await save()).rub > was.rub, 'награда не пришла', 6000); step('реклама за награду: ролик показан, рубли начислены');

  assert.deepEqual(bad, []); assert.deepEqual(out, []); step('ошибок и чужих адресов нет'); console.log((await log()).join(' | ')); await b.close(); srv.close();
})().catch((e) => { console.error('ОШИБКА', e.message); process.exit(1); });
