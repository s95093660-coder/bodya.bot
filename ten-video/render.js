// Рендер кадров в MP4: node render.js out.mp4 [fps] [from] [to]
const { chromium } = require('playwright'); const path = require('path'); const { spawn } = require('child_process');
(async () => {
  const out = process.argv[2] || 'video.mp4', fps = +(process.argv[3] || 30), from = +(process.argv[4] || 0), to = +(process.argv[5] || 79.5);
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-vf', 'scale=1080:1920:flags=lanczos', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  const n = Math.round((to - from) * fps);
  for (let i = 0; i < n; i++) {
    const d = await p.evaluate(t => frame(t, 0.95), from + i / fps);
    const buf = Buffer.from(d.split(',')[1], 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 300 === 0) console.error('frame', i, '/', n);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
})();
