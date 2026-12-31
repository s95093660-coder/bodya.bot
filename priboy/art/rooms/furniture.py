"""Мебель и мелочи для комнат. Вещь стоит спиной к z = 0 и смотрит на +z; ставят её через k.at(x, y, z, поворот)."""
import math
import numpy as np
from shape import FLAME, LAMP, M, ON, SCREEN

PI = math.pi
WOOD, DARK, PALE, BLACK, STEEL, BRASS, WHITE = M('#8a5a34', 'wood', .35), M('#4a2d1c', 'wood', .45), M('#c9a071', 'wood', .3), M('#17191c', gloss=.5), M('#c3cace', gloss=.8, metal=1), M('#d8a94a', gloss=.82, metal=1), M('#efeae0', gloss=.3)
LEAF, LEAF2, SOIL = M('#3f7a38', gloss=.35), M('#5d9a49', gloss=.35), M('#3a2a1e', gloss=.02)


def legs(k, w, d, h, m, r=.022, inset=.05, z0=0.):
    for a in (-1, 1):
        for b in (0, 1): k.cyl(a * (w / 2 - inset), 0, z0 + inset + b * (d - inset * 2), r * .75, h, m, r, 8, dens=.5)


def knob(k, x, y, z, m=BRASS, r=.014): k.ball(x, y, z + r * .6, r, m, 6, 4, dens=.4)
def handle(k, x, y, z, w=.14, m=STEEL, vert=False): (k.box(x, y - w / 2, z + .012, .014, w, .016, m, .005, dens=.4) if vert else k.box(x, y, z + .012, w, .014, .016, m, .005, dens=.4))


def books(k, x0, x1, y, z, h=.25, d=.17, fill=.94, pal=None):
    pal = pal or ['#8c3b2f', '#2f4d6b', '#c9a24a', '#3e5f45', '#e0d6c2', '#5b4a6b', '#a8563a', '#d8b98a', '#27313c', '#1f6f6a']; x = x0; r = k.r
    while x < x1 - .03:
        w = r.uniform(.022, .055); hh = h * r.uniform(.68, 1.); dd = d * r.uniform(.8, 1.); c = M(pal[r.integers(len(pal))], gloss=.25)
        if r.random() < fill: k.box(x + w / 2, y, z + dd / 2, w * .93, hh, dd, c, only='tfrl', dens=.55); r.random() < .5 and k.box(x + w / 2, y + hh * .72, z + dd + .001, w * .6, hh * .08, .002, M('#e8c878', gloss=.6), only='f', dens=.2)
        elif r.random() < .6: k.box(x + .09, y, z + d / 2, .18, .035, d * .9, c, only='tfr', dens=.5); k.box(x + .09, y + .035, z + d / 2, .16, .03, d * .8, M(pal[r.integers(len(pal))]), only='tfr', dens=.5); w = .2
        x += w


def shelf(k, w, h, n, d=.3, m=WOOD, fill='books', back=True, gap=()):
    """Стеллаж. gap — номера полок, где оставить пустую середину под добычу."""
    for s in (-1, 1): k.box(s * (w / 2 - .015), 0, d / 2, .03, h, d, m, .004)
    if back: k.box(0, .02, .012, w - .04, h - .04, .016, m, only='f')
    ys = [.07 + (h - .1) * i / n for i in range(n + 1)]
    for i, y in enumerate(ys):
        k.box(0, y - .013, d / 2, w - .05, .026, d - .01, m, .004)
        if i == n: continue
        H = (h - .1) / n - .05; k.r.random(); mid = i in gap; X0, X1 = -w / 2 + .05, w / 2 - .05
        if fill == 'books':
            if mid: books(k, X0, -.24, y + .013, .04, min(H, .27)); books(k, .24, X1, y + .013, .04, min(H, .27))
            else:
                a = X0 + (X1 - X0) * k.r.uniform(.45, 1.) if n > 2 else X1; books(k, X0, a, y + .013, .04, min(H, .27))
                if X1 - a > .18: decor(k, (a + X1) / 2, y + .013, d * .5, min(H, .24))
    k.solid(0, d / 2, w, d, h); return ys


def decor(k, x, y, z, h=.2, t=None):
    """Мелочь на полку: ваза, шар, рамка, кактус, шкатулка."""
    t = k.r.integers(6) if t is None else t; c = ['#c86a4a', '#2f7f86', '#e3c98c', '#e8e3d8', '#8a5a7a', '#5f7f5a'][k.r.integers(6)]
    if t == 0: k.lathe(x, y, z, [(.03, 0), (.06, h * .3), (.05, h * .6), (.02, h * .85), (.03, h)], M(c, gloss=.6), 10, .5)
    elif t == 1: k.cyl(x, y, z, .03, .02, BRASS, n=8, dens=.4); k.ball(x, y + .02 + h * .3, z, h * .3, M(c, gloss=.7), 10, 6, dens=.5)
    elif t == 2: k.box(x, y, z, .15, h * .8, .02, DARK, .004, rx=-.12, dens=.5); k.box(x, y + .02, z + .012, .12, h * .8 - .04, .006, M(c), rx=-.12, dens=.4)
    elif t == 3: cactus(k, x, y, z, h)
    elif t == 4: k.box(x, y, z, .16, h * .4, .11, M(c, 'leather', .3), .01, dens=.5); k.box(x, y + h * .4, z, .165, .012, .115, BRASS, dens=.3)
    else: k.lathe(x, y, z, [(.045, 0), (.05, .01), (.012, .03), (.012, h * .55), (.05, h * .6), (.055, h * .95)], M('#d9b45a', gloss=.9), 10, .5)


def cactus(k, x, y, z, h=.2): k.cyl(x, y, z, .035, .06, M('#b7603c'), .045, 8, dens=.5); k.ball(x, y + .06 + h * .3, z, .035, M('#4f8a4a'), 8, 6, sy=max(1, h * 6), dens=.4); k.ball(x + .035, y + .1, z, .016, M('#5f9a55'), 6, 4, sy=1.8, dens=.3); k.ball(x, y + .07 + h * .62, z, .012, M('#f0709a'), 6, 4, dens=.3)


