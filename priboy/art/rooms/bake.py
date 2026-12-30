"""Комнаты за окнами: 20 интерьеров, собранных из простых тел и снятых в Blender (Cycles).

python bake.py <рабочая папка> [номера через запятую] [образцов на точку]
python bake.py pack <рабочая папка> <куда писать> [качество]

Каждая комната снимается камерой, стоящей перед окном на расстоянии, равном глубине комнаты: проём занимает весь кадр,
дальняя стена — ровно середину. Поэтому шейдер по точке, в которую попал луч взгляда, находит её место на снимке одной
выборкой, и комната за стеклом поворачивается вместе с игроком. Порядок комнат — ROOM в src/world/windows.ts.

Каждая комната снимается дважды: со всем светом и только с дневным из окна. В rooms-c лежит цвет при полном свете, в rooms-a —
какая доля света в точке приходит от ламп: игра сама решает, горят ли они, и вечером окна зажигаются по-настоящему.
"""
import math, random, sys
import bpy


def load(path):
    import numpy as np
    im = bpy.data.images.load(path); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); return a.reshape(h, w, 4)[::-1, :, :3]


def pack(src, out, q=82):
    import numpy as np
    from PIL import Image
    C, A = np.zeros((2560, 2048, 3), np.uint8), np.zeros((2560, 2048), np.uint8)
    for i in range(20):
        a, w = load(f'{src}/r{i:02d}a.exr'), load(f'{src}/r{i:02d}w.exr'); y, x = i // 4 * 512, i % 4 * 512; L = np.array([.3, .59, .11])
        k = np.clip(1 - (w @ L + 1e-4) / (a @ L + 1e-3), 0, 1); m = float(np.mean(a @ L)); a = a * (.23 / m) ** .55; a = np.where(a > .8, .8 + .2 * np.tanh((a - .8) / .5), a)
        C[y:y + 512, x:x + 512] = (np.clip(a, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8); A[y:y + 512, x:x + 512] = (k * 255 + .5).astype(np.uint8); print(i, 'среднее', round(m, 3), 'от ламп', round(float(k.mean()), 2))
    Image.fromarray(C).save(f'{out}/rooms-c.webp', quality=q, method=6); Image.fromarray(A).resize((1024, 1280), Image.LANCZOS).save(f'{out}/rooms-a.webp', quality=q - 20, method=6)


if sys.argv[1] == 'pack': pack(sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 82); sys.exit()
OUT, ONLY = sys.argv[1], [int(v) for v in sys.argv[2].split(',')] if len(sys.argv) > 2 and sys.argv[2] != '-' else range(20)
SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 40
R = random.Random(3)
_mats = {}


def rgb(h):
    h = h.lstrip('#'); return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)


def mat(c, rough=.6, metal=0., emit=0., kind=None, c2=None, scale=6.):
    """Материал по цвету; kind: wood, fabric, check, tile, stripe — рисунок вторым цветом."""
    key = (c, rough, metal, emit, kind, c2, scale)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = rgb(c); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = rgb(c); b.inputs['Emission Strength'].default_value = emit
    if kind:
        co = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); nt.links.new(co.outputs['Object'], mp.inputs['Vector']); d = rgb(c2 or c)
        if kind == 'wood': mp.inputs['Scale'].default_value = (scale, scale * .12, scale); t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Detail'].default_value = 6; t.inputs['Scale'].default_value = 2; o = 'Fac'
        elif kind == 'fabric': t = nt.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale * 6; o = 'Fac'
        elif kind == 'check': t = nt.nodes.new('ShaderNodeTexChecker'); t.inputs['Scale'].default_value = scale; o = 'Fac'
        elif kind == 'stripe': t = nt.nodes.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value = scale; t.wave_profile = 'SIN'; o = 'Fac'
        else: t = nt.nodes.new('ShaderNodeTexBrick'); t.inputs['Scale'].default_value = scale; t.inputs['Mortar Size'].default_value = .012; t.offset = 0 if kind == 'tile' else .5; t.inputs['Color1'].default_value = rgb(c); t.inputs['Color2'].default_value = d; t.inputs['Mortar'].default_value = tuple(x * .45 for x in rgb(c)[:3]) + (1,); o = 'Color'
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
        if o == 'Color': nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        else: r = nt.nodes.new('ShaderNodeMix'); r.data_type = 'RGBA'; nt.links.new(t.outputs[o], r.inputs['Factor']); r.inputs['A'].default_value = rgb(c); r.inputs['B'].default_value = d; nt.links.new(r.outputs['Result'], b.inputs['Base Color'])
    _mats[key] = m; return m


def put(o, m):
    o.data.materials.append(m if not isinstance(m, str) else mat(m)); return o


def box(x, y, z, w, h, d, m, bev=.0, ry=0., rx=0.):
    """x вправо, y вверх, z вглубь комнаты; точка — середина основания. В Blender: (x, z, y)."""
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, z, y + h / 2)); o = bpy.context.object; o.scale = (w, d, h); o.rotation_euler = (rx, 0, ry); bpy.ops.object.transform_apply(location=False, rotation=False)
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = 3; bpy.ops.object.shade_smooth()
    return put(o, m)


def cyl(x, y, z, r, h, m, r2=None, n=24, rx=0., ry=0.):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, z, y + h / 2)); o = bpy.context.object; o.rotation_euler = (rx, ry, 0); bpy.ops.object.shade_smooth(); return put(o, m)


def ball(x, y, z, r, m, sy=1.):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, segments=20, ring_count=12, location=(x, z, y)); o = bpy.context.object; o.scale = (1, 1, sy); bpy.ops.object.shade_smooth(); return put(o, m)


def lamp(x, y, z, power, r=.1, c='#ffe2b8'):
    l = bpy.data.lights.new('l', 'POINT'); l.energy = power; l.shadow_soft_size = r; l.color = rgb(c)[:3]; o = bpy.data.objects.new('l', l); o.location = (x, z, y); bpy.context.collection.objects.link(o)


def panel(x, y, z, w, d, power, c='#ffffff'):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = w; l.size_y = d; l.energy = power; l.color = rgb(c)[:3]; o = bpy.data.objects.new('a', l); o.location = (x, z, y); bpy.context.collection.objects.link(o); o.visible_camera = False


WOOD, DARK, PALE = mat('#8a5a34', .5, kind='wood', c2='#6b4226'), mat('#4a2f1e', .45, kind='wood', c2='#2f1d12'), mat('#c9a071', .5, kind='wood', c2='#b0875a')


def plant(x, z, h=1.1, pot='#b7603c', y=0.):
    cyl(x, y, z, .13, .26, pot, .17); g = mat('#3f7a35', .5)
    for i in range(26): a, t = i * 2.4, .3 + .7 * R.random(); o = ball(x + math.cos(a) * .22 * t * h, y + .28 + h * .62 * t + .05, z + math.sin(a) * .22 * t * h, .10 * h, g if i % 3 else mat('#5c9a48', .5), .22); o.rotation_euler = (R.uniform(-.9, .9), R.uniform(-.9, .9), a)
    cyl(x, y + .2, z, .018, h * .55, '#5a4630')


