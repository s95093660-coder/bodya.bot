"""Этап Д. Открытые части тела: голова с шеей, руки, голени, глаза. Лицо рисуется по геометрии, а не по фотографии."""
import kit; kit.clear()
from fin import *
t0 = time.time(); H = M.H; fs = D['fset']; HEAD = (512, 512)
aw = M.w[:, [BI[n] for n in ('armL', 'foreL', 'handL', 'fingL', 'tipL', 'thumbL', 'armR', 'foreR', 'handR', 'fingR', 'tipR', 'thumbR')]].sum(1)
YC = 0.0; Z0, Z1 = 1.405, 1.802
def head_uv(p):
    """Цилиндр с увеличенным лицом. p — мужские координаты, поэтому развёртка общая."""
    a = np.arctan2(p[:, 0], -(p[:, 1] - 0.012)); q = np.abs(a); g_ = np.where(q < 1.25, 0.66 * q / 1.25, 0.66 + 0.34 * (q - 1.25) / (np.pi - 1.25)); z = p[:, 2]; v = np.interp(z, [Z0, 1.545, 1.735, Z1], [0.0, 0.17, 0.86, 1.0]); return np.stack([0.5 + 0.5 * np.sign(a) * g_ * 0.985, v], 1)
def hpx(p): uv = head_uv(p); return np.stack([uv[:, 0] * 512, (1 - uv[:, 1]) * 512], 1)
HL_A = [0, 0.30, 0.46, 0.62, 0.78, 0.90, 1.02, 1.08, 1.13, 1.18, 1.42, 1.50, 1.58, 1.75, 1.88, 2.0, 2.2, 2.5, np.pi]
HL_Z = [1.748, 1.750, 1.757, 1.753, 1.738, 1.722, 1.706, 1.690, 1.655, 1.638, 1.638, 1.660, 1.694, 1.694, 1.668, 1.640, 1.606, 1.590, 1.586]
def side_ang(p): """Угол вокруг головы: 0 — лоб, π/2 — ухо, π — затылок."""; return np.arctan2(np.abs(p[..., 0]), -(p[..., 1] + 0.045))
def hairline(p, fem=False): """Высота линии роста волос; у женщин без бакенбард."""; a = side_ang(p); z = np.interp(a, HL_A, HL_Z); return np.where((a > 1.04) & (a < 1.52), np.maximum(z, 1.672), z) if fem else z
def part(sel): """Номера граней по условию на центр грани."""; return [i for i, f in enumerate(FACES) if sel(M.v[list(f)].mean(0), aw[list(f)].mean(), int(fs[i]))]
HP = np.array([0, -0.02, 0.795 * H]); HN = np.array([0, -0.55, 1.0]) / math.hypot(0.55, 1)
MZ = float(D['eye_m'][2]) - 0.0765  # линия рта
_tr = bvhtree.BVHTree.FromPolygons([tuple(p) for p in M.v], FACES)
def _side_seen(c):
    q = np.array([np.sign(c[0]) * 0.9, -0.43, 0]); h = _tr.ray_cast(Vector(c + q * 0.3), Vector(-q))[0]; return h is not None and 0.3 - np.linalg.norm(np.array(h) - (c + q * 0.3)) < 0.0015
