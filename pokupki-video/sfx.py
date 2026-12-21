# Звуковые эффекты для «Покупки ×100» (numpy) -> wav, 74.8 с, 44.1 кГц, стерео. Музыка — песня пользователя (сводится в ffmpeg).
import numpy as np, wave, sys
SR = 44100; DUR = 73.3; N = int(SR * DUR); rng = np.random.default_rng(11)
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
# ---------- новые эффекты ----------
def beep(): x = X(.14); return np.sin(2*np.pi*2100*x) * np.minimum(1, (.14 - x)*60) * .5
def pay(): s = np.zeros(int(1.0*SR)); b = beep(); s[:len(b)] += b; n = notif(); s[int(.15*SR):int(.15*SR)+len(n)] += n; c = coin(); s[int(.1*SR):int(.1*SR)+len(c)] += c * .7; return s
def ctick(i):  # тик отсчёта, тон растёт к нулю
    x = X(.18); f = 900 + i*180; return (np.sin(2*np.pi*f*x) * np.exp(-x*30) + rng.standard_normal(len(x)) * np.exp(-x*300) * .4) * .8
def grow(d=1.4):  # «ВУУУМ»: низкий рык с растущим тоном + шум
    x = X(d); f = 38 + 90*(x/d)**1.5; ph = 2*np.pi*np.cumsum(f)/SR
    saw = 2*((ph/(2*np.pi)) % 1) - 1; env = np.minimum(1, x*6) * np.minimum(1, (d - x)*4)
    return (lp(saw, 12)*.9 + np.sin(ph*2)*.4 + lp(rng.standard_normal(len(x)), 5)*.5*(x/d)) * env
def creak(d=.6): x = X(d); f = 140 + 60*np.sin(2*np.pi*3*x); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * (0.3 + 0.7*np.abs(np.sin(2*np.pi*23*x))) * np.sin(np.pi*x/d) * .25
def boing(f=180): x = X(.45); return np.sin(2*np.pi*np.cumsum(f*(1 + .6*np.sin(2*np.pi*14*x)*np.exp(-x*5)))/SR) * np.exp(-x*7) * .7
def meow(scared=False):
    d = .55 if scared else .7; x = X(d); f = (700 if scared else 520) + (500 if scared else 260)*np.sin(np.pi*x/d)
    v = np.sin(2*np.pi*np.cumsum(f)/SR) + .5*np.sin(2*np.pi*np.cumsum(f*2)/SR) + .25*np.sin(2*np.pi*np.cumsum(f*3)/SR)
    return v * np.sin(np.pi*x/d)**.7 * .35
def coo(): x = X(.5); return np.sin(2*np.pi*np.cumsum(300 + 40*np.sin(2*np.pi*6*x))/SR) * np.sin(np.pi*x/.5) * .3
def alarm(d=1.6): x = X(d); f = np.where((x*4) % 1 < .5, 900, 1250); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)) * .12 * np.minimum(1, (d - x)*3)
def splash(d=.8): x = X(d); n = lp(rng.standard_normal(len(x)), 3); return (n*np.exp(-x*5) + .5*np.sin(2*np.pi*np.cumsum(500 - 300*x)/SR)*np.exp(-x*10)) * .8
def plop(): x = X(.25); return np.sin(2*np.pi*np.cumsum(220 + 900*x)/SR) * np.exp(-x*18)
def shutter(): x = X(.12); n = rng.standard_normal(len(x)); return n * (np.exp(-x*120) + .6*np.exp(-np.maximum(0, x-.06)*120)*(x > .06)) * .5
def vibr(d=.6): x = X(d); return np.sin(2*np.pi*150*x) * (0.5 + 0.5*np.sign(np.sin(2*np.pi*8*x))) * .35
def swish(d=.8): x = X(d); n = lp(rng.standard_normal(len(x)), 2) - lp(rng.standard_normal(len(x)), 30); return n * np.sin(np.pi*x/d)**1.5 * 1.6
def step(): x = X(.06); return lp(rng.standard_normal(len(x)), 4) * np.exp(-x*80) * .5
def ding(): x = X(1.0); return (np.sin(2*np.pi*3520*x) + .5*np.sin(2*np.pi*5280*x)) * np.exp(-x*3) * .3

