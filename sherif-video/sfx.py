# Шумы «Сало для барабана» (вестерн) → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
import numpy as np, sys, wave
SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(5)
import json as _j, os as _o
DUR = _j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'timeline.json')))['dur']
o = np.zeros((int(SR * (DUR + 1)), 2))
_K = _j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'timeline.json'))).get('map', [[0, 0], [DUR, DUR]])
def M(t): return float(np.interp(t, [a for a, b in _K], [b for a, b in _K]))
def D(a, b): return M(b) - M(a)
def put(x, t, g=1.0, pan=0.0):
    t = M(t)
    i = int(t * SR); x = x[:max(0, len(o) - i)]
    o[i:i + len(x), 0] += x * g * ((1 - pan) / 2) ** 0.5 * 1.41; o[i:i + len(x), 1] += x * g * ((1 + pan) / 2) ** 0.5 * 1.41
def tt(d): return np.arange(int(d * SR)) / SR
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X[(f < lo) | (f > hi)] = 0; return np.fft.irfft(X, len(x))
def noise(d): return rng.standard_normal(int(d * SR))
def norm(x): return x / (np.abs(x).max() + 1e-9)
def bell(f0=880, d=2.5, k=1.6, bright=1.0):  # латунный колокол: негармонические партиалы
    t = tt(d); P = [(0.5, .5, .6), (1, 1, 1), (1.19, .6, 1.3), (1.5, .45, 1.6), (2.0, .5, 2), (2.51, .3, 2.6), (3.0, .2, 3.2), (4.2, .15 * bright, 4)]
    x = sum(a * np.sin(2 * np.pi * f0 * m * t + rng.random() * 6) * np.exp(-t * k * dk) for m, a, dk in P)
    return norm(x * (1 - np.exp(-t * 400)) + band(noise(d), 2000, 9000) * np.exp(-t * 80) * 0.3)
def whoosh(d=0.4, lo=300, hi=2500): t = tt(d); return norm(band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2)
def crunch(d=0.18): t = tt(d); x = band(noise(d), 800, 7000) * np.exp(-t * 20); x *= (rng.random(len(t)) > 0.6); return norm(band(x, 600, 8000))
def dig(d=0.45):
    t = tt(d); a = band(noise(d), 200, 3000) * np.exp(-t * 9); clank = np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 40) * 0.5 + np.sin(2 * np.pi * 2650 * t) * np.exp(-t * 50) * 0.3
    thud = np.sin(2 * np.pi * 90 * t) * np.exp(-t * 25); return norm(a + clank + thud * 0.8)
def pat(d=0.2): t = tt(d); return norm(band(noise(d), 150, 1500) * np.exp(-t * 30) + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 30))
def creak(d=0.7, f0=140):
    t = tt(d); f = f0 * (1 + 0.4 * t / d + 0.08 * np.sin(2 * np.pi * 7 * t)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sign(np.sin(ph)) * 0.5 + np.sin(ph * 2.3) * 0.4; return norm(band(x, 200, 3000) * np.sin(np.pi * t / d) ** 1.5)
def wind(d, lo=150, hi=900):
    t = tt(d); m = 0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t + 1) * np.sin(2 * np.pi * 0.07 * t); return norm(band(noise(d), lo, hi)) * m
def crickets(d):
    t = tt(d); x = np.zeros(len(t))
    for f, r, ph in [(4300, 2.7, 0), (4700, 3.3, 1), (3900, 2.1, 2)]:
        g = (np.sin(2 * np.pi * r * t + ph) > 0.3) * (np.sin(2 * np.pi * 30 * t) > 0); x += np.sin(2 * np.pi * f * t) * g * 0.4
    return x
def birds(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 2.2)):
        dd = 0.12 + rng.random() * 0.15; t = tt(dd); f = 2800 + rng.random() * 1800 + 900 * np.sin(2 * np.pi * (8 + rng.random() * 8) * t)
        c = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / dd) ** 2; i = int(rng.random() * (d - dd) * SR); x[i:i + len(c)] += c * (0.3 + rng.random() * 0.4)
    return x
