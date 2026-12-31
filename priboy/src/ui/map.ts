// Карта: общий растр города, миникарта с GPS и полноэкранная карта с выбором точки.
import { clamp, hexLin, type V2 } from '../core/math';
import type { Game } from '../game/game';
import { HALF } from '../world/ground';
import { drawIcon, KIND_COLOR, type IconName } from './icons';
void hexLin;

const S = 2048, K = S / (HALF * 2);
export class CityMap {
  g: Game; base: HTMLCanvasElement; route: V2[] = []; routeLen = 0; private rt = 0; private rgx = 0; private rgz = 0;
  constructor(g: Game) { this.g = g; this.base = this.raster(); }
  private raster(): HTMLCanvasElement {
    const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d')!, G = this.g.city.ground, n = 256, im = c.createImageData(n, n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * HALF * 2 - HALF, z = (j + 0.5) / n * HALF * 2 - HALF, h = G.height(x, z), hx = G.height(x + 6, z) - h, o = (j * n + i) * 4; let r: number, g: number, b: number; if (h < 0) { const d = clamp(-h / 9, 0, 1); r = 46 - d * 22; g = 132 - d * 46; b = 146 - d * 40; } else if (h < 2.4 && z > 330) { r = 236; g = 214; b = 168; } else { const t = clamp((h - 18) / 80, 0, 1); r = 158 + t * 10; g = 190 - t * 34; b = 140 - t * 24; } const sh = clamp(1 - hx * 0.05, 0.8, 1.14); im.data[o] = r * sh; im.data[o + 1] = g * sh; im.data[o + 2] = b * sh; im.data[o + 3] = 255; }
    const t = document.createElement('canvas'); t.width = t.height = n; t.getContext('2d')!.putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(t, 0, 0, S, S);
    const P = (x: number, z: number): [number, number] => [(x + HALF) * K, (z + HALF) * K];
    for (const b of this.g.city.blocks) { c.fillStyle = b.kind === 'park' ? '#8ecb7a' : b.kind === 'industry' || b.kind === 'garages' ? '#c9c6b4' : b.kind === 'private' ? '#b5d39a' : '#d6d6bd'; c.beginPath(); b.poly.forEach((p, i) => { const q = P(p[0], p[1]); if (i) c.lineTo(...q); else c.moveTo(...q); }); c.closePath(); c.fill(); }
    c.strokeStyle = 'rgba(60,70,74,.55)'; c.lineWidth = 2; for (const z of [-229, -236]) { c.beginPath(); c.moveTo(...P(-612, z)); c.lineTo(...P(612, z)); c.stroke(); }
    const E = this.g.city.roads.edges; c.lineCap = c.lineJoin = 'round'; for (const pass of [0, 1]) for (const e of E) { c.strokeStyle = pass ? (e.type === 'avenue' || e.type === 'highway' ? '#fff3cf' : '#ffffff') : '#8fa3a2'; c.lineWidth = (e.w + (pass ? 0 : 3.4)) * K; c.beginPath(); e.pts.forEach((p, i) => { const q = P(p.x, p.z); if (i) c.lineTo(...q); else c.moveTo(...q); }); c.stroke(); }
    for (const f of this.g.city.foot) { c.fillStyle = f.kind === 'b' ? '#b59f8d' : '#9db7bd'; c.beginPath(); f.poly.forEach((p, i) => { const q = P(p[0], p[1]); if (i) c.lineTo(...q); else c.moveTo(...q); }); c.closePath(); c.fill(); }
    return cv;
  }
  /** Маршрут по дорогам к цели; пересчитывается, если свернул не туда. */
  gps(dt: number) {
    const g = this.g, T = g.way ?? g.goal; if (!T || g.races.active) { this.route = []; this.routeLen = 0; return; } const moved = Math.hypot(T.x - this.rgx, T.z - this.rgz) > 6; if ((this.rt -= dt) > 0 && !moved) return; this.rt = 1.1; this.rgx = T.x; this.rgz = T.z; const d = Math.hypot(T.x - g.px, T.z - g.pz); if (d < 26) { this.route = [{ x: g.px, z: g.pz }, { x: T.x, z: T.z }]; this.routeLen = d; return; }
    const r = g.city.roads.route(g.px, g.pz, T.x, T.z, { yaw: g.player.car?.body.yaw, dir: T.dir }); r.push({ x: T.x, z: T.z }); this.route = r; let L = 0; for (let i = 1; i < r.length; i++) L += Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z); this.routeLen = L + Math.hypot(r[0].x - g.px, r[0].z - g.pz);
  }
  /** Рисует карту вокруг точки: scale — пикселей на метр, rot — поворот. */
  draw(c: CanvasRenderingContext2D, w: number, h: number, cx: number, cz: number, scale: number, rot: number, o: { icons: boolean; mini: boolean; filter?: Set<string> }) {
    const g = this.g; c.save(); c.fillStyle = '#1b5a68'; c.fillRect(0, 0, w, h); c.translate(w / 2, h / 2); c.rotate(rot); c.scale(scale, scale); c.translate(-cx, -cz); c.drawImage(this.base, -HALF, -HALF, HALF * 2, HALF * 2);
    if (this.route.length > 1) { c.lineCap = c.lineJoin = 'round'; for (const [col, lw] of [['rgba(6,40,50,.55)', 8.5], [g.way ? '#25c2b7' : '#ff5a3c', 5]] as const) { c.strokeStyle = col; c.lineWidth = Math.max(lw / scale, o.mini ? lw * 0.9 : 0); c.beginPath(); this.route.forEach((p, i) => (i ? c.lineTo(p.x, p.z) : c.moveTo(p.x, p.z))); c.stroke(); } } c.restore();
    const C = Math.cos(rot), Z = Math.sin(rot), pos = (x: number, z: number): [number, number] => { const dx = (x - cx) * scale, dz = (z - cz) * scale; return [w / 2 + dx * C - dz * Z, h / 2 + dx * Z + dz * C]; }, m = o.mini ? 11 : 18;
    const pin = (x: number, z: number, icon: string, col: string, clampIt: boolean, big = 1) => { let [X, Y] = pos(x, z); if (clampIt) { const dx = X - w / 2, dy = Y - h / 2, R = Math.min(w, h) / 2 - m * 0.72, d = Math.hypot(dx, dy); if (d > R) { X = w / 2 + (dx / d) * R; Y = h / 2 + (dy / d) * R; } } else if (X < -20 || Y < -20 || X > w + 20 || Y > h + 20) return; const r = m * 0.62 * big; c.fillStyle = 'rgba(8,34,42,.92)'; c.beginPath(); c.arc(X, Y, r, 0, 6.3); c.fill(); c.lineWidth = o.mini ? 1.6 : 2.2; c.strokeStyle = col; c.stroke(); drawIcon(c, icon as IconName, X, Y, r * 1.25, col, 2.5); };
    if (o.icons) for (const p of Object.values(g.city.poi)) { if (!p.icon || (o.filter && !o.filter.has(p.kind))) continue; if (o.mini && Math.hypot(p.x - cx, p.z - cz) * scale > w * 0.75) continue; if (p.kind === 'crime' ? !g.thief.known : o.mini && !['job', 'gas', 'shop', 'service'].includes(p.kind)) continue; pin(p.x, p.z, p.icon === 'eye' ? 'camera' : p.icon, KIND_COLOR[p.kind] ?? '#fff', false, o.mini ? 0.85 : 1); }
    if (o.icons && g.thief.on && (o.mini || o.filter?.has('crime'))) for (const q of g.thief.open()) { if (o.mini && Math.hypot(q.x - cx, q.z - cz) * scale > w * 0.6) continue; const [X, Y] = pos(q.x, q.z); if (X < -9 || Y < -9 || X > w + 9 || Y > h + 9) continue; const r = o.mini ? 3 : 5.5; c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X + r, Y); c.lineTo(X, Y + r); c.lineTo(X - r, Y); c.closePath(); c.fillStyle = q.k === 2 ? '#ffc44d' : q.k ? '#25c2b7' : '#b06cff'; c.strokeStyle = '#0b2730'; c.lineWidth = 1.6; c.stroke(); c.fill(); }
    const wave = g.thief.has('radio'); for (const u of g.police.units) { if (!wave && Math.hypot(u.v.x - g.px, u.v.z - g.pz) > 95) continue; const [X, Y] = pos(u.v.x, u.v.z); c.fillStyle = Math.floor(g.time * 4) % 2 ? '#ff4030' : '#3c8cff'; c.beginPath(); c.arc(X, Y, o.mini ? 4 : 6, 0, 6.3); c.fill(); } for (const r of g.races.rivals) { const [X, Y] = pos(r.v.x, r.v.z); c.fillStyle = '#ffc44d'; c.beginPath(); c.arc(X, Y, o.mini ? 4 : 6, 0, 6.3); c.fill(); }
    for (const p of g.net.peers.values()) { const [X, Y] = pos(p.x, p.z); c.fillStyle = '#8bd450'; c.beginPath(); c.arc(X, Y, o.mini ? 3.6 : 6, 0, 6.3); c.fill(); } if (g.own && g.player.car !== g.own) pin(g.own.x, g.own.z, 'car', '#ffffff', false);
    if (g.goal) pin(g.goal.x, g.goal.z, g.goal.icon ?? 'star', '#ff5a3c', true, 1.15); if (g.way) pin(g.way.x, g.way.z, g.way.icon ?? 'pin', '#25c2b7', true, 1.15);
    const [X, Y] = pos(g.px, g.pz), a = (g.player.car ? g.player.car.body.yaw : g.player.yaw); c.save(); c.translate(X, Y); c.rotate(Math.PI - a + rot); const s = o.mini ? 7.5 : 12; c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.72, s * 0.8); c.lineTo(0, s * 0.42); c.lineTo(-s * 0.72, s * 0.8); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = '#0b2730'; c.lineWidth = 2.4; c.stroke(); c.fill(); c.restore();
  }
}

