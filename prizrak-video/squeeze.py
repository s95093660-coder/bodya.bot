import numpy as np, soundfile as sf, json, subprocess, os
d=json.load(open('dur.json')); res={}
TEMPO={'G1':1.12,'F2':1.08,'L1':1.12,'L2':1.08,'L3':1.08,'L4':1.08,'G12':1.05,'T2':1.05,'G7':1.1}
for nm in d:
    x,sr=sf.read(nm+'.wav'); hop=441; n=len(x)//hop
    rms=np.array([np.sqrt(np.mean(x[i*hop:(i+1)*hop]**2)) for i in range(n)])
    thr=max(0.01,rms.max()*0.05); q=rms<thr
    keep=np.ones(n,bool); i=0
    while i<n:
        if q[i]:
            j=i
            while j<n and q[j]: j+=1
            if j-i>22 and i>0 and j<n: keep[i+11:j-11]=False
            i=j
        else: i+=1
    y=np.concatenate([x[k*hop:(k+1)*hop] for k in range(n) if keep[k]])
    sf.write('/tmp/claude-0/s/310509396446/scratchpad/sq.wav',y,sr)
    t=TEMPO.get(nm,1.0)
    subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/claude-0/s/310509396446/scratchpad/sq.wav','-af','atempo=%g'%t,'-ar','44100',nm+'_s.wav'])
    res[nm]=round(sf.info(nm+'_s.wav').duration,3)
print(res, sum(res.values()))
json.dump(res,open('dur_s.json','w'))
