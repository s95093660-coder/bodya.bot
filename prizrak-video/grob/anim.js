// Покадровая логика: состояние сцены по времени
const TL = window.TIMELINE, ENV = window.ENV;
const C = document.getElementById('c'), X = C.getContext('2d');
const W = 1080, H = 1920;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = t => { t = cl(t); return t * t * (3 - 2 * t); };

function shotAt(T) { for (const s of TL.shots) if (T >= s.t0 && T < s.t1) return s; return TL.shots[TL.shots.length - 1]; }
function speak(who, T) {
  let v = 0;
  for (const l of TL.lines) if (l.who === who && T >= l.t0 - 0.02 && T <= l.t1 + 0.02) {
    const e = ENV[l.id]; const i = Math.floor((T - l.t0) * 60); if (i >= 0 && i < e.length) v = Math.max(v, e[i]);
  }
  return cl(v * 1.3);
}
function talking(who, T) { return TL.lines.some(l => l.who === who && T >= l.t0 && T <= l.t1); }
function lineAt(T) { for (const l of TL.lines) if (T >= l.t0 - 0.05 && T <= l.t1 + 0.25) return l; return null; }
function blinkAt(T, seed) { let t = 0.7 + seed * 0.9, k = 0; while (t < T + 1) { if (T >= t && T < t + 0.13) return 1; k++; t += 2.4 + ((Math.sin(k * 12.9 + seed * 7) + 1) * 0.9); } return 0; }
function mouthFrom(v) { return v < 0.12 ? 0 : 0.15 + v * 0.85; }

const CAM = {
  two: { x: 520, y: 980, z: 1.18 },
  gcu: { x: 300, y: 960, z: 2.0 },
  fcu: { x: 790, y: 700, z: 1.7 },
  tam: { x: 540, y: 980, z: 1.0 },
};
const GX = 300, GY = 760, GS = 0.9;

function base(T, sh) {
  const lt = T - sh.t0, d = sh.t1 - sh.t0;
  const G = { x: GX, y: GY, sc: GS, mouth: mouthFrom(speak('G', T)), lid: 0.38, lookX: 0, lookY: 0, arms: 'fold', brow: 0, browAng: 0 };
  const F = { x: 800, y: 440, sc: 1, mouth: mouthFrom(speak('F', T)), pose: 'idle', lookX: -0.7, lookY: 0.3, blink: blinkAt(T, 0.3) };
  // взгляды: кто говорит — на того и смотрят
  if (talking('F', T)) { G.lookX = 0.9; G.lookY = -0.2; } else { G.lookX = 0.2; G.lookY = 0; }
  if (talking('G', T)) { F.lookX = -0.9; F.lookY = 0.5; } else { F.lookX = -0.5; F.lookY = 0.2; }
  if (blinkAt(T, 0.7)) G.lid = 1;
  G.headTilt = Math.sin(T * 0.8) * 0.02; F.headTilt = Math.sin(T * 0.9 + 1) * 0.04;
  return { G, F, lt, d };
}

function camMove(c, lt, d, zoom = 0.05) { const k = ease(lt / Math.max(0.1, d)); return { x: c.x, y: c.y, z: c.z * (1 + zoom * k) }; }

