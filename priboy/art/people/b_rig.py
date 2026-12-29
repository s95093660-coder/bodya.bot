"""Этап Б. Суставы и веса. Веса считает Blender по полной кисти, потом фаланги сводятся к трём костям на руку."""
from kit import *

clear(); D = np.load(WORK + '/base0.npz'); F = [tuple(int(i) for i in f if i >= 0) for f in D['faces4']]; fs = D['fset']; N = len(D['v_m'])
of = [set() for _ in range(N)]
for f, s in zip(F, fs):
    for i in f: of[i].add(int(s))
ring = lambda a, b: np.array([i for i in range(N) if of[i] & set(a) and of[i] & set(b)])
only = lambda a: np.array([i for i in range(N) if of[i] & set(a)])
# наборы граней левой стороны: пальцы от большого к мизинцу, по три фаланги
DIG = {'L': [(80, 81, 82), (76, 77, 78), (72, 73, 74), (68, 69, 70), (64, 65, 66)], 'R': [(84, 85, 86), (88, 89, 90), (92, 93, 94), (96, 97, 98), (100, 101, 102)]}
SETS = {'L': dict(up=21, fore=12, hand=9, leg=24, shin=15, foot=14), 'R': dict(up=20, fore=11, hand=10, leg=23, shin=16, foot=13)}
res = {}
for k in 'mf':
    v = D['v_' + k].astype(float); H = HEIGHT[k]; J = {}; cen = lambda ids: v[ids].mean(0)
    def slab(z, xmax=0.3, h=0.012): p = v[(abs(v[:, 2] - z) < h) & (abs(v[:, 0]) < xmax)]; return p
    for S, q in SETS.items():
        sg = 1 if S == 'L' else -1
        J['arm' + S] = cen(ring([1], [q['up']])) + np.array([0.006 * sg, 0.0, 0.014]); J['fore' + S] = cen(ring([q['up']], [q['fore']])); J['hand' + S] = cen(ring([q['fore']], [q['hand'], DIG[S][0][0]]))
        J['shin' + S] = cen(ring([q['leg']], [q['shin']])); J['foot' + S] = cen(ring([q['shin']], [q['foot']])) + np.array([0, 0.0, -0.012])
        z = 0.528 * H; J['leg' + S] = np.array([sg * 0.05 * H, J['shin' + S][1] * 0.35 - 0.004, z])
        for d, (a, b, c) in enumerate(DIG[S]):
            J[f'd{d}a{S}'] = cen(ring([q['hand']], [a])); J[f'd{d}b{S}'] = cen(ring([a], [b])); J[f'd{d}c{S}'] = cen(ring([b], [c])); tip = v[only([c])]; J[f'd{d}t{S}'] = tip[np.argmax(np.linalg.norm(tip - J['hand' + S], axis=1))]
    for n in [n for n in J if n.endswith('L')]: a, b = J[n], J[n[:-1] + 'R']; m = np.array([(a[0] - b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]); J[n] = m; J[n[:-1] + 'R'] = m * [-1, 1, 1]  # полная симметрия
    mid = lambda z: float((lambda p: (p[:, 1].min() + p[:, 1].max()) / 2)(slab(z, 0.16)))
    J['hips'] = np.array([0, mid(0.535 * H) + 0.004, 0.535 * H]); J['spine'] = np.array([0, mid(0.605 * H) + 0.012, 0.605 * H]); J['chest'] = np.array([0, mid(0.7 * H) + 0.02, 0.7 * H])
    J['neck'] = np.array([0, mid(0.845 * H) + 0.012, 0.832 * H]); J['head'] = np.array([0, J['neck'][1] - 0.014, 0.882 * H]); J['top'] = np.array([0, J['head'][1] - 0.01, H])
    log(k, {n: J[n].round(3).tolist() for n in ('hips', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'd2aL', 'd2tL', 'legL', 'shinL', 'footL')})
    # арматура только для расчёта весов
    ar = bpy.data.objects.new('rig', bpy.data.armatures.new('rig')); bpy.context.scene.collection.objects.link(ar); active(ar); bpy.ops.object.mode_set(mode='EDIT'); E = ar.data.edit_bones
    def bone(n, a, b): e = E.new(n); e.head = Vector(a); e.tail = Vector(b)
    bone('hips', J['hips'], J['spine']); bone('spine', J['spine'], J['chest']); bone('chest', J['chest'], J['neck']); bone('neck', J['neck'], J['head']); bone('head', J['head'], J['top'])
    for S in 'LR':
        bone('arm' + S, J['arm' + S], J['fore' + S]); bone('fore' + S, J['fore' + S], J['hand' + S]); bone('hand' + S, J['hand' + S], (J['d1a' + S] + J['d2a' + S] + J['d3a' + S]) / 3)
        bone('leg' + S, J['leg' + S], J['shin' + S]); bone('shin' + S, J['shin' + S], J['foot' + S]); toe = J['foot' + S] + np.array([0.02 * (1 if S == 'L' else -1), -0.17, -0.05]); bone('foot' + S, J['foot' + S], toe)
        for d in range(5): bone(f'd{d}a{S}', J[f'd{d}a{S}'], J[f'd{d}b{S}']); bone(f'd{d}b{S}', J[f'd{d}b{S}'], J[f'd{d}c{S}']); bone(f'd{d}c{S}', J[f'd{d}c{S}'], J[f'd{d}t{S}'])
    bpy.ops.object.mode_set(mode='OBJECT'); o = new_mesh('body', v, F)
    active(o); ar.select_set(True); bpy.context.view_layer.objects.active = ar; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    W = np.zeros((N, len(BONES)), 'f'); gn = {g.index: g.name for g in o.vertex_groups}
    def to(n):
        if n in BI: return BI[n]
        d, p, S = int(n[1]), n[2], n[3]; return BI['thumb' + S] if d == 0 else BI[('fing' if p == 'a' else 'tip') + S]
    for i, x in enumerate(o.data.vertices):
        for g in x.groups: W[i, to(gn[g.group])] += g.weight
    bad = np.where(W.sum(1) < 0.2)[0]; log('  без весов:', len(bad))
    if len(bad):
        ok = np.where(W.sum(1) >= 0.2)[0]; kd = kdtree.KDTree(len(ok)); [kd.insert(v[i], int(i)) for i in ok]; kd.balance()
        for i in bad: W[i] = W[kd.find(v[i])[1]]
    W /= W.sum(1, keepdims=True); res['j_' + k] = np.array([J[{'fingL': 'd2aL', 'tipL': 'd2bL', 'thumbL': 'd0aL', 'fingR': 'd2aR', 'tipR': 'd2bR', 'thumbR': 'd0aR'}.get(n, n)] for n in BONES], 'f'); res['w_' + k] = W
    # направление пальцев и ладони: нужны для положения кисти
    for S in 'LR': res[f'hand{S}_{k}'] = np.array([(J['d1a' + S] + J['d2a' + S] + J['d3a' + S]) / 3 - J['hand' + S], J['d1a' + S] - J['d4a' + S]], 'f')
    drop(o, ar)
np.savez(WORK + '/rig.npz', **res); log('готово')
