"""Этап Ж. Причёски. Полотна и пряди ложатся на сглаженный череп («болванку») на заданной высоте, ниже — свободно падают.
Под ними шапочка, края которой уходят под кожу: линия роста нарисована на самой голове."""
import kit; kit.clear()
from fin import *
exec(open(ROOT + '/e_body.py', encoding='utf8').read().split("def part(sel)")[0].split("from fin import *")[1])
Zn = np.load(WORK + '/zones.npz'); v = M.v; CEN = np.array([0, -0.052, 1.700]); ears = Zn['ears'] > 0.5; t0 = time.time(); DOWN = np.array([0, 0, -1.0]); unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
hf = [f for f in FACES if v[list(f)][:, 2].mean() > 1.36 and np.abs(v[list(f)][:, 0]).max() < 0.21 and M.w[list(f)][:, [BI['armL'], BI['armR']]].sum(1).max() < 0.75]
# болванка: уши убраны, поверхность сглажена
hull = v.copy(); nb = [set() for _ in v]
for f in hf:
    for a, b in zip(f, f[1:] + f[:1]): nb[a].add(b); nb[b].add(a)
grow_ = set(np.where(ears)[0])
for _ in range(1): grow_ |= {j for i in list(grow_) for j in nb[i]}
grow_ = [i for i in grow_ if nb[i]]
for _ in range(260): hull[grow_] = np.array([hull[list(nb[i])].mean(0) for i in grow_])
hull += 0; o_ = new_mesh('hull', hull, hf); hn = normals(o_); drop(o_); tree = bvhtree.BVHTree.FromPolygons([tuple(p) for p in hull], hf); full = bvhtree.BVHTree.FromPolygons([tuple(p) for p in v], hf)
def near(p, t=tree): c, n, i, d = t.find_nearest(Vector(p)); c = np.array(c); n = np.array(n); return c, n, float((np.asarray(p) - c) @ n)
hz = lambda p: p[..., 2] - hairline(p)
def cast(d):
    """Точка черепа по направлению из центра головы."""
    d = unit(np.asarray(d, float)); h = tree.ray_cast(Vector(CEN + d * 0.165), Vector(-d)); return np.array(h[0]) if h[0] is not None and h[3] < 0.15 else CEN + d * 0.09
class G:  # направляющая: точки, нормали, корень
    def __init__(s, P, N, root): s.P, s.N, s.root = np.asarray(P), np.asarray(N), np.asarray(root)
    def at(s, m, t0=0.0, t1=1.0):
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(s.P, axis=0), axis=1))]; x = np.linspace(d[-1] * t0, d[-1] * t1, m); f = lambda a: np.stack([np.interp(x, d, a[:, i]) for i in range(3)], 1); return f(s.P), unit(f(s.N))
def trace(root, L, fld, hgt, free=1.650, step=0.007, stiff=0.45, clear=0.018, fall=None):
    """Ведёт прядь длиной L. fld(p,n,t) — направление на черепе, hgt(t) — высота над ним; ниже free прядь падает, обходя плечи."""
    c, n, _ = near(root); p = c + n * hgt(0); P, Nn = [p], [n]; k = max(3, int(round(L / step))); d = None; h_ = L / k
    for i in range(k):
        t = (i + 1) / k; c, n, dist = near(p); on = float(smoothstep(-0.40, -0.08, n[2]) * smoothstep(free - 0.016, free + 0.016, p[2])); g = np.asarray(fld(p, n, t), float); g = unit(g - n * (g @ n) * 0.98); f_ = unit(np.asarray(fall(p, t), float)) if fall else DOWN; g = unit(g * on + f_ * (1 - on)); d = g if d is None else unit(d * stiff + g * (1 - stiff)); p = p + d * h_; c, n, dist = near(p); need = hgt(t)
        if on > 0: p = p + n * (need - dist) * on
        if on < 1: lim = float(clear * smoothstep(1.56, 1.50, p[2]) + need * 0.6 * smoothstep(1.50, 1.56, p[2])); p = p + n * max(0, lim - dist) * (1 - on)
        c2, n2, d2 = near(p, full); p = p + (n if n @ n2 > 0 else n2) * max(0, 0.003 - d2) * (abs(d2) < 0.03)
        P.append(p); Nn.append(n)
    P = np.array(P); Nn = np.array(Nn)
    for _ in range(3): P[1:-1] = P[1:-1] * 0.5 + (P[:-2] + P[2:]) * 0.25; Nn[1:-1] = Nn[1:-1] * 0.5 + (Nn[:-2] + Nn[2:]) * 0.25
    return G(P, unit(Nn), root)
