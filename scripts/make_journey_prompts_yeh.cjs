// يكتب prompts.txt لصور رحلة الياء «🇾🇪 اليمن» بقالب الهاء (26.12.2026): الناس من أول توليد وبلا أعلام
// الرحلة يوم واحد من الفجر إلى الغروب. اعتمد المستخدم الصور السبع (26.12)، وأوصاف الطريق والمشاعر في آخر الملف.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/yeh');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
// حدّ وصف الصورة في MagicLight 500 حرف. «بلا خناجر» لأن الجنبية جزء من اللباس اليمني
const PEOPLE = ' Yemeni men, women and children in colourful clothes on both sides clap for him, nobody in front. No daggers, cars, flags, poles, banners or writing.';
// البداية مدرّجات بنّ بلا أي بيت حتى لا تُظهر المحطة 1
const START = 'green coffee terraces in the Haraz mountains, Yemen: a wide earth path between coffee bushes with red cherries, green stepped fields, blue misty peaks. No houses, no towers. One single small brown and white calf at the side. Dawn light.';
// أربع محطات متتالية عمارة بنّية، فلكل واحدة ما يميّزها: ساحة وبيوت آجر، صخرة، جامع أبيض ومئذنة حمراء، مدينة طينية فوق النخيل
// [الصورة، المرجع، وصف الصورة]
const ST = [
  ['st1_sanaa', 'sanaa', 'a square in Old Sanaa, Yemen: many tall narrow dark red-brown brick tower houses with white patterns and arched windows as in image 2, seen whole. The boy on grey paving. One single brown hen at the side. Fresh morning light.'],
  ['st2_dar', 'dar_alhajar', 'Dar al-Hajar, Yemen, as in image 2: one tall brown stone palace with white window frames, standing on top of one giant rock, seen whole. The boy on an earth path. One single blue-headed lizard on a low stone. Bright blue sky.'],
  ['st3_jibla', 'jibla', 'Jibla, Yemen, as in image 2: a long white mosque with small domes and one red and white minaret, stone houses on a steep green hill behind. The boy on a stone path. One single small grey donkey foal at the side. Midday, white clouds.'],
  ['st4_shibam', 'shibam', 'Shibam, Yemen, as in image 2: a dense row of very tall plain mud-brick towers, some with white tops, behind palm trees and a green field. The boy on an earth path. One single small green bee-eater bird on a low wall. Late afternoon light.'],
  ['st5_beach', 'socotra_beach', 'a wild beach on Socotra island, Yemen, as in image 2: wide white sand, turquoise lagoon, high white dune against orange-brown cliffs. No boats, no palm trees. The boy on dry sand. One single black cormorant at the side. Soft peach evening sky.'],
  ['st6_tree', 'tree', 'dragon blood trees on Socotra island, Yemen, as in image 2: one giant tree like an open green umbrella on a thick pale trunk, seen whole. The boy on flat rocky ground. One single small brown goat kid at the side. Purple and orange sunset.'],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الياء «🇾🇪 اليمن»',
  `0|-|${HEAD}${START}${PEOPLE}`];
ST.forEach((s, i) => {
  if (!fs.existsSync(path.join(OUT, 'refs', `${s[1]}.jpg`))) throw new Error(`مرجع ناقص: ${s[1]}.jpg`);
  img.push(`${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${PEOPLE}`);
});
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');

