"""Пошив: выкройка из тела, посадка, расчёт ткани, развёртка на перёд, спинку и рукава."""
from kit import *
import bmesh

D = np.load(WORK + '/base0.npz'); R = np.load(WORK + '/rig.npz'); FACES = [tuple(int(i) for i in f if i >= 0) for f in D['faces4']]
class Body:
    def __init__(s, k): s.k = k; s.v = D['v_' + k].astype(float); s.H = HEIGHT[k]; s.w = R['w_' + k]; s.j = {n: R['j_' + k][i].astype(float) for i, n in enumerate(BONES)}
M, W = Body('m'), Body('f')

def body_object(b, hands=True, name='collider', close=None):
    """Тело как препятствие для ткани."""
    o = new_mesh(name, b.v, FACES); return o

def axis_arm(b, S): a, e, h = b.j['arm' + S], b.j['fore' + S], b.j['hand' + S]; return a, e, h
def arm_param(b, p, S):
    """Расстояние вдоль руки от плеча и угол вокруг неё (0 — наружу, + вперёд)."""
    a, e, h = axis_arm(b, S); L1 = np.linalg.norm(e - a); L2 = np.linalg.norm(h - e); d1 = (e - a) / L1; d2 = (h - e) / L2
    t1 = (p - a) @ d1; t2 = (p - e) @ d2; up = t2 < 0; t = np.where(up, np.minimum(t1, L1), L1 + t2); c = np.where(up[:, None], a + np.outer(t1, d1), e + np.outer(t2, d2)); r = p - c
    sg = 1 if S == 'L' else -1; ox = np.array([sg * 1.0, 0, 0.0]); o1 = ox - d1 * (ox @ d1); o1 /= np.linalg.norm(o1); o2 = ox - d2 * (ox @ d2); o2 /= np.linalg.norm(o2); f1 = np.array([0, -1.0, 0]); f1 = f1 - d1 * (f1 @ d1); f1 /= np.linalg.norm(f1); f2 = np.array([0, -1.0, 0]); f2 = f2 - d2 * (f2 @ d2); f2 /= np.linalg.norm(f2)
    O = np.where(up[:, None], o1, o2); Q = np.where(up[:, None], f1, f2); return t, np.arctan2((r * Q).sum(1), (r * O).sum(1)), np.linalg.norm(r, axis=1), L1 + L2

def region(b, cuts, keep, sub=1):
    """Кусок поверхности тела: cuts — плоскости (точка, нормаль, отбор вершин), keep(p) — какие грани оставить."""
    bm = bmesh.new(); wl = bm.verts.layers.float.new('arm'); vs = [bm.verts.new(p) for p in b.v]
    aw = b.w[:, [BI['armL'], BI['foreL'], BI['handL'], BI['fingL'], BI['tipL'], BI['thumbL']]].sum(1) - b.w[:, [BI['armR'], BI['foreR'], BI['handR'], BI['fingR'], BI['tipR'], BI['thumbR']]].sum(1)
    for i, x in enumerate(vs): x[wl] = float(aw[i])
    for f in FACES: bm.faces.new([vs[i] for i in f])
    for co, no, sel in cuts:
        fs = [f for f in bm.faces if sel(f.calc_center_median(), sum(x[wl] for x in f.verts) / len(f.verts))]; ge = list({e for f in fs for e in f.edges}) + fs + list({x for f in fs for x in f.verts}); bmesh.ops.bisect_plane(bm, geom=ge, dist=1e-5, plane_co=Vector(co), plane_no=Vector(no))
    dead = [f for f in bm.faces if not keep(f.calc_center_median(), sum(x[wl] for x in f.verts) / len(f.verts))]; bmesh.ops.delete(bm, geom=dead, context='FACES')
    # оставляем самый большой связный кусок
    left = set(bm.faces); parts = []
    while left:
        st = [left.pop()]; P = {st[0]}
        while st:
            f = st.pop()
            for e in f.edges:
                for g in e.link_faces:
                    if g in left: left.discard(g); P.add(g); st.append(g)
        parts.append(P)
    parts.sort(key=len, reverse=True)
    for P in parts[1:]: bmesh.ops.delete(bm, geom=list(P), context='FACES')
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.0025); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges[:], dist=0.0015)
    for _ in range(4):  # край должен быть простой линией, иначе перестройка сетки его зашьёт
        bad = [x for x in bm.verts if sum(e.is_boundary for e in x.link_edges) > 2 or not x.link_faces]
        if not bad: break
        bmesh.ops.delete(bm, geom=list({f for x in bad for f in x.link_faces}) or bad, context='FACES' if any(x.link_faces for x in bad) else 'VERTS')
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m = bpy.data.meshes.new('cut'); bm.to_mesh(m); bm.free(); o = bpy.data.objects.new('cut', m); bpy.context.scene.collection.objects.link(o)
    if sub: active(o); q = o.modifiers.new('s', 'SUBSURF'); q.levels = sub; q.subdivision_type = 'CATMULL_CLARK'; bpy.ops.object.modifier_apply(modifier='s')
    return o

