// TikTok cover for «Семечко императора»: two clean film frames on a diagonal, title in the film's display face.
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const [topPng, botPng, out] = process.argv.slice(2);
let HTML = '';
const server = http.createServer((req, res) => {
  if (req.url === '/__cover') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(HTML); }
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': p.endsWith('.woff2') ? 'font/woff2' : 'text/html' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
const page = await browser.newPage();
HTML = `<html><head><style>
@font-face{font-family:Display;src:url(/reel/fonts/display.woff2)}
@font-face{font-family:Display;src:url(/reel/fonts/display-latin.woff2)}
</style></head><body><canvas id=c width=1080 height=1920></canvas></body></html>`;
await page.goto(`http://127.0.0.1:${server.address().port}/__cover`);
const d = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const png = await page.evaluate(async ([a, b]) => {
  await document.fonts.load('900 100px Display', 'ПУСТОЙ ГОРШОК ПОДДЕЛКА НАСЛЕДНИК');
  const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
  const [top, bot] = await Promise.all([load(a), load(b)]);
  const c = document.getElementById('c').getContext('2d'), W = 1080, H = 1920, INK = '#141414';
  // bottom: the boy crying over his porcelain pot of bare soil
  c.drawImage(bot, 0, 0, 1080, 1560, 0, 360, 1080, 1560);
  // top: a child with a "perfect" flower still wearing its ¥9.99 price tag (clipped to a diagonal)
  c.save(); c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 870); c.lineTo(0, 990); c.closePath(); c.clip();
  c.drawImage(top, 0, 670, 1080, 1250, 0, 0, 1080, 1250); c.restore();
  // seam
  c.lineWidth = 16; c.strokeStyle = INK; c.beginPath(); c.moveTo(-10, 991); c.lineTo(W + 10, 869); c.stroke();
  c.lineWidth = 5; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-10, 1006); c.lineTo(W + 10, 884); c.stroke();
  const outlined = (s, x, y, size, fill, sw = 0.16) => {
    c.font = `900 ${size}px Display`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowOffsetY = size * 0.08; c.shadowBlur = size * 0.12;
    c.lineWidth = size * sw * 2; c.strokeStyle = INK; c.strokeText(s, x, y); c.restore();
    c.fillStyle = fill; c.fillText(s, x, y);
  };
  const fit = (s, size, max) => { c.font = `900 ${size}px Display`; const w = c.measureText(s).width; return w > max ? Math.floor(size * max / w) : size; };
  // title across the seam
  c.save(); c.translate(W / 2, 925); c.rotate(-0.112);
  outlined('ПУСТОЙ', 0, -76, fit('ПУСТОЙ', 172, 860), '#FFD23F');
  outlined('ГОРШОК', 0, 84, fit('ГОРШОК', 172, 920), '#FFFFFF');
  c.restore();
  // badges
  const badge = (x, y, label, col, mark, align) => {
    c.font = `900 50px Display`; const tw = c.measureText(label).width, w = tw + 140, h = 90;
    const x0 = align === 'left' ? x : x - w;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowOffsetY = 8; c.shadowBlur = 14;
    c.beginPath(); c.roundRect(x0, y - h / 2, w, h, h / 2); c.fillStyle = '#fff'; c.fill(); c.restore();
    c.lineWidth = 7; c.strokeStyle = INK; c.beginPath(); c.roundRect(x0, y - h / 2, w, h, h / 2); c.stroke();
    const cx = x0 + 52; c.beginPath(); c.arc(cx, y, 34, 0, Math.PI * 2); c.fillStyle = col; c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 10; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    if (mark === 'x') { c.moveTo(cx - 14, y - 14); c.lineTo(cx + 14, y + 14); c.moveTo(cx + 14, y - 14); c.lineTo(cx - 14, y + 14); }
    else { c.moveTo(cx - 16, y + 1); c.lineTo(cx - 5, y + 13); c.lineTo(cx + 17, y - 12); }
    c.stroke();
    c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, cx + 50, y + 3);
  };
  badge(W - 30, 110, 'ПОДДЕЛКА', '#E03A2A', 'x', 'right');
  badge(30, 1810, 'НАСЛЕДНИК', '#2DBE60', 'v', 'left');
  return c.canvas.toDataURL('image/png');
}, [d(topPng), d(botPng)]);
fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
await browser.close(); server.close();
console.log(out);
