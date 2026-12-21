# Голос + песня пользователя на фоне (приглушается под речь, пауза 55.5–59.6) + шумы → mix.wav
set -e
S=/tmp/claude-0/s/310509396446/scratchpad/rv
SONG=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/da7b6d2c-v12044gd0000d58c74nog65mv7onfkb0.mp4
D=63.82
ffmpeg -y -v error -i $SONG -i $S/voice.wav -i $S/sfx.wav -filter_complex "\
[0:a]atrim=start=13.8,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-24:TP=-2,atrim=0:$D,\
volume='if(between(t,55.6,59.55),0.0,if(between(t,55.3,55.6),(55.6-t)/0.3,if(between(t,59.55,59.9),(t-59.55)/0.35,1)))':eval=frame,afade=t=in:st=0:d=0.4,afade=t=out:st=$(echo "$D-1.2"|bc):d=1.2[m];\
[1:a]apad=whole_dur=$D,aformat=channel_layouts=stereo,asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.015:ratio=10:attack=15:release=350[md];\
[2:a]aformat=channel_layouts=stereo,volume=0.9[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[vo]volume=1.8[vv];[vv][md][sd]amix=inputs=3:normalize=0,atrim=0:$D,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 $S/mix.wav
echo MIXED
