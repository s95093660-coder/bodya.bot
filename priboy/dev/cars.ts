// Стенд: машины в свете игры без загрузки города. Открывается только на сервере разработки: /dev/cars.html
import * as THREE from 'three';
import { Environment } from '../src/world/environment';
import { U } from '../src/world/materials';
import { loadCars } from '../src/entities/carpack';
import { CarVisual, type CarStyle } from '../src/entities/carvisual';
import { SPEC } from '../src/entities/carspec';
import { loadPeople } from '../src/entities/human';
import { Human } from '../src/entities/rig';
import { DEFAULT_LOOK } from '../shared/wardrobe';

const c = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas: c, antialias: true, preserveDrawingBuffer: true }); r.toneMapping = THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.05, 200), floor = new THREE.Mesh(new THREE.CircleGeometry(40, 40), new THREE.MeshLambertMaterial({ color: '#77736c' })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const env = new Environment(scene, -3, 100); env.water.visible = false; env.sun.shadow.mapSize.set(2048, 2048); env.sun.shadow.bias = -0.0006; env.sun.shadow.normalBias = 0.05;
export interface Item extends Partial<CarStyle> { id: string; x?: number; z?: number; yaw?: number; q?: number; steer?: number; lights?: [number, number, number, number]; dirt?: number; /** 0 или 1 — посадить водителя, мужчину или женщину */ driver?: 0 | 1 }
let list: CarVisual[] = [];
/** Ставит машины в сцену и рисует кадр. studio — свет автосалона. */
async function view(o: { cars: Item[]; p: [number, number, number]; at: [number, number, number]; fov?: number; hour?: number; w: number; h: number; studio?: boolean; night?: number }) {
  await ready; for (const v of list) v.dispose(); list = []; env.hour = o.hour ?? 10.5; env.apply(); r.setSize(o.w, o.h, false); c.style.width = o.w + 'px'; c.style.height = o.h + 'px'; cam.aspect = o.w / o.h; cam.fov = o.fov ?? 30; cam.position.set(...o.p); cam.lookAt(...o.at); cam.updateProjectionMatrix();
  for (const i of o.cars) { const s = SPEC[i.id], v = new CarVisual(s, { paint: i.paint ?? s.color, plate: i.plate ?? 'М017ОР', ...i, look: { rim: s.rim, ...i.look } }); v.mesh.position.set(i.x ?? 0, 0, i.z ?? 0); v.mesh.rotation.y = i.yaw ?? 0; v.lod(i.q ?? 0); v.u.uWheel.value.set(i.steer ?? 0, 0, 0, i.dirt ?? 0); v.u.uLights.value.set(...(i.lights ?? [0, 0, 0, 0])); scene.add(v.mesh); list.push(v); if (i.driver !== undefined) { const h = new Human({ ...DEFAULT_LOOK, sex: i.driver, hat: s.cls === 'moto' ? 'helmet' : 'none_hat' }, 2); h.sit(v.mesh, v.model, s.cls === 'moto' ? 'moto' : 'seat'); h.update(0.1, 0, true); } }
  await new Promise((ok) => setTimeout(ok, 350)); env.update(0, cam, true); env.followShadow(o.at[0], 0, o.at[2], 9); const S = { a: U.uStudio.value, h: U.uHorizon.value.clone(), n: U.uNight.value }; if (o.studio) U.uStudio.value = 1; r.render(scene, cam); U.uStudio.value = S.a; return { tris: r.info.render.triangles, calls: r.info.render.calls };
}
const ready = Promise.all([loadCars(new URLSearchParams(location.search).has('half') ? 0.5 : 1), loadPeople(false, 8, true)]);
Object.assign(window, { view, ready, THREE, scene, env, r, cam, U });
if (!new URLSearchParams(location.search).has('auto')) void view({ cars: [{ id: 'nord', yaw: 0.7 }], p: [0, 1.5, 9], at: [0, 0.65, 0], w: innerWidth, h: innerHeight });
