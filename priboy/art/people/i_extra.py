"""Этап И. Обувь, головные уборы, аксессуары, юбка. Всё строится сетками по меркам мужского тела и переносится на женское."""
import kit; kit.clear()
from paint import *
t0 = time.time(); v = M.v; body = np.load(WORK + '/body.npz'); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9); lerp = lambda a, b, t: a + (b - a) * t
_hf = [f for f in FACES if M.w[list(f)][:, [BI['armL'], BI['armR'], BI['foreL'], BI['foreR']]].sum(1).max() < 0.6]
SEX, geo = 'm', 'tee'; BODY = {k: bvhtree.BVHTree.FromPolygons([tuple(p) for p in b.v], _hf) for k, b in (('m', M), ('f', W))}; FULL = {k: bvhtree.BVHTree.FromPolygons([tuple(p) for p in b.v], FACES) for k, b in (('m', M), ('f', W))}; GEOS = ('tee', 'shirt', 'hoodie', 'jacket', 'suit', 'puffer')
_cl = {g: dict(np.load(WORK + f'/c_{g}.npz')) for g in GEOS}; CL = {(k, g): bvhtree.BVHTree.FromPolygons([tuple(p) for p in d[a]], [tuple(int(i) for i in f) for f in d['idx0']]) for g, d in _cl.items() for k, a in (('m', 'v0'), ('f', 'f0'))}
def near(p): c, n, i, d = BODY[SEX].find_nearest(Vector(p)); return np.array(c), np.array(n)
def out_ray(c, d, r=0.45): h = BODY[SEX].ray_cast(Vector(np.asarray(c) + np.asarray(d) * r), Vector(-np.asarray(d))); return np.array(h[0]) if h[0] is not None else np.asarray(c)
def lift(p, n, r=0.16):
    """Насколько ткань текущей вещи выше тела в точке p."""
    h = CL[SEX, geo].ray_cast(Vector(np.asarray(p) + np.asarray(n) * r), Vector(-np.asarray(n)), r + 0.004); return max(0.0, r - h[3]) if h[0] is not None else 0.0
def face_y(xs, zs, sg):
    """Крайняя по y точка ткани спереди (sg=-1) или сзади (sg=1) в прямоугольнике."""
    q = [CL[SEX, geo].ray_cast(Vector((x, sg * 0.5, z * KZ())), Vector((0, -sg, 0)), 0.6)[0] for x in xs for z in zs]; q = [a[1] * sg for a in q if a is not None]; return sg * max(q)
KZ = lambda: 1.0 if SEX == 'm' else 0.9435
pose = lambda p: np.asarray(p, float) if SEX == 'm' else to_female(np.atleast_2d(np.asarray(p, float)), 0, push=False).reshape(np.shape(p))
def affine(sel):
    """Аффинный перенос жёсткой вещи с мужского тела на женское."""
    A = np.c_[v[sel], np.ones(sel.sum())]; X = np.linalg.lstsq(A, W.v[sel], rcond=None)[0]; return lambda p: np.c_[p, np.ones(len(p))] @ X
noarm = M.w[:, [BI['armL'], BI['armR']]].sum(1) < 0.3
HEAD_F = affine((v[:, 2] > 1.655) & noarm); FOOT_F = {s: affine((v[:, 2] < 0.12) & (v[:, 0] * s > 0)) for s in (1, -1)}; CHEST_F = affine((v[:, 2] > 1.10) & (v[:, 2] < 1.48) & noarm); HIP_F = affine((v[:, 2] > 0.86) & (v[:, 2] < 1.06) & noarm)
W1 = lambda **k: (lambda p: np.stack([np.broadcast_to(k.get(n, 0.0), (len(p),)) for n in BONES[:17]], 1).astype(float))
class Item:
    def __init__(s, q, fem, wt): s.q, s.fem, s.wt = q, fem, wt; s.a = {k: [] for k in ('v', 'f', 'n', 'nf', 'w', 'uv', 'ao', 'idx')}; s.k = 0
    def res(s, *r): return r[s.q]
    def grid(s, P, UV, closed=False, ao=1.0, out=None, fem=None, wt=None, flip=None, cap=False):
        """P (K, M, 3): K вокруг, M вдоль. out — точка внутри вещи: грани смотрят от неё."""
        P = np.asarray(P, float); K, m = P.shape[:2]; UV = np.asarray(UV, float); C = P.reshape(-1, 3); F_ = [[a, b, c] for k in range(K if closed else K - 1) for j in range(m - 1) for a, b, c in ((k * m + j, ((k + 1) % K) * m + j, ((k + 1) % K) * m + j + 1), (k * m + j, ((k + 1) % K) * m + j + 1, k * m + j + 1))]; F_ = np.array(F_)
        if closed and UV.shape[0] == K + 1:  # шов развёртки: последний ряд повторяет первый
            C = np.vstack([C, P[0]]); F_ = np.array([[a, b, c] for k in range(K) for j in range(m - 1) for a, b, c in ((k * m + j, (k + 1) * m + j, (k + 1) * m + j + 1), (k * m + j, (k + 1) * m + j + 1, k * m + j + 1))])
        uv = UV.reshape(-1, 2); q = C[F_]; ar = np.linalg.norm(np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]), axis=1); F_ = F_[ar > 1e-10]; q = C[F_]
        if out is not None: fn = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); sg = (fn * (q.mean(1) - np.asarray(out))).sum(); F_ = F_ if (sg > 0) != bool(flip) else F_[:, ::-1]
        elif flip: F_ = F_[:, ::-1]
        fm = (fem or s.fem)(C); u_, iv = np.unique(np.round(C, 5), axis=0, return_inverse=True); iv = iv.ravel(); nn = [vnormals(X, iv[F_])[iv] for X in (u_, (lambda z: (z.__setitem__(iv, fm), z)[1])(np.zeros_like(u_)))]
        for k, x in dict(v=C, f=fm, n=nn[0], nf=nn[1], w=(wt or s.wt)(C), uv=uv, ao=np.broadcast_to(ao if np.isscalar(ao) else np.asarray(ao).ravel()[:len(C)] if np.asarray(ao).size >= len(C) else np.r_[np.asarray(ao).ravel(), np.asarray(ao).reshape(K, m)[0]], (len(C),)).copy(), idx=F_ + s.k).items(): s.a[k].append(x)
        s.k += len(C)
    def tube(s, P, r, uv, sides=6, closed=False, up=None, ao=1.0, flat=1.0):
        """Трубка вдоль ломаной; r — радиус или список; uv — прямоугольник плитки."""
        P = np.asarray(P, float); n = len(P); T = unit((np.roll(P, -1, 0) - np.roll(P, 1, 0)) if closed else np.gradient(P, axis=0)); u0 = np.array(up if up is not None else [0, 0, 1.0]); A = unit(np.cross(T, u0) + 1e-9); B_ = np.cross(A, T); r = np.broadcast_to(r, (n,)); a = np.linspace(0, 2 * np.pi, sides + 1); G_ = np.array([[P[i] + (A[i] * math.cos(x) + B_[i] * math.sin(x) * flat) * r[i] for x in a] for i in range(n)]); x, y, w, h = uv; U = np.array([[[x + w * (i / max(n - 1, 1)), y + h * (0.5 - 0.5 * math.cos(q))] for q in a] for i in range(n)])
        if closed: G_ = np.concatenate([G_, G_[:1]]); U = np.concatenate([U, U[-1:]])
        c = np.repeat(P if not closed else np.vstack([P, P[:1]]), sides + 1, 0); K, m = G_.shape[:2]; C = G_.reshape(-1, 3); F_ = np.array([[a_, b, d] for k in range(K - 1) for j in range(m - 1) for a_, b, d in ((k * m + j, (k + 1) * m + j, (k + 1) * m + j + 1), (k * m + j, (k + 1) * m + j + 1, k * m + j + 1))]); q = C[F_]; sg = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * (C - c)[F_].mean(1)).sum(); s.raw(C, F_ if sg > 0 else F_[:, ::-1], unit(C - c), U.reshape(-1, 2), ao)
    def raw(s, C, F_, N_, UV, ao=1.0, fem=None, wt=None):
        fm = (fem or s.fem)(C)
        for k, x in dict(v=C, f=fm, n=N_, nf=N_, w=(wt or s.wt)(C), uv=UV, ao=np.broadcast_to(ao, (len(C),)).copy(), idx=F_ + s.k).items(): s.a[k].append(x)
        s.k += len(C)
    def done(s): return {k: np.concatenate(x) for k, x in s.a.items()}
box = lambda n, e=0.35: np.linspace(0, 1, n)
def superbox(s, c, h, K, m, uv, e=0.45, out=None, **kw):
    """Скруглённая коробка: c — центр, h — полуразмеры. Развёртка: вокруг × по высоте."""
    f = lambda x: np.sign(x) * np.abs(x) ** e; a = np.linspace(-np.pi, np.pi, K + 1); b = np.linspace(-np.pi / 2, np.pi / 2, m); P = np.array([[np.array(c) + np.array(h) * [f(math.sin(q)) * f(math.cos(p)), -f(math.cos(q)) * f(math.cos(p)), f(math.sin(p))] for p in b] for q in a]); x, y, w, hh = uv; U = np.array([[[x + w * (q / np.pi * 0.5 + 0.5), y + hh * (0.5 - 0.5 * f(math.sin(p)))] for p in b] for q in a]); s.grid(P, U, out=c, **kw)

