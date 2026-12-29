"""Части, которые лепятся по месту: закраины арок, подкрылки, салон, щётки, спойлеры, накладки для надписей."""
from kit import *

class Acc:
    """Накопитель сетки: вершины, грани, материалы, нормали, затенение, признак «брать карту»."""
    def __init__(s): s.v, s.t, s.l, s.n, s.a, s.k = [], [], [], [], [], []; s.c = 0
    def add(s, v, t, lab, n, ao=1., skin=0.):
        v = np.asarray(v, float); m = len(v)
        if m == 0 or len(t) == 0: return s
        f = lambda q: np.broadcast_to(np.asarray(q, float), (m,)).copy(); s.v.append(v); s.t.append(np.asarray(t, int) + s.c); s.l.append(np.broadcast_to(np.asarray(M[lab] if isinstance(lab, str) else lab), (m,)).copy()); s.n.append(np.asarray(n, float)); s.a.append(f(ao)); s.k.append(f(skin)); s.c += m; return s
    def out(s): return None if not s.v else (np.vstack(s.v), np.vstack(s.t), np.concatenate(s.l), unit(np.vstack(s.n)), np.concatenate(s.a), np.concatenate(s.k))
    def grid(s, G, lab, hint, ao=1.):
        """Лоскут из сетки точек [m, n, 3]; hint — наружу."""
        G = np.asarray(G, float); m, n = G.shape[:2]; du = np.gradient(G, axis=0) if m > 1 else 0 * G; dv = np.gradient(G, axis=1) if n > 1 else 0 * G; N = np.cross(du, dv); h = np.asarray(hint(G) if callable(hint) else np.broadcast_to(hint, G.shape), float); sg = 1 if (N * h).sum() >= 0 else -1; i = np.arange(m * n).reshape(m, n); a, b, c, d = i[:-1, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(), i[1:, :-1].ravel(); T = np.vstack([np.stack([a, d, c], 1), np.stack([a, c, b], 1)])
        q = np.cross(G.reshape(-1, 3)[T[:, 1]] - G.reshape(-1, 3)[T[:, 0]], G.reshape(-1, 3)[T[:, 2]] - G.reshape(-1, 3)[T[:, 0]]); T = T[np.linalg.norm(q, axis=1) > 1e-10]; T = T if sg > 0 else T[:, ::-1]; N = N * sg; ln = np.linalg.norm(N, axis=2, keepdims=True); N = np.where(ln > 1e-9, N / np.maximum(ln, 1e-9), h); return s.add(G.reshape(-1, 3), T, lab, N.reshape(-1, 3), np.broadcast_to(ao, (m, n)).ravel() if np.ndim(ao) else ao)
    def box(s, c, h, lab, ao=1., r=0., turn=None):
        for ax in range(3):
            for sg in (1, -1):
                u, w = [(1, 2), (2, 0), (0, 1)][ax]; G = np.zeros((2, 2, 3))
                for i, a in enumerate((-1, 1)):
                    for j, b in enumerate((-1, 1)): p = np.zeros(3); p[ax] = sg * h[ax]; p[u] = a * h[u]; p[w] = b * h[w]; G[i, j] = p
                n = np.zeros(3); n[ax] = sg
                if turn is not None: R_ = turn; G = G @ R_.T; n = R_ @ n
                s.grid(G + np.asarray(c, float), lab, n, ao)
        return s
    def tube(s, P, r, lab, seg=6, ao=1.):
        P = np.asarray(P, float); T = unit(np.gradient(P, axis=0)); up = np.array([0, 1., 0]) if abs(T[0][1]) < .9 else np.array([1., 0, 0]); X = unit(np.cross(T, up)); Y = np.cross(X, T); a = np.linspace(0, 2 * math.pi, seg + 1); G = P[:, None] + r * (np.cos(a)[None, :, None] * X[:, None] + np.sin(a)[None, :, None] * Y[:, None]); return s.grid(G, lab, lambda g: g - P[:, None], ao)

def xsurf(b, y, z, f=None, x0=.02):
    """Полуширина кузова в точке (y, z): деление пополам снаружи внутрь."""
    f = f or b.skin; y, z = np.broadcast_arrays(np.asarray(y, float), np.asarray(z, float)); hi = np.full(y.shape, b.W / 2 + .12); lo = np.full(y.shape, x0)
    for _ in range(26): m = (hi + lo) / 2; k = f(m, y, z) < 0; lo = np.where(k, m, lo); hi = np.where(k, hi, m)
    return (lo + hi) / 2
def zsurf(b, x, y, sg): x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); a = np.full(x.shape, b.L / 2 + .1) * sg; c = np.zeros(x.shape)
def zface(b, x, y, sg=1):
    """Положение торца кузова на высоте y."""
    hi, lo = b.L / 2 + .12, b.L / 2 - .75
    for _ in range(26):
        m = (hi + lo) / 2
        if b.skin(np.array([x]), np.array([y]), np.array([m * sg]))[0] < 0: lo = m
        else: hi = m
    return sg * (hi + lo) / 2
