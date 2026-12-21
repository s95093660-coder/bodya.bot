# Огибающие громкости реплик (60 к/с) для липсинка → env.json
import json, numpy as np, soundfile as sf
t=json.load(open('timeline.json')); E={}
for l in t['lines']:
    x,sr=sf.read('voice/%s_s.wav'%l['id']); h=sr//60
    r=np.array([np.sqrt(np.mean(x[i*h:(i+1)*h]**2)) for i in range(len(x)//h)])
    r=np.convolve(r,np.ones(3)/3,'same'); r=r/max(1e-6,np.percentile(r,95))
    E[l['id']]=[round(float(min(1.2,v)),2) for v in r]
json.dump(E,open('env.json','w'))
print(len(E))