# ================= обувь =================
m0 = np.array([0.241, -0.048]); AX = np.array([0.355, -0.935]); BX = np.array([0.935, 0.355]); T0, T1 = -0.178, 0.104
OI = ([0, .03, .08, .2, .35, .5, .65, .78, .88, .95, .985, 1], [0, .021, .031, .036, .035, .040, .048, .050, .045, .032, .018, 0]); OO = ([0, .03, .08, .2, .35, .5, .65, .78, .88, .95, .985, 1], [0, .021, .032, .037, .041, .047, .051, .047, .037, .023, .012, 0])
def outline(K, wide=1.0, t0=T0, t1=T1):
    """Контур подошвы: ψ=0 — носок, ψ>0 — наружная сторона."""
    out = []
    for psi in np.linspace(-np.pi, np.pi, K + 1): s_ = 0.5 + 0.5 * math.cos(psi); s_ = 0.5 + 0.5 * np.sign(s_ - 0.5) * abs(2 * s_ - 1) ** 0.92; sd = 1 if psi > 0 else -1; w = np.interp(s_, *(OO if sd > 0 else OI)) * wide; p = m0 + AX * lerp(t0, t1, s_) + BX * sd * w; out.append([p[0], p[1]])
    return np.array(out)
def shoe(q, kind):
    s = Item(q, None, None); K = s.res(28, 16, 8); m = s.res(10, 6, 4); spec = dict(sneakers=dict(sole=0.026, col=0.100, back=0.098, front=0.112, dip=0.018, wide=1.05, t0=-0.184, t1=0.110, r=(0.040, 0.054)), boots=dict(sole=0.026, col=0.158, back=0.158, front=0.160, dip=0.004, wide=1.04, t0=-0.184, t1=0.110, r=(0.041, 0.050)), oxford=dict(sole=0.014, col=0.082, back=0.090, front=0.094, dip=0.012, wide=0.97, t0=-0.182, t1=0.122, r=(0.037, 0.053)))[kind]
    Os = outline(K, spec['wide'], spec['t0'], spec['t1']); an = np.array([0.183, 0.063]); tall = kind == 'boots'; psi = np.linspace(-np.pi, np.pi, K + 1)
    for sd in (1, -1):
        mir = np.array([sd, 1, 1]); P, U, A = [], [], []
        for k, a in enumerate(psi):
            toe = float(smoothstep(1.75, 0.35, abs(a))); heel = float(smoothstep(2.3, 3.0, abs(a))); cr = spec['r']; c0 = an - AX * 0.004; C = c0 + AX * cr[1] * math.cos(a) + BX * cr[0] * math.sin(a); s_ = 0.5 + 0.5 * math.cos(a); zt = spec['sole'] + 0.008 * float(smoothstep(0.76, 1.0, s_)); zc = spec['col'] + (spec['front'] - spec['col']) * float(smoothstep(0.9, 0.2, abs(a))) + (spec['back'] - spec['col']) * heel - spec['dip'] * math.exp(-((abs(a) - 1.75) / 0.55) ** 2)
            tv = np.array([[0, 0], [.012, .15], [.05, .27], [.13, .34], [.36, .42], [.60, .54], [.80, .74], [1, 1]]) if not tall else np.array([[0, 0], [.012, .12], [.05, .20], [.13, .25], [.38, .31], [.66, .42], [.90, .60], [1, .80], [1.0, 1]]); sv = np.array([[0, 0], [-.10, .22], [.0, .45], [.22, .66], [.62, .84], [1, 1]]) if not tall else np.array([[0, 0], [-.10, .13], [.02, .27], [.35, .42], [.85, .56], [1.0, .76], [1, 1]]); f = lambda T_: (lambda d: np.stack([np.interp(np.linspace(0, d[-1], m), d, T_[:, i]) for i in (0, 1)], 1))(np.r_[0, np.cumsum(np.linalg.norm(np.diff(T_ * [1.6 if T_ is tv else 0.35, 1], axis=0), axis=1))]); pr = f(tv) * toe + f(sv) * (1 - toe); O = Os[k]; wO, wC = float((O - an) @ BX), float((C - an) @ BX); sg = np.sign(wC) if abs(wC) > 1e-6 else 1.0; O2 = O + BX * (sg * max(sg * wO, abs(wC) * 1.10 + 0.002 * math.sin(a) ** 2) - wO) * float(smoothstep(0.35, 0.75, abs(math.sin(a))))  # над подошвой свод не уже щиколотки
            for j in range(m): h, z = pr[j]; Oj = O + (O2 - O) * float(smoothstep(0.0, 0.22, z)); xy = Oj + (C - Oj) * h; P.append([xy[0], xy[1], zt + (zc - zt) * z]); U.append([4 + 248 * (0.5 + 0.5 * a / np.pi * sd), 4 + 150 * (1 - j / (m - 1))]); A.append(0.72 + 0.28 * min(1, j / (m - 1) * 3 + 0.2))
        P = np.array(P).reshape(K + 1, m, 3); U = np.array(U).reshape(K + 1, m, 2); fem = lambda p, sd=sd: FOOT_F[sd](p); cen = np.array([m0[0] - 0.02, 0.0, 0.04]) * mir; hi = lambda p, sd=sd: W1(**{('footL' if sd > 0 else 'footR'): 1 - 0.75 * smoothstep(0.085, 0.150, p[:, 2]), ('shinL' if sd > 0 else 'shinR'): 0.75 * smoothstep(0.085, 0.150, p[:, 2])})(p)
        s.grid(P * mir, U, ao=np.array(A), out=cen, fem=fem, wt=hi)
        c3 = np.array([an[0], an[1], 0]); inn = P[:, -1:] * 1; inn2 = (P[:, -1] - c3) * [0.86, 0.86, 1] + c3 - [0, 0, 0.004]; zz = P[:, -1, 2] - (0.018 if kind == 'oxford' else 0.034); inn3 = np.array([[np.interp(zz[k], P[k, :, 2], P[k, :, 0]), np.interp(zz[k], P[k, :, 2], P[k, :, 1]), zz[k]] for k in range(K + 1)]); inn3 = np.where(np.linalg.norm(inn3[:, :2] - c3[:2], axis=1, keepdims=True) < np.linalg.norm(P[:, -1, :2] - c3[:2], axis=1, keepdims=True), inn3, np.c_[P[:, -1, :2], zz]); inn3 = (inn3 - c3 * [1, 1, 0]) * [0.80, 0.80, 1] + c3 * [1, 1, 0]; I_ = np.stack([P[:, -1], inn2, inn3], 1); s.grid(I_ * mir, np.stack([U[:, -1] + [0, -0.5], U[:, -1] * [1, 0] + [0, 160], U[:, -1] * [1, 0] + [0, 163]], 1), ao=np.tile([0.8, 0.45, 0.12], K + 1), out=cen, flip=True, fem=fem, wt=hi)
        # подошва: борт и низ
        sr = np.array([0.008 * float(smoothstep(0.76, 1.0, 0.5 + 0.5 * math.cos(a))) for a in psi]); fl = 0.0035 if kind != 'oxford' else 0.0045; ctr = np.r_[m0 + AX * -0.03, 0.02]; nrm_ = unit(np.gradient(Os, axis=0))[:, ::-1] * [1, -1]; nrm_ *= np.sign((nrm_ * (Os - ctr[:2])).sum(1))[:, None]; row = lambda e, z: np.c_[Os + nrm_ * e, z + sr]; heelb = np.array([1.0 if kind == 'sneakers' else float(smoothstep(-0.30, -0.36, math.cos(a))) for a in psi]); zb = np.zeros(K + 1) if kind == 'sneakers' else 0.0; B0 = row(fl, np.full(K + 1, 0.0)); lift = (1 - heelb) * (0.007 if kind != 'sneakers' else 0.0) * np.array([float(smoothstep(0.62, 0.45, 0.5 + 0.5 * math.cos(a))) for a in psi]); B0[:, 2] += lift; top_ = row(fl * 0.8, np.full(K + 1, spec['sole'])); Sd = np.stack([row(-0.004, np.full(K + 1, spec['sole'] + 0.0015)), top_, B0], 1); u_ = U[:, 0, 0]; s.grid(Sd * mir, np.stack([np.c_[u_, np.full(K + 1, 170.0)], np.c_[u_, np.full(K + 1, 173.0)], np.c_[u_, np.full(K + 1, 205.0)]], 1), ao=np.tile([0.75, 1.0, 0.62], K + 1), out=ctr * mir, fem=fem, wt=hi)
        if q < 2: bt = np.stack([B0, np.broadcast_to(np.r_[m0 + AX * -0.035, 0.004], B0.shape)], 1); s.grid(bt * mir, np.stack([np.c_[u_, np.full(K + 1, 212.0)], np.c_[u_, np.full(K + 1, 250.0)]], 1), ao=0.45, out=np.r_[m0, 0.5] * mir, fem=fem, wt=hi)
        if q == 0:  # язычок и шнурки объёмом
            lace = {'sneakers': (0.40, 0.90, 5), 'boots': (0.44, 0.96, 6), 'oxford': (0.60, 0.88, 3)}[kind]; at = lambda a, t: (lambda x, y: (P[int(x)] * (1 - x % 1) + P[min(int(x) + 1, K)] * (x % 1))[int(y)] * (1 - y % 1) + (P[int(x)] * (1 - x % 1) + P[min(int(x) + 1, K)] * (x % 1))[min(int(y) + 1, m - 1)] * (y % 1))((a / np.pi * 0.5 + 0.5) * K, t * (m - 1)); mid = np.r_[m0 + AX * -0.05, 0.0]
            for i in range(lace[2]):
                t = lerp(lace[0], lace[1], i / (lace[2] - 1)); wd = 0.30 + 0.32 * t; L_ = np.array([at(x, min(t + (0.035 if i % 2 else 0.02) * abs(x) / wd, 1)) for x in np.linspace(-wd, wd, 7)]); L_ = L_ + unit(L_ - mid) * 0.0028 * (1 - np.linspace(-1, 1, 7) ** 4)[:, None]; s2 = s.fem, s.wt; s.fem, s.wt = fem, hi; s.tube(L_ * mir, 0.0026, (226, 226, 24, 8), sides=4, flat=0.8); s.fem, s.wt = s2
    return s.done()

