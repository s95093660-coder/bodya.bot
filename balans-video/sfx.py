# Звуковые эффекты для «1000 ₽ в час» (numpy) -> wav, 66.5 с, 44.1 кГц, стерео. Музыка — песня пользователя (сводится в ffmpeg).
import numpy as np, wave, sys
SR = 44100; DUR = 66.5; N = int(SR * DUR); rng = np.random.default_rng(11)
out = np.zeros((N, 2)); t = np.arange(N) / SR
def lp(x, k): return np.convolve(x, np.ones(k) / k, 'same')
def add(at, sig, g=1.0, pan=0.0):
    i = int(at * SR); sig = sig[: max(0, N - i)]
    out[i:i + len(sig), 0] += sig * g * (1 - pan); out[i:i + len(sig), 1] += sig * g * (1 + pan)
def X(d): return np.arange(int(d * SR)) / SR
# ---------- эффекты ----------
def whoosh(d=.45): x = np.linspace(0, 1, int(d*SR)); return lp(rng.standard_normal(len(x)), 6) * np.sin(np.pi*x)**2 * 1.5
def riser(d): x = X(d); n = lp(rng.standard_normal(len(x)), 3); return (n*.5 + .3*np.sin(2*np.pi*np.cumsum(200+1500*(x/d)**2)/SR)) * (x/d)**2
def boom(): x = X(1.2); return np.sin(2*np.pi*np.cumsum(40 + 80*np.exp(-x*8))/SR) * np.exp(-x*3) + lp(rng.standard_normal(len(x)), 20) * np.exp(-x*6)
def coin(f=2600): x = X(.5); return (np.sin(2*np.pi*f*x) + .6*np.sin(2*np.pi*f*1.48*x) + .4*np.sin(2*np.pi*f*2.3*x)) * np.exp(-x*9) * .5
def clink(): return sum(np.pad(coin(2200 + 900*rng.random()), (int(rng.random()*.08*SR), int(.2*SR)))[:int(.6*SR)] for _ in range(3)) / 2
def cash():  # касса: дзынь + звон монет
    x = X(.9); bell = (np.sin(2*np.pi*1760*x) + .5*np.sin(2*np.pi*2637*x)) * np.exp(-x*4)
    r = np.zeros(len(x)); r[:int(.6*SR)] += clink()[:int(.6*SR)]; return (bell*.6 + r) * .7
def pop(): x = X(.12); return np.sin(2*np.pi*np.cumsum(900 - 5000*x)/SR) * np.exp(-x*35)
def tick(): x = X(.03); return rng.standard_normal(len(x)) * np.exp(-x*200) * .6
def thud(): x = X(.3); return np.sin(2*np.pi*85*x) * np.exp(-x*18)
def slap(): x = X(.35); return (lp(rng.standard_normal(len(x)), 2)*1.2 + np.sin(2*np.pi*120*x)) * np.exp(-x*25)
def shatter(d=.9):
    x = X(d); s = rng.standard_normal(len(x)) * np.exp(-x*7)
    for f in [2400, 3100, 4200, 5300, 6100]: s += .5*np.sin(2*np.pi*f*x + rng.random()) * np.exp(-x*(8+f/900))
    return s * .55
def zap(f0, f1, d): x = X(d); return np.sin(2*np.pi*np.cumsum(np.linspace(f0, f1, len(x)))/SR) * np.exp(-x*2.5)
def laugh(n=5):  # «ха-ха» богача: низкие вокальные импульсы
    s = np.zeros(int(n*.22*SR + .2*SR))
    for i in range(n):
        x = X(.16); f = 150 - i*6; v = (np.sign(np.sin(2*np.pi*f*x))*.4 + np.sin(2*np.pi*f*2*x)) * np.sin(np.pi*x/.16) * lp(rng.standard_normal(len(x)), 2)
        j = int(i*.22*SR); s[j:j+len(x)] += v
    return s * .8