// ===== أوصاف مقاطع الطريق (26.12.2026) بقالب الهاء، بعد اعتماد الصور السبع. =====
// دروس الهاء: أعمدة إنارة رغم المنع، وتلاشٍ بدل الجري، وكومة رمل تتبعه؛ لذلك يُوصف ما حول الطريق كله
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts, no fades. From the very first frame he ';
const LOCALS = 'Yemeni locals, men, women and children in colourful clothes, stand along both sides of the way on the ground, clapping and cheering him on as he runs past, like in a race; nobody crosses the way. ';
const ROAD_B = `, with everything exactly as in the end frame. ${LOCALS}They say no words. His feet always stay dry, no splashes on him. No statues, no daggers, ${NOFLAG}, no text, no cars.`;
const STOP = 'In the last seconds he slows down and stops, standing still, ';
const PLAIN = 'The way is plain, no lamp posts, no poles, no ropes, no fences, no wires';
const CLEAN = 'The ground behind and under him is always clean, flat and empty: his light steps raise no dust and no sand, no sand piles, nothing follows him, only his own soft shadow';
const ROADS = [
  `runs happily along the wide earth path between the green coffee bushes with red cherries, past the last green terrace, then along a wide stone path between low plain stone garden walls, then through a short wide lane between tall dark red-brown brick houses with white patterns, and out onto a wide square paved with grey stones, while the light slowly turns to fresh morning light. ${PLAIN}, no market stalls. The brown and white calf stays behind; the brown hen only appears in the last seconds, standing still at the side. ${STOP}on the grey paving, looking ahead at the tall brick tower houses with white patterns and arched windows around the square`,
  `turns to the side, away from the brick tower houses, which slide out of view and stay behind, and runs happily down a wide plain stone lane, then along a wide earth path between green vineyards and low stone walls, then along a wide earth path between low brown rocky hills with a few small bushes, while the sky slowly turns bright clear blue. ${PLAIN}, no other buildings on the way. ${CLEAN}. The hen stays behind; the blue lizard only appears in the last seconds, sitting still on a low stone. ${STOP}on the earth path, looking up at the one tall brown stone palace with white window frames on top of its giant rock`,
  `turns to the side, away from the palace on its rock, which slides out of view and stays behind, and runs happily along a wide earth path between brown rocky hills, then up a wide stone path between green mountain terraces and leafy trees, then along a wide cobbled stone path between low old stone houses, while white clouds drift into the sky and the light turns to bright midday light. ${PLAIN}, no market stalls, no umbrellas, nothing hangs over the way. The lizard stays behind; the small grey donkey foal only appears in the last seconds, standing still at the side. ${STOP}on the cobbled stone path, looking ahead at the long white mosque with its small domes and its red and white minaret below the green hill of stone houses`,
  `turns to the side, away from the white mosque, which slides out of view and stays behind, and runs happily down a wide stone path between green trees, then along a wide earth path through a dry valley between high flat-topped brown cliffs, then along a wide earth path between palm trees and green fields, while the light slowly turns to warm late afternoon light. ${PLAIN}, no other buildings on the way. ${CLEAN}. The donkey foal stays behind; the small green bird only appears in the last seconds, sitting still on a low mud wall. ${STOP}on the earth path, looking ahead over the green field and the palm trees at the dense row of very tall mud-brick towers, some with white tops`,
  `turns to the side, away from the mud-brick towers, which slide out of view and stay behind, and runs happily along a wide earth path between palm trees, then along a wide plain path between pale rocks and low green bushes, then over a low gentle rise of white sand and out onto a very wide beach of dry white sand, while the sky slowly turns to soft peach evening light. ${PLAIN}, no boats, no tents, no sunshades. ${CLEAN}. The green bird stays behind; the black cormorant only appears in the last seconds, standing still at the side. ${STOP}on the dry white sand, looking ahead at the turquoise water, the high white dune and the orange-brown cliffs`,
  `turns to the side, away from the sea, which slides out of view and stays behind, and runs happily over the dry white sand, then up a wide pale earth path between low rocks and small green bushes, higher and higher, past a few small umbrella-shaped trees, and out onto a wide flat rocky hilltop, while the sky slowly turns to a purple and orange sunset. ${PLAIN}, no buildings, no tents. ${CLEAN}. The cormorant stays behind; the small brown goat kid only appears in the last seconds, standing still at the side. ${STOP}on the flat rocky ground, looking up at the one giant dragon blood tree like an open green umbrella`,
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/yeh/) — رحلة الياء «🇾🇪 اليمن»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_haraz'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
for (const l of vid.slice(1)) for (const f of l.split('|').slice(1, 3)) if (!fs.existsSync(path.join(OUT, f))) throw new Error(`صورة ناقصة: ${f}`);

