"""Собирает ветки, хвою, пальмовые листья, траву и цветы из отсканированных листьев ambientCG (лицензия CC0).

python bake.py <каталог с распакованными наборами листьев> <куда писать> [качество цвета, качество прозрачности]

Лист 4 × 4 клетки по 512 точек: flora-c — цвет (под прозрачным местом растянут соседний цвет, чтобы не было каймы),
flora-a — прозрачность. Порядок клеток — CELLS, он же LEAF в src/world/flora.ts.
"""
import glob, math, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, find_objects

N, OUT, COLS = 1024, 512, 4
rng = np.random.default_rng(7)
SRC = ''
U = lambda a, b: float(rng.uniform(a, b))


class Leaf:
    """Один листок черешком вниз: цвет линейный, основание — середина нижнего края."""
    def __init__(self, rgb, a, fold=True):
        self.rgb, self.a, self.small = rgb, a, {}
        h, w = a.shape
        rows = np.where(a.max(1) > .5)[0]
        low = a[max(rows[-1] - max(3, h // 40), 0):rows[-1] + 1]
        xs = np.where(low.max(0) > .4)[0]
        self.bx, self.by, self.h, self.fold = (float(xs.mean()) if len(xs) else w / 2), float(rows[-1]), float(rows[-1] - rows[0] + 1), fold


def load(name, turn=0, least=.0012, fold=True):
    c = np.asarray(Image.open(glob.glob(f'{SRC}/{name}/*_Color.jpg')[0]).convert('RGB'), np.float32) / 255
    a = np.asarray(Image.open(glob.glob(f'{SRC}/{name}/*_Opacity.jpg')[0]).convert('L'), np.float32) / 255
    c = c ** 2.2
    lab, n = label(a > .3)
    out = []
    for i, s in enumerate(find_objects(lab)):
        m = lab[s] == i + 1
        if m.sum() < least * a.size:
            continue
        s2 = tuple(slice(max(q.start - 3, 0), q.stop + 3) for q in s)
        m = gaussian_filter((lab[s2] == i + 1).astype(np.float32), 1.2) > .05
        rgb, al = np.rot90(c[s2], turn), np.rot90(a[s2] * m, turn)
        out.append(Leaf(rgb.copy(), al.copy(), fold))
    return out


def tone(leaves, target, keep=.75):
    """Приводит набор к нужному среднему цвету, сохраняя рисунок прожилок и разнобой между листьями."""
    w = sum(l.a.sum() for l in leaves)
    m = sum((l.rgb * l.a[..., None]).reshape(-1, 3).sum(0) for l in leaves) / w
    k = np.array(target) / m
    for l in leaves:
        lum = (l.rgb @ np.array([.3, .6, .1]))[..., None]
        flat = lum / max(float((lum[..., 0] * l.a).sum() / l.a.sum()), 1e-4) * np.array(target)
        l.rgb = l.rgb * k * keep + flat * (1 - keep)
    return leaves


class Card:
    def __init__(self):
        self.c = np.zeros((N, N, 3), np.float32); self.a = np.zeros((N, N), np.float32)

    def over(self, rgb, al, x0, y0, shadow=.35, soft=9, dx=5, dy=9):
        h, w = al.shape
        X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + w, N), min(y0 + h, N)
        if X1 <= X0 or Y1 <= Y0:
            return
        if shadow:
            p = soft * 2
            sx0, sy0, sx1, sy1 = max(x0 - p, 0), max(y0 - p, 0), min(x0 + w + p, N), min(y0 + h + p, N)
            big = np.zeros((sy1 - sy0, sx1 - sx0), np.float32)
            big[Y0 - sy0:Y1 - sy0, X0 - sx0:X1 - sx0] = al[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
            big = gaussian_filter(np.roll(big, (dy, dx), (0, 1)), soft)
            self.c[sy0:sy1, sx0:sx1] *= (1 - shadow * big)[..., None]
        s = np.s_[Y0:Y1, X0:X1]; q = np.s_[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
        al, rgb = al[q], rgb[q]
        self.c[s] = self.c[s] * (1 - al[..., None]) + rgb * al[..., None]
        self.a[s] = self.a[s] * (1 - al) + al

    def leaf(self, l, x, y, ang, size, squash=1., shade=1., hue=(1, 1, 1), shadow=.35, bend=0., drop=1.):
        """ang — куда смотрит кончик: 0 вверх, по часовой; size — длина в точках; squash — поворот вокруг жилки, drop — наклон от зрителя."""
        k = size / l.h; sx, sy = k * squash, k * drop
        c, s = math.cos(ang), math.sin(ang)
        H, W = l.a.shape
        pts = [((u - l.bx) * sx, (v - l.by) * sy) for u, v in ((0, 0), (W, 0), (0, H), (W, H))]
        P = [(x + px * c - py * s, y + px * s + py * c) for px, py in pts]
        x0, x1 = int(min(p[0] for p in P)) - 2, int(max(p[0] for p in P)) + 3
        y0, y1 = int(min(p[1] for p in P)) - 2, int(max(p[1] for p in P)) + 3
        w, h = x1 - x0, y1 - y0
        if w < 2 or h < 2 or x1 < 0 or y1 < 0 or x0 >= N or y0 >= N:
            return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        dx, dy = xx - x, yy - y
        lx, ly = dx * c + dy * s, -dx * s + dy * c
        t = np.clip(-ly / max(size * drop, 1), 0, 1.2)
        lx = lx - bend * size * t * t
        u, v = lx / sx + l.bx, ly / sy + l.by
        ok = (u >= 0) & (v >= 0) & (u < W - 1) & (v < H - 1)
        # уменьшение: читаем из сглаженной копии
        lv = max(0, int(round(math.log2(max(1 / max(k * min(abs(squash), 1), 1e-3), 1)))))
        rgb, al = pyramid(l, lv); q = 2 ** lv
        ui, vi = np.clip(u / q, 0, al.shape[1] - 1.01), np.clip(v / q, 0, al.shape[0] - 1.01)
        a, col = bil(al, ui, vi) * ok, bil(rgb, ui, vi)
        sh = shade * (1 + (.16 * np.sign(lx) * (1 if l.fold else 0)) * (1 if rng.random() < .5 else -1)) * (1.08 - .18 * t)
        self.over(col * sh[..., None] * np.array(hue, np.float32), np.clip(a * 1.15 - .05, 0, 1), x0, y0, shadow)

    def twig(self, p, r0, r1, col=(.10, .065, .035)):
        """Ветка по точкам."""
        for i in range(len(p) - 1):
            (ax, ay), (bx, by) = p[i], p[i + 1]
            ra, rb = r0 + (r1 - r0) * i / (len(p) - 1), r0 + (r1 - r0) * (i + 1) / (len(p) - 1)
            x0, x1, y0, y1 = int(min(ax, bx) - ra - 2), int(max(ax, bx) + ra + 3), int(min(ay, by) - ra - 2), int(max(ay, by) + ra + 3)
            yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            dx, dy = bx - ax, by - ay; L = max(dx * dx + dy * dy, 1e-6)
            t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / L, 0, 1); d = np.hypot(xx - ax - t * dx, yy - ay - t * dy); r = ra + (rb - ra) * t
            side = ((xx - ax) * dy - (yy - ay) * dx) / math.sqrt(L) / np.maximum(r, .5)
            self.over(np.array(col, np.float32) * (1 + .5 * np.clip(-side, -1, 1))[..., None], np.clip(r - d + .5, 0, 1), x0, y0, .2, 5, 3, 5)

    def done(self, target=None):
        a = np.clip(self.a, 0, 1); c = self.c / np.maximum(a, 1e-3)[..., None]
        if target is not None:
            c = c * (np.array(target) / ((c * a[..., None]).reshape(-1, 3).sum(0) / a.sum()))
        idx = distance_transform_edt(a < .5, return_distances=False, return_indices=True)
        c = c[idx[0], idx[1]]
        k = N // OUT
        dn = lambda q: q.reshape(OUT, k, OUT, k, -1).mean((1, 3))
        return dn(c), dn(a[..., None])[..., 0]


def pyramid(l, lv):
    """Уменьшенные копии листка; лежат в самом листке."""
    if lv == 0:
        return l.rgb, l.a
    if lv not in l.small:
        rgb, a = pyramid(l, lv - 1); h, w = (a.shape[0] + 1) // 2 * 2, (a.shape[1] + 1) // 2 * 2
        A = np.zeros((h, w), np.float32); C = np.zeros((h, w, 3), np.float32); A[:a.shape[0], :a.shape[1]] = a; C[:a.shape[0], :a.shape[1]] = rgb * a[..., None]
        A2 = A.reshape(h // 2, 2, w // 2, 2).mean((1, 3)); l.small[lv] = (C.reshape(h // 2, 2, w // 2, 2, 3).mean((1, 3)) / np.maximum(A2, 1e-3)[..., None], A2)
    return l.small[lv]


def bil(im, u, v):
    x, y = u.astype(int), v.astype(int); fx, fy = u - x, v - y
    x1, y1 = np.minimum(x + 1, im.shape[1] - 1), np.minimum(y + 1, im.shape[0] - 1)
    if im.ndim == 3:
        fx, fy = fx[..., None], fy[..., None]
    return (im[y, x] * (1 - fx) + im[y, x1] * fx) * (1 - fy) + (im[y1, x] * (1 - fx) + im[y1, x1] * fx) * fy


def curve(x, y, ang, length, bend, n=10):
    p = [(x, y)]
    for i in range(n):
        ang += bend / n; x += math.sin(ang) * length / n; y -= math.cos(ang) * length / n; p.append((x, y))
    return p


def at(p, t):
    f = t * (len(p) - 1); i = min(int(f), len(p) - 2); f -= i
    (ax, ay), (bx, by) = p[i], p[i + 1]
    return ax + (bx - ax) * f, ay + (by - ay) * f, math.atan2(bx - ax, -(by - ay))


def branch(leaves, size, step, spread=(.7, 1.25), side=9, target=None, twig=(.10, .07, .04), hue=.12, tips=None):
    """Облиственная ветка: растёт снизу вверх и почти заполняет клетку."""
    c = Card(); main = curve(N * .5, N * 1.0, U(-.05, .05), N * .86, U(-.25, .25)); tw = []
    for i in range(side):
        t = .06 + .86 * i / (side - 1); x, y, a = at(main, t); s = 1 if i % 2 else -1
        L = N * (.47 - .24 * abs(t - .35)) * U(.85, 1.1) * (1 if t < .8 else .7)
        tw.append(curve(x, y, a + s * U(.75, 1.15), L, -s * U(.2, .6)))
    lay = []
    for j, p in enumerate([main] + tw):
        L = sum(math.dist(p[i], p[i + 1]) for i in range(len(p) - 1)); n = int(L / step)
        for i in range(n + 1):
            t = (i + .5) / (n + 1); t = t if j else .1 + .9 * t
            for q in range(2):
                x, y, a = at(p, min(t + U(-.02, .02), 1)); s = 1 if (i + q) % 2 else -1
                lay.append((rng.random() * .8 + .2 * t, x, y, a + s * U(*spread) * (1 - .55 * t * t) + U(-.25, .25)))
        x, y, a = at(p, 1.); lay.append((.95, x, y, a + U(-.2, .2)))
    lay.sort(key=lambda q: q[0]); half = len(lay) // 2
    def put(part, lo, hi):
        for k, (_, x, y, a) in enumerate(part):
            f = k / max(len(part) - 1, 1); sh = (lo + (hi - lo) * f) * U(.86, 1.14); h = U(-hue, hue)
            l = leaves[rng.integers(len(leaves))]; big = size * U(.78, 1.16)
            c.leaf(l, x, y, a, big, U(.45, 1.) * (1 if rng.random() < .5 else -1), sh, (1 + h * 1.4, 1 + h * .35, 1 - h * .4), .42, U(-.12, .12), U(.72, 1.))
    put(lay[:half], .42, .72); c.twig(main, 9, 3, twig)
    for p in tw: c.twig(p, 5, 2, twig)
    put(lay[half:], .8, 1.12)
    if tips: tips(c, main, tw)
    return c.done(target)


def needles(target, umbrella):
    """Сосновая ветка: пучки длинных игл веером вокруг побегов."""
    src = tone(load('PineNeedles001', 1, .0003, False), (.07, .12, .035), .15)
    c = Card(); main = curve(N * .5, N, 0, N * .72, U(-.2, .2)); tw = [main]
    for i in range(8):
        t = .12 + .8 * i / 7; x, y, a = at(main, t); s = 1 if i % 2 else -1; tw.append(curve(x, y, a + s * U(.6, 1.), N * U(.24, .36), -s * U(.1, .4)))
    for ring, (lo, hi) in enumerate(((.42, .62), (.75, 1.15))):
        for p in tw:
            n = 13 if p is main else 7
            for i in range(n):
                t = .15 + .85 * i / (n - 1); x, y, a = at(p, t)
                for q in range(6 if t > .8 else 4):
                    l = src[rng.integers(len(src))]; c.leaf(l, x, y, a + U(-1.25, 1.25) * (1.1 - .5 * t), N * U(.13, .20), U(1.6, 2.6), U(lo, hi), (1 + U(-.12, .16), 1, 1 - U(-.1, .1)), .16, U(-.25, .25))
        if not ring:
            for p in tw: c.twig(p, 7 if p is main else 5, 2.5, (.12, .07, .04))
    return c.done(target)


def fir(target):
    """Еловая лапа: короткие иглы вдоль побегов, лапа слегка провисает."""
    src = tone(load('LeafSet019', 3, .004, False), (.045, .085, .035), .3)
    c = Card(); main = curve(N * .5, N, 0, N * .92, .08)
    for ring, (lo, hi) in enumerate(((.4, .6), (.78, 1.12))):
        for i in range(15):
            t = .03 + .93 * i / 14; x, y, a = at(main, t); s = 1 if (i + ring) % 2 else -1
            c.leaf(src[rng.integers(len(src))], x, y, a + s * U(.75, 1.05), N * (.50 - .34 * t) * U(.9, 1.1), U(.75, 1.), U(lo, hi), (1 + U(-.1, .1), 1, 1), .45, s * U(.0, .15))
        c.leaf(src[1], *at(main, .72)[:2], at(main, .8)[2], N * .30, 1, hi, shadow=.4)
        if not ring: c.twig(main, 10, 3, (.10, .06, .035))
    return c.done(target)


def frond(target):
    """Лист финиковой пальмы: жилка снизу вверх, узкие листочки ёлочкой. В игре клетка вытянута в 2,5 раза, поэтому здесь листочки почти горизонтальны."""
    src = tone([l for l in load('Foliage001', 0, .002) if l.h > 560], (.07, .13, .03), .5)
    c = Card(); mid = [(N * .5, N * (1 - i / 20)) for i in range(21)]
    for ring, (lo, hi) in enumerate(((.5, .7), (.85, 1.15))):
        for i in range(74):
            t = .02 + .97 * (i + ring * .5) / 74; x, y, a = at(mid, min(t, 1)); w = math.sin(math.pi * min(.16 + t * .84, 1)) ** .55
            for s in (-1, 1):
                ang = s * (1.40 - .62 * t ** 2.2 + U(-.05, .05)); L = min(N * .50 * w * U(.86, 1.06), N * .485 / max(abs(math.sin(ang)), .3), (N - y) * 9 if t < .05 else 1e9)
                if L > 30: c.leaf(src[rng.integers(len(src))], x, y, ang, L, U(.42, .72) * (1 if rng.random() < .5 else -1), U(lo, hi), (1 + U(-.08, .16), 1, 1 - U(0, .2)), .30, s * U(-.07, .03))
    c.twig(mid, 8, 2.5, (.16, .17, .06))
    return c.done(target)


def tufts(kind, target):
    """Четыре пучка травы или полевых цветов, корни у нижнего края четвертей."""
    c = Card(); H = N // 2
    blades = tone([l for l in load('Foliage001', 0, .002) if l.h > 560] + load('Foliage006', 0, .0012), (.09, .16, .035), .55)
    thin = tone(load('Foliage007', 0, .0004, False), (.10, .16, .04), .6)
    seed = tone(load('Foliage003', 0, .002, False) + load('Foliage002', 0, .003, False), (.26, .205, .095), .15)
    for cell in range(4):
        X0, Y0 = (cell % 2) * H, (cell // 2) * H; lay = Card()
        n = 62 if kind == 'lawn' else 34
        for i in range(n):
            f = i / n; x = X0 + H * (.5 + .30 * U(-1, 1) * (1 - .3 * f)); y = Y0 + H * .995; lean = (x - X0 - H * .5) / H * 1.5 + U(-.22, .22)
            top = .55 if kind == 'lawn' else .72
            l = blades[rng.integers(len(blades))] if rng.random() < (.7 if kind == 'lawn' else .55) else thin[rng.integers(len(thin))]
            lay.leaf(l, x, y, lean, H * U(top * .62, top * 1.25) * (1 - .25 * abs(lean)), U(.85, 1.5) * (1 if rng.random() < .5 else -1), .45 + .7 * f, (1 + U(-.15, .25), 1, 1 - U(0, .25)), .28, U(-.35, .35) + lean * .25)
        if kind == 'wild':
            for i in range(9): lay.leaf(seed[rng.integers(len(seed))], X0 + H * U(.3, .7), Y0 + H * .99, U(-.28, .28), H * U(.72, .96), 1, U(.8, 1.2), shadow=.15, bend=U(-.12, .12))
        if kind == 'flower':
            pal = [((.86, .84, .78), (.75, .45, .03)), ((.72, .05, .02), (.03, .02, .02)), ((.80, .52, .02), (.30, .14, .01)), ((.24, .16, .62), (.75, .60, .10))][cell]
            for i in range(13):
                bx, tx, ty = X0 + H * U(.34, .66), X0 + H * U(.12, .88), Y0 + H * U(.10, .52); lay.twig(curve(bx, Y0 + H, math.atan2(tx - bx, Y0 + H - ty), math.dist((bx, Y0 + H), (tx, ty)), 0, 5), 2.6, 1.8, (.06, .11, .025)); bloom(lay, tx, ty, H * U(.058, .078), *pal)
        a = lay.a.copy(); a[:Y0] = 0; a[Y0 + H:] = 0; a[:, :X0] = 0; a[:, X0 + H:] = 0
        s = np.s_[Y0:Y0 + H, X0:X0 + H]; c.c[s] = lay.c[s] * 1; c.a[s] = a[s]
    return c.done(target)


def bloom(c, x, y, r, petal, heart, n=None):
    """Цветок из лепестков, повёрнутый к зрителю под случайным углом."""
    n = n or int(rng.integers(5, 9)); tilt = U(.55, 1.); a0 = U(0, 6.28); R = int(r * 1.3) + 2
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32); yy = yy / tilt; d = np.hypot(xx, yy); an = np.arctan2(yy, xx) - a0
    f = np.abs(np.cos(an * n / 2)) ** .42; edge = r * (.52 + .48 * f); al = np.clip(edge - d + .5, 0, 1)
    sh = (.62 + .48 * np.clip(d / r, 0, 1)) * (.84 + .16 * f); col = np.array(petal, np.float32) * sh[..., None]
    h = np.clip(r * .24 - d + .5, 0, 1)[..., None]; col = col * (1 - h) + np.array(heart, np.float32) * (1.1 - .3 * yy / r)[..., None] * h
    c.over(col, al, int(x) - R, int(y) - R, .4, 5, 3, 6)


def hedge(leaves, size, target, flowers=None, n=900):
    """Сплошной лиственный ковёр без просветов: живая изгородь, плющ, клумба. Повторяется по обеим сторонам."""
    c = Card(); c.c[:] = np.array(target) * .16; c.a[:] = 1
    def tile(fn, x, y):
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                if -size * 1.3 < x + ox < N + size * 1.3 and -size * 1.3 < y + oy < N + size * 1.3: fn(x + ox, y + oy)
    for i in range(n):
        f = i / n; x, y = U(0, N), U(0, N); l = leaves[rng.integers(len(leaves))]; a, sz, sq, sh, h, b, d, st = U(-3.1, 3.1), size * U(.75, 1.2), U(.5, 1.) * (1 if rng.random() < .5 else -1), (.38 + .75 * f) * U(.85, 1.15), U(-.12, .12), U(-.1, .1), U(.75, 1.), rng.bit_generator.state
        def put(X, Y): rng.bit_generator.state = st; c.leaf(l, X, Y, a, sz, sq, sh, (1 + h * 1.4, 1 + h * .4, 1 - h * .4), .40, b, d)
        tile(put, x, y); rng.random()
    if flowers:
        for i in range(flowers[0]):
            x, y, r, k = U(0, N), U(0, N), N * U(*flowers[1]), int(rng.integers(len(flowers[2]))); st = rng.bit_generator.state
            def put(X, Y): rng.bit_generator.state = st; bloom(c, X, Y, r, *flowers[2][k], n=5)
            tile(put, x, y); rng.random()
    return c.done()


def bougain(target):
    """Бугенвиллея: зелёная ветка, почти вся закрытая яркими прицветниками."""
    green = tone(load('LeafSet004'), (.06, .11, .025), .6); pink = [Leaf(l.rgb.copy(), l.a, True) for l in tone(load('LeafSet004'), (.62, .035, .24), .05)]
    def tips(c, main, tw):
        for p in [main] + tw:
            for i in range(26 if p is main else 15):
                x, y, a = at(p, .18 + .82 * rng.random()); x += U(-60, 60); y += U(-60, 60)
                for q in range(3): c.leaf(pink[rng.integers(len(pink))], x, y, a + q * 2.09 + U(-.3, .3), N * U(.055, .075), U(.7, 1.), U(.7, 1.25), (1 + U(-.1, .15), 1 + U(-.2, .5), 1 + U(-.15, .25)), .35)
                bloom(c, x, y, N * .009, (.85, .82, .70), (.8, .7, .3), 5)
    return branch(green, N * .12, N * .075, target=target, tips=tips)


def main():
    global SRC
    SRC, out = sys.argv[1], sys.argv[2]; q = [int(v) for v in sys.argv[3].split(',')] if len(sys.argv) > 3 else [74, 70]
    only = sys.argv[4].split(',') if len(sys.argv) > 4 else None
    box = tone(load('LeafSet002', 0, .003, False), (.075, .125, .028), .5); ivy = tone(load('LeafSet029', 1, .003) + load('LeafSet004'), (.055, .10, .025), .5)
    CELLS = [
        ('linden', lambda: branch(tone(load('LeafSet014') + load('LeafSet024'), (.10, .17, .035), .6), N * .125, N * .062, target=(.105, .165, .036))),
        ('plane', lambda: branch(tone(load('LeafSet010'), (.12, .19, .035), .6), N * .165, N * .080, target=(.125, .18, .036))),
        ('oak', lambda: branch(tone(load('LeafSet016'), (.09, .14, .035), .6), N * .135, N * .066, target=(.092, .138, .036))),
        ('olive', lambda: branch(tone(load('LeafSet013'), (.15, .18, .10), .25), N * .15, N * .042, (.35, .8), target=(.150, .180, .102), hue=.08)),
        ('box', lambda: branch(box, N * .20, N * .085, side=9, target=(.078, .128, .030))),
        ('laurel', lambda: branch(tone(load('LeafSet022') + load('LeafSet018', 0, .02), (.07, .12, .03), .4), N * .16, N * .062, (.5, 1.), target=(.072, .122, .034))),
        ('thuja', lambda: branch(tone(load('LeafSet019', 3, .004, False), (.045, .085, .03), .4), N * .30, N * .13, (.35, .75), 9, target=(.050, .088, .032))),
        ('pine', lambda: needles((.072, .112, .036), True)),
        ('fir', lambda: fir((.046, .080, .036))),
        ('palm', lambda: frond((.090, .140, .036))),
        ('lawn', lambda: tufts('lawn', (.100, .165, .038))),
        ('wild', lambda: tufts('wild', (.165, .185, .070))),
        ('flower', lambda: tufts('flower', None)),
        ('bougain', lambda: bougain(None)),
        ('hedge', lambda: hedge(box, N * .135, (.075, .125, .028), n=520)),
        ('ivy', lambda: hedge(ivy, N * .115, (.055, .10, .025), n=640)),
    ]
    rows = (len(CELLS) + COLS - 1) // COLS; C = np.zeros((rows * OUT, COLS * OUT, 3), np.float32); A = np.zeros((rows * OUT, COLS * OUT), np.float32)
    global rng
    for i, (name, fn) in enumerate(CELLS):
        if only and name not in only: continue
        rng = np.random.default_rng(100 + i); c, a = fn(); y, x = (i // COLS) * OUT, (i % COLS) * OUT
        C[y:y + OUT, x:x + OUT] = np.clip(c, 0, 1) ** (1 / 2.2); A[y:y + OUT, x:x + OUT] = a
        print(i, name, 'закрыто', round(float((a > .5).mean()) * 100), '%', 'цвет', (c * a[..., None]).reshape(-1, 3).sum(0) / a.sum(), flush=True)
    q8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(q8(C)).save(f'{out}/flora-c.webp', quality=q[0], method=6); Image.fromarray(q8(A)).save(f'{out}/flora-a.webp', quality=q[1], method=6)
    bg = np.array([.30, .42, .58]) * (.9 + .1 * ((np.indices(A.shape).sum(0) // 32) % 2))[..., None]; Image.fromarray(q8(C * A[..., None] + bg * (1 - A[..., None]))).save(f'{out}/flora-preview.png')


if __name__ == '__main__':
    main()
