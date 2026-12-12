# Сведение: песня пользователя + голос + SFX → t_mix.wav (в scratchpad)
set -e
cd /tmp/claude-0/s/310509396446/scratchpad
SONG=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/ac20b721-v26044gc0000dbod74vog65rhg5lk050.mp4
D=79.5
ffmpeg -y -v error -i $SONG -i t_voice.wav -i t_sfx.wav -filter_complex "\
[0:a]atrim=start=10.8,asetpts=PTS-STARTPTS,aresample=48000,loudnorm=I=-26:TP=-2,atrim=0:$D,\
volume='if(lt(t,4.9),2.2,if(between(t,64.6,65.8),0,if(between(t,65.8,69.2),0.25,if(between(t,33.0,38.8),0.55,1))))':eval=frame,afade=t=in:st=0:d=0.3,afade=t=out:st=78.0:d=1.5[m];\
[1:a]asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.02:ratio=12:attack=20:release=350[md];\
[2:a]volume=0.75[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[vo]volume=1.6[vv];[vv][md][sd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 t_mix.wav
echo MIXED