def murmur(d):
    t = tt(d); x = sum(band(noise(d), 200 + 80 * k, 900 + 60 * k) * (0.5 + 0.5 * np.sin(2 * np.pi * (2.5 + k * 0.7) * t + k)) ** 2 for k in range(5)); return norm(x)
def scrape(d): t = tt(d); return norm(band(noise(d), 300, 4000) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.4 * t) ** 2))
def paper(d=0.35): t = tt(d); x = band(noise(d), 1500, 9000) * (rng.random(len(t)) > 0.5) * np.sin(np.pi * t / d); return norm(x)
def fade(x, a=0.5, b=0.8): n = len(x); e = np.ones(n); ia, ib = int(a * SR), int(b * SR); e[:ia] = np.linspace(0, 1, ia); e[n - ib:] = np.linspace(1, 0, ib); return x * e
def stretch(a, b): return a, b
# --- привязка к репликам из timeline.json ---
import json, os
TL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'timeline.json'))); LN = {l['id']: l for l in TL['lines']}
S = lambda i: LN[i]['start']; E = lambda i: LN[i]['end']
def W(i, w):
    for x in LN[i]['words']:
        if ''.join(c for c in x[0].lower() if c.isalpha()) == w: return x[1]
    return S(i)
def beep(f=1000, d=0.09): t = tt(d); return np.sin(2 * np.pi * f * t) * np.sin(np.pi * t / d)
def hum(d, f=60): t = tt(d); return norm(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 6)) + band(noise(d), 100, 400) * 0.3)
def drone(d, f=55): t = tt(d); x = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.5 * t + 1) + 0.4 * np.sin(2 * np.pi * f * 2.02 * t); return norm(x * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t)))
def boom(d=2.0): t = tt(d); f = 70 * np.exp(-t * 1.5) + 30; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) + band(noise(d), 40, 400) * np.exp(-t * 6) * 0.5)

def tick(f=2400, d=0.03): t = tt(d); return norm(band(noise(d), 1500, 6000) * np.exp(-t * 300) + np.sin(2 * np.pi * f * t) * np.exp(-t * 200) * 0.6)
def click(d=0.05): t = tt(d); return norm(band(noise(d), 1000, 8000) * np.exp(-t * 250) + np.sin(2 * np.pi * 1200 * t) * np.exp(-t * 120) * 0.4)
def thud(d=0.3, f=80): t = tt(d); return norm(np.sin(2 * np.pi * f * t) * np.exp(-t * 18) + band(noise(d), 60, 600) * np.exp(-t * 30) * 0.6)
def clack(d=0.2): t = tt(d); return norm(band(noise(d), 300, 3000) * np.exp(-t * 40) + np.sin(2 * np.pi * 220 * t) * np.exp(-t * 30) * 0.7)
def jingle(d=0.6):
    x = np.zeros(int(d * SR))
    for k in range(9): dd = 0.25; t = tt(dd); c = sum(np.sin(2 * np.pi * f * t) for f in [3100 + rng.random() * 1500, 5200 + rng.random() * 1500]) * np.exp(-t * 25); i = int(rng.random() * (d - dd) * SR); x[i:i + len(c)] += c * 0.3
    return norm(x)
def steps(d, rate=2.2, g=1.0):
    x = np.zeros(int(d * SR)); n = int(d * rate)
    for k in range(n): s = thud(0.12, 120 + rng.random() * 40) * 0.6; s[:1920] += click(0.04) * 0.3; i = int(k / rate * SR); x[i:i + len(s)] += s[:max(0, len(x) - i)]
    return x
def typing(d):
    x = np.zeros(int(d * SR))
    for k in range(int(d * 9)): s = click(0.03) * (0.3 + rng.random() * 0.5); i = int(rng.random() * (d - 0.05) * SR); x[i:i + len(s)] += s[:len(x[i:i + len(s)])]
    return x
