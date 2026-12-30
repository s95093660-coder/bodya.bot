// Столкновения: повёрнутые прямоугольники и круги в пространственном хеше.
import { HALF, SIZE } from './ground';

export interface Box { x: number; z: number; hx: number; hz: number; c: number; s: number; y0: number; y1: number; tag?: string }
export interface Post { x: number; z: number; r: number; y1: number; soft: boolean }
const CS = 24, NC = Math.ceil(SIZE / CS);

export interface Hit { nx: number; nz: number; d: number }

export class Colliders {
  boxes: Box[] = [];
  posts: Post[] = [];
  /** Временные предметы смен: их немного, поэтому без сетки. */
  live: Post[] = [];
  private bc: number[][] = Array.from({ length: NC * NC }, () => []);
  private pc: number[][] = Array.from({ length: NC * NC }, () => []);
  private stamp = new Uint32Array(0);
  private tick = 0;

  private cells(x0: number, z0: number, x1: number, z1: number, f: (c: number) => void) {
    const i0 = Math.max(0, Math.floor((x0 + HALF) / CS)), i1 = Math.min(NC - 1, Math.floor((x1 + HALF) / CS)), j0 = Math.max(0, Math.floor((z0 + HALF) / CS)), j1 = Math.min(NC - 1, Math.floor((z1 + HALF) / CS));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) f(j * NC + i);
  }
  box(x: number, z: number, w: number, d: number, yaw: number, y0: number, y1: number, tag?: string) {
    const c = Math.cos(yaw), s = Math.sin(yaw), hx = w / 2, hz = d / 2, id = this.boxes.length;
    this.boxes.push({ x, z, hx, hz, c, s, y0, y1, tag });
    const ex = Math.abs(c) * hx + Math.abs(s) * hz, ez = Math.abs(s) * hx + Math.abs(c) * hz;
    this.cells(x - ex, z - ez, x + ex, z + ez, (k) => this.bc[k].push(id));
  }
  post(x: number, z: number, r: number, y1: number, soft = false) {
    const id = this.posts.length;
    this.posts.push({ x, z, r, y1, soft });
    this.cells(x - r, z - r, x + r, z + r, (k) => this.pc[k].push(id));
  }

  /** Выталкивает круг из препятствий. Возвращает нормаль последнего контакта. */
  resolve(p: { x: number; z: number }, r: number, y: number, h: number, onHit?: (hit: Hit) => void): boolean {
    let any = false;
    if (this.stamp.length < this.boxes.length) this.stamp = new Uint32Array(this.boxes.length);
    this.tick++;
    this.cells(p.x - r, p.z - r, p.x + r, p.z + r, (k) => {
      for (const id of this.bc[k]) {
        if (this.stamp[id] === this.tick) continue;
        this.stamp[id] = this.tick;
        const b = this.boxes[id];
        if (y > b.y1 - 0.12 || y + h < b.y0) continue;
        const dx = p.x - b.x, dz = p.z - b.z;
        const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
        const qx = Math.max(-b.hx, Math.min(b.hx, lx)), qz = Math.max(-b.hz, Math.min(b.hz, lz));
        let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez), pen: number;
        if (d > r) continue;
        if (d > 1e-5) { ex /= d; ez /= d; pen = r - d; }
        else { // центр внутри — выталкиваем по кратчайшей оси
          const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
          if (px < pz) { ex = Math.sign(lx) || 1; ez = 0; pen = px + r; } else { ex = 0; ez = Math.sign(lz) || 1; pen = pz + r; }
        }
        const nx = ex * b.c + ez * b.s, nz = -ex * b.s + ez * b.c;
        p.x += nx * pen; p.z += nz * pen;
        any = true;
        onHit?.({ nx, nz, d: pen });
      }
    });
    this.cells(p.x - r - 1, p.z - r - 1, p.x + r + 1, p.z + r + 1, (k) => {
      for (const id of this.pc[k]) {
        const c = this.posts[id];
        if (y > c.y1) continue;
        const dx = p.x - c.x, dz = p.z - c.z, R = r + c.r, d2 = dx * dx + dz * dz;
        if (d2 >= R * R || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
        p.x += nx * (R - d); p.z += nz * (R - d);
        any = true;
        onHit?.({ nx, nz, d: R - d });
      }
    });
    for (const c of this.live) { const dx = p.x - c.x, dz = p.z - c.z, R = r + c.r, d = Math.hypot(dx, dz); if (y > c.y1 || d >= R || d < 1e-4) continue; p.x += (dx / d) * (R - d); p.z += (dz / d) * (R - d); any = true; onHit?.({ nx: dx / d, nz: dz / d, d: R - d }); }
    return any;
  }

  /** Доля пути луча до первой стены (1 — свободно). */
  ray(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
    let best = 1;
    if (this.stamp.length < this.boxes.length) this.stamp = new Uint32Array(this.boxes.length);
    this.tick++;
    this.cells(Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz), (k) => {
      for (const id of this.bc[k]) {
        if (this.stamp[id] === this.tick) continue;
        this.stamp[id] = this.tick;
        const b = this.boxes[id];
        const ox = (ax - b.x) * b.c - (az - b.z) * b.s, oz = (ax - b.x) * b.s + (az - b.z) * b.c;
        const dx = (bx - ax) * b.c - (bz - az) * b.s, dz = (bx - ax) * b.s + (bz - az) * b.c, dy = by - ay;
        let t0 = 0, t1 = best;
        const slab = (o: number, d: number, lo: number, hi: number) => {
          if (Math.abs(d) < 1e-9) return o >= lo && o <= hi;
          let a = (lo - o) / d, c = (hi - o) / d;
          if (a > c) [a, c] = [c, a];
          t0 = Math.max(t0, a); t1 = Math.min(t1, c);
          return t0 <= t1;
        };
        if (slab(ox, dx, -b.hx, b.hx) && slab(oz, dz, -b.hz, b.hz) && slab(ay, dy, b.y0, b.y1) && t0 > 1e-4) best = Math.min(best, t0);
      }
    });
    return best;
  }
  /** Свободен ли круг. Если дана высота пола, всё, что висит выше двух метров над ним, не мешает: навесы, перекрытия, ворота. */
  free(x: number, z: number, r: number, y = Infinity): boolean {
    let ok = true; for (const c of this.live) if (Math.hypot(x - c.x, z - c.z) < r + c.r) return false;
    this.cells(x - r, z - r, x + r, z + r, (k) => {
      if (!ok) return;
      for (const id of this.bc[k]) { const b = this.boxes[id]; if (b.y0 > y + 2) continue; const dx = x - b.x, dz = z - b.z, lx = Math.abs(dx * b.c - dz * b.s) - b.hx, lz = Math.abs(dx * b.s + dz * b.c) - b.hz; if (Math.max(lx, lz) < r) { ok = false; return; } }
      for (const id of this.pc[k]) { const c = this.posts[id]; if (Math.hypot(x - c.x, z - c.z) < r + c.r) { ok = false; return; } }
    });
    return ok;
  }
}
