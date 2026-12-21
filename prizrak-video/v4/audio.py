import numpy as np, soundfile as sf, json, subprocess
SR=44100; N=SR*60
TL=json.load(open('../timeline.json'))
rng=np.random.default_rng(1)
voice=np.zeros(N); sfx=np.zeros(N)
for l in TL['lines']:
    x,sr=sf.read(f"../voice/{l['id']}_s.wav")
    if x.ndim>1: x=x.mean(1)
    i=int(l['t0']*SR); x=x[:N-i]; voice[i:i+len(x)]+=x
def put(t,x,g=1.0):
    i=int(t*SR); x=x[:N-i]; sfx[i:i+len(x)]+=x*g
def env(n,a=0.005,r=0.1):
    t=np.arange(n)/SR; e=np.minimum(1,t/a)*np.exp(-t/r); return e
def tone(f,d,r=0.1,a=0.003):
    n=int(d*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*f*t)*env(n,a,r)
def noise(d): return rng.standard_normal(int(d*SR))
def lp(x,k):  # simple one-pole lowpass
    y=np.zeros_like(x); a=k; s=0
    for i in range(len(x)): s+=a*(x[i]-s); y[i]=s
    return y
def bp(x,lo,hi):
    X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/SR); X[(f<lo)|(f>hi)]=0; return np.fft.irfft(X,len(x))
def whoosh(d=0.45,up=True):
    n=int(d*SR); x=noise(d); t=np.arange(n)/n
    out=np.zeros(n); seg=2048
    for k in range(0,n,seg):
        c=(t[k] if up else 1-t[k]); lo=300+c*2500
        out[k:k+seg]=bp(x[k:k+seg],lo,lo*2.2)
    return out*np.sin(np.pi*t)**1.5*0.5
def ping(): return (tone(1320,0.25,0.07)+0.6*tone(1980,0.25,0.05))*0.35
def pop(): n=int(0.08*SR); t=np.arange(n)/SR; return np.sin(2*np.pi*(900-6000*t)*t)*env(n,0.001,0.02)*0.5
def thump(d=0.5,f=55):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t*(1-0.4*t))*np.exp(-t/0.15)+0.4*bp(noise(d),80,900)*np.exp(-t/0.05))
def slam(): return thump(0.7,48)*1.2+0.5*bp(noise(0.25),300,4000)[:int(0.25*SR)].tolist().__len__()*0 if False else thump(0.7,48)*1.2
def buzz(d):
    n=int(d*SR); t=np.arange(n)/SR; x=np.sign(np.sin(2*np.pi*100*t))*0.15+0.1*bp(noise(d),2000,6000)
    gate=(np.floor(t*20)%3!=0).astype(float); return x*gate
def scratch():
    d=0.35; n=int(d*SR); t=np.arange(n)/SR; f=900*np.exp(-t*6)+150
    return np.sin(2*np.pi*np.cumsum(f)/SR)*0.3*np.exp(-t/0.3)+0.3*bp(noise(d),500,3000)*np.exp(-t/0.1)
def tick(): return bp(noise(0.03),2500,7000)*env(int(0.03*SR),0.0005,0.006)*0.5
def sparkle(d=1.0):
    out=np.zeros(int(d*SR))
    for k in range(10):
        f=rng.uniform(2500,5000); s=tone(f,0.15,0.04)*0.12; i=int(rng.uniform(0,d-0.15)*SR); out[i:i+len(s)]+=s
    return out
def hum(d,f=60):
    n=int(d*SR); t=np.arange(n)/SR; return (np.sin(2*np.pi*f*t)+0.5*np.sin(2*np.pi*2*f*t))*0.12*np.minimum(1,t/0.05)*np.minimum(1,(d-t)/0.05)
def whirr(d):
    n=int(d*SR); t=np.arange(n)/SR; return 0.12*np.sin(2*np.pi*(180+60*np.sin(t*20))*t)+0.08*bp(noise(d),600,2000)

S={s['id']:(s['t0'],s['t1']) for s in TL['shots']}
# clock ticks in quiet room up to 37 s
for k in range(1,37): put(k*1.0,tick(),0.35)
put(S['1c'][0]+0.1,sparkle(0.9),1.0)
put(S['2'][0],buzz(S['2'][1]-S['2'][0]),0.8)
put(S['3'][0]-0.2,whoosh(0.6),1.0); put(S['3'][0],hum(2.2,45)*2,0.8)
put(S['5'][1]-0.5,tone(2200,0.05,0.01)*0.6+bp(noise(0.05),3000,8000)*0.1)  # click
put(S['5'][1]-0.45,hum(1.2,120),0.6)
put(S['6'][0],pop(),1.0)
for sid in ['7','10b','13a']:
    t0,t1=S[sid]; put(t0-0.15,whoosh(0.35),0.9)
    k=0
    while t0+k*0.32<t1-0.05 and k<6: put(t0+k*0.32+0.05,ping(),0.8); k+=1
t0,t1=S['10b']
for k in range(8): put(t0+0.05*k+rng.uniform(0,0.3),pop(),0.4)
t0,t1=S['14']
for k in range(12): put(t0+rng.uniform(0,1.3),pop(),0.35)
put(S['13b'][0],whoosh(0.4,False),0.7)
put(S['16'][0],thump(0.8,50),1.4)
t0,t1=S['18a']; put(t0,whirr(t1-t0+0.1),1.2)
for k in range(int((t1-t0)/0.07)): put(t0+k*0.07,tick(),0.8)
put(40.92,slam(),1.6); put(40.9,bp(noise(0.12),200,3000)*np.exp(-np.arange(int(0.12*SR))/SR/0.04),0.6)
put(S['18e'][0],scratch(),1.0)
t0,t1=S['21']; put(t0+0.3,whirr(t1-t0-0.3)*0.6,1.0)
for k in range(int((t1-t0-0.3)/0.12)): put(t0+0.3+k*0.12,tick(),0.5)
put(S['22'][0],thump(0.5,70),1.0)
put(59.72,thump(0.3,60),0.9)

# song
subprocess.run(['ffmpeg','-v','error','-y','-ss','13.8','-t','60','-i','/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/da7b6d2c-v12044gd0000d58c74nog65mv7onfkb0.mp4','-vn','-ac','1','-ar',str(SR),'/tmp/claude-0/s/310509396446/song.wav'])
song,_=sf.read('/tmp/claude-0/s/310509396446/song.wav'); song=np.pad(song,(0,max(0,N-len(song))))[:N]
song/=np.abs(song).max()+1e-9
hop=441; v=np.abs(voice); vr=np.array([v[i:i+hop].mean() for i in range(0,N,hop)])
act=(vr>0.01).astype(float)
k=np.ones(25)/25; act=np.convolve(act,k,'same'); act=np.clip(act*2,0,1)
duck=np.repeat(1-0.6*act,hop)[:N]
t=np.arange(N)/SR
fade=np.minimum(1,t/1.0)*np.minimum(1,(60-t)/0.8)
sfx=np.tanh(sfx*0.8)
mix=voice*1.0+sfx*0.45+song*0.16*duck*fade
mix=mix/np.abs(mix).max()*0.92
sf.write('mix.wav',np.stack([mix,mix],1),SR)
print('ok',np.abs(voice).max(),np.abs(sfx).max())
