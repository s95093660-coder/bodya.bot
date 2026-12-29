"""Карта мелких деталей: швы дверей, решётки, рисунок фар, эмблемы, мягкие тени. Один канал: 0…0,8 — затенение, 1 — хром."""
from body import *
from PIL import Image
from scipy import ndimage as nd
PX = 1024
def seg(P, a, b):
    """Расстояние до ломаной."""
    d = np.full(np.shape(a), 9., 'f4')
    for p, q in zip(P[:-1], P[1:]): e = np.subtract(q, p); t = np.clip(((a - p[0]) * e[0] + (b - p[1]) * e[1]) / max(e @ e, 1e-12), 0, 1); d = np.minimum(d, np.hypot(a - p[0] - e[0] * t, b - p[1] - e[1] * t))
    return d
def sm(P, n=6):
    """Сглаживает ломаную: углы остаются мягкими."""
    P = np.asarray(P, float)
    if len(P) < 3: return P
    Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); o = [P[0]]
    for i in range(len(P) - 1):
        a, b, c, d = Q[i:i + 4]
        for t in np.linspace(0, 1, n + 1)[1:]: o.append(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3))
    return np.array(o)
def gap(d, w=.0032, k=.9): return 1 - k * np.exp(-(d / w) ** 2) - .13 * np.exp(-(d / .017) ** 2)
def disc(a, b, c, r, e=.0015): return np.clip((r - np.hypot(a - c[0], b - c[1])) / (2 * e) + .5, 0, 1)
def inside(d, e=.0015): return np.clip(-d / (2 * e) + .5, 0, 1)
def mix(v, x, k): return v + (x - v) * k

