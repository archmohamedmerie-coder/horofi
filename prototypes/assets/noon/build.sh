#!/bin/bash
# يجمّع رحلة ن (تونس) بقالب الميم: الفيلم من raw/road_1..6 (crf 30) والمقاطع sad/happy (crf 28)، 540×958
# كل مقطع من raw/ بصوته، إلا sad_1 وhappy_4 وhappy_6 فمن raw/*_dub.mp4 (صوت مستبدل بطلب المستخدم). بمستوى موحّد: الفرح −16 LUFS والحزن −20
# يُقصّ كل مقطع إلى 540×958 بلا مطّ. الفيلم والمقاطع تُرمَّز معاً، أربع عمليات في كل مرة
# التشغيل من جذر المشروع: bash prototypes/assets/noon/build.sh
set -euo pipefail
cd "$(dirname "$0")"
export OUT=../journeys/ن
export FIT="scale=540:958:force_original_aspect_ratio=increase,crop=540:958,setsar=1"
mkdir -p "$OUT"
mean(){ ffmpeg -hide_banner -i "$1" -af volumedetect -vn -f null - 2>&1 | grep -oE 'mean_volume: [-0-9.]+' | grep -oE '[-0-9.]+$'; }
lufs(){ ffmpeg -hide_banner -nostats -i "$1" -af ebur128 -vn -f null - 2>&1 | awk '/Summary/{s=1} s&&/I:/{v=$2; s=0} END{print v}'; }
film(){
  ffmpeg -y -loglevel error $(for i in 1 2 3 4 5 6; do echo -i raw/road_$i.mp4; done) \
    -filter_complex "$(for i in 0 1 2 3 4 5; do echo -n "[$i:v]$FIT[v$i];"; done)$(for i in 0 1 2 3 4 5; do echo -n "[v$i][$i:a]"; done)concat=n=6:v=1:a=1[v][a]" \
    -map "[v]" -map "[a]" -c:v libx264 -crf 18 -c:a pcm_s16le raw/_film_tmp.mkv
  local G; G=$(awk "BEGIN{print -17-($(mean raw/_film_tmp.mkv))}")
  ffmpeg -y -loglevel error -i raw/_film_tmp.mkv -vf "$FIT" -c:v libx264 -crf 30 -preset slow -pix_fmt yuv420p \
    -af "volume=${G}dB,alimiter=limit=0.98:level=disabled" -c:a aac -b:a 64k -ar 32000 -movflags +faststart "$OUT/film.mp4"
  echo "film gain $G"
}
clip(){
  local T=-20 G S="raw/$1.mp4"; [ "${1%_*}" = happy ] && T=-16
  case $1 in sad_1|happy_4|happy_6) S="raw/$1_dub.mp4";; esac
  G=$(awk "BEGIN{print $T-($(lufs "$S"))}")
  ffmpeg -y -loglevel error -i "$S" -vf "$FIT" -c:v libx264 -crf 28 -preset slow -pix_fmt yuv420p \
    -af "volume=${G}dB,alimiter=limit=0.9:level=disabled" -c:a aac -b:a 64k -ar 32000 -movflags +faststart "$OUT/$1.mp4"
  echo "$1 gain $G"
}
export -f mean lufs film clip
printf '%s\n' film {sad,happy}_{1..6} | xargs -P 4 -I{} bash -euo pipefail -c 'case {} in film) film;; *) clip {};; esac'
du -sh "$OUT"
