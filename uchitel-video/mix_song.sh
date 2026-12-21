# Версия с песней пользователя вместо синтезированного фортепиано: голос + шумы + песня (+ тромбон из music.wav в финале) → mix_song.wav
set -e
S=/tmp/claude-0/s/310509396446/scratchpad/uv
SONG=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/ac20b721-v26044gc0000dbod74vog65rhg5lk050.mp4
ffmpeg -y -v error -i $SONG -i $S/voice.wav -i $S/sfx.wav -i $S/music.wav -filter_complex "\
[0:a]atrim=start=10.8,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-26:TP=-2,atrim=0:66.6,\
volume='if(between(t,17.25,18.45)+gte(t,65.05),0,if(lt(t,4.5),1.5,1))':eval=frame,afade=t=in:st=0:d=0.3[m];\
[1:a]apad=whole_dur=66.6,aformat=channel_layouts=stereo,asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.015:ratio=14:attack=15:release=300[md];\
[2:a]aformat=channel_layouts=stereo,volume=0.85[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[3:a]aformat=channel_layouts=stereo,volume='if(gte(t,64.95),0.9,0)':eval=frame[tr];\
[vo]volume=1.8[vv];[vv][md][sd][tr]amix=inputs=4:normalize=0,atrim=0:66.6,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 $S/mix_song.wav
ffmpeg -y -v error -i uchitel.mp4 -i $S/mix_song.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest $S/uchitel_song.mp4
echo MIXED
