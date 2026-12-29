"""Отделка: разрез по швам, развёртка из координат выкройки, запекание складок, уровни детализации."""
from sew import *
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as ndi

UNIT = 256                      # клетка атласа, пикс
TOP = (768, 512); LOW = (512, 512)
R_FRONT, R_BACK, R_SLV, R_STRIP = (0, 104, 288, 408), (288, 104, 288, 408), (576, 0, 192, 512), (0, 0, 576, 104)
R_LF, R_LB = (0, 0, 256, 512), (256, 0, 256, 512)

# ---------- разрез сетки по нулевой линии поля ----------
def cut(A, T, s, mask=None, eps=1e-4):
    """A — признаки вершин (N,K), T — треугольники, s — поле. Делит рёбра, где поле меняет знак."""
    s = np.where(np.abs(s) < eps, 0.0, s); T = np.asarray(T); m = np.ones(len(T), bool) if mask is None else mask; new = []; idx = {}; n0 = len(A); S = s[T]
    cand = np.where(m & (S.min(1) < 0) & (S.max(1) > 0))[0]
    for t in cand:
        a = T[t]
        for i in range(3):
            p, q = int(a[i]), int(a[(i + 1) % 3])
            if s[p] * s[q] < 0:
                k = (p, q) if p < q else (q, p)
                if k not in idx: u = s[k[0]] / (s[k[0]] - s[k[1]]); idx[k] = n0 + len(new); new.append(A[k[0]] * (1 - u) + A[k[1]] * u)
    if not idx: return A, T, s
    out = []; e = lambda p, q: idx.get((p, q) if p < q else (q, p))
    for a in T:
        a = [int(x) for x in a]; c = [e(a[0], a[1]), e(a[1], a[2]), e(a[2], a[0])]; n = sum(x is not None for x in c)
        if n == 0: out.append(a); continue
        if n == 1:
            i = next(i for i in range(3) if c[i] is not None); p, q, r = a[i], a[(i + 1) % 3], a[(i + 2) % 3]; out += [[p, c[i], r], [c[i], q, r]]
        elif n == 2:
            i = next(i for i in range(3) if c[i] is None); p, q, r = a[i], a[(i + 1) % 3], a[(i + 2) % 3]; x, y = c[(i + 1) % 3], c[(i + 2) % 3]; out += [[x, r, y], [p, q, x], [p, x, y]]
        else: out += [[a[0], c[0], c[2]], [c[0], a[1], c[1]], [c[2], c[1], a[2]], [c[0], c[1], c[2]]]
    return np.vstack([A, np.array(new)]), np.array(out, 'i'), np.concatenate([s, np.zeros(len(new))])