def get(o): v, li, st, ct = mesh_arrays(o.data); return v.astype(float), faces_of(li, st, ct)
def put(o, v): o.data.attributes['position'].data.foreach_set('vector', np.asarray(v, 'f').ravel()); o.data.update()
def normals(o): n = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('normal', n); return n.reshape(-1, 3).astype(float)
def edges(o): e = np.empty(len(o.data.edges) * 2, 'i'); o.data.edges.foreach_get('vertices', e); return e.reshape(-1, 2)
def borders(o):
    c = {}
    for p in o.data.polygons:
        for e in p.edge_keys: c[e] = c.get(e, 0) + 1
    return np.array(sorted({i for e, n in c.items() if n == 1 for i in e}))
def relax(o, n, k=0.5, fix=None, v=None):
    v = get(o)[0] if v is None else v; E = edges(o); deg = np.bincount(E.ravel(), minlength=len(v))[:, None]; fr = np.ones(len(v)) if fix is None else 1 - fix
    for _ in range(n): s = np.zeros_like(v); np.add.at(s, E[:, 0], v[E[:, 1]]); np.add.at(s, E[:, 1], v[E[:, 0]]); v = v + (s / deg - v) * (k * fr)[:, None]
    return v

def simulate(o, bodies, pin=None, frames=40, bend=0.4, mass=0.22, stiff=14, shrink=0.0, gap=0.003, self_gap=0.0035, pressure=0.0, quality=7, damp=2.0, gravity=1.0, tight=None):
    for b in bodies:
        q = b.modifiers.new('c', 'COLLISION'); b.collision.thickness_outer = gap; b.collision.thickness_inner = 0.03; b.collision.cloth_friction = 12
    if pin is not None:
        g = o.vertex_groups.new(name='pin')
        for i, w in enumerate(pin):
            if w > 0: g.add([i], float(w), 'REPLACE')
    q = o.modifiers.new('cloth', 'CLOTH'); s = q.settings; s.quality = quality; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * 0.35; s.bending_stiffness = bend; s.tension_damping = s.compression_damping = 6; s.bending_damping = 0.6; s.air_damping = damp; s.shrink_min = shrink; s.effector_weights.gravity = gravity
    if tight is not None:
        g = o.vertex_groups.new(name='tight')
        for i, w in enumerate(tight):
            if w > 0: g.add([i], float(w), 'REPLACE')
        s.vertex_group_shrink = 'tight'; s.shrink_max = 0.12
    if pin is not None: s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.0
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure
    c = q.collision_settings; c.distance_min = gap; c.collision_quality = 3; c.use_self_collision = self_gap > 0; c.self_distance_min = self_gap; c.self_friction = 5
    q.point_cache.frame_start = 1; q.point_cache.frame_end = frames; sc = bpy.context.scene; sc.frame_start = 1; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    m = evaluated(o); v = mesh_arrays(m)[0].astype(float); bpy.data.meshes.remove(m); o.modifiers.remove(q); put(o, v)
    for b in bodies: b.modifiers.remove(b.modifiers['c'])
    sc.frame_set(1); return v

