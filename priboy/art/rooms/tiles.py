"""Фактуры для комнат, куда можно зайти ночью: паркет, изразцы, ткань, обои, ковёр.

python tiles.py <каталог с распакованными материалами ambientCG> <куда писать>

Лист 5 × 4 клетки. tile-c — цвет, приведённый к общей яркости (сам цвет вещи задаёт игра), tile-n — наклон поверхности:
слева по горизонтали, справа по вертикали. Обои, ковёр и лоскутное одеяло нарисованы здесь же. Порядок клеток — TILES,
он же TILE в src/world/house.ts.
"""
import glob, math, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

S, COLS, MEAN = 384, 5, .30
# имя, материал, затенение щелей, выравнивание крупных пятен, поворот на четверть
TILES = [('plain', 'Wallpaper001A', .5, .6, 0), ('boards', 'WoodFloor040', .9, .3, 1), ('parquet', 'WoodFloor070', .9, .3, 0), ('wood', 'Wood026', .8, .5, 0), ('tiles', 'Tiles107', .8, .3, 0),
         ('checker', 'Tiles074', .6, 0, 0), ('azulejo', 'Tiles101', .8, 0, 0), ('carpet', 'Carpet016', 1., .6, 0), ('fabric', 'Fabric030', .9, .6, 0), ('quilt', 'Fabric048', .9, .2, 0),
         ('damask', '*damask', 0, 0, 0), ('rug', '*rug', 0, 0, 0), ('marble', 'Marble012', .5, .3, 0), ('wicker', 'Wicker010A', 1., .3, 0), ('brick', 'Bricks101', .9, .4, 0),
         ('leather', 'Leather037', .9, .5, 0), ('grass', 'Grass004', .8, .6, 0), ('paving', 'PavingStones128', .9, .2, 0), ('planks', 'Planks012', .9, .3, 0), ('patch', '*patch', 0, 0, 0)]


def load(src, mat, kind, mode='RGB'):
    for d in src.split(','):
        f = glob.glob(f'{d}/{mat}/{mat}_1K-JPG_{kind}.jpg')
        if f:
            im = Image.open(f[0])
            if mode == 'L' and im.mode.startswith('I'): im = im.point(lambda v: v / 256).convert('L')
            return np.asarray(im.convert(mode).resize((S, S), Image.LANCZOS), np.float32) / 255
    return None


