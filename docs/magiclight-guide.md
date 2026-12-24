# دليل إنتاج فيديوهات الأطفال بـMagicLight

كُتب في 24.12.2026 من تجربة أفلام رحلات Horofi: صور ومقاطع عمودية 9:16، بشخصية ثابتة تنطق العربية.
ما لم نجرّبه مكتوب بجانبه **«لم نجرّبه»**. الأسعار كما ظهرت في حسابك، وقد تتغيّر.

## 1. الفكرة في خمسة أسطر
1. اكتب قصة قصيرة وقسّمها إلى مشاهد.
2. ولّد **صورة ثابتة** لكل مشهد، بالشخصية نفسها.
3. حوّل كل صورتين متتاليتين إلى **مقطع**: الأولى بدايته والثانية نهايته.
4. افحص كل مقطع بالعين والأذن.
5. اجمع المقاطع في برنامج مونتاج، وأضف الصوت والموسيقى.

أهم درس: **الصورة هي الأساس**. لا تنتقل إلى الفيديو قبل أن ترضى عن الصور، لأن أي عيب فيها ينتقل إلى المقطع.

## 2. الإعدادات والكلفة
الصفحة: `https://magiclight.ai/toolbox/`

| | الصور | الفيديو |
|---|---|---|
| التبويب | Image ← Text to Image | Video ← Frame to Video |
| الموديل | GPT Image 2 | Minimax H3 Fast |
| المدخلات | حتى 10 صور مرجعية | صورة بداية وصورة نهاية |
| حدّ الوصف | **500 حرف** | 10,000 حرف |
| المقاس | 16:9 أو 9:16 أو 4:3 أو 1:1 | 720p |
| الكلفة | 150 للصورة | 5ث = 120، و10ث = 240 |
| الناتج عندنا (9:16) | 768×1360 | 704×1248، بصوت |

- **لليوتيوب العادي** اختر 16:9، ولـShorts اختر 9:16. الفيديو بمقاس 16:9 **لم نجرّبه**، فابدأ بمقطع واحد.
- اضبط المقاس قبل كل جلسة: بعد تحديث الصفحة يعود مقاس الصور إلى 16:9.
- مدة الفيديو (Output) تبقى على آخر اختيار. راجعها كلما انتقلت بين مقاطع 10ث و5ث.
- قد تخرج صورة بمقاس أكبر (1152×2048). وحّد مقاس الصور قبل رفعها كإطارات.

**مثال: فيديو مدته 3 دقائق**

| البند | الحساب | الرصيد |
|---|---|---|
| 18 مقطعاً × 10ث | 18 × 240 | 4,320 |
| 19 صورة | 19 × 150 | 2,850 |
| هامش إعادة 20% | | 1,434 |
| **المجموع** | | **نحو 8,600** |

للتوفير: كرّر الأماكن، واستعمل صورة ثابتة بحركة تقريب من برنامج المونتاج في المشاهد الهادئة.

## 3. ثبات الشخصية
- اختر **صورة مرجعية واحدة** للشخصية، وارفعها دائماً كأول صورة (Image 1).
- اجعل الصورة الثانية (Image 2) للمكان الحقيقي إن وُجد.
- ابدأ كل وصف بالجملة نفسها:
  `Same boy, same back view, camera height and distance as image 1.`
- صِف الملابس بدقة إن كانت الشخصية ستستدير. قميص الطفل من الأمام تغيّر بين المقاطع حتى كتبنا:
  `The front of his T-shirt has wide horizontal stripes in teal and dark green.`
- احفظ أوصافك في ملف واحد، وغيّر الجزء الخاص بالمشهد فقط.

## 4. قالب وصف الصورة
```
Same boy, same back view, camera height and distance as image 1.
Pixar 3D style, vertical. New place: [المكان، as in image 2: أهم 3 تفاصيل].
The boy on [الأرض التي يقف عليها], looking [up / ahead].
One single [الحيوان] at the side. [الإضاءة].
[الناس وملابسهم] on both sides clap for him, nobody in front.
No cars, no flags, flagpoles or banners, no writing.
```

