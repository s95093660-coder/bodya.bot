import * as THREE from 'three';
import { buildAtlas } from './world/atlas';
import { U, makeGlowMaterial, makeLeafDepth, makeLeafMaterial, makeTerrainMaterial, makeWorldMaterial } from './world/materials';
import { Environment } from './world/environment';
import { HALF, WATER_Y } from './world/ground';
import { buildCity } from './world/city';
import { CARS } from './entities/carspec';
import { CarVisual, randomPlate } from './entities/carvisual';

const canvas = document.getElementById('view') as HTMLCanvasElement;
canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;display:block';
document.body.style.margin = '0';
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.CustomToneMapping;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.3, 4000);
(async () => {
  const t0 = performance.now();
  const at = await buildAtlas(256);
  U.uAtlas.value = at.tex;
  const t1 = performance.now();
  const city = buildCity();
  const t2 = performance.now();
  scene.add(...city.ground.meshes(makeTerrainMaterial(), () => 0));
  const mat = makeWorldMaterial();
  const tris = city.chunks.finish(mat, makeLeafMaterial(), makeLeafDepth(), makeGlowMaterial('pool'), makeGlowMaterial('sprite'));
  scene.add(city.chunks.root);
  const rim = new THREE.Mesh(city.ferris.rim.build()!, mat); rim.position.set(...city.ferris.hub); scene.add(rim);
  U.uHeight.value = city.ground.heightTexture();
  const env = new Environment(scene, WATER_Y, HALF);
  env.sun.shadow.mapSize.set(2048, 2048);
  env.sun.shadow.bias = -0.0006; env.sun.shadow.normalBias = 0.05;
  const cars = [...CARS.map((c) => new CarVisual(c, { paint: c.color, plate: randomPlate(), look: {} })), new CarVisual(CARS[3], { paint: '#ffd23f', plate: randomPlate(), look: { livery: 'taxi' } }), new CarVisual(CARS[3], { paint: '#f4f6f6', plate: randomPlate(), look: { livery: 'police' } }), new CarVisual(CARS[9], { paint: '#f4f6f6', plate: randomPlate(), look: { livery: 'ambulance' } })];
  let cx = 18; cars.forEach((c, i) => { const w = c.spec.W + 1.1; cx += w / 2; c.mesh.position.set(cx, city.ground.height(cx, 25), 25); cx += w / 2; void i; scene.add(c.mesh); });
  console.log('cars', cars.map((c) => c.spec.id + ':' + c.mesh.geometry.index!.count / 3 + '/' + c.model.low.index!.count / 3).join(' '));
  const t3 = performance.now();
  (window as any).dbg = {
    shot(x: number, y: number, z: number, tx: number, ty: number, tz: number, hour: number, fov = 60, abs = 0) {
      env.hour = hour; cam.fov = fov; const g = abs ? 0 : city.ground.height(x, z), g2 = abs ? 0 : city.ground.height(tx, tz); cam.position.set(x, y + g, z); cam.lookAt(tx, ty + g2, tz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      env.update(0, cam, true); env.followShadow(tx, ty, tz, 70); city.chunks.cull(x, z, 150, 1100, U.uNight.value);
      renderer.render(scene, cam);
      return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles };
    },
    city, cars, U,
    info: { atlas: t1 - t0, city: t2 - t1, mesh: t3 - t2, tris, boxes: city.col.boxes.length, posts: city.col.posts.length },
  };
})();
