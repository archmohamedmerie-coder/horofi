// يكتب prompts.txt لصور رحلة الهاء «🇯🇴 الأردن» بقالب النون (25.12.2026): الناس من أول توليد وبلا أعلام
// المحطات الست بقرار المستخدم 25.12. المجلد heh لأن haa لحرف الحاء.
// الرحلة يوم واحد من الفجر إلى الغسق. اعتمد المستخدم الصور السبع (25.12)، وأوصاف الطريق والمشاعر في آخر الملف.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/heh');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
// حدّ وصف الصورة في MagicLight 500 حرف
const PEOPLE = ' Jordanian men, women and children in colourful clothes on both sides clap for him, nobody in front. No cars, no flags, flagpoles or banners, no writing.';
// البداية بلا قلعة ولا أبراج حتى لا تُظهر المحطة 1. السوسنة السوداء زهرة الأردن الوطنية
const START = 'the green plain of Irbid, Jordan, in spring: a wide earth path between green wheat fields, red poppies and dark purple irises, a small round stone well. No castle, no towers, no palm trees. One single white lamb at the side. Dawn light.';
// [الصورة، المرجع، وصف الصورة]
const ST = [
  // البرج المشقوق وغابة خضراء، لا كقلعة الحصن (د 3) أو قلعة حلب
  ['st1_ajloun', 'ajloun', 'Ajloun Castle, Jordan, as in image 2: a tall pale stone tower split by a deep gap, thick stone walls, seen whole on a hill of green pine and oak trees. The boy on a wide stone path. One single small spotted fawn at the side. Fresh morning light.'],
  // الساحة البيضاوية المنحنية، لا شارع أعمدة مستقيم كتدمر (د 6) أو تيمقاد (ج 4)
  ['st2_jerash', 'jerash', 'the Oval Plaza of Jerash, Jordan, as in image 2: one long row of stone columns in a wide curve around a paved plaza. No arch, no straight street. The boy on the paving. No statues. One single partridge with a red beak at the side. White clouds.'],
  // القبة الزرقاء الكبيرة من الأمام، بلا مآذن: هذا ما يميّزه عن الزيتونة (ن 3) والمسجد الكبير (ك 4)
  ['st3_mosque', 'mosque', 'King Abdullah I Mosque in Amman, as in image 2: one huge low blue mosaic dome, seen whole, over pale walls with blue zigzag patterns. No minarets, plain walls. The boy in the pale courtyard. One single ginger kitten at the side. Midday light.'],
  // سيق ضيق بجدران مموّجة وجدول ضحل، والطفل على الحصى الجاف
  ['st4_mujib', 'mujib', 'Wadi Mujib canyon, Jordan, as in image 2: very high wavy red-brown rock walls, a strip of sky, a shallow clear stream along one side. The boy on a wide dry gravel bank. One single small green frog on a stone. Soft sunbeams from above.'],
  // جبل ضخم ورمل أحمر مفتوح بلا جمال، لا كأكاكوس (ط 5) أو جبل الفيل (ذ 6) أو مرزوقة (غ 6)
  ['st5_rum', 'rum', 'Wadi Rum, Jordan, as in image 2: one giant wide red sandstone mountain on a plain of red-orange sand. No rock arch, no dunes, no camels, no tents. The boy on flat sand. One single small pink rosefinch on a low rock. Warm late afternoon light.'],
  // جبال وردية وغسق بنفسجي، لا شاطئ أبيض (ص 1) ولا سارية العلم
  ['st6_aqaba', 'aqaba', 'Aqaba beach on the Red Sea, Jordan, as in image 2: golden sand, straw sunshades, palm trees, calm turquoise water, pink mountains behind. No boats. The boy on dry sand. One single hermit crab in a spiral shell. Violet and pink dusk sky.'],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الهاء «🇯🇴 الأردن»',
  `0|-|${HEAD}${START}${PEOPLE}`];
