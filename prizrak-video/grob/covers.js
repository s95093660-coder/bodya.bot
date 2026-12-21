// node covers.js — аватарка и баннер
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage(); p.on('pageerror', e => console.error('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction('window.ready', null, { timeout: 120000 });
  await p.addScriptTag({ path: path.join(__dirname, 'covers_draw.js') });
  for (const [fn, out] of [['avatar', 'avatar.png'], ['banner', 'banner.png']]) {
    const d = await p.evaluate(fn => window[fn](), fn);
    fs.writeFileSync(path.join(__dirname, '..', out), Buffer.from(d.split(',')[1], 'base64'));
  }
  await b.close(); srv.close(); console.log('ok');
})();
