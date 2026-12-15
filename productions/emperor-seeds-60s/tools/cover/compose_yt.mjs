// YouTube Shorts thumbnail: one clean frame (emperor beside the crying boy and his pot of bare soil),
// question title over the palace, arrow to the boy. node compose_yt.mjs frame.png out.png
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
const [framePng, out] = process.argv.slice(2);
const HTML = `<html><head><style>
@font-face{font-family:Display;src:url(/reel/fonts/display.woff2)}
@font-face{font-family:Display;src:url(/reel/fonts/display-latin.woff2)}
</style></head><body><canvas id=c width=1080 height=1920></canvas></body></html>`;
const server = http.createServer((req, res) => {
  if (req.url === '/__cover') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(HTML); }
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': 'font/woff2' }); fs.createReadStream(p).pipe(res);
}).listen(0);
const browser = await chromium.launch({ args: ['--font-render-hinting=none'] });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/__cover`);
const png = await page.evaluate(async (src) => {
  await document.fonts.load('900 100px Display', 'ПОЧЕМУ ОН НАСЛЕДНИК');
  await document.fonts.load('900 100px Display', '?!');
  const img = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = src; });
  const c = document.getElementById('c').getContext('2d'), W = 1080, INK = '#141414', GOLD = '#FFD23F';
  c.drawImage(img, 0, 0);
  // deepen the palace behind the title a little so the white line holds
  const g = c.createLinearGradient(0, 0, 0, 720); g.addColorStop(0, 'rgba(20,0,0,0.38)'); g.addColorStop(1, 'rgba(20,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, 720);
  const outlined = (s, x, y, size, fill, sw = 0.15) => {
    c.font = `900 ${size}px Display`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowOffsetY = size * 0.07; c.shadowBlur = size * 0.1;
    c.lineWidth = size * sw * 2; c.strokeStyle = INK; c.strokeText(s, x, y); c.restore();
    c.fillStyle = fill; c.fillText(s, x, y);
  };
  const fit = (s, size, max) => { c.font = `900 ${size}px Display`; const w = c.measureText(s).width; return w > max ? Math.floor(size * max / w) : size; };
  c.save(); c.translate(W / 2, 330); c.rotate(-0.07);
  outlined('ПОЧЕМУ', 0, -118, fit('ПОЧЕМУ', 210, 940), GOLD);
  outlined('ОН?!', 0, 105, fit('ОН?!', 330, 900), '#FFFFFF');
  c.restore();
  // arrow from the title down to the boy
  const P0 = [300, 585], P1 = [95, 760], P2 = [170, 950];
  const ang = Math.atan2(P2[1] - P1[1], P2[0] - P1[0]);
  const head = (grow) => {
    const L = 78 + grow, Wd = 52 + grow; c.beginPath();
    c.moveTo(P2[0] + Math.cos(ang) * (20 + grow * 0.6), P2[1] + Math.sin(ang) * (20 + grow * 0.6));
    c.lineTo(P2[0] - Math.cos(ang) * L + Math.cos(ang + Math.PI / 2) * Wd, P2[1] - Math.sin(ang) * L + Math.sin(ang + Math.PI / 2) * Wd);
    c.lineTo(P2[0] - Math.cos(ang) * L - Math.cos(ang + Math.PI / 2) * Wd, P2[1] - Math.sin(ang) * L - Math.sin(ang + Math.PI / 2) * Wd);
    c.closePath();
  };
  const shaft = () => { c.beginPath(); c.moveTo(...P0); c.quadraticCurveTo(...P1, P2[0] - Math.cos(ang) * 60, P2[1] - Math.sin(ang) * 60); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowOffsetY = 8; c.shadowBlur = 12;
  c.strokeStyle = INK; c.lineWidth = 50; shaft(); c.stroke(); head(16); c.fillStyle = INK; c.fill(); c.restore();
  c.strokeStyle = GOLD; c.lineWidth = 26; shaft(); c.stroke(); head(0); c.fillStyle = GOLD; c.fill();
  // badge with a crown, kept above the bottom fifth (Shorts shelf draws its title and views there)
  const badge = (x, y, label) => {
    c.font = `900 52px Display`; const tw = c.measureText(label).width, w = tw + 146, h = 94;
    // speech tail pointing left at the boy, so the label is his
    const tail = () => { c.beginPath(); c.moveTo(x + 34, y - 20); c.lineTo(x - 30, y + 14); c.lineTo(x + 34, y + 24); c.closePath(); };
    c.save(); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowOffsetY = 8; c.shadowBlur = 14;
    c.beginPath(); c.roundRect(x, y - h / 2, w, h, h / 2); c.fillStyle = '#fff'; c.fill(); tail(); c.fill(); c.restore();
    c.lineWidth = 14; c.strokeStyle = INK; tail(); c.stroke();
    c.lineWidth = 7; c.beginPath(); c.roundRect(x, y - h / 2, w, h, h / 2); c.stroke();
    c.fillStyle = '#fff'; tail(); c.fill();
    const cx = x + 54; c.beginPath(); c.arc(cx, y, 36, 0, Math.PI * 2); c.fillStyle = '#E8A317'; c.fill();
    c.lineWidth = 4; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.moveTo(cx - 21, y + 13); c.lineTo(cx - 23, y - 12); c.lineTo(cx - 10, y); c.lineTo(cx, y - 18);
    c.lineTo(cx + 10, y); c.lineTo(cx + 23, y - 12); c.lineTo(cx + 21, y + 13); c.closePath();
    c.fillStyle = '#fff'; c.fill(); c.lineWidth = 3; c.strokeStyle = INK; c.stroke();
    c.fillStyle = INK; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(label, cx + 52, y + 3);
  };
  badge(420, 1330, 'НАСЛЕДНИК');
  return c.canvas.toDataURL('image/png');
}, 'data:image/png;base64,' + fs.readFileSync(framePng).toString('base64'));
fs.writeFileSync(out, Buffer.from(png.split(',')[1], 'base64'));
await browser.close(); server.close();
console.log(out);
