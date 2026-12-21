// Контактный лист: node sheet.js out.png t1 t2 ...  (кадры 9:16, по 6 в ряд)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
(async () => {
  const [out, ...ts] = process.argv.slice(2); const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 400, height: 400 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`http://localhost:${port}/index.html`); setTimeout(() => { console.log('HANG', errs.join('\n')); process.exit(1); }, 150000).unref(); await p.waitForFunction('window.ready', null, { timeout: 600000 });
  if (process.env.NOSUB) await p.evaluate(() => window.NOSUB = 1); const imgs = []; for (const t of ts) imgs.push(await p.evaluate(t => frame(+t, 0.85), t));
  const cols = Math.min(6, ts.length), html = `<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;width:${270 * cols}px">` + imgs.map((s, i) => `<div style="position:relative"><img src="${s}" width=270 height=480><b style="position:absolute;left:4px;top:2px;color:#0f0;font:16px sans-serif">${ts[i]}</b></div>`).join('') + '</body>';
  const q = await b.newPage({ viewport: { width: 270 * cols, height: 480 * Math.ceil(ts.length / cols) } }); await q.setContent(html); await q.screenshot({ path: out });
  console.log(errs.join('\n') || 'no errors'); await b.close(); srv.close();
})();