- اكتب الأوصاف **بالإنجليزية**، والجملة المنطوقة وحدها بالعربية.
- للفيديو الأفقي استبدل `vertical` بـ`horizontal, wide` (**لم نجرّبه**).
- نوّع الإضاءة بين المشاهد: صباح، ظهيرة، غروب، فوانيس. هذا يمنع التشابه.
- بدون صورة مرجعية للمكان، يخترع الموديل شكلاً جميلاً قد لا يطابق الحقيقة.
- اطلب الناس من أول توليد. إضافتهم بتعديل لاحق تضاعف الكلفة (300 بدل 150)، وقد يغطّون حيواناً أو تفصيلاً.
- صورة البداية لا تُظهر مكان المشهد الأول، وإلا ضاعت المفاجأة.
- عيب صغير في صورة جيدة، مثل علم بعيد: امحُه ببرنامج صور بدل إعادة التوليد.

## 5. قالب مقطع الحركة (10ث)
```
Pixar style 3D animation. The camera follows directly behind the boy at his
shoulder height, always at the same distance, smooth steady forward tracking.
The boy keeps his back to the camera the whole time. One continuous shot, no cuts.
From the very first frame he [يغادر المكان الأول ويركض عبر ...].
In the last seconds he slows down and stops, looking up at [المكان التالي].
No statues, no flags, no flagpoles, no banners anywhere, no text, no cars.
```

- صورة نهاية المقطع هي صورة بداية المقطع التالي، فيتصل الفيلم بلا قفزات.
- إذا اختلف المكانان كثيراً، يذوب الأول في الثاني فجأة في وسط المقطع. صِف طريقاً بينهما، مثل درب أو جسر أو ممشى.
- إذا تغيّر الضوء، اكتب التغيّر: `while the sky slowly turns to a pink sunset`.
- بعد مشهد ماء اكتب: `his feet always touch dry ground, no splashes`.
- **صِف ما حول الطريق كله**، لأن الموديل يملأ الفراغ من عنده بأعلام وتماثيل. هذا ما نجح حين لم تكفِ عبارة المنع:
  `with only thick green trees and low bushes on both sides. The sky is completely empty and clear, nothing tall stands beside the way except the trees.`
- اكتب `turns away from [المكان الأول]` كي لا يركض الطفل نحوه. لا تكفي دائماً: ركض نحوه في بعض مقاطعنا رغمها.
- إذا اختلف حيوان البداية عن حيوان النهاية فقد يتحوّل أحدهما إلى الآخر. اكتب: `The small hedgehog only appears in the last seconds, sitting still at the side.` نجحت في المرة الوحيدة التي جرّبناها.

## 6. قالب مقطع الكلام والمشاعر (5ث)
ارفع **الصورة نفسها** للبداية والنهاية، واكتب:
```
Pixar style 3D animation. The camera stays completely still, no zoom, no movement.
The boy quickly turns around to face the camera with a big happy smile.
Only once he faces the camera he says happily and very clearly, at a natural
speaking pace, his mouth fully visible, in Arabic only one phrase:
"[الجملة مشكولة]" ([النطق بالحروف اللاتينية]).
He says the phrase exactly once; no word is repeated, no stutter.
After the last word he closes his mouth. He finishes speaking completely before
he starts to turn back. He says nothing else, no other language.
[رد فعل الحيوان والناس: القسم 7]
He stays exactly where he is and never walks toward the camera.
Then he turns back to exactly the same place and pose as at the start.
```

للحزن غيّر الوجه والنبرة: `with a clearly sad face` و`says softly and sadly`.

