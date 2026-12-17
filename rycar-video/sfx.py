# Шумы и эффекты для «Мальчика и непобедимого рыцаря» → sfx.wav (48 кГц, стерео)
# Толпа: два коротких сэмпла ElevenLabs (смех, ликование) размножены и разложены по времени + синтез.
import numpy as np, subprocess, sys, wave
SR = 48000; DUR = 63.82
S = '/tmp/claude-0/s/310509396446/scratchpad/rv/'
rng = np.random.default_rng(7)
out = np.zeros((int(SR * (DUR + 1)), 2))

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)

def put(x, t, g=1.0, pan=0.0):
    i = int(t * SR); x = x[:max(0, len(out) - i)]
    out[i:i + len(x), 0] += x * g * ((1 - pan) / 2) ** 0.5 * 1.41
    out[i:i + len(x), 1] += x * g * ((1 + pan) / 2) ** 0.5 * 1.41

def tt(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return rng.standard_normal(int(d * SR))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def resamp(x, r): return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)

def ping(f0=1800, d=0.6, k=7):  # «тинь»: дерево по стали
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f0 * m * t) * np.exp(-t * k * m ** 0.5) for m, a in [(1, 1), (2.76, .5), (5.4, .3), (8.9, .15)])
    return norm(x + band(noise(d), 2000, 8000) * np.exp(-t * 60) * 0.6)
def bong(f0=140, d=2.6):  # «бонг» шлема о балку
    t = tt(d); x = sum(a * np.sin(2 * np.pi * f0 * m * t + m) * np.exp(-t * (1.2 + m * 0.5)) for m, a in [(1, 1), (2.32, .7), (3.9, .5), (5.6, .35), (7.3, .2)])
    x *= 1 + 0.15 * np.sin(2 * np.pi * 5 * t)
    return norm(x + band(noise(d), 100, 3000) * np.exp(-t * 30) * 0.8)
def clank(d=0.35):
    t = tt(d); f = 900 + rng.random() * 400
    x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * 25 * m ** 0.3) for m, a in [(1, 1), (1.7, .6), (2.9, .4), (4.3, .3)])
    return norm(x * 0.6 + band(noise(d), 300, 6000) * np.exp(-t * 40) + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 30) * 1.2)
def whoosh(d=0.5, lo=300, hi=3000):
    t = tt(d); env = np.sin(np.pi * t / d) ** 2
    return norm(band(noise(d), lo, hi) * env)
def thud(d=0.5, f=60):
    t = tt(d); x = np.sin(2 * np.pi * (f * t + 40 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 9)
    return norm(x + band(noise(d), 40, 900) * np.exp(-t * 18) * 0.8)
def poof(d=0.9):  # сено / солома
    t = tt(d); x = band(noise(d), 600, 7000) * np.exp(-t * 6) * (1 + 0.5 * np.sin(2 * np.pi * 23 * t))
    return norm(x + thud(d, 50) * 0.6)
def tok(d=0.18):  # тук по доспеху
    t = tt(d); return norm(np.sin(2 * np.pi * 420 * t) * np.exp(-t * 45) + np.sin(2 * np.pi * 1330 * t) * np.exp(-t * 60) * 0.5 + band(noise(d), 800, 5000) * np.exp(-t * 90) * 0.5)
def step(d=0.12):
    t = tt(d); return norm(band(noise(d), 150, 2500) * np.exp(-t * 40) + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 40))
def boop(d=0.22):  # «тык»
    t = tt(d); f = 520 + 500 * t / d; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.6)
def slide(d=0.95):  # свисток вниз
    t = tt(d); f = 1700 * (1 - t / d) ** 1.4 + 300 + 18 * np.sin(2 * np.pi * 7 * t)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t * 20) * np.minimum(1, (d - t) * 15))
def cluck():
    x = np.zeros(int(0.7 * SR))
    for k, (o, f) in enumerate([(0, 650), (0.15, 720), (0.28, 600), (0.45, 900)]):
        t = tt(0.1); s = np.sign(np.sin(2 * np.pi * f * t)) * np.exp(-t * 30); s = band(s, 400, 3000); i = int(o * SR); x[i:i + len(s)] += s
    return norm(x)