def picture(x, y, z, w, h, cols, side=None):
    """Картина: рама и простая абстракция из полос."""
    if side: box(side[0], y, z, .05, h, w, DARK); box(side[0] + side[1] * .03, y + .05, z, .03, h - .1, w - .1, cols[0], 0); box(side[0] + side[1] * .045, y + .05, z, .02, (h - .1) * .45, w - .1, cols[1]); return
    box(x, y, z, w, h, .05, DARK); box(x, y + .05, z - .025, w - .1, h - .1, .02, cols[0]); box(x, y + .05, z - .035, w - .1, (h - .1) * .42, .02, cols[1])
    if len(cols) > 2: cyl(x + w * .16, y + h * .62, z - .045, h * .10, .01, cols[2], rx=math.pi / 2)


def books(x0, x1, y, z, h=.26, d=.2, ax='x'):
    x = x0; pal = ['#8c3b2f', '#2f4d6b', '#c9a24a', '#3e5f45', '#e0d6c2', '#5b4a6b', '#a8563a', '#d8b98a', '#27313c']
    while x < x1:
        w = R.uniform(.025, .06); hh = h * R.uniform(.7, 1.)
        if ax == 'x': box(x + w / 2, y, z, w * .94, hh, d * .8, pal[R.randrange(9)])
        else: box(z, y, x + w / 2, d * .8, hh, w * .94, pal[R.randrange(9)])
        x += w + (R.random() < .06) * .08


def shelf(x, z, w, h, n, d=.32, m=None, fill='books'):
    m = m or WOOD; box(x - w / 2, 0, z, .04, h, d, m); box(x + w / 2, 0, z, .04, h, d, m); box(x, 0, z + d / 2, w, h, .02, m)
    for i in range(n + 1):
        y = .06 + (h - .1) * i / n; box(x, y - .02, z, w, .035, d, m)
        if i < n and fill == 'books': books(x - w / 2 + .05, x + w / 2 - .05, y + .015, z, min((h - .1) / n * .8, .3), d)


def chair(x, z, m, ry=0., seat=.46):
    c, s = math.cos(ry), math.sin(ry); P = lambda a, b: (x + a * c - b * s, z + a * s + b * c)
    for a in (-.18, .18):
        for b in (-.18, .18): q = P(a, b); cyl(q[0], 0, q[1], .018, seat, DARK)
    box(x, seat, z, .44, .05, .44, m, .02, ry); q = P(0, .2); box(q[0], seat + .12, q[1], .42, .42, .04, m, .02, ry)


def table(x, z, w, d, h=.74, m=None):
    m = m or WOOD; box(x, h - .04, z, w, .05, d, m, .01)
    for a in (-1, 1):
        for b in (-1, 1): box(x + a * (w / 2 - .06), 0, z + b * (d / 2 - .06), .05, h - .04, .05, m)


def sofa(x, z, w, c, ry=0.):
    m = mat(c, .95, kind='fabric', c2=c, scale=8); box(x, .1, z, w, .32, .86, m, .06, ry); s, k = math.sin(ry), math.cos(ry); box(x - .32 * s, .3, z + .32 * k, w, .52, .24, m, .08, ry)
    for a in (-1, 1): box(x + a * (w / 2 - .09) * k, .1, z + a * (w / 2 - .09) * s, .2, .52, .86, m, .07, ry)
    for a in (-.26, .26): box(x + a * w * k - .1 * s, .42, z + a * w * s + .1 * k, .42, .36, .14, mat(R.choice(['#d8a24a', '#c86a4a', '#e8dcc6', '#4d7f86']), .95), .06, ry + .2 * a, -.25)


def pendant(x, y, z, W, col, power, H=2.9):
    cyl(x, y + .2, z, .006, H - y - .2, '#222222'); cyl(x, y, z, W, .22, mat(col, .5), .05); ball(x, y + .03, z, .05, mat('#ffe9c4', .5, emit=14)); lamp(x, y - .08, z, power)


def room(W, H, D, wall, floor, ceil='#efece4', back=None, side=None):
    box(0, -.1, D / 2, W + .4, .1, D + .1, floor); box(0, H, D / 2, W + .4, .1, D + .1, ceil); box(0, 0, D + .05, W, H, .1, back or wall); box(-W / 2 - .05, 0, D / 2, .1, H, D + .1, side or wall); box(W / 2 + .05, 0, D / 2, .1, H, D + .1, side or wall)
    # плинтус и карниз
    for y, h, c in ((0, .1, '#e8e3d8'), (H - .07, .07, '#f4f1ea')): box(0, y, D - .01, W, h, .03, c); box(-W / 2 + .01, y, D / 2, .03, h, D, c); box(W / 2 - .01, y, D / 2, .03, h, D, c)


def goods(x0, x1, y, z, h, d, pal, ax='x', kind='box', fill=.95):
    """Товар рядами: одинаковые упаковки стоят группами."""
    a = x0
    while a < x1 - .05:
        w = R.uniform(.07, .15); c = R.choice(pal); hh = h * R.uniform(.62, .95); n = R.randint(2, 6); m = mat(c, .45)
        for _ in range(n):
            if a > x1 - w: break
            if R.random() < fill:
                p = (a + w / 2, y, z) if ax == 'x' else (z, y, a + w / 2)
                if kind == 'bottle' or (kind == 'mix' and w < .1): cyl(p[0], y, p[2], w * .42, hh * .7, m, n=12); cyl(p[0], y + hh * .7, p[2], w * .18, hh * .3, m, n=8)
                else: box(p[0], y, p[2], w * .9 if ax == 'x' else d, hh, d if ax == 'x' else w * .9, m, .004)
            a += w
        a += .02


def rack(x0, x1, z, H, n, pal, d=.4, m='#e6e6e2', ax='x', kind='mix', tag=True, y0=.12):
    """Стеллаж магазина вдоль x (или вглубь, ax='z')."""
    mm = mat(m, .5); L = x1 - x0; c = (x0 + x1) / 2
    B = (lambda a, y, b, w, h, dd, q: box(a, y, b, w, h, dd, q)) if ax == 'x' else (lambda a, y, b, w, h, dd, q: box(b, y, a, dd, h, w, q))
    s = 1 if z >= 0 or ax == 'x' else -1; B(c, 0, z + (d / 2 if ax == 'x' else s * d / 2), L, H, .03, mm)
    for i in range(n):
        y = y0 + (H - y0) * i / n; B(c, y - .03, z, L, .03, d, mm); goods(x0 + .03, x1 - .03, y, z, (H - y0) / n - .06, d * .7, pal, ax, kind)
        if tag: B(c, y - .045, z - (d / 2 if ax == 'x' else s * d / 2), L, .045, .01, mat('#f2c94c' if i % 2 else '#ffffff', .5))


def person(x, z, h=1.7, top='#3a5a7a', low='#2b2f36', skin='#d8a27c', ry=0., sit=False):
    """Силуэт человека в глубине зала."""
    y = -.42 if sit else 0
    if not sit:
        for a in (-.09, .09): cyl(x + a, 0, z, .075, h * .48, low)
    cyl(x, h * .46 + y, z, .17, h * .36, mat(top, .9), .20); ball(x, h * .81 + y, z, .2, mat(top, .9), .32); ball(x, h * .93 + y, z, .105, skin, 1.2); ball(x, h * .955 + y, z + .02, .112, mat('#2a1c14', .8), 1.05)
    for a in (-1, 1): cyl(x + a * .23, h * .46 + y, z, .05, h * .34, mat(top, .9))