**دروس النطق العربي**
- اكتب الجملة بالتشكيل الكامل، ومعها النطق اللاتيني.
- اختر جملة قصيرة تُقال في نحو 3 ثوانٍ. الطويلة تستمر بعد أن يستدير الطفل.
- أكثر العيوب تكراراً: إعادة كلمة أو جزء من الجملة.
- بعض العبارات لا تُنطق سليمة مهما عدّلت. «عُدت بخُفَّي حُنين» فشلت مرتين، فغيّرنا الجملة.
- الآيات ولفظ الجلالة تحتاج مراجعة بالسمع كلمة كلمة. التفخيم أخطأ عندنا في أول محاولة.
- **اسمع كل مقطع بنفسك.** قياس الصوت لا يكشف خطأ النطق.
- إذا نجح النطق في مقطع واحد، يمكن تركيب صوته على مقاطع أخرى بالمونتاج، مع مراجعة حركة الفم.
- قد ينقطع صوت المكان إلى صمت تام بعد الكلام. غطِّه بموسيقى أو بصوت خلفية ثابت.
- وحّد مستوى الصوت بين المقاطع. اخترنا ‎-16 LUFS للفرح و‎-20 للحزن.

للحوار الطويل، الأسلم تسجيل صوت راوٍ وتركيبه على مقاطع حركة بلا كلام.

## 7. الناس والحيوانات
- اكتب `One single cat ... never two`، وإلا قد يتكرر الحيوان.
- أضف `it stays in its place and never circles the boy`.
- صِف شعور الجميع لا شعور البطل وحده. من دون ذلك يبقى الناس يبتسمون ويصفّقون وهو حزين.
- اكتب `The locals say no words` كي لا تختلط الأصوات.

قالب **الفرح**:
```
After he has finished speaking he raises both arms to cheer.
The cat happily lifts its tail high and swings it in its place.
The locals around clap and cheer with him the whole time.
```

قالب **الحزن**:
```
The cat becomes sad too: it lowers its head, its ears go flat and its tail drops.
As soon as he turns around, all the locals, adults and children, stop clapping,
their smiles disappear and they become clearly sad with him: sad eyes, lowered
eyebrows, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad.
```

## 8. العيوب الشائعة وعلاجها

| العيب | العلاج |
|---|---|
| أعلام أو كتابة تظهر وحدها | `no flags, no flagpoles, no banners anywhere` **مع** وصف ما حول الطريق كله (القسم 5)، ثم فحص كل مقطع |
| تمثال أو جسم غريب في الأفق | `low, smooth and empty hills, clear empty skyline` |
| الطفل يركض نحو الكاميرا | `never walks toward the camera`، وقد يتكرر رغم ذلك |
| الناس يصفّقون أول لحظة في مشهد حزين | قُصّ أول نصف ثانية إلى ثانية في المونتاج |
| قميص الطفل يتغيّر بين المقاطع | صِف مقدمة القميص في كل مقطع يستدير فيه (القسم 3) |
| حيوان زائد أو كبير جداً | `Only one single animal, never two`، ثم الفحص |
| مقطع بلا صوت | افحص وجود الصوت بعد التنزيل. حدث معنا في مقطعين |
| التنزيل ينقطع | أكمله بأمر `curl` في القسم 10، ثم شغّل أمر الفحص |
| مشاهد متشابهة | ضع كل الصور في لوحة واحدة وقارنها قبل الفيديو |
| `TOOLBOX_SCHEMA_VERSION_MISMATCH` | الصفحة قديمة: حدّثها وأعد المحاولة. لا يُخصم رصيد |
| `The generation service is temporarily unavailable` | أعد الإطلاق. الرصيد يعود تلقائياً |
| الرصيد لا يتغيّر بعد الإطلاق | الرقم يتأخر أحياناً: حدّث الصفحة قبل أن تعيد الإطلاق |

