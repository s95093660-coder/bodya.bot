"""Добыча: 31 вещь, сейф, инструменты. Вещь стоит на y = 0 и смотрит на +z; картина висит спиной к z = 0."""
import math
import numpy as np
from furniture import BLACK, BRASS, DARK, PALE, STEEL, WHITE, WOOD, picture
from plans import bottle
from shape import Kit, M, ON, SCREEN
PI = math.pi; GOLD, SILVER, INK = M('#f0b840', gloss=.86, metal=1), M('#e4eaed', gloss=.88, metal=1), M('#14171a', gloss=.7)
ring = lambda r, n=18, a0=0., a1=2 * PI: [(math.cos(a), math.sin(a)) for a in np.linspace(a0, a1, n)]
circ = lambda r, n=20, x=0., y=0.: [(x + math.cos(a) * r, y + math.sin(a) * r) for a in np.arange(n) * 2 * PI / n]
def rrect(w, h, r, n=4): return [(sx * (w / 2 - r) + math.cos(a) * r, sy * (h / 2 - r) + math.sin(a) * r) for sx, sy, a0 in ((1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI), (1, -1, PI * 1.5)) for a in np.linspace(a0, a0 + PI / 2, n)]
def gem(k, x, y, z, r, c): k.lathe(x, y, z, [(r * .55, r * .5), (r, 0), (0, -r * 1.1)][::-1], M(c, gloss=1., emit=.25), 8); k.disc(x, y + r * .5, z, r * .55, M(c, gloss=1., emit=.35), 8)


# ── карманное ──
def p_phone(k, c='#2f8fd0'): k.box(0, 0, 0, .075, .15, .012, M('#23262b', gloss=.7), .005); k.box(0, .012, .0065, .066, .118, .002, M(c, emit=.8, kind=SCREEN), only='f'); [k.box(-.018 + i * .018, .1 - j * .018, .0076, .012, .012, .001, M(q, emit=.9, kind=SCREEN), only='f') for j in range(2) for i, q in enumerate((('#ffd23f', '#ff6f91', '#7fe08a'), ('#ffffff', '#ff9a3a', '#b48cff'))[j])]; k.box(.018, .135, -.0075, .02, .008, .004, INK); [k.rod((-.02, .02, .0078), (.012, .06, .0078), .0012, WHITE, 4), k.rod((.012, .06, .0078), (.03, .055, .0078), .001, WHITE, 4)]
def p_watch(k):   # наручные часы с домиком кукушки на циферблате
    with k.at(0, .06, 0, 0, -.35): k.sheet([[(u * .015, math.cos(a) * .055, math.sin(a) * .055) for u in (-1, 0, 1)] for a in np.linspace(-PI * .82, PI * .82, 20)], M('#7a3f22', 'leather', .35), up=1)
    with k.at(0, .1, .034, 0, -.75): k.prism(circ(.034), .012, GOLD, .004); k.prism(circ(.029), .0135, M('#f7f0dd', gloss=.4), back=False); k.prism([(-.009, -.006), (.009, -.006), (.009, .008), (0, .017), (-.009, .008)], .0145, M('#8a4a2a'), back=False); k.prism(circ(.004, 8, 0, .002), .0155, INK, back=False); [k.box(math.sin(a) * .024, math.cos(a) * .024 - .002, .0137, .003, .004, .001, INK, only='f') for a in np.arange(12) * PI / 6]
def p_ring(k):
    with k.at(0, .024, 0, .5): k.tube([(math.cos(a) * .022, math.sin(a) * .022, 0) for a in np.linspace(0, 2 * PI, 25)], .0035, GOLD, 8); gem(k, 0, .032, 0, .011, '#36c8e8'); [k.rod((math.cos(a) * .006, .022, math.sin(a) * .006), (math.cos(a) * .0085, .033, math.sin(a) * .0085), .0012, GOLD, 5) for a in np.arange(4) * PI / 2 + .4]
def p_chain(k): t = np.linspace(0, 2 * PI, 44); P = [(math.sin(a) * .055 * (1 + .1 * math.sin(3 * a)), .006, math.cos(a) * .042 * (1 + .12 * math.cos(2 * a))) for a in t]; [k.ball(*p, .0058, GOLD, 7, 4) for p in P[:-1]]; gem(k, 0, .012, .058, .012, '#ff4f7a')
def p_buds(k):
    k.lathe(0, 0, 0, [(.02, 0), (.034, .008), (.036, .018, 1), (.036, .02)], WHITE, 22, sz=.8)
    with k.at(0, .02, -.027, 0, -1.15): k.lathe(0, 0, .027, [(.036, 0), (.034, .012), (.02, .02), (0, .021)], WHITE, 22, sz=.8)
    for s in (-1, 1): k.ball(s * .015, .026, 0, .0105, WHITE, 10, 7); k.rod((s * .015, .024, .004), (s * .017, .012, .012), .004, WHITE, 6); k.ball(s * .0115, .031, .004, .005, M('#8fd8e8'), 8, 5)
    k.ball(0, .01, .029, .0025, M('#6fffb0', emit=2.), 6, 4)
def p_bank(k):
    k.box(0, 0, 0, .075, .14, .022, M('#ffb6c9', gloss=.35), .009)
    for x, y, c, s in ((-.012, .085, '#ffffff', 1.), (.016, .038, '#5a4a52', .85)): q = M(c); k.prism(circ(.014 * s, 14, x, y), .0118, q, back=False); [k.prism([(x + e * .012 * s, y + .004 * s), (x + e * .0115 * s, y + .02 * s), (x + e * .003 * s, y + .012 * s)], .0118, q, back=False) for e in (-1, 1)]; [k.prism(circ(.002 * s, 6, x + e * .005 * s, y + .002 * s), .0125, M('#23262b' if c == '#ffffff' else '#ffe07a'), back=False) for e in (-1, 1)]; k.prism(circ(.0014 * s, 5, x, y - .003 * s), .0126, M('#ff6f91'), back=False)
    [k.ball(-.02 + i * .008, .128, .0115, .0018, M('#5fe8ff', emit=2.), 5, 3) for i in range(3)]; k.tube([(0, .14, 0), (.0, .165, .01), (.03, .17, .02), (.045, .13, .022), (.045, .09, .022)], .003, WHITE, 6)