def torso(b, hem, neck=0.0, sleeve=0.19, neck_tilt=0.55, sub=1):
    """Выкройка верха: hem — высота низа в долях роста, neck — насколько ниже обычного вырез, sleeve — длина рукава от плеча, м."""
    H = b.H; nk = Vector((0, -0.02, (0.822 - neck) * H)); nn = Vector((0, -neck_tilt, 1)).normalized(); P = {}
    for S in 'LR':
        a, e, h = axis_arm(b, S); L1 = np.linalg.norm(e - a); L2 = np.linalg.norm(h - e); d1 = (e - a) / L1; d2 = (h - e) / L2; P[S] = (a + d1 * sleeve, d1) if sleeve < L1 else (e + d2 * (sleeve - L1), d2)
    is_arm = lambda S, a: a > 0.55 if S == 'L' else a < -0.55
    cuts = [((0, 0, hem * H), (0, 0, 1), lambda c, a: abs(a) < 0.5), (nk, nn, lambda c, a: abs(a) < 0.3 and c.z > 0.74 * H)] + [(P[S][0], P[S][1], lambda c, a, S=S: is_arm(S, a)) for S in 'LR']
    def keep(c, a):
        if abs(a) < 0.5 and c.z < hem * H: return False
        if abs(a) < 0.3 and c.z > 0.74 * H and (c - nk).dot(nn) > 0: return False
        for S in 'LR':
            if is_arm(S, a) and (np.array(c) - P[S][0]) @ P[S][1] > 0: return False
        return True
    o = region(b, cuts, keep, sub); o['nk'] = tuple(nk); o['nn'] = tuple(nn); return o
def arm_mask(b, v): return smoothstep(0.0, 0.05, np.abs(v[:, 0]) - np.interp(v[:, 2], np.array([0.5, 0.62, 0.74, 0.79, 0.83]) * b.H, np.array([0.125, 0.112, 0.105, 0.112, 0.09]) * b.H))
def hang(b, v, mask, z0, z1, k=0.75, taper=0.0009, nb=48, nz=34):
    """Ниже z0 ткань висит от самой широкой точки, а не липнет к животу и пояснице."""
    z = v[:, 2]; yc = np.interp(z / b.H, [0.5, 0.61, 0.72, 0.83], [-0.01, -0.005, 0.0, 0.008]); th = np.arctan2(v[:, 0], -(v[:, 1] - yc)); r = np.hypot(v[:, 0], v[:, 1] - yc); ti = ((th + np.pi) / (2 * np.pi) * nb).astype(int) % nb; zs = np.linspace(z0, z1, nz); env = np.zeros((nb, nz)); cur = np.zeros(nb)
    for i, zz in enumerate(zs):
        for q in range(nb):
            s = mask & (ti == q) & (np.abs(z - zz) < 0.02)
            if s.any(): cur[q] = max(cur[q] - taper, r[s].max())
        env[:, i] = (np.roll(cur, 1) + cur * 2 + np.roll(cur, -1)) / 4
    zi = np.clip((z0 - z) / (z0 - z1) * (nz - 1), 0, nz - 1); lo = np.floor(zi).astype(int); hi = np.minimum(lo + 1, nz - 1); e0 = env[ti, lo] * (1 - (zi - lo)) + env[ti, hi] * (zi - lo); kk = smoothstep(z0, z0 - 0.16, z) * mask * k; rn = np.maximum(r, r * (1 - kk) + e0 * kk); s = rn / np.maximum(r, 1e-6); o = v.copy(); o[:, 0] *= s; o[:, 1] = yc + (v[:, 1] - yc) * s; return o

