"""Просмотр собранных вещей: view.py <куда.png> <имя[:m|f][:уровень]> …"""
import kit; kit.clear()
from sew import *
out, names = sys.argv[1], sys.argv[2:]; cols = [(0.30, 0.36, 0.44), (0.62, 0.28, 0.2), (0.7, 0.68, 0.62), (0.2, 0.32, 0.28), (0.55, 0.42, 0.25), (0.25, 0.25, 0.3)]
back = os.environ.get('BACK'); n = len(names); step = 0.95
for i, q in enumerate(names):
    p = q.split(':'); sx = p[1] if len(p) > 1 else 'm'; lv = p[2] if len(p) > 2 else '0'; bd = M if sx == 'm' else W; dx = (i - (n - 1) / 2) * step; y = new_mesh('b', bd.v + [dx, 0, 0], FACES); paint(y, flat('skin', (0.55, 0.33, 0.24), 0.5))
    for k, nm in enumerate(p[0].split('+')): d = np.load(WORK + f'/c_{nm}.npz'); x = new_mesh('c', d[('v' if sx == 'm' else 'f') + lv] + [dx, 0, 0], d['idx' + lv]); paint(x, flat(f'cloth{(i + k) % 6}', cols[(i + k) % 6], 0.85))
z = float(os.environ.get('Z', 0.95)); w = int(os.environ.get('PX', 330)); d = float(os.environ.get('D', 3.4)); shoot(out, (0, 0, z), (200 if back else 18), d * max(1, n * 0.62), 0.15, 60, (w * n, int(w * 1.75) if z < 1.1 else w), 6)
