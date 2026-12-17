# Звук «Самой коварной лужи»: дорожка голоса (рассказчик + звук мема с «пи-и» на мате) и дорожка шумов.
# python3 sfx60.py NARRATOR.mp3 MEME.mp4 VOICE.wav SFX.wav
import sys, subprocess, numpy as np, wave
SR = 48000; D = 54.1; N = int(SR * D); rng = np.random.default_rng(7)
L = np.zeros(N); R = np.zeros(N)
def lp(x, a):  # однополюсный фильтр нижних частот, a∈(0,1) — чем меньше, тем глуше
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def lpf(x, fc): return lp(x, 1 - np.exp(-2 * np.pi * fc / SR))
def hpf(x, fc): return x - lpf(x, fc)
def env(n, a, r):  # атака/спад в секундах
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))
def put(t, x, g=1.0, pan=0.0):
    i = int(t * SR); x = x[:max(0, N - i)]; L[i:i + len(x)] += x * g * (1 - pan) ** 0.5 / 1.41 * 1.41 ** 0.5; R[i:i + len(x)] += x * g * (1 + pan) ** 0.5 / 1.41 * 1.41 ** 0.5
def noise(d): return rng.standard_normal(int(d * SR))
def tone(f0, f1, d, k=1.0):
    t = np.arange(int(d * SR)) / SR; f = f0 + (f1 - f0) * (t / d) ** k; return np.sin(2 * np.pi * np.cumsum(f) / SR)
import json
TLJ = json.load(open('timeline.json')); MEME = TLJ['meme']
def save(path, L2, R2, norm=0.9):
    m = np.stack([L2, R2], 1); m = m / max(1e-6, np.abs(m).max()) * norm
    with wave.open(path, 'wb') as w2: w2.setnchannels(2); w2.setsampwidth(2); w2.setframerate(SR); w2.writeframes((m * 32767).astype('<i2').tobytes())
def load(p): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vn', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
def crack(d=0.06, f=3000): x = hpf(noise(d), f) * env(int(d * SR), 0.0005, d / 4); return x + 0.4 * tone(f * 0.9, f * 0.5, d) * env(int(d * SR), 0.0005, d / 5)
def splash(d, fc=1600, a=0.004, r=0.15): return lpf(noise(d), fc) * env(int(d * SR), a, r)
def rustle(d): return hpf(lpf(noise(d), 5000), 1200) * (0.5 + 0.5 * np.abs(np.sin(np.arange(int(d * SR)) / SR * 2 * np.pi * 6)))
# ===== дорожка голоса =====
nar = load(sys.argv[1]); meme = load(sys.argv[2])
for a, b, c in [(l['a'], l['b'], l['c']) for l in TLJ['lines']]:
    x = nar[int(a * SR):int(b * SR)].copy(); f = int(0.015 * SR); x[:f] *= np.linspace(0, 1, f); x[-f * 3:] *= np.linspace(1, 0, f * 3); put(c, x, 1.0)
mx = meme[:int(8.1 * SR)].copy(); mx /= np.abs(mx).max(); g = np.ones(len(mx))
for a, b in [(5.2, 6.66), (6.68, 7.7)]:  # мат в меме — под «пи-и»
    i0, i1 = int(a * SR), int(b * SR); g[i0:i1] = 0.1; bp = 0.35 * tone(1000, 1000, b - a) * env(i1 - i0, 0.005, 9); bp[-200:] *= np.linspace(1, 0, 200); put(MEME + a, bp, 0.55)
f = int(0.3 * SR); mx[-f:] *= np.linspace(1, 0, f); put(MEME, mx * g, 0.95)
VL, VR = L.copy(), R.copy(); save(sys.argv[3], VL, VR, 0.95)
L[:] = 0; R[:] = 0
# ===== дорожка шумов =====
t = np.arange(N) / SR; w = lpf(noise(D), 400) * (0.6 + 0.4 * np.sin(t * 0.7)) + lpf(noise(D), 120) * 0.8
muf = np.ones(N); muf[(t > 29.3) & (t < 30.4)] = 0.35; put(0, w * muf, 0.06)
for k in range(8):  # шаги по асфальту, затем по льду
    tt = 0.25 + k * 0.436; ice = tt > 1.7; put(tt, (hpf(noise(0.09), 2500 if ice else 900) * env(int(0.09 * SR), 0.003, 0.03)) * (0.7 if ice else 1), 0.22, 0.05)
    if ice: put(tt + 0.02, tone(1400, 900, 0.12) * env(int(0.12 * SR), 0.01, 0.04), 0.03)
