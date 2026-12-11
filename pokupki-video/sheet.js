// Контактный лист: node sheet.js out.png t1 t2 ...
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const [out, ...ts] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type()==='error' && errs.push(m.text()));
  await p.goto('file://' + path.join(__dirname, 'index.html'));
  const imgs = [];
  for (const t of ts) imgs.push(await p.evaluate(t => frame(+t, 0.8), t));
  const html = `<body style="margin:0;background:#222;display:flex;flex-wrap:wrap;width:${180*6}px">` + imgs.map((s,i)=>`<div style="position:relative"><img src="${s}" width=180 height=320><b style="position:absolute;left:4px;top:2px;color:#0f0;font:14px sans-serif">${ts[i]}</b></div>`).join('') + '</body>';
  const q = await b.newPage({ viewport: { width: 1080, height: 320 * Math.ceil(ts.length / 6) } });
  await q.setContent(html); await q.screenshot({ path: out });
  console.log(errs.join('\n') || 'no errors'); await b.close();
})();
