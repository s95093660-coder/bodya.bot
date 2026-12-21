# Сведение с песней пользователя вместо синтезированной музыки: голос + эффекты + песня → tm_mix_song.wav
set -e
cd /tmp/claude-0/s/310509396446/scratchpad
SONG=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/ac20b721-v26044gc0000dbod74vog65rhg5lk050.mp4
ffmpeg -y -v error -i $SONG -i tm_voice.wav -i tm_sfx.wav -filter_complex "\
[0:a]atrim=start=10.8,asetpts=PTS-STARTPTS,aresample=48000,loudnorm=I=-26:TP=-2,atrim=0:68.5,\
volume='if(between(t,16.25,16.75)+between(t,27.5,29.5)+between(t,43.0,44.0)+between(t,57.0,58.0)+gte(t,64.6),0,if(between(t,44.0,57.0),0.45,if(lt(t,4.5),1.6,1)))':eval=frame,afade=t=in:st=0:d=0.3[m];\
[1:a]asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.015:ratio=14:attack=15:release=300[md];\
[2:a]volume=0.75[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[vo]volume=1.7[vv];[vv][md][sd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 tm_mix_song.wav
ffmpeg -y -v error -i /home/user/bodya.bot/timer-video/timer.mp4 -i tm_mix_song.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k tm_song.mp4
echo MIXED
