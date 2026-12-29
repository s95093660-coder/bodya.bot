"""Детали, общие для всех машин: диски, сиденья, руль, зеркала, ручки. Каждая — гладкое тело, упрощённое до двух-трёх уровней."""
from body import *

def part(f, lo, hi, h, zones, tris, half=False, keep=None, err=.02, nw=.3):
    """Деталь целиком: поверхность f, зоны материалов, список уровней (вершины, грани, материалы вершин, нормали)."""
    v, t = surface(f, lo, hi, h, half=half); v[:, 0] += 0
    if zones:
        for i in range(len(zones(*v[:2].T))): v, t = split(v, t, zones(*v.T)[i][1])
        v = project(f, v, half, n=2); v, t, _ = weld(v, t, tol=1e-5)
    c = v[t].mean(1); lab = np.full(len(t), M['plastic']); done = np.zeros(len(t), bool)
    for n, p in (zones(*c.T) if zones else []): k = (p < 0) & ~done; lab[k] = M[n]; done |= k
    n = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); a = np.linalg.norm(n, axis=1); ok = a > 1e-12
    if keep is not None: ok &= keep(c, n / np.maximum(a, 1e-12)[:, None])
    t, lab = t[ok], lab[ok]; N = lambda V, L: unit(grad(f, V)); return [thin(v, t, lab, N, k, err * (1 + 1.5 * i), nw) for i, k in enumerate(tris)]

# ---------- диски: радиус обода 1, ось x наружу, наружная кромка при x = 0 ----------
def sector(y, z, n, a0=0.):
    """Координаты в секторе луча: вдоль луча и поперёк него."""
    r = np.hypot(y, z); a = np.arctan2(z, y) - a0; k = 2 * math.pi / n; a = (a + k / 2) % k - k / 2; return r, r * np.sin(a), a
def box2(u, v, a, b, r): qx, qy = np.abs(u) - a + r, np.abs(v) - b + r; return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r
def ring(x, r, r0, r1, x0, x1, rad=.01): return box2(r - (r0 + r1) / 2, x - (x0 + x1) / 2, (r1 - r0) / 2, (x1 - x0) / 2, rad)
def barrel(x, r): return rmin(ring(x, r, .925, .985, -1.0, -.01, .02), np.hypot(r - .968, x + .012) - .034, .02)
def bolts(x, y, z, n=5, rad=.135, size=.024): _, w, _ = sector(y, z, n, .3); r = np.hypot(y, z); return np.hypot(r - rad, w) - size

def rim_steel(x, y, z):
    r = np.hypot(y, z); _, w, _ = sector(y, z, 8); prof = C((0, -.10), (.2, -.09), (.36, -.13), (.55, -.24), (.72, -.27), (.86, -.21), (.95, -.17)); d = np.abs(x - prof(r)) - .028; d = np.maximum(d, r - .95); hole = np.hypot((r - .735) * 1.15, w) - .075; d = rmax(d, -hole, .02); cap = rmax(r - .245, np.abs(x + .10 - .085 * np.sqrt(np.clip(1 - (r / .27) ** 2, 0, 1))) - .03, .02); return rmin(rmin(d, barrel(x, r), .02), cap, .01)
def spokes(n, w0, w1, prof, th=.05, a0=0., r1=.95, rad=.03):
    """n лучей шириной w0 у ступицы и w1 у обода; prof — вылет передней кромки по радиусу."""
    def f(x, y, z): r, w, _ = sector(y, z, n, a0); hw = lerp(w0, w1, np.clip((r - .2) / .75, 0, 1)); p = prof(r); return rmaxs(rad, (np.abs(w) - hw) * .97, x - p, p - th * 2 - x, r - r1)
    return f
def hub(x, y, z, R=.2, d=-.08, th=.16, n=5):
    r = np.hypot(y, z); h = rmax(r - R, np.abs(x - d + th / 2) - th / 2, .035); h = rmax(h, -np.maximum(bolts(x, y, z, n), d - .05 - x), .008); return np.minimum(h, rmax(r - .062, np.abs(x - d + .02) - .038, .015))