# ---------- ровная сетка, края, вес, перенос на женское тело ----------
def remesh(o, faces):
    """Ровные четырёхугольники вместо обрезков после выкройки."""
    src = o.data.copy()
    for seed in (1, 2, 3, 5, 8):
        active(o); r = bpy.ops.object.quadriflow_remesh(target_faces=faces, use_preserve_boundary=True, use_preserve_sharp=False, use_mesh_symmetry=False, seed=seed)
        if 'FINISHED' in r and max(len(p.vertices) for p in o.data.polygons) <= 4: return o
        log('  перестройка', seed, r); o.data = src.copy(); faces = int(faces * 1.07)
    raise SystemExit('не удалось перестроить сетку')
def trim(o, planes):
    """Отрезает лишнее: planes — (точка, нормаль, отбор точки). Узкие края перестройка зашивает, поэтому крой идёт с запасом."""
    bm = bmesh.new(); bm.from_mesh(o.data)
    for co, no, sel in planes:
        fs = [f for f in bm.faces if sel(f.calc_center_median())]; ge = list({e for f in fs for e in f.edges}) + fs + list({x for f in fs for x in f.verts}); bmesh.ops.bisect_plane(bm, geom=ge, dist=0.002, plane_co=Vector(co), plane_no=Vector(no)); n = Vector(no); bmesh.ops.delete(bm, geom=[f for f in bm.faces if sel(f.calc_center_median()) and (f.calc_center_median() - Vector(co)).dot(n) > 0], context='FACES')
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.002); bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.to_mesh(o.data); bm.free(); o.data.update(); return o
def loops(o):
    """Края полотна: упорядоченные номера вершин каждого разреза."""
    c = {}
    for p in o.data.polygons:
        for e in p.edge_keys: c[e] = c.get(e, 0) + 1
    nb = {}
    for (a, b), n in c.items():
        if n == 1: nb.setdefault(a, []).append(b); nb.setdefault(b, []).append(a)
    out = []; left = set(nb)
    while left:
        s = left.pop(); L = [s]; cur = s
        while True:
            nx = [x for x in nb[cur] if x in left]
            if not nx: break
            cur = nx[0]; left.discard(cur); L.append(cur)
        if len(L) > 5: out.append(np.array(L))
    return out
def smooth_loop(v, L, n=20, plane=False):
    p = v[L].copy()
    for _ in range(n): p = p * 0.5 + (np.roll(p, 1, 0) + np.roll(p, -1, 0)) * 0.25
    if plane: c = p.mean(0); u, s, vt = np.linalg.svd(p - c); nrm = vt[2]; p = p - np.outer((p - c) @ nrm, nrm)
    v[L] = p; return v
class Skin:
    """Веса и ближайшая поверхность тела; перенос формы с мужского тела на женское."""
    def __init__(s, body):
        s.b = body; s.t = tris(FACES); s.bvh = bvhtree.BVHTree.FromPolygons([tuple(p) for p in body.v], [tuple(int(i) for i in t) for t in s.t])
    def near(s, P):
        idx = np.empty(len(P), 'i'); co = np.empty((len(P), 3)); no = np.empty((len(P), 3))
        for i, p in enumerate(P): a, n, k, _ = s.bvh.find_nearest(Vector(p)); idx[i] = k; co[i] = a[:]; no[i] = n[:]
        A, B, C = (s.b.v[s.t[idx, k]] for k in range(3)); v0, v1, v2 = B - A, C - A, co - A; d00 = (v0 * v0).sum(1); d01 = (v0 * v1).sum(1); d11 = (v1 * v1).sum(1); d20 = (v2 * v0).sum(1); d21 = (v2 * v1).sum(1); q = np.maximum(d00 * d11 - d01 * d01, 1e-16); b1 = np.clip((d11 * d20 - d01 * d21) / q, 0, 1); b2 = np.clip((d00 * d21 - d01 * d20) / q, 0, 1); return idx, np.stack([1 - b1 - b2, b1, b2], 1), co, no
    def weights(s, P): i, b, _, _ = s.near(P); return sum(s.b.w[s.t[i, k]] * b[:, k:k + 1] for k in range(3))
