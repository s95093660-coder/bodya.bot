# Сведение: голос рассказчика + звук мема (voice.wav) + шумы (sfx.wav) + песня на фоне (приглушается под голос, пауза 37,35–39,2 с)
# → kovarnaya_luzha.mp4 (54,1 с без баннера). Затем banner.sh вставляет баннер → 60 с.
set -e
cd "$(dirname "$0")"
S=/tmp/claude-0/s/310509396446/scratchpad/lz/o60
U=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc
SONG=$U/da7b6d2c-v12044gd0000d58c74nog65mv7onfkb0.mp4
D=54.1
ffmpeg -y -v error -i $SONG -i $S/voice.wav -i $S/sfx.wav -filter_complex "\
[0:a]atrim=start=13.8,asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,aloop=loop=-1:size=2e9,atrim=0:$D,loudnorm=I=-24:TP=-2,volume='if(between(t,37.3,39.2),0.04,1)':eval=frame,afade=t=in:st=0:d=0.4,afade=t=out:st=53.3:d=0.8[m];\
[1:a]aformat=channel_layouts=stereo,asplit=2[vo][sc];\
[m][sc]sidechaincompress=threshold=0.02:ratio=7:attack=15:release=400[md];\
[2:a]aformat=channel_layouts=stereo,volume=0.8[sx];\
[vo]volume=1.7,highpass=f=80,equalizer=f=3000:t=q:w=1.2:g=2.5[vv];[vv][md][sx]amix=inputs=3:normalize=0,atrim=0:$D,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 $S/mix.wav
printf "file '%s'\n" $S/p1.mp4 $S/p2.mp4 $S/p3.mp4 $S/p4.mp4 $S/p5.mp4 $S/p6.mp4 > $S/list.txt
ffmpeg -y -v error -f concat -safe 0 -i $S/list.txt -i $S/mix.wav -map 0:v -map 1:a -c:v libx264 -preset medium -crf 21 -pix_fmt yuv420p -c:a aac -b:a 192k -t $D kovarnaya_luzha.mp4
ffprobe -v error -show_entries format=duration,size -of csv=p=0 kovarnaya_luzha.mp4
