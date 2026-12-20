import json, numpy as np, soundfile as sf
D=json.load(open('voice/dur.json'))
TXT={'G1':'Филя… а почему я в майке?','F1':'Мама сказала: в ней жил — в ней и полежишь.','G2':'Там же пятно!',
'F2':'Это не пятно. Это шаурма. Из-за неё ты тут и лежишь.','G3':'Ладно… Кто пришёл-то?',
'F3':'Щас в чате гляну… О. Я твою фотку скинул. Сорок лайков.','G4':'Удачная хоть?',
'F4':'Серёга пишет: не приду, футбол. Долг прощаю.','G5':'КАКОЙ ДОЛГ?! Это ОН мне должен!','F5':'Тише! Бабки услышат.',
'T1':'Гошенька… За свет так и не заплатил…','G6':'Филя… Тамара Петровна пришла.','F6':'С квитанцией.',
'G7':'Можно я обратно оживу?','F7':'Нельзя. Но встать на минутку — можно.','T2':'Гоша! Раз живой — плати за свет!',
'G8':'Я мёртвый.','F8':'Он мёртвый.','T3':'Тогда пеня.'}
# (kind, pre-beat, [lines], post-beat)
SEQ=[('open',0.9,['G1'],0),('two',0,['F1'],0),('gcu_stain',0,['G2'],0),('fcu',0,['F2'],0),('gcu',0,['G3'],0),
('fcu_phone',0,['F3'],0),('photo',0,[],1.4),('gcu_smile',0,['G4'],0),('chat',0,['F4'],0),('two_shout',0,['G5'],0.3),
('fcu_shh',0,['F5'],0),('tam_cry',0,['T1'],0),('gcu_panic',0,['G6'],0),('fcu',0,['F6'],0),('gcu_plead',0,['G7'],0),
('two_think',0,['F7'],0),('two_rise',0,[],1.9),('tam_shock',0,[],0.9),('tam_angry',0,['T2'],0),('two_fall',0,['G8'],0.3),
('fcu_shrug',0,['F8'],0),('tam_note',0,['T3'],0.9)]
speech=sum(D[l] for s in SEQ for l in s[2]); beats=sum(s[1]+s[3] for s in SEQ)
ngap=len(SEQ)-1
g=(60-speech-beats)/ngap
print('gap',round(g,3))
t=0; shots=[]; lines=[]
for i,(k,pre,ls,post) in enumerate(SEQ):
    t0=t; t+=pre
    for l in ls:
        lines.append(dict(id=l,who=l[0],t0=round(t,3),t1=round(t+D[l],3),text=TXT[l])); t+=D[l]
    t+=post
    if i<ngap: t+=g
    shots.append(dict(id=str(i),kind=k,t0=round(t0,3),t1=round(t,3)))
shots[-1]['t1']=60.0
# фото-вставка начинается на словах «Я твою фотку» внутри F3
f3=[l for l in lines if l['id']=='F3'][0]
for s in shots:
    if s['kind']=='fcu_phone': s['t1']=round(f3['t0']+2.35,3)
    if s['kind']=='photo': s['t0']=round(f3['t0']+2.35,3)
json.dump(dict(dur=60.0,shots=shots,lines=lines),open('timeline.json','w'),ensure_ascii=False,indent=0)
# огибающие для липсинка
env={}
for l in lines:
    x,sr=sf.read(f"voice/{l['id']}.wav"); hop=sr//60
    r=np.array([np.sqrt(np.mean(x[k:k+hop]**2)) for k in range(0,len(x)-hop,hop)])
    r=np.convolve(r,np.ones(3)/3,'same'); r=r/(r.max()+1e-9)
    env[l['id']]=[round(float(v),3) for v in r]
json.dump(env,open('env.json','w'))
for s in shots: print(s)