# ================= головные уборы =================
YC = -0.056; HW = W1(head=1.0)
def ring(P, a): return a
def dome(s, base, rx, ry, top, prof, K, uvr, yc=YC, mod=None, ao=(0.8, 1.0), out=(0, YC, 1.70), sub=None):
    """Купол: prof — (доля радиуса, доля высоты) от края к макушке; base(a) — высота края; a=0 — лоб."""
    pr = np.array(prof, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))]; m = sub or s.res(len(prof) + 3, len(prof), 4); t = np.linspace(0, 1, m) if s.q < 2 else np.linspace(0, 1, m); R_ = np.interp(t * d[-1], d, pr[:, 0]); Hh_ = np.interp(t * d[-1], d, pr[:, 1]); x, y, w, h = uvr; P, U, A = [], [], []
    for a in np.linspace(-np.pi, np.pi, K + 1):
        b = base(a)
        for j in range(m): p = np.array([rx * R_[j] * math.sin(a), yc - ry * R_[j] * math.cos(a), b + (top - b) * Hh_[j]]); p = mod(p, a, t[j]) if mod else p; P.append(p); U.append([x + w * (0.5 + 0.5 * a / np.pi), y + h * (1 - t[j])]); A.append(lerp(ao[0], ao[1], min(1, t[j] * 3)))
    s.grid(np.array(P).reshape(K + 1, m, 3), np.array(U).reshape(K + 1, m, 2), ao=np.array(A), out=out)
def lining(s, base, rx, ry, K, uvp, yc=YC, depth=0.022):  # изнанка по краю
    a = np.linspace(-np.pi, np.pi, K + 1); P = np.array([[[rx * k * math.sin(q), yc - ry * k * math.cos(q), base(q) + dz] for k, dz in ((1.0, 0.0), (0.90, 0.001), (0.88, depth))] for q in a]); s.grid(P, np.tile(np.array(uvp, float), (K + 1, 3, 1)), ao=np.tile([0.7, 0.4, 0.1], K + 1), out=(0, yc, 1.70), flip=True)
def visor(s, base, rx, ry, span, L, uvr, yc=YC, droop=0.012, bend=0.020, th=0.0030, K=None, ang=0.0, under=0.4, z0=0.002):
    K = K or s.res(14, 8, 5); m = s.res(6, 4, 3); x, y, w, h = uvr; G_, U = [], []
    for u in np.linspace(-1, 1, K):
        a = u * span; e = max(0.0, 1 - abs(u) ** 2.6) ** 0.62; b = np.array([rx * math.sin(a), yc - ry * math.cos(a), base(a) + z0]); d = np.array([math.sin(a) * 0.55, -1.0, 0]); d /= np.linalg.norm(d); R_ = []
        for t in np.linspace(0, 1, m): l = L * e * t; R_.append(b + d * l * math.cos(ang) + np.array([0, 0, -droop * t * e - bend * u * u * t * 0.6 - math.sin(ang) * l])); U.append([x + w * (0.5 + 0.5 * u), y + h * t])
        G_.append(R_)
    G_ = np.array(G_); U = np.array(U).reshape(K, m, 2); s.grid(G_, U, out=(0, yc, 1.55), ao=np.tile(np.linspace(0.75, 1, m), K)); lo = G_ - [0, 0, th]; s.grid(lo, U, out=(0, yc, 1.95), ao=under); s.grid(np.stack([G_[:, -1], lo[:, -1]], 1), np.stack([U[:, -1], U[:, -1]], 1), out=(0, yc, 1.7), ao=0.85)
tilt = lambda f, b: (lambda a: (f + b) / 2 + (f - b) / 2 * math.cos(a))
def cap(q):
    s = Item(q, HEAD_F, HW); K = s.res(30, 18, 9); b = tilt(1.737, 1.700); dome(s, b, 0.0975, 0.1130, 1.829, [(1, 0), (1.005, .20), (.99, .42), (.94, .64), (.81, .83), (.56, .95), (.28, .995), (0, 1)], K, (0, 0, 256, 80), mod=lambda p, a, t: p + np.array([0, -0.006 * math.exp(-(a / 0.6) ** 2) * math.sin(t * math.pi), 0])); lining(s, b, 0.0975, 0.1130, K, (8, 124)); visor(s, b, 0.0965, 0.1125, 1.02, 0.074, (0, 84, 200, 36), droop=0.010, bend=0.024)
    if q < 2: c = np.array([0, YC, 1.8295]); dome(s, lambda a: 1.8285, 0.0062, 0.0062, 1.8330, [(1, 0), (.8, .7), (0, 1)], 8, (222, 100, 20, 16), sub=3)
    return s.done()
def beanie(q):
    s = Item(q, HEAD_F, HW); K = s.res(30, 18, 9); b = tilt(1.728, 1.692); md = lambda p, a, t: p + np.array([0, 0.014 * t * t, 0]) + unit(np.array([math.sin(a), -math.cos(a), 0])) * 0.0016 * math.sin(a * 15) * (1 - t) * (q == 0); dome(s, lambda a: b(a) + 0.020, 0.0985, 0.1140, 1.846, [(1, 0), (1.03, .18), (1.02, .40), (.95, .64), (.80, .83), (.54, .95), (.26, 1.0), (0, 1.0)], K, (0, 0, 256, 78), mod=md); a = np.linspace(-np.pi, np.pi, K + 1); pr = [(0.96, -0.001), (1.045, 0.002), (1.065, 0.020), (1.055, 0.042), (1.0, 0.047)]; P = np.array([[[0.0985 * r * math.sin(x), YC - 0.114 * r * math.cos(x), b(x) + z] for r, z in pr] for x in a]); s.grid(P, np.array([[[256 * (0.5 + 0.5 * x / np.pi), 126 - 42 * j / 4] for j in range(5)] for x in a]), out=(0, YC, 1.72), ao=np.tile([0.4, 0.8, 1, 1, 0.7], K + 1)); lining(s, b, 0.096, 0.111, K, (4, 100)); return s.done()
def panama(q):
    s = Item(q, HEAD_F, HW); K = s.res(30, 18, 9); b = tilt(1.742, 1.724); dome(s, b, 0.0985, 0.1140, 1.838, [(1, 0), (.98, .45), (.95, .82), (.90, .96), (.80, 1.0), (.42, 1.02), (0, 1.02)], K, (0, 0, 256, 78)); a = np.linspace(-np.pi, np.pi, K + 1); m = s.res(6, 4, 3); t = np.linspace(0, 1, m); P = np.array([[[math.sin(x) * (0.0985 + 0.060 * k), YC - math.cos(x) * (0.114 + 0.056 * k), b(x) - 0.034 * k ** 1.15 + 0.004 * math.sin(3 * x + 1) * k] for k in t] for x in a]); U = np.array([[[256 * (0.5 + 0.5 * x / np.pi), 84 + 40 * k] for k in t] for x in a]); s.grid(P, U, out=(0, YC, 1.50), ao=np.tile(np.linspace(0.78, 1, m), K + 1)); s.grid(P - [0, 0, 0.0025], U, out=(0, YC, 1.95), ao=0.40); return s.done()
def captain(q):
    s = Item(q, HEAD_F, HW); K = s.res(32, 18, 9); b = tilt(1.744, 1.706); a = np.linspace(-np.pi, np.pi, K + 1); hb = 0.038; P = np.array([[[0.0985 * math.sin(x), YC - 0.114 * math.cos(x), b(x) + z] for z in (0, hb * 0.5, hb)] for x in a]); s.grid(P, np.array([[[256 * (0.5 + 0.5 * x / np.pi), 84 - 24 * j / 2] for j in range(3)] for x in a]), out=(0, YC, 1.74)); lining(s, b, 0.0985, 0.114, K, (4, 112)); b2 = lambda x: b(x) + hb; dome(s, b2, 0.0985, 0.114, 1.822, [(1, 0), (1.10, .16), (1.26, .42), (1.345, .66), (1.33, .82), (1.18, .93), (.7, 1.0), (0, 1.02)], K, (0, 0, 256, 58), mod=lambda p, x, t: p + np.array([0, 0, 0.026 * (0.5 + 0.5 * math.cos(x)) * smoothstep(0.05, 0.6, t) - 0.008 * t]), ao=(0.6, 1.0)); visor(s, b, 0.0975, 0.1135, 1.05, 0.050, (0, 88, 200, 24), droop=0.006, bend=0.012, ang=0.62, under=0.5)
    if q < 2: a2 = np.linspace(-1.05, 1.05, s.res(13, 7, 5)); s.tube([[0.1000 * math.sin(x), YC - 0.1160 * math.cos(x), b(x) + 0.0075] for x in a2], 0.0034, (204, 90, 48, 10), sides=s.res(6, 4, 4), up=(0, 0, 1)); e = np.array([[[x * 0.021, YC - 0.1165 - 0.004 * (1 - abs(x)) * (1 - abs(y)) - 0.0, b(0) + 0.024 + y * 0.022] for y in np.linspace(-1, 1, 4)] for x in np.linspace(-1, 1, 4)]); s.grid(e, np.array([[[205 + 23 * (0.5 + 0.5 * x), 127 - 24 * (0.5 + 0.5 * y)] for y in np.linspace(-1, 1, 4)] for x in np.linspace(-1, 1, 4)]), out=(0, 0, 1.75))
    return s.done()
