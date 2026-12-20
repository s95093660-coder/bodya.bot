// Превью-композиции: frame(-1..-6)
const base = (T) => ({ T, dark: 0.35, lamp: 1, glow: 1, ring: false, door: 0,
  filya: { p: [985, 205, 0.9], st: { time: T, chew: 1 } } });
const P = {
  1: T => ({ cam: { x: 540, y: 960, z: 1 }, W: { ...base(T), gosha: [650, 560], liza: { p: [470, 870, 0.9], st: { time: T } },
      g: { p: [650, 560, 0.82], st: { time: T, eye: { dx: -0.4, dy: 0.5, lid: 0.15 }, mouth: { type: 'grin' }, brow: { c: 10, o: -8 }, armL: [2.5, 0.3], armR: [-2.5, -0.3] } } } }),
  2: T => ({ cam: { x: 650, y: 600, z: 3.1 }, W: { ...base(T), gosha: [650, 560], g: { p: [650, 560, 0.82], st: { time: T, eye: { dx: 0.1, dy: 0.2 }, mouth: { type: 'talk', o: 0.7 }, brow: { c: 16, o: -10 }, blush: 1, armR: [-2.2, -1.4] } } } }),
  3: T => ({ cam: { x: 480, y: 880, z: 3.0 }, W: { ...base(T), ring: true, liza: { p: [470, 870, 0.9], st: { time: T, screen: 1, eye: { dx: 0.1, dy: 0.6, lid: 0.45 }, mouth: { type: 'talk', o: 0.4 } } } } }),
  4: T => ({ cam: { x: 985, y: 300, z: 2.6 }, W: { ...base(T), filya: { p: [985, 205, 0.9], st: { time: T, twitch: 1, eye: { dx: -0.6, dy: 0.2, lid: 0.25 }, mouth: { o: 0.5 } } } } }),
  5: T => ({ cam: { x: 240, y: 880, z: 1.9 }, W: { ...base(T), door: 1, tam: { atDoor: 1, p: [228, 790, 0.95], st: { time: T, angry: 1, mouth: { type: 'talk', o: 0.8 }, point: 1, armR: [-1.9, 0.2] } } } }),
  6: T => ({ cam: { x: 62, y: 790, z: 6.5 }, W: { ...base(T), smoke: 1 } }),
};
window.PREV = P;
