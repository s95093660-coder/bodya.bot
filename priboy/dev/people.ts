// Стенд: персонажи в свете игры без загрузки города. Открывается только на сервере разработки: /dev/people.html
import * as THREE from 'three';
import { Environment } from '../src/world/environment';
import { U } from '../src/world/materials';
import { loadPeople } from '../src/entities/human';
import { Human, type Mode } from '../src/entities/rig';
import { DEFAULT_LOOK, type Look } from '../shared/wardrobe';

const c = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 200), floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40), new THREE.MeshLambertMaterial({ color: '#8f8a80' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const env = new Environment(scene, -3, 100); env.water.visible = false; env.sun.shadow.mapSize.set(2048, 2048); env.sun.shadow.bias = -0.0006; env.sun.shadow.normalBias = 0.05;
export interface Who extends Partial<Look> { x?: number; z?: number; yaw?: number; mode?: Mode; v?: number; t?: number; q?: number }
let list: Human[] = [];
/** Ставит людей в сцену и рисует кадр. */
async function view(o: { who: Who[]; p: [number, number, number]; at: [number, number, number]; fov?: number; hour?: number; w: number; h: number; half?: boolean; bump?: boolean; night?: boolean }) {
  await ready; for (const h of list) h.dispose(); list = []; env.hour = o.hour ?? 10.5; env.apply(); r.setSize(o.w, o.h, false); c.style.width = o.w + 'px'; c.style.height = o.h + 'px'; cam.aspect = o.w / o.h; cam.fov = o.fov ?? 30; cam.position.set(...o.p); cam.lookAt(...o.at); cam.updateProjectionMatrix();
  o.who.forEach((w, i) => { const h = new Human({ ...DEFAULT_LOOK, ...w } as Look, w.q ?? 2); h.mode = w.mode ?? 'free'; h.root.position.set(w.x ?? (i - (o.who.length - 1) / 2) * 0.8, 0, w.z ?? 0); h.root.rotation.y = w.yaw ?? 0; h.phase = w.t ?? 0; for (let k = 0; k < 14; k++) h.update(0.05, w.v ?? 0, k === 0); scene.add(h.root); list.push(h); });
  env.update(0, cam, true); env.followShadow(o.at[0], 0, o.at[2], 6); r.render(scene, cam); return { tris: r.info.render.triangles, calls: r.info.render.calls, sun: U.uSunDir.value.toArray().map((x) => +x.toFixed(2)) };
}
const P = new URLSearchParams(location.search), ready = loadPeople(P.has('half'), 8, !P.has('flat'));
Object.assign(window, { view, ready, THREE, scene, env, r, cam });
if (!P.has('auto')) void view({ who: [{}, { sex: 1, hair: 3 }], p: [0.6, 1.5, 4], at: [0, 0.95, 0], w: innerWidth, h: innerHeight });
