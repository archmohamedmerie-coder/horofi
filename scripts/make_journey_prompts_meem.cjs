// يكتب prompts.txt لصور رحلة الميم «🇪🇬 مصر 2» بقالب اللام (24.12.2026): الناس من أول توليد وبلا أعلام
// طلب المستخدم 24.12: طائرة شراعية فوق أبي الهول، وغواصة زجاجية في البحر الأحمر. الرحلة يوم واحد من الفجر إلى الغروب:
// قرية ← (تقلع الطائرة) ← أبو الهول ← (تهبط) ← المتحف ← برج القاهرة ← رصيف السويس ← (تنزل الغواصة) ← البحر الأحمر ← (تصعد) ← النيل
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/meem');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
// حدّ وصف الصورة في MagicLight 500 حرف
const PEOPLE = ' Egyptian men, women and children in colourful clothes on both sides clap for him, nobody in front. No cars, no flags, flagpoles or banners, no writing.';
// داخل الطائرة والغواصة مكان ضيّق: طفلان على كل جانب بدل الحشد
const CREW = ' Two happy Egyptian children on each side clap for him, nobody in front. No flags, no banners, no writing.';
const START = 'an Egyptian village in the Nile Delta: a wide earth path between green fields, mud-brick houses, white cone-shaped pigeon towers; a big orange and white glider waits at its end. No pyramids. One single white egret on a wall. Dawn light.';
// [الصورة، المرجع، وصف الصورة، الناس]. التماثيل ممنوعة إلا أبا الهول (قرار المستخدم 17.12)، لذلك المتحف من الخارج.
// الأهرامات محطة في ب وض، فلا هرم مع أبي الهول. الطفل واقف على سطح الطائرة وأرض الغواصة ليستطيع الالتفات في مقاطع الفرح والحزن
const ST = [
  ['st1_sphinx', 'sphinx', 'high in the sky over Giza: the boy stands on the small wooden deck with a safe railing under the big orange and white wing of a glider, looking at the huge Great Sphinx of image 2 below in the desert, seen whole. No pyramids. One single small tan dog sits on the deck. Morning light.', CREW],
  ['st2_gem', 'gem', 'the Grand Egyptian Museum from outside, as in image 2: a huge modern facade of pale stone triangles, a tall glassy pyramid entrance. The boy on a wide empty stone plaza, looking up. No statues. One single white ibis at the side. Clear blue sky.', PEOPLE],
  ['st3_tower', 'tower', 'Cairo Tower, as in image 2: one very tall slim round tower wrapped in a stone lattice, seen whole, palm trees and green gardens around. The boy on a wide garden path, looking up. One single green parrot on a low wall. Afternoon light.', PEOPLE],
  ['st4_suez', 'suez', 'the Suez Canal: a giant ship with bright containers on the blue canal, sandy banks, the cable bridge of image 2 far behind. The boy on a wide stone quay; a small round yellow submarine floats beside it. One single white seagull. Golden light.', PEOPLE],
  ['st5_redsea', 'redsea', 'inside a small yellow submarine deep in the Red Sea: the boy stands on its floor before one huge round glass window that fills the front; behind the glass the corals and many orange fish of image 2, sun rays from above. One single small octopus outside the glass. Deep blue light.', CREW],
  ['st6_nile', 'nile', 'the Nile in Aswan: white-sailed wooden felucca boats like in image 2 on the calm river, round granite rocks, palm trees, golden sand hills. The boy on a wide stone bank, looking ahead. One single brown buffalo calf at the side. Pink sunset sky.', PEOPLE],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الميم «🇪🇬 مصر 2»',
  `0|-|${HEAD}${START}${PEOPLE}`];
ST.forEach((s, i) => { img.push(`${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${s[3]}`); });
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');

