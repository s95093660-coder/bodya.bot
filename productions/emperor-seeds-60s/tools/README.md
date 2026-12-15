# Final assembly (the client's banner is not in the repository)

    uv run tools/keyban.py RubUP-Gifts-hevc-alpha-sound_2_3.mov ban_key.mov 1118 588   # key the black surround, panel = 480 px (25 % of 1920)
    ffmpeg -i out/reel/video_9x16.mp4 -i ban_key.mov -i ban_key.mov -i reel/audio/mix.wav -filter_complex \
      "[1:v]format=rgba,setpts=PTS-STARTPTS+28.18/TB[b1];[2:v]format=rgba,setpts=PTS-STARTPTS+50.28/TB[b2];\
       [0:v][b1]overlay=-19:706:eof_action=pass[v1];[v1][b2]overlay=-19:706:eof_action=pass,format=yuv420p[v]" \
      -map "[v]" -map 3:a -c:v libx264 -crf 17 -r 30 -c:a aac -b:a 192k -t 72.2 -movflags +faststart out/reel/final.mp4

## TikTok cover

`tools/cover/grab.mjs OUTDIR t…` renders clean frames (captions off via `window.NOSUBS`) at film times;
`tools/cover/compose.mjs top.png bottom.png out.png` lays out the TikTok cover; `compose_yt.mjs frame.png out.png` the YouTube Shorts one. Details and the caption text: `reel/docs/social.md`.
