// Обложки «В тюрьме время остановилось» 1080×1920 (текст в безопасной зоне TikTok 240–1680): node cover.js
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
const COVERS = [
  { out: 'oblozhka_tiktok.png', t: 3.21, plates: [
    ['ВРЕМЯ ОСТАНОВИЛОСЬ…', 330, 96, '#ffffff', '#C8232A', -0.03],
    ['ДЛЯ ВСЕХ, КРОМЕ НЕГО', 470, 84, '#FFE14A', '#17120e', 0.02],
    ['А ЗА СПИНОЙ СТОЯЛ…', 1440, 84, '#ffffff', '#17120e', -0.02],
    ['ОН САМ 😨', 1570, 110, '#3FE6FF', '#17120e', 0.02]] },
  { out: 'oblozhka_shorts.png', t: 58.24, plates: [
    ['«ТЫ ТОЖЕ ЗАМЕТИЛ,', 220, 84, '#ffffff', '#C8232A', -0.03],
    ['ЧТО ВРЕМЯ ВСТАЛО?»', 350, 90, '#FFE14A', '#17120e', 0.02],
    ['В ЭТОЙ ТЮРЬМЕ', 1500, 80, '#ffffff', '#17120e', -0.02],
    ['ВРЕМЯ НЕ ИДЁТ ⏳', 1620, 96, '#3FE6FF', '#17120e', 0.02]] },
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
      x.imageSmoothingQuality = 'high';
      if (c.shift) { const W = 1080 * c.sc, H = 1920 * c.sc, ox = (1080 - W) / 2; x.drawImage(img, ox, c.shift, W, H);
        const d = x.getImageData(0, c.shift + 30, 1080, 1).data; let r = 0, g = 0, bb = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; bb += d[i + 2]; } const n = d.length / 4; r = r / n | 0; g = g / n | 0; bb = bb / n | 0;
        const sg = x.createLinearGradient(0, 0, 0, c.shift + 160); sg.addColorStop(0, `rgb(${r * 0.55 | 0},${g * 0.55 | 0},${bb * 0.7 | 0})`); sg.addColorStop((c.shift + 20) / (c.shift + 160), `rgba(${r},${g},${bb},1)`); sg.addColorStop(1, `rgba(${r},${g},${bb},0)`); x.fillStyle = sg; x.fillRect(0, 0, 1080, c.shift + 160);
        for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + (i * 37 % 10) / 15})`; x.beginPath(); x.arc((i * 263) % 1080, (i * 151) % (c.shift + 60), 1 + (i % 3), 0, 7); x.fill(); } }
      else x.drawImage(img, 0, 0, 1080, 1920);
      // затемнение сверху и снизу под текст
      for (const [y0, y1, a0, a1] of (c.shift ? [[0, 560, 0.5, 0], [1150, 1920, 0, 0.65]] : [[0, 640, 0.55, 0], [1300, 1920, 0, 0.6]])) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(10,6,2,${a0})`); g.addColorStop(1, `rgba(10,6,2,${a1})`); x.fillStyle = g; x.fillRect(0, y0, 1080, y1 - y0); }
      for (let [s, y, size, fill, bg, rot] of c.plates) {
        x.save(); x.translate(540, y); x.rotate(rot); x.font = `900 ${size}px Subs`; { const mw = x.measureText(s).width; if (mw > 800) { size = Math.floor(size * 800 / mw); x.font = `900 ${size}px Subs`; } } x.textAlign = 'center'; x.textBaseline = 'middle';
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