def slope(h, k):
    """Рельеф из высоты: наклон по двум осям."""
    return np.clip(.5 - (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k, 0, 1), np.clip(.5 + (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k, 0, 1)


def damask():
    """Обои: ряды ракушек и веточек в шахматном порядке, тон в тон."""
    n = S * 2; im = Image.new('L', (n, n), 0); d = ImageDraw.Draw(im)
    def shell(cx, cy, r):
        for i in range(9):
            a = math.pi * (.06 + .88 * i / 8); x, y = cx - math.cos(a) * r, cy - math.sin(a) * r
            d.polygon([(cx - 3, cy + 6), (x - r * .13, y + r * .05), (x, y - r * .08), (x + r * .13, y + r * .05), (cx + 3, cy + 6)], fill=150 if i % 2 else 205)
        d.ellipse((cx - r * .2, cy - 2, cx + r * .2, cy + r * .26), fill=205)
    def sprig(cx, cy, s, l):
        for k in range(12):
            t = k / 11; x, y = cx + s * math.sin(t * 2.4) * l * .34, cy + t * l; a = s * (1.1 - t * .9)
            for q in (-1, 1):
                u = a + q * 1.0; L = l * .11 * (1 - t * .55); X, Y = x + math.sin(u) * L * 2, y - math.cos(u) * L * .6
                d.ellipse((min(x, X), min(y, Y) - 3, max(x, X), max(y, Y) + 4), fill=120)
    for ox, oy in ((0, 0), (n / 2, n / 2)):
        for dx in (-n, 0, n):
            for dy in (-n, 0, n):
                x, y = n / 4 + ox + dx, n / 4 + oy + dy; shell(x, y, n * .115); sprig(x, y + n * .06, 1, n * .2); sprig(x, y + n * .06, -1, n * .2); d.ellipse((x - 7, y - n * .185, x + 7, y - n * .185 + 14), fill=190)
    m = np.asarray(im.resize((S, S), Image.LANCZOS), np.float32) / 255; stripe = .5 + .5 * np.cos(np.arange(S) / S * math.tau * 2); base = 1 - .05 * stripe[None, :]
    c = (base + m * .34)[..., None] * np.array([1., .985, .95]); return c, *slope(gaussian_filter(m, .8, mode='wrap'), .55)


def rug():
    """Ковёр целиком: кайма с волнами, поле с медальоном."""
    n = S * 4; W = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)); im = Image.new('RGB', (n, n), W('#7a1f1c')); d = ImageDraw.Draw(im); red, navy, cream, gold, teal = W('#8e2620'), W('#1d2a44'), W('#e9d9b4'), W('#c8923a'), W('#2f6f6a')
    def ring(a, c): d.rectangle((a, a, n - a, n - a), fill=c)
    ring(0, W('#5a1613')); ring(n * .02, cream); ring(n * .028, navy); ring(n * .145, cream); ring(n * .153, gold); ring(n * .163, red)
    dia = lambda x, y, a, b, c: d.polygon([(x, y - b), (x + a, y), (x, y + b), (x - a, y)], fill=c)
    # кайма: звёзды и волны
    for i in range(11):
        t = n * (.086 + .828 * i / 10)
        for x, y in ((t, n * .086), (t, n * .914), (n * .086, t), (n * .914, t)):
            dia(x, y, n * .036, n * .036, gold if i % 2 else cream); dia(x, y, n * .024, n * .024, red if i % 2 else teal); dia(x, y, n * .010, n * .010, cream)
    for i in range(10):
        t = n * (.1274 + .828 * i / 10)
        for x, y in ((t, n * .086), (t, n * .914), (n * .086, t), (n * .914, t)): d.ellipse((x - n * .008, y - n * .008, x + n * .008, y + n * .008), fill=gold)
    # поле
    for i in range(9):
        for j in range(9):
            x, y = n * (.2 + .6 * i / 8), n * (.2 + .6 * j / 8)
            if (i + j) % 2 == 0: dia(x, y, n * .016, n * .016, gold); dia(x, y, n * .008, n * .008, navy)
            else: d.ellipse((x - n * .005, y - n * .005, x + n * .005, y + n * .005), fill=cream)
    for x, y in ((.2, .2), (.8, .2), (.2, .8), (.8, .8)):
        for r, c in ((.13, navy), (.115, cream), (.107, teal), (.07, gold), (.05, red)): dia(n * x, n * y, n * r, n * r, c)
    c = n / 2
    for r, col in ((.27, navy), (.25, cream), (.24, teal), (.20, gold), (.19, red), (.135, cream), (.125, navy), (.07, gold), (.045, red), (.02, cream)):
        p = []
        for k in range(16): a = k / 16 * math.tau; q = r * (1 if k % 2 == 0 else .80); p.append((c + math.sin(a) * n * q, c - math.cos(a) * n * q))
        d.polygon(p, fill=col)
    for k in range(16): a = (k + .5) / 16 * math.tau; dia(c + math.sin(a) * n * .163, c - math.cos(a) * n * .163, n * .011, n * .016, cream)
    a = np.asarray(im.resize((S, S), Image.LANCZOS), np.float32) / 255; y, x = np.mgrid[0:S, 0:S]; weave = .93 + .07 * np.sin(x * 2.1) * np.sin(y * 2.1 + (x // 2) * math.pi); lin = a ** 2.2 * weave[..., None]
    return lin, *slope(gaussian_filter(lin.mean(-1) + weave * .3, .7), .5)


def patch():
    """Лоскутное одеяло 6 × 6."""
    r = np.random.default_rng(5); pal = ['#b8433a', '#e3b04a', '#3f7f86', '#e9dcc0', '#5a7d4a', '#8a4f7a', '#d9793f', '#31506b']; W = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    k = S // 6; C = np.zeros((S, S, 3), np.float32); y, x = np.mgrid[0:k, 0:k] / k; H = np.zeros((S, S), np.float32)
    for i in range(6):
        for j in range(6):
            a, b = W(pal[r.integers(8)]), W(pal[r.integers(8)]); t = r.integers(5)
            m = (np.sin(x * math.tau * 4) > .2) if t == 0 else (np.hypot((x * 4) % 1 - .5, (y * 4) % 1 - .5) < .2) if t == 1 else ((np.floor(x * 4) + np.floor(y * 4)) % 2 > 0) if t == 2 else (np.abs(x - .5) + np.abs(y - .5) < .36) if t == 3 else np.zeros_like(x) > 1
            seam = np.clip(np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) * 14, 0, 1); C[i * k:(i + 1) * k, j * k:(j + 1) * k] = (np.where(m[..., None], b, a) ** 2.2) * (.55 + .45 * seam[..., None]); H[i * k:(i + 1) * k, j * k:(j + 1) * k] = seam ** .5
    return C, *slope(gaussian_filter(H, 1.2, mode='wrap'), .9)


def main(src, out):
    n = len(TILES); rows = -(-n // COLS); C = np.zeros((rows * S, COLS * S, 3), np.float32); X = np.full((rows * S, COLS * S), .5, np.float32); Y = X.copy()
    for i, (name, mat, ao, flat, turn) in enumerate(TILES):
        if mat[0] == '*': c, nx, ny = globals()[mat[1:]]()
        else:
            c = load(src, mat, 'Color') ** 2.2; a = load(src, mat, 'AmbientOcclusion', 'L'); nm = load(src, mat, 'NormalGL'); nx, ny = nm[..., 0], nm[..., 1]
            if a is not None: c = c * (a ** ao)[..., None]
            big = np.stack([gaussian_filter(c[..., k], S / 7, mode='wrap') for k in range(3)], -1); m = c.reshape(-1, 3).mean(0); c = c / (big * flat + m * (1 - flat)) * m
            if turn: c = np.rot90(c); nx, ny = np.rot90(ny), 1 - np.rot90(nx)
        # собственный цвет остаётся только у рисунков в несколько красок
        keep = name in ('checker', 'azulejo', 'rug', 'patch'); m = c.reshape(-1, 3).mean(0); c = c / (m.mean() if keep else m) * MEAN; y, x = i // COLS * S, i % COLS * S
        if not keep and name != 'brick': g = c @ np.array([.25, .6, .15], np.float32); c = g[..., None] + (c - g[..., None]) * .4   # чтобы узор годился под краску любого цвета
        C[y:y + S, x:x + S] = np.clip(c, 0, 1) ** (1 / 2.2); X[y:y + S, x:x + S] = nx; Y[y:y + S, x:x + S] = ny; print(i, name, mat, 'срез ярких', round(float((c > 1).mean()) * 100, 2), 'рельеф', round(float(np.abs(nx - .5).mean()), 3))
    q = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); Image.fromarray(q(C)).save(f'{out}/tile-c.webp', quality=int(Q[0]), method=6); Image.fromarray(np.concatenate([q(X), q(Y)], 1)).convert('RGB').save(f'{out}/tile-n.webp', quality=int(Q[1]), method=6); Image.fromarray(q(C)).save('/dev/null' if len(sys.argv) < 5 else sys.argv[4], 'PNG')


Q = sys.argv[3].split(',') if len(sys.argv) > 3 else (64, 44)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
