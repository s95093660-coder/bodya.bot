// Надстройка пожарной машины на шасси грузовика: отсеки с роллетами, лестница, лафет, насос с рукавом и мигалки.
import type * as THREE from 'three';
import { TAU } from '../core/math';
import type { CarVisual } from '../entities/carvisual';
import { SIGN, signLayer } from '../world/atlas';
import type { MeshBuilder, P3 } from '../world/builder';
import { KIND } from '../world/materials';
import type { Game } from './game';
import { ink, prop } from './stage';

const RED = '#c4271b', WHITE = '#f3f0e6', SILVER = '#b4bfc2', DARK = '#1c2226', SUN = '#ffd23f', M = KIND.matte, G = KIND.gloss;
/** Границы надстройки: перекрывает фургон с небольшим запасом. */
const X = 1.262, Z0 = -4.4, Z1 = 2.09, Y0 = 1.1, Y1 = 3.335;

const box = (b: MeshBuilder, x: number, y: number, z: number, w: number, h: number, d: number, c: string, kind: number = G) => { ink(b, c, kind); b.box(x, y, z, w, h, d, 0, { bottom: true }); };
/** Прямоугольник на борту: z0 → z1 вдоль машины, e — борт. */
const side = (b: MeshBuilder, e: number, x: number, z0: number, z1: number, y0: number, y1: number, s0 = 1, s1 = s0) => { if (e > 0) b.quad([x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1], 0, 0, 1, 1, s0, s1); else b.quad([-x, y0, z0], [-x, y0, z1], [-x, y1, z1], [-x, y1, z0], 0, 0, 1, 1, s0, s1); };
/** Труба по точкам. */
const pipe = (b: MeshBuilder, pts: P3[], w: number) => { for (let i = 1; i < pts.length; i++) b.beam(pts[i - 1], pts[i], w); };
/** Кольцо в плоскости, поперечной оси x. */
const loop = (b: MeshBuilder, x: number, y: number, z: number, r: number, w: number, n = 14) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = ((i + 1.06) / n) * TAU; b.beam([x, y + Math.cos(a) * r, z + Math.sin(a) * r], [x, y + Math.cos(c) * r, z + Math.sin(c) * r], w); } };

