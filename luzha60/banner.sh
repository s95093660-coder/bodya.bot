# Баннер «НейроСейл» (зелёный фон → хромакей) в середине ролика: стоп-кадр под баннером, ролик и музыка на паузе.
# Итог: 54,1 с ролика + 5,9 с баннера = 60,0 с. Момент вставки — timeline.json → banner (после «…лёд тоже решил кое-что сказать», перед звуком мема).
set -e
cd "$(dirname "$0")"
BAN=/root/.claude/uploads/5324b213-fe4a-5dec-8c35-bdf7f8296afc/484b756b-7518505003909192078.mp4
SRC=kovarnaya_luzha.mp4; OUT=kovarnaya_luzha_banner.mp4; TMP=/tmp/claude-0/s/310509396446/scratchpad/lz/o60
B=$(python3 -c "import json;print(json.load(open('timeline.json'))['banner'])"); BD=5.9
ffmpeg -y -v error -ss $(python3 -c "print($B-1/30)") -i $SRC -frames:v 1 $TMP/freeze.png
ffmpeg -y -v error -i $SRC -loop 1 -framerate 30 -t $BD -i $TMP/freeze.png -i $BAN -filter_complex "\
[0:v]split[va][vb];[0:a]aresample=48000,asplit[aa][ab];\
[va]trim=0:$B,setpts=PTS-STARTPTS[v0];[aa]atrim=0:$B,asetpts=PTS-STARTPTS,afade=t=out:st=$(python3 -c "print($B-0.04)"):d=0.04[a0];\
[vb]trim=start=$B,setpts=PTS-STARTPTS[v2];[ab]atrim=start=$B,asetpts=PTS-STARTPTS,afade=t=in:d=0.04[a2];\
[2:v]fps=30,scale=1080:1920,chromakey=0x00FE00:0.18:0.06,format=yuva420p[bk];\
[1:v]fps=30,eq=brightness=-0.06:saturation=0.85,format=yuv420p[fz];[fz][bk]overlay=0:0:shortest=1,format=yuv420p,trim=0:$BD,setpts=PTS-STARTPTS[v1];\
[2:a]aresample=48000,aformat=channel_layouts=stereo,apad=whole_dur=$BD,atrim=0:$BD,volume=0.9[a1];\
[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[v][a]" -map "[v]" -map "[a]" -r 30 -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -t 60 $OUT
ffprobe -v error -show_entries format=duration,size -of csv=p=0 $OUT
