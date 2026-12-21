// Миша — главный герой. Внешность одинаковая во всех сценах:
// платиновый кок с тёмными корнями и тёмными выбритыми висками, янтарные глаза, веснушки, щербинка;
// горчичный жилет-пуховик, лиловое худи, золотая цепочка, чёрные джоггеры с белой лампасой,
// белые кроссовки с оранжевой подошвой, чёрные часы на левой руке.

const MS = {
  skin: '#f6cfa8', blond: '#f4ead0', blondL: '#ffffff', blondD: '#cdbf94', root: '#5a4030', side: '#3b2a22',
  vest: '#e6b42e', vestD: '#b8861c', hood: '#b9a0e8', hoodD: '#8d74c4', jog: '#22232b', stripe: '#ffffff',
  shoe: '#ffffff', sole: '#ff7a1a', chain: '#ffd23a', eye: '#c98a2a',
};

// голова; (0,0) — центр головы
function mishaHead(t, p = {}) {
  const skin = MS.skin, jaw = p.jaw || 0, seed = p.seed || 0;
  // выбритые тёмные виски
  ell(-50, -26, 22, 40, 0.2); ol(MS.side, 4); ell(50, -26, 22, 40, -0.2); ol(MS.side, 4);
  // уши
  ell(-62, 10, 13, 19, -0.2); ol(skin, 4); ell(62, 10, 13, 19, 0.2); ol(skin, 4);
  // лицо: овал с острым подбородком
  ctx.beginPath(); ctx.moveTo(-56, -26);
  ctx.bezierCurveTo(-60, 30 + jaw * 40, -30, 70 + jaw * 100, 0, 84 + jaw * 110);
  ctx.bezierCurveTo(30, 70 + jaw * 100, 60, 30 + jaw * 40, 56, -26);
  ctx.bezierCurveTo(52, -66, -52, -66, -56, -26); ol(skin);
  // веснушки
  for (let i = 0; i < 9; i++) { const a = R(i * 3) - 0.5; ell(a * 70 + (i % 2 ? 6 : -6), 22 + R(i * 7) * 12, 2.4, 2.4); ctx.fillStyle = 'rgba(190,110,60,.55)'; ctx.fill(); }
  // кок: тёмные корни у лба и большая платиновая волна вперёд
  const up = p.hairUp || 0, sw = Math.sin(t * 4 + seed) * 3 + (p.hairWind || 0);
  ctx.beginPath(); ctx.moveTo(-50, -40); ctx.quadraticCurveTo(-10, -70, 46, -46); ctx.lineTo(44, -34); ctx.quadraticCurveTo(0, -56, -48, -30); ctx.closePath(); ol(MS.root, 4);
  ctx.save(); ctx.translate(0, -up * 20);
  ctx.beginPath(); ctx.moveTo(-48, -42);
  ctx.bezierCurveTo(-60, -110, -10, -150 - up * 20, 40 + sw, -140 - up * 30);
  ctx.bezierCurveTo(80 + sw, -134, 92 + sw, -96, 66 + sw, -70);
  ctx.bezierCurveTo(60, -86, 42, -84, 36, -66);
  ctx.bezierCurveTo(20, -60, 0, -56, -20, -50);
  ctx.closePath(); ol(MS.blond);
  ctx.beginPath(); ctx.moveTo(-30, -60); ctx.bezierCurveTo(-30, -110, 10, -130, 50 + sw, -124); ctx.lineWidth = 5; ctx.strokeStyle = MS.blondL; ctx.lineCap = 'round'; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-14, -56); ctx.bezierCurveTo(-6, -96, 30, -112, 66 + sw, -96); ctx.lineWidth = 4; ctx.strokeStyle = MS.blondD; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-42, -48); ctx.bezierCurveTo(-46, -80, -30, -100, -8, -112); ctx.lineWidth = 4; ctx.strokeStyle = MS.blondD; ctx.stroke();
  ctx.restore();
  // глаза — большие янтарные
  const ex = p.eyeX || 0, ey = p.eyeY || 0, big = p.eyeBig || 1, pup = p.pupil === undefined ? 1 : p.pupil;
  if (p.shades) {
    rr(-52, -22, 46, 30, 10); ol('#151520', 5); rr(6, -22, 46, 30, 10); ol('#151520', 5); line([-6, -12, 6, -12], 5, INK);
    ctx.beginPath(); ctx.moveTo(-44, -16); ctx.lineTo(-30, -16); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -16); ctx.lineTo(28, -16); ctx.stroke();
  } else [-1, 1].forEach(k => {
    const cx = k * 25, cy = -6;
    const blink = !p.noBlink && big < 1.2 && ((t + seed * 1.3) % 3.1) < 0.09;
    if (p.closed || blink) { ctx.beginPath(); ctx.arc(cx, cy, 16, 0.2, Math.PI - 0.2); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); return; }
    if (p.squint) { ctx.beginPath(); ctx.arc(cx, cy + 8, 16, Math.PI + 0.3, -0.3); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); return; }
    ell(cx, cy, 21 * big, 24 * big); ol('#ffffff', 5);
    if (pup > 0.05) {
      const ir = 13 * pup;
      ell(cx + ex * 7, cy + ey * 8, ir, ir * 1.08); ctx.fillStyle = MS.eye; ctx.fill();
      ell(cx + ex * 7, cy + ey * 8, ir * 0.5, ir * 0.55); ctx.fillStyle = INK; ctx.fill();
      ell(cx + ex * 7 + 4 * pup, cy + ey * 8 - 5 * pup, 3.5 * pup + 1, 3.5 * pup + 1); ctx.fillStyle = '#fff'; ctx.fill();
      if (p.money) text('₽', cx + ex * 7, cy + ey * 8 + 1, 18, '#ffe14d', INK, 'center', 3);
    } else { ell(cx + ex * 7, cy + ey * 8, 3, 3); ctx.fillStyle = INK; ctx.fill(); }
    if (p.lid) { ctx.save(); ell(cx, cy, 21 * big, 24 * big); ctx.clip(); ctx.fillStyle = skin; ctx.fillRect(cx - 30, cy - 30, 60, 50 * p.lid); ctx.restore(); line([cx - 22, cy - 26 + 50 * p.lid, cx + 22, cy - 26 + 50 * p.lid], 5, INK); }
  });
  // густые тёмные брови
  const b = p.brow || 0, rz = p.raise || 0;
  [-1, 1].forEach(k => { const u = rz + (k === 1 ? (p.raiseR || 0) : 0); line([k * 46, -36 - u * 16 + b * 8, k * 10, -40 - u * 20 - b * 12], 12, '#3b2a22'); });
  // нос
  ctx.beginPath(); ctx.moveTo(-2, 4); ctx.quadraticCurveTo(10, 22, -4, 26); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  // рот (щербинка между передними зубами)
  const my = 48 + jaw * 60, m = p.mouth || 'grin';
  const teeth = (w, y) => { rr(-w, y, w * 2, 11, 3); ctx.fillStyle = '#fff'; ctx.fill(); line([0, y, 0, y + 11], 3, INK); };
  if (m === 'grin') { ctx.beginPath(); ctx.moveTo(-30, my - 10); ctx.quadraticCurveTo(4, my + 26, 32, my - 14); ctx.quadraticCurveTo(0, my - 2, -30, my - 10); ol('#6a1f1f', 5); teeth(13, my - 7); }
  else if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(-18, my); ctx.quadraticCurveTo(8, my + 6, 28, my - 12); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'smile') { ctx.beginPath(); ctx.arc(0, my - 12, 22, 0.35, Math.PI - 0.35); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'laugh') { ctx.beginPath(); ctx.moveTo(-30, my - 10); ctx.lineTo(30, my - 10); ctx.quadraticCurveTo(26, my + 30, 0, my + 32); ctx.quadraticCurveTo(-26, my + 30, -30, my - 10); ol('#6a1f1f', 5); teeth(14, my - 10); ell(0, my + 20, 12, 7); ctx.fillStyle = '#e0605a'; ctx.fill(); }
  else if (m === 'o') { ell(0, my + 2, 10, 13); ol('#6a1f1f', 5); }
  else if (m === 'open') { ell(0, my + 4, 18, 16); ol('#6a1f1f', 5); teeth(8, my - 10); }
  else if (m === 'scream') { ell(0, my + 10 + jaw * 10, 24, 30 + jaw * 40); ol('#6a1f1f', 5); teeth(10, my - 18); ell(0, my + 30 + jaw * 40, 13, 8); ctx.fillStyle = '#e0605a'; ctx.fill(); }
  else if (m === 'sad') { ctx.beginPath(); ctx.arc(0, my + 14, 17, Math.PI + 0.45, -0.45); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'wavy') { line([-20, my, -10, my - 5, 0, my, 10, my - 5, 20, my], 5, INK); }
  else line([-14, my, 14, my], 5, INK);
  if (p.sweat) { const sy = -30 + ((t * 0.8) % 1) * 30; ctx.beginPath(); ctx.moveTo(62, sy - 14); ctx.quadraticCurveTo(72, sy + 6, 62, sy + 8); ctx.quadraticCurveTo(52, sy + 6, 62, sy - 14); ol('#bfe6ff', 3); }
}

