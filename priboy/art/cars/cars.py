"""Модельный ряд Прибойска: у каждой машины свои кривые. Все формы придуманы для игры."""
from car import *
import m_sedan, m_sport, m_suv, m_big, m_moto
ALL = {k: getattr(m, k) for m, ks in ((m_sedan, "nord baklan iskra volna nerpa"), (m_sport, "katran burevestnik kosatka laguna"), (m_suv, "val utes bars pelikan"), (m_big, "morzh kit"), (m_moto, "strizh shtorm krab")) for k in ks.split()}
def flip(l): v, t, lab, n, a, k = l; m = np.array([-1., 1, 1]); return v * m, t[:, ::-1], lab, n * m, a, k
def join(p, q): return np.vstack([p[0], q[0]]), np.vstack([p[1], q[1] + len(p[0])]), np.concatenate([p[2], q[2]]), np.vstack([p[3], q[3]]), np.concatenate([p[4], q[4]]), np.concatenate([p[5], q[5]])
def make(n):
    """Полный цикл одной машины: кузов, карта деталей, салон и навесное."""
    import pickle
    if hasattr(ALL[n], 'solo'): b = ALL[n](*dims()[n]); d = b.solo(); pickle.dump(d, open(f'{WORK}/{n}.pkl', 'wb')); c = lambda k: [0 if h is None else len(h[1]) for h in d.get(k, [])]; print(n, 'целиком', c('full'), 'половина', c('lods'), 'руль', c('turn')); return
    sides = []
    for door in (0, 1) if getattr(ALL[n], 'two', False) else (0,):
        b = ALL[n](*dims()[n]); b.door = door; b.dress(); v, t, lab = build(b); f = b.skin; N = lambda V, L: unit(grad(f, V)); lods = [thin(v, t, lab, N, k, e, .4) for k, e in zip(b.tris, (.004, .012, .03))]; sides.append(furnish(b, lods))
    H, P, I = sides[0]; I['map'] = bake(b, f'{WORK}/{n}.webp'); d = dict(lods=H, parts=P, info=I, Ra=b.Ra)
    if len(sides) > 1: d.update(lods=[None] * 3, full=[join(p, flip(q)) for p, q in zip(H, sides[1][0])])
    pickle.dump(d, open(f'{WORK}/{n}.pkl', 'wb')); print(n, 'над аркой', round(clearance(b) * 100, 1), 'см, половина', [len(h[1]) for h in H], 'детали', {k: [len(l[1]) for l in q] for k, q in P.items()})
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL: make(n)