def rim_five(x, y, z):
    r = np.hypot(y, z); p = C((0, -.10), (.2, -.09), (.5, -.085), (.8, -.06), (1, -.035)); s = spokes(5, .115, .135, p, .07)(x, y, z); _, w, _ = sector(y, z, 5); s = rmax(s, -box2(r - .62, w, .27, .026, .02), .02); return rmin(rmin(s, hub(x, y, z), .05), barrel(x, r), .05)
def rim_gear(x, y, z):
    r = np.hypot(y, z); p = C((0, -.13), (.25, -.12), (.5, -.16), (.75, -.15), (1, -.03)); s = spokes(6, .125, .105, p, .08, rad=.035)(x, y, z); bead = ring(x, r, .86, .985, -.05, .012, .012); _, w, _ = sector(y, z, 18, .17); b = rmax(np.hypot(r - .922, w) - .020, np.abs(x - .015) - .016, .006); return np.minimum(rmin(rmin(rmin(s, hub(x, y, z, .23, -.09, .2, 6), .06), barrel(x, r), .06), bead, .01), b)
def rim_twin(x, y, z):
    r, w, _ = sector(y, z, 5); p = C((0, -.12), (.2, -.11), (.45, -.13), (.75, -.09), (1, -.03)); c = lerp(.055, .165, np.clip((r - .2) / .75, 0, 1)); s = rmaxs(.02, np.abs(np.abs(w) - c) - lerp(.045, .038, np.clip((r - .2) / .75, 0, 1)), x - p(r), p(r) - .13 - x, r - .95); return rmin(rmin(s, hub(x, y, z), .035), barrel(x, r), .035)
def rim_turbine(x, y, z):
    r = np.hypot(y, z); a = np.arctan2(z, y) - .62 * (r - .2); yy, zz = r * np.cos(a), r * np.sin(a); p = C((0, -.09), (.2, -.08), (.6, -.06), (.9, -.03), (1, -.02)); _, w, _ = sector(yy, zz, 9); s = rmaxs(.014, np.abs(w) - lerp(.05, .115, np.clip((r - .2) / .7, 0, 1)), x - p(r) - w * .5, p(r) + w * .5 - .10 - x, r - .95); return rmin(rmin(s, hub(x, y, z, .2, -.07, .14), .025), barrel(x, r), .03)
def rim_mesh(x, y, z):
    r = np.hypot(y, z); p = C((0, -.17), (.25, -.16), (.6, -.14), (.8, -.10), (.9, -.05)); d = np.full(np.shape(r), 9.)
    for sg in (1, -1): a = np.arctan2(z, y) + sg * .55 * (r - .2); _, w, _ = sector(r * np.cos(a), r * np.sin(a), 12); d = np.minimum(d, rmaxs(.012, np.abs(w) - .024, x - p(r), p(r) - .09 - x, r - .86))
    deep = ring(x, r, .80, .87, -.6, -.06, .02); _, w, _ = sector(y, z, 24, .1); b = rmax(np.hypot(r - .835, w) - .013, np.abs(x + .055) - .012, .004); return np.minimum(rmin(rmin(d, hub(x, y, z, .19, -.15, .14), .02), rmin(deep, barrel(x, r), .01), .02), b)
def rim_blade(x, y, z):
    r, w, _ = sector(y, z, 5); p = C((0, -.20), (.2, -.19), (.45, -.17), (.7, -.10), (1, -.02)); hw = C((.15, .10), (.45, .075), (.7, .16), (.95, .30))(r); s = rmaxs(.02, np.abs(w) - hw, x - p(r) + np.abs(w) * .25, p(r) - .15 - x, r - .95); cut = rmax(np.abs(w) - C((.5, -.05), (.7, .02), (.95, .17))(r), .52 - r, .03); s = rmax(s, -cut, .02); return rmin(rmin(s, hub(x, y, z, .19, -.17, .14), .045), barrel(x, r), .04)
