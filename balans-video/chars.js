// Персонажи «1000 ₽ в час»: Тима, Гоша, живой телефон. Подключается после lib.js и env.js.

const TM = {
  skin: '#f6cfa8', hood: '#e8b23a', hoodD: '#b8841c', jog: '#8fdcc0', jogD: '#5fb49a',
  hair: '#f0702a', hairL: '#ffa35a', frk: '#d98a5a', robe: '#f2c443', robeD: '#c08a1a',
};

// голова Тимы; (0,0) — центр головы. p: эмоции
function timaHead(t, p = {}) {
  const skin = p.skin || TM.skin, up = p.hairUp || 0;
  // уши
  ell(-60, 8, 13, 18); ol(skin, 4); ell(60, 8, 13, 18); ol(skin, 4);
  // лицо (челюсть тянется вниз при ужасе)
  const jaw = p.jaw || 0;
  ctx.beginPath(); ctx.moveTo(-60, -10);
  ctx.bezierCurveTo(-64, 40 + jaw * 40, -34, 72 + jaw * 110, 0, 74 + jaw * 120);
  ctx.bezierCurveTo(34, 72 + jaw * 110, 64, 40 + jaw * 40, 60, -10);
  ctx.bezierCurveTo(58, -64, -58, -64, -60, -10); ol(skin);
  if (p.under) { // подсветка снизу экраном
    ctx.save(); ctx.clip(); const g = ctx.createLinearGradient(0, 80, 0, -50); g.addColorStop(0, p.under); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(-80, -70, 160, 200 + jaw * 120); ctx.restore();
  }
  // выбритые виски
  ell(-52, -22, 10, 22, 0.2); ctx.fillStyle = 'rgba(200,90,40,.35)'; ctx.fill(); ell(52, -22, 10, 22, -0.2); ctx.fill();
  // кок-волна: линия роста волос открывает лоб, чуб закручен вперёд (при ужасе встаёт дыбом)
  const q = (x, y) => [x * (1 - up * 0.2), y < -48 ? -48 + (y + 48) * (1 + up * 0.9) : y];
  const P = [[-60, -16], [-66, -46], [-60, -76], [-44, -98], [-20, -114], [6, -118], [30, -126], [58, -122], [80, -104], [84, -86], [70, -80], [60, -90], [56, -78], [64, -60], [62, -16], [50, -32], [38, -50], [16, -54], [-6, -48], [-28, -54], [-46, -42]];
  ctx.beginPath(); P.forEach((c, i) => { const [x, y] = q(c[0], c[1]); const w = y < -60 ? Math.sin(t * 3 + i) * up * 3 : 0; i ? ctx.lineTo(x + w, y) : ctx.moveTo(x, y); }); ctx.closePath(); ol(TM.hair);
  ctx.save(); ctx.globalAlpha = 0.9;
  [[[-44, -60], [-20, -104], [20, -116]], [[-18, -58], [10, -100], [50, -114]], [[8, -58], [40, -92], [74, -96]]].forEach(st => { const pts = []; st.forEach(c => pts.push(...q(c[0], c[1]))); ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.lineWidth = 6; ctx.strokeStyle = TM.hairL; ctx.lineCap = 'round'; ctx.stroke(); });
  ctx.restore();
  ctx.beginPath(); const c1 = q(-36, -70), c2 = q(-8, -104); ctx.moveTo(c1[0], c1[1]); ctx.quadraticCurveTo(-30, c2[1] + 10, c2[0], c2[1]); ctx.lineWidth = 4; ctx.strokeStyle = '#b84a14'; ctx.stroke();
  if (p.grey) { const g1 = q(10, -56), g2 = q(56, -118); ctx.globalAlpha = p.grey; line([g1[0], g1[1], (g1[0] + g2[0]) / 2 + 10, (g1[1] + g2[1]) / 2, g2[0], g2[1]], 12, '#ececf2'); ctx.globalAlpha = 1; }
  // веснушки
  for (let i = 0; i < 7; i++) { const k = i < 4 ? -1 : 1; ell(k * (24 + (i % 4) * 7), 22 + (i % 2) * 6, 2.4, 2.4); ctx.fillStyle = TM.frk; ctx.fill(); }
  // румянец
  ell(-38, 26, 11, 7); ctx.fillStyle = 'rgba(240,120,100,.4)'; ctx.fill(); ell(38, 26, 11, 7); ctx.fill();
  // глаза: огромные, карие с зелёным ободком
  const ex = p.eyeX || 0, ey = p.eyeY || 0, big = p.eyeBig || 1, pup = p.pupil === undefined ? 1 : p.pupil;
  [-1, 1].forEach(k => {
    const cx = k * 25, cy = -6;
    const autoBlink = !p.noBlink && big < 1.2 && ((t + (p.seed || 0) * 1.7) % 3.3) < 0.1;
    if (p.closed || autoBlink) { line([cx - 18, cy + 2, cx + 18, cy + 2], 6, INK); return; }
    if (p.squint) { ctx.beginPath(); ctx.ellipse(cx, cy + 2, 20, 8, 0, Math.PI, 0); ol('#fff', 5); ell(cx + ex * 6, cy + 2, 5, 5); ctx.fillStyle = INK; ctx.fill(); line([cx - 22, cy - 4, cx + 22, cy - 4], 6, INK); return; }
    const twitch = (p.twitch && k === 1) ? Math.sin(t * 60) * 0.18 : 0;
    ell(cx, cy, 22 * big, (25 + twitch * 20) * big); ol('#ffffff', 5);
    if (pup > 0.05) {
      const ir = 12 * pup;
      ell(cx + ex * 8, cy + ey * 8, ir, ir); ctx.fillStyle = '#5ab06a'; ctx.fill();
      ell(cx + ex * 8, cy + ey * 8, ir * 0.78, ir * 0.78); ctx.fillStyle = p.iris || '#6a3a1a'; ctx.fill();
      ell(cx + ex * 8, cy + ey * 8, ir * 0.42, ir * 0.42); ctx.fillStyle = INK; ctx.fill();
      ell(cx + ex * 8 + 4 * pup, cy + ey * 8 - 4 * pup, 3 * pup + 1, 3 * pup + 1); ctx.fillStyle = '#fff'; ctx.fill();
    } else { ell(cx + ex * 8, cy + ey * 8, 3, 3); ctx.fillStyle = INK; ctx.fill(); }
  });
  // брови (живут отдельно)
  const b = p.brow || 0, rz = p.raise || 0;
  [-1, 1].forEach(k => {
    const u = (k === 1 ? (p.raiseR || 0) : 0) + rz;
    line([k * 46, -40 - u * 16 + b * 6, k * 10, -42 - u * 20 - b * 10], 13, '#c4501a');
  });
  // нос
  ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(8, 20); ctx.lineTo(-4, 22); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  // рот
  const my = 40 + jaw * 60, m = p.mouth || 'flat';
  if (m === 'smile') { ctx.beginPath(); ctx.arc(0, my - 10, 20, 0.25, Math.PI - 0.25); ctx.lineWidth = 6; ctx.stroke(); }
  else if (m === 'smirk') { ctx.beginPath(); ctx.moveTo(-14, my); ctx.quadraticCurveTo(6, my + 6, 22, my - 8); ctx.lineWidth = 6; ctx.stroke(); }
  else if (m === 'grin') { ctx.beginPath(); ctx.moveTo(-26, my - 6); ctx.quadraticCurveTo(0, my + 28, 26, my - 6); ctx.closePath(); ol('#fff', 5); line([0, my - 4, 0, my + 6], 4, INK); } // щель между зубами
  else if (m === 'o') { ell(0, my + 2, 9, 12); ol('#5a1a1a', 5); }
  else if (m === 'open') { ell(0, my + 4, 17, 15); ol('#5a1a1a', 5); }
  else if (m === 'scream') { ell(0, my + 8 + jaw * 10, 26, 30 + jaw * 50); ol('#5a1a1a', 5); ell(0, my + 26 + jaw * 50, 14, 9); ctx.fillStyle = '#e0605a'; ctx.fill(); rr(-14, my - 20 - jaw * 0, 28, 10, 3); ctx.fillStyle = '#fff'; ctx.fill(); }
  else if (m === 'teeth') { rr(-22, my - 9, 44, 18, 6); ol('#fff', 5); line([-22, my, 22, my], 2.5, INK); line([0, my - 9, 0, my + 9], 3, INK); }
  else if (m === 'gulp') { line([-12, my, 12, my], 5, INK); ell(0, my + 34, 6, 5 + Math.sin(t * 8) * 2); ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.fill(); }
  else line([-14, my, 14, my], 5, INK);
  if (p.sweat) { const sy = -30 + ((t * 0.7) % 1) * 30 * p.sweat; ctx.beginPath(); ctx.moveTo(66, sy - 14); ctx.quadraticCurveTo(76, sy + 6, 66, sy + 8); ctx.quadraticCurveTo(56, sy + 6, 66, sy - 14); ol('#bfe6ff', 3); }
  if (p.tear) { const ty = 14 + p.tear * 70; ell(-30, ty, 6, 9); ol('#bfe6ff', 3); line([-30, 10, -30, ty - 6], 5, 'rgba(190,230,255,.7)'); }
}