def inner(c, s):
    """Изнанка глазниц и полость рта: снаружи не видна, а развёртку портит."""
    E, R = D['eye_m'], float(D['eyeR_m']); d = np.linalg.norm(np.abs(c) * [1, 0, 1] + [0, c[1], 0] - E)
    if d < R + 0.0004: return True
    if d < R * 1.7 and c[1] > E[1] + 0.001:  # за веком: снаружи не видно ни спереди, ни сбоку
        for q in ((0, -1.0, 0), (np.sign(c[0]) * 0.7, -0.7, 0)): q = np.array(q); q = q / np.linalg.norm(q); h = _tr.ray_cast(Vector(c + q * 0.3), Vector(-q))[0]; seen = h is not None and 0.3 - np.linalg.norm(np.array(h) - (c + q * 0.3)) < 0.0015; 
        return not seen and not _side_seen(c)
    if abs(c[0]) < 0.045 and -0.128 < c[1] < 0.062 and 1.578 < c[2] < 1.668:  # полость рта: снаружи её заслоняет щека или шея
        q = np.array([c[0], c[1] + 0.02, 0]); q = q / max(np.linalg.norm(q), 1e-6); h = _tr.ray_cast(Vector(c + q * 0.4), Vector(-q))[0]
        if h is not None and 0.4 - np.linalg.norm(np.array(h) - (c + q * 0.4)) > 0.006: return True
    if s in (7, 8) and abs(c[0]) < 0.045: h = _tr.ray_cast(Vector((c[0], -1, c[2])), Vector((0, 1, 0)))[0]; return h is not None and c[1] - h[1] > 0.0035
    return False
P_HEAD = part(lambda c, a, s: a < 0.42 and c[2] > 0.74 * H and (c - HP) @ HN > 0 and not inner(c, s))
P_ARM = part(lambda c, a, s: a > 0.5); _at = np.zeros(len(M.v))
for S in 'LR': m_ = (M.v[:, 0] > 0) == (S == 'L'); q_ = arm_param(M, M.v[m_], S); _at[m_] = q_[0] - q_[3]
P_HAND = [i for i in P_ARM if _at[list(FACES[i])].mean() > -0.050]; P_LEG = part(lambda c, a, s: a < 0.3 and 0.045 < c[2] < 0.56 * H)
def sub_object(name, V, fids, extra):
    """Кусок тела; extra — признаки вершин, едут слоями развёртки парами."""
    ids = sorted({i for k in fids for i in FACES[k]}); mp = {i: j for j, i in enumerate(ids)}; F = [tuple(mp[i] for i in FACES[k]) for k in fids]; o = new_mesh(name, V[ids], F); li = np.empty(len(o.data.loops), 'i'); o.data.loops.foreach_get('vertex_index', li); ex = np.hstack([M.v[ids], np.zeros((len(ids), 1)), extra[ids]]); K = ex.shape[1]
    for k in range(0, K, 2): c = ex[:, k:k + 2]; c = np.hstack([c, np.zeros((len(c), 1))])[:, :2]; l = o.data.uv_layers.new(name=f'e{k}'); l.data.foreach_set('uv', c[li].astype('f').ravel())
    return o, np.array(ids), K
def pull(m, K):
    li = np.empty(len(m.loops), 'i'); m.loops.foreach_get('vertex_index', li); r = np.zeros((len(m.vertices), K + K % 2))
    for k in range(0, K, 2): r[li, k:k + 2] = loop_uv(m, f'e{k}')
    return r[:, :K]
def reduce2(o, K, target, keep=None):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons); c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.modifiers.new('t', 'TRIANGULATE')
    if n > target:
        q = c.modifiers.new('d', 'DECIMATE'); q.ratio = target / n; q.use_collapse_triangulate = True
        if keep is not None:
            g_ = c.vertex_groups.new(name='k')
            for i, w in enumerate(keep): g_.add([i], float(w), 'REPLACE')
            q.vertex_group = 'k'; q.invert_vertex_group = True; q.vertex_group_factor = 1.0
    m = evaluated(c); v, li, st, ct = mesh_arrays(m); r = pull(m, K); f = np.array(faces_of(li, st, ct), 'i'); bpy.data.meshes.remove(m); drop(c); return v.astype(float), f, r
# признаки вершин: затенение, зона головы (волосы), зона бороды, губы, веки
vert_sets = [set() for _ in range(len(M.v))]
for f, s in zip(FACES, fs):
    for i in f: vert_sets[i].add(int(s))