window.STATE = function (T) {
  const sh = shotAt(T);
  const { G, F, lt, d } = base(T, sh);
  let st = { G, F, cam: camMove(CAM.two, lt, d) };
  switch (sh.kind) {
    case 'open': {
      // сначала глаза закрыты, потом открывается один глаз
      const k = ease((lt - 0.5) / 0.35);
      G.lid = lerp(1, 0.4, k); G.wink = lerp(0, 0.6, ease((lt - 1.6) / 0.3)) * 0 + (lt < 2.2 ? 0.6 * k : 0);
      if (lt < 0.5) G.lid = 1;
      G.lookX = 0.9; G.lookY = -0.3;
      st.cam = camMove({ x: 520, y: 1010, z: 1.12 }, lt, d, 0.08);
      break;
    }
    case 'two': st.cam = camMove(CAM.two, lt, d); break;
    case 'gcu_stain': {
      G.lookX = 0.2; G.lookY = 1; G.brow = 0.6; G.browAng = 0.8; G.lid = blinkAt(T, 0.7) ? 1 : 0.15;
      G.headY = 6; st.cam = camMove(CAM.gcu, lt, d, 0.08); break;
    }
    case 'fcu': st.cam = camMove(CAM.fcu, lt, d); break;
    case 'gcu': G.lid = blinkAt(T, 0.7) ? 1 : 0.55; G.lookX = 0.5; G.lookY = -0.5; G.headTilt = -0.05; st.cam = camMove(CAM.gcu, lt, d); break;
    case 'fcu_phone': F.pose = 'phone'; F.poseK = ease(lt / 0.5); F.lookX = 0.2; F.lookY = 0.9; st.cam = camMove(CAM.fcu, lt, d); break;
    case 'photo': st = { kind: 'phone', mode: 'photo', lt, d, cam: { x: 540, y: 960, z: 1 } }; break;
    case 'gcu_smile': G.lid = blinkAt(T, 0.7) ? 1 : 0.1; G.brow = 1; G.smile = 1; G.lookX = 0.8; G.lookY = -0.3; G.blush = 0.6; st.cam = camMove(CAM.gcu, lt, d); break;
    case 'chat': st = { kind: 'phone', mode: 'chat', lt, d, cam: { x: 540, y: 960, z: 1 } }; break;
    case 'two_shout': {
      const k = ease(lt / 0.3);
      G.rise = 0.25 * k; G.arms = 'fists'; G.armK = k; G.browAng = 1; G.brow = -0.3; G.lid = 0; G.blush = 1; G.lookX = 0.9; G.lookY = -0.3;
      F.eyeH = 1.25; F.zig = true; F.lookX = -1; F.lookY = 0.4;
      const sh2 = lt < 1.2 ? 6 * Math.sin(T * 70) : 0;
      st.cam = { x: 520 + sh2, y: 1010, z: 1.18 + 0.12 * k };
      break;
    }
    case 'fcu_shh': F.pose = 'shh'; F.poseK = ease(lt / 0.3); F.lookX = -0.8; F.lookY = 0.3; st.cam = camMove(CAM.fcu, lt, d); break;
    case 'tam_cry': st = { kind: 'tamara', cam: camMove(CAM.tam, lt, d, 0.06), T: { x: 540, y: 1080, sc: 1.35, cry: 1, item: 'hanky', mouth: mouthFrom(speak('T', T)), headTilt: Math.sin(T * 6) * 0.03 } }; break;
    case 'gcu_panic': G.lid = 0; G.brow = 1.2; G.browAng = -0.5; G.lookX = Math.sin(T * 5) > 0 ? 1 : -0.6; G.lookY = -0.2; G.sweat = 1; st.cam = camMove(CAM.gcu, lt, d, 0.1); break;
    case 'gcu_plead': G.lid = 0.05; G.brow = 1.1; G.browAng = -0.8; G.lookX = 0.9; G.lookY = -0.3; st.cam = camMove(CAM.gcu, lt, d); break;
    case 'two_think': F.pose = 'think'; F.poseK = ease(lt / 0.4); F.lookX = 0.3; F.lookY = -0.6; G.lid = 0.1; G.brow = 1; G.lookX = 0.9; G.lookY = -0.3; st.cam = camMove(CAM.two, lt, d); break;
    case 'two_rise': {
      const k = ease((lt - 0.15) / 0.45);
      G.rise = k; G.arms = 'up'; G.armK = k; G.lid = 0; G.brow = 0.6; G.smile = 1; G.mouth = lt > 0.5 ? 0.7 : 0; G.lookX = 0; G.lookY = 0;
      F.eyeH = 1.3; F.zig = true; F.lookX = -1; F.lookY = 0;
      const shk = lt > 0.3 && lt < 1.0 ? 8 * Math.sin(T * 60) : 0;
      st.cam = { x: 520 + shk, y: 940, z: 1.12 };
      break;
    }
    case 'tam_shock': st = { kind: 'tamara', cam: camMove(CAM.tam, lt, d, 0.12), T: { x: 540, y: 1080, sc: 1.35, mouth: 1, shock: 1, item: 'note', lookX: 0.6 } }; break;
    case 'tam_angry': st = { kind: 'tamara', cam: camMove({ x: 540, y: 900, z: 1.15 }, lt, d, 0.08), T: { x: 540, y: 1080, sc: 1.35, angry: 1, item: 'note', mouth: mouthFrom(speak('T', T)), headTilt: Math.sin(T * 9) * 0.03 } }; break;
    case 'two_fall': {
      const k = ease(lt / 0.16);
      G.rise = 1 - k; G.arms = k > 0.5 ? 'fold' : 'up'; G.armK = 1 - k; G.lid = 1; G.mouth = mouthFrom(speak('G', T));
      const shk = lt < 0.35 ? 10 * Math.sin(T * 80) : 0;
      st.cam = { x: 520 + shk, y: 1010, z: 1.18 };
      break;
    }
    case 'fcu_shrug': F.pose = 'shrug'; F.poseK = ease(lt / 0.3); F.lookX = 0; F.lookY = 0; st.cam = camMove(CAM.fcu, lt, d); break;
    case 'tam_note': st = { kind: 'tamara', cam: camMove(CAM.tam, lt, d, 0.05), T: { x: 540, y: 1080, sc: 1.35, item: 'note', write: 1, lookX: 0.6, mouth: mouthFrom(speak('T', T)), down: 1 } }; break;
  }
  if (st.G && sh.kind !== 'open' && sh.kind !== 'two_fall' && G.lid < 1 && blinkAt(T, 0.7)) G.lid = 1;
  st.T0 = T;
  return st;
};