def leafy(k, x, y, z, a, tilt, L, W, m, bend=.9):
    """Лист: изогнутая пластинка на черешке."""
    P = []; t = np.linspace(0, 1, 6)
    for i in range(6):
        w = W * math.sin(PI * min(1, t[i] ** .75 * .96 + .04)) * .5; th = tilt - bend * t[i]; q = [sum(math.cos(tilt - bend * u) for u in t[:i]) * L / 5, sum(math.sin(tilt - bend * u) for u in t[:i]) * L / 5]; P.append([(s * w, q[1] - abs(s) * w * -.25, q[0]) for s in (-1, 0, 1)])
    with k.at(x, y, z, a): k.sheet(P, m, .45, up=1)


def plant(k, h=1.2, pot='#b7603c', kind=0, r=.17):
    p = M(pot, gloss=.4); k.lathe(0, 0, 0, [(r * .7, 0), (r, .28 * r / .17, 1), (r * 1.08, .28 * r / .17), (r * 1.08, .33 * r / .17, 1), (r * .92, .33 * r / .17)], p, 14, .8); k.disc(0, .31 * r / .17, 0, r * .95, SOIL, 12, dens=.5); y0 = .31 * r / .17; R = k.r
    if kind == 0:   # фикус с крупными листьями
        for i in range(17):
            a, t = i * 2.4, (i + 1) / 17; hh = y0 + h * (.18 + .62 * t); k.tube([(0, y0 + h * .1 * t, 0), (math.sin(a) * .05, hh * .8, math.cos(a) * .05), (math.sin(a) * .1, hh, math.cos(a) * .1)], .006, LEAF2, 4, .2); leafy(k, math.sin(a) * .1, hh, math.cos(a) * .1, a, .95 - .5 * R.random(), .34 * h ** .5, .2 * h ** .5, LEAF if i % 3 else LEAF2, 1.1)
    elif kind == 1:   # пальма
        for i in range(3): k.tube([(0, y0, 0), (math.sin(i * 2.1) * .05, h * .4, math.cos(i * 2.1) * .05)], .014, M('#7a6a4a'), 5, .3)
        for i in range(13): a = i * 2.4; leafy(k, 0, h * .42 + .02 * i, 0, a, 1.25 - .07 * i, h * .62, .11, LEAF if i % 2 else LEAF2, 1.7)
    else:   # «тёщин язык»
        for i in range(11): a = i * 2.4; q = .06 * (i / 11) ** .5; leafy(k, math.sin(a) * q, y0 - .02, math.cos(a) * q, a, 1.5 - .02 * i, h * (.55 + .45 * R.random()), .075, LEAF if i % 2 else LEAF2, .14)
    k.solid(0, 0, r * 1.9, r * 1.9, h * .5)


def table_lamp(k, x, y, z, m='#c86a4a', shade='#ffcf8a', kind=ON, e=3.2, s=1.):
    k.lathe(x, y, z, [(.055 * s, 0), (.06 * s, .012), (.022 * s, .035), (.045 * s, .09 * s), (.05 * s, .13 * s), (.02 * s, .2 * s), (.008 * s, .23 * s)], M(m, gloss=.6), 12, .6)
    with k.mode(ghost=True): k.lathe(x, y + .21 * s, z, [(.13 * s, 0), (.085 * s, .17 * s)], M(shade, gloss=.05, emit=e, kind=kind), 14, .3); k.disc(x, y + .37 * s, z, .082 * s, M(shade, emit=e * 1.5, kind=kind), 12, dens=.2)


def floor_lamp(k, h=1.6, shade='#ffe0aa', kind=LAMP, e=2.6):
    k.cyl(0, 0, 0, .15, .025, BLACK, n=14, bev=.006); k.cyl(0, .025, 0, .011, h - .1, BLACK, n=6, dens=.4)
    with k.mode(ghost=True): k.lathe(0, h - .18, 0, [(.2, 0), (.13, .26)], M(shade, emit=e, kind=kind), 16, .3); k.disc(0, h + .08, 0, .13, M(shade, emit=e * 1.3, kind=kind), 12, dens=.2)
    k.solid(0, 0, .3, .3, .6)


def pendant(k, x, z, y=1.75, r=.22, m='#e2693c', H=2.7, e=5.):
    """Подвес: шнур, абажур, лампочка. Верх шнура обрывается под срезом крыши."""
    k.cyl(x, y + .2, z, .005, H - y - .2, BLACK, n=5, dens=.2); k.lathe(x, y, z, [(r, 0), (r * .8, .1), (r * .25, .19), (.02, .24)], M(m, gloss=.55), 16, .7)
    with k.mode(ghost=True): k.ball(x, y + .035, z, .055, M('#ffe7bd', emit=e, kind=LAMP), 10, 6, dens=.2)


# ── спальня ──
def bed(k, w=1.6, l=2.05, frame=WOOD, sheet='#ece6da', cover=None, head=None, side=0, tall=1.05):
    """Кровать изголовьем к стене. side — на какой половине спит хозяин: −1, 1; 0 — пустая."""
    cover = cover or M('#ffffff', 'patch', .05); head = head or frame; s = M(sheet, 'fabric', .04)
    k.box(0, 0, .04, w + .1, tall, .08, head, .03); k.box(0, .12, l / 2 + .06, w + .06, .2, l, frame, .02); k.box(0, .12, l + .07, w + .1, .34, .06, frame, .02)
    for a in (-1, 1):
        for z in (.12, l): k.cyl(a * (w / 2 - .04), 0, z, .03, .13, frame, n=8, dens=.4)
    k.box(0, .3, l / 2 + .06, w, .2, l - .04, s, .06, g=2)
    for a in (-1, 1): k.pillow(a * w * .24, .49, .34, w * .44, .17, .44, M('#f4efe6', 'fabric', .04), rx=.12, k=8)
    # одеяло: под ним спящий
    nu, nv, P = 19, 17, []; r = k.r; ph = r.random(4) * 6
    for j in range(nv):
        row = []; v = j / (nv - 1); z = .56 + v * (l - .42)
        for i in range(nu):
            u = i / (nu - 1) * 2 - 1; W = w / 2 + .035; over = max(0, abs(u) - .86) / .14; x = u / .86 * W if abs(u) < .86 else math.copysign(W + .015 * math.sin(over * 3), u); y = .545
            if side: dx = (x - side * w * .23) / (.19 + .05 * math.sin(v * 5)); y += (.205 - .085 * v) * math.exp(-dx * dx) * min(1, (1.04 - v) * 6)
            y += .012 * math.sin(x * 9 + ph[0]) * math.sin(z * 7 + ph[1]) + .009 * math.sin(x * 21 + z * 6 + ph[2]) - over ** 1.3 * .27 - (max(0, v - .93) / .07) ** 1.4 * .13; row.append((x, y, z if v < .93 else z - (v - .93) * .1))
        P.append(row)
    k.sheet(P, cover, 1.2, up=1, uv=True)
    k.sheet([[(u * (w / 2 + .03), .553 + ((.205) * math.exp(-(((u * w / 2) - side * w * .23) / .2) ** 2) if side else 0) + d * 8 * (.012 - abs(d - .006)) * 10, z) for u in np.linspace(-1, 1, 15)] for z, d in ((.44, .0), (.47, .006), (.6, .006), (.63, .0))], s, 1., up=1)
    k.solid(0, l / 2 + .05, w + .12, l + .12, .55, 1); return k.pt(side * w * .23, .57, .30)