def p_fish(k):
    m, d = M('#c99a5a', 'leather', .5), M('#8f6a3a', gloss=.4); t = np.linspace(0, 1, 11); prof = [(.012 + .034 * math.sin(PI * min(1, u ** .8 * 1.02)) ** .8 * (1 - .25 * u), u * .2) for u in t]
    with k.at(-.1, .02, 0, 0, 0, -PI / 2): k.lathe(0, 0, 0, prof, m, 14, sz=.42)
    k.prism([(.085, .02), (.14, .058), (.125, .02), (.14, -.016)], .006, d); k.prism([(-.02, .05), (.03, .046), (.045, .064), (-.01, .072)], .005, d); k.ball(-.082, .028, .013, .006, WHITE, 8, 5); k.ball(-.082, .028, .0175, .0032, INK, 6, 4); k.tube([(-.1, .02, 0), (-.13, .05, 0), (-.12, .08, .01), (-.09, .06, .01), (-.1, .022, .0)], .002, M('#e8dcc0'), 5)
def p_ticket(k):
    for a, c, q in ((-.12, '#ffd23f', '#e2443a'), (.14, '#5fd0c8', '#23607a')):
        with k.at(a * .2, .0, -.004 + a * .04, 0, -.25, a): k.box(0, 0, 0, .14, .07, .002, M(c, gloss=.2)); k.prism([(-.035 + .02 * math.cos(b) * (1 if i % 2 else .45), .036 + .02 * math.sin(b) * (1 if i % 2 else .45)) for i, b in enumerate(np.arange(10) * PI / 5 + .31)], .002, M(q), back=False); [k.box(.03, .014 + i * .014, .0012, .05 - i * .008, .006, .001, M(q), only='f') for i in range(3)]; [k.ball(.068, .008 + i * .011, 0, .0025, INK, 5, 3, sz=.7) for i in range(6)]
def p_keys(k):
    k.tube([(math.cos(a) * .02, .055 + math.sin(a) * .02, 0) for a in np.linspace(0, 2 * PI, 20)], .0022, STEEL, 6)
    for a, m in ((-.55, GOLD), (.05, SILVER), (.6, M('#d8804a', gloss=.86, metal=1))):
        with k.at(math.sin(a) * .016, .04, .003 * a, 0, 0, a): k.prism(circ(.012, 14, 0, -.008), .003, m, .0006); k.prism([(-.0032, -.05), (.0032, -.05), (.0032, -.018), (-.0032, -.018)], .003, m); [k.prism([(.003, -.046 + i * .008), (.0075, -.046 + i * .008), (.0075, -.042 + i * .008), (.003, -.042 + i * .008)], .003, m) for i in range(2)]
    with k.at(.026, .058, 0, 0, 0, 1.): k.prism(circ(.013, 16, 0, .016), .005, M('#e2443a', gloss=.6), .0012); k.prism(circ(.006, 12, 0, .016), .0056, WHITE, back=False)


# ── техника ──
def tv(k):
    k.box(0, .07, 0, 1.12, .66, .05, INK, .012); k.box(0, .1, .026, 1.07, .6, .002, M('#0e1a24', gloss=1.), only='f'); k.box(0, 0, 0, .42, .015, .22, INK, .006); k.box(0, .01, -.01, .09, .08, .03, INK, .005); k.box(.5, .078, .0265, .012, .006, .002, M('#ff3a2a', emit=3.), only='f'); k.prism([(-.53, .11), (-.18, .11), (.12, .69), (-.24, .69)], .0275, M('#1c3040', gloss=1.), back=False)
def laptop(k):
    k.box(0, 0, .02, .34, .016, .23, M('#aab3b8', gloss=.75), .006); [k.box(-.135 + i * .03, .016, -.045 + j * .032, .024, .003, .025, INK, only='tf') for i in range(10) for j in range(4)]; k.box(0, .0165, .1, .1, .001, .055, M('#8f999f', gloss=.7), only='t')
    with k.at(0, .012, -.09, 0, -.3): k.box(0, 0, 0, .34, .225, .009, M('#aab3b8', gloss=.75), .004); k.box(0, .012, .005, .32, .2, .001, M('#1a5f8a', emit=.9, kind=SCREEN), only='f'); [k.box(-.1 + i * .1, .05 + .03 * i, .0056, .06, .05, .001, M(c, emit=1., kind=SCREEN), only='f') for i, c in enumerate(('#ff8a5a', '#ffd86a', '#8fe8d0'))]
def tablet(k):
    with k.at(0, .012, -.02, 0, -.45): k.box(0, 0, 0, .2, .26, .01, INK, .005); k.box(0, .012, .0052, .182, .236, .001, M('#3f2f7a', emit=.9, kind=SCREEN), only='f'); k.prism([(-.09, .05), (-.03, .13), (.01, .09), (.05, .16), (.09, .08), (.09, .013), (-.09, .013)], .0062, M('#ff7a9a', emit=.9, kind=SCREEN), back=False); k.prism(circ(.022, 14, .045, .2), .0062, M('#ffe07a', emit=1.2, kind=SCREEN), back=False)
    k.box(0, 0, -.05, .1, .014, .12, STEEL, .005); k.rod((0, .012, -.09), (0, .16, -.085), .006, STEEL)
def console(k):
    k.box(0, 0, 0, .34, .062, .24, INK, .014); k.box(0, .062, 0, .3, .004, .2, M('#2b3138', gloss=.4), .002); k.box(0, .028, .121, .28, .006, .003, M('#3fc8ff', emit=2.6), only='f'); k.disc(.11, .067, .05, .016, M('#3fc8ff', emit=2.), 14)
    with k.at(.05, .068, .02, .5): gamepad(k)