# ------------------------------------------------------------------ комнаты
FL = (4., 2.9, 4.2); SH = (9.2, 3.7, 5.6); OF = (6., 3.1, 6.)


def living():
    room(*FL, mat('#d9c7a3', .9, kind='stripe', c2='#cfba92', scale=3), PALE); box(0, 0, 2.5, 2.5, .02, 1.7, mat('#8f3f34', .95, kind='check', c2='#b8664a', scale=9)); sofa(.3, 3.55, 2., '#4f6d74'); shelf(-1.5, 3.98, .85, 2.1, 5); picture(.35, 1.45, 4.17, 1.15, .75, ['#e9dcc0', '#3e7f8d', '#e2693c'])
    table(.3, 2.3, 1., .55, .42); cyl(.45, .42, 2.3, .05, .12, '#e8e3d8'); plant(1.65, 3.75, 1.5); cyl(1.45, 0, 2.6, .14, .02, '#2b2b2b'); cyl(1.45, 0, 2.6, .012, 1.55, '#2b2b2b'); cyl(1.45, 1.5, 2.6, .2, .28, mat('#ffe6bd', .8, emit=5), .13); lamp(1.45, 1.55, 2.6, 26); lamp(0, 2.5, 2., 42, .25); cyl(0, 2.72, 2., .2, .16, mat('#fff0d0', .7, emit=5), .12)
    box(-1.82, 0, 2., .35, .5, 1.3, DARK); box(-1.76, .55, 2., .05, .62, 1.05, mat('#0a0d12', .15)); 


def kitchen():
    room(*FL, '#e6dcc4', mat('#cbb79a', .4, kind='tile', c2='#bfa988', scale=2.4)); c = mat('#5f8f86', .4)
    for i in range(5): box(-1.6 + i * .62, 0, 3.88, .6, .86, .6, c, .01); box(-1.6 + i * .62, .74, 3.57, .22, .02, .02, mat('#d8d8d8', .3, 1))
    box(-.36, .86, 3.86, 3.12, .05, .66, mat('#e9e4da', .3)); box(0, .93, 4.18, 4., .56, .02, mat('#f2efe6', .25, kind='tile', c2='#dfe8e4', scale=7))
    for i in range(5):
        if i != 2: box(-1.6 + i * .62, 1.52, 4., .6, .75, .36, c, .01)
    box(-.36, 1.75, 4., .6, .3, .4, mat('#c8ccd0', .3, .9)); box(-.36, .9, 3.85, .56, .03, .5, mat('#101214', .2)); cyl(-.48, .93, 3.85, .12, .16, mat('#c8402e', .3)); box(1.62, 0, 3.8, .68, 1.95, .7, mat('#e8eaec', .25), .03); box(1.62, 1.2, 3.44, .64, .01, .02, '#777777')
    table(.15, 2., 1.15, .75); chair(-.35, 2.45, mat('#c9703c', .7), 0); chair(.65, 2.45, mat('#c9703c', .7), 0); chair(.15, 1.45, mat('#c9703c', .7), math.pi); cyl(.15, .74, 2., .14, .07, '#e8dcc0', .2); [ball(.15 + math.cos(i) * .08, .84, 2. + math.sin(i) * .08, .05, R.choice(['#d8452e', '#e8a02c', '#7fa83a'])) for i in range(6)]
    pendant(.15, 1.75, 2., .24, '#e2693c', 46); lamp(0, 2.6, 3., 28, .2); plant(-1.7, 2.3, .6, y=.9); box(-1.75, 0, 2.3, .4, .9, .5, WOOD)


def bedroom():
    room(*FL, mat('#7f95a3', .9), mat('#a37b52', .5, kind='wood', c2='#8a6440'), back=mat('#60788a', .9)); m = mat('#ece6da', .95); box(-.2, .1, 3.1, 1.75, .3, 2., DARK, .03); box(-.2, .38, 3.1, 1.7, .2, 1.95, m, .08); box(-.2, .45, 2.65, 1.76, .16, 1.1, mat('#c2694c', .95, kind='fabric', c2='#b05a3f'), .06); box(-.2, .1, 4.1, 1.85, 1.1, .1, mat('#8b6b52', .9), .05)
    for a in (-.6, .22): box(a, .56, 3.75, .62, .16, .4, m, .07)
    for a in (-1.4, 1.02): box(a, 0, 3.85, .42, .5, .4, WOOD, .01); cyl(a, .5, 3.85, .05, .2, '#c9a071'); cyl(a, .7, 3.85, .15, .2, mat('#ffe2b0', .8, emit=7), .1); lamp(a, .82, 3.8, 15)
    box(1.72, 0, 2.6, .55, 2.35, 1.7, mat('#e6e0d4', .5), .01); box(1.43, .9, 2.55, .02, .3, .03, '#666666'); box(1.43, .9, 2.68, .02, .3, .03, '#666666'); picture(-.2, 1.55, 4.17, 1.3, .7, ['#dfe6e6', '#d98a5e', '#f0c86a']); box(.1, 0, 1.6, 2.2, .025, 1.2, mat('#d8d0c0', 1, kind='fabric', c2='#c2b8a4')); lamp(0, 2.55, 2.2, 30, .25)


def study():
    room(*FL, mat('#7d9a74', .9), PALE); table(-.75, 3.8, 1.5, .65); box(-.75, .8, 3.95, .62, .38, .03, mat('#101820', .2)); box(-.75, .84, 3.925, .58, .32, .01, mat('#7fc4e8', .4, emit=2.2)); box(-.75, .74, 3.95, .16, .08, .14, '#222222'); box(-.75, .745, 3.66, .42, .02, .14, '#2b2b2b'); chair(-.75, 3.2, mat('#d8573a', .8), math.pi); shelf(1.05, 3.98, 1.4, 1.9, 5); picture(-.9, 1.5, 4.17, .5, .7, ['#f2c94c', '#2f4d6b']); picture(-.25, 1.6, 4.17, .45, .6, ['#e8e0d0', '#c8402e'])
    ball(1.4, 2.05, 3.95, .14, mat('#3f7fa8', .4)); cyl(-1.35, .74, 3.8, .06, .02, '#222222'); cyl(-1.35, .74, 3.8, .01, .36, '#222222'); cyl(-1.3, 1.06, 3.75, .09, .12, mat('#ffd890', .8, emit=7), .04); lamp(-1.25, 1.02, 3.6, 14); box(.2, 0, 2.2, 2., .02, 1.5, mat('#3f6f8d', .95, kind='check', c2='#e8dcc0', scale=5)); box(1.6, .1, 2.4, .8, .4, 1.8, mat('#d8a24a', .95), .06); box(1.6, .5, 3.1, .7, .14, .36, '#f0ece2', .06); lamp(0, 2.55, 2.2, 46, .25); cyl(0, 2.7, 2.2, .22, .14, mat('#fff0d0', .7, emit=5), .2)