def nightstand(k, m=WOOD, w=.45, h=.5, d=.4):
    k.box(0, .06, d / 2, w, h - .06, d, m, .012); k.box(0, h - .012, d / 2, w + .03, .024, d + .02, m, .006); k.box(0, 0, d / 2, w - .06, .06, d - .06, BLACK, dens=.3)
    for i in range(2): y = .1 + i * (h - .1) / 2; k.box(0, y, d + .004, w - .05, (h - .16) / 2, .014, m, .004); knob(k, 0, y + (h - .16) / 4, d + .012)
    k.solid(0, d / 2, w, d, h)


def wardrobe(k, w=1.5, h=2.2, d=.58, m=PALE, n=3, mirror=1):
    k.box(0, .05, d / 2, w, h - .05, d, m, .01); k.box(0, 0, d / 2, w - .04, .05, d - .05, BLACK, dens=.3); k.box(0, h, d / 2, w + .06, .05, d + .05, m, .012); q = w / n
    for i in range(n):
        x = -w / 2 + q * (i + .5); k.box(x, .08, d + .008, q - .02, h - .13, .02, m, .006)
        if i == mirror: k.box(x, .3, d + .02, q - .12, h - .6, .006, M('#a9bcc4', gloss=1.), .002, dens=.6)
        else:
            for a, b in ((.22, h * .42), (h * .55, h * .36)): k.box(x, a, d + .02, q - .14, b, .008, m, .004)
        handle(k, x + (q / 2 - .06) * (1 if i % 2 == 0 else -1), h * .5, d + .02, .16, BRASS, True)
    k.solid(0, d / 2, w, d, h)


def dresser(k, w=1.1, h=.82, d=.46, m=WOOD, rows=3, cols=2, mirror=True):
    k.box(0, .1, d / 2, w, h - .1, d, m, .012); legs(k, w, d, .11, m, .025); k.box(0, h - .005, d / 2, w + .05, .03, d + .03, m, .008); q, p = (w - .04) / cols, (h - .14) / rows
    for i in range(cols):
        for j in range(rows): x, y = -w / 2 + .02 + q * (i + .5), .12 + p * j; k.box(x, y + .008, d + .004, q - .016, p - .016, .016, m, .004); [knob(k, x + a * q * .22, y + p / 2, d + .014) for a in ((-1, 1) if q > .4 else (0,))]
    if mirror:
        with k.at(0, h + .5, .03): k.prism([(math.cos(a) * .36, math.sin(a) * .46) for a in np.linspace(0, 2 * PI, 22, endpoint=False)], .035, BRASS, .012, back=False); k.prism([(math.cos(a) * .325, math.sin(a) * .425) for a in np.linspace(0, 2 * PI, 22, endpoint=False)], .038, M('#9fb4bd', gloss=1.), back=False)
    k.solid(0, d / 2, w, d, h)


# ── гостиная ──
def sofa(k, w=2.1, c='#d29a3a', d=.92, tile='fabric', n=2, pal=('#2f6f7a', '#e8dcc6', '#c8563a'), arms=True, legm=DARK, plaid=None):
    m = M(c, tile, .06 if tile == 'fabric' else .4); legs(k, w - .1, d - .1, .12, legm, .024, z0=.05); k.box(0, .1, d / 2, w, .2, d, m, .04); a = .17 if arms else 0
    k.box(0, .28, .14, w - a * 2 + .02, .56, .24, m, .07, rx=-.1, g=2); q = (w - a * 2) / n
    for i in range(n): x = -w / 2 + a + q * (i + .5); k.box(x, .285, d / 2 + .1, q - .012, .17, d - .24, m, .055, g=2); k.pillow(x, .42, .33, q - .03, .42, .24, m, rx=-.18 - .02 * k.r.random(), k=8, p=4)
    if arms: [k.box(s * (w / 2 - a / 2), .1, d / 2, a, .5, d, m, .06, g=2) for s in (-1, 1)]
    for i, p in enumerate(pal): s = (-1, 1, -1)[i]; k.pillow(s * (w / 2 - a - .25 - .12 * (i > 1)), .44, .5 + .06 * (i > 1), .42, .4, .15, M(p, 'fabric', .05), yaw=-s * .35, rx=-.32, rz=.1 * s, k=7)
    if plaid:
        P = [[(w / 2 - a - .02 - u * .55 + .02 * math.sin(v * 9), y + .008 * math.sin(u * 20), z) for u in np.linspace(0, 1, 7)] for v, (y, z) in enumerate(((.86, .12), (.87, .2), (.8, .33), (.6, .4), (.475, .48), (.47, .7), (.46, .9), (.36, .955), (.2, .96)))]; k.sheet(P, M(plaid, 'fabric', .04), .9, up=1)
    k.solid(0, d / 2, w, d, .75, 1)


def armchair(k, c='#3f6f62', legm=DARK): sofa(k, .95, c, .88, 'fabric', 1, ('#e3c98c',), True, legm)


def coffee_table(k, w=1.1, d=.6, h=.42, m=WOOD, round_=False, items=True):
    if round_: k.cyl(0, h - .035, d / 2, w / 2, .035, m, n=22, bev=.01); [k.rod((math.cos(a) * w * .16, h - .03, d / 2 + math.sin(a) * w * .16), (math.cos(a) * w * .36, 0, d / 2 + math.sin(a) * w * .36), .018, DARK) for a in (.5, 2.6, 4.7)]; k.solid(0, d / 2, w * .8, w * .8, h)
    else: k.box(0, h - .035, d / 2, w, .035, d, m, .01); k.box(0, .14, d / 2, w - .12, .02, d - .12, m, .005, dens=.6); legs(k, w, d, h - .03, m, .025); k.solid(0, d / 2, w, d, h)
    if items: k.box(-w * .28, h, d * .42, .26, .012, .19, M('#c86a4a'), .003, .3, dens=.5); k.box(-w * .27, h + .012, d * .44, .24, .01, .17, M('#e8dcc6'), .003, .1, dens=.5); mug(k, w * .3, h, d * .62)