COL = [(i / 6 + 0.008, (i + 1) / 6 - 0.008) for i in range(6)]
class Hair:
    def __init__(s, q): s.q = q; s.v, s.n, s.uv, s.ao, s.f, s.top, s.r = [], [], [], [], [], [], []; s.k = 0
    def push(s, C, N_, UV, AO, F_, R_, top=None):
        F_ = np.asarray(F_, int); C = np.asarray(C); s.v.append(C); s.n.append(unit(N_)); s.uv.append(UV); s.ao.append(np.broadcast_to(AO, (len(C),)).copy()); s.f.append(F_ + s.k); s.top.append(C[F_][:, :, 2].max(1) > 1.735 if top is None else np.broadcast_to(top, (len(F_),)).copy()); s.r.append(np.broadcast_to(R_, C.shape).copy()); s.k += len(C)
    def sheet(s, gs, m, col=1, rep=4, ao=(0.62, 1.0), t0=0.0, t1=1.0, vs=(0.0, 1.0), closed=False, soft=0.55):
        """Полотно через соседние направляющие. rep — сколько направляющих на ширину столбца карты."""
        A = [g.at(m, t0, t1) for g in gs]; K = len(gs); P = np.array([a[0] for a in A]); Nn = np.array([a[1] for a in A]); C = P.reshape(-1, 3); du = np.gradient(P, axis=0) if not closed else (np.roll(P, -1, 0) - np.roll(P, 1, 0)); dv = np.gradient(P, axis=1); ng = np.cross(du, dv); sg = np.sign((ng * Nn).sum()); ng = unit(ng * sg); nn = unit(ng * (1 - soft) + unit(P - CEN) * soft * 0.5 + Nn * soft * 0.5); tri = lambda k: abs((k / rep) % 2 - 1); u0, u1 = COL[col]; U = np.array([[u0 + (u1 - u0) * (0.08 + 0.84 * tri(k))] * m for k in range(K)]); t = np.linspace(0, 1, m); V_ = np.tile(vs[0] + (vs[1] - vs[0]) * t, (K, 1)); AO_ = np.tile(ao[0] + (ao[1] - ao[0]) * np.minimum(1, t * 2.2), (K, 1)); F_ = []
        for k in range(K if closed else K - 1):
            for j in range(m - 1): a, b = k * m + j, ((k + 1) % K) * m + j; F_ += [[a, b, b + 1], [a, b + 1, a + 1]] if sg > 0 else [[a, b + 1, b], [a, a + 1, b + 1]]
        s.push(C, nn.reshape(-1, 3), np.stack([U.ravel(), V_.ravel()], 1), AO_.ravel(), F_, np.repeat(np.array([g.root for g in gs]), m, 0))
    def strand(s, g, m, w, col=2, ao=(0.7, 1.0), taper=(1.0, 0.55), roll=0.0, rise=0.10, curl=0.0, side=0.35, soft=0.45):
        P, N_ = g.at(m); T = unit(np.gradient(P, axis=0)); S_ = unit(np.cross(T, N_)); U_ = np.cross(S_, T); t = np.linspace(0, 1, m)[:, None]; W_ = w * (taper[0] + (taper[1] - taper[0]) * t ** 1.4) * np.minimum(1, 0.5 + t * 3); a = roll + curl * t; S2 = S_ * np.cos(a) + U_ * np.sin(a); U2 = U_ * np.cos(a) - S_ * np.sin(a); C = np.stack([P - S2 * W_ / 2 - U2 * W_ * rise, P + U2 * W_ * rise * 0.6, P + S2 * W_ / 2 - U2 * W_ * rise], 1).reshape(-1, 3); sph = unit(C - CEN); nn = np.repeat(U2, 3, 0) * (1 - soft) + sph * soft + np.tile([-side, 0, side], m)[:, None] * np.repeat(S2, 3, 0); u0, u1 = COL[col]; F_ = []
        for i in range(m - 1):
            for j in range(2): b = i * 3 + j; F_ += [[b, b + 1, b + 4], [b, b + 4, b + 3]]
        F_ = np.array(F_); q = C[F_]; sg = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * nn[F_].mean(1)).sum(); F_ = F_ if sg > 0 else F_[:, ::-1]; tt = np.linspace(0, 1, m); s.push(C, nn, np.stack([np.tile([u0, (u0 + u1) / 2, u1], m), np.repeat(tt, 3)], 1), np.repeat(ao[0] + (ao[1] - ao[0]) * np.minimum(1, tt * 1.8), 3), F_, g.root, top=C[:, 2].max() > 1.752)
    def cap(s, th, uv=5.0, ao=0.80, lump=0.0, vlen=0.115, sink=0.0035):
        """Шапочка на черепе; th(p) — толщина. Пряди карты идут от макушки вниз, край уходит под кожу."""
        na, nr = ((56, 15), (30, 8), (16, 5))[s.q]; crown = unit(np.array([0, 0.42, 0.91])); e1 = np.array([1.0, 0, 0]); e2 = np.cross(crown, e1); C, N_, UV, R_ = [], [], [], []; c0 = cast(crown)
        for i in range(na):
            a = 2 * np.pi * i / na; side = e1 * math.sin(a) + e2 * math.cos(a); lo, hi = 0.15, 2.36
            for _ in range(18):  # угол, на котором луч доходит до линии роста
                mi = (lo + hi) / 2; p = cast(crown * math.cos(mi) + side * math.sin(mi)); lo, hi = (mi, hi) if hz(p) > -0.007 else (lo, mi)
            L = 0
            for j in range(nr + 1): t = (j / nr) ** 0.92; p = cast(crown * math.cos(lo * t) + side * math.sin(lo * t)); _, n, _ = near(p); e_ = float(hz(p)); h = 0.0012 + (th(p) - 0.0012) * smoothstep(-0.002, 0.024, e_) - 0.0030 * smoothstep(-0.002, -0.009, e_); C.append(p + n * h); N_.append(n * 0.6 + unit(p - CEN) * 0.4); UV.append([i, max(min(t * lo * 0.092 / vlen, 1.4) * 0.40 + 0.02, 1.0 - float(smoothstep(-0.006, 0.006, e_)) * 0.62)]); R_.append(p)
        C = np.array(C); K = nr + 1; uv_ = np.array(UV); u0, u1 = COL[3]; per = max(2, int(round(na / (2 * uv)))); uu = np.abs((uv_[:, 0] / per) % 2 - 1); F_ = []
        for i in range(na):
            for j in range(nr): a, b = i * K + j, ((i + 1) % na) * K + j; F_ += [[a, b + 1, b], [a, a + 1, b + 1]]
        F_ = np.array(F_); F_ = F_[hz(np.array(R_)[F_]).max(1) > -0.004]; q = C[F_]; sg = (np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * np.array(N_)[F_].mean(1)).sum(); F_ = F_ if sg > 0 else F_[:, ::-1]; s.push(C, np.array(N_), np.stack([u0 + (u1 - u0) * (0.08 + 0.84 * uu), uv_[:, 1]], 1), ao, F_, np.array(R_), top=np.array(R_)[F_][:, :, 2].min(1) > 1.715)
    def out(s): return dict(v=np.vstack(s.v), n=np.vstack(s.n), uv=np.vstack(s.uv), ao=np.concatenate(s.ao), f=np.vstack(s.f), top=np.concatenate(s.top), r=np.vstack(s.r))
