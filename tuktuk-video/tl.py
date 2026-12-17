import json, subprocess, numpy as np
W = json.load(open('words.json'))
FIX = {'на_':'дна','даже':'Даже','Железной':'железной','39':'39','побогровело.':'побагровело.','«Ты':'«Ты','!»':None,'дорогу':'дорогу!»','первый.':'первой.','ее':'её','«тук':'«Тук-тук»,','-тук»':None,'помещалось':'помещалась','ликовал.':'ликовал:','Видишь,':'«Видишь?','прав.':'прав».','станали':'стонали','в':'в','стык':'встык —'}
out=[]; i=0
while i < len(W):
    w,s,e = W[i]
    if w=='в' and i+1<len(W) and W[i+1][0]=='стык': out.append(['встык —',s,W[i+1][2]]); i+=2; continue
    f = FIX.get(w, w)
    if f is None: out[-1][2]=e; i+=1; continue
    out.append([f,s,e]); i+=1
SH = 0.3  # голос начинается с 0.3 c
lines=[]; cur=[]
for w,s,e in out:
    cur.append([w,round(s+SH,3),round(e+SH,3)])
    if w.endswith(('.','!»','».',':','!')) and not w.endswith('39'):
        lines.append(cur); cur=[]
if cur: lines.append(cur)
raw = subprocess.run(['ffmpeg','-v','error','-i','narr.mp3','-af','adelay=300|300','-ac','1','-ar','48000','-f','s16le','-'],capture_output=True).stdout
a = np.frombuffer(raw,'<i2').astype(float)/32768
dur = 73.0
a = np.concatenate([a, np.zeros(int(48000*dur)-len(a))])[:int(48000*dur)]
import wave
with wave.open('voice.wav','wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(48000); f.writeframes((np.clip(a,-1,1)*32767).astype('<i2').tobytes())
n=1600; env=[round(float(min(1,np.sqrt(np.mean(a[k*n:(k+1)*n]**2))/0.15)),2) for k in range(int(dur*30))]
TL={'dur':dur,'lines':[{'id':f'N{k+1}','who':'narr','start':l[0][1],'end':l[-1][2],'words':[[w,s] for w,s,e in l]} for k,l in enumerate(lines)],'env':{'narr':env}}
json.dump(TL,open('/home/user/bodya.bot/tuktuk-video/timeline.json','w'),ensure_ascii=False,indent=1)
for l in TL['lines']: print(l['id'],l['start'],l['end'],' '.join(w for w,_ in l['words']))
