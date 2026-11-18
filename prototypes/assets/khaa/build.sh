#!/bin/bash
# يجمّع رحلة الخاء: الفيلم من road_1..6 (crf 30) والمقاطع sad/happy (crf 28)، 540×958، الصوت بمتوسط −17dB
# التشغيل من جذر المشروع: bash prototypes/assets/khaa/build.sh
set -e
cd "$(dirname "$0")"
OUT=../journeys/خ
mkdir -p "$OUT"
mean(){ ffmpeg -hide_banner -i "$1" -af volumedetect -vn -f null - 2>&1 | grep -oE 'mean_volume: [-0-9.]+' | grep -oE '[-0-9.]+$'; }
# الفيلم
ffmpeg -y -loglevel error $(for i in 1 2 3 4 5 6; do echo -i raw/road_$i.mp4; done) \
  -filter_complex "$(for i in 0 1 2 3 4 5; do echo -n "[$i:v][$i:a]"; done)concat=n=6:v=1:a=1[v][a]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 18 -c:a pcm_s16le raw/_film_tmp.mkv
G=$(awk "BEGIN{print -17-($(mean raw/_film_tmp.mkv))}")
ffmpeg -y -loglevel error -i raw/_film_tmp.mkv -vf scale=540:958 -c:v libx264 -crf 30 -preset slow -pix_fmt yuv420p \
  -af "volume=${G}dB,alimiter=limit=0.98" -c:a aac -b:a 64k -ar 32000 -movflags +faststart "$OUT/film.mp4"
echo "film gain $G"
# المقاطع
for k in sad happy; do for i in 1 2 3 4 5 6; do
  G=$(awk "BEGIN{print -17-($(mean raw/${k}_$i.mp4))}")
  ffmpeg -y -loglevel error -i raw/${k}_$i.mp4 -vf scale=540:958 -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p \
    -af "volume=${G}dB,alimiter=limit=0.98" -c:a aac -b:a 64k -ar 32000 -movflags +faststart "$OUT/${k}_$i.mp4"
  echo "${k}_$i gain $G"
done; done
du -sh "$OUT"
