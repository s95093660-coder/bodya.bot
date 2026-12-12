# Баннер RubUP: две вставки по 6.1 с на стоп-кадрах (19.5 и 37.8) поверх версии с песней
set -e
cd /tmp/claude-0/s/310509396446/scratchpad
MOV=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/39bb60ae-RubUP-Gifts-hevc-alpha-sound_2_2.mov
SRC=/tmp/claude-0/s/310509396446/scratchpad/tm_song.mp4
OUT=/home/user/bodya.bot/timer-video/timer_banner.mp4
B1=19.5; B2=37.8; BD=6.1
ffmpeg -y -v error -ss 19.45 -i $SRC -frames:v 1 tfz1.png
ffmpeg -y -v error -ss 37.75 -i $SRC -frames:v 1 tfz2.png
ffmpeg -y -v error -i $SRC -loop 1 -framerate 60 -t $BD -i tfz1.png -loop 1 -framerate 60 -t $BD -i tfz2.png -i $MOV -i banner60.mkv -filter_complex "\
[3:v]fps=60,scale=1242:-2,crop=1080:ih,format=rgba,colorkey=0x000000:0.025:0.02,trim=0:$BD,setpts=PTS-STARTPTS,split[bn1][bn2];\
[4:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=$BD,atrim=0:$BD,asplit[ba1][ba2];\
[1:v]eq=brightness=-0.08,format=yuva420p[f1];[f1][bn1]overlay=0:(H-h)/2:shortest=1,fps=60,format=yuv420p[vb1];\
[2:v]eq=brightness=-0.08,format=yuva420p[f2];[f2][bn2]overlay=0:(H-h)/2:shortest=1,fps=60,format=yuv420p[vb2];\
[0:v]split=3[s1][s2][s3];[0:a]aresample=48000,asplit=3[t1][t2][t3];\
[s1]trim=0:$B1,setpts=PTS-STARTPTS[v1];[t1]atrim=0:$B1,asetpts=PTS-STARTPTS[a1];\
[s2]trim=$B1:$B2,setpts=PTS-STARTPTS[v2];[t2]atrim=$B1:$B2,asetpts=PTS-STARTPTS[a2];\
[s3]trim=start=$B2,setpts=PTS-STARTPTS[v3];[t3]atrim=start=$B2,asetpts=PTS-STARTPTS[a3];\
[v1][a1][vb1][ba1][v2][a2][vb2][ba2][v3][a3]concat=n=5:v=1:a=1[v][a]" -map "[v]" -map "[a]" -r 60 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k $OUT
ffprobe -v error -show_entries stream=codec_type,duration,r_frame_rate,width,height -of csv=p=0 $OUT
for t in 23 42; do ffmpeg -v error -y -ss $t -i $OUT -frames:v 1 -vf scale=270:480 tb_$t.png; done
ffmpeg -v error -y -i tb_23.png -i tb_42.png -filter_complex hstack tb.png
ffmpeg -i $OUT -af ebur128 -f null - 2>&1 | grep -A1 "Integrated" | tail -1
echo DONE
