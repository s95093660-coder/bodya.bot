// Ночной визит: правила без картинки. Кто где стоит, кто что слышит и видит. Проверяется тестами без браузера.
import { clamp, damp, dampAngle, wrapPi } from '../core/math.ts';

type P3 = [number, number, number]; type P2 = [number, number]; type Spot = [number, number, number, number];
/** Преграда: середина, половины сторон, поворот, высота, 1 — мягкая мебель. */
type Solid = [number, number, number, number, number, number, number];
export interface Layout { W: number; D: number; slots: Record<string, Spot[]>; nodes: Record<string, Spot> & { patrol?: P2[] }; creaks: Spot[]; beams: number[][]; cams: number[][]; solids: Solid[] }
export interface Thing { i: number; id: string; w: number; x: number; y: number; z: number; yaw: number; safe: boolean; got: boolean }
export type Ev = 'step' | 'creak' | 'bump' | 'meow' | 'stir' | 'calm' | 'wake' | 'notice' | 'lost' | 'spot' | 'laser' | 'alarm' | 'caught';
export interface Note { t: Ev; x: number; z: number; k: number; s?: string }

/** Мебель такой высоты уже прячет того, кто крадётся. */
export const HIDE = 0.72;
/** Сетка проходимости и лучи: общая для охраны, хозяина и автопроверки. */
export class Nav {
  readonly nx: number; readonly nz: number; private x0: number; private z0: number; private L: Layout; private ok = new Map<number, Uint8Array>(); private walls: Solid[];
  static readonly C = 0.2;
  constructor(L: Layout) { this.L = L; this.x0 = -L.W / 2 - 1.4; this.z0 = -L.D / 2 - 1.4; this.nx = Math.ceil((L.W + 2.8) / Nav.C); this.nz = Math.ceil((L.D + 2.8) / Nav.C); this.walls = L.solids.filter((s) => s[5] >= HIDE); }
  /** Есть ли место для круга радиуса r. */
  free(x: number, z: number, r: number) { for (const s of this.L.solids) { if (s[5] < 0.05) continue; const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = x - s[0], dz = z - s[1], u = Math.max(0, Math.abs(dx * c - dz * q) - s[2]), v = Math.max(0, Math.abs(dx * q + dz * c) - s[3]); if (u * u + v * v < r * r) return false; } return true; }
  /** Выталкивает круг из мебели и стен. Возвращает, был ли толчок. */
  push(p: { x: number; z: number }, r: number): boolean {
    let hit = false; for (let n = 0; n < 3; n++) { let any = false; for (const s of this.L.solids) { if (s[5] < 0.05) continue; const c = Math.cos(s[4]), q = Math.sin(s[4]), dx = p.x - s[0], dz = p.z - s[1], u = dx * c - dz * q, v = dx * q + dz * c, a = clamp(u, -s[2], s[2]), b = clamp(v, -s[3], s[3]); let du = u - a, dv = v - b, d = Math.hypot(du, dv), k: number; if (d >= r) continue; if (d < 1e-5) { const ex = s[2] + r - Math.abs(u), ez = s[3] + r - Math.abs(v); if (ex < ez) { du = Math.sign(u) || 1; dv = 0; k = ex; } else { du = 0; dv = Math.sign(v) || 1; k = ez; } } else { du /= d; dv /= d; k = r - d; } any = hit = true; p.x += (du * c + dv * q) * k; p.z += (-du * q + dv * c) * k; d = 0; } if (!any) break; } return hit;
  }
  /** Сколько метров луч идёт, пока не упрётся в то, что выше h. */
  ray(x: number, z: number, dx: number, dz: number, R: number, h = 1): number {
    let t = R; for (const s of this.walls) { if (s[5] < h) continue; const c = Math.cos(s[4]), q = Math.sin(s[4]), ox = x - s[0], oz = z - s[1], u = ox * c - oz * q, v = ox * q + oz * c, a = dx * c - dz * q, b = dx * q + dz * c; let t0 = 0, t1 = t; for (const [o, d, e] of [[u, a, s[2]], [v, b, s[3]]]) { if (Math.abs(d) < 1e-7) { if (Math.abs(o) > e) t1 = -1; } else { const p = (-e - o) / d, n = (e - o) / d; t0 = Math.max(t0, Math.min(p, n)); t1 = Math.min(t1, Math.max(p, n)); } } if (t1 >= t0) t = t0; } return t;
  }
  sees(x0: number, z0: number, x1: number, z1: number, h = 1) { const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz); return d < 0.05 || this.ray(x0, z0, dx / d, dz / d, d, h) >= d - 0.02; }
  private grid(r: number) { const k = Math.round(r * 100), had = this.ok.get(k); if (had) return had; const g = new Uint8Array(this.nx * this.nz); for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) g[j * this.nx + i] = this.free(this.x0 + (i + 0.5) * Nav.C, this.z0 + (j + 0.5) * Nav.C, r) ? 1 : 0; this.ok.set(k, g); return g; }
  private near(g: Uint8Array, x: number, z: number): number {
    const i = clamp(Math.floor((x - this.x0) / Nav.C), 0, this.nx - 1), j = clamp(Math.floor((z - this.z0) / Nav.C), 0, this.nz - 1); let best = -1, bd = 1e9; for (let R = 0; R < 14 && (best < 0 || R < 3); R++) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { if (Math.max(Math.abs(a), Math.abs(b)) !== R) continue; const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= this.nx || v >= this.nz || !g[v * this.nx + u]) continue; const d = a * a + b * b; if (d < bd) { bd = d; best = v * this.nx + u; } } return best;
  }
  /** Дорога в обход мебели: точки поворотов. Последняя — ближайшее к цели место, куда вообще можно дойти. */
  path(x0: number, z0: number, x1: number, z1: number, r = 0.24): P2[] {
    const g = this.grid(r), nx = this.nx, a = this.near(g, x0, z0); let b = this.near(g, x1, z1), m0 = a, h0 = 1e9; if (a < 0 || b < 0) return []; const N = g.length, came = new Int32Array(N).fill(-1), cost = new Float32Array(N).fill(1e9), done = new Uint8Array(N), bx = b % nx, bz = Math.floor(b / nx), H = (n: number) => Math.hypot((n % nx) - bx, Math.floor(n / nx) - bz); const open: [number, number][] = [[H(a), a]]; cost[a] = 0;
    const up = (i: number) => { while (i > 0) { const p = (i - 1) >> 1; if (open[p][0] <= open[i][0]) break; [open[p], open[i]] = [open[i], open[p]]; i = p; } }, down = () => { let i = 0; for (;;) { const l = i * 2 + 1, q = l + 1; let m = i; if (l < open.length && open[l][0] < open[m][0]) m = l; if (q < open.length && open[q][0] < open[m][0]) m = q; if (m === i) break; [open[m], open[i]] = [open[i], open[m]]; i = m; } };
    while (open.length) { const n = open[0][1], e = open.pop()!; if (open.length) { open[0] = e; down(); } if (done[n]) continue; done[n] = 1; const q0 = H(n); if (q0 < h0) { h0 = q0; m0 = n; } if (n === b) break; const i = n % nx, j = Math.floor(n / nx); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const x = i + u, z = j + v, m = z * nx + x; if (x < 0 || z < 0 || x >= nx || z >= this.nz || !g[m] || done[m] || (u && v && (!g[j * nx + x] || !g[z * nx + i]))) continue; const c = cost[n] + (u && v ? 1.4142 : 1); if (c < cost[m]) { cost[m] = c; came[m] = n; open.push([c + H(m), m]); up(open.length - 1); } } }
    if (came[b] < 0) b = m0; const P: P2[] = []; for (let n = b; n >= 0; n = came[n]) P.push([this.x0 + ((n % nx) + 0.5) * Nav.C, this.z0 + (Math.floor(n / nx) + 0.5) * Nav.C]); P.reverse();
    // спрямляем: оставляем только точки, между которыми нельзя пройти прямо
    const out: P2[] = [P[0]]; let i = 0; while (i < P.length - 1) { let j = P.length - 1; while (j > i + 1 && !this.clear(P[i], P[j], g)) j--; out.push(P[j]); i = j; } return out;
  }
  private clear(a: P2, b: P2, g: Uint8Array) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.09); for (let i = 1; i < n; i++) { const t = i / n, x = Math.floor((a[0] + (b[0] - a[0]) * t - this.x0) / Nav.C), z = Math.floor((a[1] + (b[1] - a[1]) * t - this.z0) / Nav.C); if (!g[z * this.nx + x]) return false; } return true; }
}

