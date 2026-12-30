// Стенд растений: показывает вид в трёх уровнях детализации под настоящим светом игры.
// flora.go('linden', { hour, dist, sx }) — кадр; каждое растение ставится трижды: близко, средне, далеко.
import * as THREE from 'three';
import { Flora, type Plant } from '../src/world/flora';
import { loadLeaves, makeFloraDepth, makeFloraMaterial } from '../src/world/leaves';
import { loadSurfaces } from '../src/world/surfload';
import { GFX, U } from '../src/world/materials';
import { Environment } from '../src/world/environment';
import { SkyMap } from '../src/world/sky';
import { Post } from '../src/game/post';
const cv = document.createElement('canvas'); document.body.append(cv);
const r = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.toneMapping = THREE.CustomToneMapping;
r.extensions.get('EXT_color_buffer_float'); GFX.level = 2; GFX.float = true; GFX.near = false; const post = new Post(r, 2, 4), sky = new SkyMap(512, true); post.size(innerWidth, innerHeight);
const one = (v: number[], f: THREE.PixelFormat = THREE.RGBAFormat) => { const t = new THREE.DataTexture(new Uint8Array(v), 1, 1, f); t.needsUpdate = true; return t; };
U.uPano.value = sky.pano.texture; U.uPanoL.value = 9; U.uCov.value = sky.cov; U.uVis.value = one([255, 255, 0, 255]); U.uLampT.value = one([0, 0, 0, 0]);
{ const d = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; const t = new THREE.WebGLRenderTarget(1, 1, { depthTexture: d }); r.setRenderTarget(t); r.clear(); r.setRenderTarget(null); U.uFarSh.value = d; U.uNearSh.value = d; }
const scene = new THREE.Scene(), env = new Environment(scene, -900, 768), cam = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 3000);
const ready = Promise.all([loadSurfaces(512, 8), loadLeaves(512, 4)]);
const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8d8d84' })); scene.add(ground);
let root: THREE.Object3D | null = null;
(window as any).flora = { ready, async go(names: Plant[], o: { hour?: number; dist?: number; h?: number; y?: number; gap?: number; lod?: number } = {}) {
  await ready; if (root) scene.remove(root); root = new THREE.Group(); const f = new Flora(), gap = o.gap ?? 9, n = names.length; names.forEach((p, i) => f.add(p, (i - (n - 1) / 2) * gap, 0, 0, i * 1.3, 1)); f.finish(makeFloraMaterial(), makeFloraDepth(), root); scene.add(root);
  env.hour = o.hour ?? 16; env.update(0.016, cam); for (let i = 0; i < 3; i++) env.renderSky(r, sky, 1, true);
  cam.position.set(0, o.h ?? 3, o.dist ?? 30); cam.lookAt(0, o.y ?? 4, 0); cam.updateMatrixWorld(); const L = o.lod ?? 0; f.update(cam, { near: L === 0 ? 999 : 0, mid: L <= 1 ? 999 : 0, far: 3000, shadowR: 0, fx: 0, fz: 0 }, true); post.render(scene, cam, env.now); return f.count;
} };
