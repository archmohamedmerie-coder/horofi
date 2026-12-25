// يكتب prompts.txt لصور رحلة النون «🇹🇳 تونس» بقالب الميم (24.12.2026): الناس من أول توليد وبلا أعلام
// المحطات الست بقرار المستخدم 24.12 رغم تشابه الزيتونة والقيروان، ودوز ومرزوقة (غ 6)؛ التمييز في الأوصاف أدناه.
// الرحلة يوم واحد من الفجر إلى أول الليل. أوصاف المشاعر تُضاف حين تصل عبارتا المستخدم.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/noon');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
// حدّ وصف الصورة في MagicLight 500 حرف
const PEOPLE = ' Tunisian men, women and children in colourful clothes on both sides clap for him, nobody in front. No cars, no flags, flagpoles or banners, no writing.';
// البداية بلا بيوت بيضاء وزرقاء حتى لا تُظهر المحطة 1
const START = 'a farm in Cap Bon, Tunisia: a wide earth path between orange trees full of ripe oranges, clay jars along a low stone wall, a small stone farmhouse. No sea, no white or blue houses. One single red rooster on the wall. Dawn light.';
// [الصورة، المرجع، وصف الصورة]
const ST = [
  // إطلالة على البحر من فوق، لا زقاق أزرق كشفشاون (غ 1)
  ['st1_sidi', 'sidi', 'Sidi Bou Said, Tunisia, as in image 2: white houses with blue doors, a white dome, one tall palm tree, the turquoise sea far below. The boy on a wide stone terrace high above it. One single peacock at the side. Bright morning light.'],
  // مع البحر، لا كتيمقاد (ج 4) أو لبدة (ط 3)
  ['st2_carthage', 'carthage', 'the ancient baths of Carthage by the sea, as in image 2: one very tall stone column, low ruined vaults, green grass, the blue sea right behind. The boy on a wide earth path. No statues. One single green chameleon on a low stone. White clouds.'],
  // بلا مئذنة، بقبة بيضاء وأبواب حمراء: هذا ما يميّزها عن القيروان
  ['st3_zitouna', 'zitouna', 'Zitouna Mosque in Tunis, as in image 2: a white ribbed dome over a long gallery of arches on white columns, dark red wooden doors. No minaret. The boy in the wide pale marble courtyard. One single white dove on the ground. Midday light.'],
  // المئذنة الضخمة المدرّجة وحدها، بلا قبة أمامية
  ['st4_kairouan', 'kairouan', 'Great Mosque of Kairouan, Tunisia, as in image 2: one huge thick square three-step minaret of golden brick, seen whole, low arcades. The boy in the vast stone courtyard, looking up. One single white stork at the side. Golden afternoon light.'],
  // من الخارج، لا كمسرح بصرى (ت 5) أو صبراتة (ط 2)
  ['st5_eljem', 'eljem', 'El Jem amphitheatre, Tunisia, from outside, as in image 2: a giant oval building with three rows of arches, seen whole. The boy on a wide stone square. No fences, lamp posts or statues. One single small tortoise at the side. Orange sunset sky.'],
  // قافلة واقفة ونخيل وأول الليل، لا كثبان عالية وجمل جالس كمرزوقة (غ 6)
  ['st6_douz', 'douz', 'Douz oasis in the Sahara, Tunisia: flat rippled sand as in image 2, three saddled camels standing before a thick palm grove. No high dunes. The boy on flat sand. One single white camel calf at the side. Blue evening, big full moon, lantern light.'],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة النون «🇹🇳 تونس»',
  `0|-|${HEAD}${START}${PEOPLE}`];
ST.forEach((s, i) => {
  if (!fs.existsSync(path.join(OUT, 'refs', `${s[1]}.jpg`))) throw new Error(`مرجع ناقص: ${s[1]}.jpg`);
  img.push(`${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${PEOPLE}`);
});
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');

