"""Легковой кузов из кривых: нижняя часть, кабина, окна, фары, решётка, арки.
Каждая машина — набор кривых в метрах; здесь они превращаются в гладкую поверхность, разрезанную по стыкам материалов."""
from shape import *

# Материалы граней: номер → (вид поверхности в шейдере игры, цвет). Порядок записан в файл машин.
MAT = [('paint', 0, '#ffffff'), ('paint2', 1, '#ffffff'), ('glass', 2, '#0d1316'), ('chrome', 3, '#e8ecee'), ('plastic', 4, '#1b1e20'), ('head', 5, '#dfe7ea'), ('tail', 6, '#a3120e'), ('amber', 11, '#e8871e'), ('reverse', 5, '#d9dcdc'),
       ('gloss', 13, '#0b0d0e'), ('metal', 14, '#c3c8cc'), ('rubber', 4, '#141618'), ('inside', 12, '#22262a'), ('seat', 12, '#4a4038'), ('trim', 12, '#8d8478'), ('under', 15, '#0c0d0e'), ('grille', 13, '#101314'), ('beaconR', 9, '#c02018'), ('beaconB', 10, '#1f45c8'),
       ('plate', 7, '#ffffff'), ('dark', 14, '#3a3f44'), ('caliper', 14, '#b3261c'), ('decal', 16, '#ffffff'), ('lens', 17, '#ffffff'), ('drl', 5, '#ffffff'), ('copper', 14, '#8a5a34'), ('wood', 12, '#6b4426'), ('blackrim', 14, '#1d2023'), ('gold', 14, '#c79a45'), ('steel', 14, '#a2a9ae'), ('wood2', 12, '#8a6a45'), ('white', 8, '#eceae2'), ('red', 8, '#b3261c'), ('yellow', 8, '#f0b020'), ('canvas', 12, '#2a2f33'), ('cut', 15, '#000000')]
M = {n: i for i, (n, _, _) in enumerate(MAT)}
G_ = lambda d, w: np.exp(-(d / w) ** 2)
def soft(d, e=0.006): return (np.sqrt(d * d + e * e) + d) * 0.5

