import numpy as np, soundfile as sf, subprocess, json
SR=44100
# (id, [(start,end),...]) по таймкодам слов ElevenLabs
W={'gosha':[('G1',[(0.08,2.28)]),('G2',[(3.52,6.92)]),('G3',[(7.92,10.84)]),('G5',[(15.36,16.28)]),('G6',[(17.107,18.28)]),
  ('G7',[(19.027,19.96)]),('G8',[(20.96,22.68)]),('G9',[(23.6,24.92)]),('G10',[(25.68,26.76)]),('G11',[(27.6,29.24)]),
  ('G12',[(30.0,32.52)]),('G13',[(33.36,37.04)])],
 'domik':[('D1',[(0.16,1.68)]),('D2',[(3.584,7.12)]),('D4',[(11.44,13.4)]),('D5',[(14.56,15.64)]),('D6',[(16.949,18.28)]),
  ('D7',[(19.52,23.12)]),('D8',[(24.0,27.38)]),('D9',[(28.469,32.0)]),('D10',[(32.88,34.68),(35.76,37.427)]),
  ('D11',[(38.24,41.606)]),('D12',[(41.68,43.84)])],
 'artem':[('A1',[(0.16,4.16)]),('A2',[(5.413,8.8)])]}
SPD={'gosha':1.08,'domik':1.13,'artem':1.08}
def trim(y):
    hop=441; r=np.array([np.sqrt(np.mean(y[k:k+hop]**2)) for k in range(0,len(y)-hop,hop)])
    thr=max(0.006,r.max()*0.035); idx=np.where(r>thr)[0]
    s=max(0,idx[0]-3)*hop; e=min(len(y),(idx[-1]+6)*hop); y=y[s:e].copy()
    n=int(0.01*SR); y[:n]*=np.linspace(0,1,n); y[-n:]*=np.linspace(1,0,n); return y
def robot(y):
    t=np.arange(len(y))/SR
    X=np.fft.rfft(y); f=np.fft.rfftfreq(len(y),1/SR); X[f<220]*=0.25; X[(f>2500)&(f<5000)]*=1.4; y=np.fft.irfft(X,len(y))
    ring=y*np.sin(2*np.pi*32*t)
    d=int(0.011*SR); comb=np.concatenate([np.zeros(d),y[:-d]])
    out=0.72*y+0.22*ring+0.28*comb
    return out/np.abs(out).max()*np.abs(y).max()
dur={}
for f,ls in W.items():
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'voice/{f}.mp3','-filter:a',f'atempo={SPD[f]}','-ac','1','-ar',str(SR),f'voice/{f}.wav'])
    x,_=sf.read(f'voice/{f}.wav'); k=SPD[f]
    for nm,segs in ls:
        parts=[]
        for a,b in segs:
            a0=max(0,(a-0.1)/k); b0=min(len(x)/SR,(b+0.15)/k)
            parts.append(trim(x[int(a0*SR):int(b0*SR)]))
            parts.append(np.zeros(int(0.12*SR)))
        y=np.concatenate(parts[:-1])
        if f=='domik': y=robot(y)
        sf.write(f'voice/{nm}.wav',y,SR); dur[nm]=round(len(y)/SR,3)
json.dump(dur,open('voice/dur.json','w')); print(dur, sum(dur.values()))
