// Персонаж Костя и его клоны. Подключается после lib.js и env.js. Все клоны рисуются этой же функцией:
// внешность одинаковая, характер — только поза, мимика, ритм и реквизит.

const KS = {
  skin: '#f4c9a0', hair: '#7a4426', hairL: '#a8643a', hairD: '#4e2a16',
  bomb: '#2fb5a8', bombD: '#1f857c', lin: '#ff8a2a', tee: '#f8f8f4', cargo: '#d8c39a', cargoD: '#b09a70',
  shoe: '#e0302e', sock: '#ffd23a',
};

// голова; (0,0) — центр головы
function kostyaHead(t, p = {}) {
  const skin = KS.skin, up = p.hairUp || 0, jaw = p.jaw || 0, seed = p.seed || 0;
  // кудри сзади (облако)
  const curls = [[-62, -30, 30], [-56, -66, 32], [-30, -92, 34], [6, -100, 36], [42, -90, 34], [64, -60, 32], [66, -24, 28], [-70, 4, 22], [72, 8, 20]];
  curls.forEach(([x, y, r], i) => { ell(x, y * (1 + up * 0.35), r, r); ol(KS.hair, 5); });
  // оттопыренные уши
  ell(-66, 12, 15, 20, -0.25); ol(skin, 4); ell(66, 12, 15, 20, 0.25); ol(skin, 4);
  ell(-66, 12, 6, 10, -0.25); ctx.fillStyle = 'rgba(200,110,90,.45)'; ctx.fill(); ell(66, 12, 6, 10, 0.25); ctx.fill();
  // лицо
  ctx.beginPath(); ctx.moveTo(-58, -14);
  ctx.bezierCurveTo(-62, 40 + jaw * 40, -32, 74 + jaw * 110, 0, 76 + jaw * 120);
  ctx.bezierCurveTo(32, 74 + jaw * 110, 62, 40 + jaw * 40, 58, -14);
  ctx.bezierCurveTo(56, -60, -56, -60, -58, -14); ol(skin);
  if (p.under) { ctx.save(); ctx.clip(); const g = ctx.createLinearGradient(0, 80, 0, -50); g.addColorStop(0, p.under); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-80, -70, 160, 220 + jaw * 120); ctx.restore(); }
  // ямочка на подбородке
  ctx.beginPath(); ctx.arc(0, 66 + jaw * 116, 5, 0.3, Math.PI - 0.3); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(120,60,40,.6)'; ctx.stroke();
  // чёлка-кудри спереди
  const fr = [[-50, -36, 20], [-26, -46, 22], [0, -50, 22], [26, -46, 22], [50, -36, 20]];
  fr.forEach(([x, y, r]) => { ell(x, y, r, r * 0.85); ol(KS.hair, 4); });
  fr.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x - 3, y - 2, r * 0.55, 3.6, 5.6); ctx.lineWidth = 4; ctx.strokeStyle = KS.hairL; ctx.stroke(); });
  // завиток-антенна
  const dr = p.droop || 0, sw = Math.sin(t * 5 + seed) * 0.12 + (p.antSwing || 0);
  ctx.save(); ctx.translate(8, -128 - up * 30); ctx.rotate(sw + dr * 2.2);
  ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-4, -20, 14, -40, 4, -56); ctx.bezierCurveTo(-6, -70, -26, -58, -16, -44);
  ctx.lineWidth = 15; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 8; ctx.strokeStyle = KS.hair; ctx.stroke();
  ctx.restore();
  // румянец
  ell(-38, 28, 11, 7); ctx.fillStyle = 'rgba(240,120,100,.4)'; ctx.fill(); ell(38, 28, 11, 7); ctx.fill();
  // огромные круглые зелёные глаза
  const ex = p.eyeX || 0, ey = p.eyeY || 0, big = p.eyeBig || 1, pup = p.pupil === undefined ? 1 : p.pupil, lid = p.lid || 0;
  [-1, 1].forEach(k => {
    const cx = k * 25, cy = -4;
    const autoBlink = !p.noBlink && big < 1.2 && ((t + seed * 1.7) % 3.4) < 0.1;
    if (p.closed || autoBlink) { line([cx - 18, cy + 2, cx + 18, cy + 2], 6, INK); return; }
    if (p.squint) { ctx.beginPath(); ctx.ellipse(cx, cy + 2, 20, 8, 0, Math.PI, 0); ol('#fff', 5); ell(cx + ex * 6, cy + 2, 5, 5); ctx.fillStyle = INK; ctx.fill(); line([cx - 22, cy - 4, cx + 22, cy - 4], 6, INK); return; }
    const tw = (p.twitch && k === 1) ? Math.sin(t * 60) * 0.18 : 0;
    ell(cx, cy, 23 * big, (24 + tw * 20) * big); ol('#ffffff', 5);
    if (pup > 0.05) {
      const ir = 13 * pup;
      ell(cx + ex * 8, cy + ey * 8, ir, ir); ctx.fillStyle = '#3fae5a'; ctx.fill();
      ell(cx + ex * 8, cy + ey * 8, ir * 0.45, ir * 0.45); ctx.fillStyle = INK; ctx.fill();
      ell(cx + ex * 8 + 4 * pup, cy + ey * 8 - 4 * pup, 3 * pup + 1, 3 * pup + 1); ctx.fillStyle = '#fff'; ctx.fill();
      if (p.money) { text('₽', cx + ex * 8, cy + ey * 8 + 1, 18, '#ffd23a', INK, 'center', 3); }
    } else { ell(cx + ex * 8, cy + ey * 8, 3, 3); ctx.fillStyle = INK; ctx.fill(); }
    if (lid > 0) { // полуприкрытые веки (лень, усталость)
      ctx.save(); ell(cx, cy, 23 * big, 24 * big); ctx.clip(); ctx.fillStyle = skin; ctx.fillRect(cx - 30, cy - 30, 60, 54 * lid); line([cx - 24, cy - 24 + 48 * lid, cx + 24, cy - 24 + 48 * lid], 5, INK); ctx.restore();
      if (p.bags) { ctx.beginPath(); ctx.arc(cx, cy + 20, 16, 0.4, Math.PI - 0.4); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(110,80,130,.6)'; ctx.stroke(); }
    }
  });
  // густые брови
  const b = p.brow || 0, rz = p.raise || 0;
  [-1, 1].forEach(k => { const u = (k === 1 ? (p.raiseR || 0) : 0) + rz; line([k * 48, -36 - u * 16 + b * 6, k * 10, -38 - u * 20 - b * 10], 13, KS.hairD); });
  // нос
  ctx.beginPath(); ctx.arc(0, 18, 7, 0.1, Math.PI - 0.1); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
  // рот
  const my = 42 + jaw * 60, m = p.mouth || 'smile';
  const chew = p.chew ? Math.abs(Math.sin(t * 12 + seed)) : 0;
  if (p.chew) { ell(-34, 34, 14 + chew * 4, 12 + chew * 3); ctx.fillStyle = 'rgba(240,150,120,.55)'; ctx.fill(); ell(34, 34, 14 + chew * 4, 12 + chew * 3); ctx.fill(); line([-14, my, 0, my + chew * 6, 14, my], 5, INK); }
  else if (m === 'smile') { ctx.beginPath(); ctx.arc(0, my - 12, 24, 0.3, Math.PI - 0.3); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'grin') { ctx.beginPath(); ctx.moveTo(-30, my - 8); ctx.quadraticCurveTo(0, my + 30, 30, my - 8); ctx.closePath(); ol('#fff', 5); }
  else if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(-16, my); ctx.quadraticCurveTo(6, my + 6, 24, my - 8); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'polite') { ctx.beginPath(); ctx.moveTo(-20, my - 2); ctx.quadraticCurveTo(0, my + 8, 20, my - 2); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'o') { ell(0, my + 2, 9, 12); ol('#5a1a1a', 5); }
  else if (m === 'open') { ell(0, my + 4, 18, 16); ol('#5a1a1a', 5); }
  else if (m === 'shout') { ctx.beginPath(); ctx.moveTo(-26, my - 6); ctx.lineTo(26, my - 6); ctx.quadraticCurveTo(22, my + 36, 0, my + 38); ctx.quadraticCurveTo(-22, my + 36, -26, my - 6); ol('#5a1a1a', 5); rr(-20, my - 6, 40, 9, 3); ctx.fillStyle = '#fff'; ctx.fill(); }
  else if (m === 'scream') { ell(0, my + 8 + jaw * 10, 26, 30 + jaw * 50); ol('#5a1a1a', 5); ell(0, my + 26 + jaw * 50, 14, 9); ctx.fillStyle = '#e0605a'; ctx.fill(); }
  else if (m === 'sad') { ctx.beginPath(); ctx.arc(0, my + 14, 18, Math.PI + 0.4, -0.4); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (m === 'yawn') { ell(0, my + 6, 14, 22); ol('#5a1a1a', 5); }
  else line([-14, my, 14, my], 5, INK);
  if (p.sweat) { const sy = -30 + ((t * 0.7) % 1) * 30; ctx.beginPath(); ctx.moveTo(64, sy - 14); ctx.quadraticCurveTo(74, sy + 6, 64, sy + 8); ctx.quadraticCurveTo(54, sy + 6, 64, sy - 14); ol('#bfe6ff', 3); }
  if (p.tear) { const ty = 14 + p.tear * 70; ell(-30, ty, 6, 9); ol('#bfe6ff', 3); }
}