SM = Skin(M); SF = Skin(W)
_kd = kdtree.KDTree(len(M.v)); [_kd.insert(p, i) for i, p in enumerate(M.v)]; _kd.balance(); DELTA = W.v - M.v
def to_female(P, gap=0.004, k=24, push=True):
    """Поле разницы двух тел, сглаженное по соседям; потом выталкиваем наружу то, что попало внутрь."""
    out = np.empty_like(P)
    for i, p in enumerate(P):
        n = _kd.find_n(p, k); d = np.array([x[2] for x in n]); s = max(d[0], 0.012); w = np.exp(-((d - d[0]) / (s * 1.6)) ** 2); out[i] = p + (DELTA[[x[1] for x in n]] * w[:, None]).sum(0) / w.sum()
    if push:
        for _ in range(2): _, _, co, no = SF.near(out); d = ((out - co) * no).sum(1); m = d < gap; out[m] = co[m] + no[m] * gap
    return out
def smooth_attr(o, a, n, k=0.6):
    E = edges(o); deg = np.bincount(E.ravel(), minlength=len(a))[:, None].clip(1)
    for _ in range(n): s = np.zeros_like(a); np.add.at(s, E[:, 0], a[E[:, 1]]); np.add.at(s, E[:, 1], a[E[:, 0]]); a = a + (s / deg - a) * k
    return a
def carry(o, rest):
    """Записывает исходные координаты выкройки в слои развёртки: они переживут упрощение сетки."""
    li = np.empty(len(o.data.loops), 'i'); o.data.loops.foreach_get('vertex_index', li)
    for n, c in (('rxy', rest[:, :2]), ('rz', np.stack([rest[:, 2], np.zeros(len(rest))], 1))):
        l = o.data.uv_layers.get(n) or o.data.uv_layers.new(name=n); l.data.foreach_set('uv', c[li].astype('f').ravel())
def carried(m):
    li = np.empty(len(m.loops), 'i'); m.loops.foreach_get('vertex_index', li); r = np.zeros((len(m.vertices), 3)); a = loop_uv(m, 'rxy'); b = loop_uv(m, 'rz'); r[li, 0] = a[:, 0]; r[li, 1] = a[:, 1]; r[li, 2] = b[:, 0]; return r
def reduce(o, target):
    """Упрощённая копия: возвращает (вершины, треугольники, исходные координаты)."""
    n = sum(len(p.vertices) - 2 for p in o.data.polygons); c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c)
    q = c.modifiers.new('t', 'TRIANGULATE')
    if n > target: q = c.modifiers.new('d', 'DECIMATE'); q.ratio = target / n; q.use_collapse_triangulate = True
    m = evaluated(c); v, li, st, ct = mesh_arrays(m); r = carried(m); f = np.array(faces_of(li, st, ct), 'i'); bpy.data.meshes.remove(m); drop(c); return v.astype(float), f, r

def lower(b, top, hem, sub=0):
    """Выкройка низа: от пояса (доля роста) до высоты hem, м."""
    H = b.H; cuts = [((0, 0, top * H), (0, 0, 1), lambda c, a: abs(a) < 0.5)] + ([((0, 0, hem), (0, 0, 1), lambda c, a: abs(a) < 0.5)] if hem > 0.02 else [])
    return region(b, cuts, lambda c, a: abs(a) < 0.35 and c.z < top * H and c.z > hem, sub)
def ground(o, v, z): return v
def leg_axis(b, z, S):
    """Центр ноги на высоте z."""
    sg = 1 if S == 'L' else -1; h, k, f = (b.j[n + S] for n in ('leg', 'shin', 'foot')); zz = np.array([0.0, f[2], k[2], h[2], b.H]); xs = np.array([f[0], f[0], k[0], h[0] * 0.98, h[0] * 0.9]); ys = np.array([f[1], f[1], k[1], h[1], h[1]]); return np.interp(z, zz, xs), np.interp(z, zz, ys)
def solid_hem(v, L, depth, inward):
    return v