function body(b: MeshBuilder) {
  // корпус: борта, крыша, корма
  ink(b, RED); for (const e of [-1, 1]) side(b, e, X, Z0, Z1, Y0, Y1); b.quad([-X, Y0, Z1], [X, Y0, Z1], [X, Y1, Z1], [-X, Y1, Z1]); b.quad([X, Y0, Z0], [-X, Y0, Z0], [-X, Y1, Z0], [X, Y1, Z0]); ink(b, '#8d989c', M); b.quad([-X, Y1, Z1], [X, Y1, Z1], [X, Y1, Z0], [-X, Y1, Z0], 0, 0, 3, 7); ink(b, DARK, M); b.quad([-X, Y0, Z0], [X, Y0, Z0], [X, Y0, Z1], [-X, Y0, Z1]);
  for (const e of [-1, 1]) {
    // роллеты отсеков
    for (const [a, c] of [[0.2, 1.93], [-1.72, 0.02], [-4.05, -1.9]] as const) {
      const n = 13, y0 = 1.3, y1 = 2.62, h = (y1 - y0) / n; ink(b, DARK, M); side(b, e, X + 0.004, a - 0.05, c + 0.05, y0 - 0.05, y1 + 0.05); for (let i = 0; i < n; i++) { ink(b, SILVER); side(b, e, X + 0.012, a, c, y0 + i * h, y0 + (i + 0.82) * h, 0.72, 1.06); } ink(b, '#7c878b'); b.beam([e * (X + 0.03), y0 + 0.06, a + 0.25], [e * (X + 0.03), y0 + 0.06, c - 0.25], 0.03); box(b, e * (X + 0.01), y1 + 0.02, (a + c) / 2, 0.05, 0.09, c - a + 0.1, '#6d777b');
      b.set({ layer: 'white', kind: KIND.lamp, color: '#fff2d2', seed: 0 }); b.box(e * (X + 0.045), y1 + 0.075, (a + c) / 2, 0.03, 0.035, c - a - 0.3, 0, { bottom: true });
    }
    // отражающие полосы, надпись
    ink(b, WHITE); side(b, e, X + 0.006, Z0, Z1, 1.12, 1.22); ink(b, SUN); side(b, e, X + 0.006, Z0, Z1, 1.07, 1.12); const s = signLayer(SIGN['ПОЖАРНАЯ ЧАСТЬ']); b.set({ layer: s.layer, kind: G, color: '#ffffff', seed: 0 }); const w = 2.1, z = -0.85, y = 2.79, x = X + 0.008, u: [number, number, number, number] = [0.005, s.v0 + 0.004, 0.995, s.v1 - 0.004]; if (e > 0) b.quad([x, y, z + w / 2], [x, y, z - w / 2], [x, y + w / 4, z - w / 2], [x, y + w / 4, z + w / 2], ...u); else b.quad([-x, y, z - w / 2], [-x, y, z + w / 2], [-x, y + w / 4, z + w / 2], [-x, y + w / 4, z - w / 2], ...u);
    ink(b, WHITE); side(b, e, X + 0.006, 0.35, Z1, 2.98, 3.06); side(b, e, X + 0.006, Z0, -2.05, 2.98, 3.06);
    // нижние ящики и подножка
    box(b, e * 1.02, 0.58, 0.85, 0.44, 0.5, 1.5, RED); ink(b, '#7c878b'); b.beam([e * 1.25, 0.86, 0.4], [e * 1.25, 0.86, 1.3], 0.025); box(b, e * 1.02, 0.62, -3.75, 0.44, 0.44, 0.95, RED); ink(b, WHITE); side(b, e, 1.246, 0.1, 1.6, 0.62, 0.68);
    // поручни на крыше
    ink(b, '#cfd8da'); const R: P3[] = [[e * 1.18, Y1, Z1 - 0.1], [e * 1.18, Y1 + 0.2, Z1 - 0.16], [e * 1.18, Y1 + 0.2, Z0 + 0.12], [e * 1.18, Y1, Z0 + 0.06]]; pipe(b, R, 0.035); for (let i = 1; i < 6; i++) b.beam([e * 1.18, Y1, Z1 - i * 1.06], [e * 1.18, Y1 + 0.2, Z1 - i * 1.06], 0.028);
    // инструмент на борту крыши
    ink(b, '#c99a63', M); b.beam([e * 0.98, Y1 + 0.05, 1.6], [e * 0.98, Y1 + 0.05, 0.55], 0.04); ink(b, RED); b.box(e * 0.98, Y1 + 0.02, 0.5, 0.2, 0.05, 0.14);
  }
  // лестница: две секции на поворотном круге, конец над кабиной
  ink(b, DARK, M); b.cyl(0.1, Y1, -3.1, 0.6, 0.56, 0.12, 20); ink(b, '#8d989c'); b.cyl(0.1, Y1 + 0.12, -3.1, 0.42, 0.36, 0.14, 18); box(b, 0.1, Y1 + 0.2, -3.15, 0.62, 0.22, 0.8, RED); ink(b, '#dfe6e7'); for (const e of [-0.22, 0.42]) b.beam([e, Y1 + 0.16, -2.7], [e, Y1 + 0.42, -1.5], 0.06);
  const ladder = (x: number, w: number, z0: number, z1: number, y0: number, y1: number, c: string) => { const yy = (z: number) => y0 + ((z - z0) / (z1 - z0)) * (y1 - y0); ink(b, c); for (const e of [-1, 1]) { b.beam([x + e * w, y0, z0], [x + e * w, y1, z1], 0.05, 0.07); b.beam([x + e * w, y0 + 0.19, z0 + 0.1], [x + e * w, y1 + 0.19, z1 - 0.1], 0.032); for (let z = z0 + 0.35; z < z1 - 0.2; z += 0.7) { b.beam([x + e * w, yy(z), z], [x + e * w, yy(z + 0.35) + 0.19, z + 0.35], 0.022); b.beam([x + e * w, yy(z + 0.35) + 0.19, z + 0.35], [x + e * w, yy(z + 0.7), z + 0.7], 0.022); } } for (let z = z0 + 0.15; z < z1; z += 0.3) b.beam([x - w, yy(z), z], [x + w, yy(z), z], 0.032); };
  ladder(0.1, 0.38, -3.7, 3.55, Y1 + 0.4, Y1 + 0.34, '#dfe6e7'); ladder(0.1, 0.28, -3.0, 3.95, Y1 + 0.5, Y1 + 0.44, '#c3ccce'); ink(b, SUN); for (const e of [-0.28, 0.48]) b.beam([e, Y1 + 0.46, 3.72], [e, Y1 + 0.46, 3.98], 0.075); ink(b, DARK, M); for (const e of [-0.3, 0.5]) b.beam([e, Y1, 1.7], [e, Y1 + 0.33, 1.7], 0.06); b.beam([-0.36, Y1 + 0.3, 1.7], [0.56, Y1 + 0.3, 1.7], 0.07);
  // лафет
  ink(b, '#8d989c'); b.cyl(-0.82, Y1, 0.95, 0.17, 0.14, 0.16, 14); ink(b, RED); b.cyl(-0.82, Y1 + 0.16, 0.95, 0.1, 0.1, 0.18, 12); b.beam([-0.82, Y1 + 0.32, 0.8], [-0.82, Y1 + 0.56, 1.72], 0.11); ink(b, SUN); b.beam([-0.82, Y1 + 0.545, 1.66], [-0.82, Y1 + 0.6, 1.88], 0.135); ink(b, DARK, M); pipe(b, [[-0.95, Y1 + 0.42, 0.62], [-0.82, Y1 + 0.34, 0.85], [-0.69, Y1 + 0.42, 0.62]], 0.035);
  // корма: насосный отсек с катушкой, приборами и вентилями
  const zr = Z0 - 0.004; ink(b, DARK, M); b.quad([1.02, 1.32, zr], [-1.02, 1.32, zr], [-1.02, 2.72, zr], [1.02, 2.72, zr]); const zi = Z0 - 0.02; ink(b, '#8d989c'); b.quad([0.98, 1.95, zi], [0.02, 1.95, zi], [0.02, 2.66, zi], [0.98, 2.66, zi], 0, 0, 1, 1, 0.8, 1); for (let i = 0; i < 6; i++) { const x = 0.82 - (i % 3) * 0.32, y = 2.46 - Math.floor(i / 3) * 0.32; ink(b, DARK, M); disc(b, x, y, zi - 0.012, 0.115); ink(b, '#f7f7f0'); disc(b, x, y, zi - 0.02, 0.095); ink(b, '#c4271b'); b.beam([x, y, zi - 0.028], [x + Math.sin(i * 1.7) * 0.075, y + Math.cos(i * 1.7) * 0.075, zi - 0.028], 0.014); }
  for (let i = 0; i < 3; i++) { const x = 0.82 - i * 0.32; ink(b, '#c9a35a'); b.beam([x, 1.62, zi], [x, 1.62, zi - 0.16], 0.13); ink(b, RED); b.beam([x, 1.62, zi - 0.13], [x, 1.62, zi - 0.17], 0.17); ink(b, '#3f7fd0'); disc(b, x, 1.86, zi - 0.03, 0.055); }
  ink(b, '#5b676b'); b.beam([-0.95, 2.0, zr - 0.14], [-0.03, 2.0, zr - 0.14], 0.1); for (let i = 0; i < 9; i++) { ink(b, i % 2 ? '#a8231a' : '#c93a2b', M); loop(b, -0.86 + i * 0.09, 2.0, zr - 0.14, 0.33 + (i % 2) * 0.012, 0.082, 16); loop(b, -0.86 + i * 0.09, 2.0, zr - 0.14, 0.24, 0.08, 12); } ink(b, '#cfd8da'); for (const x of [-0.98, 0]) loop(b, x, 2.0, zr - 0.14, 0.44, 0.045, 18);
  // шевроны на бампере, подножка, задний поручень
  for (let i = 0; i < 12; i++) { const w = 2.52 / 12, x0 = 1.26 - i * w, k = 0.12; ink(b, i % 2 ? SUN : RED); b.quad([x0, 0.92, zr - 0.012], [x0 - w, 0.92, zr - 0.012], [x0 - w - k, 1.28, zr - 0.012], [x0 - k, 1.28, zr - 0.012]); } ink(b, RED); b.quad([1.3, 0.9, zr - 0.006], [-1.4, 0.9, zr - 0.006], [-1.4, 1.3, zr - 0.006], [1.3, 1.3, zr - 0.006]); box(b, 0, 0.72, Z0 - 0.28, 2.3, 0.07, 0.5, '#8d989c', M); ink(b, SUN); b.beam([-1.15, 0.8, Z0 - 0.52], [1.15, 0.8, Z0 - 0.52], 0.03); ink(b, '#cfd8da'); for (const e of [-1, 1]) pipe(b, [[e * 1.16, 1.4, Z0], [e * 1.16, 1.4, Z0 - 0.09], [e * 1.16, 2.7, Z0 - 0.09], [e * 1.16, 2.7, Z0]], 0.035);
  box(b, 0, 2.86, Z0 - 0.03, 1.9, 0.3, 0.05, WHITE); // маячки: тёмные колпаки, свет в отдельных предметах
  for (const [x, y, z] of SPOTS) { ink(b, '#20272b'); b.cyl(x, y - 0.03, z, 0.13, 0.13, 0.04, 14); } box(b, 0, 3.0, 3.42, 1.7, 0.07, 0.3, '#20272b'); for (const e of [-0.62, 0.62]) { ink(b, DARK, M); b.beam([e, 2.86, 3.42], [e, 3.02, 3.42], 0.06); }
}
function disc(b: MeshBuilder, x: number, y: number, z: number, r: number, n = 14) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = ((i + 1) / n) * TAU; b.triangle([x, y, z], [x + Math.cos(c) * r, y + Math.sin(c) * r, z], [x + Math.cos(a) * r, y + Math.sin(a) * r, z], [0, 0], [1, 0], [1, 1]); } }
const SPOTS: P3[] = [[1.05, Y1 + 0.03, Z0 + 0.22], [-1.05, Y1 + 0.03, Z0 + 0.22]];
/** Половина мигалок: 0 — левые, 1 — правые. */
const flash = (k: number, on: boolean) => (b: MeshBuilder) => { b.set({ layer: 'white', kind: on ? KIND.neon : G, color: on ? '#2f6bff' : '#1c3f9e', seed: 0 }); const e = k ? 1 : -1, [x, y, z] = SPOTS[k ? 0 : 1]; b.cyl(x, y, z, 0.115, 0.1, 0.15, 14); b.box(e * 0.55, 3.07, 3.42, 0.52, 0.13, 0.24, 0, { bottom: true }); b.box(e * 0.13, 3.07, 3.42, 0.2, 0.13, 0.24, 0, { bottom: true }); };

/** Достраивает грузовик до пожарной машины. */
export function dressEngine(g: Game, v: CarVisual) {
  const L: THREE.Mesh[] = [prop(g, body)], S = [0, 1].map((k) => [prop(g, flash(k, false)), prop(g, flash(k, true))]); for (const p of S) L.push(...p); for (const m of L) { m.castShadow = m === L[0]; v.mesh.add(m); }
  v.gear = { on: (siren, t) => { S.forEach(([off, on], k) => { const f = siren && ((t * 2.1 + k * 0.5) % 1) < 0.5 && ((t * 12.6) % 1) < 0.72; on.visible = f; off.visible = !f; }); }, free: () => { for (const m of L) { m.removeFromParent(); m.geometry.dispose(); } } }; v.gear.on(false, 0);
}
