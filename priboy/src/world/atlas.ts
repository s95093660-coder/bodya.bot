// Процедурный атлас: каждый слой — тайл 256×256 (или 512 на мощных устройствах), нарисованный кодом.
// Альфа-канал: у фасадов это маска стекла, у вывесок — маска ночного свечения.
import * as THREE from 'three';
import { rng, TAU, type Rng } from '../core/math';

export const LAYERS = [
  'white', 'noise', 'asphalt', 'road2', 'roadhalf', 'zebra', 'stopline', 'sidewalk', 'plaza', 'concrete', 'gravel',
  'panelA', 'panelB', 'panelBlank', 'loggia', 'stair', 'entrance',
  'stalin1', 'stalin2', 'stalinBase', 'stalinCornice',
  'modern1', 'modern2', 'curtain',
  'brick', 'brickWin', 'plaster', 'shopfront', 'shopdoor',
  'houseWin', 'houseDoor', 'siding',
  'corrugated', 'garageDoor', 'container', 'roofTile', 'roofFelt', 'roofMetal', 'wood', 'fenceWave', 'fencePicket',
  'mosaicFish', 'mosaicSun', 'mosaicShip', 'muralWhale', 'muralLight',
  'bill1', 'bill2', 'bill3', 'bill4',
  'signs0', 'signs1', 'signs2', 'signs3', 'signs4', 'signs5', 'signs6', 'signs7',
  'clock', 'hatch', 'court', 'parking', 'bark', 'leaf', 'rock',
  'leafcard', 'needle', 'tuft',
] as const;
export type LayerName = (typeof LAYERS)[number];
export const LAYER: Record<LayerName, number> = Object.fromEntries(LAYERS.map((n, i) => [n, i])) as any;

/** Вывески: по 4 на слой, пропорция 4:1. */
export const SIGNS = [
  ['ПРОДУКТЫ', '#1f7a4d', '#ffffff'], ['АПТЕКА', '#ffffff', '#1a8f5a'], ['КОФЕ', '#3a2418', '#ffd9a0'], ['ШАУРМА', '#ff5a3c', '#fff3d6'],
  ['ЦВЕТЫ', '#7b2d5b', '#ffd6ea'], ['БАНК «ЯКОРЬ»', '#0d3b4f', '#bff5ee'], ['АВТОСАЛОН', '#12181d', '#ff5a3c'], ['ТЮНИНГ', '#ffc44d', '#1a1206'],
  ['СВЕЖАЯ РЫБА', '#0f6f86', '#f2fff9'], ['ОДЕЖДА', '#f4ece0', '#1c2b33'], ['ВОКЗАЛ', '#0d2a33', '#ffffff'], ['МЭРИЯ', '#7a2e22', '#ffe6bd'],
  ['БОЛЬНИЦА', '#ffffff', '#d63a2f'], ['ПОЛИЦИЯ', '#18315f', '#ffffff'], ['ШКОЛА №7', '#d98c2b', '#fffaf0'], ['ОТЕЛЬ «БРИЗ»', '#143c46', '#ffd08a'],
  ['ГАРАЖ №17', '#5a4632', '#ffe1a8'], ['МОИ ДОКУМЕНТЫ', '#9a4b2d', '#fff4e6'], ['АЗС «ШТИЛЬ»', '#25c2b7', '#06303a'], ['СТО «ВИНТ»', '#c8402a', '#ffffff'],
  ['КУРЬЕРЫ «СТРИЖ»', '#ffd23f', '#20180a'], ['ТАКСОПАРК', '#141414', '#ffd23f'], ['ПОРТ ПРИБОЙСК', '#0b3240', '#ffb36b'], ['ПЕКАРНЯ', '#a65a2e', '#fff0d2'],
  ['КИНОТЕАТР «МАЯК»', '#2a1740', '#ff9ad5'], ['ТЦ «ГАВАНЬ»', '#e8f6f2', '#0f6f86'], ['СПОРТЗАЛ', '#1d1f24', '#b6ff5c'], ['РЕСТОРАН «ШТОРМ»', '#401a16', '#ffcf8f'],
  ['ПОЖАРНАЯ ЧАСТЬ', '#b8271b', '#ffffff'], ['РАЗБОРКА', '#33302c', '#ffb13d'], ['ЦЕНТР ЗАНЯТОСТИ', '#1d6a80', '#ffffff'], ['АВТОЗАПЧАСТИ', '#22384a', '#8fd6ff'],
] as const;
export const signLayer = (i: number): { layer: number; v0: number; v1: number } => {
  const layer = LAYER.signs0 + Math.floor(i / 4);
  const row = i % 4;
  return { layer, v0: 1 - (row + 1) / 4, v1: 1 - row / 4 };
};
export const SIGN = Object.fromEntries(SIGNS.map((s, i) => [s[0], i])) as Record<(typeof SIGNS)[number][0], number>;

type Ctx = CanvasRenderingContext2D;
interface Pen { c: Ctx; m: Ctx; r: Rng }

const T = 256;

