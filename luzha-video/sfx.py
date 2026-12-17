# Звук «Лужи»: ветер, скрип и треск льда, свист падения, всплеск (с замедлением), бульканье, плевок, «бонк», стук зубов, «плюх»
# + голоса друзей за кадром (ElevenLabs, Nikolay). python3 sfx.py VO.mp3 OUT.wav
import sys, subprocess, numpy as np, wave
SR = 48000; D = 13.5; N = int(SR * D); rng = np.random.default_rng(7)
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
# ветер и улица (глушится в замедлении)
w = lpf(noise(D), 400) * (0.6 + 0.4 * np.sin(np.arange(N) / SR * 0.7)) + lpf(noise(D), 120) * 0.8
muf = np.ones(N); t = np.arange(N) / SR; muf[(t > 6.35) & (t < 7.5)] = 0.35
put(0, w * muf, 0.05)
# скрип льда под весом
for tt in [1.1, 2.55, 3.4]: put(tt, hpf(noise(0.25), 1500) * env(int(0.25 * SR), 0.02, 0.07) * (0.5 + 0.5 * tone(900, 650, 0.25)), 0.08, 0.1)
# прыжок-«проверка» и первый «тик»
put(4.47, lpf(noise(0.2), 300) * env(int(0.2 * SR), 0.003, 0.05), 0.5)
def crack(d=0.06, f=3000): x = hpf(noise(d), f) * env(int(d * SR), 0.0005, d / 4); return x + 0.4 * tone(f * 0.9, f * 0.5, d) * env(int(d * SR), 0.0005, d / 5)
put(4.55, crack(0.12, 2500), 0.8, 0.0); put(4.6, crack(0.05, 4000), 0.4, 0.2)
# трещины расходятся: всё чаще и громче + низкий стон льда
tt = 5.45
while tt < 6.28: k = (tt - 5.45) / 0.83; put(tt, crack(0.03 + rng.random() * 0.05, 1500 + rng.random() * 3500), 0.25 + 0.6 * k, rng.uniform(-0.6, 0.6)); tt += 0.09 * (1 - k) + 0.012
put(5.45, tone(140, 70, 0.9) * env(int(0.9 * SR), 0.2, 0.5) * 0.6 + lpf(noise(0.9), 200) * env(int(0.9 * SR), 0.2, 0.5), 0.35)
# слом
put(6.29, crack(0.3, 900) * 1.5 + lpf(noise(0.3), 800) * env(int(0.3 * SR), 0.002, 0.08), 1.0)
# комичный свист падения
put(6.02, tone(2200, 500, 0.42, 0.7) * env(int(0.42 * SR), 0.01, 0.6) * 0.5, 0.35, 0.1)
# всплеск: удар, затяжной «гул» в замедлении, капель
put(6.34, lpf(noise(0.5), 1800) * env(int(0.5 * SR), 0.003, 0.15) * 1.4 + tone(90, 40, 0.5) * env(int(0.5 * SR), 0.003, 0.2), 1.0)
sw = lpf(noise(1.4), 700) * np.sin(np.linspace(0, np.pi, int(1.4 * SR))) ** 0.6; put(6.4, sw, 0.8)
put(6.4, tone(60, 35, 1.4) * env(int(1.4 * SR), 0.05, 0.7), 0.6)
for i in range(90):
    tt = 7.35 + rng.random() * 1.3 + (rng.random() ** 2) * 0.3; f = rng.uniform(900, 2600)
    put(tt, tone(f, f * 1.6, 0.04) * env(int(0.04 * SR), 0.001, 0.012), 0.12 * (1 - (tt - 7.35) / 1.8), rng.uniform(-0.8, 0.8))
# бульканье из-под воды и большой «бульк»
for i in range(14):
    tt = 7.8 + rng.random() * 1.3; f = rng.uniform(250, 600); put(tt, tone(f, f * 2.2, 0.08, 0.6) * env(int(0.08 * SR), 0.005, 0.03), 0.2, rng.uniform(-0.4, 0.4))
put(8.75, tone(150, 420, 0.22, 0.5) * env(int(0.22 * SR), 0.01, 0.08), 0.6)
# выныривает + плевок
put(9.25, lpf(noise(0.5), 1600) * env(int(0.5 * SR), 0.005, 0.12) * 1.1, 0.7)
put(9.6, hpf(lpf(noise(0.35), 3500), 400) * env(int(0.35 * SR), 0.01, 0.12) * (1 + 0.5 * tone(120, 90, 0.35)), 0.5)
# ледышка по голове: «бонк» + звёздочки
put(10.55, (tone(520, 300, 0.25, 0.3) + 0.6 * tone(1040, 700, 0.25)) * env(int(0.25 * SR), 0.001, 0.07), 0.75); put(10.55, crack(0.05, 2000), 0.5)
for i, f in enumerate([2093, 2637, 3136, 2637, 3520]): put(10.65 + i * 0.12, tone(f, f, 0.3) * env(int(0.3 * SR), 0.002, 0.1), 0.08, (-1) ** i * 0.5)
# стук зубов
tt = 11.15
while tt < 12.55: put(tt, hpf(noise(0.012), 2500) * env(int(0.012 * SR), 0.0005, 0.003), 0.25, rng.uniform(-0.1, 0.1)); tt += 1 / 17 + rng.random() * 0.01
# ледышка соскальзывает — «плюх»
put(12.9, tone(320, 120, 0.2) * env(int(0.2 * SR), 0.003, 0.06) + lpf(noise(0.2), 1500) * env(int(0.2 * SR), 0.002, 0.05), 0.5, 0.25)
# голоса друзей за кадром (куски одной генерации: start, end в файле → время в ролике, громкость, панорама)
vo = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1], '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
for a, b, at, g, pan in [(0.10, 1.72, 0.25, 0.9, -0.3), (1.78, 4.33, 1.95, 0.9, -0.3), (4.42, 5.78, 5.95, 1.0, 0.0), (5.9, 6.82, 8.0, 0.8, 0.35), (7.22, 9.95, 10.75, 0.9, -0.3)]:
    x = vo[int(a * SR):int(b * SR)].copy(); f = int(0.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f * 4:] *= np.linspace(1, 0, f * 4); put(at, x, g, pan)
m = np.stack([L, R], 1); m = m / np.abs(m).max() * 0.9
with wave.open(sys.argv[2], 'wb') as w2: w2.setnchannels(2); w2.setsampwidth(2); w2.setframerate(SR); w2.writeframes((m * 32767).astype('<i2').tobytes())
print('ok', D)
