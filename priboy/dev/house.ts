// Стенд: дом ночью без загрузки города. Открывается только на сервере разработки: /dev/house.html
import * as THREE from 'three';
import { loadPeople } from '../src/entities/human';
import type { Mode } from '../src/entities/rig';
import { Actor, Fan, Interior, Laser } from '../src/game/interior';
import { Post } from '../src/game/post';
import { GFX, U } from '../src/world/materials';
import { House, HU } from '../src/world/house';
import { DEFAULT_LOOK, SKIN_SET, type Look } from '../shared/wardrobe';

const c = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas: c, preserveDrawingBuffer: true }); r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
const P = new URLSearchParams(location.search), lv = Number(P.get('lv') ?? 2); GFX.level = lv; GFX.near = true; const post = lv > 0 ? new Post(r, lv, 4) : null;
const ready = loadPeople(lv < 2, 8, lv > 0);
export interface Man extends Partial<Look> { x: number; z: number; yaw: number; y?: number; mode?: Mode; v?: number; crouch?: number; torch?: boolean; t?: number; skin_?: string; rx?: number }
interface Shot { k: number; w: number; h: number; pr?: number; me: Man; men?: Man[]; loot?: string[]; lamps?: number; day?: boolean; police?: number; torch?: number; guard?: [number, number, number]; zoom?: number; t?: number; beams?: boolean; hi?: number; at?: [number, number] }
let I: Interior | null = null, last = -1, extra: { dispose?: () => void }[] = [];
async function view(o: Shot) {
  await ready; r.setPixelRatio(o.pr ?? 1); r.setSize(o.w, o.h, false); c.style.width = o.w + 'px'; c.style.height = o.h + 'px';
  const key = o.k + (o.day ? 9 : 0); if (last !== key) { I?.dispose(); I = new Interior(await House.load(o.k, { half: lv < 1, shadow: lv > 0 ? 1024 : 0, aniso: 8 }), !!o.day); last = key; } const S = I!, H = S.house; for (const e of extra) e.dispose?.(); extra = [];
  const man = (m: Man) => { const a = new Actor(S, { ...DEFAULT_LOOK, ...(m.skin_ ? (({ top, bottom, shoes, hat, acc }) => ({ top, bottom, shoes, hat, acc }))(SKIN_SET[m.skin_]) : {}), ...m } as Look); a.h.mode = m.mode ?? 'free'; a.h.crouch = m.crouch ?? 0; a.h.torch = !!m.torch; a.h.phase = m.t ?? 0; for (let i = 0; i < 16; i++) a.h.update(0.03, m.v ?? 0, i === 0); a.h.phase = m.t ?? 0; a.h.update(0.001, m.v ?? 0, true); a.place(m.x, m.z, m.yaw, m.y ?? 0); if (m.rx) a.h.root.rotation.x = m.rx; extra.push(a); return a; };
  S.lamps(o.lamps ?? 0); S.sirens(o.police ?? 0); S.zoom = o.zoom ?? 1; const me = man(o.me); for (const m of o.men ?? []) man(m);
  for (const id of o.loot ?? Object.keys(H.plan.slots)) for (const [x, y, z, yaw] of H.plan.slots[id] ?? []) { const it = H.item(id); it.mesh.position.set(x, y, z); it.mesh.rotation.y = yaw; H.light(x, z, it.amb); it.hi.x = o.hi ?? 0.5; S.scene.add(it.mesh); extra.push({ dispose: () => it.mesh.removeFromParent() }); }
  if (o.beams) for (const b of H.plan.beams) { const l = new Laser(S, b[0], b[1], b[2], b[3]); extra.push({ dispose: () => l.mesh.removeFromParent() }); }
  if (o.beams) for (const q of H.plan.cams) { const f = new Fan(S); f.k.value = 1; f.set(q[0], q[2], q[3], 0.42, 5, (_x, _z, _dx, _dz, R) => R); extra.push({ dispose: () => f.mesh.removeFromParent() }); }
  if (o.guard) { const [x, z, a] = o.guard; S.guard(x, 1.25, z, a, 0.28, 5, 4.6); } else S.guard(0, 0, 0, 0, 0, 0, 1);
  const a = o.me.yaw; S.beam(o.me.x + Math.sin(a) * 0.45 - Math.cos(a) * 0.2, 0.98, o.me.z + Math.cos(a) * 0.45 + Math.sin(a) * 0.2, a, 0.2, o.torch ?? 0, 4.4); U.uTime.value = o.t ?? 3; const at = o.at ?? [o.me.x, o.me.z]; S.snap(at[0], at[1]); S.update(0.016, o.me.x, o.me.z, 0, 0); if (o.police) { S.update(0.2, o.me.x, o.me.z, 0, 0); }
  S.snap(at[0], at[1]); S.update(0.001, o.me.x, o.me.z, 0, 0); r.info.reset(); r.info.autoReset = false; S.render(r, post); const i = r.info.render; return { calls: i.calls, tris: i.triangles, lit: +me.lit.toFixed(3) };
}
Object.assign(window, { post, view, ready, r, HU, U, get I() { return I; } });