/** Тот, кто ходит по дому сам: охранник или проснувшийся хозяин. */
export class Walker {
  x: number; z: number; yaw: number; v = 0; path: P2[] = []; private N: Nav; stuck = 0;
  constructor(N: Nav, x: number, z: number, yaw: number) { this.N = N; this.x = x; this.z = z; this.yaw = yaw; }
  go(x: number, z: number) { this.path = this.N.path(this.x, this.z, x, z); if (this.path.length > 1) this.path.shift(); }
  /** Шаг к следующей точке. Возвращает true, когда пришёл. */
  step(dt: number, v: number, turn = 6): boolean {
    const t = this.path[0]; if (!t) { this.v = damp(this.v, 0, 9, dt); return true; } const dx = t[0] - this.x, dz = t[1] - this.z, d = Math.hypot(dx, dz), last = this.path.length === 1; if (d < (last ? 0.12 : 0.22)) { this.path.shift(); return !this.path.length; }
    const a = Math.atan2(dx, dz); this.yaw = dampAngle(this.yaw, a, turn, dt); const ahead = Math.max(0, Math.cos(wrapPi(a - this.yaw))); this.v = damp(this.v, v * ahead * ahead, 8, dt); const m = Math.min(d, this.v * dt); this.x += (dx / d) * m; this.z += (dz / d) * m; return false;
  }
  look(a: number, dt: number, k = 4) { this.yaw = dampAngle(this.yaw, a, k, dt); this.v = damp(this.v, 0, 9, dt); }
}