// Тима целиком. (x,y) — таз. Возвращает координаты лица.
function tima(t, x, y, p = {}) {
  const s = p.s || 1, sit = p.sit;
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || 0); ctx.scale(s * (p.flip ? -1 : 1), s);
  // ноги
  const wk = p.walk || 0;
  [-1, 1].forEach(k => {
    let fx, fy, kx, ky;
    if (sit) { kx = k * 40 + 60; ky = 10; fx = k * 30 + 70; fy = 130; }
    else { const sw = Math.sin(wk + (k > 0 ? Math.PI : 0)) * (p.walkAmp || 0); fx = k * 30 + sw * 40; fy = 200 - Math.max(0, -Math.cos(wk + (k > 0 ? Math.PI : 0))) * 20 * (p.walkAmp || 0); kx = (k * 24 + fx) / 2 + sw * 10; ky = 100; }
    if (p.legs) { const L = p.legs[k > 0 ? 1 : 0]; fx = L[0]; fy = L[1]; kx = (k * 24 + fx) / 2; ky = fy / 2; }
    thick([k * 24, 0, kx, ky, fx, fy - 10], 40, TM.jog);
    line([k * 24 + 6, 10, kx + 6, ky], 4, TM.jogD);
    // кроссовок с большой пяткой и лаймовыми шнурками
    ctx.save(); ctx.translate(fx, fy + 4); if (p.flipFeet) ctx.scale(-1, 1);
    rr(-22, -16, 58, 30, 14); ol('#fbfbf6', 5); rr(-24, 6, 62, 10, 5); ol('#d9d9d0', 4);
    line([0, -12, 6, -4], 4, '#b6f23a'); line([10, -12, 16, -4], 4, '#b6f23a');
    ctx.restore();
  });
  // корпус
  ctx.rotate(p.lean || 0);
  const br = Math.sin(t * 2.6 + (p.seed || 0)) * 2.4 + (p.bob || 0);
  ctx.translate(0, -br);
  const hood = p.robe ? TM.robe : TM.hood, hoodD = p.robe ? TM.robeD : TM.hoodD;
  ctx.beginPath(); ctx.moveTo(-66, 14); ctx.lineTo(66, 14); ctx.lineTo(60, -150); ctx.quadraticCurveTo(0, -178, -60, -150); ctx.closePath(); ol(TM.hood);
  // кот на груди
  ctx.save(); ctx.translate(0, -84);
  ell(0, 0, 20, 17); ol('#9a9aa6', 3); ctx.beginPath(); ctx.moveTo(-18, -6); ctx.lineTo(-14, -24); ctx.lineTo(-4, -14); ctx.closePath(); ol('#9a9aa6', 3);
  ctx.beginPath(); ctx.moveTo(18, -6); ctx.lineTo(14, -24); ctx.lineTo(4, -14); ctx.closePath(); ol('#9a9aa6', 3);
  ell(-7, -2, 2.5, 3); ctx.fillStyle = INK; ctx.fill(); ell(7, -2, 2.5, 3); ctx.fill(); line([-4, 6, 0, 8, 4, 6], 2, INK);
  ctx.restore();
  rr(-40, -42, 80, 34, 12); ol(TM.hoodD, 4); // карман
  if (p.robe) { // золотой халат поверх худи
    ctx.beginPath(); ctx.moveTo(-76, 30); ctx.lineTo(-30, 30); ctx.lineTo(-14, -150); ctx.lineTo(-62, -156); ctx.closePath(); ol(TM.robe, 5);
    ctx.beginPath(); ctx.moveTo(76, 30); ctx.lineTo(30, 30); ctx.lineTo(14, -150); ctx.lineTo(62, -156); ctx.closePath(); ol(TM.robe, 5);
    line([-28, -150, -18, 24], 8, TM.robeD); line([28, -150, 18, 24], 8, TM.robeD);
  }
  // серебряная цепочка
  ctx.beginPath(); ctx.arc(0, -160, 30, 0.35, Math.PI - 0.35); ctx.lineWidth = 3.5; ctx.strokeStyle = '#e6eef5'; ctx.stroke();
  const L = p.hands || [[-90, -30], [90, -30]];
  const arm = (sx, h, k) => { const mx = (sx + h[0]) / 2 + k * 22, my = (-138 + h[1]) / 2 + 12; thick([sx, -138, mx, my, h[0], h[1]], 28, hood); };
  // длинная шея и голова
  const hy = -268;
  thick([0, -150, 0, -205], 22, TM.skin);
  ctx.save(); ctx.translate(0, -190 + (p.headDY || 0)); ctx.rotate(p.headRot || 0); const hs = p.headS || 1; ctx.scale(hs, hs); ctx.translate(p.headDX || 0, hy + 190);
  timaHead(t, p);
  ctx.restore();
  arm(-58, L[0], -1); arm(58, L[1], 1);
  L.forEach((h, i) => { ell(h[0], h[1], 16, 16); ol(TM.skin, 5); if (p.point === i) thick([h[0], h[1], h[0] + (i ? 24 : -24) * (p.pointDir || 1), h[1] - 22], 7, TM.skin); });
  if (p.holdNote) p.holdNote(L);
  ctx.restore();
  return { fx: x, fy: y + hy * s, s };
}