/** Полноэкранная карта: перетаскивание, щипок, тап — маршрут. */
export class BigMap {
  el: HTMLCanvasElement; private m: CityMap; private cx = 0; private cz = 0; private sc = 0.9; filter = new Set(['job', 'shop', 'service', 'home', 'story', 'fun', 'business', 'gov', 'gas', 'crime']); private dirty = true; onPick: ((x: number, z: number, name: string) => void) | null = null;
  constructor(m: CityMap) {
    this.m = m; this.el = document.createElement('canvas'); this.el.className = 'bigmap'; this.cx = m.g.px; this.cz = m.g.pz; const E = this.el, P = new Map<number, { x: number; y: number }>(); let moved = 0, d0 = 0;
    E.addEventListener('pointerdown', (e) => { P.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; try { E.setPointerCapture(e.pointerId); } catch { /* уже отпущен */ } }); E.addEventListener('pointermove', (e) => { const p = P.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d0) this.zoom(d / d0); d0 = d; } else { this.cx = clamp(this.cx - dx / this.sc, -HALF, HALF); this.cz = clamp(this.cz - dy / this.sc, -HALF, HALF); } this.dirty = true; });
    const up = (e: PointerEvent) => { if (P.size === 1 && moved < 9) this.pick(e); P.delete(e.pointerId); d0 = 0; }; E.addEventListener('pointerup', up); E.addEventListener('pointercancel', (e) => { P.delete(e.pointerId); d0 = 0; }); E.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
  }
  zoom(k: number) { this.sc = clamp(this.sc * k, 0.28, 4.5); this.dirty = true; }
  private pick(e: PointerEvent) { const r = this.el.getBoundingClientRect(), x = this.cx + (e.clientX - r.left - r.width / 2) / this.sc, z = this.cz + (e.clientY - r.top - r.height / 2) / this.sc; let nm = 'Метка', b = 20 / this.sc, X = x, Z = z; for (const p of Object.values(this.m.g.city.poi)) { if (!p.icon || !this.filter.has(p.kind) || (p.kind === 'crime' && !this.m.g.thief.known)) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < b) { b = d; nm = p.name; X = p.x; Z = p.z; } } this.onPick?.(X, Z, nm); this.dirty = true; }
  refresh() { this.dirty = true; }
  frame() { const r = this.el.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1), w = Math.round(r.width * k), h = Math.round(r.height * k); if (!w) return; if (this.el.width !== w || this.el.height !== h) { this.el.width = w; this.el.height = h; this.dirty = true; } if (!this.dirty) return; this.dirty = false; const c = this.el.getContext('2d')!; c.setTransform(k, 0, 0, k, 0, 0); this.m.draw(c, r.width, r.height, this.cx, this.cz, this.sc, 0, { icons: true, mini: false, filter: this.filter }); }
}