def rim_retro(x, y, z):
    r = np.hypot(y, z); prof = C((0, .02), (.12, .015), (.22, -.05), (.4, -.075), (.6, -.05), (.75, -.03), (.88, -.06), (.96, -.03)); _, w, _ = sector(y, z, 24); d = np.abs(x - prof(r) - .012 * np.cos(np.arctan2(z, y) * 24) * step(.45, .55, r) * step(.86, .74, r)) - .02; return rmin(np.maximum(d, r - .95), barrel(x, r), .02)
RIMS = [('steel', rim_steel, 'steel', 8), ('five', rim_five, 'metal', 5), ('gear', rim_gear, 'blackrim', 6), ('twin', rim_twin, 'metal', 10), ('turbine', rim_turbine, 'metal', 9), ('mesh', rim_mesh, 'gold', 12), ('blade', rim_blade, 'metal', 5), ('retro', rim_retro, 'chrome', 24)]
def rims():
    o = {}
    for name, f, mat, n in RIMS:
        def zones(x, y, z, mat=mat, name=name):
            r = np.hypot(y, z); q = [('chrome', r - .058)] if name not in ('retro',) else []
            if name == 'steel': q = [('chrome', np.maximum(r - .25, -.075 - x))]
            if name == 'gear': q += [('metal', np.maximum(.862 - r, -.045 - x))]
            if name == 'mesh': q += [('metal', np.maximum(.872 - r, -.9 - x))]
            return q + [(mat, r - 9)]
        o[name] = part(f, (-1.05, -1.04, -1.04), (.09, 1.04, 1.04), .0215, zones, (1500, 330), keep=lambda c, n: ~((n[:, 0] < -.25) & (c[:, 0] < -.02)) & (c[:, 0] > -.62) | ((np.hypot(c[:, 1], c[:, 2]) < .93) & (n[:, 0] > -.2) & (c[:, 0] > -.62)), err=.03, nw=.18)
    return o

# ---------- салон и навесные детали. Начало координат сиденья — тазобедренный сустав сидящего ----------
def rot(y, z, a, cy=0., cz=0.): c, s_ = math.cos(a), math.sin(a); y, z = y - cy, z - cz; return c * y + s_ * z, -s_ * y + c * z
def rbox(x, y, z, hx, hy, hz, r): qx, qy, qz = np.abs(x) - hx + r, np.abs(y) - hy + r, np.abs(z) - hz + r; return np.sqrt(np.maximum(qx, 0) ** 2 + np.maximum(qy, 0) ** 2 + np.maximum(qz, 0) ** 2) + np.minimum(np.maximum(np.maximum(qx, qy), qz), 0) - r
def cap(x, y, z, a, b, r): a, b = np.array(a, float), np.array(b, float); e = b - a; p = [x - a[0], y - a[1], z - a[2]]; t = np.clip((p[0] * e[0] + p[1] * e[1] + p[2] * e[2]) / (e @ e), 0, 1); return np.sqrt(sum((p[i] - e[i] * t) ** 2 for i in range(3))) - r
def seat(x, y, z, sport=0., hw=.25):
    ax = np.abs(x); u, v = rot(y, z, -.10, -.155, .04); w = step(hw * .55, hw * .95, ax); cush = rbox(ax, u - .028 * w, v, hw, .075 + .018 * w, .265, .05); u, v = rot(y, z, -.36, .24, -.285); taper = np.clip(u / .6 + .5, 0, 1); hb = hw * (1 - .22 * step(.55, 1., taper)); back = rbox(ax * hw / hb, u, v - (.040 + .035 * sport) * w * (1 - .6 * taper), hw, .345, .058 + .012 * w, .05)
    u2, v2 = rot(y, z, -.30, .665, -.425); head = rbox(ax, u2, v2, .135, .085, .045, .035); stalk = cap(ax, y, z, (.055, .52, -.39), (.055, .62, -.42), .009); return np.minimum(rmin(rmin(cush, back, .03), 9 + 0 * x, .01) if sport < .9 else rmin(cush, rmin(back, head, .05), .03), np.minimum(head, stalk) if sport < .9 else 9 + 0 * x)
