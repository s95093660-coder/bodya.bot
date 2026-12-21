# Таймлайн «Самой коварной лужи»: куда ставится каждая фраза рассказчика и мем (секунды ролика без баннера), субтитры по словам.
import json
W = json.load(open('nar_words.json'))
DUR, BANNER = 54.1, 24.6
# (начало фразы в файле озвучки, конец, время в ролике)
PL = [(0.0, 8.1, 0.3), (8.4, 16.4, 8.6), (16.5, 24.3, 16.8), (24.55, 29.1, 33.0), (29.3, 32.95, 39.2), (33.05, 38.7, 44.2), (38.9, 42.1, 50.4)]
MEME = 24.7  # мем 0–8,1 с целиком
lines, subs = [], []
for a, b, c in PL:
    FIX = {'еще': 'ещё', 'все.': 'всё.', 'все': 'всё', 'лед': 'лёд', 'вот': 'вот…'}
    ws = [[FIX.get(w.lower(), w) if w.lower() in FIX and w[0].islower() else (FIX[w.lower()].capitalize() if w.lower() in FIX else w), max(s, e - 0.55) - a + c, e - a + c] for w, s, e in W if a < e <= b + 0.05]
    lines.append({'a': a, 'b': b, 'c': c, 'end': ws[-1][2]})
    ch = []
    for i, w in enumerate(ws):
        ch.append(w)
        txt = ' '.join(x[0] for x in ch).replace(' -', '-')
        nxt = len(txt) + 1 + len(ws[i + 1][0]) if i + 1 < len(ws) else 99
        if len(txt) >= 14 or nxt > 19 or w[0][-1] in '.,!?' or w is ws[-1]:
            subs.append({'t': ch[0][1], 'e': ch[-1][2], 'txt': txt.replace('...', '…').upper()}); ch = []
for i, s in enumerate(subs):  # держим субтитр до следующего, если пауза короткая
    if i + 1 < len(subs) and subs[i + 1]['t'] - s['e'] < 0.5: s['e'] = subs[i + 1]['t']
    else: s['e'] += 0.25
subs += [{'t': MEME + 0.0, 'e': MEME + 2.05, 'txt': 'ДАВАЙ, ПРЫГАЙ!', 'meme': 1}, {'t': MEME + 2.9, 'e': MEME + 4.25, 'txt': 'ОТХОДИТЕ, РЕБЯТА!', 'meme': 1}]
json.dump({'dur': DUR, 'banner': BANNER, 'meme': MEME, 'lines': lines, 'subs': sorted(subs, key=lambda s: s['t'])}, open('timeline.json', 'w'), ensure_ascii=False, indent=0)
for s in sorted(subs, key=lambda s: s['t']): print(f"{s['t']:6.2f}-{s['e']:6.2f} {s['txt']}")
print([round(l['end'], 2) for l in lines])
