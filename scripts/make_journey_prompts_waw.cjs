// يكتب prompts.txt لصور رحلة الواو «🇲🇦 المغرب والأندلس» بقالب الياء (26.12.2026): الناس من أول توليد وبلا أعلام
// الرحلة يوم واحد من الفجر إلى الغروب، من الجنوب إلى الشمال. اعتمد المستخدم الصور السبع (26.12)، وأوصاف الطريق والمشاعر في آخر الملف.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/waw');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
// حدّ وصف الصورة في MagicLight 500 حرف
const people = who => ` ${who} men, women and children in colourful clothes on both sides clap for him, nobody in front. No cars, flags, poles, banners or writing.`;
const MA = people('Moroccan'), AN = people('Old Andalusian');
// البداية بلا بيوت ولا صبّار ولا أزرق حتى لا تُظهر المحطة 1 ولا تشبه بداية الغين (بلدة بيضاء وزرقاء على سفح)
const START = 'the Ourika valley in the Atlas mountains, Morocco: a wide earth path between almond trees full of pink blossom, high snowy peaks behind. No houses, no cactus. One single baby Barbary monkey on a low rock. Dawn light.';
// صومعة حسان تشبه الكتبية (غ 4): يميّزها قطع الأعمدة وقمة مسطّحة. بهو الأسود: استثناء من «بلا تماثيل» بقرار المستخدم 26.12
// [الصورة، المرجع، وصف الصورة، الناس]
const ST = [
  ['st1_majorelle', 'majorelle', 'Majorelle Garden in Marrakech, as in image 2: a bright cobalt blue house with yellow curtains and green arches, seen whole, among very tall cactus plants. The boy on a wide red path. One single small brown owl on a low blue wall. Morning light.', MA],
  ['st2_hassan', 'hassan', 'Hassan Tower in Rabat, as in image 2: one thick square red-brown stone tower with a flat top, seen whole, behind many rows of short broken round stone columns. The boy on wide stone paving. One single white foal at the side. Bright blue sky.', MA],
  ['st3_hercules', 'hercules', 'inside the Cave of Hercules in Tangier: the tall jagged rock opening of image 2, blue sea and sky behind it, but the cave walls are lit in warm brown. The boy on a wide dry rock floor. One single small grey seal pup at the side. Midday light.', MA],
  ['st4_torre', 'torre_del_oro', 'the Torre del Oro in Seville, as in image 2: one pale golden stone tower with many sides and a small round turret on top, seen whole, beside a calm wide river, palm trees. The boy on a wide stone quay. One single white swan. Afternoon light.', AN],
  ['st5_cordoba', 'cordoba', 'inside the Great Mosque of Cordoba, as in image 2: a forest of dark columns with double red and white striped arches, one behind another. No statues, no pictures. The boy on red brick floor. One single small swallow on the floor. Soft sunbeams.', AN],
  ['st6_alhambra', 'alhambra', 'the Court of the Lions in the Alhambra, Granada, as in image 2: a round fountain on small white stone lions, thin columns and lace-like arches around, no ropes. The boy on white marble. One single small brown rabbit at the side. Pink sunset sky.', AN],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الواو «🇲🇦 المغرب والأندلس»',
  `0|-|${HEAD}${START}${MA}`];
ST.forEach((s, i) => {
  if (!fs.existsSync(path.join(OUT, 'refs', `${s[1]}.jpg`))) throw new Error(`مرجع ناقص: ${s[1]}.jpg`);
  img.push(`${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${s[3]}`);
});
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');