def ysurf(b, x, z, y0=.3):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); hi = np.full(x.shape, b.H + .1); lo = np.full(x.shape, y0)
    for _ in range(26): m = (hi + lo) / 2; k = b.skin(x, m, z) < 0; lo = np.where(k, m, lo); hi = np.where(k, hi, m)
    return (lo + hi) / 2
def rims_of(v, t):
    """Граничные рёбра сетки, если склеить вершины по месту."""
    q = np.round(v * 2e4).astype(np.int64); _, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); T = inv.ravel()[t]; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); e = e[e[:, 0] != e[:, 1]]; s = set(map(tuple, e)); r = np.array([x for x in s if (x[1], x[0]) not in s], int).reshape(-1, 2); return v[i][r]

def wells(b, A, l, q):
    """Закраина арки, подкрылок и тёмная стенка за колесом."""
    E = rims_of(l[0], l[1]); m = E.mean(1); k = (np.abs(b.arch(m[:, 1], m[:, 2])) < .02) & (m[:, 0] > b.W * .22); E = E[k]; xi = b.W / 2 - b.tw - .13
    if len(E) == 0: return
    zc = np.where(np.abs(E.mean(1)[:, 2] - b.zf) < np.abs(E.mean(1)[:, 2] - b.zr), b.zf, b.zr); c = np.stack([0 * zc, 0 * zc + b.R, zc], 1)[:, None]; rad = E - c; rad[..., 0] = 0; ln = np.linalg.norm(rad, axis=2, keepdims=True); rad = rad / ln; d = .045 if q == 0 else .0; P = E.copy(); P[..., 0] = np.maximum(P[..., 0] - d, xi + .02); W_ = E.copy(); W_[..., 0] = xi; W_ = c + rad * (b.Ra + .012); W_[..., 0] = xi
    def quads(a0, a1, lab, n, ao0, ao1): N = len(a0); V = np.concatenate([a0[:, 0], a0[:, 1], a1[:, 1], a1[:, 0]]); i = np.arange(N); T = np.vstack([np.stack([i + N, i, i + 3 * N], 1), np.stack([i + N, i + 3 * N, i + 2 * N], 1)]); A.add(V, T, lab, np.concatenate([n[:, 0], n[:, 1], n[:, 1], n[:, 0]]), np.concatenate([np.full(2 * N, ao0), np.full(2 * N, ao1)]))
    if q == 0: quads(E, P, 'paint', -rad, .55, .16)
    quads(P, W_, 'under', -rad, .35, .1)
    for z in (b.zf, b.zr): a = np.linspace(0, 2 * math.pi, [25, 13, 9][q]); y = b.R + np.sin(a) * (b.Ra + .014); zz = z + np.cos(a) * (b.Ra + .014); G = np.stack([np.stack([np.full(len(a), xi), np.full(len(a), b.R), np.full(len(a), z)], 1), np.stack([np.full(len(a), xi), np.maximum(y, b.gc - .02), zz], 1)]); A.grid(G, 'under', (1, 0, 0), .25)