// ===== أوصاف مقاطع الطريق (24.12.2026) بقالب الميم، بعد اعتماد الصور السبع. =====
// دروس الميم: المعلم القديم يتلاشى إن ركض الطفل نحوه، فالطفل يلتفّ عنه أولاً؛ ويُوصف ما حول الطريق كله لمنع الأعلام والسيارات وأعمدة الإنارة
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const LOCALS = 'Tunisian locals, men, women and children in colourful clothes, stand along both sides of the way on the ground, clapping and cheering him on as he runs past, like in a race. ';
const ROAD_B = `, with everything exactly as in the end frame. ${LOCALS}They say no words. His feet always stay dry, no splashes on him. No statues, ${NOFLAG}, no text, no cars.`;
const STOP = 'In the last seconds he slows down and stops, standing still, ';
const ROADS = [
  `runs happily along the wide earth path between the orange trees full of ripe oranges and the low stone wall with clay jars, past the last orange trees, then up a gentle wide stone path with only green bushes and pink flowering bushes on both sides, while the light slowly turns to bright morning light. The sky is completely empty and clear, no lamp posts, no poles. The red rooster stays behind on its wall; the peacock only appears in the last seconds, standing still at the side. ${STOP}on a wide stone terrace high above the turquoise sea, looking at the white houses with blue doors, the white dome and the one tall palm tree`,
  `turns away from the white houses and runs happily down a wide stone path, then along a wide earth path high beside the blue sea, with only green grass, wild flowers and low bushes on both sides, while a few white clouds drift into the sky. The way is plain, no lamp posts, no poles, no boats, he never goes near the water. The peacock stays behind on its terrace; the green chameleon only appears in the last seconds, sitting still on a low stone. ${STOP}looking ahead at the one very tall slim stone column and the low ancient stone ruins with the blue sea right behind`,
  `turns away from the tall stone column and runs happily along a wide earth path between old olive trees and green grass, then along a wide plain stone path between low plain sand-coloured walls, and through one wide plain open stone arch into a bright courtyard, while the light slowly turns to clear midday light. The way is plain, no lamp posts, no poles, no market stalls. The white dove only appears in the last seconds, standing still on the ground. ${STOP}in the wide pale marble courtyard, looking ahead at the white ribbed dome over the long gallery of arches on white columns`,
  `turns away from the white dome and runs happily out through one wide plain open stone arch, then along a wide earth path between old olive trees and golden dry grass, and through one more wide plain open stone arch into a vast stone courtyard, while the light slowly turns to golden afternoon light. The way is plain, no lamp posts, no poles, nothing tall except the one tower. The white stork only appears in the last seconds, standing still at the side. ${STOP}in the vast stone courtyard, looking up at the one huge thick square three-step tower of golden brick`,
  // الإعادة (24.12): في الأولى أعلام أمام الجم وسياج حبال، فوُصف ما فوق رؤوس الناس وما على جانبي الدرب
  `turns to the side, away from the huge golden brick tower, and runs happily past the low arcades and out through one wide plain open stone arch, then along a wide earth path between rows of old olive trees and golden dry grass, and out onto a wide bare stone square, while the sky slowly turns to an orange sunset. The edges of the path are only grass and olive trees, no ropes, no fences. The square is completely bare: only the clapping people stand on it, and above their heads there is only the open orange sky and the ancient stone building, nothing on the building, nothing beside it, no poles of any kind, no lamp posts, no cloth hanging. The small tortoise only appears in the last seconds, standing still at the side. ${STOP}on the wide stone square, looking ahead at the giant oval ancient building with three rows of arches`,
  // الإعادة (24.12): في الأولى كتلة رمل داكنة تتبع الطفل، والجم يتلاشى في مكانه
  `turns to the side, away from the giant oval building, and runs happily past its curved wall of stone arches, which slides out of view beside him and stays behind, then along a wide plain earth path with only low dry bushes and palm trees on both sides, then over flat rippled sand, while the orange sunset slowly fades into a deep blue evening, a big full moon rises in the empty sky and small golden lanterns standing on the sand light up one after another along both sides. The ground behind and under him is always clean, flat and empty: his light steps raise no dust and no sand, no footprints, no sand piles, nothing follows him, only his own soft shadow. No high dunes, no tents, no poles. The three saddled camels and the small white camel calf only appear in the last seconds, all standing still. ${STOP}on the flat sand, looking ahead at the three saddled camels standing before the thick palm grove`,
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/noon/) — رحلة النون «🇹🇳 تونس»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_farm'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
for (const l of vid.slice(1)) for (const f of l.split('|').slice(1, 3)) if (!fs.existsSync(path.join(OUT, f))) throw new Error(`صورة ناقصة: ${f}`);
// ===== أوصاف مقاطع المشاعر (25.12.2026) بقالب الميم. العبارتان يكتبهما المستخدم بالفصحى: [النص المشكول، النقل اللاتيني، اللغة] =====
// null = لم تصل العبارة بعد، فلا تُكتب مقاطعها في video_prompts.txt
const PHRASE = {
  // عبارتا المستخدم 25.12، والتشكيل من Claude. الوقف بالسكون في آخر العبارتين
  happy: ['كَمْ لَبِثْنَا مِنْ أَجْلِ هَذِهِ اللَّحْظَةِ التَّارِيخِيَّةْ!', 'kam labithnā min ajli hādhihi l-laḥẓati t-tārīkhiyyah', 'Arabic'],
  sad: ['مَا هَذَا الْإِحْرَاجُ أَمَامَ الْجَمَاهِيرْ؟', 'mā hādhā l-iḥrāju amāma l-jamāhīr', 'Arabic'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
// ملاحظة المستخدم 25.12: صوت الطفل يناسب عمره. sad_1 الأول خرج بنحو 170 هرتز (صوت رجل)، والمعتاد للحزن 250–350.
// الصيغة الأولى بذكر العمر (six-year-old) فشل توليدها ثم أكمله الموقع وحده لاحقاً، فقد يكون عطلاً عابراً
const VOICE = 'His voice is light, high and childlike, matching his look, never deep.';
const say = (how, [ar, lat, lang]) => `Only once he faces the camera he ${how}, his mouth fully visible, in ${lang} only one phrase: "${ar}" (${lat}). ${VOICE} He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.`;
const EMO = {
  happy: (p, a) => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible. ${say('shouts happily and very clearly, at a natural speaking pace', p)} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him the whole time.` + BACK,
  sad: (p, a) => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('says softly and sadly, at a natural speaking pace and very clearly', p)} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
// في دوز ثلاثة جمال مسرّجة مع الصغير، فلا تصلح X
const CALF = ' Only one single white camel calf, never two; it stays in its place. The three saddled camels stand still behind.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The peacock happily lifts its head high and spreads its colourful tail in its place, making no sound.' + X, sad: 'The peacock becomes sad too: it lowers its head and its folded tail droops to the ground in its place, making no sound.' + X },
  { happy: 'The green chameleon happily lifts its head high and curls and uncurls its tail on its low stone, staying green.' + X, sad: 'The green chameleon becomes sad too: it slowly lowers its head, half closes its eyes and lets its tail hang down on its low stone, staying green.' + X },
  { happy: 'The white dove happily bobs its head and flaps its wings on the ground in its place.' + X, sad: 'The white dove becomes sad too: it lowers its head to its chest and lets its wings droop in its place.' + X },
  { happy: 'The white stork happily lifts its long beak high and flaps its wings in its place, making no sound.' + X, sad: 'The white stork becomes sad too: it slowly lowers its long beak to its chest and lets its wings droop in its place, making no sound.' + X },
  { happy: 'The small tortoise happily stretches its neck up high and nods its head in its place.' + X, sad: 'The small tortoise becomes sad too: it slowly lowers its head to the ground and half closes its eyes in its place.' + X },
  { happy: 'The white camel calf happily lifts its head high and swings its tail in its place.' + CALF, sad: 'The white camel calf becomes sad too: it lowers its head, its ears droop and its tail hangs still in its place.' + CALF },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) if (PHRASE[k]) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PHRASE[k], PETS[i][k])}`); });
for (const k of ['happy', 'sad']) if (!PHRASE[k]) console.warn(`عبارة ${k} لم تصل: مقاطعها الستة غير مكتوبة`);
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