def riser(d=1.0, f0=200, f1=1400): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * (t / d) ** 2 + band(noise(d), 1000, 7000) * (t / d) ** 3 * 0.4)
def chime(): t = tt(1.4); return norm(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (2 + i)) for i, f in enumerate([1318, 1568, 1976, 2637])) * (1 - np.exp(-t * 200)))
def pop(): t = tt(0.15); return norm(np.sin(2 * np.pi * (600 - 3000 * t) * t) * np.exp(-t * 30))
def zap(d=0.6): t = tt(d); f = 400 * np.exp(-t * 4) + 40; return norm(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.exp(-t * 4) * 0.6 + band(noise(d), 80, 800) * np.exp(-t * 6) * 0.4)
def flip(): return paper(0.3)
def roll(d, rate=11):  # металлическое дребезжание катящейся шестерёнки
    x = np.zeros(int(d * SR))
    for k in range(int(d * rate)): t = tt(0.06); c = np.sin(2 * np.pi * (3200 + rng.random() * 900) * t) * np.exp(-t * 90) * 0.5 + band(noise(0.06), 2000, 7000) * np.exp(-t * 160) * 0.5; i = int(k / rate * SR); x[i:i + len(c)] += c[:len(x[i:i + len(c)])] * (0.5 + rng.random() * 0.5)
    return x
def ring(d=2.5, f=2300):  # электрический звонок сигнализации
    t = tt(d); return norm(np.sin(2 * np.pi * f * t) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 22 * t))) + np.sin(2 * np.pi * f * 2.7 * t) * 0.3) * np.minimum(1, t * 30)
def shimmer(d, f=1760): t = tt(d); return norm(sum(np.sin(2 * np.pi * f * m * t + m) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.3 + m * 0.11) * t)) for m in [1, 1.5, 2.01, 3.0]))
def ticktock(d, step=1.0, g=1.0, rev=False):
    x = np.zeros(int(d * SR))
    for k in range(int(d / step)): s = tick(2400 if k % 2 else 1800, 0.05); s = s[::-1] if rev else s; i = int(k * step * SR); x[i:i + len(s)] += s[:len(x[i:i + len(s)])] * g
    return x
def drip(): t = tt(0.25); return norm(np.sin(2 * np.pi * (900 + 1400 * t) * t) * np.exp(-t * 25))
def fall(d=0.7): t = tt(d); f = 1800 * np.exp(-t * 3) + 200; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.5))
def Wp(i, p):
    for x in LN[i]['words']:
        if ''.join(c for c in x[0].lower() if c.isalpha()).startswith(p): return x[1]
    return S(i)
def gunshot(d=1.3): t = tt(d); return norm(band(noise(d), 200, 9000) * np.exp(-t * 18) + np.sin(2 * np.pi * np.cumsum(90 * np.exp(-t * 3) + 40) / SR) * np.exp(-t * 5) * 0.9 + band(noise(d), 300, 3000) * np.exp(-t * 3) * 0.25)
def cock(): x = np.zeros(int(0.25 * SR)); a = click(0.05); i = int(0.12 * SR); x[:len(a)] += a; x[i:i + len(a)] += a * 0.9; return x
def spin(d=0.8, rate=16):
    x = np.zeros(int(d * SR)); n = int(d * rate)
    for k in range(n): c = tick(3000, 0.02) * (1 - k / n * 0.5); i = int(k / rate * SR); x[i:i + len(c)] += c[:len(x) - i]
    return norm(x)
def laugh(d=1.6, f0=230, ph=0.0):
    t = tt(d); f = f0 * (1 + 0.15 * np.sin(2 * np.pi * 0.7 * t + ph)); env = (np.sin(2 * np.pi * 5.5 * t + ph) > 0.1) * np.exp(-t * 0.8)
    v = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)); v = band(v, 300, 2600) + band(noise(d), 900, 3000) * 0.5; return norm(v * env)
