# Сведение: голос + музыка (приглушается под голос) + шумы → mix.wav (51.82 с, −14 LUFS)
set -e
S=/tmp/claude-0/s/310509396446/scratchpad/sv
ffmpeg -y -v error -i $S/voice.wav -i $S/music.wav -i $S/sfx.wav -filter_complex "\
[0:a]apad=whole_dur=51.82,aformat=channel_layouts=stereo,volume=1.9[v0];[v0]asplit=3[vo][sc1][sc2];\
[1:a]volume=0.9[m];[m][sc1]sidechaincompress=threshold=0.02:ratio=7:attack=20:release=300[md];\
[2:a]volume=0.85[s];[s][sc2]sidechaincompress=threshold=0.04:ratio=3:attack=10:release=250[sd];\
[vo][md][sd]amix=inputs=3:normalize=0,atrim=0:51.82,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 $S/mix.wav
ffmpeg -v info -i $S/mix.wav -af ebur128=framelog=quiet -f null - 2>&1 | grep -E "^\s+I:" | head -1