def mug(k, x, y, z, c='#e8e3d8'): k.lathe(x, y, z, [(.034, 0), (.038, .02), (.038, .09, 1), (.032, .09), (.032, .06)], M(c, gloss=.6), 10, .4); k.disc(x, y + .065, z, .033, M('#3a2114', gloss=.7), 8, dens=.2)


def rug(k, x, z, w, d, m=None, yaw=0., fringe=True):
    m = m or M('#ffffff', 'rug', .02)
    with k.at(x, 0, z, yaw):
        k.quad((-w / 2, .014, d / 2), (w / 2, .014, d / 2), (w / 2, .014, -d / 2), (-w / 2, .014, -d / 2), m, True, 1.1, (0, 1, 0), 4, 4)
        if fringe: [k.quad((s * w / 2, .012, d / 2), (s * (w / 2 + .06), .004, d / 2), (s * (w / 2 + .06), .004, -d / 2), (s * w / 2, .012, -d / 2), M('#d8c8a4', 'fabric', .02), None, .5, (0, 1, 0)) for s in (-1, 1)]


def rug_round(k, x, z, r, m): k.disc(x, .012, z, r, m, 28, dens=1.)


def tv_stand(k, w=1.7, h=.46, d=.42, m=WOOD):
    k.box(0, .07, d / 2, w, .03, d, m, .006); k.box(0, h - .035, d / 2, w, .035, d, m, .008); legs(k, w, d, .08, BLACK, .02)
    for s in (-1, 1): k.box(s * (w / 2 - .015), .1, d / 2, .03, h - .13, d, m, .004); k.box(s * w * .33, .105, d / 2 + .01, w * .31, h - .145, d - .02, m, .006); handle(k, s * (w * .33 - s * 0 - .0), h - .1, d + .004, .12, BRASS)
    k.box(0, .1, .03, w * .36, h - .14, .02, BLACK, dens=.5); k.solid(0, d / 2, w, d, h)


def picture(k, x, y, w, h, cols, frame=BRASS, kind=0, z=.0):
    """Картина на стене: рама, полотно, простой пейзаж мазками."""
    f = .045; k.box(x, y, z + .02, w, f, .04, frame, .01); k.box(x, y + h - f, z + .02, w, f, .04, frame, .01); [k.box(x + s * (w / 2 - f / 2), y + f, z + .02, f, h - f * 2, .04, frame, .01) for s in (-1, 1)]; W, H = w - f * 2, h - f * 2; Y = y + f
    q = lambda P, c, n: k.add(np.c_[np.asarray(P)[:, 0] * W + x - W / 2, np.asarray(P)[:, 1] * H + Y, np.full(len(P), z + .016 + n * .0012)], [(0, 0, 1)] * len(P), np.asarray(P) * (W, H), np.asarray(P) * (W, H), [(0, i, i + 1) for i in range(1, len(P) - 1)], M(c, 'fabric', .15), .6)
    q([(0, 0), (1, 0), (1, 1), (0, 1)], cols[0], 0); wave = lambda y0, a, f0, n: [(0, 0)] + [(1, 0)] + [(1 - i / 14, y0 + a * math.sin(i / 14 * f0 + n)) for i in range(15)]
    def band(y0, a, f0, c, n):
        t = np.linspace(0, 1, 13); T = y0 + a * np.sin(t * f0 + n); P = [(u, 0) for u in t] + [(u, v) for u, v in zip(t, T)]; F = [(i, i + 1, 14 + i) for i in range(12)] + [(i, 14 + i, 13 + i) for i in range(12)]; P = np.array(P); k.add(np.c_[P[:, 0] * W + x - W / 2, P[:, 1] * H + Y, np.full(len(P), z + .016 + n * .0012)], [(0, 0, 1)] * len(P), P * (W, H), P * (W, H), F, M(c, 'fabric', .15), .6)
    if kind == 0:   # море на закате
        q([(.62 + math.cos(a) * .11 * H / W, .62 + math.sin(a) * .11) for a in np.linspace(0, 2 * PI, 14, endpoint=False)], cols[3 % len(cols)], 1); band(.44, .012, 9, cols[1], 2); band(.27, .03, 12, cols[2], 3); q([(.2, .44), (.34, .44), (.32, .49), (.215, .49)], '#f3ead6', 4); q([(.265, .5), (.275, .5), (.275, .8), (.265, .8)], '#3a2a1e', 5); q([(.285, .52), (.38, .52), (.285, .78)], '#ffffff', 5)
    elif kind == 1: band(.5, .1, 5, cols[1], 1); band(.34, .07, 7, cols[2], 2); band(.18, .05, 9, cols[3 % len(cols)], 3)
    else:
        for i in range(6): a, b, s = k.r.uniform(.15, .85), k.r.uniform(.15, .85), k.r.uniform(.08, .22); q([(a + math.cos(t) * s * H / W, b + math.sin(t) * s) for t in np.linspace(0, 2 * PI, 3 + i % 3 * 4, endpoint=False)], cols[1 + i % (len(cols) - 1)], 1 + i)


def stove(k, w=1.5, d=1.05, h=2.05, H=2.7, m='#efe9dc'):
    """Белёная печь с изразцами: топка с углями, лежанка, чугунок."""
    p = M(m, 'plain', .06); t = M('#ffffff', 'azulejo', .55); k.box(0, 0, d / 2, w, .12, d + .08, M('#8a4f38', 'brick', .05), .01); k.box(0, .12, d / 2, w, h * .47, d, p, .03, g=2); k.box(-w * .14, .12 + h * .47, d * .42, w * .72, h * .5, d * .84, p, .05, g=2); k.box(-w * .14, h * .97 + .1, d * .42, w * .78, .06, d * .9, p, .02); k.box(-w * .14, h + .1, d * .34, .42, H - h - .1, .42, p, .02)
    k.box(0, .12 + h * .47 - .03, d / 2, w + .04, .05, d + .04, t, .012); k.box(0, .16, d + .006, w * .96, .2, .02, t, .004); k.box(-w * .14, h * .62, d * .84 + .008, w * .6, .44, .02, t, .004)
    k.box(w * .02, .44, d + .012, .52, .42, .03, BLACK, .01)
    with k.mode(ghost=True): k.box(w * .02, .49, d + .026, .42, .32, .012, M('#ff6a1c', gloss=.0, emit=2.6, kind=FLAME), only='f', dens=.3)
    for i in range(4): k.box(w * .02 - .15 + i * .1, .49, d + .036, .014, .32, .012, BLACK, dens=.2)
    for i in range(3): k.box(w * .02, .56 + i * .1, d + .038, .42, .012, .012, BLACK, only='tf', dens=.2)
    pot(k, w * .36, .12 + h * .47 + .02, d * .55); k.solid(0, d / 2, w, d, h)


