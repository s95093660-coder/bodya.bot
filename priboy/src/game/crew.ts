// Водители: несколько простых фигур пересаживаются в ближайшие к камере машины трафика и полиции.
import { DEFAULT_LOOK, type Look } from '../../shared/wardrobe';
import { Human } from '../entities/rig';
import { randomLook } from './peds';
import type { Vehicle } from './vehicle';

export const COP: Look = { ...DEFAULT_LOOK, top: 'uni_police', bottom: 'pants_work', shoes: 'boots', hat: 'cap_police', hair: 1 };
const NEAR = 30, KEEP = 38;

export class Crew {
  max = 6; private list: { h: Human; v: Vehicle | null; warm: number }[] = []; private looks: Look[] = []; private t = 0;
  /** Образ водителя закреплён за машиной: пересадка между фигурами незаметна. */
  look(v: Vehicle): Look { const l = v.vis.style.look?.livery; if (l === 'police') return COP; if (this.looks.length < 9) this.looks.push(randomLook()); return this.looks[v.id % this.looks.length]; }
  update(dt: number, cars: Vehicle[], x: number, z: number) {
    for (const c of this.list) if (c.v && c.warm > 0) { c.warm--; c.h.update(0.1, 0, true); }
    if ((this.t -= dt) > 0) return; this.t = 0.25; const D = (v: Vehicle) => Math.hypot(v.x - x, v.z - z), want = cars.filter((v) => v.driver !== 0 && v.spec.cls !== 'moto' && v.group.parent).map((v) => ({ v, d: D(v) })).filter((q) => q.d < KEEP).sort((a, b) => a.d - b.d).slice(0, this.max);
    for (const c of this.list) if (c.v && !want.some((q) => q.v === c.v)) this.free(c);
    for (const { v, d } of want) {
      if (d > NEAR || this.list.some((c) => c.v === v)) continue; let c = this.list.find((q) => !q.v); if (!c) { if (this.list.length >= this.max) continue; c = { h: new Human(this.look(v), 0), v: null, warm: 0 }; this.list.push(c); }
      const L = this.look(v); if (c.h.look !== L) c.h.setLook(L); c.h.sit(v.group, v.vis.model); c.h.mesh.castShadow = false; c.v = v; c.warm = 1; return; // по одному за раз, чтобы не было рывка
    }
  }
  private free(c: { h: Human; v: Vehicle | null }) { c.h.root.removeFromParent(); c.v = null; }
  /** Водителя высадили: возвращает его образ, фигура освобождается. */
  out(v: Vehicle): Look { const c = this.list.find((q) => q.v === v), l = this.look(v); if (c) this.free(c); return l; }
}
