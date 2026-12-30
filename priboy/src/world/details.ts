// Отделка домов и улиц рядом с игроком: строится по мере приближения, позади убирается.
import * as THREE from 'three';
import { MeshBuilder } from './builder';
import type { Detail } from './decor';

export class Details {
  private live = new Map<Detail, THREE.Mesh | null>(); private list: Detail[]; private mat: THREE.Material; private root: THREE.Object3D; private b = new MeshBuilder(32768); private skip = 0; private px = 1e9; private pz = 0;
  constructor(list: Detail[], mat: THREE.Material, root: THREE.Object3D) { this.list = list; this.mat = mat; this.root = root; }
  /** scale растягивает дальность под мощность телефона; all — достроить всё сразу, под заставкой или после перемещения. */
  update(x: number, z: number, scale: number, all = false) {
    if (Math.hypot(x - this.px, z - this.pz) > 25) all = true; this.px = x; this.pz = z;
    let best: Detail | null = null, bd = 1e9;
    for (const d of this.list) { const q = Math.hypot(d.x - x, d.z - z) - d.r, m = this.live.get(d); if (q < d.far * scale) { if (m === undefined) { if (all) this.make(d); else if (q < bd) { bd = q; best = d; } } } else if (m !== undefined && q > d.far * scale * 1.2 + 8) { if (m) { m.removeFromParent(); m.geometry.dispose(); } this.live.delete(d); } }
    // не чаще раза в три кадра, если место ещё далеко: постройка дома заметна по времени
    if (best && (++this.skip % 3 === 0 || bd < best.far * scale * 0.5)) this.make(best);
  }
  private make(d: Detail) {
    const b = this.b; b.nv = b.ni = 0; d.build(b); const g = b.build(); if (!g) { this.live.set(d, null); return; }
    const m = new THREE.Mesh(g, this.mat); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.root.add(m); this.live.set(d, m);
  }
  get size() { let t = 0; for (const m of this.live.values()) if (m) t += m.geometry.index!.count / 3; return [this.live.size, Math.round(t)]; }
}