def pot(k, x, y, z, s=1.): k.lathe(x, y, z, [(.07 * s, 0), (.13 * s, .09 * s), (.12 * s, .16 * s), (.085 * s, .19 * s, 1), (.1 * s, .205 * s), (.1 * s, .215 * s)], M('#23262a', gloss=.4), 12, .6); k.lathe(x, y + .215 * s, z, [(.1 * s, 0), (.05 * s, .03 * s), (.012 * s, .035 * s), (.016 * s, .055 * s), (0, .06 * s)], M('#30343a', gloss=.4), 12, .4)


def firewood(k, w=.7, n=4):
    for j in range(n):
        for i in range(int(w / .13) - j % 2):
            x = -w / 2 + .07 + .13 * i + .065 * (j % 2); r = .055 + .012 * k.r.random(); y = .06 + j * .108
            with k.at(x, y, 0, 0, PI / 2): k.cyl(0, 0, 0, r, .36, M('#6b4a30', 'wood', .05), n=8, top=M('#d9b483', 'wood', .05), dens=.5)
    k.solid(0, .18, w, .4, n * .11)


def fireplace(k, w=1.9, h=1.2, d=.5, H=2.7, m=None, brick='#4a4744'):
    m = m or M('#e6e1d8', 'marble', .5); b = M(brick, 'brick', .05); o = .92
    k.box(0, h, .17, w * .72, H - h, .34, M('#d8d2c6', 'plain', .05), .01); [k.box(s * (o / 2 + (w - o) / 4), 0, d / 2, (w - o) / 2, h - .16, d, m, .015) for s in (-1, 1)]; k.box(0, h - .32, d / 2, o + .02, .17, d, m, .01); k.box(0, h - .15, d / 2 + .03, w + .1, .08, d + .12, m, .015); k.box(0, h - .07, d / 2 + .04, w + .18, .05, d + .18, m, .015); k.box(0, 0, d + .22, w * .95, .05, .44, m, .015)
    k.box(0, 0, .03, o, h - .3, .05, b, only='f'); [k.box(s * (o / 2 - .02), 0, d / 2, .05, h - .3, d - .06, b, only='rl') for s in (-1, 1)]; k.box(0, 0, d / 2, o, .03, d - .05, b, only='t')
    for a, y, z in ((-.5, .1, .22), (.3, .1, .3), (.05, .19, .25)): k.tube([(-.3, y, z + a * .1), (.3, y + .02, z - a * .1)], .055, M('#2a1b13', 'wood', .02), 8, .5, cap=True)
    with k.mode(ghost=True): k.box(0, .035, .27, .62, .05, .3, M('#ff5a14', emit=2.4, kind=FLAME), .02, dens=.3); [k.ball(x, .1, z, .035, M('#ff8a2a', emit=3.4, kind=FLAME), 6, 4, dens=.2) for x, z in ((-.2, .24), (.02, .33), (.17, .2), (-.06, .2), (.24, .31))]
    for s in (-1, 1): k.lathe(s * .34, .03, d - .02, [(.02, 0), (.03, .02), (.012, .06), (.012, .2), (.026, .23), (0, .26)], BRASS, 8, .3)
    with k.at(w / 2 + .16, 0, .4): k.cyl(0, 0, 0, .08, .02, BLACK, n=10, dens=.4); k.cyl(0, .02, 0, .008, .66, BLACK, n=5, dens=.3); [k.rod((math.sin(a) * .05, .08, math.cos(a) * .05), (math.sin(a) * .05, .62, math.cos(a) * .05), .006, BRASS, 5, .2) for a in (0, 2.1, 4.2)]; k.ball(0, .7, 0, .025, BRASS, 8, 5, dens=.3)
    k.solid(0, d / 2 + .06, w + .1, d + .1, h)


def aquarium(k, w=1.1, h=.5, d=.4, base=.7):
    k.box(0, .05, d / 2, w + .06, base - .05, d + .04, M('#26323a', 'wood', .4), .012); [k.box(s * w * .25, .1, d + .024, w * .46, base - .16, .012, M('#2f3d46', 'wood', .4), .004) or knob(k, s * .05, base * .55, d + .032) for s in (-1, 1)]; k.box(0, base, d / 2, w, .06, d, M('#caa878', gloss=.1), dens=.6)
    with k.mode(ghost=True): k.box(0, base + .06, .02, w - .01, h - .1, .01, M('#1fb8c8', emit=.9), only='f', dens=.3); k.box(0, base + h, d / 2, w + .02, .05, d + .02, M('#10181c', gloss=.4), .01, dens=.4); k.box(0, base + h - .012, d / 2, w - .08, .01, d - .1, M('#d8fbff', emit=3.), only='bf', dens=.1)
    for i in range(7): x = -w * .42 + w * .84 * i / 6; leafy(k, x, base + .05, d * (.35 + .3 * (i % 2)), i * 1.7, 1.45, .22 + .12 * k.r.random(), .035, LEAF2, .3)
    for i, c in enumerate(('#ff7a2a', '#ffd23f', '#ff4f6a', '#e8f4ff', '#ff9a3a')):
        x, y, z = -w * .34 + i * w * .17, base + .16 + .07 * ((i * 3) % 4), d * (.4 + .08 * (i % 3)); k.ball(x, y, z, .022, M(c, emit=.55), 8, 5, sx=1.7, sz=.55, dens=.2); k.box(x - .045, y - .014, z, .022, .028, .004, M(c, emit=.4), dens=.1)
    k.ball(w * .3, base + .08, d * .5, .05, M('#7d8a8f', 'plain', .1), 8, 5, sy=.7, dens=.3); k.solid(0, d / 2, w + .06, d + .04, base + h); return k.pt(0, base + h * .5, d / 2)


