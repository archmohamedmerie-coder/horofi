// يكتب prompts.txt لصور رحلة القاف «🇶🇦 قطر» بقوالب الغين (23.12.2026)
// قرار المستخدم 23.12: الناس من أول توليد وبلا أعلام. الصور 0–3 وُلّدت قبل القرار بلا ناس (NOPEOPLE) وأُضيفوا بوصف EDIT؛ 4–6 مباشرة (PEOPLE)
// video_prompts.txt: مقاطع الطريق الستة، ثم الفرح والحزن بقالبي الفاء والغين بعد ملء PHRASE بعبارتي المستخدم
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/qaf');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const NOPEOPLE = ` No people, no cars, ${NOFLAG}, no writing.`;
const PEOPLE = ` Qatari men in white thobes, women in abayas and children on both sides clap for him; nobody in front of him. No cars, ${NOFLAG}, no writing.`; // حدّ وصف الصورة في MagicLight 500 حرف
const EDIT = `Keep image 1 exactly as it is: same boy, same back view, same place and size, same landmark, animals, light and camera. Only add a few Qatari locals, men in white thobes and white headscarves, women in elegant abayas, and children, standing on both sides, clapping for him. Nobody in front of the boy, nobody covers the landmark. Pixar 3D style, vertical. No cars, ${NOFLAG}, no writing.`;
const START = "a wide dry flat sandy path in the desert of Qatar, leading to a huge golden bowl-shaped stadium far ahead on the horizon. The boy at the start of the path at the centre, looking ahead. Low stones, a few palm trees, two small birds on a stone. Clear morning light.";
// 23.12: «لا محطات متشابهة» (طلب المستخدم): البداية كانت تُظهر استاد المحطة 1، والمحطة 6 كانت ككثبان مرزوقة (الغين). عُدّلت الصورتان من نسخة الناس.
const FIX = [
  ['start_desert', `Edit image 1: remove the golden stadium completely. The path now leads into a green grove of tall date palms with a low old mud-brick wall, nothing else on the horizon, no buildings, no towers. Keep the same boy, same back view, same place and size, the same Qatari people clapping on both sides, the same path and light. Pixar 3D style, vertical. No cars, ${NOFLAG}, no writing.`],
  ['st6_udaid', `Edit image 1: remove the camel. The calm turquoise sea now fills the whole middle, wide and bright, with pale cream dunes only on the far shore. Bright midday, clear blue sky, no sunset. One single small sand gazelle stands at the right side. The boy on flat dry pale sand. Keep the same boy, same back view, same place and size, the same Qatari people clapping on both sides. Pixar 3D style, vertical. No cars, ${NOFLAG}, no writing.`],
];
// [الصورة، المرجع، وصف الصورة]
const ST = [
  ['st1_lusail', 'lusail', "Lusail Stadium in Qatar, as in image 2: one huge golden bowl-shaped stadium with a pattern of triangles. The boy on a wide empty pale stone plaza, looking up at it. One single white Arabian oryx with long straight horns standing at the side. Clear morning light."],
  ['st2_towers', 'towers', "the Doha skyline in Qatar, as in image 2: many tall modern glass towers of different shapes across the calm blue bay. The boy on a wide pale stone seaside promenade, looking at the towers. One wooden dhow boat on the water. Seagulls on the ground. Bright daylight."],
  ['st3_souq', 'souq', "Souq Waqif in Doha, Qatar, as in image 2: a wide old market street between sand-coloured buildings with arches, balconies and wooden beams, but sunny, with spice baskets. The boy on flat grey paving, looking ahead. One single falcon on a wooden perch at the side. Warm light."],
  ['st4_mia', 'mia', "Museum of Islamic Art in Doha, Qatar, as in image 2: a cream building of stacked cubes with one square tower, blue sea beside it. The boy on a wide stone walkway, looking up at it. Pigeons on the ground. Bright daylight."],
  ['st5_nmoq', 'nmoq', "National Museum of Qatar in Doha, as in image 2: huge sand-coloured curved discs crossing like a desert rose, seen whole. The boy on a wide pale stone square, looking up at it. One single cat beside him. Warm light."],
  ['st6_udaid', 'udaid', "Khor Al Udaid, Qatar, as in image 2: big smooth golden dunes that meet a calm blue sea inlet. The boy on flat dry sand, looking at them. One single camel with a colourful saddle kneeling at the side. Warm sunset light."],
];
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const ROAD_B = `, with the animals exactly as in the end frame. Qatari locals, men in white thobes and white headscarves, women in abayas, and children, stand along both sides of the way, clapping and cheering him on as he runs past, like in a race. They say no words. No statues, ${NOFLAG}, no barriers, no text, no cars.`;
const ROADS = [
  'runs happily along the dry sandy path into the green palm grove, between the tall date palms, then out onto a wide pale stone plaza. In the last seconds he reaches the middle of the plaza, slows down and stops, standing still, looking up at the huge golden stadium',
  'turns away from the stadium and runs happily along a wide pale stone path between rows of palm trees, then out onto a wide seaside promenade. In the last seconds he reaches the middle of the promenade, slows down and stops, standing still, looking at the tall glass towers across the blue bay',
  'turns away from the sea and runs happily along a wide stone lane between palm trees and plain sand-coloured walls, then into the old market street. In the last seconds he reaches the middle of the street, slows down and stops, standing still, looking ahead at the sand-coloured buildings with arches and wooden beams',
  'runs happily along the old market street, out between the last sand-coloured buildings, along a wide stone path between rows of palm trees beside the blue sea. In the last seconds he reaches the wide pale walkway, slows down and stops, standing still, looking up at the cream stone museum of stacked cubes',
  'turns away from the museum and runs happily along a wide pale stone path between rows of palm trees beside the blue sea, then onto a wide stone square. In the last seconds he reaches the middle of the square, slows down and stops, standing still, looking up at the museum of huge crossing discs',
  'turns away from the museum and runs happily along a dry sandy path past the last palm trees, the ground slowly turning into smooth pale sand, low and empty. In the last seconds he reaches the flat dry sand near the calm turquoise water, slows down and stops, standing still, looking at the wide sea and the pale dunes on the far shore',
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة القاف «🇶🇦 قطر»',
  `0|-|${HEAD}${START}${NOPEOPLE}`, ...ST.map((s, i) => `${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${i < 3 ? NOPEOPLE : PEOPLE}`),
  '# التعديل بإضافة الناس: للصور 0–3 فقط؛ مرجع واحد = الصورة نفسها بلا ناس (raw/*_nopeople.png)', `edit|raw/<name>_nopeople.png|${EDIT}`, ...FIX.map(f => `fix|raw/${f[0]}_people.png|${f[1]}`)];
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');
console.log(img.filter(l => l[0] !== '#').map(l => l.split('|')[2].length).join(' '));
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/qaf/) — رحلة القاف «🇶🇦 قطر»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_desert'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
// عبارتا المستخدم: [النص المشكول، النقل اللاتيني]. ما دامت الخانة null لا تُكتب مقاطعها
const PHRASE = {
  happy: ['هَكَذَا يَكُونُ التِّلْمِيذُ الْمُجْتَهِدْ!', 'hākadhā yakūnu t-tilmīdhu l-mujtahid'],
  sad: ['كَمْ أَنَا خَجُولٌ مِنْ نَفْسِي', 'kam anā khajūlun min nafsī'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
const ONCE = ' He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.';
const say = (how, [ar, lat]) => `Only once he faces the camera he ${how}, his mouth fully visible, in Arabic only one phrase: "${ar}" (${lat}).${ONCE}`;
const EMO = {
  happy: (p, a) => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible. ${say('shouts happily and very clearly, at a natural speaking pace', p)} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him.` + BACK,
  sad: (p, a) => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('says softly and sadly, at a natural speaking pace and very clearly', p)} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
const X2 = ' Only that one animal moves; the others stay still in their places and never circle the boy.';
// حيوان الفرح وحيوان الحزن لكل محطة، كما يظهر في الصور
const PETS = [
  { happy: 'The white oryx lifts its head happily in its place.' + X, sad: 'The white oryx lowers its head and looks at him kindly from its place to comfort him.' + X },
  { happy: 'One seagull flaps its wings happily in its place.' + X2, sad: 'One seagull turns its head and looks at him kindly from its place to comfort him.' + X2 },
  { happy: 'The falcon spreads its wings happily on its perch.' + X, sad: 'The falcon turns its head and looks at him kindly from its perch to comfort him.' + X },
  { happy: 'One pigeon flutters happily in its place.' + X2, sad: 'A pigeon hops a little closer and looks up at him to comfort him.' + X2 },
  { happy: 'The cat swings its tail happily in its place.' + X, sad: 'The cat turns its head and looks up at him kindly from its place to comfort him.' + X },
  { happy: 'The gazelle lifts its head and moves its ears happily in its place.' + X, sad: 'The gazelle lowers its head and looks at him kindly from its place to comfort him.' + X },
];
for (const k of ['happy', 'sad']) if (!PHRASE[k]) console.warn(`${k}: لا عبارة بعد، لم تُكتب مقاطعها`);
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) if (PHRASE[k]) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PHRASE[k], PETS[i][k])}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
