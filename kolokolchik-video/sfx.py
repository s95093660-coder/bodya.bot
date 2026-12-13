# Шумы «Колокольчика» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
import numpy as np, sys, wave
SR = 48000
OUT = sys.argv[1] if len(sys.argv) > 1 else '.'
rng = np.random.default_rng(5)
import json as _j, os as _o
DUR = _j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)), 'timeline.json')))['dur']
o = np.zeros((int(SR * (DUR + 1)), 2))
def put(x, t, g=1.0, pan=0.0):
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
CUTS = [S('N1') + 0.95, S('N2'), S('N2') + 1.9, S('N3'), S('N3') + 2.3, S('N4'), S('N4') + 1.3, S('N5'), S('D1'), S('N6'), S('N7'), S('N7') + 1.6, S('N8'), S('Q1'), S('N9'), S('N10'), S('N10') + 1.5, S('N11'), S('N11') + 2.3, S('N12'), S('N12') + 2.5, S('N13'), S('N14')]
# --- эмбиенты ---
put(fade(crickets(S('N3')), 0.3, 0.4), 0, 0.05); put(fade(wind(S('N3'), 300, 1500)), 0, 0.05)
put(fade(wind(S('N6') - S('N3')), 0.2, 0.3), S('N3'), 0.16, -0.2); put(fade(wind(S('N9') - S('N6'), 120, 700)), S('N6'), 0.12, 0.2)
put(fade(birds(S('N12') - S('N9')), 0.2, 0.3), S('N9'), 0.07, 0.3); put(fade(murmur(1.6), 0.1, 0.2), S('N10'), 0.18)
put(fade(wind(S('N13') - S('N12'), 100, 600)), S('N12'), 0.10); put(fade(wind(DUR - S('N13'), 200, 1200), 0.4, 2.0), S('N13'), 0.08)
# --- колокол на могиле ---
put(bell(860, 3.0, 1.3), S('N2') + 0.2, 0.16, -0.3)
b0 = S('N3') + 0.05
for i, h in enumerate([0, 0.32, 0.64, 1.0, 1.7, 1.95]): put(bell(860, 2.2 if i == 3 else 1.0, 1.2 if i == 3 else 2.4), b0 + h, 0.42, -0.25)
m0, m1 = b0 + 2.3, S('N4') + 2.8
for tm in np.arange(m0, m1, 0.3): put(band(bell(860, 0.7, 3), 300, 3000), tm, 0.10 * max(0.2, 1 - (tm - m0) / (m1 - m0 + 1)), 0.4)
# --- колокольчик на стене: три коротких, один длинный ---
for i, h in enumerate([0, 0.32, 0.64, 1.0]): put(bell(1560, 2.0 if i == 3 else 0.5, 1.4 if i == 3 else 6), S('N8') + 0.2 + h, 0.32, -0.15)
# --- ручной колокольчик в гробу ---
for tm in np.arange(S('N9') + 0.1, S('N10') - 0.1, 0.225): put(bell(2100, 0.35, 8, 0.6), tm, 0.13, 0.2)
# --- ночь: то быстрый, то медленный, то раз в несколько минут ---
n0 = S('N12') + 0.15
for h in [0, 0.25, 0.5, 0.75, 1.0, 1.7, 2.4, 3.2, 4.4]: put(band(bell(860, 1.0, 2.6), 300, 3500), n0 + h, 0.16 * (1 - h / 6), 0.5)
# --- шаги, сани, лопата, кресло, бумага ---
put(scrape(S('D1') - S('N5')), S('N5'), 0.1, 0.2); [put(crunch(), tm, 0.16, 0.3) for tm in np.arange(S('N5') + 0.05, S('D1'), 0.35)]
put(paper(), S('D1') + 0.35, 0.2); put(paper(0.3), S('N10') + 1.6, 0.18)
[put(creak(0.8, 150), tm, 0.09, -0.1) for tm in [S('N7') + 2.0, S('N7') + 3.0, S('N12') + 2.8, S('N12') + 4.5]]
[put(dig(), tm, 0.26) for tm in [S('N11') + 2.75, S('N11') + 3.65, S('N11') + 4.55]]
[put(pat(), S('N14') + 0.2 + k * 1.26, 0.3, 0.2) for k in range(3)]
for tm in CUTS: put(whoosh(0.35), tm - 0.18, 0.05)
o = o[:int(SR * DUR)]; o = o / max(1.0, np.abs(o).max() / 0.9)
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok')