## 9. خطوات العمل لكل فيديو
1. **القصة:** فكرة واحدة، وشخصية واحدة، و6 مشاهد إلى 18.
2. **المراجع:** صور حقيقية للأماكن من Unsplash أو Pexels. سجّل الرابط واسم المصوّر.
3. **الصور:** ولّدها كلها، ثم قارنها في لوحة واحدة. عدّل الآن لا لاحقاً.
4. **تجربة:** مقطع حركة واحد ومقطع كلام واحد. لا تطلق البقية قبل رضاك عنهما.
5. **بقية المقاطع:** أطلق عدة مقاطع معاً، ونزّل كلاً منها باسم واضح مثل `road_1` و`happy_1`.
6. **الفحص:** شاهد كل مقطع، ثم افحص لقطاته.
7. **المونتاج:** الترتيب، والموسيقى، والراوي، والعنوان. أضف الكتابة العربية هنا لا داخل MagicLight.
8. **المراجعة الأخيرة:** شاهد الفيلم كاملاً بالصوت قبل النشر.

للتقدير: رحلة فيها 7 صور ودقيقتان من المقاطع أخذت منا نحو ساعتين ونصف، من صور المراجع حتى الاعتماد.

## 10. أوامر مفيدة (تحتاج ffmpeg)
لوحة لقطات لفحص مقطع، لقطتان كل ثانية:
```powershell
ffmpeg -i road_1.mp4 -vf "fps=2,scale=200:-2,tile=7x3" -frames:v 1 check.jpg
```

جمع المقاطع. اكتب في `list.txt` سطراً لكل مقطع، مثل `file 'road_1.mp4'`:
```powershell
ffmpeg -f concat -safe 0 -i list.txt -c:v libx264 -crf 20 -c:a aac film.mp4
```

التأكد من سلامة الملف. إن لم يظهر شيء فهو سليم:
```powershell
ffmpeg -v error -i road_1.mp4 -f null -
```

إكمال تنزيل انقطع:
```powershell
curl.exe -L -C - -o road_1.mp4 "رابط المقطع"
```

## 11. إذا كان Claude يشغّل الموقع من Chrome
- الصفحة أداة ويب عادية: يرفع Claude الإطارات ويكتب الوصف ويضغط Create وينزّل الناتج.
- ينتظر اكتمال تحميل الصفحة قبل أول رفع. ضغطة مبكرة أضاعت رفعين.
- قبل الرفع يعطّل فتح نافذة ملفات Windows:
  `document.querySelectorAll('input[type=file]').forEach(i=>{i.click=()=>{}})`
- يضغط `Add a start frame` ويرفع بـ`file_upload`، ثم `Add an end frame` بالطريقة نفسها. يمكن رفع الإطارين في دفعة واحدة (`browser_batch`).
- وصف الفيديو في `textarea` الثانية، ويُكتب بالـsetter الأصلي مع حدث `input`، وإلا قد لا تراه الصفحة.
- **علامة القبول:** تُفرَّغ خانتا الإطارين وينقص الرصيد.
- الخانتان تُفرَّغان بعد كل Create، فيُرفع الإطاران من جديد لكل مقطع.
- مؤشّر المدة يُضبط بالسحب ثم بأسهم لوحة المفاتيح.
- Claude لا يسمع الصوت: النطق تراجعه أنت دائماً.

## 12. قبل النشر على يوتيوب
الاستعمال التجاري: أكّدتَ في 07.11.2026 أن لديك حقوقاً تجارية كاملة على مقاطع MagicLight، ولم أراجع الشروط بنفسي.

هذه النقاط لم أتحقّق منها، فراجعها في المصدر:
- [ ] إعداد «مخصّص للأطفال» في YouTube Studio، وأثره في الإعلانات والتعليقات.
- [ ] سياسة يوتيوب في الإفصاح عن المحتوى المولّد بالذكاء الاصطناعي، وفي المحتوى المكرّر.
- [ ] رخصة الموسيقى.

نصيحتان:
- ابتكر شخصية خاصة بقناتك، ولا تستعمل شخصيات معروفة.
- جرّب `3D animated family film style` بدل ذكر اسم Pixar (**لم نجرّبه**).

## 13. ابدأ من هنا
فيديو تجريبي مدته 30 ثانية: 4 صور و3 مقاطع حركة، أي نحو **1,320** من الرصيد (600 + 720).
إن أعجبتك الشخصية والحركة، ثبّت الصورة المرجعية والقوالب وابنِ عليها السلسلة.
