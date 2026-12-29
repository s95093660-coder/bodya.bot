"""Общий предок машин: размеры из таблицы игры, помощники для рёбер, разметка швов, фар и решёток."""
from parts import *
from bake import *
DIM = {}
def dims():
    """Размеры берутся из таблицы игры, чтобы физика и вид совпадали."""
    import re
    if DIM: return DIM
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/entities/carspec.ts'), encoding='utf8').read()
    for m in re.finditer(r"S\(\{ id: '(\w+)'.*?\bL: ([\d.]+), W: ([\d.]+), H: ([\d.]+), wb: ([\d.]+), fo: ([\d.]+), R: ([\d.]+), tw: ([\d.]+), gc: ([\d.]+)", src): DIM[m[1]] = [float(x) for x in m.groups()[1:]]
    return DIM
def crease(line, up=0., dn=0., lu=.1, ld=.1, e=.005, z0=-9., z1=9., f=.25):
    """Ребро на боковине: выше линии кузов уходит внутрь на up, ниже — на dn."""
    def q(y, z): d = y - line(z); k = step(z0, z0 + f, z) * (1 - step(z1 - f, z1, z)); return -k * (up * (1 - np.exp(-soft(d, e) / lu)) + dn * (1 - np.exp(-soft(-d, e) / ld)))
    return q
def bulge(zc, yc, rz, ry, a): return lambda y, z: a * np.exp(-((z - zc) / rz) ** 2 - ((y - yc) / ry) ** 2)
def groove(line, a, w, z0=-9., z1=9., f=.25): return lambda y, z: -a * G_(y - line(z), w) * step(z0, z0 + f, z) * (1 - step(z1 - f, z1, z))
def hood(xl, a, w, z0, z1, f=.3): return lambda x, z: a * (1 - step(-w, w, np.abs(x) - xl(z))) * step(z0, z0 + f, z) * (1 - step(z1 - f, z1, z))
def ridge(xl, a, w, z0, z1, f=.3): return lambda x, z: a * G_(np.abs(x) - xl(z), w) * step(z0, z0 + f, z) * (1 - step(z1 - f, z1, z))
sym = lambda *p: [(-a, *b) for a, *b in p][::-1] + list(p)     # зеркалит контур решётки: точки снизу вверх по правой стороне
def poly(P, r=.02): L = loop(P, r); return lambda a, b: psdf(L, a, b).reshape(np.shape(a))


def clearance(b):
    """Запас металла над колёсной аркой: меньше сантиметра — колесо торчит из крыла."""
    m = 9.
    for zc in (b.zf, b.zr): x, z = np.meshgrid(np.linspace(b.W / 2 - b.tw + .03, b.W / 2 - .07, 9), zc + np.linspace(-.7, .7, 15) * b.Ra); m = min(m, float((b.upper(x, z) - b.R - b.arch_flat - np.sqrt(b.Ra ** 2 - (z - zc) ** 2)).min()))
    return m

class Car(Body):
    """Общая разметка деталей: линии швов, фары, решётки, эмблема. Списки задаёт каждая модель."""
    gs = (); gt = (); gf = (); gr = (); fuel = None; mould = (); logoF = None; logoR = None; heads = (); tails = (); grills = (); vents = ()
    def marks(s, w, x, y, z, v):
        c = np.zeros(v.shape, 'f4'); ax = np.abs(x); lines = lambda L, a, b: [gap(seg(sm(P[0] if isinstance(P, tuple) else P), a, b), *(P[1:] if isinstance(P, tuple) else ())) for P in L]
        if w == 'side':
            for g in lines(s.gs, z, y): v = v * g
            if s.fuel: r = s.fuel; q = rbox2(z - r[0], y - r[1], r[2], r[3] if len(r) > 3 else r[2], .02 if len(r) > 3 else r[2]); v = v * gap(np.abs(q), .0028, .7)
            for hy, hz in s.han: q = np.hypot((z - hz) / .085, (y - hy + .002) / .026); v = v * (1 - .42 * np.clip(1.15 - q, 0, 1) ** .7)
            for P, wd in s.mould: c = np.maximum(c, inside(seg(sm(P), z, y) - wd))
            d = s.arch(y, z); v = v * (1 - .30 * np.exp(-np.maximum(d, 0) / .010))
        if w == 'top':
            for g in lines(s.gt, z, ax): v = v * g
        if w == 'front':
            for g in lines(s.gf, ax, y): v = v * g
        if w == 'rear':
            for g in lines(s.gr, ax, y): v = v * g
        for f, pat in s.grills:
            d = f(ax, y); k = inside(d) * (z > 0 if pat.__name__ != 'rear' else z < 0)
            if w in ('front', 'rear', 'top') and k.any(): q, qc = pat(ax, y); v = v * (1 - .35 * np.exp(-np.abs(d) / .006)); v = mix(v, q * (.35 + .65 * np.clip(-d / .02, 0, 1)), k); c = np.where(k > .5, qc * k, c)
        for f, kk, bowls, drl, base in s.heads:
            u = s.u(ax, z, kk) if kk else ax; d = np.where(z > 0, f(u, y), 9.)
            if (d < .01).any(): v = lamp(v, d, u, y, bowls, drl(u, y, d) if drl else None, base)
        for f, kk, rib, led, base in s.tails:
            u = ax + kk * np.maximum(z + s.L / 2, 0); d = np.where(z < 0, f(u, y), 9.)
            if (d < .01).any(): v = tail(v, d, u, y, rib, led(u, y, d) if led else None, base)
        for L, ch in ((s.logoF, 'front'), (s.logoR, 'rear')):
            if L and w == ch: e, k = emblem(x, y, L[:2], L[2]); v = np.where(k, .18 if len(L) < 4 else L[3], v); c = np.maximum(c * ~k, e)
        return s.detail(w, x, y, z, v, c)
    def detail(s, w, x, y, z, v, c): return v, c
def rbox2(a, b, ha, hb, r): qx, qy = np.abs(a) - ha + r, np.abs(b) - hb + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
def slats(st, wd, ch=0., base=.10, lo=.55): return lambda a, b: (base + lo * bars(a, b, st, wd), ch * bars(a, b, st, wd))
def verts(st, wd, ch=1., base=.10): return lambda a, b: (base + .5 * bars(b, a, st, wd), ch * bars(b, a, st, wd))
def comb(s_, w=.2, ch=0., base=.07, lo=.5): return lambda a, b: (base + lo * hexes(a, b, s_, w), ch * hexes(a, b, s_, w))
def edge(line, off=.011, wd=.0045, up=False): return lambda a, b, d: np.maximum(np.abs(d + off) - wd, (line(a) - b) if up else (b - line(a)))