class Body:
    """Половина кузова x ≥ 0. Обязательные кривые: top, bot, plan, nose, tail, roof, cab."""
    crown = C((-9, .03), (9, .03)); ys = C((-9, .8), (9, .8)); sect = C((-.7, -.08), (-.45, -.04), (-.2, -.006), (0, 0), (.08, -.012), (.2, -.06)); rs = C((-9, .07), (9, .07)); rc = .10; rcr = .10; rb = .05
    bowF = (.16, 2.6); bowR = (.10, 2.6); lean = .36; barrel = .10; bowW = .16; bowB = .12; roofcrown = .05; rr = .10; rp = .05; rj = .025; zmid = 0.; belt = .95; flare = (.012, .07); lift = 0.; h = .0145
    side_feat = (); top_feat = (); cabin_on = True; tris = (6200, 1900, 520); arch_gap = .045; arch_flat = 0.
    def __init__(s, L, W, H, wb, fo, R, tw, gc):
        s.L, s.W, s.H, s.wb, s.fo, s.R, s.tw, s.gc = L, W, H, wb, fo, R, tw, gc; s.zf = L / 2 - fo; s.zr = s.zf - wb; s.Ra = R + s.arch_gap; s.setup()
        z = np.linspace(-L / 2 - .3, L / 2 + .3, 1200); g = np.gradient(s.top(z), z); s.tn = Curve.__new__(Curve); s.tn.X, s.tn.Y = z, np.sqrt(1 + np.convolve(np.clip(g, -3, 3), np.ones(9) / 9, 'same') ** 2)
        if s.cabin_on: g = np.gradient(s.roof(z), z); s.rn = Curve.__new__(Curve); s.rn.X, s.rn.Y = z, np.sqrt(1 + np.convolve(np.clip(g, -6, 6), np.ones(9) / 9, 'same') ** 2)
    def setup(s): pass
    # --- поверхности
    def arch(s, y, z):
        """Расстояние до края ближайшей колёсной арки."""
        k = s.arch_flat; yy = np.maximum(y - s.R - k, 0) + np.minimum(y - s.R, 0); return np.minimum(np.hypot(z - s.zf, yy), np.hypot(z - s.zr, yy)) - s.Ra
    def wide(s, y, z):
        o = s.plan(z) + s.sect(y - s.ys(z))
        for f in s.side_feat: o = o + f(y, z)
        a = s.arch(y, z); o = o + s.flare[0] * G_(np.maximum(a, 0), s.flare[1]) if s.flare[0] else o
        return o
    def upper(s, x, z):
        q = np.minimum(np.abs(x) / np.maximum(s.plan(z), .2), 1.15); t = s.top(z) - s.crown(z) * q ** 2.2
        for f in s.top_feat: t = t + f(x, z)
        return t
    def lower(s, x, y, z):
        q = np.abs(x) / (s.W / 2); ds = (x - s.wide(y, z)); dt = (y - s.upper(x, z)) / s.tn(z)
        df = z - (s.nose(y) - s.bowF[0] * q ** s.bowF[1]); df = df / np.sqrt(1 + (s.bowF[0] * s.bowF[1] / (s.W / 2) * np.minimum(q, 1) ** (s.bowF[1] - 1)) ** 2)
        dr = (s.tail(y) + s.bowR[0] * q ** s.bowR[1]) - z; dr = dr / np.sqrt(1 + (s.bowR[0] * s.bowR[1] / (s.W / 2) * np.minimum(q, 1) ** (s.bowR[1] - 1)) ** 2)
        a = rmax(rmax(ds, df, s.rc), dr, s.rcr); a = rmax(a, dt, s.rs(z)); return rmax(a, s.bot(z) - y, s.rb)
    def cabx(s, y, z): return s.cab(z) - s.lean * np.maximum(y - s.belt, -.06) - s.barrel * np.maximum(y - s.belt, 0) ** 2
    def cabin(s, x, y, z):
        k = step(s.zmid - .35, s.zmid + .35, z); zz = z + (k * s.bowW - (1 - k) * s.bowB) * x * x; dy = (y - s.roof(zz) + s.roofcrown * x * x) / s.rn(zz); dx = (x - s.cabx(y, z)) / math.hypot(1, s.lean); r = s.rp + (s.rr - s.rp) / s.rn(zz) ** 2; d = rmax(dx, dy, r)
        if hasattr(s, 'hatch'): d = rmax(d, (s.hatch(y) + s.bowR[0] * (np.abs(x) / (s.W / 2)) ** s.bowR[1]) - z, s.rh)
        return np.maximum(np.maximum(d, s.belt - s.cabdeep - y), np.maximum(z - s.L / 2 + s.cabends[0], -s.L / 2 + s.cabends[1] - z))
    rh = .06; cabdeep = .22; cabends = (.45, .22)
    def skin(s, x, y, z):
        d = s.lower(x, y, z); return rmin(d, s.cabin(x, y, z), s.rj) if s.cabin_on else d
    def bounds(s): return (0., s.gc - .06, -s.L / 2 - .06), (s.W / 2 + .1, s.H + .06, s.L / 2 + .06)
    # --- зоны: (материал, поле ≤ 0 внутри)
    def u(s, x, z, k=1.): return x + k * np.maximum(s.L / 2 - z, 0)
    pil = .055; frit = .018; ws = (0, 0); rw = (0, 0); wslo = .012; trimw = .016; trimk = 'gloss'
    def shield(s, x, y, z, m=0.):
        """Лобовое стекло: нижний край, верхний край, стойки. m — отступ наружу."""
        lo, hi = s.ws; return rmaxs(.035, (x - (s.cabx(y, z) - s.pil - m)), y - (hi + m) + s.roofcrown * x * x, (lo - m) + s.wslo * x * x - y, (s.zmid + .1) - z)
    def back(s, x, y, z, m=0.):
        lo, hi = s.rw; return rmaxs(.035, (x - (s.cabx(y, z) - s.pil - .02 - m)), y - (hi + m) + s.roofcrown * x * x, (lo - m) - y, z - (s.zmid - .1))
    def dlo(s, y, z, m=0.):
        """Проём боковых окон между нижней и верхней кривой."""
        return rmax((s.wlo(z) - m - y), (y - s.wup(z) - m) / np.sqrt(1 + s.wslope(z) ** 2), max(.02 - m * .3, .008))
    def wslope(s, z): e = .02; return (s.wup(z + e) - s.wup(z - e)) / (2 * e)
    posts = ()      # стойки: (z внизу, z вверху, ширина)
    def post(s, y, z):
        d = np.full(np.shape(y), 9.)
        for a, b, w in s.posts: t = (y - s.wlo(a)) / max(s.wup(b) - s.wlo(a), .1); d = np.minimum(d, np.abs(z - (a + (b - a) * t)) - w / 2)
        return d
    def zones(s, x, y, z):
        """Список (материал, поле). Первая подходящая зона побеждает."""
        o = []
        if s.cabin_on:
            on = np.maximum(.28 - x, s.cabx(y, z) - .055 - x); w = rmaxs(.004, s.dlo(y, z), on); p = s.post(y, z); o += [('glass', rmax(w, .0 - p, .012)), ('gloss', w), (s.trimk, rmaxs(.004, s.dlo(y, z, s.trimw), on))]
            if s.ws[1]: o += [('glass', s.shield(x, y, z)), ('gloss', s.shield(x, y, z, s.frit))]
            if s.rw[1]: o += [('glass', s.back(x, y, z)), ('gloss', s.back(x, y, z, s.frit))]
        return o + s.extra(x, y, z) + [('plastic', y - s.skirt(z))]
    skirt = C((-9, 0), (9, 0)); archin = .13
    def extra(s, x, y, z): return []

def build(b, verbose=True):
    """Поверхность половины кузова: вершины, грани, материал каждой грани."""
    t0 = time.time(); f = b.skin; hole = lambda x, y, z: np.maximum(b.arch(y, z), b.W / 2 - b.tw - b.archin - x); v, t = surface(f, *b.bounds(), b.h); v, t = split(v, t, hole(*v.T)); k = hole(*v[t].mean(1).T) > 0; t = t[k]
    names = [n for n, _ in b.zones(*v[:2].T)]; lab = np.zeros(len(t), int); done = np.zeros(len(t), bool)
    for i in range(len(names)): phi = b.zones(*v.T)[i][1]; v, t = split(v, t, phi)
    v = project(f, v, n=2); v[np.abs(v[:, 0]) < 1e-4, 0] = 0; v, t, _ = weld(v, t, tol=1e-5); lab = np.zeros(len(t), int); done = np.zeros(len(t), bool); c = v[t].mean(1); Z = b.zones(*c.T)
    for n, p in Z: k = (p < 0) & ~done; lab[k] = M[n]; done |= k
    n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); a = np.linalg.norm(n, axis=1); ok = a > 1e-10; t, lab, n = t[ok], lab[ok], n[ok] / a[ok, None]; k = lab != M['cut']; t, lab, n = t[k], lab[k], n[k]; lab[(n[:, 1] < -.72) & (v[t].mean(1)[:, 1] < b.gc + .16)] = M['under']
    if verbose: print(type(b).__name__, 'сырая сетка', len(t), 'граней', round(time.time() - t0, 1), 'с')
    return v, t, lab