def hardhat(q):
    s = Item(q, HEAD_F, HW); K = s.res(32, 18, 9); b = tilt(1.744, 1.728); md = lambda p, a, t: p + np.array([0, 0, 0.0065 * smoothstep(0.026, 0.014, abs(p[0])) * smoothstep(0.25, 0.5, t)]) + np.array([0, 0, 0.004 * smoothstep(0.010, 0.0, abs(abs(p[0]) - 0.050)) * smoothstep(0.3, 0.55, t)]); dome(s, b, 0.112, 0.130, 1.866, [(1, 0), (1.0, .22), (.965, .46), (.88, .68), (.72, .85), (.46, .96), (.2, 1), (0, 1)], K, (0, 0, 256, 84), mod=md); a = np.linspace(-np.pi, np.pi, K + 1); t = np.linspace(0, 1, 3); fr = lambda x: 0.014 + 0.034 * math.exp(-(x / 0.62) ** 4); P = np.array([[[math.sin(x) * (0.112 + fr(x) * k), YC - math.cos(x) * (0.130 + fr(x) * k), b(x) + 0.001 - fr(x) * 0.36 * k] for k in t] for x in a]); U = np.array([[[256 * (0.5 + 0.5 * x / np.pi), 90 + 20 * k] for k in t] for x in a]); s.grid(P, U, out=(0, YC, 1.50)); s.grid(P - [0, 0, 0.003], U, out=(0, YC, 1.95), ao=0.35); lining(s, b, 0.112, 0.130, K, (4, 122)); return s.done()
def helmet(q):
    s = Item(q, HEAD_F, HW); K = s.res(34, 20, 11); m = s.res(17, 10, 6); c = np.array([0, -0.060, 1.690]); R_ = np.array([0.127, 0.150, 0.148]); P, U = [], []
    for a in np.linspace(-np.pi, np.pi, K + 1):
        for e in np.linspace(-0.98, np.pi / 2, m):
            ce, se = math.cos(e), math.sin(e); d = np.array([math.sin(a) * ce, -math.cos(a) * ce, se]); p = c + d * R_; f = max(0, math.cos(a)); ch = f ** 2 * smoothstep(-0.02, -0.45, e); p[1] -= 0.026 * ch; p[2] += 0.010 * ch * smoothstep(-0.6, -1, e); bk = smoothstep(-0.3, -1, math.cos(a)); p[1] += 0.012 * bk * smoothstep(0.1, 0.7, e) * 1.0; v_ = math.exp(-((e - 0.02) / 0.20) ** 4) * smoothstep(1.42, 1.18, abs(a)); p += unit(d) * 0.0035 * v_; P.append(p); U.append([256 * (0.5 + 0.5 * a / np.pi), 126 - 124 * (e + 0.98) / (np.pi / 2 + 0.98)])
    P = np.array(P).reshape(K + 1, m, 3); s.grid(P, np.array(U).reshape(K + 1, m, 2), out=c); lo = P[:, 0]; I_ = np.stack([lo, (lo - c) * [0.80, 0.80, 1] + c + [0, 0, 0.002], (lo - c) * [0.70, 0.70, 0.7] + c], 1); s.grid(I_, np.tile(np.array([4.0, 126.0]), (K + 1, 3, 1)), ao=np.tile([0.5, 0.25, 0.08], K + 1), out=c, flip=True); return s.done()
def flat(q):
    s = Item(q, HEAD_F, HW); K = s.res(32, 18, 9); b = tilt(1.738, 1.706); dome(s, b, 0.0980, 0.1135, 1.822, [(1, 0), (1.09, .24), (1.17, .50), (1.15, .72), (.98, .90), (.60, 1.0), (.25, 1.03), (0, 1.03)], K, (0, 0, 256, 80), mod=lambda p, a, t: p + np.array([0, -0.020 * smoothstep(0.15, 0.8, t) * (0.5 + 0.5 * math.cos(a)), 0.004 * math.cos(8 * a) * math.sin(t * math.pi) - 0.010 * smoothstep(0.3, 0.9, t) * (0.5 + 0.5 * math.cos(a))])); lining(s, b, 0.098, 0.1135, K, (4, 124)); visor(s, b, 0.0965, 0.1130, 0.92, 0.050, (0, 84, 200, 36), droop=0.012, bend=0.018)
    if q < 2: dome(s, lambda a: 1.8225, 0.0085, 0.0085, 1.8300, [(1, 0), (.8, .7), (0, 1)], 8, (222, 100, 20, 16), sub=3, yc=YC - 0.008)
    return s.done()
def santahat(q):
    s = Item(q, HEAD_F, HW); K = s.res(26, 16, 9); b = tilt(1.736, 1.702); cx = lambda t: np.array([0.150 * smoothstep(0.45, 1.0, t) + 0.01 * t, 0.045 * t, 0.0]); t = np.linspace(0, 1, s.res(13, 8, 5)); r = np.interp(t, [0, .15, .4, .7, 1], [1, 1.0, .80, .42, .12]); z = np.interp(t, [0, .2, .45, .62, .8, 1], [0, .055, .122, .135, .108, .060]); P = np.array([[[0.0985 * r[j] * math.sin(a), YC - 0.114 * r[j] * math.cos(a), b(a) * (1 - smoothstep(0, 0.4, t[j])) + 1.72 * smoothstep(0, 0.4, t[j]) + z[j] + 0.022] + cx(t[j]) + np.array([0, 0, -0.045 * r[j] * math.sin(a) * smoothstep(0.45, 0.8, t[j])]) for j in range(len(t))] for a in np.linspace(-np.pi, np.pi, K + 1)]); s.grid(P, np.array([[[256 * (0.5 + 0.5 * a / np.pi), 80 * (1 - x)] for x in t] for a in np.linspace(-np.pi, np.pi, K + 1)]), out=(0.03, YC, 1.76)); a = np.linspace(-np.pi, np.pi, K + 1); s.grid(np.array([[[0.0985 * k * math.sin(x), YC - 0.114 * k * math.cos(x), b(x) + h] for k, h in ((0.95, -0.004), (1.08, -0.002), (1.17, 0.012), (1.17, 0.030), (1.08, 0.044), (0.96, 0.046))] for x in a]), np.array([[[256 * (0.5 + 0.5 * x / np.pi), 122 - 34 * j / 5] for j in range(6)] for x in a]), out=(0, YC, 1.73), ao=np.tile([0.5, 0.85, 1, 1, 1, 0.8], K + 1)); superbox(s, P[:, -1].mean(0) + [0.012, 0, -0.018], (0.027,) * 3, s.res(12, 8, 5), s.res(8, 6, 4), (60, 90, 120, 32), e=1.0); return s.done()
def crown(q):
    s = Item(q, HEAD_F, HW); K = s.res(40, 20, 10); b = tilt(1.752, 1.738); a = np.linspace(-np.pi, np.pi, K + 1); sp = lambda x: 0.030 + 0.034 * (1 - abs(((x / (2 * np.pi) * 10) % 1) * 2 - 1)) ** 1.1; P = np.array([[[0.100 * k * math.sin(x), YC - 0.1155 * k * math.cos(x), b(x) + h] for k, h in ((1.02, 0), (1.03, 0.008), (1.0, 0.010), (1.02, 0.030), (1.05, sp(x)))] for x in a]); U = np.array([[[4 + 120 * (0.5 + 0.5 * x / np.pi), 40 - 36 * j / 4] for j in range(5)] for x in a]); s.grid(P, U, out=(0, YC, 1.75)); s.grid(P * 1.0 - (P - [0, YC, 0]) * [0.03, 0.03, 0], U, out=(0, YC, 1.75), flip=True, ao=0.55); return s.done()
def mask(q):
    """Балаклава: оболочка по голове с вырезом для глаз."""
    V, Fm, N0, N1, r, I_ = (body[f'head_{k}{q}'] for k in ('v', 'f', 'n', 'nf', 'r', 'idx')); E = D['eye_m']; dx = np.maximum(np.abs(r[:, 0]) - 0.040, 0) / 0.022; dz = (r[:, 2] - E[2]) / 0.0175; hole = (np.hypot(dx, dz) < 1.0) & (r[:, 1] < -0.075); u_, iv = np.unique(np.round(r, 4), axis=0, return_inverse=True); iv = iv.ravel(); keep = (~hole[I_]).any(1) & (r[I_][:, :, 2].mean(1) > 1.40); I_ = I_[keep]; ear = (np.abs(r[:, 0]) > 0.080) & (np.abs(r[:, 2] - 1.66) < 0.04); off = np.where(hole, 0.0006, 0.0048) * smoothstep(1.375, 1.41, r[:, 2]) + 0.003 * (r[:, 2] > 1.75); nose = np.exp(-((r[:, 0] / 0.014) ** 2 + ((r[:, 2] - 1.628) / 0.016) ** 2)); 
    def push(X, N_, k): Y = X + N_ * off[:, None]; Y[:, 0] = np.where(ear, np.sign(Y[:, 0]) * np.minimum(np.abs(Y[:, 0]), 0.0885 * k), Y[:, 0]); Y[:, 1] -= 0.002 * nose; return Y
    a = push(V, N0, 1.0); b = push(Fm, N1, 0.955); w = body[f'head_w{q}']; az = np.arctan2(r[:, 0], -(r[:, 1] + 0.045)); uv = np.stack([128 + 124 * az / np.pi, 4 + 120 * np.clip((1.81 - r[:, 2]) / 0.42, 0, 1)], 1); ids = np.unique(I_); mp = np.full(len(r), -1); mp[ids] = np.arange(len(ids)); al = np.load(WORK + '/neck.npz')['alt' + str(q)].astype(int)[:, ids]; a[ids] += al[0] / 2000; b[ids] += al[6] / 2000; al = np.clip(np.concatenate([al[1:6] - al[0], al[7:12] - al[6]]), -127, 127).astype('i1'); return dict(alt=al, v=a[ids], f=b[ids], n=N0[ids], nf=N1[ids], w=w[ids], uv=uv[ids], ao=np.where(hole, 0.55, 1.0)[ids], idx=mp[I_])