// ---------- телефон (вставки) ----------
function rr(x, y, w, h, r) { X.beginPath(); X.roundRect(x, y, w, h, r); }
function heart(x, y, r, c) { X.beginPath(); X.moveTo(x, y + r * 0.9); X.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.4); X.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); X.fillStyle = c; X.fill(); }
function bubble(x, y, w, name, txt, col, a = 1) {
  X.globalAlpha = a;
  rr(x, y, w, 120, 28); X.fillStyle = '#ffffff'; X.fill(); X.lineWidth = 3; X.strokeStyle = '#c9d2d6'; X.stroke();
  X.font = '800 30px Subs'; X.fillStyle = col; X.fillText(name, x + 26, y + 44);
  X.font = '800 36px Subs'; X.fillStyle = '#1a1d1f'; X.fillText(txt, x + 26, y + 92);
  X.globalAlpha = 1;
}
window.drawPhone = function (st, T) {
  // фон — размытая сцена (рисуется один раз и кэшируется)
  if (!window._pbg) {
    const G = { x: GX, y: GY, sc: GS, lid: 1, arms: 'fold' }, F = { x: 800, y: 440, sc: 1, pose: 'idle' };
    window.drawScene(T, { cam: { x: 540, y: 960, z: 1.15 }, G, F, noSubs: 1 }, true);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const cx = c.getContext('2d');
    cx.filter = 'blur(14px) brightness(0.45)'; cx.drawImage(C, 0, 0); window._pbg = c;
  }
  X.drawImage(window._pbg, 0, 0);
  const lt = st.lt, k = ease(lt / 0.25);
  const PW = 700, PH = 1300, px = (W - PW) / 2, py = 300 + (1 - k) * 260;
  // чёрная рука Фили держит телефон
  X.save();
  rr(px - 16, py - 16, PW + 32, PH + 32, 80); X.fillStyle = '#20262a'; X.fill(); X.lineWidth = 7; X.strokeStyle = '#000'; X.stroke();
  rr(px, py, PW, PH, 66); X.fillStyle = '#e9eef0'; X.fill();
  X.save(); rr(px, py, PW, PH, 66); X.clip();
  // шапка чата
  X.fillStyle = '#2b5f73'; X.fillRect(px, py, PW, 170);
  X.fillStyle = '#fff'; X.font = '800 40px Subs'; X.fillText('Похороны Гоши', px + 130, py + 100);
  X.font = '800 26px Subs'; X.fillStyle = '#cfe3ea'; X.fillText('38 участников', px + 130, py + 140);
  X.beginPath(); X.arc(px + 70, py + 105, 38, 0, 7); X.fillStyle = '#c9a56b'; X.fill();
  X.font = '800 44px Subs'; X.fillStyle = '#fff'; X.fillText('Г', px + 55, py + 122);
  X.beginPath(); X.moveTo(px + 40, py + 60); X.lineTo(px + 24, py + 76); X.lineTo(px + 40, py + 92); X.lineWidth = 5; X.strokeStyle = '#fff';
  const y0 = py + 200;
  if (st.mode === 'photo') {
    // сообщение-фото от Фили
    rr(px + 40, y0, PW - 160, 700, 30); X.fillStyle = '#fff'; X.fill();
    X.font = '800 30px Subs'; X.fillStyle = '#7a3dbf'; X.fillText('Филя', px + 66, y0 + 46);
    X.save(); rr(px + 60, y0 + 64, PW - 200, 560, 20); X.clip();
    X.translate(px + 60, y0 + 64); X.scale((PW - 200) / 600, (PW - 200) / 600); X.translate(0, -560);
    window.drawMini(T);
    X.restore();
    // лайки
    const n = Math.min(40, Math.floor(1 + Math.pow(cl(lt / 2.2), 0.7) * 39));
    rr(px + 60, y0 + 640, 170, 50, 25); X.fillStyle = '#ffe4ea'; X.fill(); heart(px + 95, y0 + 668, 16, '#e5364d');
    X.font = '800 32px Subs'; X.fillStyle = '#c2183a'; X.fillText(String(n), px + 125, y0 + 677);
    // летящие сердечки
    for (let i = 0; i < 14; i++) { const t0 = i * 0.16, tt = lt - t0; if (tt < 0 || tt > 1.5) continue; X.globalAlpha = 1 - tt / 1.5; heart(px + 560 + Math.sin(tt * 5 + i) * 40, py + PH - 140 - tt * 600, 26, i % 2 ? '#ff4d6d' : '#ff8fa3'); }
    X.globalAlpha = 1;
    if (lt > 2.6) bubble(px + 40, y0 + 730, 520, 'Тётя Люба', 'Какой красивый', '#2b8a3e', ease((lt - 2.6) / 0.2));
    if (lt > 3.4) bubble(px + 40, y0 + 870, 560, 'Дядя Вова', 'Как живой лежит', '#c2410c', ease((lt - 3.4) / 0.2));
  } else {
    bubble(px + 40, y0, 560, 'Тётя Люба', 'Какой красивый', '#2b8a3e');
    bubble(px + 40, y0 + 140, 560, 'Дядя Вова', 'Как живой лежит', '#c2410c');
    if (lt > 0.4) bubble(px + 40, y0 + 300, 600, 'Серёга', 'не приду, футбол', '#1c64f2', ease((lt - 0.4) / 0.2));
    if (lt > 2.2) bubble(px + 40, y0 + 440, 600, 'Серёга', 'долг прощаю', '#1c64f2', ease((lt - 2.2) / 0.2));
    if (lt > 3.0) bubble(px + 40, y0 + 580, 420, 'Тётя Люба', 'святой человек', '#2b8a3e', ease((lt - 3.0) / 0.2));
  }
  // поле ввода
  X.fillStyle = '#fff'; X.fillRect(px, py + PH - 110, PW, 110); rr(px + 30, py + PH - 90, PW - 140, 70, 35); X.fillStyle = '#eef1f2'; X.fill();
  X.font = '800 30px Subs'; X.fillStyle = '#9aa5aa'; X.fillText('Сообщение', px + 60, py + PH - 44);
  X.restore();
  rr(px, py, PW, PH, 66); X.lineWidth = 7; X.strokeStyle = '#000'; X.stroke();
  rr(px + PW / 2 - 90, py + 16, 180, 34, 17); X.fillStyle = '#000'; X.fill();
  X.restore();
  // чёрные пальцы Фили по краям
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const fx = s < 0 ? px - 10 : px + PW + 10, fy = py + 700 + i * 70;
    X.beginPath(); X.ellipse(fx + s * -6, fy, 34, 22, 0, 0, 7); X.fillStyle = '#0f0c10'; X.fill(); X.lineWidth = 4; X.strokeStyle = '#2c2529'; X.stroke();
  }
};

// ---------- субтитры ----------
window.drawSubs = function (T) {
  const l = lineAt(T); if (!l) return;
  X.font = '800 58px Subs'; X.textAlign = 'center'; X.lineJoin = 'round';
  const words = l.text.split(' '), lines = []; let cur = '';
  for (const w of words) { const t = (cur + ' ' + w).trim(); if (X.measureText(t).width > 820 && cur) { lines.push(cur); cur = w; } else cur = t; }
  lines.push(cur);
  let y = 1230 - (lines.length - 1) * 36;
  for (const s of lines) { X.lineWidth = 12; X.strokeStyle = '#000'; X.strokeText(s, W / 2, y); X.fillStyle = '#fff'; X.fillText(s, W / 2, y); y += 72; }
  X.textAlign = 'left';
};
