# Музыка и шумы «Девять из десяти». python3 sfx.py <dir с tosha/gosha.mp3> <out_music.wav> <out_sfx.wav>
import numpy as np, wave, sys, subprocess
SR = 48000; DUR = 66.6
rng = np.random.default_rng(7)
N = int(SR * DUR)
def T(s): return int(s * SR)
def add(buf, x, at, g=1.0, pan=0.0):
    i = T(at); j = min(len(buf), i + len(x)); x = x[:j - i] * g
    if buf.ndim == 2: buf[i:j, 0] += x * (1 - max(0, pan)); buf[i:j, 1] += x * (1 + min(0, pan))
    else: buf[i:j] += x
def env_ad(n, a, d): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def lp(x, fc):  # однополюсный ФНЧ
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
def bp_noise(n, lo, hi):
    X = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; y = np.fft.irfft(X, n); return y / (np.abs(y).max() + 1e-9)
def save(path, buf):
    buf = np.clip(buf, -0.99, 0.99)
    with wave.open(path, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((buf * 32767).astype('<i2').tobytes())

# ---------------- МУЗЫКА ----------------
def piano(f, dur, vel=1.0):
    n = T(dur); t = np.arange(n) / SR; y = np.zeros(n)
    for h in range(1, 9):
        fh = f * h * np.sqrt(1 + 0.0004 * h * h)
        if fh > SR / 2.2: break
        y += np.sin(2 * np.pi * fh * t + h) * (1 / h ** 1.3) * np.exp(-t * (0.9 + h * 0.55) * (f / 300) ** 0.4)
    y += bp_noise(n, 1500, 6000) * np.exp(-t * 60) * 0.05
    return y * vel * np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.08 + 0.0)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