# ================= аксессуары =================
E = D['eye_m'].astype(float)
def specs(q, dark):
    s = Item(q, HEAD_F, HW); n = s.res(20, 12, 8); ex = 2.6 if dark else 2.2; hw, hh = (0.0275, 0.0205) if dark else (0.0245, 0.0195); cz = E[2] - 0.002; yf = lambda x: -0.1600 + 3.1 * x * x
    for sd in (1, -1):
        a = np.linspace(0, 2 * np.pi, n + 1); f = lambda c: np.sign(c) * abs(c) ** (2 / ex); L_ = np.array([[(0.0345 + hw * f(math.cos(x))) * sd, 0, cz + hh * f(math.sin(x)) * (1 - 0.14 * (math.sin(x) < 0) * f(math.cos(x))) - 0.002] for x in a]); L_[:, 1] = [yf(x) for x in L_[:, 0]]; r = 0.0017 if dark else 0.0015; q < 2 and s.tube(L_[:-1], r, (2, 116, 40, 8), sides=s.res(5, 4, 4), closed=True, up=(0, 1, 0))
        if dark: c = L_[:-1].mean(0); c[1] -= 0.0025; s.grid(np.stack([L_, np.broadcast_to(c, L_.shape)], 1), np.tile(np.array([[24.0, 88.0], [24.0, 80.0]]), (n + 1, 1, 1)), out=(0, 0, 1.68))
        x0 = 0.0345 + hw; ear = np.array([[x0 * sd, yf(x0), cz + 0.007], [0.0765 * sd, -0.128, cz + 0.008], [0.0835 * sd, -0.088, cz + 0.008], [0.0865 * sd, -0.052, cz + 0.007], [0.0870 * sd, -0.030, cz - 0.004], [0.084 * sd, -0.016, cz - 0.026]]); s.tube(ear, [0.0024, 0.0021, 0.0018, 0.0017, 0.0017, 0.0014], (2, 116, 40, 8), sides=4)
    s.tube(np.array([[x, yf(x) - 0.0015, cz + 0.008 + 0.003 * (1 - (x / 0.010) ** 2)] for x in np.linspace(-0.0095, 0.0095, 5)]), 0.0019, (2, 116, 40, 8), sides=4); return s.done()
def follow(pts, off, n):
    """Лента по телу через точки: на каждую — ближайшая поверхность плюс зазор."""
    p = pose(np.array(pts, float)); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]; x = np.linspace(0, d[-1], n); from scipy.interpolate import PchipInterpolator as PI; q = np.stack([PI(d, p[:, i])(x) for i in range(3)], 1); o, N_ = [], []
    for z in q: c, nn = near(z); o.append(c); N_.append(nn)
    o = np.array(o); N_ = np.array(N_)
    for _ in range(4): N_[1:-1] = unit(N_[1:-1] * 0.5 + (N_[:-2] + N_[2:]) * 0.25)
    h = np.array([lift(a, b) for a, b in zip(o, N_)]); h = np.maximum(h, ndi.maximum_filter1d(h, 3) * 0.9); h = ndi.gaussian_filter1d(h, 0.8) if len(h) > 6 else h; o = o + N_ * (h + off)[:, None]
    for _ in range(2): o[1:-1] = o[1:-1] * 0.5 + (o[:-2] + o[2:]) * 0.25; N_[1:-1] = N_[1:-1] * 0.5 + (N_[:-2] + N_[2:]) * 0.25
    return o, unit(N_)
def strap(s, P, N_, w, uv, th=0.004, fem=None, wt=None):
    T = unit(np.gradient(P, axis=0)); S_ = unit(np.cross(T, N_)); x, y, ww, h = uv; pr = ((-1, -0.2), (-0.94, 1), (0.94, 1), (1, -0.2)); G_ = np.stack([P + S_ * w / 2 * a + N_ * th * b for a, b in pr], 1); t = np.linspace(0, 1, len(P)); U = np.array([[[x + ww * k, y + h * j / 3] for j in range(4)] for k in t]); s.grid(G_, U, out=(0, -0.01, 1.28), fem=fem, wt=wt)
SF_ = lambda p: to_female(p, 0, push=False); SW = lambda p: (lambda w: w[:, :17] / np.maximum(w[:, :17].sum(1, keepdims=True), 1e-9))(SM.weights(np.array([near(x)[0] for x in p])))
def backpack(q):
    s = Item(q, CHEST_F, W1(chest=0.75, spine=0.25)); K, m = s.res(24, 14, 8), s.res(14, 8, 5); y0 = face_y((-0.10, -0.05, 0, 0.05, 0.10), (1.12, 1.2, 1.28, 1.36, 1.44), 1) + 0.060 - 0.188; kz = KZ(); superbox(s, (0, 0.188 + y0, 1.275 * kz), (0.142, 0.070, 0.205), K, m, (0, 0, 256, 88), e=0.50, ao=1.0); superbox(s, (0, 0.258 + y0, 1.205 * kz), (0.108, 0.028, 0.092), s.res(18, 10, 6), s.res(10, 6, 4), (0, 90, 150, 36), e=0.48); 
    if q < 2: s.tube([[x, 0.150 + y0, 1.482 * kz + 0.028 * (1 - (x / 0.035) ** 2)] for x in np.linspace(-0.035, 0.035, 7)], 0.0055, (200, 92, 50, 8), sides=5, flat=0.6)
    for sd in (1, -1): P, N_ = follow([(0.062 * sd, 0.115, 1.435), (0.082 * sd, 0.060, 1.500), (0.095 * sd, -0.020, 1.500), (0.108 * sd, -0.090, 1.420), (0.122 * sd, -0.115, 1.320), (0.150 * sd, -0.060, 1.215), (0.150 * sd, 0.040, 1.165), (0.115 * sd, 0.105, 1.150)], 0.0035, s.res(26, 14, 7)); strap(s, P, N_, 0.046, (156, 100, 96, 24), fem=SF_, wt=SW)
    return s.done()
def lift_in(p, u):
    """Высота ткани над точкой, если идти изнутри: рукав за подмышкой не мешает."""
    o = p - u * 0.02; h = None; d = 0.0
    while d < 0.10:
        q = CL[SEX, geo].ray_cast(Vector(o + u * d), Vector(u), 0.10 - d)
        if q[0] is None or (h is not None and d + q[3] - h > 0.016): break
        d += q[3] + 0.0005; h = d
    return (0.02 if h is None else h) - 0.02
def loop(s, pts, dirs, off, top=1.0):
    """Замкнутая петля по телу: сначала сглаживается путь, потом он поднимается над тканью."""
    P, U_ = np.array(pts), np.array(dirs)
    for _ in range(3): P, U_ = (P * 0.5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * 0.25 for P in (P, U_))
    U_ = unit(U_); h = np.array([lift_in(p, u) for p, u in zip(P, U_)]); h = np.minimum(h, np.where(P[:, 2] > 1.455 * KZ(), top, 1.0)); h = np.maximum(h, ndi.maximum_filter1d(h, 3, mode='wrap') * 0.92)
    for _ in range(2): h = h * 0.6 + (np.roll(h, 1) + np.roll(h, -1)) * 0.2
    return P + U_ * (h + off)[:, None], U_
def bag(q):
    """Сумка через плечо."""
    s = Item(q, CHEST_F, W1(chest=0.35, spine=0.65)); n = s.res(44, 24, 12); c0 = pose([0.0, -0.010, 1.290]); e2 = np.array([0, -1.0, 0]); e1 = unit(np.array([0.50, 0, 0.866])); P, N_ = [], []
    for a in np.linspace(0, 2 * np.pi, n + 1)[:-1]: d = e1 * math.cos(a) + e2 * math.sin(a); p = np.array(FULL[SEX].ray_cast(Vector(c0), Vector(d))[0]); P.append(p); N_.append(unit(np.array(FULL[SEX].find_nearest(Vector(p))[1]) * 0.6 + d * 0.4))
    P, N_ = loop(s, P, N_, 0.005); P, N_ = np.vstack([P, P[:1]]), np.vstack([N_, N_[:1]]); strap(s, P, N_, 0.034, (0, 100, 128, 24), fem=SF_, wt=SW); c = np.array([-0.045, face_y((-0.12, -0.08, -0.04, 0.0, 0.03), (1.17, 1.21, 1.25), -1) - 0.029, 1.215 * KZ()]); superbox(s, c, (0.098, 0.031, 0.064), s.res(20, 12, 8), s.res(12, 7, 5), (0, 0, 128, 96), e=0.42); return s.done()
