#!/usr/bin/env bash
# Final assembly: lay the client's RubUP banner (HEVC with alpha + sound, 1920x1008) over the rendered
# picture at both ad breaks and mux the mastered mix. Run from productions/giant-python-60s after
# render.mjs --video-only, build_audio.py, sfx.mjs and mix.mjs --no-mux.
#   FFMPEG=/path/to/ffmpeg reel/finish.sh BANNER.mov [video] [mix] [out]
# FFMPEG must decode the HEVC alpha layer (a 2025+ build); older ones show a black box.
set -euo pipefail
FF=${FFMPEG:-ffmpeg}
B=$1; V=${2:-out/reel/video_9x16.mp4}; A=${3:-reel/audio/mix.wav}; O=${4:-out/reel/final.mp4}
T1=31.22; T2=54.41   # film.js BREAKS
Y=746                # strip centred at 53.6 % of the frame height, where the original ran its ads
"$FF" -hide_banner -loglevel error -y -i "$V" -i "$B" -i "$B" -i "$A" -filter_complex \
  "[1:v]scale=1080:-2,format=rgba,setpts=PTS-STARTPTS+$T1/TB[b1];[2:v]scale=1080:-2,format=rgba,setpts=PTS-STARTPTS+$T2/TB[b2];\
[0:v][b1]overlay=0:$Y:eof_action=pass[v1];[v1][b2]overlay=0:$Y:eof_action=pass,format=yuv420p[v]" \
  -map "[v]" -map 3:a -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -r 30 \
  -c:a aac -b:a 256k -movflags +faststart -t 100.2 "$O"
echo "$O"