# ---------- партитура ----------
TIMERS = [8.5, 19.5, 31.0, 44.7, 57.2]
for t0 in TIMERS:
    for i in range(5): add(t0 + i, ctick(i), .55)
    add(t0 + 5, boom(), .9); add(t0 + 5, grow(1.5), .9); add(t0 + 5, riser(.5)[::-1] if False else whoosh(.4), .4)
for w in [6.0, 17.3, 28.4, 42.0, 54.0]: add(w - .12, whoosh(.35), .7)
for t1 in [8.05, 19.0, 30.6, 44.5, 56.7]: add(t1, pay(), .7)
# 1 · хук
add(0.0, boom(), .9); add(0.0, rain(1.6), .9); add(0.35, pop(), .6); add(1.4, whoosh(.6), .8); add(1.4, riser(1.6), .3)
add(1.9, slap(), .5); add(3.0, alarm(1.2), .3); add(3.4, pop(), .5); add(5.35, splash(.5), .6)
# 2 · кофе
add(7.7, thud(), .4); add(8.15, rustle(.3), .4); add(8.5, thud(), .6)
add(10.6, coo(), .6); add(11.0, coo(), .5); add(12.95, rustle(.5), .6)
add(13.55, pop(), .9); add(13.75, whoosh(.5), .5); add(13.95, shatter(.7), .7); add(13.95, thud(), .8)
add(14.3, alarm(2.2), .35, -.3); add(14.5, alarm(1.8), .25, .4); add(14.6, rain(1.2), .6); add(15.05, splash(.8), .8)
# 3 · телефон
add(18.3, rustle(.3), .5)
for i in range(4): add(19.7 + i/2.2, shutter(), .7)
add(19.5, coin(3000), .4)
add(22.5, vibr(1.0), .7); add(24.1, vibr(.4), .8)
add(24.85, shatter(1.0), .9); add(25.3, shatter(.6), .5); add(25.2, thud(), .7)
add(26.0, step(), .4); add(26.3, step(), .4); add(26.6, step(), .4)
add(27.0, zap(800, 1600, .3), .4); add(27.1, notif(), .8); add(27.6, notif(), .7)
# 4 · диван
add(28.65, whoosh(.25), .4); add(28.85, boing(), .8); add(29.2, boing(200), .4); add(30.45, boing(240), .4)
for i in range(3): add(31.05 + i*.35, boing(170 + i*20), .45)
add(32.1, meow(), .6); add(33.1, rustle(.3), .2)
add(34.0, creak(1.0), .6); add(35.25, meow(True), .8); add(35.5, whoosh(.3), .4)
add(36.0, creak(1.0), .7); add(36.85, boom(), .9); add(36.85, shatter(1.0), .7)
add(37.2, whoosh(.4), .4); add(38.45, whoosh(.5), .6); add(38.85, thud(), 1.0); add(38.85, boom(), .6); add(39.0, boing(130), .9)
add(39.05, ding(), .4); add(40.3, whoosh(.6), .6); add(40.3, riser(1.5), .25)
# 5 · машина
add(42.2, hum(2.4), .5); add(44.5, rain(1.4), .7); add(46.7, sparkle(), .6)
add(48.15, creak(.7), .7); add(48.7, drone(1.0, 45), .9)
add(50.15, shatter(1.2), 1.0); add(50.2, boom(), .9); add(50.5, alarm(2.5), .3, -.4); add(50.7, alarm(2.2), .25, .4)
add(52.9, rustle(.3), .3)
# 6 · веник и финал
add(54.12, thud(), .3); add(56.2, rustle(.3), .4); add(57.2, thud(), .5); add(57.35, sparkle(), .5)
add(58.3, sparkle(), .4); add(59.65, heart(), .7)
for i in range(4): add(60.25 + i*.25, step(), .35)
for i in range(9): add(61.2 + i*.11, step(), .5)
add(61.2, whoosh(.3), .5)
add(63.4, creak(.6), .8); add(63.85, swish(.9), 1.0); add(64.15, slap(), .9); add(64.2, whoosh(.4), .8); add(64.2, boom(), .7)
add(64.8, ding(), .9); add(66.0, hum(3.0), .2)
add(68.7, coin(), .6); add(69.75, whoosh(.45), .6); add(70.2, splash(.9), 1.0); add(70.2, plop(), .8)
add(71.3, pop(), .5); add(71.45, pop(), .5); add(72.6, pop(), .4)

m = np.max(np.abs(out)); out = out / m * .89 if m > 0 else out
with wave.open(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
print('ok', DUR)
