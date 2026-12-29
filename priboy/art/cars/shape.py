"""Инструменты кузовного цеха: гладкие тела из функций расстояния, разрезы по кривым, упрощение, затенение.
Оси как в игре: x вправо, y вверх, z вперёд. Кузов симметричен, поэтому строится половина x ≥ 0."""
import math, os, sys, time, json
import numpy as np
from skimage.measure import marching_cubes
import ctypes as ct
from meshoptimizer._loader import lib as mol
_f = mol.meshopt_simplifyWithAttributes; _p = ct.c_void_p; _z = ct.c_size_t; _f.argtypes = [_p, _p, _z, _p, _z, _z, _p, _z, _p, _z, _p, _z, ct.c_float, ct.c_uint, _p]; _f.restype = _z
WORK = os.environ.get('PRIBOY_WORK', '/tmp/priboy-cars'); os.makedirs(WORK, exist_ok=True)
lerp = lambda a, b, t: a + (b - a) * t
unit = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bell(x, w): return np.exp(-(x / w) ** 2)
def rmax(a, b, r):
    """Пересечение двух тел со скруглённым ребром радиуса r."""
    if np.isscalar(r) and r <= 0: return np.maximum(a, b)
    return np.minimum(np.maximum(a, b), -r) + np.sqrt(np.maximum(a + r, 0) ** 2 + np.maximum(b + r, 0) ** 2)
def rmin(a, b, r): return -rmax(-a, -b, r)
def rmaxs(r, *d):
    o = d[0]
    for q in d[1:]: o = rmax(o, q, r)
    return o

class Curve:
    """Плавная кривая по опорным точкам (кубический B-сплайн). Возвращает вторую координату как функцию первой."""
    def __init__(s, pts, n=1500):
        P = np.asarray(pts, float); s.lo, s.hi = P[0, 0], P[-1, 0]
        if len(P) == 1: s.X, s.Y = np.array([0.0, 1.0]), np.array([P[0, 1]] * 2); return
        Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); m = len(P) - 1; t = np.linspace(0, m - 1e-9, n); i = t.astype(int); u = (t - i)[:, None]; A, B, C, D = (Q[i + k] for k in range(4))
        o = ((1 - u) ** 3 * A + (3 * u ** 3 - 6 * u ** 2 + 4) * B + (-3 * u ** 3 + 3 * u ** 2 + 3 * u + 1) * C + u ** 3 * D) / 6; k = np.argsort(o[:, 0], kind='stable'); s.X, s.Y = o[k, 0], o[k, 1]
    def __call__(s, x): return np.interp(x, s.X, s.Y).astype(np.asarray(x).dtype if np.asarray(x).dtype.kind == 'f' else float)
C = lambda *p: Curve(p)

def loop(pts, r=0.0, n=7):
    """Замкнутый контур: углы скруглены радиусом r (число или список по углам)."""
    P = np.asarray([p[:2] for p in pts], float); m = len(P); R_ = [p[2] if len(p) > 2 else r for p in pts]; o = []
    for i in range(m):
        a, b, c = P[i - 1], P[i], P[(i + 1) % m]; u, v = a - b, c - b; lu, lv = np.linalg.norm(u), np.linalg.norm(v); u, v = u / max(lu, 1e-9), v / max(lv, 1e-9); q = math.acos(np.clip(u @ v, -1, 1)); rr = R_[i]
        if rr <= 1e-5 or q > math.pi - 0.02: o.append(b); continue
        d = min(rr / math.tan(q / 2), lu * 0.49, lv * 0.49); rr = d * math.tan(q / 2); s, e = b + u * d, b + v * d; w = unit(u + v); ce = b + w * (rr / math.sin(q / 2)); a0 = math.atan2(*(s - ce)[::-1]); a1 = math.atan2(*(e - ce)[::-1]); da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
        for t in np.linspace(0, 1, n): o.append(ce + rr * np.array([math.cos(a0 + da * t), math.sin(a0 + da * t)]))
    return np.array(o)
def dense(P, closed=True, h=0.02):
    P = np.asarray(P, float); Q = np.vstack([P, P[:1]]) if closed else P; o = []
    for a, b in zip(Q[:-1], Q[1:]): k = max(1, int(np.linalg.norm(b - a) / h)); o += [a + (b - a) * t for t in np.arange(k) / k]
    if not closed: o.append(Q[-1])
    return np.array(o)
def psdf(P, u, v):
    """Расстояние со знаком до замкнутого контура (внутри минус)."""
    u, v = np.ravel(u).astype(float), np.ravel(v).astype(float); P = np.asarray(P, float); d = np.full(len(u), 1e9); ins = np.zeros(len(u), bool); lo, hi = P.min(0) - 0.12, P.max(0) + 0.12; k = np.where((u > lo[0]) & (u < hi[0]) & (v > lo[1]) & (v < hi[1]))[0]
    if len(k) == 0: return d
    x, y = u[k], v[k]; dd = np.full(len(k), 1e9); c = np.zeros(len(k), bool)
    for a, b in zip(P, np.roll(P, -1, 0)):
        e = b - a; w0, w1 = x - a[0], y - a[1]; t = np.clip((w0 * e[0] + w1 * e[1]) / max(e @ e, 1e-12), 0, 1); dd = np.minimum(dd, (w0 - e[0] * t) ** 2 + (w1 - e[1] * t) ** 2)
        if a[1] != b[1]: q = (a[1] > y) != (b[1] > y); c ^= q & (x < e[0] * (y - a[1]) / (b[1] - a[1] or 1e-12) + a[0])
    d[k] = np.sqrt(dd) * np.where(c, -1, 1); return d

