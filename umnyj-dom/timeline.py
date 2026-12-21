import json, numpy as np, soundfile as sf
D=json.load(open('voice/dur.json'))
TXT={'D1':'Лицо не распознано.','G1':'Как не распознано?! Вот же оно!','D2':'Распознано: обои. Добро пожаловать, обои.',
'G2':'Я не обои! Я Гоша! Я тут хозяин!','G3':'Один… два… Да что ж такое!','D4':'Обнаружена пыль. Крупная.','G5':'Я не пыль!',
'G6':'Домик, включи свет!','D5':'Включаю свет.','G7':'В холодильнике?!','D6':'Там вам будет уютнее.',
'D7':'Вес — ноль. Поздравляю! Вы достигли цели.','D8':'Температура: плюс четыре. Вы — йогурт?','G9':'Я — ГОША!',
'G10':'Включи футбол.','D9':'Рекомендую: «Как выгнать привидение. Десять способов».',
'D10':'С возвращением, Артём! Вы прекрасно выглядите.','G11':'А мне ты так хоть раз говорила?!',
'D11':'Посторонний объект. Рекомендую проветрить.','A1':'О. Вы, наверное, привидение. Риелтор предупреждал.',
'G12':'Какой риелтор?! Это МОЯ квартира!','A2':'Была. Я её купил. Со скидкой. За вас.',
'G13':'Три года был мёртвым… А теперь ещё и бездомный.'}
SEQ=[('hook',0.35,['D1'],0),('land_wide',0,['G1'],0),('scan',0,['D2'],0),('land_shout',0,['G2'],0),('keypad',0,['G3'],0),
('wall_dive',0.95,[],0),('room_wall',0,['D4','G5'],0.45),('room_cmd',0,['G6'],0),('fridge',0,['D5','G7','D6'],0),
('scale',0.45,['D7'],0),('thermo',0,['D8','G9'],0),('sofa_tv',0.25,['D9'],0),('artem_door',0.75,['D10'],0),
('gosha_jealous',0,['G11'],0),('window',0,['D11'],0.3),('artem_talk',0,['A1'],0),('gosha_furious',0,['G12'],0),
('artem_talk2',0,['A2'],0),('vac_push',0.95,[],0),('stairs',0.2,['G13'],1.25)]
speech=sum(D[l] for s in SEQ for l in s[2]); beats=sum(s[1]+s[3] for s in SEQ)
nl=sum(len(s[2]) for s in SEQ); ng=nl-1
g=(60-speech-beats)/ng
print('speech',speech,'beats',beats,'gap',round(g,3))
t=0; shots=[]; lines=[]; first=True
for i,(k,pre,ls,post) in enumerate(SEQ):
    t0=t; t+=pre
    for l in ls:
        if not first: t+=g
        first=False
        lines.append(dict(id=l,who=l[0],t0=round(t,3),t1=round(t+D[l],3),text=TXT[l])); t+=D[l]
    t+=post
    shots.append(dict(id=str(i),kind=k,t0=round(t0,3),t1=round(t,3)))
# склейки — в середине паузы между репликами
for a,b in zip(shots,shots[1:]):
    nxt=[l for l in lines if l['t0']>=b['t0']-1e-6]
    if b['t0']==a['t1'] and SEQ[int(b['id'])][1]==0 and nxt:
        pass
for i in range(1,len(shots)):
    shots[i]['t0']=shots[i-1]['t1']
shots[-1]['t1']=60.0
json.dump(dict(dur=60.0,shots=shots,lines=lines),open('timeline.json','w'),ensure_ascii=False,indent=0)
env={}
for l in lines:
    x,sr=sf.read(f"voice/{l['id']}.wav"); hop=sr//60
    r=np.array([np.sqrt(np.mean(x[k:k+hop]**2)) for k in range(0,len(x)-hop,hop)])
    r=np.convolve(r,np.ones(3)/3,'same'); r=r/(r.max()+1e-9)
    env[l['id']]=[round(float(v),3) for v in r]
json.dump(env,open('env.json','w'))
for s in shots: print(s['id'],s['kind'],s['t0'],s['t1'],round(s['t1']-s['t0'],2))