def soviet():
    room(*FL, mat('#c9b48a', .9, kind='check', c2='#bfa777', scale=11), mat('#a0723f', .45, kind='brick', c2='#8a5f32', scale=3.2)); s = mat('#6b3f22', .25, kind='wood', c2='#4f2c17')
    for i in range(4): x = -1.35 + i * .72; box(x, 0, 3.95, .7, .8, .45, s, .008); box(x, 1.95, 3.95, .7, .42, .45, s, .008); box(x, .8, 4.12, .7, 1.15, .1, s); [box(x, .8 + .38 * k, 3.98, .7, .02, .36, mat('#dfe8ea', .1)) for k in (1, 2)]; [cyl(x + R.uniform(-.26, .26), .82 + .38 * (j % 3), 3.95, .04, R.uniform(.08, .2), mat(R.choice(['#dfeef4', '#c9d8e8', '#e8d8b0', '#d88a9a']), .08), .055) for j in range(8)]
    box(1.94, .55, 2.6, .03, 1.6, 2.3, mat('#8c1f1f', 1, kind='check', c2='#b8482c', scale=3.6)); box(1.92, .8, 2.6, .03, 1.1, 1.7, mat('#c9a24a', 1, kind='check', c2='#7a1a1a', scale=5)); sofa(1.35, 2.6, 1.9, '#7a5a34', -math.pi / 2); table(-.2, 2.3, .9, .9, .72, s); box(-.2, .74, 2.3, 1., .01, 1., mat('#f2ece0', .95)); cyl(-.2, .75, 2.3, .06, .24, mat('#b8d8e0', .1), .09); chair(-.9, 2.3, s, math.pi / 2)
    for i in range(8): a = i * .785; cyl(math.cos(a) * .24, 2.38, 2.3 + math.sin(a) * .24, .035, .1, mat('#fff0c8', .5, emit=9), .05)
    cyl(0, 2.5, 2.3, .02, .4, mat('#c9a24a', .3, 1)); cyl(0, 2.42, 2.3, .28, .02, mat('#c9a24a', .3, 1)); lamp(0, 2.3, 2.3, 70, .25)


def loft():
    room(*FL, '#e4dfd4', mat('#6f5a45', .5, kind='wood', c2='#574534'), ceil='#3a3a3c', back=mat('#a85a40', .9, kind='brick', c2='#8f4a34', scale=5)); sofa(-.4, 3.5, 1.9, '#c98a3c'); plant(1.55, 3.6, 1.9); plant(-1.7, 3.7, 1.2, '#e8e3d8'); box(.9, 0, 3.95, .5, .02, .3, DARK)
    # гитара и велосипед на стене
    ball(1.05, .45, 4., .2, mat('#b8703a', .3), 1.2); ball(1.05, .8, 4., .15, mat('#b8703a', .3), 1.1); box(1.05, .9, 4.02, .05, .7, .03, DARK)
    for a in (-.45, .45): bpy.ops.mesh.primitive_torus_add(major_radius=.3, minor_radius=.018, location=(-.4 + a, 4.05, 2.05), rotation=(math.pi / 2, 0, 0)); put(bpy.context.object, '#181818')
    for (x0, y0, x1, y1) in ((-.85, 2.05, -.5, 2.05), (-.5, 2.05, -.6, 2.4), (-.6, 2.4, -.05, 2.38), (-.5, 2.05, -.05, 2.38), (-.05, 2.38, .05, 2.05)): L = math.dist((x0, y0), (x1, y1)); o = cyl((x0 + x1) / 2, (y0 + y1) / 2 - L / 2, 4.05, .016, L, mat('#25a59a', .3)); o.rotation_euler = (0, math.atan2(x1 - x0, y1 - y0), 0)
    for x, y in ((-1., 1.95), (-.2, 2.2), (.7, 2.02), (1.3, 2.25)): cyl(x, y + .1, 2.5, .005, 2.9 - y, '#111111'); ball(x, y + .04, 2.5, .055, mat('#ffdf9c', .4, emit=16)); lamp(x, y - .06, 2.4, 14)
    table(-.4, 2.2, 1.1, .6, .4, PALE); books(-.7, -.4, .4, 2.2, .2)


def stairs():
    room(*FL, '#d8dcc8', mat('#8f8a80', .7, kind='check', c2='#7f7a70', scale=5)); g = mat('#5f8f7c', .5)
    box(0, 0, 4.17, 4., 1.5, .04, g); box(-1.98, 0, 2.1, .04, 1.5, 4.2, g); box(1.98, 0, 2.1, .04, 1.5, 4.2, g); c = mat('#a8a59c', .8)
    for i in range(9): box(-1., i * .165, 1.7 + i * .27, 1.7, .165, .3, c); box(1., 1.5 + i * .165, 3.9 - i * .27, 1.7, .165, .3, c)
    for i in range(9): cyl(-.14, i * .165 + .16, 1.7 + i * .27, .012, .85, '#2f4a44')
    o = box(-.14, 1.55, 2.8, .05, .05, 2.6, mat('#8a4a28', .4)); o.rotation_euler = (.55, 0, 0)
    for i in range(7): box(1.2 + i * .09, .25, 4.08, .06, .55, .1, mat('#e8e8e0', .4), .02)
    [box(1.86, 1.55, 2.2 + i * .28, .16, .38, .26, mat('#3f6f9a', .4), .01) for i in range(5)]; box(0, 2.78, 2., .7, .06, .2, mat('#f0f4ff', .5, emit=9)); lamp(0, 2.6, 2., 62, .2, '#f4f2ea')


def cabinet():
    room(*FL, '#dcd8cc', mat('#8a8f94', .95, kind='fabric', c2='#7a7f84')); table(-.2, 3., 1.7, .8, .74, PALE); box(-.35, .8, 3.1, .55, .34, .03, '#15181c'); chair(-.2, 3.6, mat('#26292e', .8), 0); shelf(1.35, 3.98, 1., 2., 5); books(-1., -.7, .74, 3., .28); picture(-.6, 1.45, 4.17, 1., .7, ['#cfe0e6', '#2f5d6b', '#e8b04a']); plant(-1.6, 3.7, 1.5); box(1.7, 0, 2.2, .5, 1.1, .8, '#c2c6c8', .01); lamp(-.2, 2.5, 2.4, 60, .3, '#fff2de'); box(-.2, 2.83, 2.4, 1.1, .05, .5, mat('#fffaf0', .5, emit=6))


def office():
    room(*OF, '#e8eaea', mat('#5a6670', .95, kind='fabric', c2='#4d5862'), back=mat('#2f6f7a', .8))
    for z in (2.4, 4.4):
        for x in (-1.9, 0, 1.9): table(x, z, 1.6, .8, .74, mat('#f0eee8', .4)); [(box(x + a, .82, z + .1, .5, .32, .03, '#14181c'), box(x + a, .85, z + .08, .46, .26, .01, mat('#9fd4ea', .4, emit=1.5))) for a in (-.35, .35)]; box(x, .5, z + .42, 1.6, .7, .04, mat(R.choice(['#d8a24a', '#6f9aa6', '#c8643f']), .95))
    for x, z in ((-1.9, 1.75), (0, 1.8), (1.9, 3.75), (-1.9, 3.7)): chair(x, z, mat('#23272c', .8), math.pi)
    person(0, 1.8, 1.7, '#b8503a', sit=True); person(1.9, 3.75, 1.7, '#e8e4da', sit=True); person(2.4, 5.3, 1.75, '#31506b'); plant(-2.6, 5.5, 1.8, '#e8e3d8')
    for z in (1.4, 3.2, 5.): [(box(x, 3.06, z, 1.2, .04, .3, mat('#ffffff', .5, emit=7)), panel(x, 3.02, z, 1.2, .3, 34)) for x in (-1.5, 1.5)]