// реквизит в руке (h — кисть)
function mProp(t, name, h, p = {}) {
  const [x, y] = h;
  if (name === 'cup') cupSmall(x + 4, y + 10, 1.0);
  else if (name === 'card') { ctx.save(); ctx.translate(x + 10, y - 20); ctx.rotate(-0.3); rr(-34, -22, 68, 44, 6); ol('#1f2b4a', 4); rr(-26, -10, 16, 12, 2); ctx.fillStyle = '#ffd23a'; ctx.fill(); ctx.restore(); }
  else if (name === 'phone') { ctx.save(); ctx.translate(x + 8, y - 30); ctx.rotate(-0.15); phoneObj(t, 0, 0, 0.42, { back: p.phoneBack }); ctx.restore(); }
  else if (name === 'broom') { broomObj(t, x, y + 120, 0.55, 0); }
  else if (name === 'key') { ctx.save(); ctx.translate(x + 6, y - 14); rr(-14, -20, 28, 36, 10); ol('#ff7a1a', 4); line([0, 16, 0, 40], 6, '#999'); ctx.restore(); }
}

// Миша. (x,y) — таз. p: s, flip, rot, lean, sit, walk, walkAmp, legs, hands, prop, prop2, shades, …
function misha(t, x, y, p = {}) {
  const s = p.s || 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || 0); ctx.scale(s * (p.flip ? -1 : 1), s * (p.squashY || 1));
  const wk = p.walk || 0;
  [-1, 1].forEach(k => {
    let fx, fy, kx, ky;
    if (p.sit) { kx = k * 30 + 80; ky = 4; fx = k * 28 + 86; fy = 120; }
    else { const sw = Math.sin(wk + (k > 0 ? Math.PI : 0)) * (p.walkAmp || 0); fx = k * 28 + sw * 50; fy = 214 - Math.max(0, -Math.cos(wk + (k > 0 ? Math.PI : 0))) * 24 * (p.walkAmp || 0); kx = (k * 22 + fx) / 2 + sw * 12; ky = 108; }
    if (p.legs) { const L = p.legs[k > 0 ? 1 : 0]; fx = L[0]; fy = L[1]; kx = (k * 22 + fx) / 2 + k * 10; ky = fy / 2; }
    thick([k * 22, 0, kx, ky, fx, fy - 16], 34, MS.jog);
    line([k * 22 + k * 14, 4, kx + k * 14, ky, fx + k * 12, fy - 22], 5, MS.stripe);
    ctx.save(); ctx.translate(fx, fy); rr(-26, -20, 64, 32, 16); ol(MS.shoe, 5); rr(-28, 6, 68, 12, 6); ol(MS.sole, 4); if (!p.shade) line([-8, -12, 14, -12], 3, '#d0d0d0'); ctx.restore();
  });
  ctx.rotate(p.lean || 0);
  const br = Math.sin(t * 2.8 + (p.seed || 0)) * 2.4 + (p.bob || 0);
  ctx.translate(0, -br);
  // лиловое худи
  ctx.beginPath(); ctx.moveTo(-62, 16); ctx.lineTo(62, 16); ctx.lineTo(56, -160); ctx.quadraticCurveTo(0, -184, -56, -160); ctx.closePath(); ol(MS.hood);
  rr(-40, -40, 80, 36, 12); ol(MS.hoodD, 4); // карман-кенгуру
  // горчичный жилет-пуховик (стёганый)
  ctx.beginPath(); ctx.moveTo(-66, 10); ctx.lineTo(-20, 10); ctx.lineTo(-24, -166); ctx.quadraticCurveTo(-50, -170, -60, -150); ctx.closePath(); ol(MS.vest);
  ctx.beginPath(); ctx.moveTo(66, 10); ctx.lineTo(20, 10); ctx.lineTo(24, -166); ctx.quadraticCurveTo(50, -170, 60, -150); ctx.closePath(); ol(MS.vest);
  for (let i = 0; i < 5; i++) { const yy = -130 + i * 30; line([-62, yy, -24, yy + 2], 3, MS.vestD); line([24, yy + 2, 62, yy], 3, MS.vestD); }
  if (!p.shade) { ctx.beginPath(); ctx.ellipse(-30, -150, 12, 6, 0.4, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
  line([-10, -160, -12, -110], 3, '#ffffff'); line([10, -160, 12, -110], 3, '#ffffff'); }
  ctx.beginPath(); ctx.arc(0, -168, 26, 0.35, Math.PI - 0.35); ctx.lineWidth = 4; ctx.strokeStyle = MS.chain; ctx.stroke();
  const L = p.hands || [[-84, -10], [84, -10]];
  const arm = (sx, h, k) => { const mx = (sx + h[0]) / 2 + k * 20, my = (-146 + h[1]) / 2 + 14; thick([sx, -146, mx, my, h[0], h[1]], 26, MS.hood); };
  thick([0, -160, 0, -196], 20, MS.skin);
  ctx.save(); ctx.translate(0, -186 + (p.headDY || 0)); ctx.rotate(p.headRot || 0); const hs = p.headS || 1; ctx.scale(hs, hs); ctx.translate(p.headDX || 0, -84);
  if (p.headFn) p.headFn(t, p); else mishaHead(t, p);
  ctx.restore();
  arm(-52, L[0], -1); arm(52, L[1], 1);
  ell(L[0][0], L[0][1], 15, 15); ol(MS.skin, 5); ell(L[1][0], L[1][1], 15, 15); ol(MS.skin, 5);
  if (!p.shade) { rr(L[0][0] - 14, L[0][1] - 30, 28, 14, 4); ol('#151520', 3); } // часы на левой руке
  if (p.thumb) { ell(L[1][0], L[1][1] - 22, 7, 14); ol(MS.skin, 4); }
  if (p.prop) mProp(t, p.prop, L[1], p);
  if (p.prop2) mProp(t, p.prop2, L[0], p);
  ctx.restore();
}
