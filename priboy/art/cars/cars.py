"""Модельный ряд Прибойска: у каждой машины свои кривые. Все формы придуманы для игры."""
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

class nord(Car):
    def setup(s):
        s.top = C((-2.25, .97), (-2.05, .985), (-1.7, 1.0), (-1.2, .99), (0, .94), (.95, .95), (1.35, .905), (1.75, .83), (2.0, .755), (2.25, .64)); s.bot = C((-2.3, .34), (-2., .26), (-1.6, .19), (1.6, .175), (2., .19), (2.3, .23))
        s.plan = C((-2.3, .74), (-1.9, .825), (-1.2, .868), (0, .872), (1.2, .865), (1.8, .835), (2.3, .76)); s.nose = C((.1, 2.06), (.22, 2.14), (.4, 2.185), (.58, 2.185), (.72, 2.14), (.9, 1.95)); s.tail = C((.2, -2.08), (.35, -2.16), (.55, -2.185), (.78, -2.15), (.95, -2.13), (1.15, -2.05))
        s.ys = C((-2.3, .88), (-1.2, .86), (1.0, .78), (2.3, .68)); s.sect = C((-.75, -.10), (-.5, -.052), (-.3, -.018), (-.12, -.002), (0, 0), (.05, -.008), (.11, -.032), (.2, -.09)); s.rs = C((-2.3, .05), (-1, .05), (1, .05), (2.2, .09)); s.rc = .16; s.rcr = .12; s.crown = C((-2.3, .025), (0, .02), (1, .03), (2.2, .05))
        s.bowF = (.27, 2.7); s.bowR = (.16, 2.8); s.belt = .97
        s.roof = C((-2.1, .80), (-1.80, .955), (-1.45, 1.12), (-1.05, 1.335), (-.62, 1.455), (-.1, 1.492), (.28, 1.465), (.56, 1.35), (.95, 1.11), (1.3, .885), (1.6, .7)); s.cab = C((-2.2, .60), (-1.6, .70), (-.9, .765), (0, .785), (.8, .76), (1.4, .69)); s.lean = .35; s.barrel = .28; s.bowW = .22; s.bowB = .16; s.zmid = -.2; s.rr = .11; s.rp = .055
        s.wlo = C((-1.9, 1.075), (-1.45, 1.045), (-1., 1.03), (0, 1.005), (.9, .975), (1.2, .965)); s.wup = C((-1.72, .98), (-1.52, 1.10), (-1.25, 1.26), (-.95, 1.352), (-.5, 1.408), (0, 1.415), (.28, 1.385), (.55, 1.255), (.80, 1.09), (1.02, .93)); s.posts = ((-.23, -.29, .085), (-1.13, -1.03, .028)); s.ws = (1.0, 1.405); s.rw = (1.06, 1.375); s.flare = (.013, .06)
        s.side_feat = (crease(C((-2.2, .845), (-1.2, .84), (.9, .775), (2.1, .69)), .012, .006, .05, .10, .006, -2.0, 1.75, .4), groove(C((-2, .42), (2, .36)), .012, .07, -.95, 1.05, .3), bulge(s.zf, .72, .36, .2, .012), bulge(s.zr, .76, .4, .2, .015)); s.top_feat = (hood(C((.8, .60), (1.6, .50), (2.2, .40)), .013, .02, .95, 2.35, .25),)
        s.skirt = C((-2.3, .40), (-1.9, .33), (-1.6, .215), (1.6, .205), (1.95, .235), (2.3, .245))
        s.head = poly([(.47, .605), (.86, .588), (1.10, .628), (1.36, .765), (1.12, .756), (.80, .712), (.50, .672)], .022); s.grille = poly(sym((.10, .572), (.415, .586, .03), (.445, .665, .02), (.10, .690)), .02); s.low = poly(sym((.3, .262), (.60, .275, .03), (.505, .40, .03), (.2, .41)), .02); s.fog = poly([(.655, .29), (.80, .30), (.815, .395), (.63, .38)], .03); s.tl = poly([(.47, .80), (.80, .775), (1.12, .80), (1.27, .90), (.95, .932), (.47, .925)], .02); s.rlow = poly(sym((.3, .30), (.52, .31, .03), (.46, .43, .03), (.2, .43)), .02)
    def extra(s, x, y, z):
        F, B_ = .9 - z, .9 + z; u, w = s.u(x, z, .9), x + .9 * np.maximum(z + s.L / 2, 0); t = s.tl(w, y); return [('head', np.maximum(s.head(u, y), F)), ('gloss', np.maximum(s.head(u, y) - .009, F)), ('grille', np.maximum(s.grille(x, y), F)), ('chrome', np.maximum(s.grille(x, y) - .014, F)), ('grille', np.maximum(s.low(x, y), F)), ('plastic', np.maximum(s.fog(x, y), F)), ('reverse', rmaxs(.004, t, B_, x - .62, y - .858)), ('tail', np.maximum(t, B_)), ('gloss', np.maximum(t - .007, B_)), ('plastic', np.maximum(s.rlow(x, y), B_))]
    def dress(s):
        s.cabends = (.50, .30); s.pil = .058; s.rw = (1.075, 1.355)
        F = [(.98, .955), (.965, .80), (.93, .60), (.93, .40), (.90, .262)]; R = [(-1.02, 1.0), (-1.0, .84), (-.885, .66), (-.80, .45), (-.79, .262)]
        s.gs = (F, [(-.265, 1.40), (-.245, 1.02), (-.225, .80), (-.215, .55), (-.215, .262)], R, [(.90, .262), (.4, .256), (-.3, .256), (-.79, .262)], [(-1.02, 1.0), (-1.055, 1.18), (-1.04, 1.30), (-.9, 1.385), (-.5, 1.437), (0, 1.443), (.32, 1.41), (.62, 1.255), (.98, .985)], [(1.60, .655), (1.72, .62), (1.84, .50), (1.80, .42)], [(-1.60, .72), (-1.80, .70), (-1.90, .60), (-1.86, .45)], ([(.90, .33), (0, .318), (-.79, .33)], .006, .35)); s.fuel = (-1.50, .82, .075, .065)
        s.gt = ([(1.02, .0), (1.02, .45), (1.06, .69), (1.3, .735), (1.7, .70), (1.93, .60), (2.02, .46)], [(2.055, 0), (2.035, .30), (2.00, .48)], [(-1.72, 0), (-1.72, .55), (-1.78, .66), (-1.95, .69), (-2.12, .69)]); s.gf = ([(0, .712), (.42, .70), (.60, .72), (.80, .75)], [(.80, .52), (.70, .47), (.62, .42)]); s.gr = ([(0, .765), (.47, .76)], [(.47, .76), (.60, .745), (.69, .73), (.70, .97)], [(.72, .72), (.80, .715), (.88, .71)]); s.mould = (([(-1.55, 1.092), (-1.3, 1.02), (-1., 1.008), (0, .984), (.9, .953), (1.0, .95)], .0052),)
        s.heads = ((s.head, .9, ((.645, .637, .029), (.775, .645, .034), (.91, .665, .030)), edge(C((.4, .628), (.8, .625), (1.1, .67), (1.4, .75)), .010, .0045), .26),); s.tails = ((s.tl, .9, .010, lambda a, b, d: np.minimum(np.maximum(np.abs(d + .016) - .005, .62 - a), np.maximum(np.abs(b - .888) - .005, .62 - a)), .42),)
        s.grills = ((s.grille, slats(.021, .0085, .9)), (s.low, comb(.030)), ); s.logoF = (0, .632, .048); s.logoR = (0, .865, .042)
        s.cock = dict(back=-1.28, fire=1.02, shelf=-1.62, bench=(-.86, .50), dash=dict(z0=1.12, z1=.52, y=.965, w=.68), arm=((-.98, -.40), (-.05, .62)), light=1); s.driver = (-.36, .47, -.06); s.wheelpos = (.80, .43); s.mir = ('mirror', 1.0, .80); s.han = ((.845, -.12), (.865, -.92)); s.exh = ((-.52, .255, .028),); s.lF = ((.66, .65),); s.lR = ((.70, .85),); s.plates = (.505, .60); s.sp = (-2.10, 1.0, .66); s.dec = (-.72, .72, .47, .74); s.rz = -.25
ALL = dict(nord=nord)
def make(n):
    """Полный цикл одной машины: кузов, карта деталей, салон и навесное."""
    import pickle, io, contextlib
    b = ALL[n](*dims()[n]); b.dress(); v, t, lab = build(b); f = b.skin; N = lambda V, L: unit(grad(f, V)); lods = [thin(v, t, lab, N, k, e, .4) for k, e in zip(b.tris, (.004, .012, .03))]; H, P, I = furnish(b, lods); I['map'] = bake(b, f'{WORK}/{n}.webp')
    pickle.dump(dict(lods=H, parts=P, info=I, Ra=b.Ra), open(f'{WORK}/{n}.pkl', 'wb')); print(n, 'половина', [len(h[1]) for h in H], 'детали', {k: [len(l[1]) for l in q] for k, q in P.items()})
if __name__ == '__main__':
    for n in sys.argv[1:] or ALL: make(n)