# ---------- сетка по функции расстояния ----------
def surface(f, lo, hi, h, half=True):
    ax = [np.arange(a, b + h, h, dtype='f4') for a, b in zip(lo, hi)]; X, Y, Z = np.meshgrid(*ax, indexing='ij'); D = f(X, Y, Z).astype('f4')
    v, t, _, _ = marching_cubes(D, 0.0, spacing=(h, h, h), gradient_direction='ascent'); v = v + np.array([a[0] for a in ax]); t = t[:, ::-1].astype(int)
    v = project(f, v, half); return v, orient(f, v, t)
def grad(f, v, e=1e-3):
    v = np.asarray(v, float); g = np.stack([f(*(v + d).T) - f(*(v - d).T) for d in np.eye(3) * e], 1); return g / (2 * e)
def project(f, v, half=True, n=4):
    v = np.asarray(v, float).copy(); mid = np.abs(v[:, 0]) < 1e-5
    for _ in range(n): g = grad(f, v); g[mid, 0] = 0 if half else g[mid, 0]; v -= g * (f(*v.T) / np.maximum((g * g).sum(1), 1e-6))[:, None] * 0.9
    if half: v[mid, 0] = 0
    return v
def orient(f, v, t):
    c = v[t].mean(1); n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); k = (n * grad(f, c)).sum(1); return t[:, ::-1] if np.median(np.sign(k)) < 0 else t
def split(v, t, phi, *attrs):
    """Разрезает треугольники вдоль phi = 0. attrs — признаки граней, наследуются."""
    p = np.where(np.abs(phi) < 1e-7, 1e-7, phi); s = p < 0; k = s[t].sum(1); keep = (k == 0) | (k == 3); cut = np.where(~keep)[0]
    if len(cut) == 0: return (v, t) + attrs
    T = t[cut]; one = np.where(k[cut] == 1, True, False); lone = np.array([np.where(s[a] == o)[0][0] for a, o in zip(T, one)]); T = np.stack([T[np.arange(len(T)), (lone + i) % 3] for i in range(3)], 1)
    e = np.concatenate([T[:, [0, 1]], T[:, [0, 2]]]); es = np.sort(e, 1); u, inv = np.unique(es, axis=0, return_inverse=True); inv = inv.ravel(); a, b = u[:, 0], u[:, 1]; w = p[a] / (p[a] - p[b]); nv = v[a] + (v[b] - v[a]) * w[:, None]; ab = len(v) + inv[:len(T)]; ac = len(v) + inv[len(T):]
    n1 = np.stack([T[:, 0], ab, ac], 1); n2 = np.stack([ab, T[:, 1], T[:, 2]], 1); n3 = np.stack([ab, T[:, 2], ac], 1); return (np.vstack([v, nv]), np.vstack([t[keep], n1, n2, n3])) + tuple(np.concatenate([x[keep], x[cut], x[cut], x[cut]]) for x in attrs)
def weld(v, t, *va, tol=1e-6):
    q = np.round(np.hstack([v] + [np.asarray(a, float).reshape(len(v), -1) for a in va]) / tol).astype(np.int64); _, i, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); t = inv[t]; ok = (t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2]); return (v[i], t[ok], ok) + tuple(np.asarray(a)[i] for a in va)
def shatter(v, t, lab):
    """Делит вершины по видам граней, чтобы границы видов стали швами сетки."""
    key = np.stack([t.ravel(), np.repeat(lab, 3)], 1); u, inv = np.unique(key, axis=0, return_inverse=True); return v[u[:, 0]], inv.reshape(-1, 3), u[:, 1]
def thin(v, t, lab, n, target, err=0.02, nw=0.35, opt=0):
    """Упрощает сетку, сохраняя границы видов и плавность нормалей."""
    V, T, L = shatter(v, t, lab); N = n(V, L); idx = np.ascontiguousarray(T.astype('u4').ravel()); at = np.ascontiguousarray(N, dtype='f4'); out = np.zeros(len(idx), 'u4'); p = np.ascontiguousarray(V, dtype='f4')
    w = np.array([nw] * 3, 'f4'); q = lambda a: a.ctypes.data; k = _f(q(out), q(idx), len(idx), q(p), len(p), 12, q(at), 12, q(w), 3, None, int(target) * 3, err, opt, None); T2 = out[:k].reshape(-1, 3).astype(int); use = np.unique(T2); m = np.full(len(V), -1); m[use] = np.arange(len(use)); T2 = m[T2]; return V[use], T2, L[use], N[use]
def borders(t, mask):
    """Граничные рёбра набора граней в порядке обхода."""
    T = t[mask]; e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); s = {(a, b) for a, b in map(tuple, e)}; return np.array([(a, b) for a, b in s if (b, a) not in s], int).reshape(-1, 2)