def coin(): t = tt(0.35); return norm(sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, k in [(3900, 12), (5200, 16), (6800, 20)]))
def sizzle(d): t = tt(d); return norm(band(noise(d), 2500, 9000) * (rng.random(len(t)) > 0.7) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t)))
def squelch(d=0.25): t = tt(d); return norm(band(noise(d), 200, 1500) * np.sin(np.pi * t / d) * (0.5 + 0.5 * np.sin(2 * np.pi * 30 * t)))
def clat(): 
    x = np.zeros(int(0.9 * SR))
    for k, (dt, g) in enumerate([(0, 1), (0.22, 0.6), (0.38, 0.4), (0.5, 0.25)]): c = clack(0.2) * g; i = int(dt * SR); x[i:i + len(c)] += c
    return x
def piano(d, notes, bpm=180):  # салунное пианино (хонки-тонк, слегка расстроено)
    x = np.zeros(int(d * SR)); st = 60 / bpm; k = 0; t0 = 0.0
    while t0 < d - 0.3:
        n = notes[k % len(notes)]; f = 220 * 2 ** (n / 12); t = tt(0.5)
        v = sum(np.sin(2 * np.pi * f * m * t) * np.exp(-t * (4 + m)) / m for m in [1, 2, 3]) + sum(np.sin(2 * np.pi * f * 1.004 * m * t) * np.exp(-t * (4 + m)) / m for m in [1, 2]) * 0.6
        i = int(t0 * SR); v = v[:len(x) - i]; x[i:i + len(v)] += v; t0 += st; k += 1
    return norm(x)