let KFLIP = false;
function ktext(s, x, y, size, fill) { ctx.save(); ctx.translate(x, y); if (KFLIP) ctx.scale(-1, 1); text(s, 0, 0, size, fill, 'rgba(0,0,0,0)', 'center', 0.01); ctx.restore(); }
// реквизит в правой руке (h — координаты кисти)
function kProp(t, name, h, p) {
  const [x, y] = h;
  if (name === 'pizza') { ctx.save(); ctx.translate(x + 6, y - 20); ctx.rotate(-0.5); ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(-30, -40); ctx.quadraticCurveTo(0, -52, 30, -40); ctx.closePath(); ol('#ffc94a', 4); [[-8, -20], [10, -28], [2, -2]].forEach(([a, b]) => { ell(a, b, 6, 6); ctx.fillStyle = '#d8402a'; ctx.fill(); }); rr(-32, -48, 64, 12, 6); ol('#d08a3a', 4); ctx.restore(); }
  else if (name === 'joystick') { rr(x - 34, y - 18, 68, 36, 16); ol('#2a2a38', 4); ell(x - 14, y - 2, 6, 6); ctx.fillStyle = '#5ae08a'; ctx.fill(); ell(x + 16, y - 4, 5, 5); ctx.fillStyle = '#ff5a5a'; ctx.fill(); }
  else if (name === 'mug') { rr(x - 16, y - 40, 36, 44, 6); ol('#ffffff', 4); ctx.beginPath(); ctx.arc(x + 22, y - 18, 10, -1.4, 1.4); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(); ktext('BOSS', x + 2, y - 18, 11, '#1d2b45'); }
  else if (name === 'coffee') { rr(x - 14, y - 34, 28, 36, 6); ol('#e8e0d0', 4); for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.moveTo(x - 4 + i * 8, y - 40); ctx.quadraticCurveTo(x + 4 + i * 8, y - 52 - Math.sin(t * 3 + i) * 4, x - 4 + i * 8, y - 64); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.stroke(); } }
  else if (name === 'sandwich') { ctx.save(); ctx.translate(x, y - 14); ctx.rotate(-0.2); rr(-30, -8, 60, 14, 6); ol('#e8b870', 4); rr(-32, -14, 64, 8, 4); ol('#7ac05a', 3); rr(-28, -4, 56, 6, 3); ctx.fillStyle = '#e05a5a'; ctx.fill(); rr(-30, -26, 60, 14, 7); ol('#e8b870', 4); ctx.restore(); }
  else if (name === 'money') { for (let i = 0; i < 5; i++) note(x + 10, y - 26, 62, -1.0 + i * 0.28 + Math.sin(t * 6) * 0.05, 5000); }
  else if (name === 'marker') { line([x, y, x + 22, y - 40], 10, '#2a2a38'); line([x + 18, y - 32, x + 24, y - 44], 8, '#e03030'); }
  else if (name === 'megaphone') { ctx.save(); ctx.translate(x, y - 10); ctx.rotate(-0.4 + (p.megaRot || 0)); ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(70, -40); ctx.lineTo(70, 40); ctx.lineTo(0, 12); ctx.closePath(); ol('#ffffff', 5); ell(70, 0, 10, 40); ol('#e03030', 5); ctx.restore(); }
  else if (name === 'sign') { line([x, y + 20, x, y - 150], 8, '#8a5a32'); ctx.save(); ctx.translate(x, y - 190); ctx.rotate(Math.sin(t * 4 + (p.seed || 0)) * 0.08); rr(-90, -50, 180, 100, 8); ol('#fffaf0', 5); const ls = (p.signText || '').split('|'); ls.forEach((l, i) => ktext(l, 0, (i - (ls.length - 1) / 2) * 26, ls.length > 2 ? 18 : 22, '#c8231a')); ctx.restore(); }
  else if (name === 'box') { ctx.save(); ctx.translate(x - 90, y + 10); rr(-70, -60, 140, 90, 6); ol('#c9965a', 5); line([-70, -40, 70, -40], 3, '#8a5a32'); rr(-40, -96, 30, 40, 4); ol('#7ac05a', 3); rr(10, -88, 36, 30, 4); ol('#ffffff', 3); ctx.restore(); }
  else if (name === 'glass') { rr(x - 14, y - 36, 28, 40, 5); ol('rgba(200,230,255,.6)', 4); rr(x - 11, y - 20, 22, 22, 4); ctx.fillStyle = 'rgba(120,190,255,.6)'; ctx.fill(); }
  else if (name === 'pillow') { ctx.save(); ctx.translate(x, y - 20); rr(-40, -26, 80, 52, 22); ol('#a8c8ff', 4); ctx.restore(); }
}