def meeting():
    room(*OF, '#dfe2e2', mat('#8b6b4a', .5, kind='wood', c2='#74583c'), side=mat('#3a4650', .9)); table(0, 3.6, 2.2, 2.6, .74, mat('#5a3c28', .3, kind='wood', c2='#472e1e'))
    for z in (2.6, 3.4, 4.2): chair(-1.4, z, mat('#d8573a', .8), math.pi / 2); chair(1.4, z, mat('#d8573a', .8), -math.pi / 2)
    box(0, 1.1, 5.95, 2.6, 1.45, .06, '#101214', .01); box(0, 1.16, 5.9, 2.48, 1.33, .02, mat('#5fb6d8', .4, emit=1.8)); [box(-.8 + i * .4, 1.3, 5.88, .22, .25 + .18 * i, .01, mat('#ffd36a', .4, emit=2)) for i in range(5)]; person(1.75, 5., 1.75, '#2b3a4a'); person(-1.4, 3.4, 1.7, '#c9a24a', sit=True); plant(-2.6, 5.5, 1.9, '#222222')
    for x in (-.6, .6): cyl(x, 2.25, 3.6, .01, .85, '#111111'); cyl(x, 2.1, 3.6, .28, .2, mat('#f0e6d0', .6, emit=5), .1); lamp(x, 2.02, 3.6, 46)
    panel(0, 3.05, 2., 3., .5, 60)


def grocery():
    room(*SH, '#efece2', mat('#d8d4ca', .25, kind='tile', c2='#cfcabf', scale=1.6)); pal = ['#c8402e', '#e8a02c', '#2f7f6b', '#e8e0cc', '#2f5d9a', '#7fa83a', '#a85a9a', '#f0c84a']
    rack(-4.3, 4.3, 5.3, 2.2, 6, pal); rack(1., 5., -4.35, 2., 5, pal, ax='z'); rack(1., 5., 4.35, 2., 5, pal, ax='z')
    for x in (-2., -.1, 1.8): rack(2.5, 4.4, x, 1.5, 4, pal, .5, ax='z')
    for i, c in enumerate(('#d8452e', '#e88a2c', '#7fa83a', '#e8c83a', '#6a8f3a')): x = -3.4 + i * .8; box(x, .4, 1.2, .72, .22, .55, WOOD, .01, 0, .35); [ball(x + R.uniform(-.28, .28), .72 + R.uniform(0, .05), 1.2 + R.uniform(-.2, .2), .055, c) for _ in range(26)]; box(x, 0, 1.2, .72, .4, .5, WOOD); box(x, .95, 1.42, .3, .16, .01, '#f6f2e6')
    box(3.1, 0, 1.6, 1.5, .95, .55, mat('#2f7f6b', .5), .02); box(2.8, .95, 1.6, .3, .3, .3, '#20262a', .02); person(3.3, 2.1, 1.68, '#2f7f6b'); person(.9, 3.2, 1.72, '#d8a24a'); person(-1.1, 2.3, 1.62, '#8c3b4a')
    for z in (1.2, 2.9, 4.6): [(box(x, 3.64, z, 1.6, .05, .22, mat('#ffffff', .5, emit=9)), panel(x, 3.6, z, 1.6, .22, 62)) for x in (-2.9, 0, 2.9)]
    for x, c in ((-2.4, '#c8402e'), (1.2, '#e8a02c')): box(x, 2.75, 2.2, 1.3, .42, .03, mat(c, .6)); box(x, 2.9, 2.18, .9, .1, .02, '#ffffff')


def clothes():
    room(*SH, '#e9e2d6', mat('#b08a5e', .4, kind='wood', c2='#9a764d'), back=mat('#3a4a54', .9)); pal = ['#c86a4a', '#2f4d6b', '#e8dcc6', '#6f8f6a', '#23262b', '#d8b04a', '#a8b8c0', '#8c3b4a']
    for x in (-3.1, -1.1, 2.6):
        box(x, 1.5, 5.2, 1.7, .03, .03, mat('#c9a24a', .3, 1)); a = x - .78
        while a < x + .78: box(a, .72, 5.2, .05, .78, .42, mat(R.choice(pal), .95), .02); a += .085
        for y in (1.9, 2.3): box(x, y, 5.35, 1.7, .04, .4, WOOD); [box(x - .7 + i * .28, y + .04, 5.35, .24, .05 * R.randint(2, 5), .32, mat(R.choice(pal), .95), .02) for i in range(6)]
    def dummy(x, z, top, low): w = mat('#f0ece4', .4); cyl(x, 0, z, .2, .03, '#c9c9c9'); [cyl(x + a, .05, z, .07, .82, mat(low, .95), .09) for a in (-.09, .09)]; cyl(x, .84, z, .15, .58, mat(top, .95), .2); ball(x, 1.43, z, .2, mat(top, .95), .3); cyl(x, 1.45, z, .045, .12, w); ball(x, 1.66, z, .1, w, 1.25); [cyl(x + a * .25, .85, z, .045, .56, mat(top, .95)) for a in (-1, 1)]
    for x, z, t, l in ((-3.7, 1.1, '#c8402e', '#23262b'), (-2.7, 1.35, '#e8dcc6', '#2f4d6b'), (-1.9, 1.05, '#6f8f6a', '#3a3a3a'), (2.1, 1.1, '#d8b04a', '#3a3a3a'), (3., 1.35, '#2f7f8a', '#e8e0d0'), (3.8, 1.05, '#8c3b4a', '#23262b')): dummy(x, z, t, l)
    for t in (-.9, 1.4): table(t, 3.1, 1.5, .9, .8, WOOD); [box(t - .55 + i * .28, .8, 3.1, .25, .05 * R.randint(1, 4), .34, mat(R.choice(pal), .95), .02) for i in range(5)]
    box(.7, .1, 5.5, .9, 2., .05, mat('#d8e4ea', .03, .95)); person(.3, 4., 1.7, '#23262b'); person(-2.3, 3.9, 1.66, '#d8b04a'); box(0, 2.75, 5.5, 2.2, .3, .04, mat('#f6e6c4', .5, emit=2.5))
    for x in (-3.4, -1.7, 0, 1.7, 3.4): [(cyl(x, 3.4, z, .07, .2, '#1a1a1a'), lamp(x, 3.3, z, 32, .05, '#fff0d8')) for z in (1.2, 3.8)]