put(9.2, rustle(1.2) * env(int(1.2 * SR), 0.1, 0.6), 0.05)
for tt in [11.1, 11.7]: put(tt, hpf(noise(0.18), 2000) * env(int(0.18 * SR), 0.02, 0.06), 0.1)
for tt in [5.0, 13.8]: put(tt, hpf(noise(0.25), 1500) * env(int(0.25 * SR), 0.02, 0.07) * (0.5 + 0.5 * tone(900, 650, 0.25)), 0.06)
# треск: «тик», медленное расползание, второй «тик»
put(18.08, crack(0.14, 2500), 0.8); put(18.14, crack(0.05, 4200), 0.35, 0.2)
for k in range(14): tt = 19.0 + k * 0.29 + rng.random() * 0.1; put(tt, crack(0.03 + rng.random() * 0.03, 2000 + rng.random() * 2500), 0.12 + 0.02 * k, rng.uniform(-0.5, 0.5))
put(19.0, (tone(180, 120, 4.0) * 0.5 + lpf(noise(4.0), 250)) * np.sin(np.linspace(0, np.pi, int(4.0 * SR))), 0.12)
put(23.8, crack(0.2, 1800) * 1.3, 0.9); put(23.85, tone(120, 60, 0.6) * env(int(0.6 * SR), 0.01, 0.25), 0.4)
# провал (поверх звука мема)
tt = 28.75
while tt < 29.18: k = (tt - 28.75) / 0.43; put(tt, crack(0.03 + rng.random() * 0.04, 1500 + rng.random() * 3500), 0.3 + 0.5 * k, rng.uniform(-0.6, 0.6)); tt += 0.06 * (1 - k) + 0.012
put(29.18, crack(0.3, 900) * 1.5 + lpf(noise(0.3), 800) * env(int(0.3 * SR), 0.002, 0.08), 0.8)
put(28.98, tone(2200, 500, 0.4, 0.7) * env(int(0.4 * SR), 0.01, 0.6) * 0.5, 0.3, 0.1)
put(29.24, splash(0.5, 1800, 0.003, 0.15) + tone(90, 40, 0.5) * env(int(0.5 * SR), 0.003, 0.2), 0.75)
put(29.3, lpf(noise(1.4), 700) * np.sin(np.linspace(0, np.pi, int(1.4 * SR))) ** 0.6, 0.55); put(29.3, tone(60, 35, 1.4) * env(int(1.4 * SR), 0.05, 0.7), 0.45)
for i in range(80): tt = 30.2 + rng.random() * 1.4; f = rng.uniform(900, 2600); put(tt, tone(f, f * 1.6, 0.04) * env(int(0.04 * SR), 0.001, 0.012), 0.09, rng.uniform(-0.8, 0.8))
for i in range(26): tt = 31.0 + rng.random() * 6.3; f = rng.uniform(250, 600); put(tt, tone(f, f * 2.2, 0.08, 0.6) * env(int(0.08 * SR), 0.005, 0.03), 0.13, rng.uniform(-0.4, 0.4))
put(36.4, tone(150, 420, 0.22, 0.5) * env(int(0.22 * SR), 0.01, 0.08), 0.5)
# медленно всплывает, тишина, капли
put(37.6, lpf(noise(1.5), 900) * np.sin(np.linspace(0, np.pi, int(1.5 * SR))), 0.25)
for i in range(30): tt = 38.6 + i * 0.37 + rng.random() * 0.2; f = rng.uniform(1200, 2400); put(tt, tone(f, f * 1.5, 0.035) * env(int(0.035 * SR), 0.001, 0.01), 0.05, rng.uniform(-0.3, 0.3))
put(41.0, (tone(520, 300, 0.25, 0.3) + 0.6 * tone(1040, 700, 0.25)) * env(int(0.25 * SR), 0.001, 0.07), 0.6); put(41.0, crack(0.05, 2000), 0.4)
for i, f in enumerate([2093, 2637, 3136, 2637, 3520]): put(41.1 + i * 0.12, tone(f, f, 0.3) * env(int(0.3 * SR), 0.002, 0.1), 0.07, (-1) ** i * 0.5)
put(42.45, tone(320, 120, 0.2) * env(int(0.2 * SR), 0.003, 0.06) + lpf(noise(0.2), 1500) * env(int(0.2 * SR), 0.002, 0.05), 0.4, 0.25)
# бредёт к краю и вылезает
for k in range(5): put(42.65 + k * 0.22, splash(0.3, 1200, 0.03, 0.09), 0.25, 0.2)
put(43.6, splash(0.8, 1400, 0.05, 0.25), 0.35, 0.3); for_k = [put(44.0 + k * 0.08, tone(1800, 2600, 0.04) * env(int(0.04 * SR), 0.001, 0.012), 0.06, 0.3) for k in range(8)]
put(44.4, hpf(noise(0.08), 1800) * env(int(0.08 * SR), 0.003, 0.02), 0.15, 0.3)
put(45.0, hpf(lpf(noise(0.9), 2500), 300) * np.sin(np.linspace(0, np.pi, int(0.9 * SR))) ** 2, 0.18)  # «фу-ух»
put(45.4, rustle(1.3) * env(int(1.3 * SR), 0.05, 0.9), 0.12); [put(45.5 + rng.random() * 1.1, tone(1500, 2400, 0.03) * env(int(0.03 * SR), 0.001, 0.01), 0.05, rng.uniform(-0.6, 0.6)) for _ in range(20)]
# второй треск под ногой
put(46.95, crack(0.12, 2600), 0.7, 0.3)
for k in range(6): put(47.1 + k * 0.15, crack(0.03, 2200 + 300 * k), 0.15 + 0.04 * k, 0.3)
put(48.15, hpf(lpf(noise(0.35), 3000), 400) * np.sin(np.linspace(0, np.pi, int(0.35 * SR))), 0.2)  # прыжок
put(48.4, crack(0.2, 1200) + 0.0, 0.6, 0.35); put(48.42, splash(0.35, 1500, 0.003, 0.08), 0.35, 0.35)
put(48.6, lpf(noise(0.15), 1200) * env(int(0.15 * SR), 0.003, 0.05), 0.35, 0.3)  # приземление в снег
# уходит, хлюпая; лужа снова замерзает
for k in range(3): put(52.85 + k * 0.42, lpf(noise(0.14), 900) * env(int(0.14 * SR), 0.01, 0.05) + 0.3 * tone(240, 160, 0.14) * env(int(0.14 * SR), 0.01, 0.04), 0.25, 0.3)
for i in range(40): tt = 52.6 + i * 0.035 + rng.random() * 0.03; f = 2500 + i * 60 + rng.uniform(0, 600); put(tt, tone(f, f * 1.05, 0.2) * env(int(0.2 * SR), 0.002, 0.06), 0.02 + 0.001 * i, rng.uniform(-0.8, 0.8))
save(sys.argv[4], L, R, 0.9); print('ok', D)