def chain(q):
    s = Item(q, SF_, SW); n = s.res(56, 30, 16); P, U_ = [], []
    for a in np.linspace(0, 2 * np.pi, n + 1)[:-1]: d = np.array([math.sin(a), -math.cos(a), 0]); f = 0.5 + 0.5 * math.cos(a); c = pose([0, 0.005, 1.530 - 0.135 * f ** 1.3]); p = out_ray(c, d, 0.25); P.append(p); U_.append(unit(near(p)[1] + d))
    P, U_ = loop(s, P, U_, 0.0055, 0.012); r = 0.0046 * (1 + (0.35 * np.cos(np.arange(n) * np.pi) if q == 0 else 0)); s.tube(P, r, (4, 52, 120, 10), sides=s.res(6, 5, 4), closed=True, flat=0.8); fr = P[0]
    if q < 2: superbox(s, fr + [0, -0.006, -0.030], (0.017, 0.0045, 0.021), 12, 6, (64, 66, 56, 30), e=0.75, fem=SF_, wt=SW)
    return s.done()
def phones(q):
    s = Item(q, HEAD_F, HW); a = np.linspace(-0.14, np.pi + 0.14, s.res(18, 11, 7)); P = np.array([[0.112 * math.cos(x), -0.040, 1.692 + 0.144 * math.sin(x)] for x in a]); s.tube(P, 0.0085, (4, 100, 120, 12), sides=s.res(8, 5, 4), up=(0, 1, 0), flat=1.0)
    for sd in (1, -1): superbox(s, (0.104 * sd, -0.040, 1.664), (0.020, 0.036, 0.043), s.res(18, 10, 7), s.res(10, 6, 5), (4 if sd > 0 else 66, 8, 58, 36), e=0.72)
    return s.done()
def skirt(q):
    K, m = ((40, 11), (22, 7), (11, 5))[q]; zs = np.linspace(1.050, 0.585, m); P, U, A = [], [], []; ks = np.linspace(-np.pi, np.pi, K + 1)
    R0 = np.array([[np.linalg.norm(out_ray(np.array([0, -0.012, z]), np.array([math.sin(a), -math.cos(a), 0]))[:2] - [0, -0.012]) for z in np.linspace(1.050, 0.90, 8)] for a in ks]); R0 = np.minimum(R0, 0.215); rb = ndi.gaussian_filter(R0, (1.2, 1), mode=('wrap', 'nearest'))
    for i, a in enumerate(ks):
        for j, z in enumerate(zs):
            t = (1.050 - z) / 0.465; r = np.interp(z, np.linspace(0.90, 1.050, 8), rb[i][::-1]) + 0.009; mx = rb[i].max() + 0.010; k = smoothstep(1.0, 0.92, z); r = lerp(r, max(r, mx), k) + 0.062 * max(0, (0.955 - z) / 0.37) ** 1.1; r *= 1 + 0.036 * math.cos(a * 11 + 0.6 * math.sin(2 * a)) * smoothstep(0.25, 1.0, t); P.append([r * math.sin(a), -0.012 - r * math.cos(a) * (1.0 + 0.02 * t), z + 0.006 * math.cos(a * 11) * t]); U.append([256 * (0.5 + 0.5 * a / np.pi), 2 + 122 * t]); A.append(0.80 + 0.20 * (0.5 + 0.5 * math.cos(a * 11 + 0.6 * math.sin(2 * a))) * t + 0.2 * (1 - t))
    def wt(p): t = smoothstep(0.93, 0.62, p[:, 2]); sx = smoothstep(-0.10, 0.10, p[:, 0]); return W1(hips=1 - 0.72 * t, legL=0.72 * t * sx, legR=0.72 * t * (1 - sx))(p)
    s = Item(q, HIP_F, wt); P = np.array(P).reshape(K + 1, m, 3); U = np.array(U).reshape(K + 1, m, 2); A = np.clip(np.array(A), 0, 1); s.grid(P, U, ao=A, out=(0, 0, 0.8)); s.grid(np.stack([P[:, -1], P[:, -1] * [0.95, 0.95, 1] + [0, 0, 0.004], P[:, int(np.argmin(np.abs(zs - zs[-1] - 0.10)))] * [0.93, 0.93, 1]], 1), np.stack([U[:, -1], U[:, -1], U[:, -1] * [1, 0] + [0, 100]], 1), ao=np.tile([0.8, 0.45, 0.2], K + 1), out=(0, 0, 0.8), flip=True); return s.done()

# ================= роспись =================
def T2(w, h, seed): s = Tile((w, h), seed); s.yy, s.xx = np.mgrid[0:s.Hh, 0:s.W].astype('f'); return s
px = lambda *p: [(x * SS, y * SS) for x, y in p]
def fab(s, a=0.02, sx=0.7, sy=0.7, big=0.02): s.sh *= 1 + noise((s.Hh, s.W), sx, sy, 5 + s.seed) * a + noise((s.Hh, s.W), 14, 14, 9 + s.seed) * big
def R(s, x, y, w, h, soft=0.0): return s.rect((x, y, w, h), soft)
def star(s, c, r, n=8, k=0.5): return s.poly([(c[0] * SS + r * SS * (1 if i % 2 == 0 else k) * math.sin(i * math.pi / n), c[1] * SS - r * SS * (1 if i % 2 == 0 else k) * math.cos(i * math.pi / n)) for i in range(2 * n)])
def wavy(s, x, y, w, amp, th, n=2.5, ch='c2', val=1.0): s.put(s.line([((x + w * t) * SS, (y + amp * math.sin(t * math.pi * 2 * n / 2)) * SS) for t in np.linspace(0, 1, 50)], th * SS, 0.6), ch, val)
psi_x = lambda a: 4 + 248 * (0.5 + 0.5 * a / np.pi); jy = lambda j: 4 + 150 * (1 - j)
def P_sneakers():
    s = T2(256, 256, 31); fab(s, 0.03, 0.6, 0.6)
    toe = s.poly(px(*[(psi_x(a), jy(0.36 + 0.10 * math.cos(a * 1.6))) for a in np.linspace(-1.0, 1.0, 20)], (psi_x(1.0), 170), (psi_x(-1.0), 170))); s.H += toe * 1.4; s.sh *= 1 - 0.25 * np.clip(blur(toe, 3) - toe, 0, 1); 
    for i in range(5): [s.put(s.ell((psi_x(a) * SS, jy(0.30 - 0.0 * i + 0.055 * (i % 2)) * SS), 1.3 * SS), 'nt', 0.10) for a in (-0.32 + 0.16 * i,)]
    for sg in (1, -1):
        st = [(psi_x(sg * a), jy(j)) for a, j in ((0.95, 0.16), (1.55, 0.36), (2.05, 0.74), (2.32, 0.74), (1.85, 0.30), (1.25, 0.08))]; m = s.poly(px(*st)); s.put(m, 'c2', 1.0, 0.25); s.H += m * 1.0; s.stitch(px(*st, st[0]), 1.6); st2 = [(psi_x(sg * a), jy(j)) for a, j in ((1.30, 0.10), (1.95, 0.34), (2.42, 0.72))]; s.put(s.line(px(*st2), 2.6 * SS), 'c2'); h = s.poly(px(*[(psi_x(sg * a), jy(j)) for a, j in ((2.60, -0.02), (2.50, 0.45), (2.72, 1.02), (3.2, 1.02), (3.2, -0.02))])); s.put(h, 'c2', 0.92, 0.3); s.H += h * 1.2; eye = [(psi_x(sg * a), jy(j)) for a, j in ((0.34, 0.42), (0.62, 0.62), (0.78, 1.0))]; s.seam(px(*eye), 1.0, 2.4, (2.5, -2.5)); [s.put(s.ell((psi_x(sg * lerp(0.36, 0.66, t)) * SS, jy(lerp(0.46, 0.94, t)) * SS), 1.6 * SS), 'nt', 0.20) for t in np.linspace(0, 1, 5)]
    tg = s.poly(px((psi_x(-0.30), jy(0.44)), (psi_x(0.30), jy(0.44)), (psi_x(0.55), jy(1.02)), (psi_x(-0.55), jy(1.02)))); s.sh *= 1 - 0.18 * tg; s.put(s.poly(px((psi_x(-0.22), jy(0.90)), (psi_x(0.22), jy(0.90)), (psi_x(0.22), jy(1.0)), (psi_x(-0.22), jy(1.0)))), 'c2')
    s.put(R(s, 0, 154, 256, 11), 'nt', 0.14); s.put(R(s, 0, 165, 256, 43), 'nt', 0.93, 0.15); s.put(R(s, 0, 192, 256, 5), 'c2', 1.0); [s.H.__isub__(s.line(px((x, 199), (x, 207)), 1.2 * SS) * 1.0) for x in range(4, 256, 7)]; s.sh *= 1 - 0.10 * R(s, 0, 199, 256, 9); s.put(R(s, 0, 208, 256, 48), 'nt', 0.55); s.sh *= 1 - 0.30 * R(s, 0, 208, 256, 48) * (np.sin(s.xx * 0.5) * np.sin(s.yy * 0.5) > 0); s.put(R(s, 222, 222, 34, 34), 'nt', 0.95); return s