export interface Rules { k: number; time: number; /** войлочные подошвы */ soles: boolean; /** днём люди спят хуже и всё видно */ day: boolean; seed: number; weight: () => number; /** насколько герой освещён, 0…1 */ lit: () => number }
/** Как далеко и под каким углом видят. */
export const SEE = { guard: { R: 5.2, half: 0.5 }, cam: { R: 5.4, half: 0.42 }, owner: { R: 7, half: 1.2 } };
/** Сколько секунд от тревоги до патруля у дверей. */
export const RUN = [16, 14, 16];
/** Громкость у самого уха: шаги, доска, кот, вещь в сумку; fade — как быстро стихает. */
export const NOISE = { slow: 0.01, walk: 0.045, run: 0.2, creak: 0.2, cat: 0.24, take: 0.035, heavy: 0.011, fade: 0.042 };
const WHY = ['Сосед заметил свет в окнах', 'У магазина притормозил патруль', 'Охрана начала пересменку'];

export class Sneak {
  readonly nav: Nav; readonly L: Layout; readonly R: Rules; readonly me = { x: 0, z: 0, yaw: Math.PI, v: 0, run: false, crouch: 1, dist: 0 }; things: Thing[] = [];
  /** шум, внимание охраны, секунды до возвращения хозяев, секунды до патруля (0 — тихо) */
  noise = 0; seen = 0; time: number; alarm = 0; over: '' | 'caught' | 'out' = ''; readonly notes: Note[] = []; t = 0; torch = true;
  owner: (Walker & { st: 'sleep' | 'up' | 'hunt'; t: number }) | null = null; guard: (Walker & { st: 'walk' | 'rest' | 'look' | 'hunt'; t: number; i: number }) | null = null;
  cams: { x: number; y: number; z: number; yaw: number; base: number; sweep: number; see: boolean }[] = []; beams: { b: number[]; on: boolean; k: number }[] = []; cat: { x: number; y: number; z: number; yaw: number; up: number; cool: number } | null = null;
  private creakT: number[]; private stirred = false; private last: P2 = [0, 0]; private feet = 0; private bumpT = 0; private seesMe = false;
  constructor(L: Layout, R: Rules, loot: { id: string; w: number; safe: boolean }[]) {
    this.L = L; this.R = R; this.nav = new Nav(L); this.time = R.time; const d = L.nodes.door; this.me.x = d[0]; this.me.z = d[2]; this.me.yaw = d[3]; this.creakT = L.creaks.map(() => 0);
    const used: Record<string, number> = {}; loot.forEach((q, i) => { const s = L.slots[q.safe ? 'safe' : q.id]; if (!s) return; const n = used[q.id] ?? 0; used[q.id] = n + 1; const p = s[(n + (s.length > 1 ? Math.abs(R.seed) % s.length : 0)) % s.length], c = Math.cos(p[3]), a = Math.sin(p[3]), off = q.safe ? [0.02, 0.5, 0.06] : [n >= s.length ? 0.34 : 0, 0, 0]; this.things.push({ i, id: q.id, w: q.w, safe: q.safe, got: false, x: p[0] + off[0] * c + off[2] * a, y: p[1] + off[1], z: p[2] - off[0] * a + off[2] * c, yaw: p[3] }); });
    const N = L.nodes; if (N.bed) this.owner = Object.assign(new Walker(this.nav, N.bed[0], N.bed[2], N.bed[3]), { st: 'sleep' as const, t: 0 }); if (N.patrol?.length) { const i = 4 % N.patrol.length; this.guard = Object.assign(new Walker(this.nav, N.patrol[i][0], N.patrol[i][1], 0), { st: 'walk' as const, t: 0, i }); } if (N.cat) this.cat = { x: N.cat[0], y: N.cat[1], z: N.cat[2], yaw: N.cat[3], up: 0, cool: 0 };
    this.cams = L.cams.map((c) => ({ x: c[0], y: c[1], z: c[2], yaw: c[3], base: c[3], sweep: c[4], see: false })); this.beams = L.beams.map((b) => ({ b, on: true, k: 1 }));
  }
  private say(t: Ev, x: number, z: number, k: number, s?: string) { this.notes.push({ t, x, z, k, s }); }
  /** Любой звук. База — громкость у самого уха. */
  hear(k: number, x: number, z: number) {
    const o = this.owner, day = this.R.day ? 1.4 : 1; if (o && o.st === 'sleep') { const d = Math.hypot(o.x - x, o.z - z); this.noise = clamp(this.noise + k * day * (this.R.k === 2 ? 1.2 : 1) * clamp(1.55 - d / 6.5, 0.38, 1.4), 0, 1.02); } else this.noise = clamp(this.noise + k * day * 0.8, 0, 1);
    const g = this.guard; if (g && g.st !== 'hunt' && k >= 0.13 && Math.hypot(g.x - x, g.z - z) < 4 + k * 14) { g.st = 'look'; g.t = 4.2; g.go(x, z); this.say('notice', g.x, g.z, 1); }
  }
  ring(why: string) { if (this.alarm || this.over) return; this.alarm = RUN[this.R.k]; this.say('alarm', this.me.x, this.me.z, 1, why); const g = this.guard; if (g) { g.st = 'hunt'; g.t = 0; } }
  /** Вещь, до которой можно дотянуться. */
  reach(): Thing | null { let b: Thing | null = null, d0 = 1.3; const m = this.me; for (const q of this.things) { if (q.got) continue; const dx = q.x - m.x, dz = q.z - m.z, d = Math.hypot(dx, dz) - 0.35 * Math.max(0, (dx * Math.sin(m.yaw) + dz * Math.cos(m.yaw)) / (Math.hypot(dx, dz) || 1)); if (d < d0) { d0 = d; b = q; } } return b; }
  get atDoor() { const d = this.L.nodes.door; return Math.hypot(this.me.x - d[0], this.me.z - d[2]) < 0.95; }
  /** dx/dz — куда тянут стик, mag — насколько, slow — доля времени (мини-игра замедляет мир). */
  step(dt: number, dx: number, dz: number, mag: number, run: boolean) {
    if (this.over) return; const m = this.me, N = this.nav; this.t += dt; if (this.alarm) { this.alarm -= dt; if (this.alarm <= 0) { this.alarm = 0; this.end('caught', 'Патруль уже у дверей'); return; } } else if ((this.time -= dt) <= 0) this.ring(WHY[this.R.k]);
    const slow = mag < 0.55, top = (run ? 3.7 : slow ? 0.95 : 1.8) * (1 - Math.min(0.22, this.R.weight() * 0.009)), want = mag > 0.06 ? top : 0; m.v = damp(m.v, want, want > m.v ? 9 : 14, dt); m.run = run && mag > 0.3; m.crouch = damp(m.crouch, m.run ? 0 : 1, 7, dt); if (mag > 0.06) m.yaw = dampAngle(m.yaw, Math.atan2(dx, dz), 12, dt);
    const x0 = m.x, z0 = m.z; if (mag > 0.06) { m.x += dx * m.v * dt; m.z += dz * m.v * dt; } const hit = N.push(m, 0.23), go = Math.hypot(m.x - x0, m.z - z0); m.v = Math.min(m.v, go / Math.max(dt, 1e-4) + 0.4); m.dist += go; this.feet += go; this.bumpT -= dt; if (hit && m.run && go < 3.7 * dt * 0.45 && this.bumpT <= 0) { this.bumpT = 1.1; this.hear(0.16, m.x, m.z); this.say('bump', m.x, m.z, 0.5); }
    const soft = this.R.soles ? 0.67 : 1; if (this.feet > (m.run ? 0.92 : 0.6)) { this.feet = 0; const k = (m.run ? NOISE.run : slow ? NOISE.slow : NOISE.walk) * soft; this.hear(k, m.x, m.z); this.say('step', m.x, m.z, k / 0.16); }
    this.L.creaks.forEach((c, i) => { this.creakT[i] -= dt; if (this.creakT[i] <= 0 && go > 0.002 && Math.abs(m.x - c[0]) < c[2] && Math.abs(m.z - c[1]) < c[3] + 0.1) { this.creakT[i] = 2.4; const k = NOISE.creak * (m.run ? 1.5 : slow ? 0.4 : 1) * soft; this.hear(k, c[0], c[1]); this.say('creak', m.x, m.z, k / 0.3); } });
    this.noise = Math.max(0, this.noise - dt * NOISE.fade); this.people(dt, go); this.eyes(dt); if (this.seen >= 1 && !this.alarm) { this.say('spot', m.x, m.z, 1); this.ring('Тебя заметили'); }
    this.beams.forEach((q) => { const [ax, az, bx, bz, T, duty] = q.b; q.on = ((this.t / T) % 1) < duty; q.k = damp(q.k, q.on ? 1 : 0, 16, dt); if (!q.on || this.alarm) return; const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, t = clamp((m.x - ax) * ux + (m.z - az) * uz, 0, L); if (Math.hypot(m.x - ax - ux * t, m.z - az - uz * t) < 0.2) { this.say('laser', m.x, m.z, 1); this.ring('Сработал лазер'); } });
  }
  private end(o: 'caught' | 'out', s: string) { if (this.over) return; this.over = o; this.say('caught', this.me.x, this.me.z, 1, s); }
  leave() { this.over = 'out'; }
  /** Хозяин, охранник и кот. */
  private people(dt: number, go: number) {
    const m = this.me, o = this.owner, g = this.guard, c = this.cat;
    if (c) { c.cool -= dt; c.up = Math.max(0, c.up - dt); if (c.cool <= 0 && go / Math.max(dt, 1e-4) > 1.25 && Math.hypot(c.x - m.x, c.z - m.z) < 1.75) { c.cool = 9; c.up = 5; this.hear(NOISE.cat, c.x, c.z); this.say('meow', c.x, c.z, 0.6); } }
    if (o) {
      if (o.st === 'sleep') { if (this.noise > 0.6 && !this.stirred) { this.stirred = true; this.say('stir', o.x, o.z, 1); } else if (this.stirred && this.noise < 0.34) { this.stirred = false; this.say('calm', o.x, o.z, 1); } if (this.noise >= 1) { o.st = 'up'; o.t = 0; this.say('wake', o.x, o.z, 1); } }
      else if (o.st === 'up') { o.t += dt; const b = this.L.nodes.bedside; if (o.t > 1.1 && !this.alarm) this.ring('Хозяин проснулся и звонит в полицию'); if (o.t > 1.5) { o.x = b[0]; o.z = b[2]; o.yaw = b[3]; o.st = 'hunt'; o.t = 0; this.last = [m.x, m.z]; } }
      else this.chase(o, dt, 2.75);
    }
    if (!g) return; if (g.st === 'hunt') { this.chase(g, dt, 3.05); return; } g.t -= dt; const P = this.L.nodes.patrol!;
    if (this.seen > 0.3 && this.seesMe) { g.st = 'look'; g.t = 2.6; g.path = []; g.look(Math.atan2(m.x - g.x, m.z - g.z), dt, 2.6); return; }
    if (g.st === 'look') { if (g.step(dt, 1.35)) g.look(g.yaw + Math.sin(g.t * 2.1) * 0.7, dt, 2.2); if (g.t <= 0 && !g.path.length) { g.st = 'walk'; this.say('lost', g.x, g.z, 1); g.go(...P[g.i]); } if (g.t < -6) g.t = 0; return; }
    if (g.st === 'rest') { g.look(g.yaw + Math.sin(g.t * 1.6) * 0.45, dt, 1.8); if (g.t <= 0) { g.st = 'walk'; g.i = (g.i + 1) % P.length; g.go(...P[g.i]); } return; }
    if (!g.path.length) { const q = P[g.i]; if (Math.hypot(q[0] - g.x, q[1] - g.z) > 0.4) { g.go(q[0], q[1]); if (!g.path.length) g.i = (g.i + 1) % P.length; } }
    if (g.step(dt, 0.98, 3.4)) { if (g.i % 4 === 0) { g.st = 'rest'; g.t = 2.2; } else { g.i = (g.i + 1) % P.length; g.go(...P[g.i]); } }
  }
  private chase(w: Walker & { t: number }, dt: number, v: number) {
    const m = this.me, d = Math.hypot(m.x - w.x, m.z - w.z), see = this.nav.sees(w.x, w.z, m.x, m.z, 1.4) && d < 8; if (d < 0.62) { this.end('caught', w === this.owner ? 'Хозяин схватил тебя за рукав' : 'Охранник тебя догнал'); return; } if (see || m.run) this.last = [m.x, m.z];
    w.t -= dt; if (w.t <= 0) { w.t = 0.35; w.go(this.last[0], this.last[1]); } w.step(dt, v, 9);
  }
  /** Кто видит героя прямо сейчас и как быстро растёт тревога. */
  private eyes(dt: number) {
    const m = this.me, h = m.run ? 1.45 : HIDE, vis = clamp(0.5 + this.R.lit() * 1.6 + (this.torch ? 0.18 : 0) + (m.run ? 0.35 : 0) + (this.R.day ? 0.3 : 0), 0.4, 1.7); let k = 0; this.seesMe = false; const g = this.guard;
    if (g && g.st !== 'hunt') { const dx = m.x - g.x, dz = m.z - g.z, d = Math.hypot(dx, dz), a = Math.abs(wrapPi(Math.atan2(dx, dz) - g.yaw)); if (d < SEE.guard.R && a < SEE.guard.half && this.nav.sees(g.x, g.z, m.x, m.z, h)) { this.seesMe = true; k = Math.max(k, vis * (d < 1.4 ? 3.2 : 1.5 - (d / SEE.guard.R) * 0.95)); } else if (d < 0.85 && this.nav.sees(g.x, g.z, m.x, m.z, 1.45)) { this.seesMe = true; k = Math.max(k, 2.4); } }
    for (const c of this.cams) { if (!this.alarm) c.yaw = c.base + Math.sin(this.t * 0.62 + c.x) * c.sweep; const dx = m.x - c.x, dz = m.z - c.z, d = Math.hypot(dx, dz); c.see = !this.alarm && d < SEE.cam.R && Math.abs(wrapPi(Math.atan2(dx, dz) - c.yaw)) < SEE.cam.half && this.nav.sees(c.x, c.z, m.x, m.z, 1.45); if (c.see) k = Math.max(k, 0.85 * clamp(vis, 0.8, 1.4)); }
    const was = this.seen; this.seen = clamp(k > 0 ? this.seen + k * dt * 0.8 : this.seen - dt * 0.32, 0, 1); if (was < 0.3 && this.seen >= 0.3) this.say('notice', g?.x ?? m.x, g?.z ?? m.z, 1);
  }
}
export type { P3 };