// ===== أوصاف مقاطع الطريق (26.12.2026) بقالب الياء، بعد اعتماد الصور السبع. =====
// دروس الياء: رايات وأعمدة وأسلاك رغم المنع، وتلاشٍ بين محطتين؛ لذلك يُوصف ما حول الطريق كله، ويخرج المعلم السابق من الكادر بالالتفات
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts, no fades. From the very first frame he ';
const locals = who => `${who}, men, women and children in colourful clothes, stand along both sides of the way on the ground, clapping and cheering him on as he runs past, like in a race; nobody crosses the way. `;
const MA_ROAD = locals('Moroccan locals'), AN_ROAD = locals('Andalusian locals');
// الطريق 4 وحده فيه ماء: الناس على الشاطئين فقط، ولا أحد على الماء غير الصيّاد
const SEA_ROAD = 'Moroccan locals on the first shore and Andalusian locals on the second shore, men, women and children in colourful clothes, stand on the dry ground on both sides of the way, clapping and cheering him on; nobody crosses the way, nobody stands in the water. ';
const NOSTATUE = 'No statues';
const LIONS = 'No statues except the small white stone lions under the fountain of the end frame, which are plain stone and never move';
const roadB = (who, statues = NOSTATUE) => `, with everything exactly as in the end frame. ${who}They say no words. His feet always stay dry, no splashes on him. ${statues}, ${NOFLAG}, no text, no cars.`;
const STOP = 'In the last seconds he slows down and stops, standing still, ';
const PLAIN = 'The way is plain, no lamp posts, no poles, no ropes, no fences, no wires';
const CLEAN = 'The ground behind and under him is always clean, flat and empty: his light steps raise no dust and no sand, no sand piles, nothing follows him, only his own soft shadow';
// [الوصف، الخاتمة]
const ROADS = [
  [`runs happily along the wide earth path between the almond trees full of pink blossom, past the last almond tree, then along a wide earth path between tall green palm trees, then through a wide open archway in a plain red-brown earth wall into a green garden, and onto a wide red path between very tall cactus plants, while the light slowly turns to bright morning light. ${PLAIN}, no market stalls. ${CLEAN}. The baby monkey stays behind on its rock; the small brown owl only appears in the last seconds, sitting still on a low blue wall. ${STOP}on the wide red path, looking ahead at the bright cobalt blue house with its yellow curtains and green arches`, roadB(MA_ROAD)],
  [`turns to the side, away from the blue house, which slides out of view and stays behind, and runs happily along the red path out of the garden, then along a wide earth path between tall palm trees, then along a wide plain path between green meadows with wild flowers, and out onto a very wide open place of flat stone paving between rows of short broken round stone columns, while the sky slowly turns bright clear blue. ${PLAIN}, no other buildings on the way. ${CLEAN}. The owl stays behind; the white foal only appears in the last seconds, standing still at the side. ${STOP}on the wide stone paving, looking ahead at the one thick square red-brown stone tower with its flat top behind the rows of columns`, roadB(MA_ROAD)],
  [`turns to the side, away from the stone tower and the columns, which slide out of view and stay behind, and runs happily along a wide earth path between green meadows, then along a wide earth path on a low green hill with the blue sea far away, then down between big brown rocks and through a high wide rocky entrance into a large cave with warm brown walls, while the light outside turns to bright midday light. ${PLAIN}, no buildings, no boats, no stairs. ${CLEAN}. The foal stays behind; the small grey seal pup only appears in the last seconds, sitting still at the side. ${STOP}on the wide dry rock floor inside the cave, looking ahead through the tall jagged rock opening at the blue sea and sky`, roadB(MA_ROAD)],
  // المدة 10ث: خروج من المغارة، ثم القارب، ثم الرصيف. الصيّاد كي لا يعبر طفل البحر وحده
  [`runs happily through the tall rock opening out of the cave into the sunlight and along a short wide dry stone pier, and steps straight onto one wide brown wooden boat with high sides and a flat dry floor, waiting still at its end. He stands still in the middle of the boat, safe between its high sides, while one kind old fisherman sits at the front and steers. The boat glides quickly and smoothly across the calm blue strait, a green coast comes nearer, and it glides into a calm wide river between palm trees and stops beside a wide stone quay. He steps straight onto the dry quay and runs on along it, while the light slowly turns to warm golden afternoon light. The boat is plain, no sail, no mast; it is the only boat on the water. ${PLAIN}. The seal pup stays behind in the cave; the white swan only appears in the last seconds, floating still on the river at the side. ${STOP}on the stone quay, looking ahead at the one pale golden stone tower with many sides and a small round turret on top`, roadB(SEA_ROAD)],
  [`turns to the side, away from the golden tower and the river, which slide out of view and stay behind, and runs happily along a wide stone lane between low plain white houses with flower pots, then across a wide sunny courtyard with rows of green orange trees full of oranges, then through one high wide open archway into a great hall and along its red brick floor between dark stone columns, while the daylight turns to soft warm sunbeams falling in from the side. ${PLAIN}, no market stalls, no sunshades, nothing hangs over the way. The swan stays behind on the river; the small swallow only appears in the last seconds, standing still on the floor. ${STOP}on the red brick floor, looking ahead at the forest of dark columns with double red and white striped arches, one behind another`, roadB(AN_ROAD)],
  [`turns to the side and runs happily between the last columns and out through one high wide open archway into the evening light, so that the striped arches stay behind him out of view, then along a wide earth path between green olive trees on gentle hills, then up a wide stone path between tall dark cypress trees and low green hedges, then through one wide open archway onto a smooth floor of white marble, while the sky slowly turns to a pink sunset. ${PLAIN}, no other buildings on the way. ${CLEAN}. The swallow stays behind; the small brown rabbit only appears in the last seconds, sitting still at the side. ${STOP}on the white marble, looking ahead between the thin columns and lace-like arches at the round fountain on its small white stone lions`, roadB(AN_ROAD, LIONS)],
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/waw/) — رحلة الواو «🇲🇦 المغرب والأندلس»'];
ROADS.forEach(([r, end], i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_ourika'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${end}`));
for (const l of vid.slice(1)) {
  const c = l.split('|');
  if (c.length !== 5) throw new Error(`عدد الحقول ${c.length} لا 5: ${c[0]}`);
  for (const f of c.slice(1, 3)) if (!fs.existsSync(path.join(OUT, f))) throw new Error(`صورة ناقصة: ${f}`);
}

// ===== أوصاف مقاطع المشاعر (26.12.2026) بقالب الياء: [النص المشكول، النقل اللاتيني] =====
const PHRASE = {
  // عبارتا المستخدم 26.12، والتشكيل من Claude. الفرح مقتبس من معنى آية (آل عمران 110) بصياغة المستخدم، وليس نص الآية
  happy: ['نَحْنُ كُنَّا خَيْرَ أُمَّةٍ أُخْرِجَتْ لِلنَّاسْ!', 'naḥnu kunnā khayra ummatin ukhrijat li-n-nās'],
  sad: ['هَذِهِ إِجَابَةٌ لَا تُمَثِّلُنِي حَقِيقَةً!', 'hādhihi ijābatun lā tumaththilunī ḥaqīqatan'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
// قاعدة المستخدم 25.12: صوت الطفل يناسب عمره
const VOICE = 'His voice is light, high and childlike, matching his look, never deep.';
const ONCE = 'He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, left out or changed, no stutter, no hesitation.';
// أخطاء سمعها المستخدم في التوليد الأول (26.12): «كَنّا» بفتح الكاف، و«أخرجت» بلا تاء، و«تمثلوني» بواو ممدودة
// وفي الثاني: «أخريجات» ممدودة، و«حقيقة» بلا «تَنْ»؛ تُكتب «حَقِيقَةً» بتنوين الفتح (تأكيد المستخدم) مع وصف مقاطعها الأربعة
const SOUND = {
  happy: 'The word "كُنَّا" is pronounced with a short "u" after the K, as in "put" (IPA: ˈkunnaː), never "kanna". The word "أُخْرِجَتْ" is three quick, short syllables, "ukh-ri-jat" (IPA: ˈux.ri.d͡ʒat): the "i" is as short as in "rib", the "a" is as short as in "cat", no vowel is stretched, and the word closes with a short T right before "لِلنَّاسْ".',
  sad: 'The word "تُمَثِّلُنِي" has a very short "u" after the L (IPA: tuˈmaθθilunii), never a long "oo", never "tumaththiloonii". The last word "حَقِيقَةً" has four syllables, "ḥa-qī-qa-tan" (IPA: ħaˈqiːqatan): it ends with a clearly heard "tan", a T, a short "a" and an N, and all of it is spoken before his mouth closes.',
};
const say = (k, how) => { const [ar, lat] = PHRASE[k]; return `Only once he faces the camera he ${how}, his mouth fully visible, in Classical Arabic only one phrase: "${ar}" (${lat}). ${SOUND[k]} ${VOICE} ${ONCE} After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.`; };
const EMO = {
  happy: a => STILL + `He turns around at once, very quickly, to face the camera with a big happy smile, his joyful face clearly visible. ${say('happy', 'says happily, proudly and very clearly, in one flowing breath')} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him the whole time.` + BACK,
  sad: a => STILL + `He turns around at once, very quickly, to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('sad', 'says softly and sadly, at a natural speaking pace and very clearly, in one flowing breath')} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
const LIONS_STILL = ' The small white stone lions under the fountain are plain stone and never move.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The small brown owl happily lifts its head high and flaps its wings on the low blue wall, making no sound.' + X, sad: 'The small brown owl becomes sad too: it lowers its head to its chest, half closes its big eyes and lets its wings droop on the low blue wall, making no sound.' + X },
  { happy: 'The white foal happily lifts its head high, pricks up its ears and swings its tail in its place, its mouth closed.' + X, sad: 'The white foal becomes sad too: it lowers its head and its ears droop in its place, its mouth closed.' + X },
  { happy: 'The small grey seal pup happily lifts its head high and claps its front flippers in its place, its mouth closed.' + X, sad: 'The small grey seal pup becomes sad too: it slowly lowers its head to the ground and half closes its eyes in its place, its mouth closed.' + X },
  { happy: 'The white swan happily stretches its neck high and spreads its wings in its place on the water, making no sound.' + X, sad: 'The white swan becomes sad too: it bends its long neck down and lets its wings droop in its place on the water, making no sound.' + X },
  { happy: 'The small swallow happily lifts its head high and flaps its wings on the floor in its place without flying up, making no sound.' + X, sad: 'The small swallow becomes sad too: it lowers its head to its chest and lets its wings droop on the floor in its place, making no sound.' + X },
  { happy: 'The small brown rabbit happily sits up tall, pricks up its long ears and wiggles its tail in its place, its mouth closed.' + X + LIONS_STILL, sad: 'The small brown rabbit becomes sad too: it lowers its head and its long ears droop in its place, its mouth closed.' + X + LIONS_STILL },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PETS[i][k])}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
