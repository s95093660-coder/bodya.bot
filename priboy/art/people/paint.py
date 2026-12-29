"""Рисование тканей: рельеф в миллиметрах, веса двух цветов вещи и нейтрального, блеск."""
from fin import *
SS = 2
def _font():
    """Шрифт игры (Unbounded, OFL) из npm-пакета: латиница, цифры и кириллица в одном файле."""
    out = WORK + '/unbounded.ttf'
    if not os.path.exists(out):
        from fontTools import merge, ttLib
        d = os.path.join(ROOT, '../../node_modules/@fontsource/unbounded/files/'); parts = []
        for k in ('latin', 'cyrillic'): f = ttLib.TTFont(d + f'unbounded-{k}-800-normal.woff2'); f.flavor = None; q = WORK + f'/unb-{k}.ttf'; f.save(q); parts.append(q)
        m = merge.Merger(); m.merge(parts).save(out)
    return out
FONT = _font()
def blur(a, s): return ndi.gaussian_filter(a, s, mode='nearest') if s > 0 else a
def noise(shape, sx, sy, seed=1):
    r = np.random.default_rng(seed).normal(size=shape).astype('f'); r = ndi.gaussian_filter(r, (sy, sx), mode='wrap'); return r / (r.std() + 1e-9)

class Tile:
    """Плитка вещи. Координаты деталей в метрах: перёд/спинка (x от середины, h от низа), рукав (a от середины внешней стороны, t от плеча вниз)."""
    def __init__(s, size, seed=1):
        s.w, s.h = size; s.W, s.Hh = s.w * SS, s.h * SS; z = lambda v=0.0: np.full((s.Hh, s.W), v, 'f'); s.H = z(); s.c1 = z(1.0); s.c2 = z(); s.nt = z(); s.sh = z(1.0); s.gl = z(0.06); s.seed = seed; s.mm = SS * 0.55; s.meta = {}
    # маски
    def mask(s, fn, soft=0.7): im = Image.new('L', (s.W, s.Hh), 0); fn(ImageDraw.Draw(im)); a = np.asarray(im, 'f') / 255; return blur(a, soft)
    def poly(s, pts, soft=0.7): return s.mask(lambda d: d.polygon([tuple(p) for p in pts], fill=255), soft)
    def line(s, pts, w, soft=0.7): return s.mask(lambda d: d.line([tuple(p) for p in pts], fill=255, width=max(1, int(round(w))), joint='curve'), soft)
    def ell(s, c, rx, ry=None, soft=0.7): ry = ry or rx; return s.mask(lambda d: d.ellipse((c[0] - rx, c[1] - ry, c[0] + rx, c[1] + ry), fill=255), soft)
    def rect(s, r, soft=0.0): x, y, w, h = [v * SS for v in r]; return s.poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], soft)
    # цвета: который из трёх каналов и с какой яркостью
    def put(s, m, ch, val=1.0, gloss=None):
        for n in ('c1', 'c2', 'nt'): a = getattr(s, n); a *= 1 - m; a += m * (val if n == ch else 0)
        if gloss is not None: s.gl = s.gl * (1 - m) + gloss * m
    def raise_(s, m, mm): s.H += m * mm
    def seam(s, pts, mm=0.8, w=2.2, stitch=None, off=0, ch=None):
        """Шов-канавка; stitch — отступы строчек, пикс."""
        g = s.line(pts, w * SS * 0.5, 0.9); s.H -= g * mm; s.H += s.line(pts, w * SS * 2.6, 2.2) * mm * 0.55; s.sh *= 1 - 0.16 * g
        for k in (stitch or []): s.stitch(pts, k, ch)
    def stitch(s, pts, off, ch=None, dash=3.4, gap=2.0, val=1.0):
        p = np.array(pts, float); d = np.diff(p, axis=0); L = np.linalg.norm(d, axis=1); n = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(L, 1e-6)[:, None]; nv = np.vstack([n[:1], (n[:-1] + n[1:]) / 2, n[-1:]]); p = p + nv * off * SS; cum = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); at = lambda t: (np.interp(t, cum, p[:, 0]), np.interp(t, cum, p[:, 1])); im = Image.new('L', (s.W, s.Hh), 0); D = ImageDraw.Draw(im); t = 0.0
        while t < cum[-1]: D.line([at(t), at(min(t + dash * SS, cum[-1]))], fill=255, width=SS); t += (dash + gap) * SS
        m = np.asarray(im, 'f') / 255; s.H += blur(m, 0.6) * 0.25 - blur(m, 2.0) * 0.35
        if ch: s.put(blur(m, 0.5) * 0.85, ch, val)
        else: s.sh *= 1 - 0.14 * blur(m, 0.6)
    def text(s, c, txt, size, ch, val=1.0, wght=800, spacing=0, alpha=0.92, rot=0):
        f = ImageFont.truetype(FONT, int(size * SS)); 
        try: f.set_variation_by_axes([wght])
        except Exception: pass
        im = Image.new('L', (s.W, s.Hh), 0); D = ImageDraw.Draw(im); w = sum(D.textlength(q, font=f) + spacing * SS for q in txt) - spacing * SS; x = c[0] - w / 2
        for q in txt: D.text((x, c[1]), q, font=f, fill=255, anchor='lm'); x += D.textlength(q, font=f) + spacing * SS
        if rot: im = im.rotate(rot, center=tuple(c), resample=Image.BICUBIC)
        s.put(blur(np.asarray(im, 'f') / 255, 0.4) * alpha, ch, val)
    def button(s, c, r=4.2, ch='nt', val=0.85):
        r *= SS; m = s.ell(c, r, soft=0.8); s.H += blur(m, 1.0) * 1.6 - s.ell(c, r * 0.62, soft=1.2) * 0.7 - s.ell(c, r * 1.35, soft=3) * 0.3; s.put(m, ch, val, 0.35); s.sh *= 1 - 0.35 * np.clip(s.ell(c, r * 1.25, soft=1.8) - m, 0, 1)
        for dx, dy in ((-1, -1), (1, -1), (-1, 1), (1, 1)): s.sh *= 1 - 0.5 * s.ell((c[0] + dx * r * 0.24, c[1] + dy * r * 0.24), r * 0.12 + 0.5, soft=0.5)
    def zip(s, pts, w=5.0, val=0.62, tape=True):
        if tape: t = s.line(pts, w * SS * 2.1, 0.8); s.sh *= 1 - 0.30 * t; s.H -= t * 0.5
        m = s.line(pts, w * SS * 0.72, 0.6); s.put(m, 'nt', val, 0.8); s.H += m * 1.1; p = np.array(pts, float); d = p[-1] - p[0]; L = np.linalg.norm(d); yy, xx = np.mgrid[0:s.Hh, 0:s.W].astype('f'); t = ((xx - p[0, 0]) * d[0] + (yy - p[0, 1]) * d[1]) / L; s.sh *= 1 - 0.45 * m * (np.sin(t * 2 * np.pi / (3.2 * SS)) > 0.2)
    def pocket(s, pts, mm=1.6, stitch=(2.2,), ch=None):
        """Накладной карман: толщина, строчка, тень по краю."""
        m = s.poly(pts, 0.9); s.H += m * mm; e = s.line(list(pts) + [pts[0]], 1.6 * SS, 1.0); s.sh *= 1 - 0.20 * np.clip(s.line(list(pts) + [pts[0]], 4.5 * SS, 2.5) - m * 0.8, 0, 1) - 0.0; s.H -= e * 0.5; c = np.mean(np.array(pts), 0)
        for k in stitch: q = [tuple(c + (np.array(p) - c) * (1 - k * SS / max(np.linalg.norm(np.array(p) - c), 1))) for p in pts]; s.stitch(q + [q[0]], 0, ch)
    def folds(s, c, ang, n, L, spread, amp, w=5.0, curl=0.25, seed=1):
        """Пучок заломов: из точки c веером под углом ang (градусы)."""
        r = np.random.default_rng(seed + s.seed)
        for i in range(n):
            a = math.radians(ang + (i - (n - 1) / 2) * spread + r.normal() * 4); l = L * SS * (0.65 + 0.5 * r.random()); d = np.array([math.cos(a), -math.sin(a)]); q = np.array([-d[1], d[0]]); o = np.array(c) + q * r.normal() * 3 * SS; ts = np.linspace(0, 1, 14); bow = r.normal(0, 0.5); P = np.array([o + d * l * t + q * math.sin(t * math.pi) * l * curl * bow for t in ts]); s.ridge(P, amp * (0.7 + 0.6 * r.random()), w * (0.8 + 0.5 * r.random()))
    def ridge(s, P, amp, w):
        """Сужающаяся к концам складка."""
        P = np.asarray(P); x0, y0 = np.maximum(P.min(0) - w * SS * 4, 0).astype(int); x1, y1 = (P.max(0) + w * SS * 4).astype(int) + 1; x1 = min(x1, s.W); y1 = min(y1, s.Hh)
        if x1 <= x0 or y1 <= y0: return
        yy, xx = np.mgrid[y0:y1, x0:x1].astype('f'); best = np.full(xx.shape, 1e9, 'f'); tt = np.zeros(xx.shape, 'f'); n = len(P) - 1
        for i in range(n):
            a, b = P[i], P[i + 1]; ab = b - a; q = max(ab @ ab, 1e-6); t = np.clip(((xx - a[0]) * ab[0] + (yy - a[1]) * ab[1]) / q, 0, 1); d = (xx - a[0] - ab[0] * t) ** 2 + (yy - a[1] - ab[1] * t) ** 2; m = d < best; best[m] = d[m]; tt[m] = ((i + t) / n)[m]
        d = np.sqrt(best); env = np.maximum(np.sin(np.clip(tt, 0, 1) * np.pi), 0) ** 0.8; W = w * SS * (0.35 + 0.65 * env); prof = np.exp(-(d / W) ** 2) - 0.45 * np.exp(-((d - W * 1.5) / (W * 0.8)) ** 2); s.H[y0:y1, x0:x1] += amp * env * prof
    # метрические координаты деталей
    def F(s, x, h, back=False): r = R_BACK if back else R_FRONT; m = s.meta; return np.array([(r[0] + r[2] / 2 + x * s.kx) * SS, (r[1] + r[3] * (1 - h / (m['z1'] - m['z0']))) * SS])
    def B(s, x, h): return s.F(x, h, True)
    def S(s, a, t): r = R_SLV; m = s.meta; return np.array([(r[0] + r[2] / 2 + a / np.pi * r[2] / 2 * 0.98) * SS, (r[1] + r[3] * (1 - (t - m['t0']) / (m['t1'] - m['t0']))) * SS])
    def G(s, u, z, back=False): r = R_LB if back else R_LF; m = s.meta; return np.array([(r[0] + (u * 0.985 + 0.0075) * r[2]) * SS, (r[1] + r[3] * (1 - (z - m['z0']) / (m['z1'] - m['z0']))) * SS])
    kx = 288 / 2 / 1.12 / 0.265 * 0.985
    def finish(s, base):
        """base — запечённая посадка: nx, ny, ao, curv. Возвращает цвет RGBA и нормаль."""
        H = s.H; k = 1.0 / (1000 / (560 * SS)); gx = ndi.sobel(H, 1, mode='nearest') / 8 * k; gy = ndi.sobel(H, 0, mode='nearest') / 8 * k; cav = H - blur(H, 3.0 * SS); cav2 = H - blur(H, 9.0 * SS); sh = s.sh * (1 + np.clip(cav * 0.13, -0.34, 0.12)) * (1 + np.clip(cav2 * 0.06, -0.25, 0.10))
        up = lambda a: np.asarray(Image.fromarray(a.astype('f')).resize((s.W, s.Hh), Image.BICUBIC)); nx, ny, ao_, cu = (up(base[..., i]) for i in range(4)); ao_ = blur(np.clip(ao_, 0, 1), 5.0 * SS); sh = sh * (0.80 + 0.20 * ao_) * (1 + blur(np.clip(cu, -1, 1), 1.5 * SS) * 0.12)
        lit = 1 + 0.10 * np.clip(-gy, -1, 1); sh = sh * lit; rgb = np.stack([s.c1 * sh, s.c2 * sh, s.nt * sh, 0.5 + 0.5 * np.clip(s.gl, 0, 1)], 2); X = nx - gx; Y = ny + gy; Z = np.ones_like(X); L = np.sqrt(X * X + Y * Y + 1); n = np.stack([X / L * 0.5 + 0.5, Y / L * 0.5 + 0.5, Z / L * 0.5 + 0.5], 2); dn = lambda a: a.reshape(s.h, SS, s.w, SS, -1).mean((1, 3)); return np.clip(dn(rgb), 0, 1), np.clip(dn(n), 0, 1)
