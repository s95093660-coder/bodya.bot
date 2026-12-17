# Голос + песенка «Петрик» из клипа пользователя (4 вставки, как в референсе) + песня на фоне (приглушается под голос) + шумы → mix.wav → petrik.mp4
set -e
cd "$(dirname "$0")"
S=/tmp/claude-0/s/310509396446/scratchpad/pt/out
U=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc
SONG=$U/da7b6d2c-v12044gd0000d58c74nog65mv7onfkb0.mp4
PET=$U/5713ed1b-export_1797488073032.mov
D=$(python3 -c "import json;print(json.load(open('timeline.json'))['dur'])")
# дорожка песенки: куски клипа в моменты вставок
python3 - <<PY
import json, subprocess, numpy as np, wave
SR = 48000; tl = json.load(open('timeline.json')); D = tl['dur']
x = np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','$PET','-vn','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout, np.float32).reshape(-1, 2)
o = np.zeros((int(SR * D), 2), np.float32)
for s in [s for s in tl['songs'] if s['d'] > 0]:
    a = int(s['off'] * SR); n = int(s['d'] * SR); c = x[a:a + n].copy(); fi, fo = int(0.03 * SR), int(0.18 * SR); c[:fi] *= np.linspace(0, 1, fi)[:, None]; c[-fo:] *= np.linspace(1, 0, fo)[:, None]
    i = int(s['t'] * SR); o[i:i + len(c)] += c[:len(o) - i]
o = o / np.abs(o).max() * 0.95
with wave.open('$S/pet.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((o * 32767).astype('<i2').tobytes())
PY
ffmpeg -y -v error -i $SONG -i $S/voice.wav -i $S/sfx.wav -i $S/pet.wav -filter_complex "\
[0:a]atrim=start=13.8,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,aloop=loop=-1:size=2e9,atrim=0:$D,loudnorm=I=-24:TP=-2,afade=t=in:st=0:d=0.4,afade=t=out:st=$(python3 -c "print($D-0.5)"):d=0.5[m];\
[1:a]apad=whole_dur=$D,aformat=channel_layouts=stereo,asplit=2[vo][v2];\
[3:a]aformat=channel_layouts=stereo,loudnorm=I=-16:TP=-2,asplit=2[pt][p2];[v2][p2]amix=inputs=2:normalize=0[sc0];[sc0]asplit=2[sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.02:ratio=7:attack=15:release=400[md];\
[2:a]aformat=channel_layouts=stereo,volume=0.7[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=2.5:attack=10:release=250[sd];\
[vo]volume=1.8,highpass=f=90,equalizer=f=3000:t=q:w=1.2:g=3[vv];[pt]volume=1.5[pp];[vv][pp][md][sd]amix=inputs=4:normalize=0,atrim=0:$D,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 $S/mix.wav
printf "file '%s'\n" $S/p1.mp4 $S/p2.mp4 $S/p3.mp4 $S/p4.mp4 > $S/list.txt
ffmpeg -y -v error -f concat -safe 0 -i $S/list.txt -i $S/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t $D petrik.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 petrik.mp4