mus = np.zeros((N, 2))
# A: тихий минорный остинато 0–17.25 (стоп на «91»)
beat = 60 / 96 / 2
pat = [57, 64, 60, 64, 57, 64, 60, 64, 53, 60, 57, 60, 55, 62, 59, 62]
bass = [45, 45, 41, 43]
t = 0.0; k = 0
while t < 17.2:
    m = pat[k % 16]; add(mus, piano(hz(m + 12), 0.9, 0.16), t, 1, 0.2 * np.sin(k))
    if k % 4 == 0: add(mus, piano(hz(bass[(k // 4) % 4]), 2.2, 0.22), t, 1, -0.2)
    t += beat; k += 1
# стоп-кадр: резкий обрыв к 17.25
cut = T(17.25); mus[cut:cut + T(0.06)] *= np.linspace(1, 0, T(0.06))[:, None]; mus[cut + T(0.06):T(18.5)] = 0
# B: низкая нота-пэд на молчании профессора и на его речи 29.6–48
def pad(f, dur):
    n = T(dur); t = np.arange(n) / SR; y = sum(np.sin(2 * np.pi * f * d * t) for d in (1, 1.003, 0.997, 2.001)) / 4
    return y * np.minimum(1, t / 1.5) * np.minimum(1, (dur - t) / 1.5)
add(mus, pad(hz(45), 18.4), 29.6, 0.11)
add(mus, piano(hz(33), 4, 0.35), 29.62); add(mus, piano(hz(45), 4, 0.25), 29.62)
add(mus, piano(hz(40), 4, 0.25), 43.45)
# C: мажорная тема 51–58.6, финальный аккорд
mel = [(0, 72, 1), (1, 76, 1), (2, 79, 1), (3, 77, 1), (4, 76, 2), (6, 74, 1), (7, 72, 1), (8, 71, 2), (10, 72, 2), (12, 74, 1), (13, 76, 1), (14, 77, 1), (15, 79, 3)]
q = 60 / 110 / 2 * 1.0
for st, m, d in mel: add(mus, piano(hz(m), d * q * 2 + 0.6, 0.2), 51.0 + st * q, 1, 0.15)
for i, c in enumerate([[48, 55, 64], [45, 52, 60], [41, 48, 57], [43, 50, 59]]):
    for m in c: add(mus, piano(hz(m), 2.4, 0.13), 51.0 + i * 4 * q, 1, -0.15)
for m in (48, 55, 60, 64, 67): add(mus, piano(hz(m), 3.2, 0.18), 58.55)
# D: «вау-вау-вау-ваааа» тромбон 65.15
def bone(f0, f1, dur, wob=0):
    n = T(dur); t = np.arange(n) / SR; f = np.linspace(f0, f1, n) * (1 + wob * 0.03 * np.sin(2 * np.pi * 6 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(np.sin(h * ph) / h ** 0.9 for h in range(1, 12))
    wah = 0.5 + 0.5 * np.minimum(1, t / 0.08); return lp(y * wah, 1800) * np.minimum(1, (dur - t) / 0.05) * 0.18
for i, (a, b, d) in enumerate([(hz(55), hz(54.5), 0.28), (hz(54), hz(53.5), 0.28), (hz(53), hz(52.5), 0.3), (hz(52), hz(50.5), 0.85)]):
    add(mus, bone(a, b, d, wob=1 if i == 3 else 0), 65.15 + i * 0.3)

# ---------------- ШУМЫ ----------------
sfx = np.zeros((N, 2))
def chalk_scr(dur, g=0.5):
    n = T(dur); t = np.arange(n) / SR; y = bp_noise(n, 2500, 9000)
    strokes = 0.35 + 0.65 * np.abs(np.sin(2 * np.pi * (5 + rng.random() * 4) * t + rng.random() * 3)) ** 2
    squeak = np.sin(2 * np.pi * (1800 + 300 * np.sin(2 * np.pi * 3 * t)) * t) * 0.15 * (rng.random() > 0.5)
    return (y + squeak) * strokes * g * np.minimum(1, t / 0.01) * np.minimum(1, (dur - t) / 0.02)
def tap(g=0.6, f=1800):
    n = T(0.08); t = np.arange(n) / SR; return (bp_noise(n, f * 0.6, f * 2.5) * 0.8 + np.sin(2 * np.pi * 900 * t) * 0.4) * np.exp(-t * 70) * g
def thud(g=0.6, f=140):
    n = T(0.22); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t * (1 - t)) + bp_noise(n, 80, 600) * 0.6) * np.exp(-t * 22) * g
def step(g=0.5):
    n = T(0.15); t = np.arange(n) / SR; return (bp_noise(n, 150, 2200) * np.exp(-t * 35) + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 30) * 0.6) * g
def chime(f, g=0.25):
    n = T(1.4); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 4) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 8)) * np.exp(-t * 2.6) * g
def tick(g=0.18):
    n = T(0.03); t = np.arange(n) / SR; return bp_noise(n, 2000, 7000) * np.exp(-t * 300) * g
# мел
add(sfx, chalk_scr(1.75, 0.42), 0.25, 1, -0.3); add(sfx, tap(0.7), 2.0, 1, -0.3)
add(sfx, chalk_scr(0.75, 0.38), 6.35, 1, -0.3)
for a, b in [(8.6, 9.5), (10.25, 11.35)] + [(11.95 + k * 0.43, 12.31 + k * 0.43) for k in range(7)]:
    add(sfx, chalk_scr(b - a, 0.4), a, 1, -0.3)
    for k in range(3): add(sfx, tap(0.25), a + (b - a) * (k + 0.5) / 3, 1, -0.3)
add(sfx, chalk_scr(0.7, 0.45), 15.35); add(sfx, chalk_scr(0.5, 0.55), 16.75); add(sfx, tap(1.0, 1400), 17.27)
for k in range(10): add(sfx, tap(0.08, 4000) * rng.random(), 17.3 + k * 0.03)  # крошки
# шаги
for k, tt in enumerate([4.82, 5.08, 5.34, 5.6]): add(sfx, step(0.55), tt, 1, -0.1 + k * 0.05)
# гул класса
mur = bp_noise(T(16), 200, 1800) * 0.025; mur *= np.minimum(1, np.arange(len(mur)) / SR / 1.0) * np.minimum(1, (len(mur) / SR - np.arange(len(mur)) / SR) / 0.3)
add(sfx, mur, 2.4)
# смех толпы — из смеха Тоши и Гоши, много копий с разной высотой и задержкой
def load(path, a, b, pitch):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', f'atrim={a}:{b},asetpts=PTS-STARTPTS,asetrate={int(44100 * pitch)},aresample={SR}', '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<i2').astype(float) / 32768; return x / (np.abs(x).max() + 1e-9)
d = sys.argv[1]; srcs = [(f'{d}/tosha.mp3', 7.15, 9.5), (f'{d}/gosha.mp3', 2.95, 6.95)]
crowd = np.zeros((N, 2)); laugh_parts = []
for k in range(18):
    p, a, b = srcs[k % 2]; x = load(p, a, b, 0.82 + rng.random() * 0.55)
    laugh_parts.append(x)
for rep in range(6):
    for k, x in enumerate(laugh_parts):
        at = 18.8 + rep * 2.9 + rng.random() * 2.6 + (k % 6) * 0.08
        if at > 36.4: continue
        add(crowd, x, at, 0.13 * (0.6 + rng.random() * 0.6), rng.uniform(-0.8, 0.8))
tt = np.arange(N) / SR
g = np.clip((tt - 18.78) / 0.25, 0, 1) * np.clip((37.3 - tt) / 0.8, 0, 1)
g *= np.where((tt > 29.6) & (tt < 33.6), 0.45, 1.0)
crowd *= g[:, None]
mask = (tt > 29.62) & (tt < 33.6); seg_ = crowd[mask].copy(); crowd[mask] = np.stack([lp(seg_[:, 0], 700), lp(seg_[:, 1], 700)], 1) * 1.4
sfx += crowd
for k in range(14): add(sfx, thud(0.35 + rng.random() * 0.3, 120 + rng.random() * 60), 19.0 + rng.random() * 9.5, 1, rng.uniform(-0.7, 0.7))
add(sfx, thud(0.5), 22.3); add(sfx, thud(0.45), 24.9); add(sfx, thud(0.55), 28.3)
# поворот, тишина, часы
sq = np.sin(2 * np.pi * np.linspace(900, 1300, T(0.12)) * np.arange(T(0.12)) / SR) * np.hanning(T(0.12)) * 0.08; add(sfx, sq, 36.95)
for k in range(9): add(sfx, chime(hz(72 + [0, 2, 4, 5, 7, 9, 11, 12, 14][k]), 0.16), 39.25 + k * 0.27, 1, -0.4 + k * 0.1)
n = T(0.12); clap = bp_noise(n, 800, 5000) * np.exp(-np.arange(n) / SR * 45) * 0.8; add(sfx, clap, 42.72)
for k in range(int((51.0 - 48.2) / 1.0) + 1): add(sfx, tick(), 48.3 + k * 1.0)
for k in range(2): add(sfx, tick(), 63.0 + k * 1.0)
# свет строк ещё раз
for k in range(9): add(sfx, chime(hz(79 + [0, 2, 4, 5, 7, 9, 11, 12, 14][k]), 0.08), 51.4 + k * 0.12)
add(sfx, chime(hz(57), 0.3), 53.95)  # «91» вспыхивает
# нырок: вжух + 50 глухих ударов + катящаяся ручка
n = T(0.35); wh = bp_noise(n, 300, 3000) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.35; add(sfx, wh, 61.5)
for k in range(50): add(sfx, thud(0.12 + rng.random() * 0.1, 100 + rng.random() * 80), 61.62 + rng.random() * 0.22, 1, rng.uniform(-0.9, 0.9))
pen = np.zeros(T(0.8)); tp = np.arange(len(pen)) / SR
for k in range(14): pen[T(k * 0.05):T(k * 0.05) + T(0.02)] += bp_noise(T(0.02), 2500, 8000) * (1 - k / 14) * 0.15
add(sfx, pen, 61.95, 1, 0.5)
# Савва сползает: скрип
n = T(0.7); cr = np.sin(2 * np.pi * (300 + 80 * np.sin(np.linspace(0, 9, n))) * np.arange(n) / SR) * bp_noise(n, 200, 2000) * np.hanning(n) * 0.18; add(sfx, cr, 63.75)
# мел ломается
add(sfx, tap(0.9, 2600), 64.95); add(sfx, tap(0.4, 3500), 64.99)
save(sys.argv[2], mus); save(sys.argv[3], sfx); print('ok')
