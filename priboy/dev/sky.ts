// Стенд неба: ряд панорам по часам. window.sky.go(hours, cloud, storm).
import * as THREE from 'three';
import { HEMI, SkyMap, transmit, triangle } from '../src/world/sky';
import { skyAt } from '../src/world/environment';
const cv = document.getElementById('c') as HTMLCanvasElement, r = new THREE.WebGLRenderer({ canvas: cv, preserveDrawingBuffer: true }); r.setSize(innerWidth, innerHeight); r.autoClear = false;
const map = new SkyMap(+(new URLSearchParams(location.search).get('n') ?? 512), true), sc = new THREE.Scene(), cam = new THREE.Camera();
const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { uP: { value: map.pano.texture }, uA: { value: 2 }, uY: { value: 0 } }, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 vP;uniform sampler2D uP;uniform float uA,uY;${HEMI}
  vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
  void main(){ float y=vP.y*.45+.43, x=vP.x*.45*uA; vec3 d=normalize(vec3(x*cos(uY)+sin(uY),y,-x*sin(uY)+cos(uY))); vec3 c=y<0.?vec3(.05):texture2D(uP,hemiUV(d)).rgb*1.36; gl_FragColor=vec4(pow(aces(c),vec3(1./2.2)),1.); }` });
sc.add(new THREE.Mesh(triangle(), m)); (sc.children[0] as THREE.Mesh).frustumCulled = false;
(window as never as { sky: unknown }).sky = { transmit, go(hours: number[], cloud: number, storm = 0, cols = 2, toSun = true) {
  const W = innerWidth, H = innerHeight, rows = Math.ceil(hours.length / cols), w = W / cols, h = H / rows, t0 = performance.now(); r.setScissorTest(true);
  hours.forEach((hr, i) => { const s = skyAt(hr, cloud, storm); map.update(r, { ...s, time: 40 }, 1, true); const x = (i % cols) * w, y = H - (Math.floor(i / cols) + 1) * h; r.setViewport(x, y, w, h); r.setScissor(x, y, w, h); m.uniforms.uA.value = w / h; m.uniforms.uY.value = Math.atan2(s.sun.x, s.sun.z) + (toSun ? 0.35 : Math.PI); r.render(sc, cam); }); const q = new Uint8Array(4); r.getContext().readPixels(0, 0, 1, 1, 6408, 5121, q); return performance.now() - t0; } };
