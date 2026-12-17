# Голос + песня пользователя на фоне (приглушается под речь) + шумы → mix.wav, затем сборка basseyn.mp4
set -e
S=/tmp/claude-0/s/310509396446/scratchpad/bs/out
SONG=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/da7b6d2c-v12044gd0000d58c74nog65mv7onfkb0.mp4
D=$(python3 -c "import json;print(json.load(open('timeline.json'))['dur'])")
FO=$(python3 -c "import json,numpy as n;K=json.load(open('timeline.json')).get('map',[[0,0],[60,60]]);print(round(float(n.interp(53.6,[a for a,b in K],[b for a,b in K])),2))")
ffmpeg -y -v error -i $SONG -i $S/voice.wav -i $S/sfx.wav -filter_complex "\
[0:a]atrim=start=13.8,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-24:TP=-2,atrim=0:$D,afade=t=in:st=0:d=0.4,afade=t=out:st=$FO:d=0.4[m];\
[1:a]apad=whole_dur=$D,aformat=channel_layouts=stereo,asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.02:ratio=6:attack=15:release=400[md];\
[2:a]aformat=channel_layouts=stereo,volume=0.7[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=2.5:attack=10:release=250[sd];\
[vo]volume=1.8,highpass=f=90,equalizer=f=3000:t=q:w=1.2:g=3[vv];[vv][md][sd]amix=inputs=3:normalize=0,atrim=0:$D,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 $S/mix.wav
printf "file '%s'\n" $S/p1.mp4 $S/p2.mp4 $S/p3.mp4 > $S/list.txt
ffmpeg -y -v error -f concat -safe 0 -i $S/list.txt -i $S/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest basseyn.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 basseyn.mp4
