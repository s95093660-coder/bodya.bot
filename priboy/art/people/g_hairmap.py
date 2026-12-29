"""Карта волос 256×512: шесть столбцов прядей. Книзу пряди сужаются и редеют, последний столбец — косичка."""
import kit
from fin import *
t0 = time.time(); w, h = 512, 1024; al = np.zeros((h, w), 'f'); lm = np.zeros((h, w), 'f'); rg = np.random.default_rng(4); yy = np.arange(h) / h; ramp = {0: (1.1, 1.2), 1: (0.86, 1.03), 2: (0.74, 1.02), 3: (0.58, 1.0), 4: (0.42, 0.98)}
for c in range(6):
    x0, x1 = c * w / 6 + 5, (c + 1) * w / 6 - 5; cw = x1 - x0; n = 150 if c < 5 else 0
    for i in range(n):
        s0 = rg.random() if i > 40 else (i + 0.5) / 41; wd = rg.uniform(1.0, 2.6); end = rg.uniform(*ramp[min(c, 4)]); dr = rg.normal() * 0.035; wv = rg.uniform(0.0, 0.014); f_ = rg.uniform(3, 8); xc = x0 + cw * np.clip(0.5 + (s0 - 0.5) * (1 - 0.34 * yy ** 1.6 * (c / 4)) + dr * yy ** 2 + wv * np.sin(yy * f_ + i), 0.02, 0.98); b = rg.uniform(0.50, 1.0) if i > 40 else rg.uniform(0.40, 0.7); ww = wd * np.clip((end - yy) / 0.20, 0, 1) ** 0.6
        for y in range(int(min(end, 1) * h)):
            a, e = xc[y] - ww[y], xc[y] + ww[y]; i0, i1 = max(int(a), int(x0) - 2), min(int(e) + 2, int(x1) + 3)
            if i1 <= i0: continue
            xs = np.arange(i0, i1); cov = np.clip(np.minimum(xs + 1, e) - np.maximum(xs, a), 0, 1); sh = b * (1 - 0.30 * ((xs + 0.5 - xc[y]) / max(ww[y], 0.6)) ** 2); lm[y, i0:i1] = lm[y, i0:i1] * (1 - cov) + sh * cov; al[y, i0:i1] = np.maximum(al[y, i0:i1], cov)
    if c == 5:
        X = (np.arange(w)[None, :] - (x0 + x1) / 2) / (cw / 2); Y = yy[:, None] * 26; ph_ = (Y + np.abs(X) * 0.9) % 1.0; m = np.abs(X) < 1.1; lm = np.where(m, 0.30 + 0.62 * np.sin(np.clip(ph_, 0, 1) * np.pi) ** 0.7 * (0.85 + 0.15 * np.sin(X * 34 + Y * 3)), lm); al = np.where(m, 1.0, al)
al = np.asarray(Image.fromarray(al).resize((256, 512), Image.LANCZOS)); lm = np.asarray(Image.fromarray(lm).resize((256, 512), Image.LANCZOS)); ok = al > 0.25; lm = fill(lm[..., None], ok)[..., 0]; lo, hi = np.percentile(lm[ok], [3, 97]); lm = np.clip((lm - lo) / (hi - lo), 0, 1); np.savez(WORK + '/hairmap.npz', rgba=np.dstack([lm, np.zeros_like(lm), lm ** 3 * 0.06, 0.5 + 0.5 * np.clip(al, 0, 1)]).astype('f4')); log('карта волос готова', round(time.time() - t0, 1), 'с')
