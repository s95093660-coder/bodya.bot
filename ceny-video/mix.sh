set -e
cd /tmp/claude-0/s/310509396446/scratchpad
D=65.6
VO="01:0.3 02:4.75 03:8.5 04:16.0 06:25.15 05:27.6 07:31.9 08:35.4 09:38.3 10:42.1 11:46.6 12:50.2 13:51.6 14:57.0 15:62.4"
IN=""; F=""; i=0
for p in $VO; do n=${p%%:*}; s=${p##*:}; ms=$(python3 -c "print(int($s*1000))"); v=1; case $n in 02|06|10) v=0.85;; 11) v=1.2;; esac; IN="$IN -i cvo/f/$n.wav"; F="$F[$i]adelay=$ms|$ms,volume=$v[v$i];"; i=$((i+1)); done
L=""; for j in $(seq 0 $((i-1))); do L="$L[v$j]"; done
ffmpeg -y -v error $IN -filter_complex "$F${L}amix=inputs=$i:normalize=0,apad=whole_dur=$D,atrim=0:$D" -ar 48000 -ac 2 c_voice.wav
ffmpeg -y -v error -i c_mus.wav -i c_voice.wav -i c_sfx.wav -filter_complex "\
[0:a]aresample=48000,volume=0.55,afade=t=out:st=64.6:d=1.0[m];\
[1:a]asplit=3[vo][sc1][sc2];\
[m][sc1]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=300[md];\
[2:a]aresample=48000,volume=0.7[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[vo]volume=1.7[vv];[vv][md][sd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 -ac 2 c_mix.wav
ffmpeg -v info -i c_mix.wav -af ebur128 -f null - 2>&1 | grep -A3 "Integrated" | head -4