def gamepad(k, c='#e8ecee'):
    m = M(c, gloss=.4)
    with k.at(0, .02, 0, 0, -PI / 2): k.prism([(-.078, -.05), (-.058, -.056), (-.036, -.022), (.036, -.022), (.058, -.056), (.078, -.05), (.072, .012), (.05, .034), (-.05, .034), (-.072, .012)], .028, m, .008)
    [k.cyl(s * .024, .046, .008, .009, .01, INK, n=10, bev=.002) for s in (-1, 1)]; [k.ball(.052 + math.cos(a) * .011, .048, -.008 + math.sin(a) * .011, .0045, M(q, gloss=.6), 7, 4) for a, q in zip(np.arange(4) * PI / 2, ('#ff5a5a', '#5fd08a', '#5aa8ff', '#ffd24a'))]; k.box(-.052, .047, -.008, .022, .003, .007, INK); k.box(-.052, .047, -.008, .007, .003, .022, INK)
def camera(k):
    k.box(0, 0, 0, .145, .085, .055, INK, .012); k.box(0, .02, 0, .147, .036, .057, M('#3a2a22', 'leather', .3), .006); k.box(0, .083, -.002, .05, .024, .045, INK, .008); [k.cyl(x, .083, 0, r, .014, STEEL, n=12, bev=.003) for x, r in ((.052, .013), (-.054, .011), (.03, .006))]
    with k.at(0, .044, .027, 0, PI / 2): k.lathe(0, 0, 0, [(.04, 0), (.04, .02, 1), (.036, .022), (.036, .05, 1), (.031, .052), (.029, .042)], INK, 20); k.disc(0, .043, 0, .029, M('#4a6fd0', gloss=1., emit=.12), 18); k.cyl(0, .022, 0, .0368, .006, M('#d8452e', gloss=.6), n=20)
    k.ball(.055, .07, .027, .006, M('#ffd0a0', gloss=1.), 8, 5); k.tube([(-.072, .07, 0), (-.11, .05, .03), (-.09, .01, .06), (0, .005, .085), (.09, .01, .06), (.11, .05, .03), (.072, .07, 0)], .0045, M('#c8402e', 'fabric', .1), 6)
def speaker(k):
    k.box(0, 0, 0, .2, .32, .19, M('#8a5230', 'wood', .5), .018); k.box(0, .012, .096, .18, .296, .004, INK, .002)
    for y, r in ((.11, .068), (.235, .038)):
        with k.at(0, y, .097, 0, PI / 2): k.lathe(0, 0, 0, [(r, 0), (r, .008), (r * .86, .012), (r * .8, .002), (r * .4, -.012), (r * .36, .002), (0, .008)], M('#3a4046', gloss=.4), 20); k.lathe(0, .0, 0, [(r * 1.04, .001), (r * 1.04, .006), (r * .98, .009)], STEEL, 20)
    k.ball(.07, .295, .099, .005, M('#5fffb0', emit=2.6), 6, 4)
def coffee(k):
    m = M('#c8402e', gloss=.85); k.box(0, 0, 0, .27, .05, .32, INK, .012); k.box(0, .05, -.09, .27, .25, .14, m, .02); k.box(0, .24, .02, .27, .11, .27, m, .025); k.box(0, .35, -.02, .24, .014, .2, STEEL, .004); [k.cyl(-.07 + i * .07, .364, -.02, .024, .045, WHITE, .03, 12, top=M('#d8d2c6')) for i in range(3)]; k.cyl(0, .2, .07, .034, .045, STEEL, n=16); k.rod((0, .222, .1), (0, .215, .2), .011, INK, 8); k.cyl(0, .05, .06, .034, .055, WHITE, .042, 14, top=M('#4a2a18', gloss=.7)); k.tube([(.042, .095, .06), (.066, .09, .06), (.06, .066, .06), (.038, .063, .06)], .005, WHITE, 6)
    with k.at(.08, .3, .156, 0, PI / 2): k.cyl(0, 0, 0, .026, .006, WHITE, n=16)
    k.ball(-.05, .3, .157, .008, M('#ffb03a', emit=2.6), 7, 4); k.ball(-.085, .3, .157, .008, STEEL, 7, 4); k.tube([(.11, .25, .12), (.12, .18, .15), (.12, .12, .15)], .005, STEEL, 6); k.box(0, .052, .09, .2, .006, .12, STEEL, .002)


# ── искусство ──
def painting(k): picture(k, 0, 0, .86, .62, ['#f0a35a', '#d8604a', '#5a3f6a', '#ffe08a'], BRASS, 0)
def vase(k):
    b, d, w = M('#2f7fae', gloss=.95), M('#1f5a86', gloss=.95), M('#eef4f4', gloss=.9); k.lathe(0, 0, 0, [(.075, 0), (.08, .012), (.07, .025), (.12, .11), (.145, .2), (.135, .29), (.08, .37), (.058, .42), (.065, .45), (.095, .475, 1), (.085, .474), (.05, .42)], b, 26); k.lathe(0, 0, 0, [(.1285, .13), (.147, .185), (.1475, .2)], w, 26); k.lathe(0, 0, 0, [(.0835, .37), (.0635, .41)], M('#e8b23c', gloss=1.), 26)
    for i in range(4):   # дельфины по кругу
        with k.at(0, .235, 0, i * PI / 2 + .5): k.prism([(-.052, -.02), (-.03, .004), (.0, .018), (.012, .032), (.018, .015), (.04, .004), (.058, -.008), (.042, -.012), (.014, -.006), (-.014, -.008), (-.036, -.022), (-.046, -.04), (-.05, -.03), (-.066, -.028)], .151, w, back=False)
