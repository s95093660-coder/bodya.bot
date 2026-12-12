# Звук для «Цены ×10» (numpy): эффекты и синтезированная музыка (без чужих треков) -> два wav, 65.6 с, 44.1 кГц, стерео.
# python3 sfx.py sfx.wav music.wav
import numpy as np, wave, sys
SR = 48000; DUR = 79.5; N = int(SR * DUR); rng = np.random.default_rng(11)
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

# ---------- новые эффекты ----------
def flaproll(d=.5):  # «трррк» перещёлкивания табло
    s = np.zeros(int(d*SR)); tt = 0; i = 0
    while tt < d - .02:
        x = X(.02); c = rng.standard_normal(len(x)) * np.exp(-x*400) + np.sin(2*np.pi*(1800 + 300*rng.random())*x) * np.exp(-x*250) * .5
        j = int(tt*SR); s[j:j+len(x)] += c[:len(s)-j]; tt += .028 + .01*(tt/d); i += 1
    return s * .6
def siren(d=1.0): x = X(d); f = 650 + 350*np.sin(2*np.pi*2.2*x); v = np.sin(2*np.pi*np.cumsum(f)/SR); v = np.sign(v)*.3 + v*.7; return v * .22 * np.minimum(1, np.minimum(x*20, (d - x)*4))
def scan(): x = X(.12); return np.sin(2*np.pi*2900*x) * np.minimum(1, (.12 - x)*80) * .45
def rattle(d=1.2): x = X(d); n = rng.standard_normal(len(x)); return (n - lp(n, 6)) * (0.3 + 0.7*np.abs(np.sin(2*np.pi*17*x))) * .25 * np.minimum(1, np.minimum(x, d - x)*8)
def crash():
    x = X(1.2); s = lp(rng.standard_normal(len(x)), 2) * np.exp(-x*4)
    for f in [180, 260, 410]: s = s + .4*np.sin(2*np.pi*f*x) * np.exp(-x*9)
    return s * .7
def avalanche(d=1.3):
    s = np.zeros(int(d*SR))
    for i in range(18):
        j = int(rng.random()*(d - .3)*SR); h = [thud(), plop(), tick(), slap()][i % 4] * (.5 + .5*rng.random()); s[j:j+len(h)] += h[:len(s)-j]
    return s
def choir(d=1.4, f=440):  # «а-а-а» хор
    x = X(d); v = 0
    for k, a in [(1, 1), (1.25, .7), (1.5, .6), (2, .4)]:
        for dt in [-.004, 0, .004]: v = v + a*np.sin(2*np.pi*f*k*(1 + dt)*x + 3*np.sin(2*np.pi*5*x)*.02)
    return v * .05 * np.minimum(1, x*3) * np.minimum(1, (d - x)*2)
def decline(): return np.concatenate([zap(330, 300, .18), np.zeros(int(.05*SR)), zap(260, 230, .35)]) * .7
def crickets(d=1.6):
    s = np.zeros(int(d*SR))
    for k in range(int(d/.45)):
        for r in range(3):
            x = X(.03); c = np.sin(2*np.pi*4600*x) * np.sin(np.pi*x/.03); j = int((k*.45 + r*.05)*SR); s[j:j+len(c)] += c[:len(s)-j]
    return s * .18
def trombone(): return np.concatenate([zap(294, 285, .38), zap(277, 270, .38), zap(262, 255, .38), zap(247, 200, 1.2)]) * .55
def scream_whoosh(): return whoosh(.3)
def chord(d=3.0, fs=(262, 330, 392, 523)):
    x = X(d); v = sum(np.sin(2*np.pi*f*x) + .3*np.sin(2*np.pi*f*2*x) for f in fs); return v * .09 * np.exp(-x*.9) * np.minimum(1, x*40)
def tictoc(i): x = X(.06); f = 1500 if i % 2 else 1100; return (np.sin(2*np.pi*f*x) * np.exp(-x*70) + rng.standard_normal(len(x))*np.exp(-x*400)*.3) * .5

