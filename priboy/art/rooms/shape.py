"""Простые тела для комнат: скруглённые коробки, точёные вещи, подушки, трубки, листы.

Каждое тело сразу раскладывается на плоские лоскуты с координатами в метрах, поэтому карта света собирается из прямоугольников
без лишних швов, а сетка не требует ручной развёртки. Оси: x вправо, y вверх, z к зрителю.
"""
import math
import numpy as np

TILES = ['plain', 'boards', 'parquet', 'wood', 'tiles', 'checker', 'azulejo', 'carpet', 'fabric', 'quilt', 'damask', 'rug', 'marble', 'wicker', 'brick', 'leather', 'grass', 'paving', 'planks', 'patch']
# сколько метров занимает один повтор рисунка
SPAN = dict(plain=1.6, boards=2.2, parquet=1.9, wood=1.1, tiles=1.2, checker=2.4, azulejo=.8, carpet=.7, fabric=.5, quilt=1.6, damask=1.1, rug=1., marble=1.6, wicker=.5, brick=1.3, leather=.6, grass=1.8, paving=1.8, planks=1.4, patch=1.5)
ON, LAMP, FLAME, SCREEN = 1, 2, 3, 4   # светится всегда; вместе с люстрой; дрожит, как огонь; экран
OWN = dict(checker=.40, azulejo=.62, rug=.30, patch=.34)   # рисунки со своими цветами: какая часть света отражается в среднем


class Mat:
    def __init__(self, c, tile='plain', gloss=.12, emit=0., kind=ON, span=None, turn=False, metal=0):
        h = c.lstrip('#'); self.c = tuple((int(h[i:i + 2], 16) / 255) ** 2.2 * OWN.get(tile, 1.) for i in (0, 2, 4)); self.tile, self.gloss, self.emit, self.kind, self.span, self.turn = TILES.index(tile), gloss, emit, kind if emit else 0, span or SPAN[tile], turn; self.metal = metal


_m = {}
def M(c, tile='plain', gloss=.12, **k):
    if isinstance(c, Mat): return c
    key = (c, tile, gloss, tuple(sorted(k.items())))
    if key not in _m: _m[key] = Mat(c, tile, gloss, **k)
    return _m[key]


class Chart:
    """Лоскут: точки, нормали, развёртка в метрах, рисунок, грани. dens — сколько света ему нужно, show=False — только для расчёта света."""
    __slots__ = ('P', 'N', 'S', 'U', 'F', 'm', 'dens', 'show', 'ghost', 'flat', 'rect')
    def __init__(self, P, N, S, U, F, m, dens=1., show=True, ghost=False, flat=False): self.P, self.N, self.S, self.U, self.F, self.m, self.dens, self.show, self.ghost, self.flat, self.rect = P, N, S, U, F, m, dens, show, ghost, flat, None


def grid_faces(nu, nv):
    i = np.arange(nu - 1); j = np.arange(nv - 1); a = (j[:, None] * nu + i[None]).ravel(); return np.concatenate([np.stack([a, a + 1, a + nu + 1], 1), np.stack([a, a + nu + 1, a + nu], 1)])