def clock(k):
    w, h = M('#6a3a22', 'wood', .6), .2; k.box(0, 0, 0, .3, .04, .16, w, .01); k.box(0, .04, 0, .24, .2, .12, w, .008); k.box(0, .06, 0, .3, .012, .14, GOLD, .004); [k.lathe(s * .118, .072, .062, [(.014, 0), (.01, .015), (.012, .08), (.01, .14), (.015, .155)], GOLD, 10) for s in (-1, 1)]
    with k.at(0, .24, -.06): k.prism([(-.145, 0), (.145, 0), (.12, .035), (.06, .07), (0, .11), (-.06, .07), (-.12, .035)], .125, w, .008)
    k.lathe(0, .345, 0, [(.02, 0), (.012, .012), (.02, .026), (.006, .045), (0, .06)], GOLD, 10)
    with k.at(0, .152, .06): k.prism(circ(.084, 26), .014, GOLD, .005); k.prism(circ(.072, 26), .0155, M('#f7f0dd', gloss=.5), back=False); [k.box(math.sin(a) * .06, math.cos(a) * .06 - .005, .0158, .005, .011, .001, INK, only='f') for a in np.arange(12) * PI / 6]; k.prism([(-.004, 0), (.004, 0), (.002, .045), (-.002, .045)], .0168, INK, back=False); k.prism([(0, -.004), (0, .004), (.034, .014), (.036, .008)], .0168, INK, back=False)
def whale(k):
    b, g = M('#b8783a', gloss=.74, metal=1), M('#e0b068', gloss=.85, metal=1); k.box(0, 0, 0, .36, .035, .15, M('#23262a', 'marble', .8), .008); k.rod((0, .03, 0), (0, .1, 0), .012, GOLD, 8); t = np.linspace(0, 1, 15); P = []
    ctr = [(-.17 + .33 * u ** 1.25, .15 + .10 * max(0, u - .55) ** 1.4 * 3, 0) for u in t]; R = [.001 if u == 0 else .006 + .078 * math.sin(PI * min(1., (u + .02) ** .56)) ** .7 * (1 - .55 * u) for u in t]
    for j, (c, r) in enumerate(zip(ctr, R)): P.append([(c[0], c[1] + math.sin(a) * r * .86, math.cos(a) * r) for a in np.linspace(0, 2 * PI, 17)])
    P = np.array(P); a, c = np.gradient(P, axis=1), np.gradient(P, axis=0); N = np.cross(a, c); C = np.array(ctr)[:, None]; N *= np.sign((N * (P - C)).sum(-1, keepdims=True).mean()); S = np.stack(np.meshgrid(np.linspace(0, .45, 17), np.linspace(0, .34, 15)), -1); from shape import grid_faces; k.add(P, N, S, S, grid_faces(17, 15), b)
    with k.at(.16, .235, 0, 0, 0, .7): k.at; [k.sheet([[(-.01 + v * .06, .008 * math.sin(v * 3), s * (.004 + u * .085) + 0) if u else (-.012 + v * .05, 0, 0) for u in (0, .5, 1.)] for v in (0, .5, 1)], b, up=1) for s in (-1, 1)]; [k.sheet([[(-.01 + v * .06, .008 * math.sin(v * 3) - .001, s * (.004 + u * .085) + 0) if u else (-.012 + v * .05, -.001, 0) for u in (0, .5, 1.)] for v in (0, .5, 1)], b, up=-1) for s in (-1, 1)]
    for s in (-1, 1):
        with k.at(-.06, .125, s * .06, 0, s * .5, .0): k.prism([(0, 0), (.035, .01), (.09, -.045), (.05, -.03)], .008, b, .002)
        k.ball(-.115, .158, s * .058, .006, INK, 7, 5)
    [k.tube([(-.155 + i * .004, .132 - i * .011, z) for z in np.linspace(-.035 - i * .006, .035 + i * .006, 5)], .0022, g, 4) for i in range(3)]; [k.tube([(-.09, .215, 0), (-.095 + s * .02, .27, 0), (-.095 + s * .05, .275, 0), (-.095 + s * .06, .255, 0)], .004, SILVER, 5, r1=.001) for s in (-1, 1)]
def guitar(k):
    body = lambda s: [(x * s, y * s) for x, y in [(0, .0), (.1, .01), (.17, .06), (.19, .14), (.165, .22), (.12, .275), (.115, .315), (.14, .375), (.125, .44), (.07, .475), (0, .48), (-.07, .475), (-.125, .44), (-.14, .375), (-.115, .315), (-.12, .275), (-.165, .22), (-.19, .14), (-.17, .06), (-.1, .01)]]; w, d = M('#d8893a', 'wood', .75), M('#5a2f1c', 'wood', .6)
    [k.rod((0, .3, -.1), (x, 0, z), .008, BLACK, 6) for x, z in ((-.16, -.22), (.16, -.22), (-.14, .1), (.14, .1))]; [k.rod((s * .14, .04, -.06), (s * .14, .05, .09), .009, BLACK, 6) for s in (-1, 1)]
    with k.at(0, .06, -.02, 0, -.16): k.prism(body(1.), .09, w, .008, side=d); k.prism(circ(.062, 20, 0, .27), .0905, M('#e8d8b0'), back=False); k.prism(circ(.05, 20, 0, .27), .091, INK, back=False); k.box(0, .12, .096, .12, .018, .012, d, .003); k.box(0, .33, .094, .052, .62, .02, d, .005); k.box(0, .94, .085, .075, .15, .018, w, .004); [k.box(0, .36 + i * .055, .1055, .052, .002, .002, SILVER, only='f') for i in range(10)]; [k.rod((x, .13, .104), (x, .95, .108), .0011, SILVER, 4) for x in np.linspace(-.019, .019, 6)]; [k.ball(s * .046, .97 + i * .04, .09, .009, GOLD, 7, 4) for s in (-1, 1) for i in range(3)]; k.prism([(.03, .19), (.1, .15), (.12, .2), (.07, .26), (.045, .24)], .0908, M('#5a2f1c', gloss=.8), back=False)