def cockpit(b, A, l, q):
    """Салон: пол, борта, обшивка потолка и стоек, панель приборов. Половина x ≥ 0."""
    c = getattr(b, 'cock', None)
    if not c: return
    z0, z1, yf = c['back'], c['fire'], b.gc + c.get('floor', .10); n = 9 if q == 0 else 5; Z = np.linspace(z0, z1, n); by = np.array([min(b.belt, float(ysurf(b, .02, z)) - .03) if not b.cabin_on else b.belt for z in Z]); w = np.array([min(float(xsurf(b, .60, z, b.lower)), float(b.wide(np.array(.6), np.array(z)))) for z in Z]) - .06; up = np.array([float(np.minimum(b.cabx(np.array(b.belt), np.array(z)) - .012, w[i] + .05)) for i, z in enumerate(Z)]) if b.cabin_on else w + .03
    if 'edge' in c: up = np.array([c['edge'](z) for z in Z]); by = np.array([float(ysurf(b, u_ + .012, z, .4)) for u_, z in zip(up, Z)]) - .012; w = np.minimum(w, up + .05)
    R_ = [np.stack([0 * Z, 0 * Z + yf, Z], 1), np.stack([w - .10, 0 * Z + yf, Z], 1), np.stack([w - .03, 0 * Z + yf + .08, Z], 1), np.stack([w - .05, by * .55 + yf * .45, Z], 1), np.stack([w - .02, by - .07, Z], 1), np.stack([up, by + .012, Z], 1)]
    A.grid(np.stack(R_[:3], 1), 'under', (0, 1, 0), .8); A.grid(np.stack(R_[2:5], 1), 'inside', lambda g: np.stack([0 * g[..., 0] - 1, 0 * g[..., 0] + .2, 0 * g[..., 0]], -1), np.array([.45, .75, .95])[None]); A.grid(np.stack(R_[4:6], 1), 'trim' if c.get('light') else 'inside', (-.6, 1, 0), 1.)
    for z, i, s_ in ((z1, -1, -1), (z0, 0, 1)): h = by[i] + (.02 if s_ < 0 else 0); A.grid([[[0, yf, z], [w[i], yf, z]], [[0, h, z], [up[i], h, z]]], 'inside', (0, 0, s_), .55)
    if c.get('shelf') is not None and b.cabin_on: zs = c['shelf']; A.grid([[[0, by[0], z0], [up[0], by[0], z0]], [[0, by[0] + .015, zs], [float(b.cabx(np.array(b.belt), np.array(zs))) - .01, by[0] + .015, zs]]], 'inside', (0, 1, 0), .8)
    if q == 0:   # подлокотник и тоннель
        a = c.get('arm', (z0 + .45 * (z1 - z0), z1 - .55)); y = by.mean() - .20
        for (p, r) in ([a] if np.ndim(a[0]) == 0 else a): zz = np.linspace(p, r, 5); ww = np.interp(zz, Z, w) - .055; G = np.array([[(ww[i] + .02, y - .05, zz[i]), (ww[i] - .055, y - .02, zz[i]), (ww[i] - .055, y + .012, zz[i]), (ww[i] + .02, y + .02, zz[i])] for i in range(5)]); A.grid(G, 'trim', lambda g: np.stack([0 * g[..., 0] - 1, 0 * g[..., 0] + .5, 0 * g[..., 0]], -1), 1.)
    if c.get('tunnel', True): h, t0, t1 = c.get('tunh', .24), c.get('tun0', z0 + .3), z1 - .25; A.grid([[(0, yf + h, t0), (0, yf + h + .02, t1)], [(.085, yf + h, t0), (.085, yf + h + .02, t1)], [(.105, yf + h - .03, t0), (.105, yf + h - .02, t1)], [(.12, yf, t0), (.12, yf, t1)]], 'inside', (.4, 1, 0), .9); A.grid([[(0, yf, t0), (.12, yf, t0)], [(0, yf + h, t0), (.085, yf + h, t0)]], 'inside', (0, 0, -1), .7)
    if q == 0 and b.cabin_on and b.ws[1]: zm = zroof(b, 0., b.ws[1] - .02) - .045; ym = float(ysurf(b, .02, zm)) - .092; A.box((.05, ym, zm), (.05, .026, .010), 'gloss'); A.box((.006, ym + .045, zm + .012), (.006, .024, .008), 'plastic')   # зеркало заднего вида
    if b.cabin_on and not c.get('open'):   # потолок и стойки изнутри
        v, t, lab, nr = l; cc = v[t].mean(1); x, y, z = cc.T; k = (lab[t[:, 0]] != M['glass']) & (y > b.belt + .02) & (b.cabin(x, y, z) < b.lower(x, y, z)); T = t[k][:, ::-1]; use = np.unique(T); m = np.full(len(v), -1); m[use] = np.arange(len(use)); nn = nr[use]; vv = v[use] - nn * .020; vv[:, 0] = np.where(v[use][:, 0] < 1e-3, 0, np.maximum(vv[:, 0], 0)); lb = np.where(nn[:, 1] > .75, M['trim'], M['inside']); A.add(vv, m[T], lb, -nn, .85)
    d = c.get('dash')
    if d:
        zt, zb, yt, h = d['z0'], d['z1'], d.get('y', b.belt) + d.get('up', 0.), d.get('h', .30); L_ = loop([(zt + .02, yt - .04, .02), (zb + .10, yt + .012, .05), (zb + .01, yt - .035, .04), (zb + .03, yt - .12, .03), (zb + .12, yt - h, .05), (zt, yt - h, .02)], .03); hw = d.get('w', .66)
        f = lambda x, y, z: rmax(psdf(L_, z + .10 * x * x * d.get('curve', 1.), y).reshape(np.shape(x)), np.abs(x) - hw, .02); Zs = lambda x, y, z: [('gloss', rmaxs(.004, x - .125, np.abs(y - yt + .075) - .042, z - zb - .10)), ('chrome', np.maximum(np.abs(np.abs(x - .40) - .0) - .055, np.maximum(np.abs(y - yt + .075) - .0035, z - zb - .1))), ('trim', np.maximum(y - yt + .125, -(y - yt + .165))), ('inside', 0 * x - 1)]
        for r in part(f, (0, yt - h - .03, zb - .12), (hw + .04, yt + .05, zt + .06), .0125, Zs, (420, 120), half=True, err=.02, nw=.25)[q:q + 1]: A.add(r[0], r[1], r[2], r[3], .9)