def P_boots():
    s = T2(256, 256, 32); s.gl[:] = 0.42; g = noise((s.Hh, s.W), 1.6, 1.6, 8); s.H += np.clip(g, -2, 1) * 0.12; fab(s, 0.03, 1.2, 1.2, 0.05); toe = s.poly(px(*[(psi_x(a), jy(0.33)) for a in np.linspace(-1.1, 1.1, 20)], (psi_x(1.1), 170), (psi_x(-1.1), 170))); s.H += toe * 1.6; s.sh *= 1 - 0.3 * np.clip(blur(toe, 3) - toe, 0, 1); s.stitch(px(*[(psi_x(a), jy(0.31)) for a in np.linspace(-1.05, 1.05, 20)]), 0); s.put(R(s, 0, 2, 256, 14, 1), 'c2', 1.0, 0.1); s.H += R(s, 0, 2, 256, 14, 2) * 2
    for sg in (1, -1): h = [(psi_x(sg * a), jy(j)) for a, j in ((2.35, 0.0), (2.55, 0.50), (2.80, 0.88))]; s.seam(px(*h), 1.0, 2.4, (2.5, -2.5)); e = [(psi_x(sg * a), jy(j)) for a, j in ((0.36, 0.40), (0.66, 0.62), (0.74, 0.92))]; s.seam(px(*e), 1.0, 2.4, (2.5, -2.5)); [s.put(s.ell((psi_x(sg * lerp(0.40, 0.68, t)) * SS, jy(lerp(0.45, 0.95, t)) * SS), 1.7 * SS), 'nt', 0.60, 0.9) for t in np.linspace(0, 1, 6)]
    for i in range(4): s.ridge(np.array([[psi_x(a) * SS, jy(0.40 + 0.055 * i + 0.012 * math.sin(a * 3 + i)) * SS] for a in np.linspace(-0.9, 0.9, 9)]), 1.4, 3.0)
    s.put(R(s, 0, 154, 256, 11), 'nt', 0.10); s.put(R(s, 0, 165, 256, 91), 'c2', 0.9, 0.1); [s.H.__isub__(s.line(px((x, 188), (x, 208)), 3 * SS) * 2.2) for x in range(4, 256, 11)]; s.stitch(px((0, 169), (256, 169)), 0, 'nt', val=0.6); s.put(R(s, 222, 222, 34, 34), 'nt', 0.16); return s
def P_oxford():
    s = T2(256, 256, 33); s.gl[:] = 0.85; cap_ = [(psi_x(a), jy(0.36)) for a in np.linspace(-1.05, 1.05, 24)]; s.seam(px(*cap_), 0.9, 1.8, (1.8,)); [s.put(s.ell((psi_x(a) * SS, (jy(0.36) - 4) * SS), 0.8 * SS), 'nt', 0.02) for a in np.linspace(-0.95, 0.95, 22)]
    for sg in (1, -1): w = [(psi_x(sg * a), jy(j)) for a, j in ((0.30, 0.56), (0.85, 0.60), (1.45, 0.30), (1.9, 0.02))]; s.seam(px(*w), 0.9, 1.8, (1.8, -1.8)); s.seam(px((psi_x(sg * 2.6), jy(0)), (psi_x(sg * 2.7), jy(1))), 0.8, 1.8, (1.8,))
    s.put(R(s, 0, 154, 256, 11), 'nt', 0.42, 0.1); s.put(R(s, 0, 165, 256, 91), 'c2', 1.0, 0.35); s.stitch(px((0, 169), (256, 169)), 0, 'nt', val=0.35); s.put(R(s, 222, 222, 34, 34), 'c2', 1.0); s.gl *= 1; fab(s, 0.006, 2, 2, 0.02); return s
azx = lambda a: 128 + 128 * a / np.pi
def seams6(s, h, n=6, off=0.0, st=(2, -2)):
    for i in range(n): x = azx(-np.pi + 2 * np.pi * (i + 0.5 + off) / n); s.seam(px((x, 0), (x, h)), 0.8, 1.8, st)
def P_cap():
    s = T2(256, 128, 41); seams6(s, 80); s.put(s.poly(px((azx(-0.52), 0), (azx(0.52), 0), (azx(0.52), 80), (azx(-0.52), 80))) * 0, 'c1'); s.text((128 * SS, 47 * SS), '17', 29, 'c2'); s.H += blur(s.c2, 0.8) * 1.6; s.put(R(s, 0, 84, 200, 36), 'c2', 1.0); [s.stitch(px((4, 86 + 5 * i), (196, 86 + 5 * i)), 0) for i in range(7)]; s.put(R(s, 206, 84, 50, 44), 'c2'); s.put(R(s, 0, 121, 200, 7), 'c1', 0.5); fab(s, 0.03, 0.6, 0.6); [s.put(s.ell((azx(a) * SS, 26 * SS), 1.6 * SS), 'nt', 0.2) for a in (-1.6, 1.6, -2.4, 2.4)]; return s
def P_beanie():
    s = T2(256, 128, 42); w = np.sin(s.xx * 2 * np.pi / (4.0 * SS)); z = np.sin(s.yy * 2 * np.pi / (3.0 * SS) + (w > 0) * 1.5); s.H += w * 0.9 + z * 0.25; s.sh *= 1 + w * 0.09 + z * 0.03; s.put(R(s, 112, 98, 32, 20), 'c2', 0.92); s.wx = 0; wavy(s, 117, 108, 22, 2.4, 2.0, 2.5, 'nt', 0.95); s.sh *= 1 - 0.35 * np.clip(blur(R(s, 0, 80, 256, 4), 4), 0, 1); return s
def P_panama():
    s = T2(256, 128, 43); seams6(s, 70, 4, 0.5); s.seam(px((0, 13), (256, 13)), 0.8, 1.8, (2, -2)); s.put(R(s, 0, 60, 256, 17), 'c2'); s.H += R(s, 0, 60, 256, 17, 1) * 0.8; [s.stitch(px((0, 86 + 5 * i), (256, 86 + 5 * i)), 0) for i in range(8)]; fab(s, 0.05, 0.5, 0.5); return s
def P_captain():
    s = T2(256, 128, 44); s.seam(px((0, 20), (256, 20)), 1.0, 2.2, (2,)); s.put(R(s, 0, 60, 256, 26), 'c2'); s.H += np.sin(s.yy * 1.1) * R(s, 0, 60, 256, 26) * 0.3; s.put(s.line(px((0, 60), (256, 60)), 2.2 * SS), 'nt', 0.70, 0.7); s.put(R(s, 0, 87, 202, 28), 'nt', 0.045, 1.0); s.put(R(s, 203, 88, 53, 13), 'nt', 0.68, 0.9); s.H += np.sin((s.xx + s.yy) * 0.9) * R(s, 203, 88, 53, 13) * 0.6; s.put(R(s, 203, 101, 28, 27), 'c2', 1.0); c = (216.5, 115); s.put(star(s, c, 10, 8, 0.72), 'nt', 0.80, 1.0); s.put(s.ell((c[0] * SS, c[1] * SS), 5.6 * SS), 'c2', 0.8); [wavy(s, c[0] - 4, c[1] - 1.5 + 3 * i, 8, 1.0, 1.1, 2, 'nt', 0.9) for i in range(2)]; s.put(R(s, 0, 116, 200, 12), 'nt', 0.12); fab(s, 0.012, 0.6, 0.6, 0.012); return s
def P_hardhat():
    s = T2(256, 128, 45); s.gl[:] = 0.55; c = (128, 62); s.put(s.ell((c[0] * SS, c[1] * SS), 13 * SS, 11 * SS), 'nt', 0.92, 0.4); [wavy(s, c[0] - 9, c[1] - 4 + 4 * i, 18, 1.5, 1.8, 3, 'nt', 0.16) for i in range(3)]; r = np.random.default_rng(3); [s.nt.__iadd__(s.line(px((x, y), (x + r.normal() * 9, y + r.normal() * 5)), 0.6 * SS) * 0.10) for x, y in r.random((26, 2)) * [256, 80]]; s.put(R(s, 0, 118, 256, 10), 'nt', 0.10); fab(s, 0.0, 1, 1, 0.02); return s
def P_helmet():
    s = T2(256, 128, 46); s.gl[:] = 0.9; ey = lambda e: 126 - 124 * (e + 0.98) / (np.pi / 2 + 0.98); a1 = 1.22; pts = [(azx(a), ey(0.30 - 0.05 * a * a)) for a in np.linspace(-a1, a1, 20)] + [(azx(a), ey(-0.27 + 0.10 * a * a)) for a in np.linspace(a1, -a1, 20)]; m = s.poly(px(*pts)); rim = np.clip(blur(m, 4) * 2.2, 0, 1); s.put(rim, 'nt', 0.05, 0.3); s.put(m, 'nt', 0.06, 1.0); s.nt += m * np.clip((s.yy / SS - ey(0.3)) / 60, 0, 1) * 0.10; 
    for sg in (1, -1): w = [(azx(sg * a), ey(e)) for a, e in ((0.30, 1.2), (0.9, 0.62), (1.9, 0.30), (2.9, 0.35), (2.9, 0.12), (1.8, 0.05), (1.15, 0.36), (0.45, 0.85))]; s.put(s.poly(px(*w)) * (1 - rim), 'c2', 1.0); w2 = [(azx(sg * a), ey(e)) for a, e in ((1.5, -0.05), (2.8, 0.02), (2.8, -0.10), (1.55, -0.18))]; s.put(s.poly(px(*w2)) * (1 - rim), 'nt', 0.92); s.put(s.ell((azx(sg * 1.36) * SS, ey(0.0) * SS), 4 * SS), 'nt', 0.35, 0.8)
    [s.put(s.line(px((azx(x), ey(-0.62)), (azx(x + 0.10), ey(-0.62))), 2.4 * SS), 'nt', 0.04) for x in (-0.30, -0.15, 0.0, 0.15)]; s.text((azx(3.14) * 0 * SS + 20 * SS, ey(0.55) * SS), '17', 15, 'nt', 0.95); return s
def P_flat():
    s = T2(256, 128, 47); seams6(s, 80, 8); a = np.sin((s.xx + s.yy * 0.6) * 0.9) * np.sin((s.xx - s.yy * 0.6) * 0.9); s.c2 += np.clip(a, 0, 1) * 0.30; s.c1 *= 1 - np.clip(a, 0, 1) * 0.30; s.put(R(s, 0, 121, 256, 7), 'nt', 0.12); fab(s, 0.05, 0.6, 0.6); return s