# ── драгоценности ──
def jewel(k):
    v = M('#7a2f5a', 'leather', .5); k.box(0, 0, 0, .24, .09, .16, v, .012); k.box(0, .084, 0, .22, .008, .14, M('#e8c8d8', 'fabric', .1), only='t'); [k.box(s * .11, .0, z, .026, .02, .026, GOLD, .006) for s in (-1, 1) for z in (-.066, .066)]; k.box(0, .035, .081, .04, .035, .006, GOLD, .003)
    with k.at(0, .09, -.08, 0, -1.0): k.box(0, 0, 0, .24, .15, .03, v, .012); k.box(0, .012, .0155, .21, .125, .002, M('#cfe0e8', gloss=1.), only='f')
    [k.ball(-.08 + i * .0125, .1 + .012 * math.sin(i * .9), .02 + .03 * math.cos(i * .8), .0075, M('#fff4ea', gloss=.95), 8, 5) for i in range(14)]; gem(k, .06, .105, .02, .014, '#3fe0a0'); gem(k, -.02, .106, -.02, .012, '#ff4f6a'); gem(k, .02, .104, .045, .01, '#4fb0ff'); k.tube([(.03 + math.cos(a) * .022, .1, -.02 + math.sin(a) * .022) for a in np.linspace(0, 2 * PI, 18)], .0035, GOLD, 6)
def watch(k):
    with k.at(0, .058, 0, 0, -.3): k.sheet([[(u * .016, math.cos(a) * .055, math.sin(a) * .055) for u in (-1, 0, 1)] for a in np.linspace(-PI * .84, PI * .84, 26)], GOLD, up=1); [k.box(0, math.cos(a) * .055 - .002, math.sin(a) * .055, .034, .004, .006, M('#d89a2c', gloss=.9, metal=1), rx=-a) for a in np.linspace(-PI * .8, PI * .8, 15)]
    with k.at(0, .1, .036, 0, -.75): k.prism(circ(.034, 24), .013, GOLD, .004); k.prism(circ(.027, 24), .0145, M('#123a5a', gloss=1.), back=False); [k.box(math.sin(a) * .022, math.cos(a) * .022 - .002, .0147, .0025, .005, .001, GOLD, only='f') for a in np.arange(12) * PI / 6]; k.prism([(-.0015, 0), (.0015, 0), (0, .018)], .0156, WHITE, back=False); k.prism([(0, -.0015), (0, .0015), (.013, .004)], .0156, WHITE, back=False)
def coins(k):
    k.box(0, 0, 0, .3, .02, .21, M('#1f4f3f', 'leather', .4), .006); k.box(-.072, .02, 0, .135, .006, .19, M('#f0e8d4')); k.box(.072, .02, 0, .135, .006, .19, M('#f0e8d4')); k.box(0, .018, 0, .012, .006, .2, GOLD, .002)
    for i in range(6):
        for j in range(4): x = (-.115 + (i % 3) * .042) if i < 3 else (.03 + (i % 3) * .042); m = (GOLD, SILVER, M('#d8804a', gloss=.86, metal=1))[(i * 2 + j) % 3]; k.cyl(x, .026, -.066 + j * .044, .0165, .004, m, n=14, bev=.001); k.disc(x, .0305, -.066 + j * .044, .011, M(('#c8902a', '#b9c0c4', '#a85a2a')[(i * 2 + j) % 3], gloss=1.), 10)
def silver(k):
    k.box(0, 0, 0, .34, .06, .24, M('#4a2a1c', 'wood', .6), .01); k.box(0, .055, 0, .31, .006, .21, M('#2f4f8a', 'fabric', .1), only='t')
    with k.at(0, .06, -.12, 0, -.75): k.box(0, 0, 0, .34, .235, .022, M('#4a2a1c', 'wood', .6), .008); k.box(0, .014, .0115, .3, .2, .002, M('#2f4f8a', 'fabric', .1), only='f')
    for i in range(7):
        x = -.126 + i * .042; k.box(x, .061, .03, .009, .004, .11, SILVER, .0015)
        if i % 3 == 0: [k.box(x + e * .006, .061, -.055, .003, .004, .05, SILVER, .001) for e in (-1, 0, 1)]; k.box(x, .061, -.027, .017, .004, .014, SILVER, .0015)
        elif i % 3 == 1: k.ball(x, .064, -.045, .013, SILVER, 10, 6, sy=.4, sz=1.7)
        else: k.box(x, .061, -.045, .014, .003, .075, SILVER, .001)