// Гоша: невысокий, круглый, кепка задом наперёд, огромные очки, красная ветровка
function gosha(t, x, y, p = {}) {
  const s = p.s || 1;
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || 0); ctx.scale(s, s);
  [-1, 1].forEach(k => { const L = (p.legs || [[-40, 120], [40, 120]])[k > 0 ? 1 : 0]; thick([k * 26, 0, (k * 26 + L[0]) / 2, L[1] / 2, L[0], L[1]], 40, '#3a5aa8'); rr(L[0] - 26, L[1] - 10, 58, 26, 12); ol('#2a2a33', 5); });
  ctx.rotate(p.lean || 0);
  ell(0, -60, 88, 92); ol('#e23a3a');
  line([0, -150, 0, 24], 5, '#f4f4f4'); ell(-50, -40, 18, 30, 0.2); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill();
  const L = p.hands || [[-110, -40], [110, -40]];
  [[-70, L[0], -1], [70, L[1], 1]].forEach(([sx, h, k]) => thick([sx, -110, (sx + h[0]) / 2 + k * 14, (-110 + h[1]) / 2, h[0], h[1]], 30, '#e23a3a'));
  L.forEach(h => { ell(h[0], h[1], 17, 17); ol('#e9b48a', 5); });
  ctx.save(); ctx.translate(0, -200); ctx.rotate(p.headRot || 0);
  ell(-62, 6, 12, 16); ol('#e9b48a', 4); ell(62, 6, 12, 16); ol('#e9b48a', 4);
  ell(0, 0, 66, 62); ol('#e9b48a');
  // кепка задом наперёд
  ctx.beginPath(); ctx.moveTo(-64, -14); ctx.quadraticCurveTo(-60, -76, 0, -78); ctx.quadraticCurveTo(60, -76, 64, -14); ctx.closePath(); ol('#d52a2a');
  rr(36, -34, 70, 18, 8); ol('#a81c1c', 5); ell(0, -76, 8, 5); ctx.fillStyle = '#a81c1c'; ctx.fill();
  // огромные очки (глаза увеличены)
  const ga = p.askew || 0;
  ctx.save(); ctx.rotate(ga); ctx.translate(0, ga * 40);
  [-1, 1].forEach(k => {
    ell(k * 28, 0, 28, 28); ol('#ffffff', 7);
    ell(k * 28 + (p.eyeX || 0) * 8, 2, 12, 12); ctx.fillStyle = INK; ctx.fill(); ell(k * 28 + 4, -4, 4, 4); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(k * 28, 0, 20, 3.6, 4.4); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.stroke();
  });
  line([-2, -2, 2, -2], 6, INK);
  ctx.restore();
  // рот до ушей
  ctx.beginPath(); ctx.moveTo(-40, 30); ctx.quadraticCurveTo(0, 78 + (p.yell || 0) * 16, 40, 30); ctx.closePath(); ol('#5a1a1a', 5);
  rr(-28, 30, 56, 10, 4); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
  ctx.restore();
}