def lining(b, A, l, use_, d=.03, lab='trim', up='trim'):
    """Изнанка кузова: копия выбранных граней, сдвинутая внутрь."""
    v, t, lb, n = l[:4]; c = v[t].mean(1); k = use_(c, lb[t[:, 0]]); T = t[k][:, ::-1]
    if not len(T): return
    i = np.unique(T); m = np.full(len(v), -1); m[i] = np.arange(len(i)); vv = v[i] - n[i] * d; vv[:, 0] = np.where(v[i][:, 0] < 1e-3, 0, np.maximum(vv[:, 0], 0)); A.add(vv, m[T], np.where(n[i][:, 1] > .7, M[up], M[lab]), -n[i], .9)

def wipers(b, A):
    if not b.cabin_on or not b.ws[1]: return
    lo = b.ws[0]
    for (x0, x1) in getattr(b, 'wip', ((.06, .56),)):
        x = np.linspace(x0, x1, 7); y = lo + .012 + .035 * ((x - x0) / (x1 - x0)) ** 1.5 + b.wslo * x * x; z = np.array([zroof(b, a, c) for a, c in zip(x, y)]); P = np.stack([x, y, z], 1) + [0, .006, .010]; A.tube(P, .0065, 'plastic', 4); A.tube(np.array([[x1 - .03, lo - .035, z[-1] + .05], [(x0 + x1) / 2 + .05, y[3] + .012, z[3] + .012]]), .007, 'plastic', 4)