# ---------- салун 0 … N5 ----------
s5 = S('N5')
put(fade(murmur(s5), 0.3, 0.4), 0, 0.10); put(fade(piano(s5, [0, 4, 7, 12, 7, 4, 2, 5, 9, 5, 2, -1], 200), 0.3, 0.4), 0, 0.06)
put(clack(0.25), 0.55, 0.35); put(thud(0.25, 120), 0.9, 0.4)                    # банка на стойку
put(laugh(1.2, 260), S('N2') + 0.1, 0.15, -0.3)
for k, (f, p) in enumerate([(230, -0.6), (180, 0.5), (300, -0.2), (150, 0.7), (260, 0.1)]): put(laugh(1.9, f, k), S('N3') + 0.02 + k * 0.05, 0.22, p)
put(thud(0.4, 60), S('N3'), 0.4)
put(spin(1.0), S('N4') + 0.1, 0.35, 0.2)
for k in range(6): put(clack(0.08) * 0.6 + 0, Wp('N4', 'шесть') + k * 0.16, 0.3, 0.2)
put(spin(0.6, 20), Wp('N4', 'секунд') + 0.2, 0.4); put(cock(), Wp('N4', 'секунд') + 0.75, 0.5)
for k in range(5): put(coin(), Wp('N4', 'спор') + k * 0.09, 0.18, (-1) ** k * 0.3)
# ---------- закат: ставки ----------
put(fade(wind(D(s5, S('N8')), 200, 1100), 0.5, 0.6), s5, 0.16)
put(fade(murmur(D(s5, S('N6'))), 0.4, 0.6), s5, 0.06)
for k in range(4): put(paper(0.25), s5 + 0.6 + k * 0.5, 0.2, 0.3)
for k in range(8): put(coin(), Wp('N5', 'принял') + k * 0.11, 0.15, (-1) ** k * 0.4)
for k in range(5): put(coin(), Wp('N5', 'бармена') + k * 0.1, 0.18)
put(scrape(0.9), Wp('N6', 'снял'), 0.12)                                              # рулетка гробовщика
put(fade(drone(D(Wp('N6', 'стари'), S('N8')), 49), 0.3, 0.4), Wp('N6', 'стари'), 0.18)
put(creak(0.6, 120), S('N7') + 0.05, 0.3)                                              # стул
for k in range(6): put(squelch(0.22), Wp('N7', 'мазать') + k * 0.42, 0.18, 0.2)
# ---------- полдень: дуэль ----------
s8 = S('N8')
put(fade(wind(D(s8, S('N12')), 300, 2200), 0.6, 0.5), s8, 0.2)
put(bell(330, 3.5, 1.0), s8 - 0.05, 0.3)
put(roll(1.8, 6), s8 + 0.3, 0.08, -0.4)                                               # перекати-поле
put(steps(D(Wp('N8', 'вышел'), S('N9')), 2.4, 0.5), Wp('N8', 'вышел'), 0.4)
put(spin(1.0, 12), Wp('N8', 'крутанул'), 0.4, 0.2)
put(whoosh(0.3, 600, 4000), Wp('N9', 'выхватил') - 0.05, 0.5); put(cock(), Wp('N9', 'нажал') - 0.1, 0.6); put(click(0.06), Wp('N9', 'курок') + 0.2, 0.6)
b = S('N10') + 0.05
put(gunshot(1.6), b, 1.0); put(boom(2.2), b, 0.8)
for k in range(5): put(gunshot(0.9), b + 0.05 + k * 0.045, 0.55, (-1) ** k * 0.5)
put(fade(sizzle(1.8), 0.05, 0.8), b + 0.2, 0.2)
put(clat(), Wp('N11', 'руки') + 0.25, 0.55, 0.4); put(fall(0.7), S('N11') + 0.05, 0.2)
put(fade(crickets(D(Wp('N11', 'а'), S('N12'))), 0.1, 0.3), Wp('N11', 'а'), 0.05)
# ---------- механизм ----------
s12 = S('N12')
put(fade(shimmer(D(s12, S('N15')), 990), 0.6, 0.6), s12, 0.05); put(fade(drone(D(s12, S('N15')), 55), 0.6, 0.6), s12, 0.15)
put(riser(0.7, 200, 1200), s12 - 0.4, 0.25)
put(thud(0.3, 140), Wp('N12', 'вдавливают') + 0.3, 0.5); put(click(0.06), Wp('N12', 'вдавливают') + 0.32, 0.5)
put(click(0.06), S('N13') + 0.3, 0.6); put(gunshot(0.8), S('N13') + 0.35, 0.45)
put(sizzle(0.8), Wp('N13', 'перескочить'), 0.25)
for k in range(5): put(gunshot(0.8), Wp('N13', 'и') + k * 0.04, 0.5, (-1) ** k * 0.4)
put(boom(1.6), Wp('N13', 'и'), 0.6)
for k in range(6): put(squelch(0.2), S('N14') + 0.1 + k * 0.32, 0.2)
tz = Wp('N14', 'жиром') + 0.4
put(click(0.06), tz, 0.5); put(gunshot(0.6), tz + 0.02, 0.35); put(fade(sizzle(0.6), 0.02, 0.4), tz + 0.15, 0.25); put(pop(), tz + 0.7, 0.3)
# ---------- финал ----------
s15 = S('N15')
put(fade(wind(D(s15, DUR), 250, 1500), 0.4, 1.0), s15, 0.15)
put(whoosh(0.5, 200, 2000), s15 - 0.2, 0.3)
for k in range(3): put(laugh(1.0, 280, k), Wp('N15', 'смеял') + k * 0.03, 0.08, (-1) ** k * 0.4)
put(boom(2.2), LN['N15']['end'] + 0.15, 0.85); put(thud(0.4, 50), LN['N15']['end'] + 0.15, 0.8)
CUTS = [S(i) for i in ['N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N11', 'N12', 'N13', 'N14', 'N15']] + [Wp('N4', 'на'), Wp('N5', 'а'), Wp('N8', 'пацан'), Wp('N11', 'а')]
for i, c in enumerate(sorted(CUTS)): put(whoosh(0.28, 400, 3000 + (i % 3) * 800), c - 0.14, 0.18, (-1) ** i * 0.3)
o = o[:int(SR * DUR)]
o = o / (np.abs(o).max() + 1e-9) * 0.9
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok', DUR)