def cafe():
    room(*SH, '#e2d2b6', mat('#6b4a32', .4, kind='wood', c2='#543824'), ceil='#4a3a30', back=mat('#2f5a55', .8)); box(1.7, 0, 4.4, 4.6, 1.05, .6, mat('#3a2a20', .5, kind='wood', c2='#2a1d15')); box(1.7, 1.05, 4.4, 4.75, .05, .72, mat('#d8c8a8', .25)); box(3.2, 1.1, 4.45, .8, .42, .5, mat('#c8ccd0', .25, .9), .03); [cyl(.3 + i * .13, 1.1, 4.4, .045, .1, '#f0ece2') for i in range(9)]; box(2.2, 1.1, 4.35, .7, .3, .45, mat('#dfe8ea', .1), .02)
    for y in (1.75, 2.2): box(1.7, y, 5.45, 4.6, .04, .26, WOOD); goods(-.5, 3.9, y + .04, 5.45, .3, .12, ['#e8e0cc', '#c86a4a', '#3a2a20', '#d8b04a', '#7f9a8a'], kind='mix')
    box(-2.6, 1.3, 5.52, 2., 1.2, .05, mat('#1c2422', .9)); [box(-3. + R.uniform(0, .3), 2.3 - i * .14, 5.48, R.uniform(.5, 1.1), .035, .01, mat('#e8e4d8', .9, emit=.5)) for i in range(6)]
    T = ((-3.5, 1.35), (-1.6, 1.2), (.5, 1.3), (2.6, 1.25), (-3.2, 3.2), (-1.1, 3.))
    for x, z in T: cyl(x, 0, z, .22, .03, '#1a1a1a'); cyl(x, 0, z, .03, .72, '#1a1a1a'); cyl(x, .72, z, .38, .035, WOOD); cyl(x + .1, .755, z, .04, .08, '#f0ece2'); cyl(x - .12, .755, z - .1, .09, .015, '#f0ece2'); chair(x - .62, z, mat('#b8623c', .7), math.pi / 2); chair(x + .62, z, mat('#b8623c', .7), -math.pi / 2)
    person(-4.12, 1.35, 1.7, '#c9c2b0', sit=True); person(-2.88, 1.35, 1.65, '#8c3b4a', sit=True); person(1.12, 1.3, 1.7, '#2f4d6b', sit=True); person(3.22, 1.25, 1.66, '#d8b04a', sit=True); person(1.98, 1.25, 1.72, '#5a6b4a', sit=True); person(1.2, 4.95, 1.72, '#1f3a36'); person(2.7, 3.7, 1.7, '#6b4a6f')
    for x, z in T + ((.6, 4.2), (1.9, 4.2), (3.2, 4.2)): cyl(x, 2.3, z, .004, 1.4, '#111111'); cyl(x, 2.1, z, .2, .2, mat('#c8903c', .35, .8), .06); ball(x, 2.12, z, .07, mat('#ffdca0', .4, emit=14)); lamp(x, 2., z, 34, .06, '#ffd49a')
    plant(4.1, 5.1, 1.6); plant(-4.2, 4.6, 1.5, '#e8e3d8')


def bakery():
    room(*SH, mat('#f0dfc0', .9), mat('#c9a071', .35, kind='check', c2='#a87c50', scale=2.2), back=mat('#a8643c', .8, kind='brick', c2='#955632', scale=4)); box(0, 0, 3.3, 7., .85, .75, mat('#7a4a2a', .45, kind='wood', c2='#5f381e')); box(0, 1.35, 3.3, 7., .04, .75, mat('#e8dcc6', .3))
    br = [mat(c, .75) for c in ('#c98a44', '#a8652e', '#d8a45a', '#8a4f24')]
    for i in range(84): ball(R.uniform(-3.4, 3.4), .93, 3.15 + R.uniform(-.15, .25), R.uniform(.06, .1), br[i % 4], .6)
    for y in (1.35, 1.85, 2.35):
        box(0, y, 5.35, 8.2, .05, .42, WOOD); x = -4.
        while x < 3.9: w = R.uniform(.22, .42); o = ball(x + w / 2, y + .13, 5.3, .13, br[R.randrange(4)], .85); o.scale = (w / .27, 1, .8); x += w + .03
    for i in range(14): o = cyl(-4.2 + i * .09, .9, 4.9, .035, .8, br[i % 4]); o.rotation_euler = (.12, R.uniform(-.06, .06), 0)
    box(-3.8, 0, 4.9, 1.4, .9, .4, WOOD); person(.6, 4.2, 1.66, '#f0ece4'); person(-1.9, 4.3, 1.7, '#f0ece4'); person(1.6, 2.2, 1.72, '#3f6f8d'); person(-3.1, 2.1, 1.6, '#c86a4a'); box(2.6, 1.39, 3.3, .42, .3, .36, '#2b2b2b', .02); [box(-3 + i * .5, .88, 2.9, .34, .06, .04, '#f2ece0') for i in range(13)]
    for i, h in enumerate((.2, .16, .12)): cyl(-.6, 1.39 + (.0, .2, .36)[i], 3.3, .22 - i * .06, h, mat('#f6e6ea', .6)); cyl(1.2, 1.39 + (.0, .2, .36)[i], 3.3, .2 - i * .055, h, mat('#5a3420', .4))
    for x in (-3.2, -1.6, 0, 1.6, 3.2): cyl(x, 2.55, 3.2, .005, 1.15, '#111111'); cyl(x, 2.35, 3.2, .24, .2, mat('#e8c890', .5), .05); ball(x, 2.38, 3.2, .07, mat('#ffdca0', .4, emit=14)); lamp(x, 2.25, 3.2, 50, .08, '#ffd8a0')
    for x in (-3., 0, 3.): lamp(x, 3.3, 1.5, 28, .2, '#ffe6c0'); lamp(x, 3.2, 4.8, 24, .3, '#ffdcae')


def pharmacy():
    room(*SH, '#eef3f0', mat('#dfe4e2', .2, kind='tile', c2='#d6dcda', scale=1.6)); pal = ['#ffffff', '#dff0ea', '#2f9a78', '#f0f4f8', '#4f9ac8', '#e8e8e8', '#f0b84a', '#d86a6a', '#ffffff']
    rack(-4.3, 4.3, 5.3, 2.5, 8, pal, .3, '#ffffff', kind='box', tag=False); rack(1.2, 4.6, -4.4, 2.3, 7, pal, .3, '#ffffff', 'z', 'mix', False); rack(1.2, 4.6, 4.4, 2.3, 7, pal, .3, '#ffffff', 'z', 'mix', False); box(0, 0, 3.7, 5.6, 1., .6, mat('#ffffff', .3), .02); box(0, .2, 3.38, 5.4, .16, .02, mat('#25a57c', .4, emit=.8)); box(0, 1., 3.7, 5.7, .04, .7, mat('#cfe8de', .15)); [box(x, 1.04, 3.7, .4, .32, .06, '#20262a') for x in (-1.6, 1.4)]; person(-.9, 4.4, 1.68, '#f4f8f6'); person(1.9, 4.4, 1.72, '#f4f8f6'); person(1.3, 2.7, 1.74, '#5a4a6b'); person(-1.2, 2.5, 1.6, '#c8643f'); box(0, 2.66, 5.25, 6.4, .5, .06, mat('#25a57c', .5, emit=1.6)); plant(3.7, 1.1, 1.2, '#ffffff')
    for x in (-3., -2.2): box(x, 0, 1.6, .5, .45, .5, mat('#25a57c', .8), .04)
    for z in (1.4, 3.1, 4.7): [(box(x, 3.65, z, 1.2, .04, .6, mat('#ffffff', .5, emit=8)), panel(x, 3.6, z, 1.2, .6, 62, '#f4faff')) for x in (-2.8, 0, 2.8)]