ST.forEach((s, i) => {
  if (!fs.existsSync(path.join(OUT, 'refs', `${s[1]}.jpg`))) throw new Error(`مرجع ناقص: ${s[1]}.jpg`);
  img.push(`${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${PEOPLE}`);
});
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');

// ===== أوصاف مقاطع الطريق (25.12.2026) بقالب النون، بعد اعتماد الصور السبع. =====
// دروس النون: الطفل يلتفّ عن المعلم القديم فيخرج من الإطار بدل أن يتلاشى؛ وُصف ما حول الطريق وما فوق رؤوس الناس لمنع الأعلام والأعمدة؛ ولا غبار ولا كتل رمل تتبعه
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const LOCALS = 'Jordanian locals, men, women and children in colourful clothes, stand along both sides of the way on the ground, clapping and cheering him on as he runs past, like in a race. ';
const ROAD_B = `, with everything exactly as in the end frame. ${LOCALS}They say no words. His feet always stay dry, no splashes on him. No statues, ${NOFLAG}, no text, no cars.`;
const STOP = 'In the last seconds he slows down and stops, standing still, ';
const PLAIN = 'The way is plain, no lamp posts, no poles, no ropes, no fences';
const ROADS = [
  `runs happily along the wide earth path between the green wheat fields, red poppies and purple irises, past the last field, then up a gentle wide stone path into a green forest of pine and oak trees, with only trees and bushes on both sides, while the light slowly turns to fresh morning light. ${PLAIN}, the sky is empty and clear. The round well and the white lamb stay behind; the spotted fawn only appears in the last seconds, standing still at the side. ${STOP}on the wide stone path, looking up at the tall pale stone castle tower split by a deep gap, on its hill of green trees`,
  `turns to the side, away from the castle hill, which slides out of view and stays behind, and runs happily down a wide stone path between green oak trees, then along a wide earth path between old olive trees and wild flowers, and out onto a wide paved stone plaza, while a few white clouds drift into the sky. ${PLAIN}, nothing tall except trees until the columns. The spotted fawn stays behind; the partridge only appears in the last seconds, standing still at the side. ${STOP}on the stone paving, looking ahead at the one long row of ancient stone columns in a wide curve around the plaza`,
  `turns to the side, away from the curved row of stone columns, which slides out of view and stays behind, and runs happily along a wide earth path between old olive trees and green grass, then along a wide plain stone path between low plain pale stone walls with green bushes, and out into a bright pale courtyard, while the light slowly turns to clear midday light. ${PLAIN}, no market stalls, no towers. The partridge stays behind; the ginger kitten only appears in the last seconds, sitting still at the side. ${STOP}in the pale patterned courtyard, looking ahead at the one huge low blue mosaic dome over the pale stone walls`,
  `turns to the side, away from the blue dome, which slides out of view and stays behind, and runs happily along a wide plain stone path between low bushes, then along a wide earth path between low bare red-brown hills, then between rock walls that grow higher and higher on both sides, until only a strip of sky is left above him, while soft sunbeams fall from above. ${PLAIN}, no caves, no carvings in the rock. A shallow clear stream runs along one side only and he always runs on the wide dry gravel bank beside it. The kitten stays behind; the small green frog only appears in the last seconds, sitting still on a stone. ${STOP}on the dry gravel bank, looking ahead between the very high wavy red-brown rock walls`,
  `runs happily on along the dry gravel bank between the high red-brown rock walls, away from the stream, until the walls open wide on both sides and stay behind, then out over a wide open plain of flat red-orange sand with only a few low dry bushes, while the light slowly turns to warm late afternoon light. ${PLAIN}, no tents, no camels, no dunes, no rock arch. The ground behind and under him is always clean, flat and empty: his light steps raise no dust and no sand, no sand piles, nothing follows him, only his own soft shadow. The small pink bird only appears in the last seconds, sitting still on a low rock. ${STOP}on the flat red sand, looking ahead at the one giant wide red sandstone mountain`,
  `turns to the side, away from the giant red mountain, which slides out of view beside him and stays behind, and runs happily over flat red-orange sand, then along a wide plain earth path between low pink-brown hills and palm trees, then onto a wide beach of dry golden sand, while the sky slowly turns to violet and pink dusk. Above the heads of the people there are only palm trees, straw sunshades and the open sky, nothing on the buildings, no poles of any kind, no lamp posts, no tents, no boats. The ground behind and under him is always clean, flat and empty: his light steps raise no dust and no sand, no sand piles, nothing follows him, only his own soft shadow. The pink bird stays behind; the hermit crab only appears in the last seconds, sitting still on the sand. ${STOP}on the dry golden sand, looking ahead at the calm turquoise water, the straw sunshades, the palm trees and the pink mountains`,
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/heh/) — رحلة الهاء «🇯🇴 الأردن»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_irbid'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
for (const l of vid.slice(1)) for (const f of l.split('|').slice(1, 3)) if (!fs.existsSync(path.join(OUT, f))) throw new Error(`صورة ناقصة: ${f}`);

