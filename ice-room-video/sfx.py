# Синтез фона и звуковых эффектов (numpy) -> sfx.wav, 85 с, 44.1 кГц, стерео
import numpy as np, wave, sys, os
MUSIC = os.environ.get('NOMUSIC') != '1'  # NOMUSIC=1 — без встроенной подложки (когда есть своя песня)
SR = 44100; N = SR * 85; rng = np.random.default_rng(1)
out = np.zeros((N, 2))
def lp(x, a):  # однополюсный ФНЧ
    y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a * (x[i] - s); y[i] = s
    return y
def add(t, sig, gain=1.0, pan=0.0):
    i = int(t * SR); sig = sig[: max(0, N - i)]
    out[i:i + len(sig), 0] += sig * gain * (1 - pan) ; out[i:i + len(sig), 1] += sig * gain * (1 + pan)
def env(n, a=0.005, r=0.2):
    e = np.ones(n); ka = int(a * SR); kr = int(r * SR)
    e[:ka] = np.linspace(0, 1, ka); e[-kr:] *= np.exp(-np.linspace(0, 6, kr)); return e
t = np.arange(N) / SR
# ветер: шум через ФНЧ с медленной модуляцией, усиливается к концу
noise = rng.standard_normal(N)
wind = lp(noise, 0.02) * 3
mod = 0.5 + 0.5 * np.sin(2 * np.pi * 0.13 * t) * np.sin(2 * np.pi * 0.05 * t + 1)
level = np.interp(t, [0, 17, 33, 53, 66, 85], [0.05, 0.08, 0.14, 0.2, 0.26, 0.2])
out[:, 0] += wind * mod * level; out[:, 1] += np.roll(wind, 2000) * mod * level
# гул кондиционера
hum = 0.03 * np.sin(2 * np.pi * 60 * t) + 0.02 * lp(rng.standard_normal(N), 0.05)
out += hum[:, None] * np.interp(t, [0, 60, 66, 85], [1, 1, 0.6, 0.6])[:, None]
# простая музыкальная подложка: пиццикато-бас по кругу, темп 100
def pluck(f, d=0.35):
    n = int(d * SR); x = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * x) + 0.4 * np.sin(4 * np.pi * f * x)) * np.exp(-x * 9)
notes = [196, 233, 262, 233, 196, 175, 196, 147]
beat = 60 / 100
k = 0
for bt in (np.arange(0.4, 84.5, beat) if MUSIC else []):
    g = 0.11 if bt < 60 or bt > 76 else 0.05
    add(bt, pluck(notes[k % 8] * (0.5 if k % 2 else 1)), g, 0.2 * np.sin(k)); k += 1
# колокольчик-лёд
def bell(f, d=1.2):
    n = int(d * SR); x = np.arange(n) / SR
    return (np.sin(2*np.pi*f*x) + .5*np.sin(2*np.pi*f*2.76*x) + .25*np.sin(2*np.pi*f*5.4*x)) * np.exp(-x*4)
for bt in (np.arange(0.4 + beat * 4, 84, beat * 8) if MUSIC else []): add(bt, bell(1568 if int(bt) % 2 else 1318), 0.05, -0.3)
# эффекты
def whoosh(d=0.5):
    n = int(d*SR); x = np.linspace(0,1,n); return lp(rng.standard_normal(n), 0.15) * np.sin(np.pi*x)**2
def clunk():
    n = int(0.5*SR); x = np.arange(n)/SR; return (np.sin(2*np.pi*70*x)*np.exp(-x*12) + lp(rng.standard_normal(n),0.3)*np.exp(-x*40))
def thud(): n=int(.3*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*90*x)*np.exp(-x*20)
def shatter(d=0.7):
    n=int(d*SR); x=np.arange(n)/SR; s=rng.standard_normal(n)*np.exp(-x*7)
    for f in [2400,3100,4200,5300]: s+=0.5*np.sin(2*np.pi*f*x+rng.random())*np.exp(-x*(9+f/800))
    return s*0.6
def ding(): return bell(2093, .8)
def creak(d=0.7):
    n=int(d*SR); x=np.arange(n)/SR; f=180+60*np.sin(2*np.pi*3*x); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*0.2*np.exp(-x*2)*lp(np.ones(n),.5)
def pop(): n=int(.15*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*(600-2000*x)*x)*np.exp(-x*30)
def squeak(): n=int(.25*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*(900+900*x/.25)*x)*np.exp(-x*8)*0.5
def zap(f0, f1, d): n=int(d*SR); x=np.arange(n)/SR; return np.sin(2*np.pi*np.cumsum(np.linspace(f0,f1,n))/SR)*np.exp(-x*3)
add(0.1, zap(200, 900, .6), .15)                       # хук
for tt in [1.0, 2.5, 4.0]: add(tt, whoosh(1.2), .25, .4) # пшш кондиционера
add(5.0, whoosh(.35), .5); add(6.2, zap(500, 200, 1.0), .2)  # зум, падение стрелки
add(8.2, creak(.9), .6); add(9.1, clunk(), .9)          # рычаг
for tt in [10.1, 11.5, 12.9]: add(tt, whoosh(.5), .4)
add(11.2, thud(), .7); add(12.6, thud(), .8); add(14.0, squeak(), .7)  # ловит, пищит уточка
add(15.2, whoosh(.3), .5); add(17.0, ding(), .2); add(22.0, ding(), .2)
add(24.6, whoosh(.6), .3); add(27.0, ding(), .15)
add(29.2, zap(1200, 1400, 2.0)*0.3, .3)                 # скрип пальца по стеклу
add(31.4, whoosh(.3), .5); add(33.0, ding(), .15)
add(35.1, whoosh(.5), .4); add(35.7, zap(3000, 5000, .3), .12); add(36.8, shatter(.4), .5)
add(38.2, creak(.9), .6); add(39.1, clunk(), .9)
add(40.0, whoosh(.3), .5)
for i in range(5): add(40.4 + i*0.36, pop(), .4)       # крестики в календаре
for tt in [43.4, 44.3, 45.2]: add(tt, thud(), .6)
add(46.3, squeak(), .6); add(47.0, ding(), .15)
add(48.3, shatter(), .8); add(49.2, whoosh(.3), .4)
add(50.2, zap(300, 1200, .2), .4); add(50.2, whoosh(.3), .6); add(50.5, thud(), .9)
add(51.5, creak(.4), .5); add(52.15, pop(), .6)
add(53.2, squeak(), .5); add(54.6, whoosh(.6), .3); add(55.25, thud(), .6)
add(54.6, zap(400, 800, 2.5)*0.4, .2)                  # сияние
add(58.7, zap(400, 150, .4), .4)
add(60.0, whoosh(.3), .5); add(60.5, zap(400, 60, 2.0), .25); add(62.4, zap(3000, 6000, 1.6)*0.3, .15)
add(64.4, shatter(1.0), 1.0)
add(66.0, zap(3000, 1500, .5), .2); add(67.8, creak(.8), .6); add(70.3, creak(.5), .4); add(70.9, ding(), .3)
add(72.4, whoosh(.8), .4)
for i in range(5): add(77.2 + i*0.5, thud(), .9); add(76.4 + i*.5, whoosh(.3), .3)
add(80.6, pop(), .6); add(83.4, ding(), .3)
out /= max(1.0, np.abs(out).max() / 0.8)
w = wave.open(sys.argv[1], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((out * 32767).astype('<i2').tobytes()); w.close()
