#!/bin/bash
# يجمّع رحلة ظ (عُمان: من مسندم إلى ظفار): الفيلم من road_1..6 (crf 30) والمقاطع sad/happy (crf 28)، 540×958
# مثل ر ود: كل مقطع مشاعر يحتفظ بصوته هو (الشفاه تتحرك معه)، بمستوى موحّد: الفرح −16 LUFS والحزن −20
# يُقصّ كل مقطع إلى 540×958 قبل الدمج بلا مطّ (الدقّة الأصلية مختلطة 704×1248 و704×1280)
# التشغيل من جذر المشروع: bash prototypes/assets/zah/build.sh
set -euo pipefail
cd "$(dirname "$0")"
OUT=../journeys/ظ
mkdir -p "$OUT"
FIT="scale=540:958:force_original_aspect_ratio=increase,crop=540:958,setsar=1"
mean(){ ffmpeg -hide_banner -i "$1" -af volumedetect -vn -f null - 2>&1 | grep -oE 'mean_volume: [-0-9.]+' | grep -oE '[-0-9.]+$'; }
lufs(){ ffmpeg -hide_banner -nostats -i "$1" -af ebur128 -vn -f null - 2>&1 | awk '/Summary/{s=1} s&&/I:/{print $2; exit}'; }
# الفيلم
ffmpeg -y -loglevel error $(for i in 1 2 3 4 5 6; do echo -i raw/road_$i.mp4; done) \
  -filter_complex "$(for i in 0 1 2 3 4 5; do echo -n "[$i:v]$FIT[v$i];"; done)$(for i in 0 1 2 3 4 5; do echo -n "[v$i][$i:a]"; done)concat=n=6:v=1:a=1[v][a]" \
  -map "[v]" -map "[a]" -c:v libx264 -crf 18 -c:a pcm_s16le raw/_film_tmp.mkv
G=$(awk "BEGIN{print -17-($(mean raw/_film_tmp.mkv))}")
ffmpeg -y -loglevel error -i raw/_film_tmp.mkv -vf "$FIT" -c:v libx264 -crf 30 -preset slow -pix_fmt yuv420p \
  -af "volume=${G}dB,alimiter=limit=0.98:level=disabled" -c:a aac -b:a 64k -ar 32000 -movflags +faststart "$OUT/film.mp4"
echo "film gain $G"
# المقاطع
# sad_1 مصدره sad_1_fixed.mp4 (النسخة المصحّحة)
src(){ if [ "$1" = sad_1 ]; then echo raw/sad_1_fixed.mp4; else echo "raw/$1.mp4"; fi; }
for k in sad happy; do
  if [ $k = happy ]; then T=-16; else T=-20; fi
  for i in 1 2 3 4 5 6; do
    G=$(awk "BEGIN{print $T-($(lufs "$(src ${k}_$i)"))}")
    ffmpeg -y -loglevel error -i "$(src ${k}_$i)" -vf "$FIT" -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p \
      -af "volume=${G}dB,alimiter=limit=0.9:level=disabled" -c:a aac -b:a 64k -ar 32000 -movflags +faststart "$OUT/${k}_$i.mp4"
    echo "${k}_$i gain $G"
  done
done
du -sh "$OUT"
