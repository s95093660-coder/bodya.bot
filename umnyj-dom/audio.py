import numpy as np, soundfile as sf, json
SR=44100; N=SR*60
TL=json.load(open('timeline.json'))
rng=np.random.default_rng(3)
voice=np.zeros(N); sfx=np.zeros(N); mus=np.zeros(N)
LN={l['id']:l for l in TL['lines']}
K={s['kind']:(s['t0'],s['t1']) for s in TL['shots']}
for l in TL['lines']:
    x,sr=sf.read(f"voice/{l['id']}.wav")
    if x.ndim>1: x=x.mean(1)
    i=int(l['t0']*SR); x=x[:N-i]; voice[i:i+len(x)]+=x*(0.92 if l['who']=='D' else 1.0)
def put(buf,t,x,g=1.0):
    i=int(t*SR)
    if i<0: x=x[-i:]; i=0
    x=x[:N-i]; buf[i:i+len(x)]+=x*g
def S(t,x,g=1.0): put(sfx,t,x,g)
def env(n,a=0.005,r=0.1):
    t=np.arange(n)/SR; return np.minimum(1,t/a)*np.exp(-t/r)
def tone(f,d,r=0.1,a=0.003):
    n=int(d*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t)*env(n,a,r)
def glide(f0,f1,d,r=0.2):
    n=int(d*SR); t=np.arange(n)/SR; f=np.linspace(f0,f1,n); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,0.003,r)
def noise(d): return rng.standard_normal(int(d*SR))
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def whoosh(d=0.45,up=True):
    n=int(d*SR); x=noise(d); t=np.arange(n)/n; out=np.zeros(n); seg=2048
    for k in range(0,n,seg):
        c=(t[k] if up else 1-t[k]); lo=300+c*2500; out[k:k+seg]=bp(x[k:k+seg],lo,lo*2.2)
    return out*np.sin(np.pi*t)**1.5*0.5
def thump(d=0.5,f=55):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t*(1-0.4*t))*np.exp(-t/0.15)+0.4*bp(noise(d),80,900)*np.exp(-t/0.05))
def pop(): n=int(0.08*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(900-6000*t)*t)*env(n,0.001,0.02)*0.5
def blip(): return np.concatenate([tone(880,0.07,0.03),tone(1320,0.12,0.05)])*0.4
def buzz(d):
    n=int(d*SR); t=np.arange(n)/SR; x=np.sign(np.sin(2*np.pi*110*t))*0.18
    return x*(np.floor(t*12)%2==0)*np.minimum(1,(d-t)/0.02)
def chime(): return (tone(1047,0.5,0.25)+tone(1319,0.5,0.25)*0.8+np.pad(tone(1568,0.5,0.3),(int(0.09*SR),0))[:int(0.5*SR)])*0.3
def whirr(d):
    n=int(d*SR); t=np.arange(n)/SR; return (0.12*np.sin(2*np.pi*(180+30*np.sin(t*9))*t)+0.1*bp(noise(d),700,2500))*np.minimum(1,t/0.1)*np.minimum(1,(d-t)/0.1)
def suck(d=0.5):
    n=int(d*SR); t=np.arange(n)/n; x=noise(d); out=np.zeros(n)
    for k in range(0,n,2048): lo=400+t[k]*3000; out[k:k+2048]=bp(x[k:k+2048],lo,lo*1.6)
    return out*t*0.8
def click(): return bp(noise(0.02),1500,8000)*env(int(0.02*SR),0.0005,0.004)*0.8
def boing(): return glide(200,700,0.45,0.25)*0.5*(1+0.5*np.sin(2*np.pi*14*np.arange(int(0.45*SR))/SR))
def sparkle(d=1.0):
    out=np.zeros(int(d*SR))
    for k in range(12):
        s=tone(rng.uniform(2500,5000),0.15,0.04)*0.12; i=int(rng.uniform(0,d-0.15)*SR); out[i:i+len(s)]+=s
    return out
def horn():
    n=int(0.6*SR); t=np.arange(n)/SR; f=np.where(t<0.1,700+3000*t,1000); return np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*0.12*np.minimum(1,(0.6-t)/0.1)
def brass(f,d):
    n=int(d*SR); t=np.arange(n)/SR; x=sum(np.sin(2*np.pi*f*h*t)/h for h in range(1,7)); return x*np.minimum(1,t/0.03)*np.minimum(1,(d-t)/0.08)*0.18
def wind(d):
    n=int(d*SR); t=np.arange(n)/SR; x=bp(noise(d),200,1500); return x*(0.5+0.5*np.sin(t*3))*np.minimum(1,t/0.2)*np.minimum(1,(d-t)/0.3)*0.6
def crack(): return bp(noise(0.25),1200,7000)*env(int(0.25*SR),0.001,0.05)*0.9

# реплики Домика — «блип» перед каждой
for l in TL['lines']:
    if l['who']=='D': S(l['t0']-0.14,blip(),0.9)