# ── магазинное и сейф ──
def till(k):
    k.box(0, 0, 0, .4, .1, .36, M('#3a4148', gloss=.4), .01); k.box(0, .02, .19, .37, .07, .03, M('#23282d', gloss=.4), .006); k.box(0, .03, .1, .36, .055, .16, INK, .004); [k.box(-.125 + i * .083, .086, .11, .07, .006, .14, M(c, gloss=.2), .001) for i, c in enumerate(('#7fb08a', '#d8a06a', '#8fa8d0', '#c88a9a'))]; [k.cyl(-.13 + i * .05, .088, .196, .014, .008 + .004 * (i % 3), (GOLD, SILVER)[i % 2], n=10) for i in range(6)]
    k.box(0, .1, -.06, .3, .09, .2, M('#4a525a', gloss=.4), .012); [k.box(-.09 + (i % 4) * .036, .19, -.1 + (i // 4) * .034, .026, .012, .024, M('#e8ecee' if i % 5 else '#ffb03a', gloss=.3), .003) for i in range(12)]
    with k.at(.09, .19, -.09, 0, -.35): k.box(0, 0, 0, .1, .07, .02, INK, .004); k.box(0, .014, .0105, .084, .042, .001, M('#5fffb0', emit=1.8, kind=SCREEN), only='f')
def perfume(k): k.box(0, 0, 0, .19, .045, .12, M('#f0c8d8', gloss=.5), .006); k.box(0, .045, 0, .17, .004, .1, M('#ffffff', 'fabric', .1), .001); bottle(k, -.055, .048, 0, '#e8709a', .95, 1); bottle(k, .0, .048, 0, '#f0b84a', 1.05, 0); bottle(k, .055, .048, 0, '#5fb8d8', .9, 2); k.tube([(-.095, .02, .061), (-.03, .024, .0625), (.03, .018, .0625), (.095, .024, .061)], .004, GOLD, 5)
def shoes(k):
    k.box(0, 0, 0, .33, .11, .21, M('#e2693c', gloss=.2), .006); k.box(0, .085, 0, .34, .03, .22, M('#f0ece0', gloss=.2), .005); k.box(0, .03, .1065, .18, .035, .001, M('#ffffff'), only='f')
    for s in (-1, 1):
        with k.at(s * .068, .115, -.0, .12 * s): k.box(0, 0, 0, .092, .032, .27, M('#ffffff', gloss=.3), .015); k.box(0, .026, -.05, .08, .1, .15, M('#28b8c8', 'fabric', .2), .034); k.box(0, .026, .062, .083, .058, .14, M('#28b8c8', 'fabric', .2), .027); k.box(0, .05, .02, .05, .05, .06, WHITE, .012, rx=.55); k.box(s * .042, .045, -.02, .004, .022, .1, M('#ffd23f'), .002, rx=.3)
def phones(k): [k.box(-.17 + i * .085, 0, 0, .05, .02, .05, STEEL, .004) for i in range(5)]; [phone1(k, -.17 + i * .085, .012, .006, c, b) for i, (c, b) in enumerate((('#ff7a9a', '#d8dee2'), ('#4fd0ff', '#23262b'), ('#ffd24a', '#c8402e'), ('#8fe07a', '#2f4d6b'), ('#b48cff', '#e8b23c')))]
def phone1(k, x, y, z, c, b):
    with k.at(x, y, z, 0, -.4): k.box(0, 0, 0, .073, .15, .009, M(b, gloss=.8), .004); k.box(0, .006, .0048, .066, .138, .001, M(c, emit=1.1, kind=SCREEN), only='f'); k.prism(circ(.016, 12, 0, .085), .0062, M('#ffffff', emit=1.3, kind=SCREEN), back=False)
def cash(k):
    g, b = M('#6fa86a', gloss=.15), M('#a8d09a', gloss=.15)
    for x, y, z, a in ((-.09, 0, 0, .05), (.09, 0, .01, -.06), (-.08, .034, .0, -.08), (.095, .034, .0, .1), (0, .068, .0, .35)):
        with k.at(x, y, z, a): k.box(0, 0, 0, .165, .032, .08, g, .003, top=b); k.box(0, -.0005, 0, .034, .0335, .0815, M('#f7efe0'), .001); k.disc(-.05, .0328, 0, .02, g, 12); k.disc(.05, .0328, 0, .02, g, 12)
def gold(k):
    for s in (0, 1):
        with k.at(-.02 + s * .05, s * .052, -.03 + s * .015, .15 + s * .5): P = [(-.11, 0), (.11, 0), (.085, .05), (-.085, .05)]; k.at; ingot(k)
def ingot(k):
    w, d, h, q = .12, .052, .05, .016; m = GOLD; A = [(-w, 0, d), (w, 0, d), (w, 0, -d), (-w, 0, -d)]; B = [(-w + q, h, d - q), (w - q, h, d - q), (w - q, h, -d + q), (-w + q, h, -d + q)]; [k.quad(A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i], m) for i in range(4)]; k.quad(*B, m)
    with k.at(0, h, 0, 0, -PI / 2): e = M('#a8741a', gloss=.9); k.prism([(-.004, -.024), (.004, -.024), (.004, .014), (-.004, .014)], .0012, e, back=False); k.prism([(-.014, .004), (.014, .004), (.014, .009), (-.014, .009)], .0012, e, back=False); k.prism([(math.cos(a) * .024, -.006 + math.sin(a) * .02) for a in np.linspace(PI, 2 * PI, 10)] + [(math.cos(a) * .017, -.006 + math.sin(a) * .013) for a in np.linspace(2 * PI, PI, 10)], .0012, e, back=False); k.prism(circ(.006, 10, 0, .02), .0012, e, back=False)


# ── сейф: корпус и дверца отдельно ──
STEELB = M('#3d5563', gloss=.55)
def safe(k):
    m = STEELB; i = M('#1f2a32', gloss=.2); k.box(-.345, .05, 0, .05, .9, .64, m, .012); k.box(.345, .05, 0, .05, .9, .64, m, .012); k.box(0, .9, 0, .74, .05, .64, m, .012); k.box(0, .05, 0, .74, .05, .64, m, .012); k.box(0, .1, -.3, .64, .8, .04, i); k.box(0, .47, -.01, .64, .02, .56, STEEL, .004); [k.cyl(a * .3, 0, b * .24, .035, .05, BLACK, n=10) for a in (-1, 1) for b in (-1, 1)]; k.box(.1, .1, -.05, .3, .1, .2, M('#8a5a34', 'leather', .3), .01)
def safe_door(k):   # петля у нуля, дверца уходит вправо
    m = STEELB; k.box(.32, .0, .0, .63, .79, .07, m, .014); k.box(.32, .05, .034, .53, .69, .008, M('#4d6878', gloss=.6), .003)
    with k.at(.36, .42, .04, 0, PI / 2): k.cyl(0, 0, 0, .085, .012, STEEL, n=26, bev=.004); k.cyl(0, .012, 0, .062, .026, INK, .056, 26, bev=.004); [k.box(math.sin(a) * .073, .012, math.cos(a) * .073, .004, .002, .012, WHITE, yaw=a, only='t') for a in np.arange(20) * PI / 10]
    with k.at(.14, .42, .04): k.box(0, -.02, .012, .05, .04, .02, STEEL, .006); [k.rod((0, 0, .03), (math.cos(a) * .075, math.sin(a) * .075, .034), .009, GOLD, 7) or k.ball(math.cos(a) * .075, math.sin(a) * .075, .034, .014, GOLD, 8, 5) for a in (PI / 2, PI * 7 / 6, PI * 11 / 6)]


# ── инструменты и снаряжение (только картинки) ──
def t_picks(k):
    k.box(0, 0, 0, .24, .012, .17, M('#3a2a22', 'leather', .35), .005); k.box(0, .012, .03, .23, .004, .08, M('#5a3f2f', 'leather', .35), .002)
    for i in range(6):
        x = -.09 + i * .036; k.rod((x, .018, .06), (x, .018, -.07), .0028, SILVER, 6); q = [((0, -.07), (.012, -.084)), ((0, -.07), (0, -.088)), ((0, -.07), (-.01, -.08)), ((0, -.07), (.008, -.09)), ((0, -.07), (.014, -.072)), ((0, -.07), (-.012, -.086))][i]; k.rod((x + q[0][0], .018, q[0][1]), (x + q[1][0], .018, q[1][1]), .0028, SILVER, 6)
        k.box(x, .013, .045, .014, .011, .05, M(('#c8402e', '#e8a02c', '#2f7f86', '#c8402e', '#e8a02c', '#2f7f86')[i], gloss=.5), .004)
def t_soles(k):
    for s in (-1, 1):
        with k.at(s * .055, .01, 0, s * .1, -PI / 2 + .25): k.prism([(x * s, y) for x, y in [(-.034, -.11), (0, -.13), (.032, -.115), (.036, -.07), (.028, -.02), (.034, .04), (.046, .08), (.036, .12), (0, .14), (-.034, .125), (-.046, .08), (-.034, .02), (-.032, -.04)]], .018, M('#8a9298', 'fabric', .02), .005); [k.prism(circ(.007, 10, s * x, y), .0185, M('#c8402e'), back=False) for x, y in ((-.012, .09), (.014, .09), (0, .06), (0, -.08))]; k.tube([(s * .036, -.1, .009), (s * .04, .0, .02), (s * .046, .08, .009)], .002, WHITE, 4)
def t_cover(k):
    for y, z, a, c in ((.0, -.02, .06, '#dfe6ea'), (.02, .02, -.09, '#f7f7f2')): 
        with k.at(0, y, z, 0, -.35, a): k.box(0, 0, 0, .34, .085, .005, INK, .002); k.box(0, .005, .0028, .328, .075, .001, M(c, gloss=.5), only='f'); [k.box(-.125 + i * .044, .02, .0034, .022, .044, .001, INK, only='f') for i in range(6)]; [k.box(-.125 + i * .044, .028, .0038, .009, .028 if i % 2 else .012, .001, M(c, gloss=.5), only='f') for i in range(6)]; k.box(.135, .02, .0034, .03, .044, .001, M('#2f8fa8'), only='f')
def t_radio(k):
    m = INK; k.box(0, 0, 0, .072, .17, .04, m, .01); k.rod((.024, .165, 0), (.024, .31, 0), .006, m, 8); k.cyl(-.018, .165, 0, .011, .022, M('#c8402e'), n=12, bev=.002); k.box(0, .105, .0205, .054, .042, .001, M('#ffb84a', emit=1.4, kind=SCREEN), only='f'); [k.box(-.012, .115 + i * .011, .0213, .022, .006, .001, INK, only='f') for i in range(2)]; [k.box(0, .018 + i * .011, .0205, .046, .005, .002, M('#4a525a')) for i in range(6)]; [k.ball(-.018 + i * .018, .094, .021, .005, M('#8f999f'), 7, 4) for i in range(3)]
def g_mask(k):
    m = M('#1b1e23', 'fabric', .06); k.ball(0, .13, 0, .105, m, 22, 16, sy=1.22, sz=1.06); k.lathe(0, 0, 0, [(.085, 0), (.075, .03), (.082, .06)], m, 20)
    for s in (-1, 1):
        with k.at(s * .038, .15, .1, s * .33, -.02): k.prism(circ(.027, 16), .006, M('#33383f', 'fabric', .05), .002); k.prism(circ(.02, 16), .007, M('#d9a07a', gloss=.3), back=False); k.prism(circ(.0135, 14), .0078, M('#ffffff', gloss=.7), back=False); k.prism(circ(.007, 12), .0084, M('#3a2a1c', gloss=.9), back=False); k.prism([(-.022, .006), (.022, .012), (.022, .024), (-.022, .02)], .0088, m, back=False)
    with k.at(0, .075, .094, 0, -.22): k.prism(circ(.02, 16), .005, M('#33383f', 'fabric', .05), .002); k.prism([(x * 1.3, y * .7) for x, y in circ(.012, 14)], .006, M('#c8807a', gloss=.3), back=False)
def g_bag(k):
    m = M('#2b3640', 'fabric', .08); k.pillow(0, 0, 0, .42, .24, .22, m, k=11, p=5); k.tube([(-.1, .12, .1), (-.11, .27, .05), (0, .33, .02), (.11, .27, .05), (.1, .12, .1)], .011, M('#c8402e', 'fabric', .1), 8); k.box(0, .232, 0, .3, .006, .012, GOLD, .002); [k.box(s * .12, .05, .098, .012, .13, .016, M('#c8402e', 'fabric', .1), .004) for s in (-1, 1)]
def g_lock(k): k.box(0, 0, 0, .15, .12, .05, GOLD, .014); k.tube([(-.045, .11, 0), (-.045, .17, 0), (-.03, .2, 0), (0, .21, 0), (.03, .2, 0), (.045, .17, 0), (.045, .11, 0)], .013, SILVER, 9); k.prism(circ(.016, 14, 0, .068), .026, INK, back=False); k.prism([(-.006, .03), (.006, .03), (.004, .066), (-.004, .066)], .026, INK, back=False)

# ── живое и в руках: кот спит и кот сидит, фонарик вдоль +z ──
FUR, STRIPE, CHEST = M('#e2923e', 'fabric', .06), M('#a9581c', 'fabric', .06), M('#f8f0e2', 'fabric', .06)
def cat_head(k, awake):
    k.ball(0, 0, 0, .062, FUR, 18, 12, sx=1.06, sy=.92, sz=.92); k.ball(0, -.018, .044, .027, CHEST, 12, 8, sx=1.25, sy=.8); k.ball(0, -.008, .068, .0075, M('#e88a8a', gloss=.5), 8, 5, sx=1.2, sy=.8)
    for e in (-1, 1):
        with k.at(e * .038, .036, -.004, 0, 0, -e * .28): k.lathe(0, 0, 0, [(.027, 0), (.0135, .028), (.001, .052)], FUR, 10, sz=.5); k.lathe(0, .004, .0065, [(.017, 0), (.008, .02), (.001, .036)], M('#e8a0a0', 'fabric', .05), 8, sz=.35)
        if awake: k.ball(e * .026, .01, .047, .0135, M('#d8ff5a', gloss=1., emit=1.5), 12, 8, sz=.6); k.ball(e * .026, .01, .0555, .0065, INK, 8, 6, sx=.45, sz=.5)
        else: k.tube([(e * .014, .006, .053), (e * .026, .0, .0535), (e * .038, .007, .048)], .0022, INK, 4)
        for q in (-.4, 0, .4): k.tube([(e * .02, -.016, .062), (e * .078, -.012 + q * .035, .058)], .0008, CHEST, 3)
    for x in (-.018, 0, .018): k.tube([(x, .034, .044), (x * 1.1, .054, .018)], .0042, STRIPE, 5)
def x_cat0(k):   # свернулся клубком
    k.ball(0, .082, -.01, .165, FUR, 26, 14, sy=.5, sz=.86)
    for a in np.linspace(-1.9, 1.35, 7): k.tube([(math.sin(a) * r * .163, .082 + .083 * math.sqrt(max(0, 1 - r * r)) + .001, -.01 - math.cos(a) * r * .141) for r in (.42, .62, .8, .93)], .0065, STRIPE, 5)
    k.tube([(math.sin(a) * .158, .038, -.01 + math.cos(a) * .14) for a in np.linspace(-2.3, .75, 12)], .026, FUR, 9, r1=.02, cap=True); a = .78; k.ball(math.sin(a) * .158, .038, -.01 + math.cos(a) * .14, .0215, CHEST, 10, 7)
    for e in (.03, .085): k.ball(e, .03, .118, .024, CHEST, 10, 7, sx=1.4, sy=.75)
    with k.at(-.035, .088, .098, -.35, .35, .12): cat_head(k, 0)
def x_cat1(k):   # проснулся и сел
    k.lathe(0, 0, -.03, [(.085, 0), (.108, .04), (.1, .1), (.075, .17), (.055, .225), (.04, .25)], FUR, 20, sz=1.1); k.ball(0, .135, .034, .052, CHEST, 14, 10, sy=1.45, sz=.7)
    for e in (-1, 1): k.tube([(e * .034, .16, .035), (e * .036, .08, .06), (e * .037, .018, .068)], .021, FUR, 9); k.ball(e * .037, .016, .078, .024, CHEST, 10, 7, sy=.7, sz=1.25); k.ball(e * .08, .05, -.01, .055, FUR, 12, 9, sx=.7, sz=1.3)
    for y in (.09, .125, .16, .195): r = .104 - (y - .07) * .36; k.tube([(math.sin(a) * r, y, -.03 - math.cos(a) * r * 1.1) for a in np.linspace(-1., 1., 7)], .006, STRIPE, 5)
    k.tube([(0, .03, -.13), (.05, .03, -.2), (.13, .05, -.2), (.17, .11, -.16), (.15, .17, -.13), (.17, .22, -.12)], .019, FUR, 9, r1=.015, cap=True); k.ball(.17, .225, -.12, .0165, CHEST, 9, 6)
    with k.at(0, .29, .012, 0, .05): cat_head(k, 1)
def x_torch(k):
    with k.at(0, 0, -.1, 0, PI / 2): k.lathe(0, 0, 0, [(0, 0), (.013, 0), (.0155, .004), (.0155, .1, 1), (.0145, .102), (.0145, .108, 1), (.0155, .11), (.0155, .15), (.023, .172), (.025, .176), (.025, .2, 1), (.021, .2), (.02, .192)], INK, 16); k.disc(0, .193, 0, .0205, M('#fff2d0', emit=5.), 16); [k.cyl(0, .02 + i * .02, 0, .0162, .006, M('#c8402e', gloss=.4), n=16, bev=.001) for i in range(4)]


ITEMS = ['p_phone', 'p_watch', 'p_ring', 'p_chain', 'p_buds', 'p_bank', 'p_fish', 'p_ticket', 'p_keys', 'tv', 'laptop', 'tablet', 'console', 'camera', 'speaker', 'coffee', 'painting', 'vase', 'clock', 'whale', 'guitar', 'jewel', 'watch', 'coins', 'silver', 'till', 'perfume', 'shoes', 'phones', 'cash', 'gold', 't_picks', 't_soles', 't_cover', 't_radio', 'g_mask']
PLACED = [i for i in ITEMS if i[1] != '_'] + ['safe', 'safe_door', 'x_cat0', 'x_cat1', 'x_torch']
make = lambda k, i: globals()[i](k)


def scatter(h):
    """Вещи на всех своих местах — для пробного рендера."""
    k = Kit(5)
    for i, S in h.slots.items():
        for x, y, z, a in S:
            with k.at(x, y, z, a):
                make(k, i)
                if i == 'safe':
                    with k.at(-.32, .1, .32): safe_door(k)
    return k
