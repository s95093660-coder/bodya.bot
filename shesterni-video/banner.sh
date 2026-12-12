# Баннер RubUP по условиям: ролик 51.8 с (< 1:10) → один баннер в середине. Середина 25.9 с, ближайшая пауза в речи и стык планов — 25.1 с
set -e
cd /tmp/claude-0/s/310509396446/scratchpad
MOV=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/39bb60ae-RubUP-Gifts-hevc-alpha-sound_2_2.mov
SRC=/tmp/claude-0/s/310509396446/scratchpad/sv/shesterni_song.mp4
OUT=/home/user/bodya.bot/shesterni-video/shesterni_banner.mp4
B1=25.1; BD=6.1
ffmpeg -y -v error -ss 25.05 -i $SRC -frames:v 1 sfz1.png
ffmpeg -y -v error -i $SRC -loop 1 -framerate 60 -t $BD -i sfz1.png -i $MOV -i banner60.mkv -filter_complex "\
[2:v]fps=60,scale=1242:-2,crop=1080:ih,format=rgba,colorkey=0x000000:0.025:0.02,trim=0:$BD,setpts=PTS-STARTPTS[bn1];\
[3:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=$BD,atrim=0:$BD[ba1];\
[1:v]eq=brightness=-0.08,format=yuva420p[f1];[f1][bn1]overlay=0:(H-h)/2:shortest=1,fps=60,format=yuv420p[vb1];\
[0:v]split=2[s1][s2];[0:a]aresample=48000,asplit=2[t1][t2];\
[s1]trim=0:$B1,setpts=PTS-STARTPTS[v1];[t1]atrim=0:$B1,asetpts=PTS-STARTPTS[a1];\
[s2]trim=start=$B1,setpts=PTS-STARTPTS[v2];[t2]atrim=start=$B1,asetpts=PTS-STARTPTS[a2];\
[v1][a1][vb1][ba1][v2][a2]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]" -r 60 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k $OUT
ffprobe -v error -show_entries stream=codec_type,duration,r_frame_rate,width,height -of csv=p=0 $OUT
for t in 24.9 28; do ffmpeg -v error -y -ss $t -i $OUT -frames:v 1 -vf scale=270:480 sb_$t.png; done
ffmpeg -v error -y -i sb_24.9.png -i sb_28.png -filter_complex hstack sb.png
ffmpeg -i $OUT -af ebur128 -f null - 2>&1 | grep -A1 "Integrated" | tail -1
echo DONE
