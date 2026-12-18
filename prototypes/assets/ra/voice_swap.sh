#!/bin/bash
# يعمّم صوت مقطع حزن واحد على مقاطع الحزن (المصدر في SRC أدناه)
# يُزاح الصوت كي تتوافق بداية النطق (أول نهاية صمت بـsilencedetect) مع بداية النطق في المقطع الأصلي
# الأصل محفوظ في raw/orig/ ويُقرأ منه دائماً، فإعادة التشغيل آمنة
# التشغيل من جذر المشروع: bash prototypes/assets/ra/voice_swap.sh
set -euo pipefail
cd "$(dirname "$0")/raw"
mkdir -p orig
for f in happy_?.mp4 sad_?.mp4; do [ -f orig/$f ] || cp $f orig/$f; done
onset(){ ffmpeg -hide_banner -i "$1" -af silencedetect=noise=-30dB:d=0.15 -vn -f null - 2>&1 | grep -oE 'silence_end: [0-9.]+' | head -1 | grep -oE '[0-9.]+$'; }
declare -A SRC=([sad]=1)   # المستخدم 18.12: الحزن من sad_1 الجديد (المحاولة 3 في raw/try، لفظ «بُدَّ» واضح)؛ الفرح بلا تعميم
# sad_1 القديم محفوظ في raw/orig/sad_1_old.mp4
for k in sad; do
  cp orig/${k}_${SRC[$k]}.mp4 ${k}_${SRC[$k]}.mp4
  S=orig/${k}_${SRC[$k]}.mp4; S0=$(onset $S)
  for i in 1 2 3 4 5 6; do
    [ $i = ${SRC[$k]} ] && continue
    T=orig/${k}_$i.mp4; T0=$(onset $T)
    D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $T)
    SH=$(awk "BEGIN{print $T0-$S0}")
    if awk "BEGIN{exit !($SH>=0)}"; then
      AF="adelay=$(awk "BEGIN{printf \"%d\", $SH*1000}"):all=1,apad,atrim=0:$D"
    else
      AF="atrim=start=$(awk "BEGIN{print -($SH)}"),asetpts=PTS-STARTPTS,apad,atrim=0:$D"
    fi
    ffmpeg -y -loglevel error -i $T -i $S -map 0:v -map 1:a -c:v copy -af "$AF" -c:a aac -b:a 192k ${k}_$i.mp4
    echo "${k}_$i onset $T0 (src $S0) shift $SH"
  done
done