# склейки — лёгкий свист
for s in TL['shots'][1:]: S(s['t0']-0.05,whoosh(0.18),0.25)
t0,t1=K['hook']; S(0.0,whoosh(0.35),1.0); S(0.32,thump(0.4,70),1.4); S(0.34,boing(),0.9); S(LN['D1']['t0']-0.05,buzz(0.45),0.8)
t0,t1=K['land_wide']; S(t0+0.05,buzz(0.25),0.4)
t0,t1=K['scan']; S(t0,glide(300,1400,1.0,0.6)*0.3,1); S(LN['D2']['t0']+1.45,chime(),1.0)
for k in range(10): S(LN['D2']['t0']+1.45+k*0.05,pop(),0.25)
t0,t1=K['keypad']
for dt in (0.15,0.95): S(t0+dt-0.05,glide(500,180,0.35,0.2)*0.35,1)
for k in range(4): S(t0+1.55+k/2.6+0.19,thump(0.3,90),0.6)
t0,t1=K['wall_dive']; S(t0,whoosh(0.5),1.1); S(t0+0.5,glide(400,120,0.3,0.15)*0.4,1)
t0,t1=K['room_wall']; tp=LN['G5']['t0']-0.12; ts=LN['D4']['t1']-0.55
S(t0,whirr(tp-t0),0.9); S(ts,suck(0.45),1.0); S(tp,pop()*3,1.0); S(tp,thump(0.3,120),0.8)
t0,t1=K['fridge']; S(LN['D5']['t0']+0.3,click(),1); S(LN['D5']['t0']+0.35,np.sin(2*np.pi*55*np.arange(int(2.0*SR))/SR)*0.05,1)
t0,t1=K['scale']; S(LN['D7']['t0'],tone(1800,0.12,0.05)*0.4,1); S(LN['D7']['t0']+1.05,horn(),1.0); S(LN['D7']['t0']+1.05,sparkle(1.0),1.0)
t0,t1=K['thermo']; S(LN['D8']['t0']+0.2,wind(LN['G9']['t0']-LN['D8']['t0']),0.5); S(LN['G9']['t0'],crack(),1.0); S(LN['G9']['t0'],thump(0.5,60),1.0)
t0,t1=K['sofa_tv']; S(t0+0.35,thump(0.35,80),0.8); S(t0+0.35,glide(600,200,0.25,0.12)*0.3,1); S(LN['D9']['t0']-0.15,click(),1); S(LN['D9']['t0']-0.12,tone(15000,0.3,0.2)*0.05,1)
t0,t1=K['artem_door']; S(t0+0.1,click(),1); S(t0+0.15,whoosh(0.4,False),0.6)
fa=LN['D10']['t0']+0.2
for i,f in enumerate([523,659,784]): S(fa+i*0.12,brass(f,0.14),1)
S(fa+0.36,brass(1047,0.6)+brass(784,0.6)*0.6+brass(659,0.6)*0.5,1); S(fa,sparkle(1.5),1)
t0,t1=K['window']; S(LN['D11']['t0']+1.3,click(),1); S(LN['D11']['t0']+1.3,wind(t1-LN['D11']['t0']-1.3+0.3),1.2)
t0,t1=K['gosha_furious']; S(t0,thump(0.3,70),0.5)
t0,t1=K['vac_push']; S(t0,whirr(0.8),1.0); S(t0+0.35,whoosh(0.4),0.7); S(t0+0.72,thump(0.6,50)*1.3,1.4)
t0,t1=K['stairs']; off=t1-1.05; S(off,click(),1.2)

# ---------- оригинальная музыка (синтез): маримба + бас, 112 BPM ----------
bpm=112; beat=60/bpm
def mar(f,d=0.35): 
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+0.25*np.sin(2*np.pi*f*4*t)*np.exp(-t/0.03))*np.exp(-t/0.12)*0.3
def bass(f,d): n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+0.3*np.sin(2*np.pi*2*f*t))*np.exp(-t/0.25)*0.35
mid=lambda m:440*2**((m-69)/12)
prog=[(48,[60,64,67]),(45,[57,60,64]),(41,[57,60,65]),(43,[59,62,67])]
mel=[72,74,76,79,76,74,72,None, 69,72,76,74,72,None,69,67, 69,72,77,76,74,72,None,72, 71,74,79,77,74,71,74,None]
end=K['stairs'][1]-1.05
t=0.0; bar=0
while t<end:
    root,ch=prog[bar%4]
    for b in range(4):
        tb=t+b*beat
        if tb>=end: break
        put(mus,tb,bass(mid(root-12+(7 if b==2 else 0)),beat*0.9),1)
        for j,m in enumerate(ch): put(mus,tb+beat*0.5,mar(mid(m),0.25),0.35)
        put(mus,tb+beat*0.5,bp(noise(0.05),6000,12000)*env(int(0.05*SR),0.001,0.01)*0.15,1)
        for h in range(2):
            n=mel[(bar*8+b*2+h)%len(mel)]
            if n and bar>=1: put(mus,tb+h*beat/2,mar(mid(n)),0.8)
    t+=4*beat; bar+=1
# в сцене холода и в финале — тише/стоп
tt=np.arange(N)/SR
musg=np.ones(N)
a,b=K['stairs']; musg*=np.where(tt>a,np.clip(1-(tt-a)/0.6,0.35,1),1)
musg*=np.where(tt>end,0,1)
mus*=musg
hop=441; v=np.abs(voice); vr=np.array([v[i:i+hop].mean() for i in range(0,N,hop)])
act=np.clip(np.convolve((vr>0.01).astype(float),np.ones(25)/25,'same')*2,0,1)
duck=np.repeat(1-0.55*act,hop)[:N]
fade=np.minimum(1,tt/0.3)*np.minimum(1,(60-tt)/0.5)
sfx=np.tanh(sfx*0.9)
mus=mus/np.abs(mus).max()
mix=voice*1.0+sfx*0.5+mus*0.2*duck*fade
mix=np.tanh(mix/np.abs(mix).max()*1.1)*0.92
sf.write('mix.wav',np.stack([mix,mix],1),SR)
print('ok')