def rain(d): x = X(d); return lp(rng.standard_normal(len(x)), 4) * .35 * np.minimum(1, np.minimum(x, d - x) * 2)
def sad(): return np.concatenate([zap(392, 370, .35), zap(370, 349, .35), zap(349, 262, 1.0)]) * .6   # «вау-вау-вааа»
def sparkle(): x = X(.8); return sum(np.roll(np.pad(coin(3500 + 2000*rng.random())[:int(.3*SR)], (0, len(x)-int(.3*SR))), int(i*.1*SR)) for i in range(5)) * .5
def drumroll(d):
    s = np.zeros(int(d*SR)); tt = 0
    while tt < d - .05:
        x = X(.05); h = (rng.standard_normal(len(x))*.8 + np.sin(2*np.pi*200*x)) * np.exp(-x*60) * (.4 + .6*tt/d)
        j = int(tt*SR); s[j:j+len(x)] += h[:len(s)-j]; tt += .045
    return s
def cymbal(): x = X(2.0); return lp(rng.standard_normal(len(x)), 1) * np.exp(-x*2) * .6
def rustle(d=.4): x = X(d); n = rng.standard_normal(len(x)); n = n - lp(n, 8); return n * (0.4 + 0.6*np.abs(np.sin(2*np.pi*13*x))) * np.sin(np.pi*x/d) * .5
def tear(d=.5): x = X(d); n = rng.standard_normal(len(x)); n = n - lp(n, 4); return n * (np.abs(np.sin(2*np.pi*55*x)) ** 3) * np.exp(-x*3) * .9
def buzz(d=.3): x = X(d); return np.sign(np.sin(2*np.pi*170*x)) * (0.5 + 0.5*np.sign(np.sin(2*np.pi*12*x))) * np.minimum(1, (d - x)*30) * .25
def notif(): x = X(.6); return (np.sin(2*np.pi*1320*x)*np.exp(-x*8) + np.sin(2*np.pi*1760*np.maximum(0, x-.12))*np.exp(-np.maximum(0, x-.12)*8)*(x > .12)) * .5
def heart(): return np.concatenate([thud(), np.zeros(int(.04*SR)), thud()*.7])
def hum(d): x = X(d); return (np.sin(2*np.pi*60*x) + .4*np.sin(2*np.pi*120*x)) * .12 * np.minimum(1, np.minimum(x, d - x)*4)
def drone(d, f=55): x = X(d); return (np.sin(2*np.pi*f*x) + .5*np.sin(2*np.pi*f*1.5*x + np.sin(x*3))) * .25 * np.minimum(1, np.minimum(x, d - x)*2)
def tapestop(d=.6): return zap(400, 40, d) * .8
def plip(): x = X(.25); return np.sin(2*np.pi*np.cumsum(1400 - 3000*x)/SR) * np.exp(-x*20) * .6
def alarm(d=1.5): x = X(d); return np.sign(np.sin(2*np.pi*(700 + 250*np.sign(np.sin(2*np.pi*3*x)))*x)) * .18 * np.minimum(1, (d - x)*4)
def click(): x = X(.04); return rng.standard_normal(len(x)) * np.exp(-x*300)