def bench(x, y, z):
    ax = np.abs(x); u, v = rot(y, z, -.10, -.155, .04); w = .5 - .5 * np.cos(np.clip(ax / .32, 0, 2) * 2 * math.pi); cush = rbox(ax, u + .014 * (1 - w), v, .64, .075, .25, .05); u, v = rot(y, z, -.40, .22, -.30); back = rbox(ax, u, v + .014 * (1 - w), .64, .33, .065, .05); u2, v2 = rot(y, z, -.34, .60, -.455); head = rbox(ax - .33, u2, v2, .125, .07, .045, .035); return np.minimum(rmin(cush, back, .03), head)
def steer(x, y, z):
    u, v = rot(y, z, .42); r = np.hypot(x, u); tor = np.hypot(r - .178, v) - .0145; hubq = rbox(x, u + .012, v - .035, .062, .046, .022, .02); sp = np.minimum(cap(np.abs(x), u, v, (.05, .0, .03), (.168, .015, .004), .013), cap(x, u, v, (0, -.03, .03), (0, -.168, .004), .012)); col = cap(x, u, v, (0, 0, .05), (0, 0, .26), .028); return np.minimum(rmin(tor, rmin(sp, hubq, .015), .012), col)
def mirror(x, y, z, sport=0.):
    cx, cy = .118, .050; a, b, c = (.108, .062, .070) if not sport else (.100, .050, .085); q = (np.abs((x - cx) / a) ** 2.6 + np.abs((y - cy - .10 * (x - cx) * 1.) / b) ** 2.6 + np.abs((z - .004) / c) ** 2.2) ** (1 / 2.4); d = (q - 1) * b * .8; d = rmax(d, -.030 - z, .010); arm = cap(x, y, z, (-.02, -.012, .012), (.075, .022, .004), .017); return rmin(d, arm, .02)
