// Превью-композиции в крупности референса: frame(-1..-6)
const base = (T) => ({ T, dark: 0.18, lamp: 1, glow: 0.5, ring: false, door: 0,
  filya: { p: [960, 650, 1.12], st: { time: T, chew: 1 } } });
const P = {
  1: T => ({ cam: { x: 600, y: 900, z: 1.25 }, W: { ...base(T), gosha: [650, 520], liza: { p: [470, 760, 0.62], st: { time: T, eye: { dx: 0.3, dy: -0.3 } } },
      g: { p: [660, 470, 0.62], st: { time: T, eye: { dx: -0.5, dy: 0.6, lid: 0.1 }, mouth: { type: 'grin' }, brow: { c: 12, o: -6 }, armL: [2.6, 0.2], armR: [-2.6, -0.2] } } } }),
  2: T => ({ cam: { x: 660, y: 600, z: 3.6 }, W: { ...base(T), gosha: [650, 520], g: { p: [660, 470, 0.62], st: { time: T, eye: { dx: -0.2, dy: 0.1, lid: 0.15 }, mouth: { type: 'talk', o: 0.6 }, brow: { c: 14, o: -8 }, blush: 1, armL: [0.5, -1.2], armR: [-0.5, 1.2] } } } }),
  3: T => ({ cam: { x: 475, y: 790, z: 3.3 }, W: { ...base(T), ring: true, liza: { p: [470, 760, 0.62], st: { time: T, screen: 1, eye: { dx: 0.2, dy: 0.7 }, mouth: { type: 'talk', o: 0.35 } } } } }),
  4: T => ({ cam: { x: 930, y: 760, z: 1.9 }, W: { ...base(T), filya: { p: [960, 650, 1.12], st: { time: T, eye: { dx: -0.7, dy: 0.3 }, mouth: { o: 0.55 }, pose: 'hold' } } } }),
  5: T => ({ cam: { x: 235, y: 800, z: 2.7 }, W: { ...base(T), door: 1, tam: { atDoor: 1, p: [228, 700, 0.66], st: { time: T, angry: 1, mouth: { type: 'talk', o: 0.8 }, point: 1, armR: [-1.9, 0.2] } } } }),
  6: T => ({ cam: { x: 600, y: 900, z: 1.0 }, W: { ...base(T), gosha: [650, 520], liza: { p: [470, 760, 0.62], st: { time: T } }, g: { p: [660, 470, 0.62], st: { time: T } } } }),
};
window.PREV = P;