# ---------- координаты выкройки ----------
_zs = np.linspace(0.05, 1.56, 90)
def _slices():
    aw = M.w[:, [BI[n] for n in ('armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'fingL', 'fingR', 'tipL', 'tipR', 'thumbL', 'thumbR')]].sum(1); sy, hw, fr, bk = [], [], [], []
    for z in _zs:
        p = M.v[(np.abs(M.v[:, 2] - z) < 0.016) & (aw < 0.5)]; w = np.abs(p[:, 0]).max(); q = p[np.abs(p[:, 0]) > w * 0.95]; sy.append(q[:, 1].mean()); hw.append(w); fr.append(p[:, 1].min()); bk.append(p[:, 1].max())
    g = lambda a, s=2.0: ndi.gaussian_filter1d(np.array(a), s, mode='nearest'); return g(sy), g(hw), g(fr), g(bk)
_sy, _hw, _fr, _bk = _slices()
side_y = lambda z: np.interp(z, _zs, _sy); half_w = lambda z: np.interp(z, _zs, _hw)
ARM_P = np.array([M.j['armL'][0] + 0.020, M.j['armL'][2]]); ARM_N = np.array([0.955, 0.297])
s_arm = lambda p: (np.abs(p[:, 0]) - ARM_P[0]) * ARM_N[0] + (p[:, 2] - ARM_P[1]) * ARM_N[1]
PIT = 1.33
def top_uv(p, chart, meta):
    """Координаты в долях прямоугольника детали. chart: 0 перёд, 1 спинка, 2 рукав."""
    z = p[:, 2]; yy = p[:, 1] - side_y(z)
    if chart < 2:
        d = np.maximum(np.where(chart == 0, side_y(z) - np.interp(z, _zs, _fr), np.interp(z, _zs, _bk) - side_y(z)), 0.03); ph = np.arctan2(np.abs(p[:, 0]) / half_w(z), np.maximum(np.abs(yy), 0) / d) / (np.pi / 2); k = smoothstep(PIT - 0.09, PIT + 0.05, z); u = ph * (1 - k) + np.minimum(np.abs(p[:, 0]) / 0.205, 1.12) * k
        w = smoothstep(PIT + 0.03, PIT + 0.11, z); vv = z + w * 0.55 * (0.09 - np.abs(yy)); sx = np.sign(p[:, 0]) * (1 if chart == 0 else -1); return np.stack([0.5 + 0.5 * np.clip(u, 0, 1.12) / 1.12 * sx * 0.985, (vv - meta['z0']) / (meta['z1'] - meta['z0'])], 1)
    S = p[:, 0] > 0; t = np.where(S, 0.0, 0.0); a = np.zeros(len(p))
    for sd, m in (('L', S), ('R', ~S)):
        if m.any(): q = arm_param(M, p[m], sd); t[m] = q[0]; a[m] = q[1]
    return np.stack([a / np.pi, (t - meta['t0']) / (meta['t1'] - meta['t0'])], 1)
CROTCH = 0.475 * 1.8
def low_uv(p, chart, meta):
    """chart: 0 перёд, 1 зад. Половины зеркальны, поэтому берётся |x|."""
    z = p[:, 2]; ax, ay = leg_axis(M, z, 'L'); x = np.abs(p[:, 0]); sgn = -1 if chart == 0 else 1
    yb = p[:, 1] - side_y(np.maximum(z, CROTCH)); db = np.where(chart == 0, side_y(z) - np.interp(z, _zs, _fr), np.interp(z, _zs, _bk) - side_y(z)); body = np.arctan2(x / half_w(z), np.maximum(sgn * yb, 0) / np.maximum(db, 0.04)) / (np.pi / 2)
    leg = np.arctan2(np.maximum(sgn * (p[:, 1] - ay), 0), -(x - ax)) / np.pi; leg = np.where((x - ax) > 0, np.arctan2(np.maximum(sgn * (p[:, 1] - ay), 1e-4), -(x - ax)) / np.pi, leg); k = smoothstep(CROTCH - 0.03, CROTCH + 0.07, z); return np.stack([leg * (1 - k) + body * k, (z - meta['z0']) / (meta['z1'] - meta['z0'])], 1)
s_low = lambda p: np.where(p[:, 2] > CROTCH, p[:, 1] - side_y(p[:, 2]), p[:, 1] - (leg_axis(M, p[:, 2], 'L')[1] * smoothstep(CROTCH, CROTCH - 0.05, p[:, 2]) + side_y(np.maximum(p[:, 2], CROTCH)) * (1 - smoothstep(CROTCH, CROTCH - 0.05, p[:, 2]))))
def px(rect, uv): x, y, w, h = rect; return np.stack([x + uv[:, 0] * w, y + (1 - uv[:, 1]) * h], 1)

def chart_top(A, T, meta):
    """A[:,0:3] — координаты выкройки. Возвращает (A, треугольники, номер детали)."""
    A, T, _ = cut(A, T, s_arm(A)); arm = s_arm(A[T].mean(1)) > 0; A, T, _ = cut(A, T, A[:, 1] - side_y(A[:, 2]), ~arm); arm = s_arm(A[T].mean(1)) > 0
    inner = np.zeros(len(A)); 
    for sd in 'LR': m = (A[:, 0] > 0) == (sd == 'L'); q = arm_param(M, A[m][:, :3], sd); inner[m] = np.where(np.abs(q[1]) > np.pi / 2, np.sin(q[1]) * q[2], np.sign(q[1]) * q[2])
    big = np.abs(inner)[T].max(1) < 0.09; ang = np.zeros(len(A))
    for sd in 'LR': m = (A[:, 0] > 0) == (sd == 'L'); ang[m] = arm_param(M, A[m][:, :3], sd)[1]
    back = (np.abs(ang[T]) > np.pi / 2).all(1); A, T, _ = cut(A, T, inner, arm & back & big); c = A[T].mean(1); arm = s_arm(c) > 0; return A, T, np.where(arm, 2, np.where(c[:, 1] < side_y(c[:, 2]), 0, 1))
def chart_low(A, T, meta):
    A, T, _ = cut(A, T, A[:, 0]); A, T, _ = cut(A, T, s_low(A)); c = A[T].mean(1); return A, T, np.where(s_low(c) < 0, 0, 1)
def corner_uv(A, T, ch, meta, kind):
    """Координаты в пикселях плитки для каждого угла треугольника."""
    UV = np.zeros((len(T), 3, 2)); p = A[:, :3]
    for c in np.unique(ch):
        q = ch == c; ids = T[q].ravel()
        if kind == 'top':
            uv = top_uv(p[ids], c, meta).reshape(-1, 3, 2)
            if c == 2:
                m = uv[:, :, 0]; mid = np.median(m, 1); wrap = (m.max(1) - m.min(1)) > 1.0; ref = np.where(np.abs(m).min(1) > 0, np.sign(np.sum(np.where(np.abs(m) < 0.995, m, 0), 1)), 1); w = wrap[:, None] & (np.sign(m) != ref[:, None]); uv[:, :, 0] = np.where(w, m + 2 * ref[:, None], m); uv[:, :, 0] = np.clip(0.5 + 0.5 * uv[:, :, 0] * 0.98, 0.004, 0.996)
            UV[q] = px((R_FRONT, R_BACK, R_SLV)[c], uv.reshape(-1, 2)).reshape(-1, 3, 2)
        else: UV[q] = px((R_LF, R_LB)[c], low_uv(p[ids], c, meta) * [0.985, 1] + [0.0075, 0]).reshape(-1, 3, 2)
    return UV

# ---------- растеризация в развёртку ----------
def raster(size, UV, vals, skip=None):
    """UV (T,3,2) в пикселях, vals (T,3,K). Возвращает картинку (h,w,K) и маску."""
    w, h = size; K = vals.shape[2]; img = np.zeros((h, w, K), 'f'); ok = np.zeros((h, w), bool)
    for t in range(len(UV)):
        if skip is not None and skip[t]: continue
        a, b, c = UV[t]; x0 = max(int(np.floor(min(a[0], b[0], c[0]) - 0.5)), 0); x1 = min(int(np.ceil(max(a[0], b[0], c[0]) + 0.5)), w); y0 = max(int(np.floor(min(a[1], b[1], c[1]) - 0.5)), 0); y1 = min(int(np.ceil(max(a[1], b[1], c[1]) + 0.5)), h)
        if x1 <= x0 or y1 <= y0: continue
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-9: continue
        X = np.arange(x0, x1) + 0.5; Y = (np.arange(y0, y1) + 0.5)[:, None]; l0 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / d; l1 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / d; l2 = 1 - l0 - l1; m = (l0 >= -0.02) & (l1 >= -0.02) & (l2 >= -0.02)
        if not m.any(): continue
        r = img[y0:y1, x0:x1]; r[m] = (l0[..., None] * vals[t, 0] + l1[..., None] * vals[t, 1] + l2[..., None] * vals[t, 2])[m]; ok[y0:y1, x0:x1] |= m
    return img, ok
def fill(img, ok):
    """Продолжает края деталей наружу, чтобы при уменьшении не лезла чернота."""
    if ok.all(): return img
    _, (iy, ix) = ndi.distance_transform_edt(~ok, return_indices=True); return img[iy, ix]
def vnormals(v, T):
    f = np.cross(v[T[:, 1]] - v[T[:, 0]], v[T[:, 2]] - v[T[:, 0]]); n = np.zeros_like(v)
    for k in range(3): np.add.at(n, T[:, k], f)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
def tangents(v, T, UV):
    """Касательный базис на треугольник в осях развёртки (u вправо, v вверх)."""
    e1 = v[T[:, 1]] - v[T[:, 0]]; e2 = v[T[:, 2]] - v[T[:, 0]]; d1 = UV[:, 1] - UV[:, 0]; d2 = UV[:, 2] - UV[:, 0]; d1 = d1 * [1, -1]; d2 = d2 * [1, -1]; r = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; r = np.where(np.abs(r) < 1e-12, 1e-12, r); t = (e1 * d2[:, 1:2] - e2 * d1[:, 1:2]) / r[:, None]; b = (e2 * d1[:, 0:1] - e1 * d2[:, 0:1]) / r[:, None]; return t, b
_dirs = None
def ao(v, n, occ, rays=40, dist=0.35):
    """Затенение вершин лучами; occ — список деревьев BVH."""
    global _dirs
    if _dirs is None: i = np.arange(rays) + 0.5; z = np.sqrt(1 - i / rays); a = np.pi * (1 + 5 ** 0.5) * i; _dirs = np.stack([np.cos(a) * np.sqrt(1 - z * z), np.sin(a) * np.sqrt(1 - z * z), z], 1)
    out = np.empty(len(v)); up = np.where(np.abs(n[:, 2:3]) < 0.9, [[0, 0, 1.0]], [[1.0, 0, 0]]); t = np.cross(up, n); t /= np.linalg.norm(t, axis=1, keepdims=True); b = np.cross(n, t)
    for i in range(len(v)):
        D = _dirs @ np.stack([t[i], b[i], n[i]]); o = Vector(v[i] + n[i] * 0.003); s = 0.0
        for d in D:
            q = Vector(d); hit = 9.0
            for tr in occ:
                r = tr.ray_cast(o, q, dist)[3]
                if r is not None and r < hit: hit = r
            s += 1.0 if hit > 1 else min(1.0, (hit / dist)) ** 0.7
        out[i] = s / len(D)
    return out
def subdiv(o, n=1):
    c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); q = c.modifiers.new('s', 'SUBSURF'); q.levels = n; m = evaluated(c); drop(c); return m
def welded(A, T, ch, UV, extra=None):
    """Собирает вершины: одна на пару (вершина, координаты развёртки)."""
    key = {}; idx = np.empty((len(T), 3), 'i'); src = []; uv = []
    for t in range(len(T)):
        for k in range(3):
            q = (int(T[t, k]), int(round(UV[t, k, 0] * 8)), int(round(UV[t, k, 1] * 8)))
            if q not in key: key[q] = len(src); src.append(q[0]); uv.append(UV[t, k])
            idx[t, k] = key[q]
    return np.array(src, 'i'), np.array(uv), idx

# ---------- посадка ----------
_axis = {}
def collar(v, k, name=''):
    """Подтягивает ворот к шее: у тела проём шире, чем нужно."""
    if name not in ('shirt', 'jacket', 'suit', 'puffer'): return v
    B_ = M if k == 'm' else W; T_ = _axis.setdefault(k, bvhtree.BVHTree.FromPolygons([tuple(p) for p in B_.v], FACES)); z1 = 1.0 if k == 'm' else 1.507 / 1.598; c = np.array([0, -0.012 if k == 'm' else -0.010]); out = v.copy(); s_ = v @ (HN) - (HP * z1) @ HN; idx = np.nonzero((s_ > 0.0) & (np.abs(v[:, 0]) < 0.16) & (v[:, 2] > 1.38 * z1))[0]
    for i in idx:
        d = v[i, :2] - c; r = np.linalg.norm(d); d = d / max(r, 1e-6); h = T_.ray_cast(Vector((c[0], c[1], max(v[i, 2], 1.475 * z1))), Vector((d[0], d[1], 0.0)), 0.2)
        if h[0] is None: continue
        t = float(smoothstep(0.004, 0.050, s_[i])); want = h[3] + 0.016; out[i, :2] = c + d * (r + (min(want, r) - r) * 0.72 * t)
    return out
HP = np.array([0, -0.02, 1.431]); HN = np.array([0, -0.55, 1.0]) / math.hypot(.55, 1)
def calm(v, idx, kz):
    """Сглаживает штаны спереди, где сходятся штанины."""
    u, iv = np.unique(np.round(v, 5), axis=0, return_inverse=True); iv = iv.ravel(); t = iv[idx]; e = np.unique(np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0); w = np.exp(-(u[:, 0] / 0.085) ** 2 - ((u[:, 2] - 0.875 * kz) / 0.060) ** 2) * (u[:, 1] < -0.02); w = np.clip(w * 1.3, 0, 1)[:, None]; dg = np.bincount(e.ravel(), minlength=len(u))[:, None]
    for _ in range(14 if len(u) > 700 else 6 if len(u) > 250 else 2): a = np.zeros_like(u); np.add.at(a, e[:, 0], u[e[:, 1]]); np.add.at(a, e[:, 1], u[e[:, 0]]); u = u + (a / np.maximum(dg, 1) - u) * w * 0.6 * np.array([0.3, 1.0, 0.3])
    return u[iv]