// ===== أوصاف مقاطع الطريق (24.12.2026) بقالب اللام، بعد اعتماد الصور السبع. =====
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const LOCALS = 'Egyptian locals, men, women and children in colourful clothes, stand along both sides of the way on the ground, clapping and cheering him on as he runs past, like in a race. ';
const CLIP_CREW = { 0: 'On board only two happy Egyptian children, one on each side of him, clap for him. ', 4: 'Inside the submarine only the two children of the end frame, one on each side of him, clap for him. ' };
// الجملة الأخيرة تمنع التماثيل؛ أبو الهول وحده مسموح في road_1 (نهايته) وroad_2 (بدايته)
const ROAD_B = (i) => `, with everything exactly as in the end frame. ${LOCALS}${CLIP_CREW[i] || ''}They say no words. His feet always stay dry, no splashes on him. ${i < 2 ? 'No statues except the one Great Sphinx' : 'No statues'}, ${NOFLAG}, no text, no cars.`;
const ROADS = [
  'runs happily along the wide earth path between the green fields to the big orange and white glider, and steps up onto its small wooden deck with a safe railing under the wide wing. The glider rolls forward and lifts smoothly and gently into the clear morning sky, the green fields and palm trees sink away below and slowly give way to golden desert sand. The sky is completely empty and clear. The white egret stays behind on its wall; the small tan dog is already sitting on the deck. In the last seconds he stands still on the deck with his hands down, looking at the huge Great Sphinx lying below in the desert',
  'stands on the wooden deck while the glider turns gently away from the Great Sphinx, glides down over plain golden sand and lands softly on a wide empty stone plaza. The small dog stays on the deck. He steps down from the deck and runs happily straight ahead across the wide plain stone plaza under a clear blue sky, with only the clapping people and a few low green bushes at the sides. In the last seconds he slows down and stops, standing still, looking up at the huge pale stone facade and the tall pyramid entrance',
  'turns away from the tall pyramid entrance and runs happily along a wide plain stone path, then along a wide garden path with only palm trees, green trees and flowering bushes on both sides, while the light slowly turns to warm afternoon light. The sky above the trees is completely empty and clear, no lamp posts, no poles, nothing tall except the palm trees and the one tower. The green parrot only appears in the last seconds, sitting still on the low wall. In the last seconds he slows down and stops, standing still, looking up at the one very tall slim round tower wrapped in a stone lattice',
  'turns away from the tall tower and runs happily along a wide garden path between palm trees, then along a wide plain path between golden sand banks with only palm trees and low bushes on both sides, while the light slowly turns golden, and out onto a wide stone quay beside the blue canal. The way is plain, no lamp posts, no poles. The white seagull only appears in the last seconds, sitting still at the side. In the last seconds he slows down and stops, standing still, looking ahead at the giant ship with bright containers; the small round yellow submarine floats beside the quay',
  'runs happily along the stone quay to the small round yellow submarine and climbs down through its open round hatch into its warm yellow cabin. The hatch closes, and behind the one huge round glass window in front of him the blue water rises, bubbles float up, and the submarine sinks smoothly down past sun rays into the deep blue sea, where colourful corals and orange fish slowly appear. No water ever comes inside. The small octopus only appears in the last seconds outside the glass. In the last seconds he stands still on the cabin floor, looking through the huge round window at the corals and the many orange fish',
  'stands before the huge round window while the submarine rises smoothly up through the blue water, the corals and fish sink away below, bubbles float past, and bright pink sunset light comes in from above. The submarine comes up at a calm river, the round hatch opens, he climbs out and runs happily along a wide stone bank with only palm trees and round granite rocks at the sides. The brown buffalo calf only appears in the last seconds, standing still at the side. In the last seconds he slows down and stops, standing still, looking ahead at the white-sailed wooden boats on the calm river',
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/meem/) — رحلة الميم «🇪🇬 مصر 2»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_village'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B(i)}`));
// ===== أوصاف مقاطع المشاعر (24.12.2026) بقالب اللام. العبارتان يكتبهما المستخدم بالفصحى: [النص المشكول، النقل اللاتيني، اللغة] =====
// null = لم تصل العبارة بعد، فلا تُكتب مقاطعها في video_prompts.txt
const PHRASE = {
  // «صحّح حروفك» اسم التطبيق. 24.12: فشل نطق «شكراً تطبيقَ» بلا وقفة، فأُضيفت الفاصلة و«يا». الوقف بالسكون في آخر العبارتين
  happy: ['شُكْرًا، يَا تَطْبِيقَ صَحِّحْ حُرُوفَكْ!', 'shukran, yā taṭbīqa ṣaḥḥiḥ ḥurūfak', 'Arabic'],
  sad: ['مَا هَذِهِ الْأَسْئِلَةُ الصَّعْبَةْ؟', 'mā hādhihi l-asʾilatu ṣ-ṣaʿbah', 'Arabic'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
// في الطائرة (1) والغواصة (5) طفلان فقط بدل الحشد، والمكان ثابت لا يطير ولا يغوص أثناء الكلام
const WHO = { 0: 'two children on the deck', 4: 'two children in the cabin' };
const PLACE = { 0: ' The glider hangs calmly in the same place, the Great Sphinx below stays exactly where it is. Nobody else appears.', 4: ' The submarine stays in the same place, no water comes inside. The two children stay seated. Nobody else appears.' };
const BACK = (i) => ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is${WHO[i] ? '' : ' on dry ground'} and never walks toward the camera. The ${WHO[i] || 'locals'} stay in their places.${PLACE[i] || ''} ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
const say = (i, how, [ar, lat, lang]) => `Only once he faces the camera he ${how}, his mouth fully visible, in ${lang} only one phrase: "${ar}" (${lat}). He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The ${WHO[i] || 'locals'} say no words.`;
const EMO = {
  happy: (i, p, a) => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible. ${say(i, 'shouts happily and very clearly, at a natural speaking pace, with a short pause after the first word', p)} After he has finished speaking he raises both arms to cheer. ${a} The ${WHO[i] || 'locals around'} clap and cheer with him the whole time.` + BACK(i),
  sad: (i, p, a) => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say(i, 'says softly and sadly, at a natural speaking pace and very clearly', p)} ${a} As soon as he turns around, ${WHO[i] ? 'the ' + WHO[i] : 'all the locals on both sides, adults and children,'} stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, ${WHO[i] ? 'they lower their heads' : 'some lower their heads, some put a hand on their heart'}. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK(i),
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
const OCTO = ' Only one single octopus, never two; it stays outside the glass. The orange fish keep swimming calmly.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The small tan dog stays sitting on the deck and happily wags its tail with its head up.' + X, sad: 'The small tan dog becomes sad too: its ears and tail drop and it lowers its head, still sitting in its place.' + X },
  { happy: 'The white ibis happily lifts its head high and flaps its wings in its place.' + X, sad: 'The white ibis becomes sad too: it slowly lowers its long curved beak to its chest and lets its wings droop in its place.' + X },
  { happy: 'The green parrot happily bobs its head and flaps its wings on its low wall, making no sound.' + X, sad: 'The green parrot becomes sad too: it lowers its head and lets its wings droop on its low wall, making no sound.' + X },
  { happy: 'The white seagull happily lifts its head high and flaps its wings in its place.' + X, sad: 'The white seagull becomes sad too: it slowly lowers its head and lets its wings droop in its place.' + X },
  { happy: 'The small octopus outside the glass happily waves its arms up in its place in the water.' + OCTO, sad: 'The small octopus outside the glass becomes sad too: its arms hang down limply and it half closes its eyes in its place in the water.' + OCTO },
  { happy: 'The brown buffalo calf happily lifts its head high and swings its tail in its place.' + X, sad: 'The brown buffalo calf becomes sad too: it lowers its head, its ears droop and its tail hangs still in its place.' + X },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) if (PHRASE[k]) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](i, PHRASE[k], PETS[i][k])}`); });
for (const k of ['happy', 'sad']) if (!PHRASE[k]) console.warn(`عبارة ${k} لم تصل: مقاطعها الستة غير مكتوبة`);
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
