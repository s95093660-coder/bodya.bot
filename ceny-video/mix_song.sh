set -e
cd /tmp/claude-0/s/310509396446/scratchpad
SONG=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/ac20b721-v26044gc0000dbod74vog65rhg5lk050.mp4
D=65.6
MUTE="between(t,14.75,15.05)+between(t,24.75,25.05)+between(t,34.75,35.05)+between(t,44.95,46.6)+between(t,54.95,57.0)"
ffmpeg -y -v error -i $SONG -i c_voice.wav -i c_sfx.wav -filter_complex "\
[0:a]atrim=start=2.5,asetpts=PTS-STARTPTS,aresample=48000,loudnorm=I=-20:TP=-2,atrim=0:$D,\
volume='if($MUTE,0,if(between(t,57.0,62.3),0.6,1))':eval=frame,afade=t=out:st=64.4:d=1.2[m];\
[1:a]asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=350[md];\
[2:a]aresample=48000,volume=0.7[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[vo]volume=1.6[vv];[vv][md][sd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 c_mix_song.wav
ffmpeg -y -v error -i cA.mp4 -i cB.mp4 -i c_mix_song.wav -filter_complex "[0:v][1:v]concat=n=2:v=1:a=0[v]" -map "[v]" -map 2:a -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -r 60 -c:a aac -b:a 192k -shortest c_song.mp4
