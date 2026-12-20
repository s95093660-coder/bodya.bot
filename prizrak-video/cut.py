import numpy as np, subprocess, json, soundfile as sf
W={'gosha':[0,2.47,4.07,6.87,7.965,9.875,12.175,14.27,16.62,18.395,20.995,23.39,27.03,99],
   'filya':[0,2.3,7.26,99],
   'liza':[0,4.3,9.42,14.02,18.32,99],
   'tamara':[0,3.15,7.82,11.79,13.66,99]}
ids={'gosha':['G%d'%i for i in range(1,14)],'filya':['F1','F2','F3'],'liza':['L%d'%i for i in range(1,6)],'tamara':['T%d'%i for i in range(1,6)]}
out={}
for k,b in W.items():
    a=subprocess.run(['ffmpeg','-v','error','-i',k+'.mp3','-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout
    x=np.frombuffer(a,np.float32); sr=44100
    hop=441; n=len(x)//hop
    rms=np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop]**2)) for i in range(n)])
    for j,nm in enumerate(ids[k]):
        s=int(b[j]*100); e=min(int(b[j+1]*100),n)
        seg=rms[s:e]; thr=max(0.012,seg.max()*0.04)
        on=np.where(seg>thr)[0]
        a0=max(s+on[0]-3,s); a1=min(s+on[-1]+8,e)
        y=x[a0*hop:a1*hop].copy()
        f=int(0.01*sr); y[:f]*=np.linspace(0,1,f); y[-f*3:]*=np.linspace(1,0,f*3)
        sf.write(nm+'.wav',y,sr)
        out[nm]=round(len(y)/sr,3)
print(json.dumps(out))
json.dump(out,open('dur.json','w'))