// Телефон-антагонист. (x,y) — центр; экран — «глаз». p.mode: btn | notif | ask | cold | bank | off
function phone(t, x, y, s, p = {}) {
  const sq = p.squash || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(p.rot || 0); ctx.scale(s * (1 + sq * 0.25), s * (1 - sq * 0.25));
  const red = p.red || 0, gcol = red > 0.5 ? 'rgba(255,60,60,' : 'rgba(90,200,255,';
  if (p.mode !== 'off') glow(0, 0, 190 * (1 + 0.12 * Math.sin(t * 5)), gcol + (0.55 * (p.glowA === undefined ? 1 : p.glowA)) + ')');
  rr(-78, -150, 156, 300, 28); ol('#121218', 7);
  rr(-70, -142, 140, 284, 22); ctx.fillStyle = '#05050a'; ctx.fill();
  ctx.save(); rr(-66, -136, 132, 272, 18); ctx.clip();
  const bg = ctx.createLinearGradient(0, -136, 0, 136);
  if (p.mode === 'off') { bg.addColorStop(0, '#0a0a12'); bg.addColorStop(1, '#14141e'); }
  else if (red > 0.5) { bg.addColorStop(0, '#5a0a14'); bg.addColorStop(1, '#1a0206'); }
  else if (p.mode === 'bank') { bg.addColorStop(0, '#0e3a2a'); bg.addColorStop(1, '#06140e'); }
  else { bg.addColorStop(0, '#13306a'); bg.addColorStop(1, '#081030'); }
  ctx.fillStyle = bg; ctx.fillRect(-70, -140, 140, 280);
  const m = p.mode || 'btn';
  const bt = (y0, lbl, col) => { const pu = 1 + 0.07 * Math.sin(t * 6); ctx.save(); ctx.translate(0, y0); ctx.scale(pu, pu); rr(-56, -24, 112, 48, 18); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke(); lbl.forEach((l, i) => text(l, 0, (i - (lbl.length - 1) / 2) * 17, 15, '#fff', 'rgba(0,0,0,0)', 'center', 0.01)); ctx.restore(); glow(0, y0, 80, red > 0.5 ? 'rgba(255,80,80,.5)' : 'rgba(80,255,170,.45)', 0.6 + 0.4 * Math.sin(t * 6)); };
  if (m === 'btn' || m === 'ask') {
    text('Баланс', 0, -100, 18, '#9fc0ff', 'rgba(0,0,0,0)', 'center', 0.01);
    text('● ● ● ● ●', 0, -72, 18, '#ffffff', 'rgba(0,0,0,0)', 'center', 0.01);
    if (m === 'ask') { rr(-60, -36, 120, 40, 10); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill(); text('Проверить', 0, -24, 16, '#fff', 'rgba(0,0,0,0)', 'center', 0.01); text('баланс?', 0, -7, 16, '#fff', 'rgba(0,0,0,0)', 'center', 0.01); }
    bt(m === 'ask' ? 56 : 30, ['ПРОВЕРИТЬ', 'БАЛАНС'], red > 0.5 ? '#e0283a' : '#18b05a');
  } else if (m === 'notif') {
    rr(-62, -70, 124, 120, 14); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    text('ВАМ', 0, -48, 16, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01); text('НАЧИСЛЕНО', 0, -28, 16, '#1d2b45', 'rgba(0,0,0,0)', 'center', 0.01);
    text('+1 000 ₽', 0, 10, 24, '#18a050', 'rgba(0,0,0,0)', 'center', 0.01);
  } else if (m === 'cold') {
    for (let i = 0; i < 30; i++) { ell((R(i) - 0.5) * 140, (R(i * 3) - 0.5) * 280, 2, 2); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(); }
    text('Баланс', 0, -40, 20, '#fff', 'rgba(0,0,0,0)', 'center', 0.01); text('скучает', 0, -14, 20, '#fff', 'rgba(0,0,0,0)', 'center', 0.01); text('по тебе', 0, 12, 20, '#fff', 'rgba(0,0,0,0)', 'center', 0.01);
    text('❄', 0, 50, 34, '#bfe6ff', 'rgba(0,0,0,0)', 'center', 0.01);
  } else if (m === 'bank') {
    text('RubBank', 0, -110, 15, '#8fe0b0', 'rgba(0,0,0,0)', 'center', 0.01);
    text('Ваш баланс', 0, -70, 16, '#cfe', 'rgba(0,0,0,0)', 'center', 0.01);
  }
  if (p.frost) { ctx.globalAlpha = p.frost; ctx.fillStyle = 'rgba(220,240,255,.35)'; ctx.fillRect(-70, -140, 140, 280); for (let i = 0; i < 9; i++) { line([-66 + R(i) * 40, -136 + R(i * 2) * 270, -40 + R(i * 3) * 100, -100 + R(i * 5) * 200], 2, 'rgba(255,255,255,.8)'); } ctx.globalAlpha = 1; }
  // блик стекла
  ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-70, -140); ctx.lineTo(10, -140); ctx.lineTo(-70, 40); ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  rr(-22, -134, 44, 12, 6); ctx.fillStyle = '#000'; ctx.fill();
  ctx.restore();
}
