import numpy as np, soundfile as sf, subprocess, json
SR=44100
W={'gosha':[('G1',0.24,2.44),('G2',3.42,4.5),('G3',5.2,7.62),('G4',8.4,9.31),('G5',10.05,12.44),('G6',13.25,15.39),('G7',16.16,17.54),('G8',18.4,19.2)],
   'filya':[('F1',0.16,3.72),('F2',4.78,8.52),('F3',9.59,14.32),('F4',15.04,19.12),('F5',19.52,21.24),('F6',22.05,22.92),('F7',23.82,27.16),('F8',27.91,28.88)],
   'tamara':[('T1',0.3,4.36),('T2',5.68,8.39),('T3',9.44,11.12)]}
dur={}
for f,ls in W.items():
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'voice/{f}.mp3','-ac','1','-ar',str(SR),f'voice/{f}.wav'])
    x,_=sf.read(f'voice/{f}.wav')
    for i,(nm,a,b) in enumerate(ls):
        a0=max(0,a-0.12); b0=min(len(x)/SR,b+0.18)
        if i+1<len(ls): b0=min(b0,ls[i+1][1]-0.05)
        y=x[int(a0*SR):int(b0*SR)]
        # подрезать тишину по энергии
        hop=441; r=np.array([np.sqrt(np.mean(y[k:k+hop]**2)) for k in range(0,len(y)-hop,hop)])
        thr=max(0.008,r.max()*0.04); idx=np.where(r>thr)[0]
        s=max(0,idx[0]-3)*hop; e=min(len(y),(idx[-1]+6)*hop)
        y=y[s:e]; n=int(0.01*SR); y[:n]*=np.linspace(0,1,n); y[-n:]*=np.linspace(1,0,n)
        sf.write(f'voice/{nm}.wav',y,SR); dur[nm]=round(len(y)/SR,3)
json.dump(dur,open('voice/dur.json','w')); print(dur, sum(dur.values()))