in_set = lambda *q: np.array([bool(x & set(q)) for x in vert_sets], float)
trees = {k: bvhtree.BVHTree.FromPolygons([tuple(p) for p in b.v], FACES) for k, b in (('m', M), ('f', W))}
no_ = {}; AO = {}
for k, b in (('m', M), ('f', W)):
    x = new_mesh('n', b.v, FACES); no_[k] = normals(x); drop(x); a = np.ones(len(b.v)); vis = np.where((M.v[:, 2] > 1.38) | (aw > 0.4) | (M.v[:, 2] < 1.02))[0]; hid = (M.v[:, 2] < 1.40) & (aw < 0.3) & (M.v[:, 2] > 0.95); a[vis] = ao(b.v[vis], no_[k][vis], [trees[k]], 40, 0.12); AO[k] = a
v = M.v; hair_z = hairline(v); is_head = (v[:, 2] > 1.45) & (aw < 0.4)
ears = in_set(4, 5); scalp = np.where(is_head & (ears < 0.5), smoothstep(-0.017, -0.009, v[:, 2] - hair_z), 0); mouth_z = v[in_set(7, 8) > 0][:, 2].mean(); nose_z = 1.588; front = smoothstep(1.62, 1.35, np.arctan2(np.abs(v[:, 0]), -(v[:, 1] - 0.012))); log('рот z', mouth_z.round(3), 'глаз', D['eye_m'], 'r', D['eyeR_m'])
fa = np.arctan2(np.abs(v[:, 0]), -(v[:, 1] - 0.012)); jaw_top = np.interp(fa, [0, 0.16, 0.24, 0.32, 0.48, 0.75, 0.95, 1.12, 1.30], [1.637, 1.637, 1.632, 1.616, 1.603, 1.602, 1.622, 1.652, 1.664]); jaw = is_head * front * smoothstep(0.004, -0.004, v[:, 2] - jaw_top) * smoothstep(1.548, 1.562, v[:, 2] + 0.10 * np.maximum(-(v[:, 1] + 0.085), 0) - 0.30 * np.maximum(v[:, 1] + 0.085, 0)); lips = in_set(7, 8) * smoothstep(0.034, 0.028, np.abs(v[:, 0])) * smoothstep(0.018, 0.012, np.abs(v[:, 2] - MZ)); beard = jaw * (1 - lips) * smoothstep(-0.040, -0.054, v[:, 1])
X = np.stack([AO['m'], AO['f'], scalp, beard, lips, W.v[:, 0], W.v[:, 1], W.v[:, 2]], 1)
cav = np.zeros(len(M.v)); cn = np.zeros(len(M.v))
for f, q in zip(FACES, fs):
    c = M.v[list(f)].mean(0)
    if is_head[f[0]] and c[2] > 1.5: i_ = inner(c, int(q)); cav[list(f)] += i_; cn[list(f)] += 1
np.savez(WORK + '/zones.npz', cavity=cav / np.maximum(cn, 1), ears=in_set(4, 5), ao_m=AO['m'], ao_f=AO['f'], scalp=scalp, beard=beard, lips=lips, hair_z=hair_z, n_m=no_['m'], n_f=no_['f'])
res = {}
def curl(P, w, k):
    """Пальцы расслаблены: сгиб в первом и втором суставе, большой палец чуть прижат."""
    P = P.copy(); b = M if k == 'm' else W
    for S, sg in (('L', 1), ('R', -1)):
        h, sp = (x / np.linalg.norm(x) for x in R[f'hand{S}_{k}'].astype(float)); n = np.cross(h, sp); n = -n if n[0] * sg > 0 else n; ax = np.cross(h, n); ax /= np.linalg.norm(ax); rot = lambda a, c: (lambda m: (lambda q: (q - c) @ m.T + c))(np.array(Matrix.Rotation(a, 3, Vector(ax)))); f = rot(0.34, b.j['fing' + S]); t = rot(0.52, b.j['tip' + S]); th = rot(0.16, b.j['thumb' + S]); a1, a2, a3 = (w[:, BI[q + S]][:, None] for q in ('fing', 'tip', 'thumb')); r = 1 - a1 - a2 - a3; P = P * r + f(P) * a1 + f(t(P)) * a2 + th(P) * a3
    return P