// ===== أوصاف مقاطع المشاعر (26.12.2026) بقالب الهاء: [النص المشكول، النقل اللاتيني، اللغة] =====
const PHRASE = {
  // عبارتا المستخدم 26.12، والتشكيل من Claude. الفرح من آية (الزمر 9): لا يُختصر ولا يُغيَّر، وياء «يستوي» تسقط نطقاً قبل همزة الوصل
  happy: ['هَلْ يَسْتَوِي الَّذِينَ يَعْلَمُونَ وَالَّذِينَ لَا يَعْلَمُونْ؟', 'hal yastawi-lladhīna yaʿlamūna wa-lladhīna lā yaʿlamūn', 'Classical Arabic'],
  sad: ['هَذَا الْكَلَامُ غَيْرُ مَقْبُولْ!', 'hādhā l-kalāmu ghayru maqbūl', 'Arabic'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
// قاعدة المستخدم 25.12: صوت الطفل يناسب عمره
const VOICE = 'His voice is light, high and childlike, matching his look, never deep.';
// في الفرح كلمتان مكرّرتان أصلاً (الذين، يعلمون)، فلا تصلح له جملة «لا تتكرّر كلمة»
const ONCE = {
  happy: 'He says the whole phrase exactly once from beginning to end, exactly as written, with every word complete: "lladhīna" and "yaʿlamūn" each belong in it two times, and the word "lā" comes before the last word. No word is left out, added or changed, no stutter, no hesitation.',
  sad: 'He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation.',
};
const say = (k, how) => { const [ar, lat, lang] = PHRASE[k]; return `Only once he faces the camera he ${how}, his mouth fully visible, in ${lang} only one phrase: "${ar}" (${lat}). ${VOICE} ${ONCE[k]} After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.`; };
const EMO = {
  happy: a => STILL + `He turns around at once, very quickly, to face the camera with a big happy smile, his joyful face clearly visible. ${say('happy', 'says happily, proudly and very clearly, in one flowing breath')} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him the whole time.` + BACK,
  sad: a => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('sad', 'says softly and sadly, at a natural speaking pace and very clearly')} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The brown hen happily lifts its head high and flaps its wings on the ground in its place, making no sound.' + X, sad: 'The brown hen becomes sad too: it lowers its head to its chest and lets its wings droop in its place, making no sound.' + X },
  { happy: 'The blue lizard happily lifts its head high and bobs it up and down on its stone, its mouth closed.' + X, sad: 'The blue lizard becomes sad too: it slowly lowers its head and half closes its eyes on its stone.' + X },
  { happy: 'The small grey donkey foal happily lifts its head high, pricks up its ears and swings its tail in its place, its mouth closed.' + X, sad: 'The small grey donkey foal becomes sad too: it lowers its head and its long ears droop in its place, its mouth closed.' + X },
  { happy: 'The small green bird happily bobs its head and flaps its wings on its mud wall, making no sound.' + X, sad: 'The small green bird becomes sad too: it lowers its head to its chest and lets its wings droop on its mud wall, making no sound.' + X },
  { happy: 'The black cormorant happily stretches its neck high and spreads its wings in its place, making no sound.' + X, sad: 'The black cormorant becomes sad too: it bends its long neck down and lets its wings droop in its place, making no sound.' + X },
  { happy: 'The small brown goat kid happily lifts its head high, pricks up its ears and wags its short tail in its place, its mouth closed.' + X, sad: 'The small brown goat kid becomes sad too: it lowers its head and its ears droop in its place, its mouth closed.' + X },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PETS[i][k])}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