# ── кухня ──
def kitchen(k, w=3., front='#6f9f92', top=None, tile=None, sink=.0, hob=1.1, upper=True, H=2.7, d=.6, gap=(), oven=True):
    """Гарнитур вдоль стены. sink, hob — положение мойки и плиты от левого края; gap — без верхних шкафов (окно): пары (от, до)."""
    top = top or M('#d8d2c6', 'marble', .55); f = M(front, 'plain', .35); n = round(w / .6); q = w / n; k.box(0, .1, d / 2 - .01, w, .76, d - .02, f, dens=.6); k.box(0, 0, d / 2 - .04, w, .1, d - .08, BLACK, dens=.3); k.box(0, .86, d / 2, w + .02, .04, d + .03, top, .008, g=3); k.quad((-w / 2, .9, .006), (w / 2, .9, .006), (w / 2, 1.45, .006), (-w / 2, 1.45, .006), tile or M('#ffffff', 'azulejo', .55), dens=1., nu=3)
    for i in range(n):
        x = -w / 2 + q * (i + .5); c = x + w / 2
        if oven and abs(c - hob) < q / 2: k.box(x, .22, d + .004, q - .02, .56, .03, BLACK, .01); k.box(x, .3, d + .02, q - .12, .3, .01, M('#1a1310', gloss=.9), .004, dens=.5); handle(k, x, .68, d + .02, q - .14); k.box(x, .8, d + .006, q - .02, .055, .025, M('#c4cacd', gloss=.7), .004, dens=.5); [knob(k, x + a * .1, .827, d + .018, BLACK, .016) for a in (-2, -1, 1, 2)]; k.box(x, .815, d + .02, .07, .024, .004, M('#50ffa8', emit=2.2), only='f', dens=.1); continue
        if i % 3 == 2: [k.box(x, .12 + j * .245, d + .004, q - .016, .235, .02, f, .006) or handle(k, x, .3 + j * .245, d + .012, .16, BRASS) for j in range(3)]
        else: k.box(x, .12, d + .004, q - .016, .725, .02, f, .006); k.box(x, .2, d + .016, q - .13, .56, .006, f, .003, dens=.6); handle(k, x + (q / 2 - .05) * (1 if i % 2 else -1), .72, d + .014, .14, BRASS, True)
    X = -w / 2 + sink; k.box(X, .895, d / 2 + .02, .52, .01, .42, STEEL, .004, dens=.6); k.box(X, .9005, d / 2 + .02, .44, .004, .34, M('#6d777c', gloss=.8), only='t', dens=.6); k.tube([(X, .9, .1), (X, 1.12, .1), (X, 1.2, .14), (X, 1.2, .22), (X, 1.15, .26)], .012, STEEL, 7, .4)
    X = -w / 2 + hob; k.box(X, .9, d / 2 + .01, .54, .012, .48, M('#101214', gloss=.8), .004, dens=.6); [k.cyl(X + a, .912, d / 2 + .01 + b, .07, .006, M('#2b3034', gloss=.5), n=12, dens=.3) for a in (-.13, .13) for b in (-.12, .12)]; pot(k, X - .13, .918, d / 2 - .11, .72); kettle(k, X + .13, .918, d / 2 + .13)
    if upper:
        for i in range(n):
            x = -w / 2 + q * (i + .5); c = x + w / 2
            if any(a < c < b for a, b in gap): continue
            if abs(c - hob) < q / 2: k.box(x, 1.55, .2, q - .06, .1, .4, STEEL, .01); k.box(x, 1.65, .13, .26, H - 1.65, .24, STEEL, .01); continue
            k.box(x, 1.45, .17, q - .004, .72, .34, f, .006); k.box(x, 1.465, .345, q - .02, .69, .018, f, .006); handle(k, x + (q / 2 - .05) * (1 if i % 2 else -1), 1.56, .352, .12, BRASS, True)
    k.solid(0, d / 2, w, d, .92)


def kettle(k, x, y, z, c='#c8402e'): m = M(c, gloss=.75); k.lathe(x, y, z, [(.075, 0), (.085, .03), (.075, .1), (.03, .14), (.012, .145), (.012, .165), (0, .17)], m, 12, .5); k.tube([(x - .06, y + .11, z), (x - .05, y + .19, z), (x + .05, y + .19, z), (x + .06, y + .11, z)], .008, BLACK, 5, .3); k.tube([(x + .07, y + .06, z), (x + .11, y + .1, z), (x + .125, y + .13, z)], .014, m, 6, .3, r1=.008)