def emit(tag, q, A, T, uvpx, fem_from=9):
    """A: муж. координаты(3), 0, X…, затем положение."""
    r = A[:, :3]; e = A[:, 4:12]; vm_ = A[:, 12:15]; vf_ = e[:, 5:8]; w = SM.weights(r)
    if tag in ('arm', 'hand'): vm_, vf_ = curl(vm_, w, 'm'), curl(vf_, w, 'f')
    nm = vnormals(vm_, T); nf = vnormals(vf_, T); w17 = w.copy()
    for S in 'LR':
        for z in ('fing', 'tip', 'thumb'): w17[:, BI['hand' + S]] += w17[:, BI[z + S]]
    src, uv, idx = welded(A, T, None, uvpx); res.update({f'{tag}_v{q}': vm_[src], f'{tag}_f{q}': vf_[src], f'{tag}_n{q}': nm[src], f'{tag}_nf{q}': nf[src], f'{tag}_w{q}': w17[src][:, :17], f'{tag}_wf{q}': w[src], f'{tag}_uv{q}': uv, f'{tag}_x{q}': e[src][:, :5], f'{tag}_idx{q}': idx, f'{tag}_r{q}': r[src]}); log(tag, 'уровень', q, 'треугольников', len(T), 'вершин', len(src))
for tag, fids, tg in (('head', P_HEAD, (3000, 1000, 260)), ('arm', P_ARM, (2600, 760, 200)), ('hand', P_HAND, (1900, 420, 90)), ('leg', P_LEG, (1000, 420, 130))):
    o, ids, K = sub_object(tag, M.v, fids, X)
    if tag == 'head': face = smoothstep(1.35, 0.9, np.arctan2(np.abs(v[ids, 0]), -(v[ids, 1] - 0.012))) * smoothstep(1.50, 1.53, v[ids, 2]) * smoothstep(1.70, 1.66, v[ids, 2]); eyem = np.exp(-(np.linalg.norm(np.abs(v[ids]) * [1, 0, 1] - np.array([D['eye_m'][0], 0, D['eye_m'][2]]), axis=1) / 0.022) ** 2) * face; keep = np.clip(0.10 + 0.45 * face + 0.55 * eyem + 0.35 * lips[ids] * face, 0, 1)
    elif tag in ('arm', 'hand'): keep = np.clip(0.25 + 0.75 * M.w[ids][:, [BI['fingL'], BI['tipL'], BI['thumbL'], BI['fingR'], BI['tipR'], BI['thumbR']]].sum(1), 0, 1)
    else: keep = None
    for q in range(3):
        vv, f, r = reduce2(o, K, tg[q], keep if q == 0 or tag == 'head' else None); A = np.hstack([r, vv]); T = f
        if tag == 'head':
            A, T, _ = cut(A, T, A[:, 0], (A[T][:, :, 1] > 0.0).all(1)); uv = hpx(A[T].reshape(-1, A.shape[1])[:, :3]).reshape(-1, 3, 2); side = np.sign(A[T][:, :, 0].mean(1)); bk = A[T][:, :, 1].min(1) > 0.0; u = uv[:, :, 0]; bad = bk[:, None] & (np.abs(A[T][:, :, 0]) < 2e-4); u[bad] = np.where(np.repeat(side[:, None], 3, 1)[bad] > 0, 512 * 0.9925, 512 * 0.0075); uv[:, :, 0] = u
        else: p = A[T].reshape(-1, A.shape[1])[:, :3]; uv = np.stack([(p[:, 0] * 900 + p[:, 1] * 500) % 1 * 0 + 128 + 100 * np.sin(p[:, 1] * 9), 128 + 100 * np.sin(p[:, 2] * 7 + p[:, 0] * 5)], 1).reshape(-1, 3, 2)
        emit(tag, q, A, T, uv)
    drop(o)
np.savez_compressed(WORK + '/body.npz', **res); log('части тела за', round(time.time() - t0, 1), 'с')