def fur(s, m, val=0.94): n_ = noise((s.Hh, s.W), 1.5, 1.5, 3); s.put(m, 'c2', val, 0.0); s.H += m * n_ * 0.9; s.sh *= 1 + m * n_ * 0.05
def P_santahat(): s = T2(256, 128, 48); fur(s, R(s, 0, 82, 256, 46)); [s.ridge(np.array([[x * SS, y * SS] for x, y in ((q, 60), (q + 12, 42), (q + 8, 24))]), 1.6, 4) for q in range(8, 250, 26)]; fab(s, 0.03, 0.8, 0.8); return s
def P_mask(): s = T2(256, 128, 49); w = np.sin(s.xx * 2 * np.pi / (2.6 * SS)); s.H += w * 0.35; s.sh *= 1 + w * 0.05; s.seam(px((128, 0), (128, 44)), 0.6, 1.6); fab(s, 0.02); return s
def P_backpack():
    s = T2(256, 128, 50); s.zip(px((128 - 52, 26), (128 + 52, 26)), 3.0, 0.6); s.seam(px((0, 64), (256, 64)), 0.9, 2.0, (2,)); s.put(R(s, 0, 72, 256, 16), 'c2'); s.zip(px((24, 98), (126, 98)), 3.0, 0.6); s.put(R(s, 60, 106, 30, 12), 'c2'); wavy(s, 64, 112, 22, 2.0, 1.8, 2.5, 'nt', 0.95); s.put(R(s, 154, 98, 102, 30), 'c1', 0.75); s.stitch(px((156, 104), (256, 104)), 0); s.stitch(px((156, 120), (256, 120)), 0); s.put(R(s, 196, 90, 60, 8), 'nt', 0.15); fab(s, 0.05, 0.5, 0.5); return s
def P_skirt(): s = T2(256, 128, 51); s.H += R(s, 0, 0, 256, 11, 0.8) * 1.4; s.seam(px((0, 12), (256, 12)), 1.0, 2.2, (2,)); s.stitch(px((0, 118), (256, 118)), 0); [s.ridge(np.array([[(x + 3 * math.sin(y * 0.05 + i)) * SS, y * SS] for y in np.linspace(18, 122, 9)]), 1.6, 5) for i, x in enumerate(range(6, 256, 23))]; fab(s, 0.02); return s
def P_bag():
    s = T2(128, 128, 52); s.gl[:] = 0.35; s.zip(px((34, 24), (94, 24)), 3.0, 0.72); s.pocket(px((38, 40), (90, 40), (90, 76), (38, 76)), 1.8); s.zip(px((42, 47), (86, 47)), 2.4, 0.72); s.put(s.rect((52, 56, 24, 12)), 'c2'); wavy(s, 55, 62, 18, 1.7, 1.6, 2.5, 'nt', 0.9); s.put(R(s, 0, 98, 128, 30), 'c2', 0.9, 0.15); s.stitch(px((0, 104), (128, 104)), 0); s.stitch(px((0, 121), (128, 121)), 0); fab(s, 0.03, 0.8, 0.8, 0.03); return s
def P_misc():
    """Мелочь на одной плитке: корона, цепь, очки, наушники."""
    s = T2(128, 128, 53); s.put(R(s, 0, 0, 128, 44), 'c1', 1.0, 1.0); [s.put(s.ell((x * SS, 33 * SS), 2.2 * SS), 'c2', 1.0, 1.0) for x in range(10, 128, 12)]; s.put(R(s, 0, 48, 128, 52), 'c1', 1.0, 1.0); s.H += np.sin(s.xx * 0.55) * R(s, 0, 48, 128, 15) * 1.2; wavy(s, 74, 80, 36, 4, 3, 2.5, 'nt', 0.5); s.put(R(s, 0, 76, 48, 20), 'c2', 1.0, 1.0); s.put(R(s, 0, 112, 48, 16), 'c1', 1.0, 0.8); return s
def P_phones(): s = T2(128, 128, 54); s.gl[:] = 0.5; [s.put(s.ell((x * SS, 26 * SS), 13 * SS, 11 * SS), 'c2', 1.0, 0.7) for x in (33 + 14.5, 33 - 14.5, 95 - 14.5, 95 + 14.5)]; s.put(R(s, 0, 96, 128, 20), 'c1', 0.9, 0.4); return s
PLACE = dict(s_sneakers=(P_sneakers, 3584, 2048), s_boots=(P_boots, 3840, 2048), s_oxford=(P_oxford, 3840, 896), x_cap=(P_cap, 3840, 1152), x_beanie=(P_beanie, 3840, 1280), x_panama=(P_panama, 3840, 1408), x_captain=(P_captain, 3840, 1536), x_hardhat=(P_hardhat, 3840, 1664), x_helmet=(P_helmet, 3840, 1792), x_flat=(P_flat, 3840, 1920), x_santahat=(P_santahat, 3584, 2304), x_mask=(P_mask, 3840, 2304), x_backpack=(P_backpack, 3584, 2432), skirt=(P_skirt, 3840, 2432), x_bag=(P_bag, 3968, 768), misc=(P_misc, 3840, 640), phones=(P_phones, 3968, 640))
GEOM = dict(s_sneakers=lambda q: shoe(q, 'sneakers'), s_boots=lambda q: shoe(q, 'boots'), s_oxford=lambda q: shoe(q, 'oxford'), x_cap=cap, x_beanie=beanie, x_panama=panama, x_captain=captain, x_hardhat=hardhat, x_helmet=helmet, x_flat=flat, x_santahat=santahat, x_crown=crown, x_mask=mask, x_shades=lambda q: specs(q, True), x_glasses=lambda q: specs(q, False), x_backpack=backpack, x_bag=bag, x_chain=chain, x_phones=phones, skirt=skirt)
if __name__ == '__main__':
    only = [a for a in sys.argv[1:] if not a.startswith('-')]; out = {}
    CL_PULL = {k: (lambda d, a: bvhtree.BVHTree.FromPolygons([tuple(p) for p in collar(d[a], k[0], k[1])], [tuple(int(i) for i in f) for f in d['idx0']]))(_cl[k[1]], 'v0' if k[0] == 'm' else 'f0') for k in CL}
    if not only or 'neck' in only:  # на сколько утопить шею и ключицы под каждой вещью
        nk = {}
        for q in range(3):
            V, Fm, N0, N1, r, I_ = (body[f'head_{k}{q}'] for k in ('v', 'f', 'n', 'nf', 'r', 'idx')); u_, iv = np.unique(np.round(r, 4), axis=0, return_inverse=True); iv = iv.ravel(); E_ = np.unique(np.sort(np.vstack([iv[I_][:, [0, 1]], iv[I_][:, [1, 2]], iv[I_][:, [2, 0]]]), 1), axis=0); D_ = []
            for SEX, X, NN in (('m', V, N0), ('f', Fm, N1)):
                for geo in GEOS:
                    k = np.zeros(len(X)); T_ = CL_PULL[SEX, geo]
                    for i in np.nonzero(X[:, 2] < 1.52 * KZ())[0]:
                        n_ = NN[i] + np.array([X[i, 0] * 3, -0.2, 0.2]); n_ /= np.linalg.norm(n_); h = T_.ray_cast(Vector(X[i] + n_ * 0.07), Vector(-n_), 0.125)
                        if h[0] is not None: k[i] = np.clip(0.008 - (0.07 - h[3]), 0, 0.034)
                    z = np.zeros(len(u_)); np.maximum.at(z, iv, k)
                    for _ in range(3 if q == 0 else 1): m_ = z.copy(); np.maximum.at(m_, E_[:, 0], z[E_[:, 1]]); np.maximum.at(m_, E_[:, 1], z[E_[:, 0]]); z = np.maximum(z, m_ * 0.75)
                    D_.append(np.clip(np.round(-NN * z[iv][:, None] * 2000), -127, 127).astype('i1'))
            nk[f'alt{q}'] = np.stack(D_)
        np.savez(WORK + '/neck.npz', **nk)
    for n, f in GEOM.items():
        if only and n not in only: continue
        SEX, geo = 'm', 'tee'; g = [f(q) for q in range(3)]
        if n in ('x_backpack', 'x_bag', 'x_chain'):  # своя посадка для женщин и поправки под толщину каждой вещи, полмиллиметра на единицу
            for q in range(3):
                SEX, geo = 'f', 'tee'; h = f(q); g[q]['f'], g[q]['nf'] = h['v'], h['n']; D_ = []
                for SEX, base in (('m', g[q]['v']), ('f', g[q]['f'])):
                    for geo in GEOS[1:]: D_.append(np.clip(np.round((f(q)['v'] - base) * 2000), -127, 127).astype('i1'))
                g[q]['alt'] = np.stack(D_)
        log(n, 'треугольников', [len(x['idx']) for x in g]); np.savez(WORK + f'/x_{n}.npz', **{f'{k}{q}': x for q, d in enumerate(g) for k, x in d.items()})
    for n, (f, X, Y) in PLACE.items():
        if only and n not in only: continue
        s = f(); rgb, nr = s.finish(np.dstack([np.zeros((s.h, s.w, 2)), np.ones((s.h, s.w, 1)), np.zeros((s.h, s.w, 1))]).astype('f4')); np.savez(WORK + f'/xt_{n}.npz', rgb=rgb.astype('f2'), nrm=nr.astype('f2'), pos=[X, Y])
    log('вещи за', round(time.time() - t0, 1), 'с')