def barrel():  # бочка + звон шлема
    t = tt(1.6); x = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 7) + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 10) * 0.5
    return norm(x + band(noise(1.6), 60, 1500) * np.exp(-t * 25) * 0.6 + bong(310, 1.6) * 0.45)

# толпа: размножаем короткие сэмплы
laugh = load(S + 'laugh.mp3'); cheer = load(S + 'cheer.mp3')
def crowd(src, d, dens=14, g=1.0):
    x = np.zeros(int(d * SR) + SR)
    for k in range(int(dens * d)):
        r = 0.8 + rng.random() * 0.45; y = resamp(src, r) * (0.5 + rng.random() * 0.5); i = int(rng.random() * d * SR); x[i:i + len(y)] += y[:len(x) - i]
    x = x[:int(d * SR)]; fade = np.minimum(1, np.minimum(np.arange(len(x)) / (0.25 * SR), (len(x) - np.arange(len(x))) / (0.5 * SR)))
    return norm(x * fade) * g
def murmur(d):
    x = band(noise(d), 200, 1800); m = band(noise(d), 0.1, 3) ; m = 1 + 2 * norm(m)
    return norm(x * np.clip(m, 0.3, 3))
def applause(d):
    x = np.zeros(int(d * SR))
    for i in rng.integers(0, len(x) - 2000, int(d * 900)): c = band(noise(0.02), 800, 9000) * np.exp(-tt(0.02) * 300); x[i:i + len(c)] += c * rng.random()
    return norm(x)

# --- раскладка по таймлайну ---
put(murmur(DUR), 0, 0.05)
put(ping(1900), 2.95, 0.35, 0.2); put(ping(2100), 3.5, 0.3, 0.2)
put(whoosh(2.0, 200, 1800), 4.1, 0.35)
for k in range(3): put(clank(), 6.9 + k * 0.92, 0.22, -0.2)
for k in range(3): put(clank(), 10.75 + k * 0.75, 0.25, 0.3)
put(bong(130, 3.0), 12.62, 0.75); put(crowd(laugh, 1.4, 10), 12.95, 0.3)
put(whoosh(0.35, 800, 5000), 15.95, 0.3)
put(crowd(laugh, 1.6, 26), 18.35, 0.7); put(crowd(laugh, 4.0, 14), 19.75, 0.35)
put(whoosh(0.3, 900, 6000), 24.4, 0.25)
put(whoosh(0.35, 250, 2500), 25.45, 0.45); put(thud(0.6), 25.7, 0.7); put(crowd(laugh, 1.2, 10), 26.0, 0.25)
put(whoosh(0.4, 250, 2500), 26.7, 0.45)
put(ping(2300, 0.5), 28.4, 0.4, -0.1); put(ping(2450, 0.5), 28.9, 0.4, -0.1)
put(whoosh(0.35, 250, 2500), 36.75, 0.45); put(poof(), 37.02, 0.7)
put(tok(), 40.62, 0.55); put(tok(), 40.88, 0.55)
for k in range(10): put(step(), 41.0 + k * 0.22, 0.2, 0.3 * np.sin(k))
for k in range(8): put(whoosh(0.4, 300, 2000), 43.3 + k * 0.5, 0.18, 0.5 * np.sin(k * 1.3))
for k in range(6): put(clank(0.25), 45.0 + k * 0.35, 0.12)
put(boop(), 47.6, 0.6)
put(slide(), 48.35, 0.4); put(poof(1.2), 49.3, 0.8); put(cluck(), 49.45, 0.45, 0.3)
put(crowd(cheer, 4.8, 18), 50.75, 0.75); put(applause(4.8), 50.9, 0.25)
put(barrel(), 59.58, 0.75)
put(crowd(cheer, 3.4, 16), 60.4, 0.6); put(applause(3.4), 60.4, 0.22)
out = out[:int(DUR * SR)]; out /= max(1, np.abs(out).max() / 0.95)
with wave.open(S + 'sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('sfx ok', out.shape)
