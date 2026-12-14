# Шумы «Зеркала» → sfx.wav (48 кГц, стерео). Всё синтезируется. python3 sfx.py <outdir>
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
def W(i, w):
    for x in LN[i]['words']:
        if ''.join(c for c in x[0].lower() if c.isalpha()) == w: return x[1]
    return S(i)
def beep(f=1000, d=0.09): t = tt(d); return np.sin(2 * np.pi * f * t) * np.sin(np.pi * t / d)
def hum(d, f=60): t = tt(d); return norm(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 6)) + band(noise(d), 100, 400) * 0.3)
def drone(d, f=55): t = tt(d); x = np.sin(2 * np.pi * f * t) + 0.6 * np.sin(2 * np.pi * f * 1.5 * t + 1) + 0.4 * np.sin(2 * np.pi * f * 2.02 * t); return norm(x * (0.7 + 0.3 * np.sin(2 * np.pi * 0.2 * t)))
def boom(d=2.0): t = tt(d); f = 70 * np.exp(-t * 1.5) + 30; return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) + band(noise(d), 40, 400) * np.exp(-t * 6) * 0.5)
def swell(d=1.5): t = tt(d); return norm(band(noise(d), 300, 6000) * (t / d) ** 3)
def static(d=0.25): t = tt(d); return norm(band(noise(d), 1500, 9000) * (rng.random(len(t)) > 0.3))
def heart(): t = tt(0.9); x = np.sin(2 * np.pi * 50 * t) * np.exp(-t * 18); y = np.zeros(len(t)); k = int(0.22 * SR); y[k:] = x[:len(t) - k] * 0.7; return norm(x + y)
def squeak(d): t = tt(d); f = 1800 + 600 * np.sin(2 * np.pi * 3 * t); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t) ** 2) * 0.4 + band(noise(d), 2000, 6000) * 0.6)
def tape(d, up=1): t = tt(d); f = (3000 if up else 2200) + 900 * np.sin(2 * np.pi * 13 * t); return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + band(noise(d), 1500, 7000))
def shutter(): t = tt(0.12); return norm(band(noise(0.12), 2000, 9000) * (np.exp(-t * 80) + (t > 0.06) * np.exp(-(t - 0.06) * 90)))
def thud(): t = tt(0.6); return norm(np.sin(2 * np.pi * 75 * t) * np.exp(-t * 14) + band(noise(0.6), 80, 1200) * np.exp(-t * 30) * 0.8 + np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 60) * 0.15)
def step(): t = tt(0.15); return norm(band(noise(0.15), 100, 900) * np.exp(-t * 40))
def water(d): t = tt(d); return norm(band(noise(d), 400, 6000) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t)))
def tick(): t = tt(0.03); return norm(band(noise(0.03), 2500, 8000) * np.exp(-t * 300))
# --- эмбиенты ---
put(fade(hum(DUR, 50), 1, 1), 0, 0.03)
for a, b in [(0, S('N3')), (S('N4'), S('N5')), (S('N9'), S('N10')), (W('N10', 'всю'), S('N15')), (S('N16'), S('N17')), (S('N21'), DUR)]: put(fade(wind(b - a, 120, 600), 0.3, 0.4), a, 0.06)
for tm in np.arange(0.3, S('N3'), 1.0): put(tick(), tm, 0.05, -0.3)
for a, b in [(W('N2', 'и'), S('N4')), (S('N5'), S('N9')), (S('N10'), W('N10', 'всю')), (S('N15'), S('N16')), (S('N17'), S('N18'))]: put(fade(birds(b - a), 0.2, 0.3), a, 0.04, 0.3)
put(fade(drone(DUR - S('N11'), 49), 1.5, 1.0), S('N11'), 0.07)
put(fade(drone(S('N3'), 41), 0.5, 1), 0, 0.05)
# --- крюк ---
put(swell(1.2), W('N1', 'но') - 1.2, 0.08); put(boom(), W('N1', 'но'), 0.35); put(static(0.4), W('N1', 'но'), 0.08)
# --- REC-сегменты: писк и помехи ---
for tm in [W('N1', 'но'), W('N10', 'всю'), S('N12'), S('N22')]: put(beep(), tm + 0.05, 0.08); put(beep(), tm + 0.2, 0.08)
for tm in np.arange(W('N1', 'но'), S('N2'), 0.47): put(static(0.12), tm, 0.06, 0.2)
# --- подруги фотографируют ---
for tm in np.arange(S('N3'), S('N4') - 0.1, 1.1): put(shutter(), tm, 0.22, 0.2)
# --- тревога, помада по стеклу ---
put(boom(1.6), S('N4'), 0.18); put(squeak(LE := (E('N7') - S('N7') + 0.3)), S('N7') - 0.1, 0.12, -0.1)
put(boom(), S('N7'), 0.3)
# --- телефон пишет ---
put(beep(1300, 0.12), S('N9') + 1.2, 0.12)
put(fade(tape(S('N11') - W('N10', 'всю')), 0.1, 0.1), W('N10', 'всю'), 0.06)
# --- 03:14: лампочки, сердце ---
put(boom(2.5), S('N11'), 0.3)
d11 = S('N12') - S('N11'); put(fade(hum(S('N16') - S('N11') - d11 * 0.6, 120), 0.1, 0.3), S('N11') + d11 * 0.6, 0.06)
for k in range(10): put(heart(), S('N11') + 0.3 + k * 0.85, 0.35)
put(creak(0.9, 120), S('N12') + 1.0, 0.1); [put(step(), S('N12') + (E('N12') - S('N12')) * 0.5 + k * 0.45, 0.14) for k in range(6)]
for tm in np.arange(S('N13'), S('N14'), 0.9): put(whoosh(0.3, 2000, 7000), tm, 0.06)
put(fade(tape(S('N15') - S('N14'), 0), 0.1, 0.1), S('N14'), 0.06)
put(boom(2.5), S('N15'), 0.35)
for tm in np.arange(S('N16'), S('N17'), 0.6): put(static(0.15), tm + rng.random() * 0.3, 0.05)
put(swell(S('R1') - S('N16')), S('N16'), 0.08); put(boom(2.5), S('R1'), 0.35)
# --- бежит и накрывает зеркало ---
[put(step(), S('N17') + k * 0.16, 0.2) for k in range(5)]; put(whoosh(0.6, 200, 2500), S('N17') + 0.9, 0.25)
put(fade(water(S('N19') - S('N18')), 0.2, 0.4), S('N18'), 0.12)
put(boom(2.0), S('N20') + 0.3, 0.3); put(swell(1.0), S('N20') - 0.9, 0.06)
put(beep(1300, 0.12), S('N21') + 0.7, 0.14); put(beep(1300, 0.12), S('N21') + 0.86, 0.14)
put(fade(swell(S('N23') - S('N22')), 0.1, 0.1), S('N22'), 0.07); put(paper(0.6), S('N22') + 0.6, 0.12)
for h in [0.35, 0.95, 1.5, 2.0, 2.45, 2.85]: put(thud(), S('N23') + h, 0.55)
CUTS = [W('N1', 'но'), S('N2'), W('N2', 'и'), S('N3'), S('N4'), S('N5'), S('N6'), S('N8'), S('N9'), S('N10'), W('N10', 'всю'), S('N11'), S('N12'), S('N13'), S('N14'), S('N15'), S('N16'), S('R1'), S('N17'), S('N18'), S('N19'), S('N20'), S('N21'), S('N22'), S('N23')]
for tm in CUTS: put(whoosh(0.35), tm - 0.18, 0.05)
o = o[:int(SR * DUR)]; o = o / max(1.0, np.abs(o).max() / 0.9)
with wave.open(f'{OUT}/sfx.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
print('sfx ok')