class Kit:
    """Собирает лоскуты. Стек положений: вещи строятся у нуля и переносятся целиком."""
    def __init__(self, seed=1): self.ch = []; self.st = [np.eye(4)]; self.r = np.random.default_rng(seed); self.solids = []; self.dens = 1.; self.show = True; self.ghost = False; self.flat = False

    # ── положения ──
    class _At:
        def __init__(s, k, T): s.k, s.T = k, T
        def __enter__(s): s.k.st.append(s.k.st[-1] @ s.T)
        def __exit__(s, *a): s.k.st.pop()
    def at(self, x=0., y=0., z=0., yaw=0., pitch=0., roll=0., s=1.):
        cy, sy, cx, sx, cz, sz = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
        Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]); X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]); Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]]); T = np.eye(4); T[:3, :3] = Y @ X @ Z * s; T[:3, 3] = (x, y, z); return Kit._At(self, T)
    def mode(self, **q):
        k = self; old = {a: getattr(k, a) for a in q}
        class C:
            def __enter__(s): [setattr(k, a, v) for a, v in q.items()]
            def __exit__(s, *a): [setattr(k, a, v) for a, v in old.items()]
        return C()
    def pt(self, x, y, z): return tuple((self.st[-1] @ np.array([x, y, z, 1.]))[:3])
    def yaw(self): T = self.st[-1]; return math.atan2(T[0, 2], T[2, 2])
    def solid(self, x, z, w, d, h=1., soft=0):
        """Преграда для шага: середина, ширина, глубина, высота. soft — мягкая, шума не будет."""
        X, _, Z = self.pt(x, 0, z); s = np.linalg.norm(self.st[-1][:3, 0]); self.solids.append([X, Z, w / 2 * s, d / 2 * s, self.yaw(), h * s + self.pt(0, 0, 0)[1], soft])

    def add(self, P, N, S, U, F, m, dens=1.):
        m = M(m); T = self.st[-1]; R = T[:3, :3]; P = np.asarray(P, float).reshape(-1, 3); N = np.asarray(N, float).reshape(-1, 3); S = np.asarray(S, float).reshape(-1, 2); U = np.asarray(U, float).reshape(-1, 2); F = np.asarray(F, int).reshape(-1, 3); s = np.linalg.norm(R[:, 0])
        P = P @ R.T + T[:3, 3]; N = N @ R.T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]; g = np.cross(b - a, c - a); ar = np.linalg.norm(g, axis=1); F = F[ar > 1e-10]; g = g[ar > 1e-10]
        if not len(F): return
        f = (g * N[F].mean(1)).sum(1) < 0; F[f] = F[f][:, ::-1]
        o = self.r.random(2) if m.tile not in (TILES.index('rug'), TILES.index('patch')) else (0, 0); U = (U[:, ::-1] if m.turn else U) * s / m.span + np.round(np.asarray(o) * 64) / 64
        self.ch.append(Chart(P, N, S * s, U, F, m, dens * self.dens, self.show, self.ghost, self.flat))

    # ── тела ──
    def face(self, o, a, b, n, r, m, dens=1., g=(1, 1), ends=(1, 1, 1, 1)):
        """Грань коробки: o — середина, a и b — полуоси, n — наружу; кромка скруглена на r. ends — у каких краёв есть кромка."""
        o, a, b, n = map(np.asarray, (o, a, b, n)); A, B = np.linalg.norm(a), np.linalg.norm(b); ua, ub = a / max(A, 1e-9), b / max(B, 1e-9)
        def line(L, e0, e1, k):
            q = [(-L + r * e0 + (2 * L - r * (e0 + e1)) * i / k, 0.) for i in range(k + 1)]
            return ([(-L + r, -1.)] if r and e0 else []) + q + ([(L - r, 1.)] if r and e1 else [])
        la, lb = line(A, ends[0], ends[1], g[0]), line(B, ends[2], ends[3], g[1]); P, N, S, U = [], [], [], []; k = math.pi / 4 * r
        for q, eb in lb:
            for p, ea in la:
                d = n + ua * ea + ub * eb; d = d / np.linalg.norm(d); P.append(o - n * r + ua * p + ub * q + d * r); N.append(d); st = (p + ea * k, q + eb * k); S.append(st); U.append(st)
        self.add(P, N, S, U, grid_faces(len(la), len(lb)), m, dens)

    def box(self, x, y, z, w, h, d, m, r=0., yaw=0., rx=0., rz=0., top=None, dens=1., only=None, g=1, front=None):
        """Коробка на полу: точка — середина основания. only — какие грани нужны: r l t b f k (право, лево, верх, низ, перёд, зад)."""
        r = min(r, w * .49, h * .49, d * .49)
        with self.at(x, y + h / 2, z, yaw, rx, rz):
            W, H, D = w / 2, h / 2, d / 2; X, Y, Z = np.eye(3)
            for c, o, a, b, n, L in (('r', (W, 0, 0), Z * D, Y * H, X, (d, h)), ('l', (-W, 0, 0), Z * D, Y * H, -X, (d, h)), ('t', (0, H, 0), X * W, Z * D, Y, (w, d)), ('b', (0, -H, 0), X * W, Z * D, -Y, (w, d)), ('f', (0, 0, D), X * W, Y * H, Z, (w, h)), ('k', (0, 0, -D), X * W, Y * H, -Z, (w, h))):
                if only and c not in only: continue
                q = top if c == 't' and top is not None else front if c == 'f' and front is not None else m; t = M(q); s = L[0] < L[1] and t.tile in (1, 3, 18)   # волокна дерева — вдоль длинной стороны
                if s: a, b = b, a; L = L[::-1]
                self.face(o, a, b, n, r, q, dens, (max(1, round(L[0] * g / 1.2)) if g > 1 else 1, max(1, round(L[1] * g / 1.2)) if g > 1 else 1))

    def quad(self, a, b, c, d, m, uv=None, dens=1., n=None, nu=1, nv=1):
        """Четырёхугольник по обходу. uv — рисунок целиком от 0 до 1 вместо повтора."""
        a, b, c, d = map(np.asarray, (a, b, c, d)); N = np.cross(b - a, d - a) if n is None else np.asarray(n, float); N = N / np.linalg.norm(N); w, h = np.linalg.norm(b - a), np.linalg.norm(d - a); P, S, U = [], [], []; t = M(m)
        for j in range(nv + 1):
            for i in range(nu + 1): u, v = i / nu, j / nv; P.append((a * (1 - u) + b * u) * (1 - v) + (d * (1 - u) + c * u) * v); S.append((u * w, v * h)); U.append((u * t.span, v * t.span) if uv else (u * w, v * h))
        self.add(P, [N] * len(P), S, U, grid_faces(nu + 1, nv + 1), m, dens)

    def lathe(self, x, y, z, prof, m, n=16, dens=1., sx=1., sz=1., arc=math.tau):
        """Точёная вещь: профиль — пары (радиус, высота) снизу вверх; пара (r, h, 1) — острая кромка."""
        p = [(*q, 0)[:3] if len(q) == 2 else q for q in prof]; segs = [[]]
        for q in p:
            segs[-1].append(q[:2])
            if q[2] and len(segs[-1]) > 1: segs.append([q[:2]])
        with self.at(x, y, z):
            for s in segs:
                if len(s) < 2: continue
                s = np.array(s, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(s, axis=0), axis=1))]); t = np.gradient(s, axis=0) if len(s) > 2 else np.repeat(s[1:] - s[:1], 2, 0); nr, ny = t[:, 1], -t[:, 0]; R = s[:, 0].max(); P, N, S, U = [], [], [], []
                for j in range(len(s)):
                    for i in range(n + 1):
                        a = arc * i / n - math.pi * .25 - (arc == math.tau) * math.pi; c, q = math.cos(a), math.sin(a); P.append((c * s[j, 0] * sx, s[j, 1], q * s[j, 0] * sz)); N.append((c * nr[j] / sx, ny[j], q * nr[j] / sz)); S.append((arc * R * i / n, L[j])); U.append((arc * R * i / n, L[j]))
                self.add(P, N, S, U, grid_faces(n + 1, len(s)), m, dens)
    def disc(self, x, y, z, r, m, n=16, up=1, dens=1., r2=0., uv=False):
        a = np.arange(n) / n * math.tau; c, s = np.cos(a) * r, np.sin(a) * r; P = np.stack([x + c, np.full(n, y), z + s], 1)
        t = M(m); q = np.stack([c, s], 1); self.add(P, [(0, up, 0)] * n, q, (q / r / 2 + .5) * t.span if uv else q, [(0, i, i + 1) for i in range(1, n - 1)], m, dens)
    def cyl(self, x, y, z, r, h, m, r2=None, n=14, bev=0., top=None, dens=1., bottom=False):
        r2 = r if r2 is None else r2; b = min(bev, h * .4, r2 * .6)
        self.lathe(x, y, z, [(r, 0), (r2, h - b)] + ([(r2 - b * .3, h - b * .3), (r2 - b, h)] if b else []), m, n, dens); self.disc(x, y + h, z, r2 - b, top or m, n, 1, dens)
        if bottom: self.disc(x, y, z, r, m, n, -1, dens)
    def ball(self, x, y, z, r, m, n=14, k=8, sy=1., sx=1., sz=1., dens=1.):
        a = [(math.sin(math.pi * i / k) * r, -math.cos(math.pi * i / k) * r * sy) for i in range(k + 1)]; self.lathe(x, y, z, a, m, n, dens, sx, sz)
    def tube(self, pts, r, m, n=6, dens=1., r1=None, cap=False):
        P0 = np.asarray(pts, float); K = len(P0); T = np.gradient(P0, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True); u = np.cross(T[0], (0, 1, 0) if abs(T[0][1]) < .9 else (1, 0, 0)); u /= np.linalg.norm(u); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P0, axis=0), axis=1))]); P, N, S, U = [], [], [], []
        for j in range(K):
            u = u - T[j] * (u @ T[j]); u /= np.linalg.norm(u); v = np.cross(T[j], u); q = r if r1 is None else r + (r1 - r) * j / (K - 1)
            for i in range(n + 1): a = math.tau * i / n; d = u * math.cos(a) + v * math.sin(a); P.append(P0[j] + d * q); N.append(d); S.append((math.tau * r * i / n, L[j])); U.append((L[j], math.tau * r * i / n))
        self.add(P, N, S, U, grid_faces(n + 1, K), m, dens)
        if cap: [self.ball(*P0[i], r if r1 is None or i == 0 else r1, m, n, 4, dens=dens) for i in (0, -1)]
    def rod(self, a, b, r, m, n=6, dens=.7): self.tube([a, b], r, m, n, dens)
    def pillow(self, x, y, z, w, h, d, m, yaw=0., rx=0., rz=0., k=7, p=2.6, dens=1.):
        """Подушка: мягкое тело с острыми уголками."""
        with self.at(x, y + h / 2, z, yaw, rx, rz):
            g = np.sin(np.linspace(-1, 1, k) * math.pi / 2); X, Z = np.meshgrid(g, g); pin = 1 - .09 * (1 - X ** 2) * Z ** 2 - .09 * (1 - Z ** 2) * X ** 2; H = np.clip((1 - np.abs(X) ** p) * (1 - np.abs(Z) ** p), 0, 1) ** .42
            for s in (1, -1): self.sheet(np.stack([X * w / 2 * pin, H * h / 2 * s, Z * d / 2 * pin], -1), m, dens, up=s)
    def sheet(self, P, m, dens=1., up=1, uv=None, flip=False):
        """Гладкий лист по сетке точек [ряд, столбец]."""
        P = np.asarray(P, float); nv, nu = P.shape[:2]; a = np.gradient(P, axis=1); b = np.gradient(P, axis=0); N = np.cross(b, a); N *= -1 if (N[..., 1].sum() * up < 0) != flip else 1
        su = np.concatenate([np.zeros((nv, 1)), np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2), 1)], 1); sv = np.concatenate([np.zeros((1, nu)), np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2), 0)], 0); S = np.stack([np.repeat(np.linspace(0, su[:, -1].max(), nu)[None], nv, 0), np.repeat(np.linspace(0, sv[-1].max(), nv)[:, None], nu, 1)], -1); t = M(m)
        U = np.stack(np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)), -1) * t.span if uv else S
        self.add(P, N, S, U, grid_faces(nu, nv), m, dens)
    def prism(self, poly, d, m, r=0., side=None, dens=1., back=True):
        """Плоская фигура толщиной d: контур (x, y) против часовой, лицо смотрит на +z, спинка на z = 0."""
        q = np.asarray(poly, float); K = len(q); a2 = np.roll(q, -1, 0); area = (q[:, 0] * a2[:, 1] - a2[:, 0] * q[:, 1]).sum()
        if area < 0: q = q[::-1]
        e = np.roll(q, -1, 0) - q; e /= np.linalg.norm(e, axis=1, keepdims=True) + 1e-12; n = np.stack([e[:, 1], -e[:, 0]], 1); vn = n + np.roll(n, 1, 0); vn /= np.linalg.norm(vn, axis=1, keepdims=True) + 1e-12; ins = q - vn * r; T = ear(ins)
        self.add(np.c_[ins, np.full(K, d)], [(0, 0, 1)] * K, ins, ins, T, m, dens)
        if back: self.add(np.c_[ins, np.zeros(K)], [(0, 0, -1)] * K, ins, ins, T, m, dens)
        sm = (n * np.roll(n, 1, 0)).sum(1) > .5; P, N, S, U, F = [], [], [], [], []; o = 0.; prof = [(r, 0., -.7), (0., r, 0.), (0., d - r, 0.), (r, d, .7)] if r else [(0., 0., 0.), (0., d, 0.)]
        for i in range(K):
            j = (i + 1) % K; L = np.linalg.norm(q[j] - q[i]); b = len(P)
            for t, v in ((i, vn[i] if sm[i] else n[i]), (j, vn[j] if sm[j] else n[i])):
                w = o + (L if t != i else 0)
                for ri, z, nz in prof: c = q[t] - vn[t] * ri; P.append((c[0], c[1], z)); N.append((v[0], v[1], nz)); S.append((w, z)); U.append((w, z))
            h = len(prof)
            for k in range(h - 1): F += [(b + k, b + h + k, b + h + k + 1), (b + k, b + h + k + 1, b + k + 1)]
            o += L
        self.add(P, N, S, U, F, side or m, dens)


