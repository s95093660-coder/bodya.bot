# Озвучка «Рыцарь»: режет исходники ElevenLabs (narr/knight/timka.mp3), ускоряет, раскладывает по таймлайну.
# python3 voice.py <dir> <out.wav> <timeline.json>
import numpy as np, wave, sys, subprocess, json
SR = 48000
# пословная разметка ElevenLabs (слово, начало в исходнике)
AL = {
 'narr': """Этот 0.08|мальчик 0.4|победил 0.88|непобедимого 1.32|рыцаря. 2.08|Деревянным 2.96|мечом. 3.68|Сэр 4.72|Громбальд 5.04|не 5.68|проигрывал 5.92|никогда. 6.48|Сто 7.44|турниров 7.68|— 8.48|сто 8.64|побед. 8.8|Толпа 9.52|его 10.0|обожала. 10.32|Правда, 11.36|видел 12.0|он 12.32|её 12.48|не 12.64|очень. 12.88|И 13.6|тут 13.8|на 14.08|арену 14.24|вышел 14.56|Тимка. 14.96|Оруженосец. 15.68|Все 16.88|засмеялись. 17.2|Бой 18.32|начался. 18.56|Мимо! 19.44|Ещё 20.08|раз 20.48|мимо! 20.72|А 21.36|деревянный 21.52|меч 22.08|рыцарь 22.4|даже 22.76|не 22.96|заметил. 23.12|Но 24.071|Тимка 24.32|заметил 25.04|другое. 25.52|Через 26.4|такую 26.68|щёлку 27.2|рыцарь 27.6|почти 28.08|ничего 28.4|не 28.8|видит. 28.96|Вообще 29.68|ничего. 30.2|А 30.96|ещё 31.2|у 31.68|него 31.76|был 32.0|очень 32.32|длинный 32.72|плащ. 33.2|Тимка 33.99|побежал 34.36|по 34.8|кругу. 34.92|Круг. 35.6|Ещё 36.24|круг. 36.64|И 37.28|непобедимый 37.36|рыцарь 38.08|стал 38.48|рулетом. 38.8|Тык. 39.6|Сто 40.4|первый 40.72|турнир. 41.04|Первое 41.84|поражение. 42.32|Шлем, 43.347|конечно, 43.76|был 44.133|на 44.32|вырост. 44.48""",
 'knight': """Деревянным 0.24|мечом? 1.08|Хо-хо-хо! 2.853|Честная 4.56|победа, 5.2|малыш. 5.6|Держи. 6.4""",
 'timka': """Сэр 0.222|Громбальд! 0.48|Я 1.52|вызываю 1.68|вас! 2.2|Я 3.04|здесь! 3.36|Ой… 4.533|А 5.2|где 5.36|все? 5.6""",
}
AL = {k: [(w.rsplit(' ', 1)[0], float(w.rsplit(' ', 1)[1])) for w in v.split('|')] for k, v in AL.items()}
SEG = {  # id: (источник, начало, конец)
 'N1': ('narr', 0.0, 2.68), 'N2': ('narr', 2.86, 4.42), 'N3': ('narr', 4.62, 7.32), 'N4': ('narr', 7.36, 9.46), 'N5': ('narr', 9.46, 11.22),
 'N6': ('narr', 11.24, 13.46), 'N7': ('narr', 13.5, 16.74), 'T1': ('timka', 0.15, 2.7), 'N8': ('narr', 16.8, 18.18), 'K1': ('knight', 0.16, 4.42),
 'N9': ('narr', 18.2, 19.4), 'N10': ('narr', 19.4, 20.06), 'N11': ('narr', 20.06, 21.3), 'N12': ('narr', 21.32, 23.92),
 'N13': ('narr', 23.98, 26.38), 'N14': ('narr', 26.38, 29.63), 'N15': ('narr', 29.64, 30.93), 'N16': ('narr', 30.94, 33.95),
 'T2': ('timka', 2.95, 3.98), 'N17': ('narr', 33.96, 35.55), 'N18': ('narr', 35.56, 37.22), 'N19': ('narr', 37.23, 39.58),
 'N20': ('narr', 39.58, 40.36), 'N21': ('narr', 40.37, 43.32), 'K2': ('knight', 4.46, 7.04), 'T3': ('timka', 4.45, 6.08), 'N22': ('narr', 43.32, 45.04),
}
TEMPO = {'narr': 1.16, 'knight': 1.1, 'timka': 1.06}
ORDER = [('N1', 0.15), ('N2', 0.12), ('N3', 0.35), ('N4', 0.2), ('N5', 0.25), ('N6', 0.3), ('N7', 0.35), ('T1', 0.12), ('N8', 0.2), ('K1', 0.1),
         ('N9', 0.3), ('N10', 0.45), ('N11', 0.5), ('N12', 0.4), ('N13', 0.5), ('N14', 0.15), ('N15', 0.5), ('N16', 0.4), ('T2', 0.15), ('N17', 0.05),
         ('N18', 0.3), ('N19', 0.3), ('N20', 0.55), ('N21', 1.7), ('K2', 0.3), ('T3', 2.3), ('N22', 1.5)]
def load(path, a, b, tempo):
    f = f'atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={b-a-0.04:.3f}:d=0.04,atempo={tempo:.4f},aresample={SR}'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-af', f, '-ac', '1', '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<i2').astype(float) / 32768
if __name__ == '__main__':
    d = sys.argv[1]; t = 0.0; tl = []; parts = []
    for name, gap in ORDER:
        src, a, b = SEG[name]; tp = TEMPO[src]; au = load(f'{d}/{src}.mp3', a, b, tp)
        au = au / (np.sqrt(np.mean(au[np.abs(au) > 0.02] ** 2)) + 1e-9) * (0.15 if src == 'narr' else 0.17)
        if name == 'N20': au *= 1.6  # шёпот «Тык» громче
        t += gap; st = t; t += len(au) / SR
        words = [[w, round(st + max(0, ws - a) / tp, 3)] for w, ws in AL[src] if a - 0.05 <= ws < b]
        tl.append({'id': name, 'who': src, 'start': round(st, 3), 'end': round(t, 3), 'words': words}); parts.append((st, au))
    dur = t + 1.9
    out = np.zeros(int(SR * dur) + SR)
    for st, au in parts: i = int(st * SR); out[i:i + len(au)] += au
    out = np.clip(out[:int(SR * dur)], -0.99, 0.99)
    with wave.open(sys.argv[2], 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype('<i2').tobytes())
    env = {}
    for (st, au), l in zip(parts, tl):
        e = env.setdefault(l['who'], np.zeros(int(dur * 30) + 2)); n = int(SR / 30)
        for k in range(len(au) // n): e[int(st * 30) + k] = max(e[int(st * 30) + k], np.sqrt(np.mean(au[k * n:(k + 1) * n] ** 2)))
    env = {k: [round(float(min(1, v / 0.22)), 2) for v in e] for k, e in env.items()}
    json.dump({'dur': round(dur, 2), 'lines': tl, 'env': env}, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
    for l in tl: print(f"{l['id']:4s} {l['start']:6.2f}–{l['end']:6.2f}  {' '.join(w for w, _ in l['words'])}")
    print('dur', round(dur, 2))