# ======== «Тень»: звуковые события ========
def silence(a, b, f=.03):  # полная тишина в кадре темноты
    i0, i1 = int(a*SR), int(b*SR); out[i0:i1] = 0
add(0.0, ding(), .9); add(0.0, sparkle(), .25); add(0.0, drone(7.0, 55), .5)
add(0.95, ding(), .6); add(0.95, swish(.6), .25); add(2.05, swish(.3), .2)
add(2.4, whoosh(.4), .5)
add(4.65, swish(.35), .45)  # тень делает лишнее движение
add(6.9, whoosh(.35), .6)
add(7.0, drone(0.9, 49), .5)
add(7.9, ding(), 1.0); add(7.9, sparkle(), .35); add(7.9, boom(), .35); add(7.92, whoosh(.3), .6)
add(8.05, creak(.9), .5); add(8.1, clink(), .25)
add(13.4, swish(.7), .35); add(15.5, swish(.4), .25)
add(17.5, swish(.3), .3)
add(20.0, boing(200), .55); add(20.45, thud(), .6)
for i in range(4): add(20.6 + i*.55, swish(.3), .4)
add(22.9, slap(), .25)
add(26.4, rustle(.3), .4); add(27.3, shutter(), .9); add(27.3, ding(), .3); add(27.42, pop(), .5)
add(30.3, whoosh(.35), .6)
add(31.9, pop(), .5); add(32.1, pop(), .45); add(32.25, pop(), .4)
add(33.0, buzz(.7), .8); [add(33.0 + i*.09, tick(), .5) for i in range(7)]
add(33.0, cymbal()[::-1], .9); add(33.6, drone(1.6, 41), .9); add(33.6, rattle(1.4), .25)
add(35.0, boom(), 1.0); add(35.0, swish(1.2), .5)
for i in range(8): add(35.2 + i*.22, plop(), .25)
add(36.6, choir(1.6, 440), 1.0); add(36.6, sparkle(), .4); add(36.6, riser(.5)[::-1], .3)
add(38.8, step(), .25)  # беззвучное приземление
for i in range(6): add(38.95 + i*.2, step(), .7)
add(40.15, thud(), .6); add(40.15, creak(.4), .3)
add(40.0, pop(), .7); add(40.3, pop(), .7); add(40.55, pop(), .8)
add(44.2, whoosh(.35), .6)
add(44.6, meow(True), .5); add(45.3, whoosh(.3), .4)
add(45.95, rustle(.25), .7); add(47.55, rustle(.25), .7)
add(48.7, whoosh(.3), .5); add(48.8, rattle(.85), .9); add(48.8, flaproll(.6), .4); add(49.6, thud(), .4)
add(56.4, boing(160), .3)
add(59.0, pop(), .5); add(59.0, sparkle(), .3); add(59.1, chord(2.5, (523, 659, 784, 1047)), .25)
add(62.6, whoosh(.35), .6)
for i in range(4): add(62.75 + i*.24, step(), .6)
add(64.6, tick(), 1.0); add(64.6, thud(), .5)
add(69.2, chord(3.0, (330, 415, 494, 659)), .45); add(69.2, sparkle(), .3); add(69.4, drone(5.0, 46), .6)
add(76.95, whoosh(.5), .6); add(77.45, thud(), .9); add(77.5, plop(), .3)
add(77.3, trombone(), 1.0); add(77.6, pop(), .5)
add(77.8, boom(), .4); add(77.8, chord(1.6, (262, 330, 392)), .3)
# бытовой фон: тиканье часов в освещённых сценах
for k in range(int(64.5 / .5)): add(k*.5, tictoc(k), .05)
silence(64.68, 65.8)

def save(fn, a):
    a = a / (np.max(np.abs(a)) + 1e-9) * .89
    with wave.open(fn, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype('<i2').tobytes())
save(sys.argv[1] if len(sys.argv) > 1 else 'sfx.wav', out)
print('ok', DUR)