// ===== أوصاف مقاطع المشاعر (25.12.2026) بقالب النون: [النص المشكول، النقل اللاتيني، اللغة] =====
const PHRASE = {
  // عبارتا المستخدم 25.12، والتشكيل و«يا» من Claude. الوقف بالسكون
  happy: ['شُكْرًا، يَا تَطْبِيقِي الرَّائِعْ، صَحِّحْ حُرُوفَكْ!', 'shukran, yā taṭbīqī r-rāʾiʿ, ṣaḥḥiḥ ḥurūfak', 'Arabic'],
  sad: ['أَشْعُرُ بِالْخَجَلِ الشَّدِيدِ أَمَامَكُمْ!', 'ashʿuru bi-l-khajali sh-shadīdi amāmakum', 'Arabic'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
// قاعدة المستخدم 25.12: صوت الطفل يناسب عمره
const VOICE = 'His voice is light, high and childlike, matching his look, never deep.';
const say = (how, [ar, lat, lang]) => `Only once he faces the camera he ${how}, his mouth fully visible, in ${lang} only one phrase: "${ar}" (${lat}). ${VOICE} He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.`;
const EMO = {
  happy: (p, a) => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible. ${say('shouts happily and very clearly, at a natural speaking pace', p)} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him the whole time.` + BACK,
  sad: (p, a) => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('says softly and sadly, at a natural speaking pace and very clearly', p)} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The spotted fawn happily lifts its head high, pricks up its ears and wags its short tail in its place.' + X, sad: 'The spotted fawn becomes sad too: it lowers its head and its ears droop in its place.' + X },
  { happy: 'The partridge happily lifts its head high and flaps its wings on the ground in its place, making no sound.' + X, sad: 'The partridge becomes sad too: it lowers its head to its chest and lets its wings droop in its place, making no sound.' + X },
  { happy: 'The ginger kitten happily lifts its head high and swings its tail in its place, its mouth closed.' + X, sad: 'The ginger kitten becomes sad too: it lowers its head, its ears droop and its tail lies still in its place.' + X },
  { happy: 'The small green frog happily lifts its head high and bobs up and down on its stone, its mouth closed.' + X, sad: 'The small green frog becomes sad too: it slowly lowers its head and half closes its eyes on its stone.' + X },
  { happy: 'The small pink bird happily bobs its head and flaps its wings on its low rock.' + X, sad: 'The small pink bird becomes sad too: it lowers its head to its chest and lets its wings droop on its low rock.' + X },
  { happy: 'The hermit crab happily stretches out of its spiral shell and waves its small claws in its place.' + X, sad: 'The hermit crab becomes sad too: it lowers its small claws and slowly pulls halfway back into its spiral shell in its place.' + X },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PHRASE[k], PETS[i][k])}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