// Костя / клон. (x,y) — таз. p: s, flip, lean, bob, seed, walk, walkAmp, chair, legs, hands, prop, prop2 (левая рука), badge, …
function kostya(t, x, y, p = {}) {
  const s = p.s || 1; KFLIP = !!p.flip;
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || 0); ctx.scale(s * (p.flip ? -1 : 1), s);
  if (p.chair) { // офисное кресло
    rr(-70, -10, 140, 34, 12); ol('#2a2a38', 5); line([0, 24, 0, 110], 10, '#555'); line([-60, 120, 60, 120], 8, '#555'); [-60, 0, 60].forEach(k => { ell(k, 126, 9, 9); ol('#222', 3); });
    rr(-74, -130, 26, 130, 12); ol('#2a2a38', 5);
  }
  const wk = p.walk || 0, sit = p.sit || p.chair;
  if (!p.noLegs) [-1, 1].forEach(k => {
    let fx, fy, kx, ky;
    if (sit) { kx = k * 34 + 70; ky = 6; fx = k * 30 + 74; fy = 110; }
    else { const sw = Math.sin(wk + (k > 0 ? Math.PI : 0)) * (p.walkAmp || 0); fx = k * 30 + sw * 40; fy = 190 - Math.max(0, -Math.cos(wk + (k > 0 ? Math.PI : 0))) * 20 * (p.walkAmp || 0); kx = (k * 24 + fx) / 2 + sw * 10; ky = 96; }
    if (p.legs) { const L = p.legs[k > 0 ? 1 : 0]; fx = L[0]; fy = L[1]; kx = (k * 24 + fx) / 2; ky = fy / 2; }
    thick([k * 24, 0, kx, ky, fx, fy - 14], 42, KS.cargo);
    rr(kx - 12 + k * 4, ky - 4, 24, 26, 4); ol(KS.cargoD, 3); // карман карго
    rr(fx - 16, fy - 26, 32, 14, 4); ol(KS.sock, 3); // жёлтые носки
    ctx.save(); ctx.translate(fx, fy); rr(-24, -16, 58, 30, 14); ol(KS.shoe, 5); rr(-26, 6, 62, 10, 5); ol('#f8f8f4', 4); rr(-18, -30, 30, 20, 8); ol(KS.shoe, 4); ctx.restore();
  });
  ctx.rotate(p.lean || 0);
  const br = Math.sin(t * 2.6 + (p.seed || 0)) * 2.2 + (p.bob || 0);
  ctx.translate(0, -br);
  // корпус: белая футболка + бирюзовый бомбер с оранжевой подкладкой
  ctx.beginPath(); ctx.moveTo(-70, 14); ctx.lineTo(70, 14); ctx.lineTo(62, -150); ctx.quadraticCurveTo(0, -176, -62, -150); ctx.closePath(); ol(KS.bomb);
  ctx.beginPath(); ctx.moveTo(-26, -158); ctx.lineTo(26, -158); ctx.lineTo(22, 10); ctx.lineTo(-22, 10); ctx.closePath(); ol(KS.tee, 4);
  line([-26, -156, -22, 8], 7, KS.lin); line([26, -156, 22, 8], 7, KS.lin);
  rr(-70, 0, 140, 18, 8); ol(KS.bombD, 4); // резинка бомбера
  ell(-44, -118, 11, 11); ol('#ffd23a', 3); ell(-48, -120, 2, 2); ctx.fillStyle = INK; ctx.fill(); ell(-40, -120, 2, 2); ctx.fill(); ctx.beginPath(); ctx.arc(-44, -116, 5, 0.3, Math.PI - 0.3); ctx.lineWidth = 2; ctx.stroke();
  if (p.badge) { rr(18, -112, 42, 26, 4); ol('#ffffff', 3); ktext(p.badge, 39, -99, p.badge.length > 4 ? 6.5 : 13, '#1d2b45'); }
  if (p.stuffed) { ell(40, -60, 22, 30); ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fill(); note(46, -86, 40, 0.6, 5000); }
  const L = p.hands || [[-92, -20], [92, -20]];
  const arm = (sx, h, k) => { const mx = (sx + h[0]) / 2 + k * 22, my = (-138 + h[1]) / 2 + 12; thick([sx, -138, mx, my, h[0], h[1]], 30, KS.bomb); };
  if (p.armsBehind) { arm(-60, [-40, -40], -1); arm(60, [40, -40], 1); }
  thick([0, -152, 0, -196], 22, KS.skin);
  if (p.neckPillow) { ctx.beginPath(); ctx.arc(0, -206, 50, -0.08 * Math.PI, 1.08 * Math.PI, false); ctx.lineWidth = 34 + LW * 2; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 34; ctx.strokeStyle = '#8fb8ff'; ctx.stroke(); }
  ctx.save(); ctx.translate(0, -186 + (p.headDY || 0)); ctx.rotate(p.headRot || 0); const hs = p.headS || 1; ctx.scale(hs, hs); ctx.translate(p.headDX || 0, -76);
  kostyaHead(t, p);
  ctx.restore();
  if (!p.armsBehind) {
    arm(-60, L[0], -1); arm(60, L[1], 1);
    L.forEach(h => { ell(h[0], h[1], 16, 16); ol(KS.skin, 5); });
    if (p.prop) kProp(t, p.prop, L[1], p);
    if (p.prop2) kProp(t, p.prop2, L[0], p);
  }
  ctx.restore();
  return { fx: x, fy: y - 262 * s, s };
}

// толпа клонов: список [x, y, s, параметры]; рисуем от дальних к ближним
function crowd(t, list, blurFar = false) {
  list.slice().sort((a, b) => a[1] - b[1]).forEach(([x, y, s, p]) => {
    if (blurFar && s < 0.45) { ctx.save(); ctx.filter = `blur(${((0.45 - s) * 6).toFixed(1)}px)`; kostya(t, x, y, Object.assign({ s }, p)); ctx.restore(); }
    else kostya(t, x, y, Object.assign({ s }, p));
  });
}