def zroof(b, x, y):
    """Точка лобового стекла на высоте y."""
    lo, hi = b.zmid, b.L / 2 - .1
    for _ in range(26):
        m = (lo + hi) / 2
        if b.cabin(np.array([x]), np.array([y]), np.array([m]))[0] < 0: lo = m
        else: hi = m
    return (lo + hi) / 2

def spoilers(b):
    """Губа, крыло, гоночное крыло. sp = (z задней кромки, высота, полуширина, вид)."""
    z0, y0, hw = b.sp[:3]; roof = len(b.sp) > 3 and b.sp[3] == 'roof'; bow = lambda x: b.bowR[0] * (np.abs(x) / (b.W / 2)) ** b.bowR[1]; o = {}
    lip = loop([(.02, -.05, .01), (.21, .0, .03), (.10, .020, .06), (-.020, .058, .008), (-.030, .046, .008), (.0, -.05, .01)], .01)
    f1 = lambda x, y, z: rmax(psdf(lip, z - z0 - bow(x), y - y0 + .02 * (x / hw) ** 2).reshape(np.shape(x)), x - hw, .02)
    def foil(x, y, z, zc, yc, ch, th, a): u, v = rot(y, z, a, yc, zc); v = v - ch / 2 * 0; t = np.clip(v / ch + .5, 0, 1); T_ = th * (2.6 * np.sqrt(np.maximum(t, 1e-4)) * (1 - t) + .22) * .62; return np.maximum(np.abs(u + .022 * np.sin(math.pi * t)) - T_, np.abs(v) - ch / 2) * .9
    r2 = (.10 if roof else .155); r3 = (.17 if roof else .30); w2, w3 = hw * .97, min(hw * 1.06, b.W / 2 - .03)
    def f2(x, y, z): d = rmax(foil(x, y, z, z0 + .06 + bow(x) * .8, y0 + r2 + .006 - .03 * step(w2 * .75, w2, x), .20, .017, .13), x - w2, .012); s_ = rmaxs(.004, np.abs(x - w2 * .66) - .011, np.abs(z - z0 - .075 - bow(x) * .8 - .06 * (y0 + r2 - y)) - .055, y - y0 - r2, y0 - .05 - y); return rmin(d, s_, .006)
    def f3(x, y, z): d = rmax(foil(x, y, z, z0 + .05, y0 + r3 + .02 * np.cos(np.clip(x / w3, 0, 1) * 3.14159), .27, .017, .16), x - w3, .004); s_ = rmaxs(.004, np.abs(x - w3 * .52) - .009, np.abs(z - z0 - .10 - .25 * (y0 + r3 - y)) - .05, y - y0 - r3 + .01, y0 - .05 - y); e = rmaxs(.012, np.abs(x - w3) - .007, np.abs(z - z0 - .045) - .165, np.abs(y - y0 - r3 + .02) - .085); return np.minimum(np.minimum(d, s_), e)
    m = lambda n: lambda x, y, z: [(n, 0 * x - 1)]; box_ = lambda h: ((0, y0 - .08, z0 - .16), (hw * 1.1 + .05, y0 + h + .12, z0 + .42)); o['spoiler1'] = part(f1, *box_(.08), .0085, m('paint'), (380, 120, 50), half=True, err=.02, nw=.3); o['spoiler2'] = part(f2, *box_(r2), .0085, lambda x, y, z: [('gloss', y - y0 - r2 + .03), ('paint', 0 * x - 1)], (520, 160, 60), half=True, err=.02, nw=.25); o['spoiler3'] = part(f3, *box_(r3), .0085, lambda x, y, z: [('paint', w3 - .03 - x), ('gloss', 0 * x - 1)], (620, 200, 70), half=True, err=.02, nw=.25)
    return o

def decal(b, z0, z1, y0, y1, off=.004, n=(9, 4)):
    """Накладка для надписи на борту, повторяет изгиб двери."""
    z, y = np.meshgrid(np.linspace(z0, z1, n[0]), np.linspace(y0, y1, n[1])); x = xsurf(b, y, z, b.lower) + off; return Acc().grid(np.stack([x, y, z], -1), 'decal', (1, 0, 0)).out()