# ---- сцена 1: хук
add(0.0, boom(), .9); add(0.0, whoosh(.4), .6)
for tt in np.arange(0.2, 1.6, .35): add(tt, rustle(.4), .35, rng.uniform(-.6, .6))
add(1.6, whoosh(.3), .7); add(1.86, slap(), .6); add(1.88, cash(), .7); add(1.9, notif(), .4)
add(2.1, whoosh(.25), .5)
add(3.05, zap(1800, 300, .35), .3); add(3.1, alarm(2.0), .5)
add(5.3, tear(.6), .9); add(5.35, boom(), .7)
add(5.6, tapestop(.5), .5)
add(6.5, shatter(1.0), .8)
# ---- сцена 2
for tt in np.arange(7.0, 8.3, .5): add(tt, tick(), .7)
add(8.3, sparkle(), .5); add(8.35, coin(), .5); add(8.5, rustle(.6), .5)
add(8.85, pop(), .5)
add(9.6, whoosh(.35), .6)
for tt in np.arange(9.7, 12.4, .48): add(tt, pop(), .45); add(tt + .02, rustle(.3), .3, rng.uniform(-.5, .5)); add(tt, coin(2200 + rng.random()*900), .25)
add(12.4, sparkle(), .45); add(12.45, zap(600, 1200, .4), .15)
add(14.0, riser(.6), .3); add(14.0, whoosh(.5), .4)
for tt in np.arange(14.0, 16.2, .12): add(tt, tick(), .35)
add(14.6, notif(), .7); add(14.6, buzz(.5), .6)
add(15.2, slap(), .5)
# ---- сцена 3: охота
add(16.2, whoosh(.35), .6); add(16.2, drone(2.7, 49), .7)
for tt in np.arange(16.4, 18.8, .55): add(tt, buzz(.32), .8, .3); add(tt + .4, thud(), .4)
add(18.9, whoosh(.35), .6); add(19.9, notif(), .5); add(20.0, buzz(.6), .8); add(20.2, zap(900, 2200, .3), .25)
add(21.0, hum(0.9), 1.0); add(21.0, buzz(.4), .5)
add(21.85, pop(), .6); add(21.85, whoosh(.5), .5); add(22.25, boom(), .5)
add(23.5, whoosh(.35), .6)
for i in range(5): add(23.65 + i*.18, slap(), .45); add(23.65 + i*.18, rustle(.2), .3)
add(24.75, click(), .9)
for tt in np.arange(25.0, 26.6, .5): add(tt, buzz(.3), .8); add(tt + .25, thud(), .5)
for tt in np.arange(26.7, 29.8, .8): add(tt, heart(), .8)
add(29.0, riser(.8), .15); add(29.8, plip(), .7); add(29.82, sparkle(), .3)
# ---- сцена 4: неделя
add(30.0, whoosh(.4), .6); add(30.0, riser(3.0), .25)
for tt in np.arange(30.0, 33.2, .1): add(tt, tick(), .3)
for tt in np.arange(30.2, 33.1, .3): add(tt, rustle(.3), .25, rng.uniform(-.7, .7))
add(31.4, pop(), .6); add(31.4, cash(), .4)
for tt in [33.2, 33.86, 34.5]: add(tt, zap(500, 1400, .3), .2); add(tt, sparkle(), .35)
add(35.2, slap(), .8); add(35.22, boom(), .4); add(35.3, whoosh(.8), .5)
add(35.9, rustle(.8), .6); add(36.0, pop(), .4)
add(37.6, tapestop(.7), .7); add(38.0, drone(3.6, 41), .6)
# ---- сцена 5: день 30
add(41.6, whoosh(.5), .6); add(41.7, drone(5.5, 36), .7)
hb = 42.2; gap = .9
while hb < 47.1: add(hb, heart(), .9); hb += gap; gap = max(.42, gap * .92)
add(44.6, riser(2.7), .35)
add(47.3, click(), 1.0)
add(48.3, whoosh(.4), .6); add(48.4, cash(), .8); add(48.6, sparkle(), .5); add(48.8, boom(), .5)
add(51.25, zap(800, 120, .5), .5); add(51.3, shatter(1.0), .7); add(51.4, alarm(1.6), .45)
for i in range(5): add(52.3 + i*.08, pop(), .4, rng.uniform(-.7, .7))
add(53.15, boom(), .9); add(53.3, sad(), .5)
# ---- сцена 6: финал
add(55.0, whoosh(.4), .6); add(55.3, coin(3200), .6); add(55.32, sparkle(), .4)
for i in range(12): add(55.6 + i*.065, rustle(.12), .35, rng.uniform(-.8, .8))
add(56.4, boom(), 1.0); add(56.42, cymbal(), .5); add(56.45, slap(), .6)
add(57.4, whoosh(.5), .6); add(57.4, riser(1.1), .3)
add(58.6, cash(), .7); add(58.7, sparkle(), .5)
for i in range(10): add(57.9 + i*.3, coin(2400 + rng.random()*1200), .2, rng.uniform(-.6, .6))
add(61.0, whoosh(.35), .5); add(62.5, notif(), .5)
add(65.4, riser(1.0), .4); add(65.9, whoosh(.6), .7); add(66.35, thud(), .8)
m = np.max(np.abs(out)); out = out / max(1.0, m / 0.9)
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