function fill(c: Ctx, col: string, x = 0, y = 0, w = T, h = T) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function speckle(p: Pen, n: number, alpha: number, size = 2, dark = true, light = true) {
  const { c, r } = p;
  for (let i = 0; i < n; i++) {
    const d = r() < 0.5;
    if (d ? !dark : !light) continue;
    c.fillStyle = d ? `rgba(0,0,0,${alpha * r()})` : `rgba(255,255,255,${alpha * r()})`;
    const s = 0.5 + r() * size;
    c.fillRect(r() * T, r() * T, s, s);
  }
}
/** Мягкие пятна: загрязнение и выгорание; рисуются с переносом через край, чтобы тайл был бесшовным. */
function blotches(p: Pen, n: number, alpha: number, rmin = 20, rmax = 70) {
  const { c, r } = p;
  for (let i = 0; i < n; i++) {
    const x = r() * T, y = r() * T, rad = rmin + r() * (rmax - rmin);
    const col = r() < 0.55 ? '0,0,0' : '255,255,255';
    for (const ox of [-T, 0, T]) for (const oy of [-T, 0, T]) {
      const cx = x + ox, cy = y + oy;
      if (cx < -rad || cy < -rad || cx > T + rad || cy > T + rad) continue;
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, `rgba(${col},${alpha})`);
      g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g;
      c.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }
}
function glass(p: Pen, x: number, y: number, w: number, h: number, curtains = true) {
  const { c, m, r } = p;
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#5a7480');
  g.addColorStop(1, '#2c3f49');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  if (curtains) {
    c.fillStyle = 'rgba(236,226,205,.75)';
    const cw = w * (0.16 + r() * 0.12);
    c.fillRect(x, y, cw, h);
    c.fillRect(x + w - cw, y, cw, h);
    c.fillStyle = 'rgba(236,226,205,.35)';
    c.fillRect(x, y, w, h * 0.12);
  }
  m.fillStyle = '#fff';
  m.fillRect(x, y, w, h);
}
interface WinOpt { frame?: string; panes?: number; transom?: number; curtains?: boolean; sill?: boolean; fw?: number }
function windowAt(p: Pen, x: number, y: number, w: number, h: number, o: WinOpt = {}) {
  const { c, m } = p;
  const fw = o.fw ?? 5;
  // тень проёма
  c.fillStyle = 'rgba(0,0,0,.38)';
  c.fillRect(x - 3, y - 4, w + 6, h + 6);
  c.fillStyle = o.frame ?? '#f3f1ea';
  c.fillRect(x, y, w, h);
  const panes = o.panes ?? 2;
  const pw = (w - fw * (panes + 1)) / panes;
  for (let i = 0; i < panes; i++) {
    const px = x + fw + i * (pw + fw);
    if (o.transom) {
      const th = h * o.transom;
      glass(p, px, y + fw, pw, th - fw, false);
      glass(p, px, y + th + fw * 0.7, pw, h - th - fw * 1.7, o.curtains ?? true);
    } else glass(p, px, y + fw, pw, h - fw * 2, o.curtains ?? true);
  }
  // тень сверху на стекле — глубина
  const g = c.createLinearGradient(0, y, 0, y + 22);
  g.addColorStop(0, 'rgba(0,0,0,.45)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x, y, w, 22);
  if (o.sill !== false) {
    c.fillStyle = '#e9e6de';
    c.fillRect(x - 6, y + h, w + 12, 6);
    c.fillStyle = 'rgba(0,0,0,.28)';
    c.fillRect(x - 6, y + h + 6, w + 12, 5);
  }
  m.fillStyle = '#000';
}
function panelJoints(p: Pen, col = 'rgba(40,40,44,.55)') {
  const { c } = p;
  c.fillStyle = col;
  c.fillRect(0, 0, T, 3);
  c.fillRect(0, T - 2, T, 2);
  c.fillRect(0, 0, 2, T);
  c.fillRect(T - 2, 0, 2, T);
  c.fillStyle = 'rgba(255,255,255,.25)';
  c.fillRect(2, 3, T - 4, 2);
}
/** Потёки под швами и подоконниками. */
function drips(p: Pen, n: number, alpha = 0.1) {
  const { c, r } = p;
  for (let i = 0; i < n; i++) {
    const x = r() * T, y = r() * T * 0.6, h = 30 + r() * 110, w = 2 + r() * 7;
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, `rgba(30,26,20,${alpha})`);
    g.addColorStop(1, 'rgba(30,26,20,0)');
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  }
}
function bricks(p: Pen, bw: number, bh: number, base: string, mortar: string, jitter = 0.18, x0 = 0, y0 = 0, w = T, h = T) {
  const { c, r } = p;
  fill(c, mortar, x0, y0, w, h);
  let row = 0;
  for (let y = y0; y < y0 + h; y += bh, row++) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let x = x0 + off; x < x0 + w; x += bw) {
      c.fillStyle = base;
      c.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      c.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * jitter})` : `rgba(255,255,255,${r() * jitter * 0.8})`;
      c.fillRect(x + 1, y + 1, bw - 2, bh - 2);
    }
  }
}
/** Мозаика: рисуем крупные формы, затем разбиваем на смальту с вариацией тона. */
function tesserae(p: Pen, cell: number) {
  const { c, r } = p;
  for (let y = 0; y < T; y += cell)
    for (let x = 0; x < T; x += cell) {
      c.fillStyle = r() < 0.5 ? `rgba(0,0,0,${r() * 0.2})` : `rgba(255,255,255,${r() * 0.22})`;
      c.fillRect(x, y, cell, cell);
    }
  c.strokeStyle = 'rgba(30,30,34,.22)';
  c.lineWidth = 0.7;
  c.beginPath();
  for (let i = 0; i <= T; i += cell) {
    c.moveTo(i, 0); c.lineTo(i, T);
    c.moveTo(0, i); c.lineTo(T, i);
  }
  c.stroke();
}
function waves(c: Ctx, y: number, amp: number, len: number, col: string, phase = 0) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(0, T);
  for (let x = 0; x <= T; x += 4) c.lineTo(x, y + Math.sin(((x / len) * TAU) + phase) * amp);
  c.lineTo(T, T);
  c.fill();
}
function fishShape(c: Ctx, x: number, y: number, s: number, body: string, fin: string, dir = 1) {
  c.save();
  c.translate(x, y);
  c.scale(dir * s, s);
  c.fillStyle = fin;
  c.beginPath(); c.moveTo(-34, 0); c.lineTo(-62, -20); c.lineTo(-54, 0); c.lineTo(-62, 20); c.fill();
  c.beginPath(); c.moveTo(-10, -17); c.quadraticCurveTo(4, -38, 20, -13); c.fill();
  c.beginPath(); c.moveTo(-4, 15); c.quadraticCurveTo(4, 32, 16, 12); c.fill();
  c.fillStyle = body;
  c.beginPath(); c.moveTo(-40, 0); c.quadraticCurveTo(0, -34, 44, 0); c.quadraticCurveTo(0, 34, -40, 0); c.fill();
  c.strokeStyle = fin; c.lineWidth = 4;
  for (const k of [-16, -2, 12]) { c.beginPath(); c.moveTo(k, -15); c.quadraticCurveTo(k + 8, 0, k, 15); c.stroke(); }
  c.fillStyle = '#fff'; c.beginPath(); c.arc(29, -4, 5, 0, TAU); c.fill();
  c.fillStyle = '#10222b'; c.beginPath(); c.arc(30, -4, 2.4, 0, TAU); c.fill();
  c.restore();
}
function txt(c: Ctx, s: string, x: number, y: number, size: number, col: string, maxW = 236, weight = 800, font = 'Unbounded') {
  c.fillStyle = col;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  let sz = size;
  do {
    c.font = `${weight} ${sz}px ${font}, "Golos Text", Arial, sans-serif`;
    if (c.measureText(s).width <= maxW) break;
    sz -= 1;
  } while (sz > 8);
  c.fillText(s, x, y);
}

const DRAW: Record<LayerName, (p: Pen) => void> = {
  white: ({ c }) => fill(c, '#fff'),
  noise: (p) => { fill(p.c, '#808080'); blotches(p, 60, 0.16, 8, 46); speckle(p, 5200, 0.3, 2.2); },
  asphalt: (p) => asphalt(p),
  road2: (p) => {
    asphalt(p);
    const { c } = p;
    c.fillStyle = 'rgba(238,238,232,.88)';
    c.fillRect(8, 0, 5, T); c.fillRect(T - 13, 0, 5, T);
    c.fillRect(T / 2 - 2.5, 40, 5, 122);
    wear(p);
  },
  roadhalf: (p) => {
    asphalt(p);
    const { c } = p;
    c.fillStyle = 'rgba(238,238,232,.9)';
    c.fillRect(T - 13, 0, 5, T);
    c.fillRect(3, 0, 5, T);
    c.fillRect(T / 2 - 2.5, 40, 5, 122);
    wear(p);
  },
  zebra: (p) => {
    asphalt(p);
    const { c } = p;
    c.fillStyle = 'rgba(244,243,236,.93)';
    for (let i = 0; i < 8; i++) c.fillRect(i * 32 + 7, 0, 18, T);
    wear(p, 1.6);
  },
  stopline: (p) => { asphalt(p); fill(p.c, 'rgba(244,243,236,.93)', 0, 0, T, T); wear(p); },
  sidewalk: (p) => {
    const { c, r } = p;
    fill(c, '#8f8a80');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
      const v = 176 + r() * 26;
      c.fillStyle = `rgb(${v},${v - 5},${v - 15})`;
      c.fillRect(x * 64 + (y % 2 ? -32 : 0) + 1.5, y * 32 + 1.5, 61, 29);
      if (y % 2 && x === 0) c.fillRect(T - 32 + 1.5, y * 32 + 1.5, 61, 29);
    }
    speckle(p, 1600, 0.16);
    blotches(p, 7, 0.07);
  },
  plaza: (p) => {
    const { c, r } = p;
    fill(c, '#9b9284');
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const k = (x + y) % 4 === 0;
      const v = r() * 18;
      c.fillStyle = k ? `rgb(${188 + v},${150 + v},${126 + v})` : `rgb(${206 + v},${198 + v},${182 + v})`;
      c.fillRect(x * 32 + 1, y * 32 + 1, 30, 30);
    }
    speckle(p, 1400, 0.12);
    blotches(p, 6, 0.06);
  },
  concrete: (p) => {
    const { c } = p;
    fill(c, '#b4b0a6');
    blotches(p, 16, 0.09);
    speckle(p, 2600, 0.14);
    c.strokeStyle = 'rgba(50,48,44,.55)'; c.lineWidth = 3;
    c.strokeRect(0, 0, T, T);
    c.beginPath(); c.moveTo(T / 2, 0); c.lineTo(T / 2, T); c.moveTo(0, T / 2); c.lineTo(T, T / 2); c.stroke();
  },
  gravel: (p) => { fill(p.c, '#a89b86'); blotches(p, 20, 0.12, 10, 50); speckle(p, 6500, 0.42, 3.4); },
  panelA: (p) => { panelWall(p); windowAt(p, 66, 66, 124, 108, { panes: 2 }); panelJoints(p); },
  panelB: (p) => { panelWall(p); windowAt(p, 42, 66, 172, 108, { panes: 3 }); panelJoints(p); },
  panelBlank: (p) => { panelWall(p); drips(p, 5, 0.12); panelJoints(p); },
  loggia: (p) => {
    const { c } = p;
    fill(c, '#d9d6cd');
    fill(c, 'rgba(0,0,0,.5)', 0, 0, T, 14);
    windowAt(p, 8, 16, 240, 122, { panes: 4, sill: false, curtains: true, fw: 6 });
    // экран балкона
    fill(c, '#ffffff', 4, 142, 248, 104);
    c.fillStyle = 'rgba(0,0,0,.1)';
    for (let x = 10; x < 250; x += 12) c.fillRect(x, 142, 3, 104);
    fill(c, 'rgba(0,0,0,.35)', 0, 246, T, 10);
    fill(c, 'rgba(0,0,0,.3)', 4, 138, 248, 5);
    drips(p, 4, 0.12);
  },
  stair: (p) => { panelWall(p); windowAt(p, 88, 6, 80, 76, { panes: 1, curtains: false }); windowAt(p, 88, 150, 80, 76, { panes: 1, curtains: false }); c2(p); },
  entrance: (p) => {
    panelWall(p);
    const { c, m } = p;
    fill(c, 'rgba(0,0,0,.45)', 62, 58, 132, 198);
    fill(c, '#6b4a34', 68, 64, 120, 192);
    fill(c, '#5a3d2a', 74, 72, 52, 178); fill(c, '#5a3d2a', 130, 72, 52, 178);
    glass(p, 82, 84, 36, 58, false); glass(p, 138, 84, 36, 58, false);
    fill(c, '#d8b25a', 122, 160, 5, 18); fill(c, '#d8b25a', 130, 160, 5, 18);
    fill(c, '#cfd3d2', 200, 118, 18, 28); fill(c, '#25323a', 203, 122, 12, 8);
    fill(c, '#d8d4c8', 40, 40, 176, 16); fill(c, 'rgba(0,0,0,.35)', 40, 56, 176, 6);
    fill(c, '#ffe9b0', 116, 46, 24, 8); m.fillStyle = '#fff'; m.fillRect(116, 46, 24, 8);
  },
  stalin1: (p) => {
    plaster(p);
    const { c } = p;
    fill(c, '#fffaf0', 66, 40, 124, 178); fill(c, 'rgba(0,0,0,.25)', 66, 214, 124, 5);
    fill(c, '#fffaf0', 56, 28, 144, 16); fill(c, 'rgba(0,0,0,.28)', 58, 44, 140, 5);
    windowAt(p, 80, 56, 96, 146, { panes: 2, transom: 0.3 });
  },
  stalin2: (p) => {
    plaster(p);
    const { c, m } = p;
    c.fillStyle = '#fffaf0';
    c.beginPath(); c.arc(128, 86, 66, Math.PI, 0); c.rect(62, 86, 132, 134); c.fill();
    c.fillStyle = 'rgba(0,0,0,.4)';
    c.beginPath(); c.arc(128, 88, 50, Math.PI, 0); c.rect(78, 88, 100, 122); c.fill();
    c.save(); c.beginPath(); c.arc(128, 90, 46, Math.PI, 0); c.rect(82, 90, 92, 116); c.clip();
    glass(p, 82, 44, 92, 164, true); c.restore();
    m.fillStyle = '#000'; m.fillRect(0, 0, T, 44);
    fill(c, '#f3efe4', 124, 44, 7, 164); fill(c, '#f3efe4', 82, 94, 92, 7);
    fill(c, '#e6dfcf', 54, 210, 148, 9); fill(c, 'rgba(0,0,0,.3)', 54, 219, 148, 5);
    fill(c, '#fffaf0', 118, 14, 20, 26);
  },
  stalinBase: (p) => {
    const { c, r } = p;
    fill(c, '#c9bda8');
    for (let y = 0; y < 6; y++) for (let x = -1; x < 3; x++) {
      const v = 212 + r() * 18;
      c.fillStyle = `rgb(${v},${v - 9},${v - 28})`;
      c.fillRect(x * 128 + (y % 2 ? 64 : 0) + 3, y * 43 + 3, 122, 37);
    }
    speckle(p, 1200, 0.1);
    windowAt(p, 74, 62, 108, 140, { panes: 2, transom: 0.28, frame: '#6a4a36' });
  },
  stalinCornice: (p) => {
    const { c } = p;
    fill(c, '#f3ead8');
    fill(c, 'rgba(0,0,0,.35)', 0, 0, T, 10);
    for (let x = 0; x < T; x += 32) { fill(c, '#fffaf0', x + 6, 26, 20, 58); fill(c, 'rgba(0,0,0,.28)', x + 26, 30, 5, 58); }
    fill(c, '#fffaf0', 0, 96, T, 22); fill(c, 'rgba(0,0,0,.3)', 0, 118, T, 7);
    for (let x = 16; x < T; x += 64) { c.fillStyle = '#e2d3b6'; c.beginPath(); c.arc(x + 16, 182, 20, 0, TAU); c.fill(); c.fillStyle = '#cdb98f'; c.beginPath(); c.arc(x + 16, 182, 11, 0, TAU); c.fill(); }
  },
  modern1: (p) => {
    const { c } = p;
    fill(c, '#f1f1ee'); speckle(p, 700, 0.06);
    fill(c, '#55606a', 176, 0, 80, T);
    windowAt(p, 22, 26, 142, 206, { panes: 2, frame: '#2b3238', sill: false, fw: 5 });
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 2; c.strokeRect(0, 0, T, T);
  },
  modern2: (p) => {
    const { c } = p;
    fill(c, '#e8e6e0'); speckle(p, 700, 0.06);
    windowAt(p, 12, 20, 232, 170, { panes: 3, frame: '#2b3238', sill: false });
    fill(c, 'rgba(190,225,228,.75)', 6, 150, 244, 82); fill(c, '#7c868c', 4, 146, 248, 6);
    fill(c, 'rgba(0,0,0,.28)', 0, 236, T, 20);
  },
  curtain: (p) => {
    const { c } = p;
    fill(c, '#39464e');
    for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) glass(p, 5 + i * 126, 6 + k * 126, 120, 120, false);
    fill(c, 'rgba(18,30,38,.35)', 0, 200, T, 56);
  },
  brick: (p) => { bricks(p, 32, 12.8, '#c98a6c', '#b9a893'); speckle(p, 800, 0.1); },
  brickWin: (p) => { bricks(p, 32, 12.8, '#c98a6c', '#b9a893'); windowAt(p, 70, 60, 116, 126, { panes: 2, transom: 0.28 }); },
  plaster: (p) => plaster(p),
  shopfront: (p) => {
    const { c, m, r } = p;
    fill(c, '#3b4349');
    glass(p, 8, 14, 240, 190, false);
    // витрина с товаром
    const cols = ['#e0533d', '#ffc44d', '#25a79c', '#e9e4d8', '#7b4bb0', '#4c8f4a'];
    for (let s = 0; s < 3; s++) { fill(c, '#c9b79a', 14, 78 + s * 46, 228, 5); for (let x = 18; x < 234; x += 16) { const h = 14 + r() * 20; fill(c, cols[Math.floor(r() * cols.length)], x, 78 + s * 46 - h, 12, h); } }
    c.fillStyle = 'rgba(150,190,200,.18)'; c.beginPath(); c.moveTo(20, 204); c.lineTo(120, 14); c.lineTo(170, 14); c.lineTo(70, 204); c.fill();
    fill(c, '#525c63', 0, 204, T, 52); fill(c, '#252c31', 0, 8, T, 6);
    m.fillStyle = '#fff'; m.fillRect(8, 14, 240, 190);
  },
  shopdoor: (p) => {
    const { c } = p;
    fill(c, '#3b4349');
    glass(p, 8, 14, 240, 236, false);
    fill(c, '#2a3136', 60, 14, 7, 242); fill(c, '#2a3136', 189, 14, 7, 242); fill(c, '#2a3136', 125, 14, 6, 242);
    fill(c, '#d9dfe1', 112, 120, 6, 46); fill(c, '#d9dfe1', 138, 120, 6, 46);
    fill(c, '#2a3136', 60, 40, 136, 6); fill(c, '#e9f4ee', 76, 70, 38, 24);
  },
  houseWin: (p) => {
    siding(p);
    const { c } = p;
    fill(c, '#ffffff', 58, 54, 140, 138);
    windowAt(p, 72, 66, 112, 114, { panes: 2, transom: 0.3 });
    fill(c, '#3c7f86', 28, 58, 32, 128); fill(c, '#3c7f86', 196, 58, 32, 128);
    c.fillStyle = 'rgba(0,0,0,.2)'; for (let y = 64; y < 184; y += 10) { c.fillRect(31, y, 26, 3); c.fillRect(199, y, 26, 3); }
  },
  houseDoor: (p) => {
    siding(p);
    const { c } = p;
    fill(c, '#fff', 76, 46, 104, 210); fill(c, '#8a4b2f', 86, 56, 84, 200);
    fill(c, 'rgba(0,0,0,.22)', 96, 70, 28, 70); fill(c, 'rgba(0,0,0,.22)', 132, 70, 28, 70); fill(c, 'rgba(0,0,0,.22)', 96, 156, 28, 86); fill(c, 'rgba(0,0,0,.22)', 132, 156, 28, 86);
    fill(c, '#f0cf73', 158, 150, 6, 10);
  },
  siding: (p) => siding(p),
  corrugated: (p) => {
    const { c } = p;
    fill(c, '#dfe2e2');
    for (let x = 0; x < T; x += 16) { fill(c, 'rgba(0,0,0,.24)', x, 0, 5, T); fill(c, 'rgba(255,255,255,.4)', x + 9, 0, 4, T); }
    drips(p, 9, 0.18); blotches(p, 6, 0.06);
  },
  garageDoor: (p) => {
    const { c, r } = p;
    fill(c, '#b8a68e'); speckle(p, 900, 0.12);
    fill(c, 'rgba(0,0,0,.4)', 18, 34, 220, 222);
    fill(c, '#ffffff', 24, 40, 102, 216); fill(c, '#ffffff', 130, 40, 102, 216);
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 4;
    for (const x of [24, 130]) { c.strokeRect(x + 6, 48, 90, 200); c.beginPath(); c.moveTo(x + 6, 48); c.lineTo(x + 96, 248); c.stroke(); }
    fill(c, '#4a4036', 116, 150, 26, 12);
    for (let i = 0; i < 12; i++) fill(c, `rgba(140,70,30,${0.1 + r() * 0.25})`, 24 + r() * 200, 200 + r() * 50, 6 + r() * 22, 4 + r() * 10);
  },
  container: (p) => {
    const { c } = p;
    fill(c, '#f2f2f2');
    for (let x = 0; x < T; x += 21.33) { fill(c, 'rgba(0,0,0,.26)', x, 10, 6, T - 20); fill(c, 'rgba(255,255,255,.5)', x + 11, 10, 5, T - 20); }
    fill(c, '#cfcfcf', 0, 0, T, 10); fill(c, '#9e9e9e', 0, T - 10, T, 10);
    fill(c, 'rgba(255,255,255,.85)', 150, 40, 78, 26); fill(c, 'rgba(20,30,36,.8)', 156, 46, 50, 5); fill(c, 'rgba(20,30,36,.8)', 156, 55, 34, 5);
    drips(p, 10, 0.22);
  },
  roofTile: (p) => {
    const { c, r } = p;
    fill(c, '#a34a2e');
    for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) {
      const v = r() * 34;
      c.fillStyle = `rgb(${196 + v},${96 + v * 0.7},${62 + v * 0.5})`;
      const cx = x * 32 + (y % 2 ? 16 : 0) + 16, cy = y * 32;
      c.beginPath(); c.moveTo(cx - 15, cy); c.lineTo(cx + 15, cy); c.lineTo(cx + 15, cy + 20); c.quadraticCurveTo(cx, cy + 36, cx - 15, cy + 20); c.fill();
      fill(c, 'rgba(60,16,6,.3)', cx - 16, cy, 32, 4);
    }
  },
  roofFelt: (p) => { fill(p.c, '#77787a'); blotches(p, 18, 0.12); speckle(p, 2400, 0.16); fill(p.c, 'rgba(0,0,0,.2)', 0, 0, T, 3); fill(p.c, 'rgba(0,0,0,.2)', 0, 128, T, 3); },
  roofMetal: (p) => { const { c } = p; fill(c, '#e3e6e6'); for (let x = 0; x < T; x += 64) { fill(c, 'rgba(0,0,0,.32)', x, 0, 4, T); fill(c, 'rgba(255,255,255,.55)', x + 4, 0, 4, T); } blotches(p, 8, 0.07); },
  wood: (p) => {
    const { c, r } = p;
    for (let i = 0; i < 8; i++) {
      const v = r() * 34;
      fill(c, `rgb(${168 + v},${122 + v * 0.9},${78 + v * 0.7})`, 0, i * 32, T, 32);
      fill(c, 'rgba(40,22,8,.6)', 0, i * 32, T, 2.5);
      for (let k = 0; k < 10; k++) fill(c, `rgba(70,40,16,${r() * 0.22})`, r() * T, i * 32 + 4 + r() * 24, 30 + r() * 100, 1.4);
      fill(c, 'rgba(40,22,8,.6)', (i * 97) % T, i * 32, 2.5, 32);
    }
  },
  fenceWave: (p) => {
    const { c } = p;
    fill(c, '#d3cfc4'); speckle(p, 1500, 0.12); blotches(p, 9, 0.09);
    for (let i = 0; i < 5; i++) {
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 8; c.beginPath();
      for (let x = 0; x <= T; x += 4) { const y = 52 + i * 38 + Math.sin((x / 128) * TAU) * 12; x ? c.lineTo(x, y + 4) : c.moveTo(x, y + 4); }
      c.stroke();
      c.strokeStyle = '#ece8dd'; c.lineWidth = 7; c.beginPath();
      for (let x = 0; x <= T; x += 4) { const y = 50 + i * 38 + Math.sin((x / 128) * TAU) * 12; x ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke();
    }
    fill(c, '#bdb8ab', 0, 0, T, 22); fill(c, 'rgba(0,0,0,.35)', 0, 0, 5, T); fill(c, 'rgba(0,0,0,.25)', 0, 234, T, 22);
  },
  fencePicket: (p) => {
    const { c, r } = p;
    for (let i = 0; i < 8; i++) { const v = r() * 22; fill(c, `rgb(${222 - v},${222 - v},${216 - v})`, i * 32, 0, 32, T); fill(c, 'rgba(0,0,0,.42)', i * 32, 0, 4, T); }
    fill(c, 'rgba(0,0,0,.18)', 0, 60, T, 16); fill(c, 'rgba(0,0,0,.18)', 0, 180, T, 16);
  },
  mosaicFish: (p) => {
    const { c } = p;
    fill(c, '#f0d9a6'); fill(c, '#ffb45c', 0, 0, T, 70);
    c.fillStyle = '#ff6a3d'; c.beginPath(); c.arc(186, 62, 34, 0, TAU); c.fill();
    waves(c, 86, 9, 86, '#2f9fa6'); waves(c, 128, 11, 110, '#1b7484', 1.2); waves(c, 178, 10, 92, '#0f4c60', 2.6);
    fishShape(c, 88, 118, 1.15, '#ffd45e', '#e0533d'); fishShape(c, 176, 170, 0.95, '#f7f0dc', '#25c2b7', -1); fishShape(c, 74, 212, 0.8, '#ff8a5c', '#ffd45e');
    tesserae(p, 5.12);
  },
  mosaicSun: (p) => {
    const { c } = p;
    fill(c, '#1b6f86');
    c.save(); c.translate(128, 126);
    for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); c.fillStyle = i % 2 ? '#ffc44d' : '#ff7a45'; c.beginPath(); c.moveTo(-9, -50); c.lineTo(0, -118); c.lineTo(9, -50); c.fill(); }
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.fill();
    c.fillStyle = '#ff7a45'; c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.fill();
    c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill();
    c.restore();
    waves(c, 214, 8, 64, '#f4ead2'); waves(c, 228, 8, 64, '#25a79c', 1.5);
    c.fillStyle = '#f7f4ea';
    for (const [x, y] of [[44, 48], [208, 40], [216, 176], [30, 170]]) { c.beginPath(); c.moveTo(x - 22, y - 6); c.quadraticCurveTo(x - 10, y - 16, x, y); c.quadraticCurveTo(x + 10, y - 16, x + 22, y - 6); c.quadraticCurveTo(x + 9, y - 7, x, y + 7); c.quadraticCurveTo(x - 9, y - 7, x - 22, y - 6); c.fill(); }
    tesserae(p, 5.12);
  },
  mosaicShip: (p) => {
    const { c } = p;
    fill(c, '#ffcf8f'); fill(c, '#f39a63', 0, 118, T, 60);
    c.fillStyle = '#fff6e0'; c.beginPath(); c.arc(62, 62, 30, 0, TAU); c.fill();
    c.fillStyle = '#b3402c'; c.beginPath(); c.moveTo(40, 150); c.lineTo(228, 150); c.lineTo(198, 204); c.lineTo(66, 204); c.fill();
    fill(c, '#f4ead2', 76, 118, 104, 32); fill(c, '#0f4c60', 118, 74, 32, 46); fill(c, '#ffc44d', 118, 84, 32, 9);
    c.fillStyle = '#123b4a'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(90 + i * 19, 134, 5.5, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(250,246,236,.85)'; for (const [x, y, q] of [[146, 58, 13], [168, 46, 17], [198, 38, 20]]) { c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); }
    waves(c, 190, 9, 74, '#25a79c'); waves(c, 212, 9, 90, '#12607a', 1.8);
    tesserae(p, 5.12);
  },
  muralWhale: (p) => {
    const { c } = p;
    const g = c.createLinearGradient(0, 0, 0, T); g.addColorStop(0, '#ff9d6b'); g.addColorStop(0.5, '#e8567a'); g.addColorStop(1, '#4b2a7b');
    c.fillStyle = g; c.fillRect(0, 0, T, T);
    c.fillStyle = '#fbe9c8'; c.beginPath(); c.arc(190, 58, 28, 0, TAU); c.fill();
    c.fillStyle = '#152a52'; c.beginPath(); c.moveTo(18, 160); c.bezierCurveTo(30, 92, 142, 86, 190, 136); c.bezierCurveTo(206, 150, 214, 128, 206, 108); c.bezierCurveTo(222, 114, 228, 120, 230, 134); c.bezierCurveTo(238, 124, 248, 122, 254, 124); c.bezierCurveTo(246, 160, 220, 178, 188, 180); c.bezierCurveTo(130, 212, 40, 206, 18, 160); c.fill();
    c.fillStyle = '#e9f3f0'; c.beginPath(); c.moveTo(24, 172); c.bezierCurveTo(60, 178, 110, 184, 150, 190); c.bezierCurveTo(104, 208, 46, 202, 24, 172); c.fill();
    c.strokeStyle = '#152a52'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(34 + i * 6, 174 + i * 3); c.lineTo(120 + i * 6, 184 + i * 3); c.stroke(); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(56, 148, 6, 0, TAU); c.fill(); c.fillStyle = '#152a52'; c.beginPath(); c.arc(57, 148, 3, 0, TAU); c.fill();
    c.strokeStyle = '#8ff0e6'; c.lineWidth = 6; c.lineCap = 'round'; for (const k of [-1, 0, 1]) { c.beginPath(); c.moveTo(96, 96); c.quadraticCurveTo(96 + k * 10, 60, 96 + k * 26, 52 + Math.abs(k) * 12); c.stroke(); }
    waves(c, 226, 8, 60, '#25c2b7');
  },
  muralLight: (p) => {
    const { c } = p;
    const g = c.createLinearGradient(0, 0, 0, T); g.addColorStop(0, '#0d2a4a'); g.addColorStop(1, '#167a8a');
    c.fillStyle = g; c.fillRect(0, 0, T, T);
    c.fillStyle = 'rgba(255,220,130,.5)'; c.beginPath(); c.moveTo(128, 62); c.lineTo(256, 8); c.lineTo(256, 96); c.fill(); c.beginPath(); c.moveTo(128, 62); c.lineTo(0, 20); c.lineTo(0, 88); c.fill();
    c.fillStyle = '#f6f3ea'; c.beginPath(); c.moveTo(108, 78); c.lineTo(148, 78); c.lineTo(160, 214); c.lineTo(96, 214); c.fill();
    c.fillStyle = '#ff5a3c'; for (const y of [96, 140, 184]) { c.beginPath(); const a = 108 - ((y - 78) / 136) * 12, b = 148 + ((y - 78) / 136) * 12; c.moveTo(a, y); c.lineTo(b, y); c.lineTo(b + 2, y + 22); c.lineTo(a - 2, y + 22); c.fill(); }
    fill(c, '#26343c', 104, 70, 48, 8); fill(c, '#ffd777', 114, 48, 28, 22); c.fillStyle = '#ff5a3c'; c.beginPath(); c.moveTo(108, 48); c.lineTo(128, 26); c.lineTo(148, 48); c.fill();
    waves(c, 206, 10, 70, '#0c4256'); waves(c, 226, 9, 88, '#25c2b7', 2);
  },
  bill1: (p) => billboard(p, ['#ff5a3c', '#ffb35c'], 'ШАУРМА', 'У ДЯДИ АРАМА', '#fff6e2', 'sun'),
  bill2: (p) => billboard(p, ['#0d3b4f', '#25c2b7'], 'БАНК «ЯКОРЬ»', 'ДЕРЖИТ НА ПЛАВУ', '#eafff9', 'anchor'),
  bill3: (p) => billboard(p, ['#17110d', '#7a2417'], 'КАТРАН GT', 'АКУЛА НА ДОРОГЕ', '#ffd9c2', 'shark'),
  bill4: (p) => billboard(p, ['#1a5d3a', '#8fd06a'], 'ЭКОПАРК', 'СОСНЫ. МОРЕ. ТЫ.', '#f7ffe9', 'tree'),
  signs0: (p) => signs(p, 0), signs1: (p) => signs(p, 4), signs2: (p) => signs(p, 8), signs3: (p) => signs(p, 12),
  signs4: (p) => signs(p, 16), signs5: (p) => signs(p, 20), signs6: (p) => signs(p, 24), signs7: (p) => signs(p, 28),
  clock: ({ c, m }) => {
    fill(c, '#e9dfc9');
    c.fillStyle = '#26343c'; c.beginPath(); c.arc(128, 128, 116, 0, TAU); c.fill();
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(128, 128, 104, 0, TAU); c.fill();
    m.fillStyle = '#fff'; m.beginPath(); m.arc(128, 128, 104, 0, TAU); m.fill();
    c.save(); c.translate(128, 128); c.fillStyle = '#26343c';
    for (let i = 0; i < 12; i++) { c.fillRect(-4, -98, 8, i % 3 ? 14 : 26); c.rotate(TAU / 12); }
    c.save(); c.rotate(-0.9); c.fillRect(-5, -58, 10, 66); c.restore(); c.save(); c.rotate(1.9); c.fillRect(-3.5, -84, 7, 94); c.restore();
    c.fillStyle = '#ff5a3c'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.restore();
  },
  hatch: (p) => { const { c } = p; fill(c, '#ffc44d'); c.fillStyle = '#1b1b1b'; for (let i = -4; i < 8; i++) { c.beginPath(); c.moveTo(i * 64, T); c.lineTo(i * 64 + 32, T); c.lineTo(i * 64 + 32 + T, 0); c.lineTo(i * 64 + T, 0); c.fill(); } speckle(p, 500, 0.15); },
  court: (p) => { const { c } = p; fill(c, '#c8634a'); speckle(p, 2600, 0.12); c.strokeStyle = '#f7f2e6'; c.lineWidth = 5; c.strokeRect(12, 12, 232, 232); c.beginPath(); c.moveTo(12, 128); c.lineTo(244, 128); c.stroke(); c.beginPath(); c.arc(128, 128, 30, 0, TAU); c.stroke(); c.fillStyle = 'rgba(37,122,140,.9)'; c.fillRect(92, 14, 72, 46); c.fillRect(92, 196, 72, 46); c.strokeRect(92, 14, 72, 46); c.strokeRect(92, 196, 72, 46); },
  parking: (p) => { asphalt(p); fill(p.c, 'rgba(240,240,234,.9)', 0, 0, 7, T); fill(p.c, 'rgba(240,240,234,.9)', 0, 0, T, 5); wear(p); },
  bark: (p) => { const { c, r } = p; fill(c, '#a58a6c'); for (let i = 0; i < 90; i++) fill(c, `rgba(40,24,12,${r() * 0.4})`, r() * T, r() * T, 3 + r() * 6, 20 + r() * 60); },
  leaf: (p) => { fill(p.c, '#c9d6b4'); const { c, r } = p; for (let i = 0; i < 700; i++) { c.fillStyle = r() < 0.5 ? `rgba(30,60,20,${0.1 + r() * 0.26})` : `rgba(255,255,210,${r() * 0.36})`; c.beginPath(); c.ellipse(r() * T, r() * T, 4 + r() * 9, 3 + r() * 5, r() * 3, 0, TAU); c.fill(); } },
  rock: (p) => { fill(p.c, '#b7aea1'); blotches(p, 40, 0.16, 12, 60); speckle(p, 3000, 0.2, 3); const { c, r } = p; c.strokeStyle = 'rgba(40,34,28,.3)'; for (let i = 0; i < 18; i++) { c.lineWidth = 1 + r() * 2; let x = r() * T, y = r() * T; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 60; y += r() * 36; c.lineTo(x, y); } c.stroke(); } },
  // Карточки листвы: в маске белое — прозрачно, чёрное — лист.
  leafcard: (p) => {
    const { c, m, r } = p;
    fill(c, '#aebf8c'); fill(m, '#fff'); m.fillStyle = '#000';
    for (let i = 0; i < 150; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, l = 13 + r() * 9, w = 6 + r() * 4, rot = a + (r() - 0.5) * 1.6, v = 0.62 + r() * 0.38 + (128 - y) / 900;
      c.fillStyle = `rgb(${Math.min(255, 214 * v + 18 * r())},${Math.min(255, 236 * v)},${Math.min(255, 158 * v)})`;
      for (const q of [c, m]) { q.save(); q.translate(x, y); q.rotate(rot); q.beginPath(); q.moveTo(-l, 0); q.quadraticCurveTo(0, -w * 1.5, l, 0); q.quadraticCurveTo(0, w * 1.5, -l, 0); q.fill(); q.restore(); }
      c.strokeStyle = 'rgba(60,80,30,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - Math.cos(rot) * l * 0.8, y - Math.sin(rot) * l * 0.8); c.lineTo(x + Math.cos(rot) * l * 0.8, y + Math.sin(rot) * l * 0.8); c.stroke();
    }
  },
  needle: (p) => {
    const { c, m, r } = p;
    fill(c, '#93a878'); fill(m, '#fff'); m.strokeStyle = '#000'; m.lineCap = c.lineCap = 'round';
    for (let i = 0; i < 44; i++) {
      const a = r() * TAU, d = r() * 60, x0 = 128 + Math.cos(a) * d * 0.5, y0 = 128 + Math.sin(a) * d * 0.5, L = 40 + r() * 26;
      for (let k = 0; k < 9; k++) { const t = k / 9, x = x0 + Math.cos(a) * L * t, y = y0 + Math.sin(a) * L * t; for (const s of [-1, 1]) { const b = a + s * 0.85, l = 18 * (1 - t * 0.5), v = 0.55 + r() * 0.45; c.strokeStyle = `rgb(${190 * v},${222 * v},${150 * v})`; c.lineWidth = m.lineWidth = 3.4; for (const q of [c, m]) { q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l); q.stroke(); } } }
    }
  },
  tuft: (p) => {
    const { c, m, r } = p;
    fill(c, '#b7c98a'); fill(m, '#fff'); m.fillStyle = '#000';
    for (let i = 0; i < 62; i++) {
      const x = 20 + r() * 216, h = 90 + r() * 150, b = (r() - 0.5) * 70, w = 4 + r() * 4, v = 0.6 + r() * 0.4;
      const g = c.createLinearGradient(0, T, 0, T - h); g.addColorStop(0, `rgb(${110 * v},${130 * v},${70 * v})`); g.addColorStop(1, `rgb(${226 * v},${240 * v},${160 * v})`); c.fillStyle = g;
      for (const q of [c, m]) { q.beginPath(); q.moveTo(x - w, T); q.quadraticCurveTo(x + b * 0.2, T - h * 0.6, x + b, T - h); q.quadraticCurveTo(x + b * 0.2 + w, T - h * 0.5, x + w, T); q.fill(); }
    }
  },
};

function c2(p: Pen) { panelJoints(p); }
function asphalt(p: Pen) {
  fill(p.c, '#6d6f74');
  blotches(p, 22, 0.07, 14, 70);
  speckle(p, 5200, 0.26, 1.8);
}
/** Потёртость разметки. */
function wear(p: Pen, k = 1) {
  const { c, r } = p;
  for (let i = 0; i < 1500 * k; i++) { c.fillStyle = `rgba(92,94,100,${0.12 + r() * 0.4})`; const x = r() * T, y = r() * T, w = 0.6 + r() * 1.8; c.fillRect(x, y, w, w + r() * 2); }
}
function panelWall(p: Pen) { fill(p.c, '#e4e1d8'); speckle(p, 2200, 0.12, 2.4); blotches(p, 7, 0.06); drips(p, 4, 0.08); }
function plaster(p: Pen) { fill(p.c, '#efe9dc'); blotches(p, 10, 0.05); speckle(p, 1100, 0.07); drips(p, 3, 0.06); }
function siding(p: Pen) { const { c } = p; fill(c, '#f2efe6'); for (let y = 0; y < T; y += 21.33) { fill(c, 'rgba(0,0,0,.22)', 0, y, T, 3); fill(c, 'rgba(255,255,255,.5)', 0, y + 3, T, 3); } speckle(p, 500, 0.08); }
function signs(p: Pen, from: number) {
  const { c, m } = p;
  for (let i = 0; i < 4; i++) {
    const s = SIGNS[from + i];
    if (!s) continue;
    const y = i * 64;
    fill(c, s[1], 0, y, T, 64);
    c.strokeStyle = s[2]; c.globalAlpha = 0.45; c.lineWidth = 2.5; c.strokeRect(4, y + 4, T - 8, 56); c.globalAlpha = 1;
    txt(c, s[0], 128, y + 34, 32, s[2], 232);
    // светится и текст, и слабее — подложка
    m.fillStyle = 'rgb(70,70,70)'; m.fillRect(0, y, T, 64);
    txt(m, s[0], 128, y + 34, 32, '#fff', 232);
  }
}
function billboard(p: Pen, grad: [string, string], title: string, sub: string, ink: string, art: 'sun' | 'anchor' | 'shark' | 'tree') {
  const { c, m } = p;
  const g = c.createLinearGradient(0, 0, T, T); g.addColorStop(0, grad[0]); g.addColorStop(1, grad[1]);
  c.fillStyle = g; c.fillRect(0, 0, T, T);
  // щит 2:1 рисуется в квадратный тайл, поэтому формы сжаты по горизонтали
  c.save(); c.translate(128, 92); c.scale(0.55, 1);
  if (art === 'sun') { c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(0, 0, 56, 0, TAU); c.fill(); c.fillStyle = '#c4702e'; c.beginPath(); c.ellipse(0, 6, 92, 24, -0.25, 0, TAU); c.fill(); c.fillStyle = '#f3d3a0'; c.beginPath(); c.ellipse(-4, 0, 90, 19, -0.25, 0, TAU); c.fill(); c.fillStyle = '#5fae4b'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(-66 + i * 17, 14 - i * 5, 8, 0, TAU); c.fill(); } }
  if (art === 'anchor') { c.strokeStyle = ink; c.lineWidth = 13; c.lineCap = 'round'; c.beginPath(); c.arc(0, -52, 14, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(0, -38); c.lineTo(0, 56); c.moveTo(-34, -16); c.lineTo(34, -16); c.stroke(); c.beginPath(); c.arc(0, 4, 54, 0.25, Math.PI - 0.25); c.stroke(); }
  if (art === 'shark') { c.fillStyle = '#ff5a3c'; c.beginPath(); c.moveTo(-120, 34); c.bezierCurveTo(-70, 0, -40, -4, -14, -8); c.lineTo(18, -62); c.lineTo(38, -6); c.bezierCurveTo(80, 2, 110, 14, 126, 40); c.closePath(); c.fill(); c.fillStyle = '#17110d'; for (const x of [-72, 76]) { c.beginPath(); c.arc(x, 38, 21, 0, TAU); c.fill(); } }
  if (art === 'tree') { c.fillStyle = '#0f3d26'; for (const [x, s] of [[-70, 0.8], [0, 1.15], [72, 0.9]] as const) for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x, -62 * s + k * 24); c.lineTo(x - (26 + k * 9) * s, -14 * s + k * 26); c.lineTo(x + (26 + k * 9) * s, -14 * s + k * 26); c.fill(); } }
  c.restore();
  txt(c, title, 128, 186, 40, ink, 238); txt(c, sub, 128, 224, 18, ink, 238, 600);
  m.fillStyle = 'rgb(120,120,120)'; m.fillRect(0, 0, T, T);
}

export interface Atlas { tex: THREE.DataArrayTexture; size: number }

/** Собирает атлас. `size` — сторона слоя в пикселях. */
export async function buildAtlas(size: number, onProgress?: (k: number) => void): Promise<Atlas> {
  const n = LAYERS.length;
  const data = new Uint8Array(size * size * 4 * n);
  const mk = () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    return cv.getContext('2d', { willReadFrequently: true })!;
  };
  const c = mk(), m = mk();
  for (let i = 0; i < n; i++) {
    const name = LAYERS[i];
    for (const x of [c, m]) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.lineCap = 'butt'; x.clearRect(0, 0, size, size); x.setTransform(size / T, 0, 0, size / T, 0, 0); }
    m.fillStyle = '#000';
    m.fillRect(0, 0, T, T);
    DRAW[name]({ c, m, r: rng(1000 + i * 77) });
    const a = c.getImageData(0, 0, size, size).data;
    const b = m.getImageData(0, 0, size, size).data;
    // canvas хранит строки сверху вниз, а v в текстуре растёт вверх
    for (let y = 0; y < size; y++) {
      let s = (size - 1 - y) * size * 4;
      let d = (i * size * size + y * size) * 4;
      for (let x = 0; x < size; x++, s += 4, d += 4) {
        data[d] = a[s]; data[d + 1] = a[s + 1]; data[d + 2] = a[s + 2]; data[d + 3] = 255 - b[s];
      }
    }
    if (i % 8 === 7) { onProgress?.(i / n); await new Promise((r) => setTimeout(r)); }
  }
  const tex = new THREE.DataArrayTexture(data, size, size, n);
  tex.format = THREE.RGBAFormat;
  tex.type = THREE.UnsignedByteType;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return { tex, size };
}