def gadgets():
    room(*SH, '#e6e8ea', mat('#4a4f55', .25, kind='tile', c2='#42474d', scale=1.4), back=mat('#1d252c', .7), ceil='#2a2e33')
    for i in range(5):
        for j in range(2): x, y = -3.4 + i * 1.7, 1. + j * 1.1; box(x, y, 5.5, 1.56, .95, .05, '#0a0c0e', .01); c = ['#3f9ad8', '#e8643c', '#3fb88a', '#d8b04a', '#8a5ad8', '#e85a8a', '#4ac8d8', '#f0a83c', '#6ad86a', '#d84a4a'][i + j * 5]; box(x, y + .05, 5.46, 1.46, .85, .01, mat(c, .4, emit=1.5)); box(x, y + .05, 5.45, 1.46, .3, .01, mat('#1d3a5a', .4, emit=.8)); ball(x + .3, y + .55, 5.45, .12, mat('#ffffff', .4, emit=2.5), 1)
    for x in (-3., -.2, 2.8):
        for z in (1.5, 3.3): table(x, z, 1.7, .75, .88, mat('#d8b98a', .35)); [(box(x - .6 + k * .3, .9, z, .1, .19, .015, '#14181c', .004, 0, -.5), box(x - .6 + k * .3, .91, z - .012, .085, .165, .006, mat(R.choice(['#7fd0f0', '#f0a86a', '#a8e0a0']), .4, emit=1.8), 0, 0, -.5)) for k in range(5)]
    person(1.3, 2.5, 1.75, '#e2693c'); person(-1.6, 2.6, 1.7, '#2b3a4a'); person(3., 4.3, 1.7, '#e2693c')
    for z in (1.2, 2.9, 4.6): box(0, 3.6, z, 8.4, .03, .08, mat('#eaf6ff', .5, emit=12)); panel(0, 3.55, z, 8., .3, 150, '#eaf4ff')


def flowers():
    room(*SH, mat('#dfe6d6', .9), mat('#a89c88', .6, kind='tile', c2='#9a8e7a', scale=1.8), back=mat('#5f7f6a', .9)); pal = ['#e8486a', '#f0a0b8', '#f6e6ea', '#f0b83c', '#e86a2c', '#a85ac8', '#ffffff', '#d8283c']
    def bunch(x, y, z, c, n=16, s=.18):
        cyl(x, y, z, .11, .3, R.choice(['#8f9a9c', '#c9b48a', '#e8e3d8']), .15)
        for i in range(n): a, q = i * 2.4, (i / n) ** .5; ball(x + math.cos(a) * s * q, y + .52 + R.uniform(-.05, .05) - q * .08, z + math.sin(a) * s * q, .05, c if i % 5 else '#4f8a3f', .8)
        for i in range(7): cyl(x + R.uniform(-.06, .06), y + .25, z + R.uniform(-.06, .06), .008, .25, '#4f7f3a')
        for i in range(8): a = i * .8; o = ball(x + math.cos(a) * s, y + .38, z + math.sin(a) * s, .09, '#3f7a35', .3)
    for st, (z, y) in enumerate(((1.1, 0.), (1.6, .3), (2.1, .6))):
        box(-2.7, 0, z, 3., y + .02, .5, WOOD); box(3., 0, z, 2.4, y + .02, .5, WOOD); [bunch(-3.9 + i * .48, y + .02, z, pal[(i + st * 3) % 8]) for i in range(6)]; [bunch(2.05 + i * .48, y + .02, z, pal[(i * 3 + st) % 8]) for i in range(5)]
    shelf(-2.6, 5.35, 3.2, 2.2, 4, .4, WOOD, None); [plant(-3.9 + i * .52, 5.3, .5, R.choice(['#b7603c', '#e8e3d8', '#5f7f8a']), .06 + 2.1 / 4 * (i % 4)) for i in range(6)]; box(1.5, 0, 4.2, 2.6, .95, .7, WOOD, .01); box(1.5, .95, 4.2, 2.7, .04, .8, PALE); person(1.7, 4.8, 1.68, '#3f6f4a'); person(.3, 3.2, 1.74, '#8c3b4a'); [bunch(.7 + i * .5, .99, 4.2, pal[i], 12, .13) for i in range(3)]; plant(4.1, 5., 2.1, '#222222'); plant(3.3, 5.2, 1.5, '#e8e3d8'); plant(-4.3, 3.6, 1.8)
    for x in (-3., -1., 1., 3.): cyl(x, 2.5, 2.6, .005, 1.2, '#111111'); ball(x, 2.44, 2.6, .09, mat('#ffe6b8', .4, emit=12)); lamp(x, 2.3, 2.6, 46, .1, '#ffe8c4'); lamp(x, 3.2, 4.6, 26, .2, '#fff0dc')


def barber():
    room(*SH, '#e4dccb', mat('#e8e6e0', .25, kind='check', c2='#26282a', scale=1.5), back=mat('#23343a', .7), ceil='#30363a')
    for i in range(4):
        x = -3.2 + i * 2.1; box(x, .9, 5.48, 1.1, 1.35, .04, mat('#c9a24a', .3, 1), .01); box(x, .95, 5.45, 1., 1.25, .02, mat('#cfe0e6', .02, 1)); box(x, .78, 5.3, 1.3, .06, .4, DARK); [cyl(x - .45 + k * .13, .84, 5.35, .03, R.uniform(.1, .22), R.choice(['#c8402e', '#2f7f8a', '#e8e0cc', '#d8b04a'])) for k in range(6)]
        for s in (-.68, .68): cyl(x + s, 1.2, 5.42, .045, .7, mat('#fff2d8', .4, emit=9))
        lamp(x, 1.9, 5., 24, .1, '#ffeccc'); r = mat('#8c2a22', .5); cyl(x, 0, 4.4, .28, .05, mat('#c8ccd0', .2, 1)); cyl(x, .05, 4.4, .05, .4, mat('#c8ccd0', .2, 1)); box(x, .45, 4.4, .56, .16, .56, r, .05); box(x, .6, 4.1, .52, .62, .14, r, .05); box(x, 1.22, 4.06, .3, .18, .1, r, .04); [box(x + s, .62, 4.4, .08, .22, .5, r, .02) for s in (-.3, .3)]
    person(-1.1, 4.35, 1.7, '#e8e4da', sit=True); person(-.5, 3.9, 1.76, '#23262b'); person(3.1, 4.3, 1.7, '#e8e4da', sit=True); person(3.65, 3.9, 1.7, '#23262b'); sofa(-3., 1.7, 2.2, '#5a4030'); table(-1.2, 1.7, .6, .6, .45, DARK); plant(4.1, 1.5, 1.7, '#222222'); cyl(1.9, .9, 1., .13, 1.1, mat('#f0ece4', .3, kind='stripe', c2='#c8402e', scale=2.2)); [cyl(1.9, y, 1., .15, .08, mat('#c8ccd0', .2, 1)) for y in (.84, 2.)]
    for x in (-3., -1., 1., 3.): cyl(x, 2.65, 2.4, .005, 1.05, '#111111'); cyl(x, 2.45, 2.4, .22, .2, mat('#2a2a2a', .4), .05); ball(x, 2.48, 2.4, .07, mat('#ffdca0', .4, emit=14)); lamp(x, 2.35, 2.4, 44, .08, '#ffe2b4')