class Sheet:
    """Лист с четырьмя видами. at(вид) даёт точки поверхности для каждого пикселя."""
    def __init__(s, b, px=PX, front=None, k=1.9):
        s.b, s.px = b, px; m = .02; s.za, zb = getattr(b, 'zb', (-b.L / 2, b.L / 2)); s.s = px / (zb - s.za + 2 * m); s.yt = front or b.belt + .12; s.y0 = .06; s.fs = min(s.s * k, (px / 2 - 4) / (b.W / 2 + m)); hs, ht, hf = [int(math.ceil(q)) for q in ((b.H + .02 - s.y0) * s.s, (b.W / 2 + .06) * s.s, (s.yt - s.y0) * s.fs)]; s.rows = [0, hs + 2, hs + ht + 4]; s.h = (hs + ht + hf + 4 + 7) // 8 * 8; s.size = (hs, ht, hf); s.val = np.full((s.h, px), .8, 'f4'); s.m = m
        x0 = s.za - m; s.maps = [[s.s / px, -x0 * s.s / px, s.s / s.h, (-s.y0 * s.s + s.rows[0]) / s.h], [s.s / s.h, s.rows[1] / s.h, s.fs / s.h, (-s.y0 * s.fs + s.rows[2]) / s.h], [s.fs / px, 0., (px // 2) / px, 0.]]
    def grid(s, w):
        b = s.b; i = lambda n, k: (np.arange(n) + .5) / k; hs, ht, hf = s.size; z = i(s.px, s.s) + s.za - s.m
        if w == 'side': return np.meshgrid(z, i(hs, s.s) + s.y0)
        if w == 'top': return np.meshgrid(z, i(ht, s.s))
        return np.meshgrid(i(s.px // 2, s.fs), i(hf, s.fs) + s.y0)
    def put(s, w, v):
        hs, ht, hf = s.size; h = s.px // 2; r = {'side': (slice(0, hs), slice(0, s.px)), 'top': (slice(s.rows[1], s.rows[1] + ht), slice(0, s.px)), 'front': (slice(s.rows[2], s.rows[2] + hf), slice(0, h)), 'rear': (slice(s.rows[2], s.rows[2] + hf), slice(h, s.px))}[w]; s.val[r] = v
    def hit(s, w):
        """Точки поверхности: луч идёт к кузову снаружи. Считается на половинной сетке."""
        A, B = s.grid(w); a, c = A[::2, ::2].astype('f4'), B[::2, ::2].astype('f4'); b = s.b; f = b.skin; far = {'side': b.W / 2 + .1, 'top': b.H + .1, 'front': b.L / 2 + .1, 'rear': b.L / 2 + .1}[w]; t = np.zeros(a.shape, 'f4')
        P = {'side': lambda t: (far - t, c, a), 'top': lambda t: (c, far - t, a), 'front': lambda t: (a, c, far - t), 'rear': lambda t: (a, c, t - far)}[w]; lim = {'side': b.W / 2 + .1, 'top': b.H, 'front': b.L / 2, 'rear': b.L / 2}[w]; dn = np.zeros(a.shape, bool)
        for _ in range(46): d = f(*P(t)); dn = np.abs(d) < 5e-4; t = np.where(dn, t, np.minimum(t + d * .8, lim))
        ok = (np.abs(f(*P(t))) < 4e-3) & (t < lim - .01); i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); t = t[tuple(i)]; big = lambda q: np.clip(nd.zoom(q, 2, order=1), -9, 9)[:A.shape[0], :A.shape[1]] if q.size else q
        T = nd.zoom(t, (A.shape[0] / t.shape[0], A.shape[1] / t.shape[1]), order=1, grid_mode=True, mode='nearest'); q = far - T; return {'side': (q, B, A), 'top': (B, q, A), 'front': (A, B, q), 'rear': (A, B, -q)}[w], ok, (P(t), a.shape)
    def shade(s, p, shape, out):
        """Мягкое затенение от земли, арок и самого кузова."""
        P = np.stack([np.ravel(q) for q in p], 1).astype(float); f = s.b.skin; n = unit(grad(f, P, 2e-3)); v = np.ones(len(P))
        for h, k in ((.02, .30), (.06, .26), (.14, .22), (.30, .20)): q = P + n * h; d = np.minimum(f(*q.T), q[:, 1] + .02); v -= k * np.clip(1 - np.maximum(d, 0) / h, 0, 1)
        g = np.clip(P[:, 1] / .55, 0, 1); v = np.clip(v, .12, 1) * (.62 + .38 * g) ** np.clip(1 - n[:, 1], 0, 1); a = nd.gaussian_filter(v.reshape(shape), 1.0); return nd.zoom(a, (out[0] / shape[0], out[1] / shape[1]), order=1, grid_mode=True, mode='nearest')
    def save(s, path, q=80):
        im = Image.fromarray(np.clip(s.val * 255, 0, 255).astype('u1'), 'L'); im.convert('RGB').save(path, 'WEBP', quality=q, method=6); return os.path.getsize(path)

def bake(b, path):
    t0 = time.time(); S = Sheet(b, getattr(b, 'px', PX), getattr(b, 'yfr', None), getattr(b, 'kfr', 1.9))
    for w in ('side', 'top', 'front', 'rear'):
        p, ok, (ph, sh) = S.hit(w); v = S.shade(ph, sh, p[0].shape); x, y, z = p; V, chrome = b.marks(w, x, y, z, v.astype('f4')); S.put(w, np.where(chrome > 0, mix(np.clip(V, 0, 1) * .8, 1., np.clip(chrome, 0, 1)), np.clip(V, 0, 1) * .8))
    n = S.save(path); print(type(b).__name__, 'карта', S.px, '×', S.h, n // 1024, 'КБ', round(time.time() - t0, 1), 'с'); return [[round(float(q), 6) for q in r] for r in S.maps]

# ---------- рисунки ----------
def lamp(v, d, a, b, bowls=(), drl=None, base=.30, e=.0022):
    """Фара: тёмный корпус, круглые линзы, светящаяся полоса. d — поле контура фары."""
    k = inside(d); q = base + .10 * np.clip(-d / .03, 0, 1)
    for c in bowls: r = np.hypot(a - c[0], b - c[1]) / c[2]; w = np.clip((1 - r) * c[2] / (2 * e) + .5, 0, 1); ringed = .55 + .45 * np.exp(-((r - .92) / .07) ** 2) - .35 * np.exp(-((r - .72) / .10) ** 2) + .55 * np.exp(-(r / .42) ** 2); q = mix(q, ringed, w)
    if drl is not None: q = mix(q, 1., inside(drl))
    q = mix(q, .16, np.exp(-(d / .003) ** 2)); return mix(v, q, k)
def tail(v, d, a, b, rib=0., led=None, base=.42):
    k = inside(d); q = base + .22 * np.clip(-d / .02, 0, 1); 
    if rib: q = q * (.82 + .18 * np.cos(b * 2 * math.pi / rib))
    if led is not None: q = mix(q, 1., inside(led))
    q = mix(q, .14, np.exp(-(d / .003) ** 2)); return mix(v, q, k)
def bars(a, b, step_, w, ang=0.): u = a * math.sin(ang) + b * math.cos(ang); d = np.abs((u / step_ + .5) % 1 - .5) * step_; return inside(d - w / 2, .0012)
def hexes(a, b, s, w=.18):
    a, b = a / s, b / s; q = np.stack([a, b], -1); r = np.array([1., 1.7320508]); h = r / 2; A = (q % r) - h; B_ = ((q - h) % r) - h; g = np.where(((A ** 2).sum(-1) < (B_ ** 2).sum(-1))[..., None], A, B_); g = np.abs(g); e = np.maximum(g @ np.array([.5, .8660254]), g[..., 0]); return np.clip((e - (.5 - w / 2)) / .05, 0, 1)
def emblem(a, b, c, r):
    """Знак завода «Прибой»: кольцо и две волны внутри. Возвращает силу хрома и тень подложки."""
    x, y = (a - c[0]) / r, (b - c[1]) / r; q = np.hypot(x, y); e = .10; ring_ = np.clip((.16 - np.abs(q - .86)) / e, 0, 1); wv = lambda o: np.clip((.115 - np.abs(y - o - .17 * np.sin(x * 4.4 + .6))) / e, 0, 1) * (q < .74); return np.maximum(ring_, np.maximum(wv(.20), wv(-.24))), (q < 1.0)