def ear(q):
    """Триангуляция простого контура отрезанием ушей."""
    ix = list(range(len(q))); T = []; X = lambda a, b, c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); guard = 0
    while len(ix) > 3 and guard < 4000:
        guard += 1; done = False
        for k in range(len(ix)):
            i, j, l = ix[k - 1], ix[k], ix[(k + 1) % len(ix)]; a, b, c = q[i], q[j], q[l]
            if X(a, b, c) <= 1e-12: continue
            if any(t not in (i, j, l) and X(a, b, q[t]) >= 0 and X(b, c, q[t]) >= 0 and X(c, a, q[t]) >= 0 for t in ix): continue
            T.append((i, j, l)); ix.pop(k); done = True; break
        if not done: ix.pop(0)
    if len(ix) == 3: T.append(tuple(ix))
    return T


def pack(rects, W, H, pad):
    """Полки: прямоугольники по убыванию высоты. Возвращает места или None, если не влезло."""
    o = sorted(range(len(rects)), key=lambda i: (-rects[i][1], -rects[i][0])); out = [None] * len(rects); x = y = h = 0; free = []
    for i in o:
        w, q = rects[i][0] + pad * 2, rects[i][1] + pad * 2; put = None
        for f in free:   # остаток над низкими соседями по полке
            if w <= f[2] and q <= f[3]: put = (f[0], f[1]); f[0] += w; f[2] -= w; break
        if put is None:
            if x + w > W:
                y += h; x = 0; h = 0
            if h == 0: h = q
            if w > W or y + q > H: return None
            put = (x, y)
            if h - q > 3: free.append([x, y + q, w, h - q])
            x += w
        out[i] = (put[0] + pad, put[1] + pad)
    return out