def hall():
    room(*SH, '#ece8de', mat('#cfc8ba', .15, kind='tile', c2='#c2bbad', scale=1.1), back=mat('#24606a', .7)); box(0, 0, 4.2, 7.4, 1.05, .6, mat('#d8b98a', .4, kind='wood', c2='#c4a274'), .01); box(0, 1.05, 4.2, 7.5, .04, .7, mat('#f0ece2', .2))
    for i in range(5): x = -3. + i * 1.5; box(x, 1.09, 4.15, .03, .7, .6, mat('#cfe4e6', .1)); box(x + .7, 1.09, 4.3, .4, .3, .04, '#20262a'); box(x + .7, 2.3, 4.1, .5, .26, .05, '#101418'); box(x + .7, 2.35, 4.07, .4, .16, .01, mat(R.choice(['#7fe0a0', '#f0b84a']), .4, emit=3)); (i % 2 == 0) and person(x + .7, 4.8, 1.68, '#e8e8e8')
    for x in (-2.6, -.2): [box(x + k * .55, .4, 1.9, .5, .08, .48, mat('#2f6f7a', .7), .02) or box(x + k * .55, .5, 1.68, .5, .45, .05, mat('#2f6f7a', .7), .02) for k in range(3)]
    person(-2.05, 1.95, 1.7, '#c86a4a', sit=True); person(1.5, 3.2, 1.74, '#3a4a6b'); person(-1.5, 3.3, 1.66, '#d8a24a'); person(2.9, 2.2, 1.7, '#6f8f6a'); plant(4.1, 5., 2., '#e8e3d8'); plant(-4.1, 5., 2., '#e8e3d8'); plant(4.1, 1.4, 1.5, '#e8e3d8'); box(0, 2.75, 5.5, 5., .5, .05, mat('#e8f4f2', .5, emit=1.8))
    for z in (1.2, 2.8, 4.4): [(box(x, 3.66, z, 1.5, .04, .5, mat('#ffffff', .5, emit=8)), panel(x, 3.6, z, 1.5, .5, 62, '#fff8ec')) for x in (-2.9, 0, 2.9)]


def lobby():
    room(*SH, mat('#d8cbb4', .3, kind='tile', c2='#cfc1a8', scale=.7), mat('#8a8078', .08, kind='tile', c2='#7f756d', scale=.8), back=mat('#6b4a32', .4, kind='wood', c2='#5a3c28')); box(1.6, 0, 4.3, 3., 1.1, .6, mat('#2a2622', .2), .02); box(1.6, 1.1, 4.3, 3.1, .05, .7, mat('#e8dcc6', .15)); box(1.6, .5, 3.98, 2.8, .05, .02, mat('#ffd89a', .4, emit=9)); person(1.6, 4.9, 1.72, '#23262b')
    for x in (-3.6, -2.3): box(x, 0, 5.52, 1., 2.3, .05, mat('#b8bcc0', .2, 1), .01); box(x, 0, 5.49, .01, 2.3, .02, '#333333'); box(x, 2.4, 5.5, .3, .12, .02, mat('#ff9a4a', .4, emit=4))
    sofa(-2.6, 2.6, 2., '#c9a86a'); sofa(-.4, 1.9, 1.2, '#4d6a70', -math.pi / 2); table(-1.8, 1.6, .9, .6, .4, DARK); person(-2.2, 2.55, 1.7, '#e8e4da', sit=True); person(2.8, 2.5, 1.76, '#31506b'); plant(4., 5., 2.4, '#222222'); plant(-4.1, 4.4, 2.2, '#222222'); plant(4.1, 1.4, 1.8, '#222222'); box(1.6, 1.9, 5.5, 2.6, 1.1, .05, mat('#e2d2b0', .6)); cyl(1.6, 2.45, 5.46, .36, .02, mat('#d8894a', .5, emit=.6), rx=math.pi / 2)
    for i in range(9): a = i * .698; q = .75; cyl(-.2 + math.cos(a) * q, 2.55 + .18 * (i % 3), 2.8 + math.sin(a) * q * .8, .05, .35, mat('#ffe8c0', .4, emit=8)); cyl(-.2 + math.cos(a) * q, 2.9 + .18 * (i % 3), 2.8 + math.sin(a) * q * .8, .004, .7, '#222222')
    lamp(-.2, 2.5, 2.8, 190, .5, '#ffe6bc'); [lamp(x, 3.4, z, 30, .1, '#ffe9c8') for x in (-3.4, 3.4) for z in (1.4, 4.2)]; lamp(1.6, 3.2, 4.6, 40, .2, '#ffe4b8')


ROOMS = [living, kitchen, bedroom, study, soviet, loft, stairs, cabinet, office, meeting, grocery, clothes, cafe, bakery, pharmacy, gadgets, flowers, barber, hall, lobby]
SIZE = [FL] * 8 + [OF] * 2 + [SH] * 10

for i in ONLY:
    bpy.ops.wm.read_factory_settings(use_empty=True); _mats.clear(); R.seed(i + 5)
    WOOD, DARK, PALE = mat('#8a5a34', .5, kind='wood', c2='#6b4226'), mat('#4a2f1e', .45, kind='wood', c2='#2f1d12'), mat('#c9a071', .5, kind='wood', c2='#b0875a')
    ROOMS[i](); W, H, D = SIZE[i]; sc = bpy.context.scene
    # мягкий дневной свет из окна
    l = bpy.data.lights.new('win', 'AREA'); l.shape = 'RECTANGLE'; l.size = W * .8; l.size_y = H * .7; l.energy = W * H * 3.2; l.color = (.86, .93, 1); o = bpy.data.objects.new('win', l); o.location = (0, .05, H * .55); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); o.visible_camera = False
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; co.location = (0, -D, H / 2); co.rotation_euler = (math.pi / 2, 0, 0); cam.sensor_fit = 'HORIZONTAL'; cam.angle = 2 * math.atan(W / 2 / D); cam.clip_start = D * .999; cam.clip_end = 40
    r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; r.resolution_x = r.resolution_y = 512; r.pixel_aspect_x = max(1, W / H); r.pixel_aspect_y = max(1, H / W); sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.35
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.02, .02, .02, 1); r.image_settings.file_format = 'OPEN_EXR'
    for tag in 'aw':
        if tag == 'w':
            for q in sc.objects: q.hide_render = q.type == 'LIGHT' and q.name != o.name
            for m in bpy.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
        r.filepath = f'{OUT}/r{i:02d}{tag}.exr'; bpy.ops.render.render(write_still=True)
    print('готово', i, ROOMS[i].__name__, flush=True)
