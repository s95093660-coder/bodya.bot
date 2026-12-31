// Вор-автомат: играет ночной визит по тем же правилам, что и человек. Нужен, чтобы сложность домов проверялась числами.
import { SEE, type Sneak, type Thing } from '../src/game/sneak.ts';

type P2 = [number, number];
export interface Move { dx: number; dz: number; mag: number; run: boolean; take: Thing | null; leave: boolean }

export class Burglar {
  private s: Sneak; private care: boolean; private max: number; private path: P2[] = []; private goal: Thing | null = null; private think = 0; private skip = new Set<number>(); private hide = false; private stay = 0; private trail: P2[] = []; private plan: { t: number; dt: number; way: P2[] } | null = null; private to0: Thing | null = null; kg = 0;
  constructor(s: Sneak, care = true, max = 20) { this.s = s; this.care = care; this.max = max; }
  /** Где охранник будет в ближайшие секунды, шаг полсекунды. */
  private future(n: number): [number, number, number][] {
    const g = this.s.guard!, P = this.s.L.nodes.patrol!, out: [number, number, number][] = [], way: P2[] = [...g.path]; let x = g.x, z = g.z, yaw = g.yaw, i = g.i, rest = g.st === 'rest' ? g.t : 0; for (let k = 0; k <= n; k++) { out.push([x, z, yaw]); if (rest > 0) { rest -= 0.5; continue; } let m = 0.49; while (m > 0) { if (!way.length) { if (i % 4 === 0 && g.st === 'walk' && k) { rest = 2.2; } i = (i + 1) % P.length; way.push(P[i]); if (rest > 0) break; } const t = way[0], dx = t[0] - x, dz = t[1] - z, d = Math.hypot(dx, dz); if (d < 0.01) { way.shift(); continue; } yaw = Math.atan2(dx, dz); const q = Math.min(d, m); x += (dx / d) * q; z += (dz / d) * q; m -= q; if (q === d) way.shift(); } } return out;
  }
  private seen(g: [number, number, number], x: number, z: number) { const dx = x - g[0], dz = z - g[1], d = Math.hypot(dx, dz); if (d < 1.1) return true; let a = Math.atan2(dx, dz) - g[2]; a = Math.atan2(Math.sin(a), Math.cos(a)); return d < SEE.guard.R + 0.3 && Math.abs(a) < SEE.guard.half + 0.18 && this.s.nav.sees(g[0], g[1], x, z, 0.72); }
  private safe(P: P2[], F: [number, number, number][], v = 1.7) { let x = this.s.me.x, z = this.s.me.z; const way = P.slice(); for (let k = 0; k < F.length; k++) { if (this.seen(F[k], x, z)) return false; let m = v * 0.5; while (m > 0 && way.length) { const t = way[0], d = Math.hypot(t[0] - x, t[1] - z); if (d <= m) { x = t[0]; z = t[1]; m -= d; way.shift(); } else { x += ((t[0] - x) / d) * m; z += ((t[1] - z) / d) * m; m = 0; } } } return true; }
  private to(x: number, z: number): P2[] { const m = this.s.me, P = this.s.nav.path(m.x, m.z, x, z); if (P.length > 1) P.shift(); return P; }
  /** Успеют ли камеры поднять тревогу, если столько простоять на месте. */
  private stare(T: number) { const s = this.s; let k = s.seen; for (let t = 0.1; t < T; t += 0.1) { k = Math.max(0, k + (this.lens(s.me.x, s.me.z, s.t + t) ? 0.078 : -0.032)); if (k > 0.86) return true; } return false; }
  /** Видит ли какая-нибудь камера это место в этот миг. */
  private lens(x: number, z: number, t: number) { const s = this.s; for (const c of s.cams) { const dx = x - c.x, dz = z - c.z; if (Math.hypot(dx, dz) > SEE.cam.R + 0.1) continue; const a = Math.atan2(dx, dz) - c.base - Math.sin(t * 0.62 + c.x) * c.sweep; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < SEE.cam.half + 0.06 && s.nav.sees(c.x, c.z, x, z, 1.45)) return true; } return false; }
  /** Горит ли рядом лазер; запас по времени — на обычную человеческую реакцию. */
  private hot(x: number, z: number, t: number) { for (const q of this.s.beams) { const [ax, az, bx, bz, T, duty] = q.b, L = Math.hypot(bx - ax, bz - az), u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (L * L))); if (Math.hypot(x - ax - (bx - ax) * u, z - az - (bz - az) * u) > 0.27) continue; for (const e of [-0.12, 0, 0.12]) if ((((t + e) / T) % 1 + 1) % 1 < duty) return true; } return false; }
  /** Дорога известна, остаётся выбрать время: идти, ждать или отступить. Возвращает расписание: где быть через каждые dt секунд. */
  private timing(P: P2[]): { t: number; dt: number; way: P2[] } {
    const s = this.s, m = s.me, pts: P2[] = []; let x = m.x, z = m.z; const back: P2[] = []; for (let i = this.trail.length - 1; i >= 0 && back.length < 14; i--) { const q = this.trail[i], l = back[back.length - 1] ?? [x, z], d = Math.hypot(q[0] - l[0], q[1] - l[1]); if (d < 0.2) continue; const n = Math.round(d / 0.2); for (let j = 1; j <= n; j++) back.push([l[0] + ((q[0] - l[0]) * j) / n, l[1] + ((q[1] - l[1]) * j) / n]); } back.reverse(); pts.push(...back, [x, z]); const me = back.length;
    for (const q of P) { const d = Math.hypot(q[0] - x, q[1] - z), n = Math.max(1, Math.round(d / 0.2)); for (let i = 1; i <= n; i++) pts.push([x + ((q[0] - x) * i) / n, z + ((q[1] - z) * i) / n]); x = q[0]; z = q[1]; if (pts.length > me + 44) break; }
    const N = pts.length, dt = 0.2 / (1.72 * (1 - Math.min(0.22, this.kg * 0.009))), K = Math.min(96, N * 2 + 40), INF = 9, best = [new Float32Array(N).fill(INF)], from: Int16Array[] = []; best[0][me] = s.seen; let end = -1, at = N - 1;
    for (let k = 1; k <= K; k++) { const a = best[k - 1], b = new Float32Array(N).fill(INF), f = new Int16Array(N).fill(-1), t = s.t + k * dt; for (let i = 0; i < N; i++) { let v = INF, w = -1; for (const j of [i - 1, i, i + 1]) if (j >= 0 && j < N && a[j] < v - 1e-6) { v = a[j]; w = j; } if (w < 0 || v >= INF || this.hot(pts[i][0], pts[i][1], t)) continue; v = Math.max(0, v + (this.lens(pts[i][0], pts[i][1], t) ? 0.78 : -0.32) * dt); if (v < 0.86) { b[i] = v; f[i] = w; } } best.push(b); from.push(f); if (b[N - 1] < INF) { end = k; break; } }
    if (end < 0) { end = K; at = -1; let low = INF; for (let i = 0; i < N; i++) low = Math.min(low, best[K][i]); if (low < INF) for (let i = 0; i < N; i++) if (best[K][i] < low + 0.15) at = i; if (at < 0) { let b = me, bd = 99; for (let i = 0; i < N; i++) if (!this.lens(pts[i][0], pts[i][1], s.t + Math.abs(i - me) * dt) && !this.hot(pts[i][0], pts[i][1], s.t + Math.abs(i - me) * dt) && Math.abs(i - me) < bd) { bd = Math.abs(i - me); b = i; } const way: P2[] = []; for (let i = me; ; i += Math.sign(b - me)) { way.push(pts[i]); if (i === b) break; } return { t: s.t, dt, way }; } }
    const way: P2[] = []; for (let k = end, i = at; k >= 0; k--) { way.push(pts[i]); if (k) i = from[k - 1][i]; } return { t: s.t, dt, way: way.reverse() };
  }
  next(dt: number): Move {
    const s = this.s, m = s.me, R: Move = { dx: 0, dz: 0, mag: 0, run: false, take: null, leave: false }, door = s.L.nodes.door, al = s.alarm > 0; this.think -= dt;
    const near = s.reach(); if (near && !al && !this.skip.has(near.i) && this.kg + near.w <= this.max && (near === this.goal || !this.hide)) { if ((!s.guard || !this.care || !this.future(3).some((g) => this.seen(g, m.x, m.z))) && (!s.cams.length || !this.care || !this.stare(near.safe ? 5.2 : 1.2))) { R.take = near; this.goal = null; this.think = 0; return R; } }
    if (this.think <= 0) {
      this.think = this.care ? 0.35 : 1; const left = s.things.filter((q) => !q.got && !this.skip.has(q.i) && this.kg + q.w <= this.max), F = s.guard && this.care && !al ? this.future(9) : null, want: { q: Thing | null; P: P2[]; d: number }[] = []; this.hide = false;
      if (!al) for (const q of left) { const P = this.to(q.x + Math.sin(q.yaw) * 0.5, q.z + Math.cos(q.yaw) * 0.5); let d = 0, x = m.x, z = m.z; for (const p of P) { d += Math.hypot(p[0] - x, p[1] - z); x = p[0]; z = p[1]; } if (Math.hypot(x - q.x, z - q.z) > 1.25) { this.skip.add(q.i); continue; } want.push({ q, P, d }); }
      want.sort((a, b) => a.d - b.d); if (al || !want.length || s.time < 12) want.unshift({ q: null, P: this.to(door[0], door[2]), d: 0 }); let pick = want[0]; if (F) { const good = want.find((w) => this.safe(w.P, F)); if (good) pick = good; else { this.hide = true; let best: P2[] = [], bd = 1e9; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const x = m.x + a * 0.7, z = m.z + b * 0.7, d = Math.hypot(a, b); if (d >= bd || !s.nav.free(x, z, 0.24)) continue; const P = this.to(x, z), e = P[P.length - 1]; if (!e || Math.hypot(e[0] - x, e[1] - z) > 0.4 || !this.safe(P, F)) continue; bd = d; best = P; } pick = { q: null, P: best, d: 0 }; } }
      this.goal = pick.q; this.path = pick.P;
    }
    if (!this.goal && !this.hide && s.atDoor) { R.leave = true; return R; }
    while (this.path.length && Math.hypot(this.path[0][0] - m.x, this.path[0][1] - m.z) < 0.16) this.path.shift(); const p = this.path[0]; if (!p) return R; const dx = p[0] - m.x, dz = p[1] - m.z, d = Math.hypot(dx, dz) || 1; R.dx = dx / d; R.dz = dz / d; R.mag = 1; R.run = al; if (!this.care || al) return R;
    if (s.owner) { const o = Math.hypot(s.owner.x - m.x, s.owner.z - m.z); if (s.noise > 0.5 || (o < 3 && s.noise > 0.3)) R.mag = 0.4; if (s.noise > 0.72) R.mag = 0; if (s.L.creaks.some((c) => Math.abs(m.x + R.dx * 0.3 - c[0]) < c[2] + 0.1 && Math.abs(m.z + R.dz * 0.3 - c[1]) < c[3] + 0.2)) R.mag = Math.min(R.mag, 0.4); if (s.cat && Math.hypot(s.cat.x - m.x, s.cat.z - m.z) < 2) R.mag = Math.min(R.mag, 0.4); }
    // лазеры и камеры: выбираем время, а если не выходит — отступаем
    if (s.beams.length || s.cams.length) { const l = this.trail[this.trail.length - 1]; if (!l || Math.hypot(l[0] - m.x, l[1] - m.z) > 0.15) this.trail.push([m.x, m.z]); const at = (k: number) => { const w = this.plan!.way; return w[Math.max(0, Math.min(w.length - 1, k))]; }, now = this.plan ? (s.t - this.plan.t) / this.plan.dt : 0, q = this.plan && at(Math.floor(now)), off = q ? Math.hypot(q[0] - m.x, q[1] - m.z) : 9;
      if (!this.plan || this.to0 !== this.goal || off > 0.45 || now >= this.plan.way.length || (now * this.plan.dt > 1.3 && !this.hot(m.x, m.z, s.t))) { this.plan = this.timing(this.path); this.to0 = this.goal; } const e = at(Math.floor((s.t - this.plan.t) / this.plan.dt) + 2), ex = e[0] - m.x, ez = e[1] - m.z, d1 = Math.hypot(ex, ez); if (d1 < 0.09) R.mag = 0; else { R.dx = ex / d1; R.dz = ez / d1; } }
    return R;
  }
  got(q: Thing) { this.kg += q.w; }
}