def fridge(k, c='#d8574a', w=.68, h=1.78, d=.66):
    m = M(c, gloss=.75); k.box(0, .05, d / 2, w, h, d, m, .07, g=2); k.box(0, 0, d / 2, w - .1, .06, d - .1, BLACK, dens=.3); k.box(0, 1.22, d + .002, w - .05, .008, .01, BLACK, dens=.2); handle(k, -w / 2 + .1, 1.0, d + .012, .3, STEEL, True); handle(k, -w / 2 + .1, 1.46, d + .012, .18, STEEL, True)
    for i, q in enumerate(('#f2c94c', '#4fa8d8', '#f7f3ea', '#6fbf73', '#e8dcc6')): k.box(.02 + .07 * (i % 3), 1.05 - .1 * (i // 2), d + .004, .06, .05 + .03 * (i % 2), .006, M(q), .002, rz=.2 * (i % 3 - 1), dens=.2)
    k.solid(0, d / 2, w, d, h)


def chair(k, m=WOOD, seat='#c9703c', h=.46):
    legs(k, .42, .42, h, m, .02, .035); k.box(0, h - .02, .21, .44, .045, .44, m, .012); k.box(0, h + .025, .22, .4, .035, .38, M(seat, 'fabric', .05), .016, dens=.8); [k.rod((s * .18, h, .03), (s * .17, h + .46, -.02), .016, m) for s in (-1, 1)]; [k.box(0, h + .2 + .12 * i, -.004 - .012 * i, .35, .07, .018, m, .006, rx=-.1, dens=.6) for i in range(2)]; k.solid(0, .2, .42, .44, .9)


def stool(k, h=.46, c='#c8563a', m=DARK, r=.17): k.cyl(0, h - .04, 0, r, .05, M(c, 'leather', .3), n=14, bev=.018); [k.rod((math.cos(a) * r * .55, h - .03, math.sin(a) * r * .55), (math.cos(a) * r, 0, math.sin(a) * r), .014, m) for a in (.8, 2.37, 3.94, 5.51)]; k.solid(0, 0, r * 1.7, r * 1.7, h)


def table(k, w=1.3, d=.8, h=.75, m=WOOD, cloth=None):
    k.box(0, h - .035, 0, w, .035, d, m, .01); [k.box(a * (w / 2 - .07), 0, b * (d / 2 - .07), .06, h - .03, .06, m, .01, dens=.6) for a in (-1, 1) for b in (-1, 1)]; k.box(0, h - .11, 0, w - .14, .075, d - .14, m, dens=.5)
    if cloth:
        c = M(cloth[0], cloth[1], .05); k.box(0, h, 0, w + .02, .004, d + .02, c, dens=1., only='t'); n = 15
        for s, L, W in ((0, w, d), (1, d, w), (2, w, d), (3, d, w)):
            with k.at(0, h + .004, 0, s * PI / 2): k.sheet([[((i / (n - 1) - .5) * (L + .02), -v * .2, W / 2 + .012 + v * (.02 + .014 * math.sin(i * 1.9 + s))) for i in range(n)] for v in (0, .4, 1)], c, .8, up=-1, flip=False)
    k.solid(0, 0, w, d, h)


def bowl(k, x, y, z, c='#e8dcc0', fruit=True):
    k.lathe(x, y, z, [(.05, 0), (.06, .01), (.13, .07, 1), (.12, .072), (.05, .02)], M(c, gloss=.6), 14, .5)
    if fruit: [k.ball(x + math.cos(i * 2.2) * .06 * (i < 5), y + .075 + .05 * (i > 4), z + math.sin(i * 2.2) * .06 * (i < 5), .04, M(['#d8452e', '#e8a02c', '#7fa83a', '#e8c83a'][i % 4], gloss=.45), 8, 6, dens=.3) for i in range(6)]


def samovar(k, x, y, z, s=1.):
    m = M('#d8a83e', gloss=.95); k.lathe(x, y, z, [(.09 * s, 0), (.1 * s, .02 * s), (.05 * s, .05 * s), (.06 * s, .09 * s), (.12 * s, .16 * s), (.135 * s, .27 * s), (.115 * s, .34 * s, 1), (.13 * s, .35 * s), (.1 * s, .38 * s), (.04 * s, .42 * s), (.04 * s, .46 * s), (.07 * s, .47 * s)], m, 16, .7); k.tube([(x, y + .15 * s, z + .12 * s), (x, y + .15 * s, z + .2 * s), (x, y + .11 * s, z + .21 * s)], .012 * s, m, 6, .3)
    for q in (-1, 1): k.tube([(x + q * .12 * s, y + .3 * s, z), (x + q * .19 * s, y + .31 * s, z), (x + q * .19 * s, y + .24 * s, z), (x + q * .13 * s, y + .22 * s, z)], .009 * s, DARK, 5, .3)
    k.lathe(x, y + .47 * s, z, [(.03 * s, 0), (.065 * s, .03 * s), (.06 * s, .08 * s), (.03 * s, .1 * s), (.008 * s, .12 * s), (0, .13 * s)], M('#f2ece0', gloss=.6), 10, .4)


def flowers(k, x, y, z, vase='#3f7f8a', cols=('#e8486a', '#f0b83c', '#ffffff'), s=1.):
    k.lathe(x, y, z, [(.03 * s, 0), (.05 * s, .05 * s), (.04 * s, .13 * s), (.026 * s, .17 * s), (.036 * s, .2 * s)], M(vase, gloss=.65), 12, .5)
    for i in range(9): a, t = i * 2.4, .4 + .6 * k.r.random(); X, Y, Z = x + math.sin(a) * .1 * t * s, y + (.33 + .07 * math.cos(i * 5)) * s, z + math.cos(a) * .1 * t * s; k.rod((x, y + .17 * s, z), (X, Y, Z), .004 * s, LEAF, 4, .15); k.ball(X, Y, Z, .03 * s, M(cols[i % len(cols)], gloss=.1), 7, 5, sy=.7, dens=.3)
    for i in range(5): leafy(k, x, y + .18 * s, z, i * 1.3, 1.0, .16 * s, .05 * s, LEAF2, .9)


# ── прихожая, кабинет ──
def coat_rack(k, w=1.1):
    k.box(0, 1.55, .02, w, .12, .03, WOOD, .008); [k.tube([(x, 1.61, .035), (x, 1.6, .09), (x, 1.64, .1)], .008, BRASS, 5, .3) for x in np.linspace(-w * .4, w * .4, 5)]; k.box(0, 1.8, .13, w, .025, .26, WOOD, .006)
    for x, c, L in ((-w * .4, '#31506b', .92), (-w * .02, '#8a3b30', .78), (w * .36, '#5a6a4a', 1.)):
        P = [[(x + (u * .5) * (.2 + .13 * v ** .6) + .012 * math.sin(u * 14 + v * 4), 1.6 - v * L, .06 + .10 * math.cos(u * PI / 2) * (.6 + .4 * v) + .012 * math.sin(u * 17)) for u in np.linspace(-1, 1, 11)] for v in np.linspace(0, 1, 6)]; k.sheet(P, M(c, 'fabric', .05), .8, up=1, flip=False)
    k.lathe(-w * .22, 1.825, .13, [(.15, 0), (.1, .012, 1), (.085, .015), (.08, .09), (.02, .11), (0, .11)], M('#d8c08a', 'wicker', .05), 14, .5); k.lathe(w * .24, 1.825, .13, [(.09, 0), (.1, .05), (.07, .11), (0, .14)], M('#3f4f5a', 'fabric', .04), 12, .5)


def shoes(k, x, z, yaw=0., c='#e8e3d8', sole='#ffffff', s=1.):
    with k.at(x, 0, z, yaw, s=s):
        for q in (-1, 1):
            with k.at(q * .06, 0, 0, q * .06): k.box(0, 0, 0, .09, .025, .27, M(sole), .012, dens=.4); k.box(0, .02, -.05, .078, .085, .15, M(c, 'fabric', .1), .03, dens=.5); k.box(0, .02, .06, .08, .05, .13, M(c, 'fabric', .1), .024, dens=.4)


def shoe_shelf(k, w=.8): k.box(0, .28, .15, w, .025, .3, WOOD, .006); k.box(0, .06, .15, w, .02, .3, WOOD, .006, dens=.6); legs(k, w, .3, .28, BLACK, .012, .03); [shoes(k, -w * .33 + i * .27, .16, .0, c, d) for i, (c, d) in enumerate((('#c8402e', '#ffffff'), ('#2a2f36', '#2a2f36'), ('#e8e3d8', '#d8a24a')))]; k.solid(0, .15, w, .32, .3)


def desk(k, w=1.35, d=.65, h=.75, m=WOOD, lamp=LAMP, lc='#2f6f5a'):
    k.box(0, h - .035, d / 2, w, .035, d, m, .01); k.box(w / 2 - .23, .04, d / 2, .4, h - .075, d - .08, m, .008); [k.box(w / 2 - .23, .06 + i * .215, d - .036, .37, .2, .016, m, .005) or handle(k, w / 2 - .23, .17 + i * .215, d - .03, .12, BRASS) for i in range(3)]; k.box(-w / 2 + .03, 0, d / 2, .04, h - .035, d - .08, m, .006)
    X, Z = -w / 2 + .18, .16; k.cyl(X, h, Z, .08, .015, M(lc, gloss=.6), n=12, bev=.004, dens=.5); k.tube([(X, h, Z), (X, h + .3, Z), (X + .05, h + .38, Z + .03), (X + .15, h + .38, Z + .09)], .009, BRASS, 6, .4); k.lathe(X + .19, h + .31, Z + .11, [(.085, 0), (.07, .05), (.02, .08)], M(lc, gloss=.6), 12, .4)
    with k.mode(ghost=True): k.disc(X + .19, h + .318, Z + .11, .075, M('#fff0cc', emit=4., kind=lamp), 10, -1, .1)
    k.box(.02, h, d * .62, .3, .006, .21, M('#f4f0e6'), yaw=.12, dens=.4, only='tfr'); k.box(.08, h + .006, d * .6, .3, .004, .21, M('#e8f0f4'), yaw=-.1, dens=.4, only='t'); k.rod((.0, h + .014, d * .52), (.14, h + .014, d * .6), .005, M('#c8402e'), 5, .2); mug(k, w / 2 - .3, h, .2, '#c8563a'); k.solid(0, d / 2, w, d, h)


def office_chair(k, c='#26292e'):
    m = M(c, 'leather', .35); [k.rod((0, .08, 0), (math.sin(a) * .28, .05, math.cos(a) * .28), .018, STEEL, 6, .3) or k.ball(math.sin(a) * .28, .03, math.cos(a) * .28, .028, BLACK, 7, 5, dens=.2) for a in np.arange(5) * 2 * PI / 5]; k.cyl(0, .08, 0, .025, .36, STEEL, n=8, dens=.3); k.box(0, .43, 0, .5, .09, .5, m, .04); k.box(0, .56, -.24, .46, .62, .08, m, .04, rx=-.1, g=2); [k.tube([(s * .24, .47, -.12), (s * .29, .66, -.1), (s * .29, .68, .12), (s * .29, .66, .16)], .016, BLACK, 6, .3) for s in (-1, 1)]; k.solid(0, 0, .5, .5, .9)


def globe(k, x, y, z, r=.13): k.cyl(x, y, z, r * .6, .02, DARK, n=12, bev=.005, dens=.4); k.tube([(x + math.cos(a) * r * 1.12, y + r * 1.25 + math.sin(a) * r * 1.12, z) for a in np.linspace(-1.4, 1.4, 9)], .006, BRASS, 5, .3); k.ball(x, y + r * 1.25, z, r, M('#3f7fa8', gloss=.5), 14, 9, dens=.6); [k.ball(x + math.sin(a) * r * .55 * math.cos(b), y + r * 1.25 + math.sin(b) * r * .55, z + math.cos(a) * r * .55 * math.cos(b), r * .5, M('#c9b06a', gloss=.3), 8, 6, dens=.2) for a, b in ((.4, .3), (1.5, -.3), (-.7, .1), (2.6, .5))]


def clock(k, x, y, r=.17, z=0., m=BRASS):
    with k.at(x, y, z): k.prism([(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(0, 2 * PI, 24, endpoint=False)], .04, m, .012, back=False); k.prism([(math.cos(a) * r * .87, math.sin(a) * r * .87) for a in np.linspace(0, 2 * PI, 24, endpoint=False)], .043, M('#f7f2e6'), back=False); [k.box(math.sin(a) * r * .74, math.cos(a) * r * .74 - .008, .045, .008, .018, .003, BLACK, dens=.1, only='f') for a in np.arange(12) * PI / 6]; k.box(0, 0, .046, .01, r * .5, .003, BLACK, dens=.1, only='f'); k.box(r * .2, -.005, .047, r * .5, .01, .003, BLACK, dens=.1, only='f')


# ── окна и стены ──
def curtains(k, w, y0, y1, m, open_=.62, z=.1, side=(-1, 1)):
    """Шторы на карнизе: складки волной. open_ — какая доля окна открыта."""
    k.rod((-w / 2 - .22, y1 + .04, z), (w / 2 + .22, y1 + .04, z), .014, BRASS, 7, .4); [k.ball(s * (w / 2 + .24), y1 + .04, z, .03, BRASS, 8, 6, dens=.3) for s in (-1, 1)]; half = (w / 2 + .18); L = half * (1 - open_)
    for s in side:
        n = 21; P = [[(s * (half - L * (i / (n - 1)) * (1 - .10 * math.sin(v * PI))), y1 - v * (y1 - y0), z + (.045 + .02 * v) * math.sin(i * 1.85 + (s > 0)) + .01) for i in range(n)] for v in (0, .35, .7, 1)]; k.sheet(P, m, .9, up=1, flip=False)


def radiator(k, w=.8, h=.5): n = int(w / .075); [k.box(-w / 2 + (i + .5) * w / n, .12, .07, w / n * .82, h, .1, WHITE, .02, dens=.5) for i in range(n)]; k.rod((-w / 2 - .06, .2, .07), (-w / 2, .2, .07), .014, WHITE, 6, .2)


def carton(k, x, z, w=.4, h=.32, d=.35, yaw=0., y=0., c='#b98a58', tape=True):
    with k.at(x, y, z, yaw):
        m = M(c, 'plain', .04); k.box(0, 0, 0, w, h, d, m, .006); tape and k.box(0, h + .001, 0, .05, .001, d, M('#d8b98a', gloss=.4), only='t', dens=.3)
        if y == 0: k.solid(0, 0, w, d, h)
