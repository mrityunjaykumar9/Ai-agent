#!/usr/bin/env bash
# usage: make.sh story_name voices_dir work_dir   -> work_dir/story_name.mp4
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); name=$1; voices=$2; work=$3
py=${PYTHON:-python3}; story=$here/stories/$name
"$py" "$here/voice.py" "$story.json" "$voices" "$work"
rm -rf "$work/frames"
"$py" "$here/audio.py" "$story.json" "$work" &
audio=$!
node "$here/render.js" "$story.js" "$work/timing.json" "$work/frames"
wait $audio
# One fixed gain to YouTube's -14 LUFS, then a peak limiter
lufs=$(ffmpeg -hide_banner -nostats -i "$work/mix.wav" -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
gain=$(awk "BEGIN{print -14 - ($lufs)}")
ffmpeg -y -loglevel error -framerate 30 -i "$work/frames/f%05d.jpg" -i "$work/mix.wav" \
  -af "volume=${gain}dB,alimiter=limit=0.84:level=false,aresample=48000" \
  -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$work/$name.mp4"
echo "$work/$name.mp4"