def handle(x, y, z): d = rbox(x - .020, y, z, .009, .0125, .088, .008); foot = np.minimum(rbox(x - .008, y, z - .072, .016, .010, .012, .006), rbox(x - .008, y, z + .072, .016, .010, .012, .006)); return rmin(d, foot, .008)
def caliper(x, y, z): r = np.hypot(y, z); a = np.arctan2(z, y) - .95; return rmaxs(.012, np.abs(r - .183) - .040, np.abs(a) * .18 - .088, np.abs(x - .004) - .034)
def tip(x, y, z): r = np.hypot(x, y); return rmaxs(.05, np.abs(r - .93) - .075, np.abs(z + .3) - 1.3)
def lightbar(x, y, z): ax = np.abs(x); return np.minimum(rbox(ax, y - .062, z + .05 * (ax / .6) ** 2, .60, .042, .13, .035), rbox(ax - .42, y - .01, z, .05, .025, .05, .01))
def taxi(x, y, z): t = np.clip(y / .16, 0, 1); return rbox(x, y - .085, z, .27 - .03 * t, .078, .085 - .025 * t, .025)
def binnacle(x, y, z): u, v = rot(y, z, -.25); return np.minimum(rmax(rbox(x, u, v, .165, .075, .10, .05), -rbox(x, u - .0, v + .085, .140, .052, .075, .03), .008), rbox(x, u, v - .01, .15, .06, .03, .01))
def kit():
    o = {}; Z = lambda *q: lambda x, y, z: [(m, f(x, y, z)) for m, f in q]; one = lambda x, y, z: 0 * x - 1
    sz = lambda hw: Z(('seat', lambda x, y, z: np.maximum(np.abs(x) - hw * .66, y - .56)), ('metal', lambda x, y, z: np.maximum(np.abs(np.abs(x) - .055) - .014, np.abs(y - .565) - .022)), ('inside', one))
    o['seat'] = part(seat, (-.30, -.30, -.60), (.30, .82, .36), .014, sz(.25), (640, 150), err=.02, nw=.25); o['bucket'] = part(lambda x, y, z: seat(x, y, z, 1.), (-.30, -.30, -.60), (.30, .82, .36), .014, sz(.25), (640, 150), err=.02, nw=.25)
    o['bench'] = part(bench, (-.68, -.30, -.62), (.68, .74, .34), .018, Z(('seat', lambda x, y, z: np.maximum(np.minimum(np.abs(np.abs(x) - .33) - .22, np.abs(x) - .07), y - .5)), ('inside', one)), (620, 140), err=.02, nw=.25)
    o['steer'] = part(steer, (-.22, -.24, -.14), (.22, .24, .30), .0085, Z(('metal', lambda x, y, z: np.maximum(np.abs(np.abs(x) - .115) - .02, np.abs(y - .0) - .03)), ('gloss', lambda x, y, z: np.hypot(x, y + .012) - .022), ('inside', one)), (620, 170), err=.02, nw=.2)
    back = lambda x, y, z: rmax(np.maximum(-.0285 - (-.0 * x) + 0 * z, z + .0285), 0 * x - 1, .001)
    for n, k in (('mirror', 0.), ('mirror2', 1.)): o[n] = part(lambda x, y, z, k=k: mirror(x, y, z, k), (-.05, -.05, -.05), (.25, .15, .10), .007, Z(('chrome', lambda x, y, z: np.maximum(z + .0290, (np.abs((x - .118) / .092) ** 3 + np.abs((y - .05 - .1 * (x - .118)) / (.050 if not k else .040)) ** 3) - 1)), ('gloss', lambda x, y, z: np.maximum(z + .024, -.2 - x)), ('gloss', lambda x, y, z: np.minimum(y - .030 - .10 * (x - .118), x - .030)), ('paint', one)), (420, 110), err=.02, nw=.3)
    for n, m_ in (('handle', 'paint'), ('handle_c', 'chrome')): o[n] = part(handle, (-.01, -.02, -.10), (.035, .02, .10), .0042, Z((m_, one)), (150, 36), err=.03, nw=.3)
    o['caliper'] = part(caliper, (-.05, -.02, .02), (.06, .24, .24), .0085, Z(('caliper', one)), (260, 60), err=.03)
    o['tip'] = part(tip, (-1.1, -1.1, -1.7), (1.1, 1.1, 1.1), .075, Z(('metal', lambda x, y, z: .90 - np.hypot(x, y)), ('under', one)), (240, 60), err=.03)
    o['lightbar'] = part(lightbar, (-.64, -.03, -.17), (.64, .13, .17), .012, Z(('plastic', lambda x, y, z: y - .038), ('beaconR', lambda x, y, z: x + .17), ('beaconB', lambda x, y, z: .17 - x), ('gloss', one)), (560, 130), err=.02)
    o['taxi'] = part(taxi, (-.30, -.01, -.11), (.30, .18, .11), .010, Z(('plastic', lambda x, y, z: y - .022), ('paint2', one)), (260, 60), err=.02); o['binnacle'] = part(binnacle, (-.20, -.12, -.15), (.20, .12, .15), .009, Z(('gloss', lambda x, y, z: np.maximum(rot(y, z, -.25)[1] + .012, np.maximum(np.abs(x) - .135, np.abs(rot(y, z, -.25)[0]) - .047))), ('inside', one)), (320, 90), err=.02)
    return o
if __name__ == '__main__':
    import pickle; t = time.time()
    if 'rims' in sys.argv or len(sys.argv) < 2: R = rims(); pickle.dump(R, open(WORK + '/rims.pkl', 'wb')); print({k: [len(l[1]) for l in v] for k, v in R.items()})
    if 'kit' in sys.argv or len(sys.argv) < 2: K = kit(); pickle.dump(K, open(WORK + '/common.pkl', 'wb')); print({k: [len(l[1]) for l in v] for k, v in K.items()})
    print(round(time.time() - t, 1), 'с')
