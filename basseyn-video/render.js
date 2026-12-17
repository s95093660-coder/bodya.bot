// Рендер в MP4 (без звука): node render.js out.mp4 [from] [to]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const { spawn } = require('child_process');
const mime = { '.js': 'text/javascript', '.html': 'text/html', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); s.end(d); }); }).listen(0);
(async () => {
  const out = process.argv[2], fps = 30, from = +(process.argv[3] || 0), to = +(process.argv[4] || JSON.parse(fs.readFileSync(path.join(__dirname, 'timeline.json'))).dur);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-vf', 'scale=1080:1920:flags=lanczos', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } }); p.on('pageerror', e => console.error('ERR', e.message));
  await p.goto(`http://localhost:${srv.address().port}/index.html`); await p.waitForFunction('window.ready', null, { timeout: 120000 });
  const n = Math.round((to - from) * fps), t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const d = await p.evaluate(t => frame(t, 0.95), from + i / fps);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.error('frame', i, '/', n, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); srv.close(); console.error('done');
})();
