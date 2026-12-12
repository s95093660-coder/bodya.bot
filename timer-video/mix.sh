# Сведение: голос + эффекты + синтезированная музыка → tm_mix.wav (в scratchpad)
set -e
cd /tmp/claude-0/s/310509396446/scratchpad
ffmpeg -y -v error -i tm_voice.wav -i tm_sfx.wav -i tm_mus.wav -filter_complex "\
[0:a]asplit=3[vo][sc1][sc2];\
[2:a]volume=0.55[m];[m][sc1]sidechaincompress=threshold=0.015:ratio=14:attack=15:release=300[md];\
[1:a]volume=0.8[sx];[sx][sc2]sidechaincompress=threshold=0.05:ratio=3:attack=10:release=250[sd];\
[vo]volume=1.7[vv];[vv][md][sd]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.84:level=false" -ar 48000 -ac 2 tm_mix.wav
echo MIXED