def roots(n, seed, sel, order=None):
    """Равномерные точки на коже внутри линии роста."""
    r = np.random.default_rng(seed); T = tris(hf); T = T[(hz(v[T]).min(1) > -0.004) & (~ears[T].any(1)) & np.array([bool(sel(p)) for p in v[T].mean(1)])]; A = hull[T]; ar = np.linalg.norm(np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]), axis=1); k = r.choice(len(T), n * 14, p=ar / ar.sum()); w = r.dirichlet([1, 1, 1], len(k)); P = (A[k] * w[:, :, None]).sum(1); R_ = math.sqrt(ar.sum() / 2 / n) * 0.80; out = np.empty((0, 3))
    for p in P:
        if len(out) == 0 or ((out - p) ** 2).sum(1).min() > R_ * R_: out = np.vstack([out, p])
        if len(out) >= n: break
    return out if order is None else out[np.argsort([order(p) for p in out])]
def curve(pts, k):
    """Линия корней по опорным точкам: на череп и равномерно."""
    P = np.array([near(p)[0] for p in np.array([[np.interp(t, np.linspace(0, 1, len(pts)), [q[i] for q in pts]) for i in range(3)] for t in np.linspace(0, 1, 60)])]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; x = np.linspace(0, d[-1], k); return np.stack([np.interp(x, d, P[:, i]) for i in range(3)], 1)
def tufts(H_, n, seed, sel, L, fld, lift, w, cols=(1, 2, 3), order=None, ms=(5, 3), jit=0.18, **kw):
    if H_.q == 2: return
    n = n if H_.q == 0 else int(n * 0.36); w = w * (1 if H_.q == 0 else 1.6); rg = np.random.default_rng(seed + 50)
    for p in roots(n, seed, sel, order): j = rg.normal(size=3) * jit; k = rg.uniform(0.8, 1.2); g = trace(p, L(p) * rg.uniform(0.8, 1.15), lambda a, n_, t: np.asarray(fld(a, n_, t, p), float) + j, lambda t: lift(t, p) * k); H_.strand(g, ms[H_.q], w * rg.uniform(0.8, 1.2), int(rg.choice(cols)), roll=rg.normal() * 0.14, **kw)
topk = lambda p: float(smoothstep(1.705, 1.765, p[2])); wave = lambda t: math.sin(min(max(t, 0), 1) * math.pi)
memo = {}
def fan(key, make):
    if key not in memo: memo[key] = make()
    return memo[key]
def pick(gs, q): return gs if q == 0 else gs[::2] + ([gs[-1]] if len(gs) % 2 == 0 else []) if q == 1 else gs[::4] + ([gs[-1]] if (len(gs) - 1) % 4 else [])
def parted(px, zend, h0, h1, front, back, K=25, free=1.655, tuck=0.0, tag=''):
    """Две половины с пробором px: направляющие от пробора через череп вниз. zend(k) — высота конца, front/back — куда ложатся концы (x, y)."""
    def make():
        out = []
        for sd in (1, -1):
            R0 = curve([(px + sd * 0.0015, -0.127, 1.752), (px * 0.95 + sd * 0.0015, -0.085, 1.796), (px * 0.7 + sd * 0.0015, -0.040, 1.80), (px * 0.3 + sd * 0.0015, 0.010, 1.782), (sd * 0.0015, 0.036, 1.735)], K); gs = []
            for k, r in enumerate(R0):
                u = k / (K - 1); tgt = np.array([np.interp(u, [0, 0.25, 0.55, 1], [front[0], front[0] * 1.02, back[0], 0.004]) * sd, np.interp(u, [0, 0.25, 0.55, 1], [front[1], front[1] * 0.4 + back[1] * 0.2, back[1] * 0.85, back[1]]), zend(u)])
                def fld(p, n, t, u=u): s_ = math.sin(min(u * 1.05, 1) * math.pi / 2); lat = np.array([sd * (1 - s_ ** 3), 0.10 + 1.4 * s_ ** 2.4, 0]); return lat * smoothstep(1.66, 1.75, p[2]) + DOWN * (0.10 + 1.0 * smoothstep(1.775, 1.70, p[2])) + np.array([0, 0.30 * (1 - u) * smoothstep(1.74, 1.70, p[2]) * (tgt[1] > p[1]), 0])
                def fall(p, t): d = tgt - p; d[2] = 0; return DOWN + d * np.array([5.0, 5.0, 0]) * smoothstep(1.66, 1.60, p[2])
                L = 0.02 + max(0.05, (r[2] - tgt[2])) * 1.0 + 0.055 * (1 - u) + 0.02 * math.sin(u * math.pi)
                g = trace(r, L * 1.12, fld, lambda t: h0 + (h1 - h0) * float(smoothstep(0, 0.16, t)), free=free, fall=fall); cut_ = np.where(g.P[:, 2] < tgt[2])[0]; e = cut_[0] + 1 if len(cut_) else len(g.P); gs.append(G(g.P[:max(e, 4)], g.N[:max(e, 4)], r))
            # соседние направляющие сглаживаются: полотно без изломов
            A = np.array([np.hstack(g.at(24)) for g in gs])
            for _ in range(4): A[1:-1] = A[1:-1] * 0.5 + (A[:-2] + A[2:]) * 0.25
            if tuck: t = np.linspace(0, 1, 24)[None, :, None]; inw = CEN * [1, 1, 0] - A[:, :, :3] * [1, 1, 0]; A[:, :, :3] += unit(inw) * tuck * smoothstep(0.72, 1.0, t) ** 1.4
            out.append([G(a[:, :3], unit(a[:, 3:]), r) for a, r in zip(A, R0)])
        return out
    return fan(tag + str((px, h0, h1)), make)
def style(name, q):
    H_ = Hair(q); rg = np.random.default_rng(17); M_ = lambda *a: a[q]
    if name == 'buzz': H_.cap(lambda p: 0.0032 + 0.0016 * topk(p), uv=14, ao=0.88)
    if name == 'short':  # короткая стрижка: объём сверху, рваная чёлка вперёд
        H_.cap(lambda p: 0.0040 + 0.0085 * topk(p) + (0.006 * topk(p) if q == 2 else 0), uv=7, ao=0.70)
        tufts(H_, 70, 3, lambda p: p[2] < 1.742 and hz(p) > 0.016, lambda p: 0.030, lambda a, n, t, r: DOWN + np.array([0, 0.45, 0]), lambda t, p: 0.0042 + 0.0014 * t, 0.014, (3, 4), jit=0.06)
        tufts(H_, 230, 5, lambda p: p[2] > 1.728, lambda p: 0.030 + 0.010 * topk(p), lambda a, n, t, r: np.array([0.45 + 0.5 * r[0] / 0.08, -1.0 if r[1] < 0.0 else 0.4, -0.25]), lambda t, p: 0.0065 + 0.0125 * topk(p) * (0.35 + 0.65 * t), 0.0125, (2, 3, 4), lambda p: -p[1], jit=0.22, side=0.14, soft=0.72, ao=(0.80, 1.0))
    if name == 'side':  # косой пробор, верх зачёсан набок
        px = 0.040; H_.cap(lambda p: 0.0012 + (0.0035 + 0.004 * topk(p)) * (float(smoothstep(0.004, 0.030, abs(p[0] - px))) if p[2] > 1.745 and p[1] < 0.02 else 1.0), uv=7, ao=0.66)
        def make(sd):
            R0 = curve([(px, -0.118, 1.7525), (px + 0.001, -0.080, 1.786), (px * 0.85, -0.035, 1.793), (px * 0.45, 0.006, 1.780), (0.002, 0.026, 1.757)], 25); gs = []
            for k, r in enumerate(R0): u = k / 24; big = sd < 0; f = lambda p, n, t, u=u: np.array([sd * (1 - 0.75 * u ** 2), (0.16 + 0.30 * t) * (1 if big else 0.8) + 1.5 * u ** 1.6, -0.35 * t - 0.9 * smoothstep(1.77, 1.72, p[2])]); L = (0.150 - 0.055 * u if big else 0.062 + 0.012 * u); top_h = (0.021 - 0.009 * u) if big else 0.010; gs.append(trace(r, L, f, lambda t, th=top_h, b=big: 0.0035 + (th - 0.0035) * float(smoothstep(0, 0.22, t)) * (1 - (0.70 if b else 0.45) * float(smoothstep(0.55, 1.0, t))), free=1.62))
            return gs
        for sd in (-1, 1): gs = pick(fan(f'side{sd}', lambda: make(sd)), q); H_.sheet(gs, M_(12, 7, 5) if sd < 0 else M_(7, 5, 3), 2, M_(4, 2, 1), ao=(0.60, 1.0)); q < 2 and H_.sheet([G(g.P - g.N * 0.0055, g.N, g.root) for g in gs], M_(9, 5, 3) if sd < 0 else M_(5, 3, 3), 1, M_(4, 2, 1), ao=(0.42, 0.62), t1=0.94)
        tufts(H_, 70, 4, lambda p: p[2] < 1.735 and hz(p) > 0.016, lambda p: 0.030, lambda a, n, t, r: DOWN + np.array([0, 0.5, 0]), lambda t, p: 0.0048 + 0.0012 * t, 0.014, (3, 4), jit=0.06)
        tufts(H_, 46, 6, lambda p: p[2] > 1.745 and p[0] < px - 0.012, lambda p: 0.060, lambda a, n, t, r: np.array([-1.0, 0.35 + 0.9 * smoothstep(-0.05, 0.03, r[1]), -0.4 * t]), lambda t, p: 0.0195 - 0.008 * t, 0.012, (3, 4), jit=0.08)
    if name == 'back':  # зачёс назад с объёмом у лба
        H_.cap(lambda p: 0.0040 + 0.004 * topk(p), uv=7, ao=0.62)
        def make():
            gs = []
            for k in range(33): a = -1.02 + 2.04 * k / 32; b = np.array([math.sin(a), -math.cos(a)]); s_ = abs(a) / 1.02; r = np.array([b[0] * 0.083, -0.045 + b[1] * (0.100 if s_ < 0.6 else 0.100 - 0.012 * (s_ - 0.6)), 1.70]); lo, hi = 1.66, 1.79; r[2] = np.interp(abs(a), HL_A, HL_Z) + 0.002; r = near(r)[0]; f = lambda p, n, t, a=a: np.array([-0.35 * math.sin(a) * (1 - t) - p[0] * 4.0 * t, 1.0, 0.55 * (1 - t) - 1.0 * smoothstep(1.77, 1.70, p[2]) * (t > 0.3)]); gs.append(trace(r, 0.215 - 0.075 * s_ ** 1.5, f, lambda t, s_=s_: 0.0015 + (0.0245 * (1 - s_ ** 2) + 0.0045) * float(smoothstep(0, 0.16, t)) * (1 - 0.62 * float(smoothstep(0.35, 0.95, t))), free=1.62))
            A = np.array([np.hstack(g.at(28)) for g in gs])
            for _ in range(3): A[1:-1] = A[1:-1] * 0.5 + (A[:-2] + A[2:]) * 0.25
            return [G(a[:, :3], unit(a[:, 3:]), g.root) for a, g in zip(A, gs)]
        gs = pick(fan('back', make), q); H_.sheet(gs, M_(15, 8, 5), 2, M_(4, 2, 1), ao=(0.72, 1.0)); q < 2 and H_.sheet([G(g.P - g.N * 0.005, g.N, g.root) for g in gs], M_(10, 5, 3), 1, M_(4, 2, 1), ao=(0.45, 0.62), t0=0.05, t1=0.96)
        tufts(H_, 70, 8, lambda p: p[2] < 1.728 and hz(p) > 0.016, lambda p: 0.032, lambda a, n, t, r: DOWN * 0.7 + np.array([0, 1.0, 0]), lambda t, p: 0.0044 + 0.0012 * t, 0.014, (3, 4), jit=0.06)
        tufts(H_, 40, 9, lambda p: p[2] > 1.752 and p[1] < 0.0, lambda p: 0.075, lambda a, n, t, r: np.array([-0.1 * np.sign(r[0]), 1.0, 0.1 - 0.7 * t]), lambda t, p: 0.0215 * (1 - 0.35 * t) * (1 - 0.35 * (abs(p[0]) / 0.07) ** 2), 0.012, (3, 4), jit=0.10)
    if name in ('long', 'bob'):
        lg = name == 'long'; px = 0.010 if lg else 0.020; H_.cap(lambda p: 0.0012 + (0.0035 + 0.004 * topk(p)) * (float(smoothstep(0.004, 0.034, abs(p[0] - px * float(np.interp(p[1], [-0.12, 0.03], [1, 0]))))) if p[2] > 1.735 else 1.0), uv=6, ao=0.50)
        ze = (lambda u: float(np.interp(u, [0, 0.22, 0.34, 0.5, 0.75, 1], [1.405, 1.395, 1.425, 1.430, 1.375, 1.355]))) if lg else (lambda u: float(np.interp(u, [0, 0.3, 1], [1.560, 1.552, 1.556])))
        fr, bk = ((0.086, -0.088), (0.082, 0.082)) if lg else ((0.076, -0.082), (0.082, 0.052)); tk = 0.0 if lg else 0.020
        for lay, (dh, dz, ao, c, md) in enumerate(((0, 0, (0.66, 1.0), 2, M_(16, 8, 5)), (-0.0065, 0.018, (0.42, 0.60), 1, M_(11, 5, 3)))):
            if lay and q == 2: break
            for gs in parted(px, lambda u, dz=dz: ze(u) + dz, 0.0032 - 0.0012 * lay, 0.0165 + dh, fr, bk, tuck=tk, tag=name + str(lay)): H_.sheet(pick(gs, q), md, c, M_(4, 2, 1), ao=ao)
        if q < 2:
            for si, gs in enumerate(parted(px, ze, 0.0032, 0.0165, fr, bk, tuck=tk, tag=name + '0')):
                n_ = M_(16, 7)
                for i in range(n_): u = (i + rg.uniform(0.2, 0.8)) / n_ * (len(gs) - 1); a, b = gs[int(u)], gs[min(int(u) + 1, len(gs) - 1)]; f = u - int(u); pa, na_ = a.at(20, 0.10, 1.0); pb, nb_ = b.at(20, 0.10, 1.0); P = pa * (1 - f) + pb * f; N_ = unit(na_ * (1 - f) + nb_ * f); t = np.linspace(0, 1, 20)[:, None]; P = P + N_ * (0.0025 + 0.004 * t * rg.random()) + np.array([0, 0, -1.0]) * t ** 3 * rg.uniform(-0.012, 0.016) + unit(np.cross(N_, DOWN)) * np.sin(t * 5 + i) * 0.003; H_.strand(G(P, N_, a.root), M_(13, 7), rg.uniform(0.014, 0.022) * M_(1, 1.5), int(rg.choice([2, 3, 4])), ao=(0.72, 1.0), taper=(0.7, 0.8), rise=0.14)
    if name in ('tail', 'bun'):
        tie = cast([0, 0.86, 0.50]) + np.array([0, 0.010, 0.004]) if name == 'tail' else cast([0, 0.42, 0.90]) + np.array([0, 0.002, 0.008]); H_.cap(lambda p: 0.0030 + 0.002 * topk(p), uv=6, ao=0.55)
        def make():
            gs = []; K = 48
            for i in range(K):
                a = 2 * np.pi * i / K; sa, ca = math.sin(a), -math.cos(a); az_ = abs(math.atan2(sa, -ca)); z = float(np.interp(az_, HL_A, HL_Z)); z = max(z, 1.672) if az_ < 1.52 else z; r = near(np.array([sa * 0.085, -0.045 + ca * 0.098, z + 0.001]))[0]; P, N_ = [], []
                for t in np.linspace(0, 1, 22): d = unit(r - CEN) * (1 - t) + unit(tie - CEN) * t; c = cast(d); n = near(c)[1]; P.append(c + n * (0.0008 + 0.0095 * math.sin(math.pi * min(t * 0.62 + 0.02, 1)) ** 0.8)); N_.append(n)
                P = np.array(P); k = smoothstep(0.80, 1.0, np.linspace(0, 1, 22))[:, None]; P = P * (1 - k) + (tie + (P - tie) * 0.35) * k; gs.append(G(P, np.array(N_), r))
            return gs
        gs = fan(name, make); gs = gs if q == 0 else gs[::M_(1, 2, 4)]; H_.sheet(gs, M_(11, 6, 4), 0, M_(4, 2, 1), ao=(0.86, 0.70), vs=(0.05, 0.60), closed=True, soft=0.45)
        n_ = (54, 22, 10)[q]
        for i in range(n_):
            a = i * 2.399963; r_ = math.sqrt((i + 0.5) / n_)
            if name == 'tail':
                L = 0.285 * rg.uniform(0.80, 1.05); t = np.linspace(0, 1, 14); o2 = np.array([math.cos(a), 0, math.sin(a)]) * r_; sw = (0.010 + 0.024 * np.sin(np.minimum(t * 1.35, 1) * math.pi * 0.72)); P = tie + np.stack([o2[0] * sw + 0.004 * np.sin(t * 5 + i), 0.012 + 0.052 * np.sin(np.minimum(t * 2.4, 1) * math.pi / 2) - 0.034 * np.maximum(t - 0.42, 0) ** 1.2 + o2[2] * sw * 0.75, 0.006 + 0.012 * np.sin(np.minimum(t * 3, 1) * math.pi) - L * t ** 1.25 - np.abs(o2[2]) * 0.004], 1); N_ = unit(np.tile(np.array([o2[0], 0.35 + o2[2], 0.10]), (14, 1))); H_.strand(G(P, N_, tie), (9, 6, 4)[q], (0.020, 0.032, 0.050)[q], (1, 2, 3, 2)[i % 4], ao=(0.62 + 0.38 * r_, 0.70 + 0.30 * r_), taper=(0.9, 0.75), curl=rg.normal() * 0.3)
            else:
                z_ = 1 - 2 * (i + 0.5) / n_; rr = math.sqrt(max(0, 1 - z_ * z_)); up_ = unit(tie - CEN); c = tie + up_ * 0.021; ax_ = np.array([rr * math.cos(a), rr * math.sin(a), z_]); tg_ = unit(np.cross(ax_, up_ + ax_[[1, 2, 0]] * 0.5)); R_ = 0.0355 * (1 + 0.07 * math.sin(i * 1.7)); P = np.array([c + (ax_ * math.cos(b) + tg_ * math.sin(b)) * R_ * (1 - 0.10 * b * b) for b in np.linspace(-0.75, 0.75, 9)]); H_.strand(G(P, unit(P - c), tie), (7, 4, 3)[q], (0.021, 0.032, 0.046)[q], (0, 1, 2)[i % 3], ao=(0.72, 1.0), taper=(1, 0.8), rise=0.16)
        if name == 'tail':  # резинка
            for b in range(8 if q == 0 else 0): a0, a1 = 2 * np.pi * b / 8, 2 * np.pi * (b + 1) / 8; P = np.array([tie + np.array([math.cos(x) * 0.0145, 0.018, math.sin(x) * 0.0135 + 0.004]) for x in np.linspace(a0, a1, 4)]); H_.strand(G(P, unit(P - tie - [0, 0.018, 0.004]), tie), 3, 0.011, 0, ao=(0.35, 0.35), taper=(1, 1))
        if q < 2:  # выпавшие прядки у висков
            for sd in (1, -1):
                for j in range(2): r = near(np.array([sd * (0.070 + 0.003 * j), -0.096 + 0.010 * j, 1.716]))[0]; H_.strand(trace(r, 0.125 - 0.03 * j, lambda p, n, t: DOWN + np.array([0, -0.10, 0]), lambda t: 0.004 + 0.010 * wave(t * 0.8), free=1.67, fall=lambda p, t: DOWN + np.array([-sd * 0.25 * t, -0.12, 0])), (8, 5)[q], 0.0085, 4, taper=(0.8, 0.6))
    if name == 'curly':  # завитки лежат на поверхности розетками
        bump = lambda p: 0.0035 * (math.sin(p[0] * 190 + 1) * math.sin(p[1] * 170) + math.sin(p[2] * 210 + 2)); H_.cap(lambda p: 0.014 + 0.013 * topk(p) + bump(p) + (0.006 if q == 2 else 0), uv=9, ao=0.60, vlen=0.05); n_ = (210, 84, 0)[q]
        for i, p in enumerate(roots(max(n_, 1), 21, lambda p: hz(p) > 0.004)[:n_]):
            c, n, _ = near(p); h0 = 0.013 + 0.015 * topk(p) + rg.uniform(-0.002, 0.004); h0 *= float(smoothstep(-0.004, 0.022, hz(p))) * 0.75 + 0.25; b = rg.uniform(0, 6.28); sg = rg.choice([-1, 1]); t1 = unit(np.cross(n, [0.3, 0.2, 1.0])); t2 = np.cross(n, t1); R_ = rg.uniform(0.0085, 0.0125) * (1 if q == 0 else 1.5); x = np.linspace(0, 5.0 if q == 0 else 4.0, 12)
            if i % 5 in (1, 3):
                L = rg.uniform(0.028, 0.044); g = trace(p, L, lambda a_, n_, t, b=b: DOWN * (0.6 if p[2] < 1.76 else 0.15) + np.array([math.cos(b), math.sin(b), 0]) * 0.7, lambda t: h0 + 0.002, free=1.60, step=0.003); P, N_ = g.at(14); t = np.linspace(0, 1, 14); sd = unit(np.cross(N_, np.gradient(P, axis=0))); a = b + t * L * 330; H_.strand(G(P + sd * (np.sin(a) * 0.0052)[:, None] + N_ * ((np.cos(a) * 0.5 + 0.5) * 0.0065)[:, None], unit(N_ + sd * (np.sin(a) * 0.7)[:, None]), p), (11, 6)[min(q, 1)], (0.0100, 0.0165)[min(q, 1)], int(rg.choice([1, 2, 3])), ao=(0.60, 1.0), taper=(1.0, 0.7), rise=0.2); continue
            rr = R_ * (1.15 - 0.70 * x / x[-1]); ce = c + n * h0 + DOWN * 0.004; P = ce + (t1[None] * np.cos(b + sg * x)[:, None] + t2[None] * np.sin(b + sg * x)[:, None]) * rr[:, None] + n[None] * (0.0015 + 0.0075 * (x / x[-1]))[:, None]; rad = unit(P - ce); H_.strand(G(P, unit(n[None] * 0.75 + rad * 0.65), p), (9, 6)[min(q, 1)], (0.0098, 0.0165)[min(q, 1)], int(rg.choice([0, 1, 2])), ao=(0.62, 1.0), taper=(1.0, 0.7), rise=0.20)
    if name == 'braids':  # тугие косички от лба к затылку
        H_.cap(lambda p: 0.0016, uv=9, ao=0.62)
        for j in range(-4, 5):
            ps = j * 0.265; pts = []
            for f in np.linspace(0.62, 2.95, 34):
                d = np.array([math.sin(ps) * (1 - 0.45 * smoothstep(2.0, 2.95, f)), -math.cos(f) * math.cos(ps), math.sin(f) * math.cos(ps) if f < 1.9 else math.sin(f) * math.cos(ps)]); d = np.array([d[0], d[1], d[2]]); p = cast(d)
                if hz(p) > -0.002 and (not pts or np.linalg.norm(p - pts[-1]) > 0.002): pts.append(p)
            if len(pts) < 5: continue
            N0 = [near(p)[1] for p in pts]; P = [p + n * 0.0048 for p, n in zip(pts, N0)]; e = P[-1]; L = 0.150 - 0.006 * abs(j); 
            for t in np.linspace(0.08, 1, 12): z = e[2] - L * t; p = np.array([e[0] * (1 + 0.12 * t), e[1] + 0.004, z]); c, n, dist = near(p); p = p + n * max(0, 0.011 - dist); p[1] = max(p[1], P[-1][1] - 0.004); P.append(p); N0.append(np.array([0.25 * np.sign(e[0]) * (j != 0), 1.0, 0.0]))
            g = G(P, unit(np.array(N0)), pts[0])
            for w_, rl in ((0.0150, 0.0), (0.0115, 1.35), (0.0115, -1.35)): H_.strand(g, (24, 12, 7)[q], w_ * (1, 1.05, 1.5)[q], 5, ao=(0.9, 1.0), taper=(1.0, 0.72), roll=rl, rise=0.0)
    if name in ('beard', 'must'):
        bd = Zn['beard']; A3 = np.asarray(tris(hf)); lip = smoothstep(0.86, 1.22, np.hypot(v[:, 0] / 0.0290, (v[:, 2] - 1.6040) / 0.0108)); mo = smoothstep(0.037, 0.029, np.abs(v[:, 0])) * smoothstep(1.6120, 1.6155, v[:, 2]) * smoothstep(1.6365, 1.6315, v[:, 2]) * (v[:, 1] < -0.10)
        if name == 'must':  # усы: тонкая оболочка над губой и несколько прядей
            m_ = mo; T = A3[m_[A3].max(1) > 0.06]; ids = np.unique(T); mp = np.full(len(v), -1); mp[ids] = np.arange(len(ids)); p = v[ids]; w_ = m_[ids]; n = Zn['n_m'][ids]; C = p + n * (-0.0012 + 0.0052 * w_)[:, None] + np.array([0, -0.0005, -0.0012]) * w_[:, None]
            H_.push(C, n, np.stack([0.022 + 0.118 * np.clip((p[:, 2] - 1.611) / 0.026, 0, 1), 0.05 + np.abs(p[:, 0]) / 0.038 * 0.42], 1), 0.80 + 0.20 * w_, mp[T], p, top=False); cand = np.nonzero(m_ > 0.55)[0]
            for i in rg.choice(cand, min(len(cand), (34, 12, 0)[q]), replace=False): p = v[i]; g = trace(p, 0.0115, lambda a_, n, t, x=p[0]: np.array([np.sign(x) * 1.0, 0.05, -0.55]), lambda t: 0.0036 + 0.0016 * t, free=1.40, step=0.003); H_.strand(g, 3, (0.0046, 0.0080)[min(q, 1)], int(rg.choice([2, 3])), ao=(0.82, 1.0), taper=(1, 0.4))
        else:  # борода: оболочка по щекам и подбородку, губы открыты
            B_ = np.maximum(bd * lip, mo * 0.9); T = A3[B_[A3].max(1) > 0.14]; ids = np.unique(T); mp = np.full(len(v), -1); mp[ids] = np.arange(len(ids)); p = v[ids]; n = Zn['n_m'][ids]; k_ = smoothstep(0.18, 0.92, B_[ids]); chin = np.exp(-(((p - np.array([0, -0.150, 1.574])) / [0.036, 0.05, 0.024]) ** 2).sum(1)); up = smoothstep(1.600, 1.625, p[:, 2]); C = p + n * (-0.0014 + (0.0074 - 0.0030 * up) * k_ + 0.0070 * chin * k_)[:, None] + np.array([0, -0.001, -0.0055]) * (chin * k_)[:, None]
            H_.push(C, n, np.stack([0.022 + 0.118 * np.abs((p[:, 0] * 15 + 0.35) % 2 - 1), np.clip((1.665 - p[:, 2]) / 0.13, 0, 1) * 0.50 + 0.05], 1), 0.74 + 0.26 * k_ - 0.10 * chin, mp[T], p, top=False); cand = np.nonzero((B_ > 0.45) & (v[:, 2] < 1.612))[0]; pr = np.where(v[cand, 2] < 1.585, 1.0, 0.35)
            for i in rg.choice(cand, min(len(cand), (150, 46, 0)[q]), replace=False, p=pr / pr.sum()): p = v[i]; ch = math.exp(-(p[0] / 0.028) ** 2) * (p[2] < 1.590); g = trace(p, 0.0095 + 0.0075 * ch, lambda a_, n, t, x=p[0]: np.array([0.16 * np.sign(x), -0.16, -1.0]), lambda t, c=ch: 0.0052 + 0.0028 * c + 0.0012 * t, free=1.40, step=0.0035); H_.strand(g, 3, (0.0058, 0.0125)[min(q, 1)] * rg.uniform(0.8, 1.25), int(rg.choice([2, 3, 4])), ao=(0.78, 1.0), taper=(1, 0.35))
    return H_.out()
STY = ['buzz', 'short', 'side', 'long', 'tail', 'curly', 'bob', 'back', 'bun', 'braids', 'beard', 'must']
if __name__ == '__main__':  # каждая причёска — свой файл, поэтому этап можно запускать частями одновременно
    for nm in [a for a in sys.argv[1:] if not a.startswith('-')] or STY:
        res = {}; t1 = time.time()
        for q in range(3):
            if nm == 'must' and q == 2: continue
            h = style(nm, q); r = h['r']; uq, iv = np.unique(np.round(r, 5), axis=0, return_inverse=True); fem = h['v'] + (to_female(uq, 0, push=False) - uq)[iv.ravel()]; z = h['v'][:, 2]; hd = np.where(z < 1.52, smoothstep(1.40, 1.53, z), 1.0); w17 = np.zeros((len(z), 17)); w17[:, BI['head']] = hd; w17[:, BI['neck']] = (1 - hd) * 0.55; w17[:, BI['chest']] = (1 - hd) * 0.45
            for k, x in dict(v=h['v'], f=fem, n=h['n'], nf=h['n'], w=w17, uv=h['uv'], ao=h['ao'], idx=h['f'], top=h['top']).items(): res[f'{k}{q}'] = x
        np.savez(WORK + f'/h_{nm}.npz', **res); log(nm, 'треугольников', [len(res[f'idx{q}']) for q in range(3) if f'idx{q}' in res], round(time.time() - t1, 1), 'с')
