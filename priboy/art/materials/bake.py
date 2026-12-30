"""Собирает фактуры города из материалов ambientCG (лицензия CC0) в четыре листа для игры.

python bake.py <каталог с распакованными материалами> <куда писать>

mat-c — цвет, приведённый к общей яркости (сам цвет стены или асфальта задаёт игра), затенение щелей уже умножено;
mat-x, mat-y — наклон поверхности, mat-h — высота. Каждая плоскость отдельно и в градациях серого: так webp не размывает рельеф.
"""
import glob, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

S, COLS = 512, 4
# имя в игре, материал, сила затенения щелей, выравнивание крупных пятен
MATS = [
    ('asphalt', 'Asphalt031', .8, .6), ('asphaltOld', 'Asphalt026C', .6, .25), ('paveGrey', 'PavingStones111', .9, .5), ('pavePink', 'PavingStones146', .9, .4),
    ('cobble', 'PavingStones070', .9, .4), ('plaza', 'PavingStones128', .9, .2), ('concrete', 'Concrete034', .7, .3), ('concreteOld', 'Concrete036', .7, .3),
    ('plaster', 'Plaster001', .8, .2), ('plasterOld', 'PaintedPlaster015', .8, .3), ('brick', 'Bricks101', .9, .4), ('brickOld', 'Bricks085', .9, .4),
    ('stone', 'Bricks075A', .9, .3), ('roofTile', 'RoofingTiles012A', 1.6, .2), ('slate', 'RoofingTiles003', 1., .3), ('planks', 'Planks012', .9, .3),
    ('siding', 'WoodSiding009', 1., .5), ('grass', 'Grass004', .8, .6), ('dry', 'Ground037', .8, .35), ('gravel', 'Gravel022', 1., .6),
    ('sand', 'Ground080', 1., .6), ('soil', 'Ground103', .9, .5), ('rock', 'Rock030', .9, .5), ('bark', 'Bark014', 1.2, .5),
    ('barkPalm', 'Bark012', 1.2, .5), ('metal', 'CorrugatedSteel005', .5, .1), ('tiles', 'Tiles132A', .8, .3), ('lawn', 'Grass001', .8, .6),
]
MEAN = .30


def load(src, mat, kind, mode='RGB'):
    f = glob.glob(f'{src}/{mat}/{mat}_1K-JPG_{kind}.jpg')
    if not f:
        return None
    im = Image.open(f[0])
    if mode == 'L' and im.mode.startswith('I'):
        im = im.point(lambda v: v / 256).convert('L')
    return np.asarray(im.convert(mode).resize((S, S), Image.LANCZOS), np.float32) / 255


def main(src, out):
    n = len(MATS); rows = (n + COLS - 1) // COLS
    C = np.zeros((rows * S, COLS * S, 3), np.float32); X = np.full((rows * S, COLS * S), .5, np.float32); Y = X.copy(); H = X.copy()
    for i, (name, mat, ao, flat) in enumerate(MATS):
        c = load(src, mat, 'Color') ** 2.2
        a = load(src, mat, 'AmbientOcclusion', 'L'); h = load(src, mat, 'Displacement', 'L'); nm = load(src, mat, 'NormalGL')
        if a is not None:
            c = c * (a ** ao)[..., None]
        if h is None:
            h = c.mean(-1)
        lo, hi = np.percentile(h, 1), np.percentile(h, 99)
        h = np.clip((h - lo) / max(hi - lo, 1e-3), 0, 1)
        # щели темнее даже там, где у материала нет карты затенения
        cav = h - gaussian_filter(h, 5, mode='wrap')
        c = c * np.clip(1 + cav * .55 * ao, .45, 1.3)[..., None]
        big = np.stack([gaussian_filter(c[..., k], S / 9, mode='wrap') for k in range(3)], -1)
        m = c.reshape(-1, 3).mean(0)
        c = c / (big * flat + m * (1 - flat))
        c = c / c.reshape(-1, 3).mean(0) * MEAN
        y, x = (i // COLS) * S, (i % COLS) * S
        C[y:y + S, x:x + S] = np.clip(c, 0, 1) ** (1 / 2.2)
        X[y:y + S, x:x + S] = nm[..., 0]; Y[y:y + S, x:x + S] = nm[..., 1]; H[y:y + S, x:x + S] = h
        print(i, name, mat, 'срез ярких', round(float((c > 1).mean()) * 100, 2), '%', 'рельеф', round(float(np.abs(nm[..., :2] - .5).mean()), 3))
    q = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(q(C)).save(f'{out}/mat-c.webp', quality=int(Q[0]), method=6)
    for nme, a, k in (('x', X, Q[1]), ('y', Y, Q[1]), ('h', H, Q[2])):
        Image.fromarray(q(a)).convert('RGB').save(f'{out}/mat-{nme}.webp', quality=int(k), method=6)


Q = (sys.argv[3].split(',') if len(sys.argv) > 3 else (62, 46, 34))
main(sys.argv[1], sys.argv[2])
