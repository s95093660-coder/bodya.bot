// Обложки рыцаря 1080×1920 без денег: node cover.js → oblozhka_tiktok.png, oblozhka_shorts.png
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const COVERS = [
  { out: 'oblozhka_tiktok.png', t: 2.7, plates: [
    ['НЕПОБЕДИМЫЙ РЫЦАРЬ', 120, 88, '#ffffff', '#d8352a', -0.03],
    ['ПРОТИВ МАЛЬЧИКА', 1440, 100, '#ffffff', '#17120e', 0.02],
    ['С ДЕРЕВЯННЫМ МЕЧОМ', 1590, 84, '#FFC14D', '#17120e', -0.02]] },
  { out: 'oblozhka_shorts.png', t: 25.8, plates: [
    ['ОН ПОБЕДИЛ ЕГО', 130, 100, '#ffffff', '#d8352a', -0.03],
    ['ДЕРЕВЯННЫМ МЕЧОМ!', 1560, 92, '#FFC14D', '#17120e', 0.02]] },
];
(async () => {
  const port = srv.address().port;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } }); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(`http://localhost:${port}/index.html`); await p.waitForFunction('window.ready', null, { timeout: 120000 });
  for (const c of COVERS) {
    const url = await p.evaluate(async c => {
      window.NOSUB = 1; const src = frame(c.t, 0.97);
      const img = new Image(); img.src = src; await img.decode();
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const x = cv.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, 1080, 1920);
      // затемнение сверху и снизу под текст
      for (const [y0, y1, a0, a1] of [[0, 640, 0.55, 0], [1300, 1920, 0, 0.6]]) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(10,6,2,${a0})`); g.addColorStop(1, `rgba(10,6,2,${a1})`); x.fillStyle = g; x.fillRect(0, y0, 1080, y1 - y0); }
      for (let [s, y, size, fill, bg, rot] of c.plates) {
        x.save(); x.translate(540, y); x.rotate(rot); x.font = `900 ${size}px Subs`; { const mw = x.measureText(s).width; if (mw > 880) { size = Math.floor(size * 880 / mw); x.font = `900 ${size}px Subs`; } } x.textAlign = 'center'; x.textBaseline = 'middle';
        const w = Math.min(1000, x.measureText(s).width + size * 0.8), h = size * 1.35;
        if (bg !== '#17120e') { x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.roundRect(-w / 2 + 8, -h / 2 + 10, w, h, 18); x.fill(); x.fillStyle = bg; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 18); x.fill(); }
        x.lineJoin = 'round'; x.lineWidth = size * 0.22; x.strokeStyle = '#17120e'; x.strokeText(s, 0, 2); x.fillStyle = fill; x.fillText(s, 0, 2); x.restore();
      }
      return cv.toDataURL('image/png');
    }, c);
    fs.writeFileSync(path.join(__dirname, c.out), Buffer.from(url.split(',')[1], 'base64'));
  }
  console.log(errs.join('\n') || 'no errors'); await b.close(); srv.close();
})();
