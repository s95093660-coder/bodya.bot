// clean frames (no subtitles) from the film: node grab.mjs OUTDIR t1 t2 ...
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const [out, ...ts] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.wav': 'audio/wav' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;
const browser = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.goto(`http://127.0.0.1:${port}/reel/index.html?render=1&blur=0&fps=30&format=9x16&w=1080&h=1920`);
await page.waitForFunction(() => window.filmReady === true, null, { timeout: 120000 });
await page.evaluate(() => { window.NOSUBS = true; });
fs.mkdirSync(out, { recursive: true });
for (const t of ts) {
  const data = await page.evaluate((t) => { window.seek(Number(t)); return document.getElementById('film').toDataURL('image/png'); }, t);
  fs.writeFileSync(path.join(out, `c${t}.png`), Buffer.from(data.split(',')[1], 'base64'));
  console.log(t);
}
await browser.close(); server.close();
