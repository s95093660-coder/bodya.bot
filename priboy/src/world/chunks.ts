// Пространственное разбиение статичной геометрии. В каждом чанке свои слои:
// base — видно всегда (здания, дороги), near — мелочь рядом с игроком, far — её упрощённая замена вдали.
// Растения живут отдельно: их раскладывает по уровням Flora.
import * as THREE from 'three';
import { MeshBuilder } from './builder';
import { Flora } from './flora';
import { HALF, SIZE } from './ground';

export const CH = 128;
const NC = SIZE / CH;

interface Chunk { x: number; z: number; base: MeshBuilder; near: MeshBuilder; far: MeshBuilder; pool: GlowBuf; spr: GlowBuf; mBase?: THREE.Mesh; mNear?: THREE.Mesh; mFar?: THREE.Mesh; /** упрощённые кроны для дальних теней */ mShade?: THREE.Mesh; mPool?: THREE.Mesh; mSpr?: THREE.Mesh }

/** Буфер светящихся квадов: пятна света на земле и ореолы ламп. */
class GlowBuf {
  p: number[] = []; c: number[] = []; q: number[] = []; s: number[] = []; i: number[] = [];
  /** Те же источники — для карты света вокруг игрока. */
  lamps: { x: number; y: number; z: number; r: number; c: [number, number, number]; h: number }[] = [];
  /** Свет без видимого пятна: витрина, дверь, вывеска. h — высота источника. */
  light(x: number, z: number, y: number, r: number, c: [number, number, number], h = 2.6) { this.lamps.push({ x, y, z, r, c, h }); }
  pool(x: number, z: number, y: (x: number, z: number) => number, r: number, col: [number, number, number], h = 6.5) {
    this.lamps.push({ x, y: y(x, z), z, r: r * 1.25, c: [col[0] * 1.5, col[1] * 1.5, col[2] * 1.5], h });
    // Сетка 4×4 повторяет уклон улицы.
    const b = this.p.length / 3, N = 4;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, px = x + u * r, pz = z + v * r; this.p.push(px, y(px, pz) + 0.12, pz); this.c.push(...col); this.q.push(u, v); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = b + j * (N + 1) + i; this.i.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  }
  sprite(x: number, y: number, z: number, size: number, col: [number, number, number]) {
    const b = this.p.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { this.p.push(x, y, z); this.c.push(...col); this.q.push(u, v); this.s.push(size); }
    this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  mesh(mat: THREE.Material): THREE.Mesh | undefined {
    if (!this.i.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aQ', new THREE.Float32BufferAttribute(this.q, 2));
    if (this.s.length) g.setAttribute('aSize', new THREE.Float32BufferAttribute(this.s, 1));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    if (g.boundingSphere) g.boundingSphere.radius += 6;
    const m = new THREE.Mesh(g, mat);
    m.matrixAutoUpdate = false;
    return m;
  }
}

export class Chunks {
  list: Chunk[] = [];
  flora = new Flora();
  /** Все источники уличного света города. */
  lamps: { x: number; y: number; z: number; r: number; c: [number, number, number]; h: number }[] = [];
  root = new THREE.Group();
  constructor() {
    for (let j = 0; j < NC; j++) for (let i = 0; i < NC; i++) this.list.push({ x: (i + 0.5) * CH - HALF, z: (j + 0.5) * CH - HALF, base: new MeshBuilder(256), near: new MeshBuilder(256), far: new MeshBuilder(256), pool: new GlowBuf(), spr: new GlowBuf() });
    this.root.matrixAutoUpdate = false;
  }
  at(x: number, z: number): Chunk {
    const i = Math.min(NC - 1, Math.max(0, Math.floor((x + HALF) / CH))), j = Math.min(NC - 1, Math.max(0, Math.floor((z + HALF) / CH)));
    return this.list[j * NC + i];
  }
  base = (x: number, z: number) => this.at(x, z).base;
  near = (x: number, z: number) => this.at(x, z).near;

  finish(mat: THREE.Material, leaf: THREE.Material, leafDepth: THREE.Material | null, pool: THREE.Material, spr: THREE.Material) {
    for (const [i, g] of this.flora.shades(CH, HALF)) this.list[i].mShade = new THREE.Mesh(g);
    let tris = this.flora.finish(leaf, leafDepth, this.root);
    for (const c of this.list) {
      const mk = (b: MeshBuilder, cast: boolean, mt = mat) => {
        const g = b.build();
        if (!g) return undefined;
        tris += b.ni / 3;
        const m = new THREE.Mesh(g, mt);
        m.castShadow = cast;
        m.receiveShadow = true;
        m.matrixAutoUpdate = false;
        this.root.add(m);
        return m;
      };
      c.mBase = mk(c.base, true);
      c.mNear = mk(c.near, true);
      c.mFar = mk(c.far, false);
      this.lamps.push(...c.pool.lamps);
      c.mPool = c.pool.mesh(pool);
      c.mSpr = c.spr.mesh(spr);
      if (c.mPool) { c.mPool.renderOrder = 1; this.root.add(c.mPool); }
      if (c.mSpr) { c.mSpr.renderOrder = 5; this.root.add(c.mSpr); }
      c.base = c.near = c.far = null as any;
      c.pool = c.spr = null as any;
    }
    return tris;
  }

  /** Включает детали рядом с камерой, выключает далёкие чанки. */
  cull(x: number, z: number, nearR: number, farR: number, night: number) {
    for (const c of this.list) {
      const d = Math.max(Math.abs(c.x - x), Math.abs(c.z - z)) - CH / 2;
      if (c.mBase) c.mBase.visible = d < farR;
      if (c.mNear) c.mNear.visible = d < nearR;
      if (c.mFar) c.mFar.visible = d >= nearR && d < farR;
      if (c.mPool) c.mPool.visible = night > 0.03 && d < farR * 0.6;
      if (c.mSpr) c.mSpr.visible = night > 0.03 && d < farR;
    }
  }
}