def furnish(b, lods):
    """Собирает половины, цельные детали и сведения для игры."""
    half, info = [], {}
    for q, l in enumerate(lods):
        A = Acc().add(l[0], l[1], l[2], l[3], 1., 1.); b.wells(A, l, q)
        if q < 2: cockpit(b, A, l, q)
        if q == 0: wipers(b, A)
        b.more(A, q); b.inner(A, l, q); half.append(A.out())
    P = {}
    if getattr(b, 'sp', None): P.update(spoilers(b))
    if getattr(b, 'dec', None): P['decal'] = [decal(b, *b.dec), decal(b, *b.dec, n=(5, 2)), decal(b, *b.dec, n=(3, 2), off=.008)]
    z = lambda x, y, s_: round(zface(b, x, y, s_), 4); I = info; I['kit'] = [[n, *[round(float(c), 4) for c in r]] for n, *r in b.kit()]; pf, pr = getattr(b, 'plates', (.33, .6)); tilt = lambda y, s_: round(math.atan2(zface(b, 0, y + .04, s_) - zface(b, 0, y - .04, s_), .08), 4)
    I['plates'] = [[y, round(zface(b, .18, y, s_) + s_ * (getattr(b, 'plateoff', (.012, .012))[0 if s_ > 0 else 1]), 4), tilt(y, s_), s_] if y else None for y, s_ in ((pf, 1), (pr, -1))]; I['lampF'] = [[s_ * x, y, z(x, y, 1)] for x, y in b.lF for s_ in ((-1, 1) if x else (1,))]; I['lampR'] = [[s_ * x, y, z(x, y, -1)] for x, y in b.lR for s_ in ((-1, 1) if x else (1,))]; I['roof'] = [0, round(float(ysurf(b, 0., b.rz)), 4), b.rz]; I['seat'] = [abs(b.driver[0]), *b.driver[1:]]; I['floor'] = round(b.gc + getattr(b, 'cock', {}).get('floor', .10), 3); I['exhaust'] = [[x, y, z(abs(x), max(y, b.gc + .14), -1) - .02] for x, y, _ in b.exh]
    b.fix(I); return half, P, info

# ---------- значения по умолчанию ----------
def _more(s, A, q): pass
def _inner(s, A, l, q): pass
def _fix(s, I): pass
def _kit(s):
    """Детали из общего набора: имя, сдвиг, масштаб, наклон, отражать ли."""
    o = []; c = getattr(s, 'cock', None); x, y, z = abs(s.driver[0]), *s.driver[1:]
    if c:
        o += [(c.get('seat', 'seat'), x, y, z, 1, 1, 1, 0, 1), ('steer', x, s.wheelpos[0], s.wheelpos[1], 1, 1, 1, 0, 0), ('binnacle', x, s.wheelpos[0] + .045, s.wheelpos[1] + .20, 1, 1, 1, 0, 0)]
        if c.get('bench'): o.append(('bench', 0, c['bench'][1], c['bench'][0], c['bench'][2] if len(c['bench']) > 2 else 1, 1, 1, 0, 0))
    if s.mir: n, my, mz = s.mir[:3]; k = s.mir[3] if len(s.mir) > 3 else 1; o.append((n, float(xsurf(s, my, mz)) - .012, my, mz, k, k, k, 0, 1))
    for hy, hz in s.han: o.append((s.hank, float(xsurf(s, hy, hz)) - .002, hy, hz, 1, 1, 1, 0, 1))
    for ex, ey, r in s.exh: o.append(('tip', ex, ey, zface(s, abs(ex), max(ey, s.gc + .14), -1) + .112, r, r, .075, 0, 0))
    return o
Body.wells = wells; Body.more = _more; Body.inner = _inner; Body.fix = _fix; Body.kit = _kit; Body.mir = None; Body.han = (); Body.hank = 'handle'; Body.exh = (); Body.lF = ((.7, .7),); Body.lR = ((.7, .8),); Body.rz = -.2; Body.driver = (-.37, .50, -.05); Body.wheelpos = (.80, .42)
