// office.js: the engineer's company trailer-office (teal plank walls, warm plank floor, race board,
// calendar, clock, poster, desk with lamp + white hard hat, window onto the desert).
import * as G from '../lib/gl.js';
import * as M from '../lib/motion.js';
const { THREE } = G;

function planks(w, h, base, line, n, vertical = true, seed = 1) {
  const t = G.canvasTexture(w, h);
  t.draw((c) => {
    c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const p = (i / n) * (vertical ? w : h), d = (vertical ? w : h) / n;
      c.fillStyle = `rgba(0,0,0,${0.03 + M.hash01(i, seed) * 0.06})`;
      vertical ? c.fillRect(p, 0, d, h) : c.fillRect(0, p, w, d);
      c.fillStyle = line; vertical ? c.fillRect(p, 0, 3, h) : c.fillRect(0, p, w, 3);
      for (let k = 0; k < 3; k++) {   // nail heads
        const q = (k + 0.5) / 3 * (vertical ? h : w);
        c.fillStyle = 'rgba(40,40,40,0.5)'; c.beginPath(); vertical ? c.arc(p + d / 2, q, 3, 0, 7) : c.arc(q, p + d / 2, 3, 0, 7); c.fill();
      }
    }
  });
  return t;
}

export function officeSet() {
  const scene = new THREE.Scene();
  const cam = G.camera(58, 0.1, 100);
  const key = new THREE.PointLight('#FFE7C2', 30, 14, 1.6); key.position.set(-1.2, 2.4, 1.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); scene.add(key);
  const win = new THREE.DirectionalLight('#FFF4DA', 1.6); win.position.set(1.5, 3, -6); win.target.position.set(0, 0, 1); scene.add(win, win.target);
  scene.add(new THREE.HemisphereLight('#CDEEE9', '#8A5A30', 1.1));

  const wallTex = planks(1024, 512, '#1C8C86', '#14706B', 16, true, 3);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85 });
  const W = 6.4, H = 2.7, D = 7;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), wallMat); back.position.set(0, H / 2, -2.6); back.receiveShadow = true; scene.add(back);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(D, H), wallMat); side.rotation.y = -s * Math.PI / 2; side.position.set(s * W / 2, H / 2, -2.6 + D / 2); side.receiveShadow = true; scene.add(side);
  }
  const floorTex = planks(1024, 1024, '#C98A4B', '#9C6634', 10, false, 5); floorTex.repeat.set(1, 1);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.7 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -2.6 + D / 2); floor.receiveShadow = true; scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: '#A9D6CF', roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, -2.6 + D / 2); scene.add(ceil);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(W, 0.12, 0.16), new THREE.MeshStandardMaterial({ color: '#8FC4BC' })); b.position.set(0, H - 0.06, -2.2 + i * 1.6); scene.add(b); }

  // window onto the desert (right of centre)
  const winTex = G.canvasTexture(512, 384);
  winTex.draw((c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3C8DE6'); g.addColorStop(0.55, '#A9D3F5'); g.addColorStop(0.62, '#F4D9B0'); g.addColorStop(1, '#E2A866');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#EBB679'; c.beginPath(); c.moveTo(0, h * 0.66); for (let x = 0; x <= w; x += 16) c.lineTo(x, h * 0.64 + Math.sin(x * 0.02) * 10); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#17A398'; c.fillRect(0, h * 0.78, w, 10);
    c.fillStyle = '#FFF6E3'; for (const [x, y, r] of [[120, 70, 30], [160, 60, 38], [205, 72, 28], [380, 110, 24], [410, 100, 30]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  });
  const winMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: winTex }));
  winMesh.position.set(1.6, 1.6, -2.58); scene.add(winMesh);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.22, 0.06), new THREE.MeshStandardMaterial({ color: '#F2F2EE' })); frame.position.set(1.6, 1.6, -2.62); scene.add(frame);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: '#F2F2EE' })); cross.position.set(1.6, 1.6, -2.55); scene.add(cross);

  // race board (redrawn per frame by the film: progress of both lines)
  const boardTex = G.canvasTexture(1024, 640);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.12), new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.6 }));
  board.position.set(-1.25, 1.55, -2.57); scene.add(board);
  // calendar
  const calTex = G.canvasTexture(256, 320);
  const cal = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.8 }));
  cal.position.set(0.25, 1.75, -2.57); scene.add(cal);
  // clock
  const clockTex = G.canvasTexture(256, 256);
  const clock = new THREE.Mesh(new THREE.CircleGeometry(0.22, 40), new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.4 }));
  clock.position.set(0.3, 2.3, -2.56); scene.add(clock);
  // poster
  const posterTex = G.canvasTexture(256, 360);
  posterTex.draw((c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#F57C1F'); g.addColorStop(1, '#F2B33D'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFE4A8'; c.beginPath(); c.arc(w * 0.6, h * 0.55, 60, 0, 7); c.fill();
    c.fillStyle = '#3A1E10'; c.fillRect(0, h * 0.78, w, h * 0.22);
    c.save(); c.translate(w * 0.42, h * 0.62); c.rotate(-0.25); c.fillRect(-70, -8, 140, 16); c.restore();
    c.fillRect(w * 0.4, h * 0.6, 12, h * 0.2); c.beginPath(); c.moveTo(w * 0.32, h * 0.78); c.lineTo(w * 0.42, h * 0.6); c.lineTo(w * 0.52, h * 0.78); c.fill();
  });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), new THREE.MeshStandardMaterial({ map: posterTex })); poster.position.set(-2.55, 1.6, -1.2); poster.rotation.y = Math.PI / 2; scene.add(poster);

  // desk + lamp + hard hat + papers, filing cabinet, fan
  const desk = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.07, 0.8), new THREE.MeshStandardMaterial({ color: '#B07A44', roughness: 0.6 })); top.position.y = 0.78; desk.add(top);
  for (const [x, z] of [[-0.8, -0.32], [0.8, -0.32], [-0.8, 0.32], [0.8, 0.32]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), new THREE.MeshStandardMaterial({ color: '#7A5230' })); l.position.set(x, 0.39, z); desk.add(l); }
  const hat = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 })); hat.position.set(0.45, 0.815, 0.05); desk.add(hat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.015, 24), new THREE.MeshStandardMaterial({ color: '#F4F4F4' })); brim.position.set(0.45, 0.82, 0.05); desk.add(brim);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.005, 0.4), new THREE.MeshStandardMaterial({ color: i % 2 ? '#F7F3E8' : '#DCEBFA' })); p.position.set(-0.35 + i * 0.08, 0.818 + i * 0.006, 0.02); p.rotation.y = i * 0.3; desk.add(p); }
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.04, 16), new THREE.MeshStandardMaterial({ color: '#2F6F5E' })); lampBase.position.set(-0.7, 0.83, -0.2); desk.add(lampBase);
  const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.45, 8), new THREE.MeshStandardMaterial({ color: '#2F6F5E' })); lampArm.position.set(-0.7, 1.05, -0.2); lampArm.rotation.z = 0.3; desk.add(lampArm);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#2F6F5E', side: THREE.DoubleSide, emissive: '#FFD9A0', emissiveIntensity: 0.15 })); shade.position.set(-0.62, 1.26, -0.2); shade.rotation.z = -0.6; desk.add(shade);
  desk.traverse((o) => { o.castShadow = o.receiveShadow = true; });
  desk.position.set(0.3, 0, -1.6); scene.add(desk);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.6), new THREE.MeshStandardMaterial({ color: '#9AA3AD', roughness: 0.5, metalness: 0.3 })); cab.position.set(2.7, 0.65, -2.1); cab.castShadow = true; scene.add(cab);
  for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), new THREE.MeshStandardMaterial({ color: '#444' })); h.position.set(2.7, 0.3 + i * 0.4, -1.79); scene.add(h); }
  // crumpled paper balls
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), new THREE.MeshStandardMaterial({ color: '#F4F1E8', flatShading: true })); b.position.set(-1.6 + M.hash01(i, 3) * 2.6, 0.05, -0.8 + M.hash01(i, 4) * 2); b.castShadow = true; scene.add(b); }

  const set = {
    scene, camera: cam, boardTex, calTex, clockTex,
    update(t, u, o = {}) {
      G.lookFrom(cam, o.cam || [0, 1.45, 3.2], o.at || [0, 1.35, -2.6], o.roll || 0);
      cam.fov = o.fov || 58; cam.updateProjectionMatrix();
      if (o.board) boardTex.draw((c, w, h) => o.board(c, w, h, t));
      calTex.draw((c, w, h) => {
        c.fillStyle = '#FFF8EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#D83A2E'; c.fillRect(0, 0, w, 70);
        c.fillStyle = '#fff'; c.font = '900 40px Display'; c.textAlign = 'center'; c.fillText(o.month || 'МЕСЯЦ 5', w / 2, 50);
        c.strokeStyle = '#D83A2E'; c.lineWidth = 5;
        for (let i = 0; i < 20; i++) {
          const x = 22 + (i % 5) * 46, y = 100 + Math.floor(i / 5) * 52;
          c.fillStyle = '#C9C2B2'; c.fillRect(x, y, 34, 34);
          if (i < 16) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34, y + 34); c.moveTo(x + 34, y); c.lineTo(x, y + 34); c.stroke(); }
        }
      });
      clockTex.draw((c, w, h) => {
        c.fillStyle = '#fff'; c.beginPath(); c.arc(w / 2, h / 2, w / 2 - 4, 0, 7); c.fill(); c.lineWidth = 12; c.strokeStyle = '#222'; c.stroke();
        c.fillStyle = '#222'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(w / 2 + Math.sin(a) * 100 - 4, h / 2 - Math.cos(a) * 100 - 4, 8, 8); }
        const hand = (a, L, lw) => { c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.sin(a) * L, h / 2 - Math.cos(a) * L); c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); };
        hand(t * 0.6, 90, 6); hand(t * 0.05 + 2, 60, 10);
      });
    },
  };
  return set;
}
