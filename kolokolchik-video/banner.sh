# Баннеры RubUP: B="t1 t2 ..." — паузы между фразами (середина каждой минуты), стоп-кадр под каждым баннером, ролик на паузе
set -e
cd /tmp/claude-0/s/310509396446/scratchpad
MOV=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/39bb60ae-RubUP-Gifts-hevc-alpha-sound_2_2.mov
SRC=/home/user/bodya.bot/kolokolchik-video/kolokolchik.mp4
OUT=/home/user/bodya.bot/kolokolchik-video/kolokolchik_banner.mp4
B=${B:?}; BD=6.1
read -ra T <<< "$B"; N=${#T[@]}
IN="-i $SRC"; F=""; CAT=""
F+="[0:v]split=$((N+1))$(for i in $(seq 0 $N); do printf '[s%d]' $i; done);[0:a]aresample=48000,asplit=$((N+1))$(for i in $(seq 0 $N); do printf '[t%d]' $i; done);"
prev=0; k=1
for i in $(seq 0 $((N-1))); do
  b=${T[$i]}; fz=$(python3 -c "print($b-0.03)")
  ffmpeg -y -v error -ss $fz -i $SRC -frames:v 1 kfz$i.png
  IN+=" -loop 1 -framerate 60 -t $BD -i kfz$i.png -i $MOV -i banner60.mkv"
  fi=$k; mi=$((k+1)); ai=$((k+2)); k=$((k+3))
  F+="[s$i]trim=$prev:$b,setpts=PTS-STARTPTS[v$i];[t$i]atrim=$prev:$b,asetpts=PTS-STARTPTS[a$i];"
  F+="[$mi:v]fps=60,scale=1242:-2,crop=1080:ih,format=rgba,colorkey=0x000000:0.025:0.02,trim=0:$BD,setpts=PTS-STARTPTS[bn$i];"
  F+="[$ai:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=$BD,atrim=0:$BD[ba$i];"
  F+="[$fi:v]eq=brightness=-0.08,format=yuva420p[f$i];[f$i][bn$i]overlay=0:(H-h)/2:shortest=1,fps=60,format=yuv420p[vb$i];"
  CAT+="[v$i][a$i][vb$i][ba$i]"; prev=$b
done
F+="[s$N]trim=start=$prev,setpts=PTS-STARTPTS[v$N];[t$N]atrim=start=$prev,asetpts=PTS-STARTPTS[a$N];"
CAT+="[v$N][a$N]concat=n=$((2*N+1)):v=1:a=1[v][a]"
ffmpeg -y -v error $IN -filter_complex "$F$CAT" -map "[v]" -map "[a]" -r 60 -c:v libx264 -preset medium -crf 22 -pix_fmt yuv420p -c:a aac -b:a 192k $OUT
ffprobe -v error -show_entries format=duration,size -of csv=p=0 $OUT
echo DONE
