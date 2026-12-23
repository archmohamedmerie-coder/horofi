// يكتب prompts.txt لصور رحلة الفاء «🇮🇶 شمال العراق ووسطه» بقوالب الغين (23.12.2026)
// خطوتان كما في الغين: الصورة بلا ناس أولاً (raw/*_nopeople.png)، ثم إضافة أهل البلد بوصف EDIT
// اللباس كردي في الشمال (البداية و1–3)، وعراقي في سامراء وبغداد (4–6)
// video_prompts.txt: مقاطع الطريق الستة ثم الفرح والحزن بقالب الظاء؛ العبارتان من docs/journey-emotion-phrases.md
// عبارة الحزن طويلة على 5ث، فطُلب فيها إيقاع كلام طبيعي واستدارة سريعة بدل «slowly»
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/fa');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const TAIL = ` No people, no cars, ${NOFLAG}, no writing.`; // حدّ وصف الصورة في MagicLight 500 حرف
const KURD = 'Kurdish locals in traditional baggy suits with sashes and colourful long dresses';
const IRAQ = 'Iraqi locals in traditional white dishdashas, checkered headscarves and black abayas';
const edit = who => `Keep image 1 exactly as it is: same boy, same back view, same place and size, same landmark, animals, light and camera. Only add a few ${who}, men, women and children, standing on both sides, clapping for him. Nobody in front of the boy, nobody covers the landmark. Pixar 3D style, vertical. No cars, ${NOFLAG}, no writing.`;
const START = "a wide dry flat dirt path in the green mountains of northern Iraq, leading to a rocky gorge between two high cliffs far ahead. The boy at the start of the path at the centre, looking ahead. Oak trees, red and yellow wild flowers, two small birds on a rock. Clear morning light.";
// [الصورة، المرجع، وصف الصورة]
const ST = [
  ['st1_gali', 'gali', "Gali Ali Beg waterfall, northern Iraq: the two-step white waterfall of image 2 between dark layered cliffs, green trees, but bright and sunny. The boy on wide flat dry stone ground, far from the water, looking up at it. One single goat standing on a low rock. Morning light."],
  ['st2_erbil', 'erbil', "Erbil Citadel, Iraq: the long high citadel wall of image 2 on its mound, tall brick houses side by side with small arched windows and one arched gate, but sand-coloured bricks and a light blue sky. The boy on a wide empty stone square, looking up at it. Pigeons on the ground. Bright daylight."],
  ['st3_jalil', 'jalil', "Jalil Khayat Mosque in Erbil, Iraq, as in image 2: tall sand-coloured mosque with stacked pale domes, one tall round minaret with balconies, one small green dome at the side. The boy on a wide pale stone plaza, looking up at it. One single cat sitting at the side. Bright daylight."],
  ['st4_malwiya', 'malwiya', "the Malwiya spiral minaret of Samarra, Iraq, as in image 2: a huge sand-coloured brick tower, a ramp winding around it up to a small round top, on a low square base. The boy on wide flat dry sandy ground, looking up at it. One single sheep at the side. Warm afternoon light."],
  ['st5_tigris', 'tigris', "the Tigris river in Baghdad, Iraq: the wide calm river of image 2 with date palms and green bushes on the far bank, one empty wooden boat tied at the bank. The boy on a wide dry paved riverside walkway, far from the water, looking at the river. Ducks resting on the grass. Golden light."],
  ['st6_qishla', 'qishla', "the Qishla clock tower in Baghdad, Iraq: the whole square pale-brick tower of image 2 down to the ground, clock face without numbers, plain arrow on top, long low brick arcades behind. The boy on a wide paved garden path, looking up at it. Sparrows on the ground. Warm light."],
];
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const roadB = who => `, with the animals exactly as in the end frame. ${who} stand along both sides of the way, clapping and cheering him on as he runs past, like in a race. They say no words. No statues, ${NOFLAG}, no barriers, no text, no cars.`;
const HILLS = 'low, smooth and empty hills with a clear empty skyline';
const DRY = ', his feet always on dry ground, no splashes';
const ROADS = [
  `runs happily along the dry dirt path between oak trees into the rocky gorge${DRY}. In the last seconds he reaches the wide flat stone ground, slows down and stops, standing still, looking up at the white waterfall`,
  `turns away from the waterfall and runs happily out of the gorge along a dry dirt path between ${HILLS}, then onto a wide stone square. In the last seconds he reaches the middle of the square, slows down and stops, standing still, looking up at the long citadel wall`,
  'turns away from the citadel and runs happily along a wide stone lane between plain sand-coloured walls and green trees, then out onto a wide pale stone plaza. In the last seconds he reaches the middle of the plaza, slows down and stops, standing still, looking up at the mosque with its domes and tall minaret',
  `turns away from the mosque and runs happily along a dry dirt path between ${HILLS}, the ground slowly turning sandy and flat. In the last seconds he reaches the flat sandy ground below the huge spiral minaret, slows down and stops, standing still, looking up at it`,
  `turns away from the spiral minaret and runs happily along a dry path between tall date palms onto a wide paved riverside walkway${DRY}. In the last seconds he reaches the middle of the walkway, slows down and stops, standing still, looking at the wide calm river`,
  'turns away from the river and runs happily along a wide paved path between date palms and low brick walls into a green garden. In the last seconds he reaches the middle of the garden path, slows down and stops, standing still, looking up at the brick clock tower',
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الفاء «🇮🇶 شمال العراق ووسطه»',
  `0|-|${HEAD}${START}${TAIL}`, ...ST.map((s, i) => `${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${TAIL}`),
  '# التعديل بإضافة الناس: مرجع واحد = الصورة نفسها بلا ناس (raw/*_nopeople.png)',
  `edit 0-3|raw/<name>_nopeople.png|${edit(KURD)}`, `edit 4-6|raw/<name>_nopeople.png|${edit(IRAQ)}`];
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');
console.log(img.filter(l => l[0] !== '#').map(l => l.split('|')[2].length).join(' '));
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/fa/) — رحلة الفاء «🇮🇶 شمال العراق ووسطه»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_kurdistan'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${roadB(i < 3 ? KURD : IRAQ)}`));
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
const ONLY = ' He says nothing else, no other words, no other language. The locals say no words.';
const SAY_HAPPY = 'While facing the camera he shouts clearly in Arabic only one phrase: "مَا وَهَنَّا، نَحْنُ أَحْفَادُ الْمُثَنَّى!" (mā wahannā, naḥnu aḥfādu l-muthannā).' + ONLY;
const SAY_SAD = 'While facing the camera he says softly and sadly, at a natural speaking pace and very clearly, his mouth fully visible, in Arabic only one phrase, as one continuous sentence: "هَذَا لِأَنَّنِي لَمْ أُرَاجِعْ دَرْسَ الْبَارِحَة" (hādhā li-annanī lam urājiʿ darsa l-bāriḥa). He says the sentence exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth and stays silent.' + ONLY;
const happy = a => STILL + `He turns around to face the camera with a big happy smile, his joyful face clearly visible, jumps up and down and raises both arms to cheer. ${SAY_HAPPY} ${a} The locals around clap and cheer with him.` + BACK;
const sad = a => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${SAY_SAD} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK;
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
const X2 = ' Only that one animal moves; the others stay still in their places and never circle the boy.';
// [حيوان الفرح، حيوان الحزن] لكل محطة، كما يظهر في صور «people»
const PETS = [
  ['The goat lifts its head and bleats happily in its place.' + X, 'The goat turns its head and looks at him kindly from its rock to comfort him.' + X],
  ['One pigeon flutters happily in its place.' + X2, 'A pigeon hops a little closer and looks up at him to comfort him.' + X2],
  ['The cat swings its tail happily in its place.' + X, 'The cat turns its head and looks up at him kindly from its place to comfort him.' + X],
  ['The sheep lifts its head happily in its place.' + X, 'The sheep turns its head and looks at him kindly from its place to comfort him.' + X],
  ['The duck flaps its wings happily in its place.' + X, 'The duck lifts its head and looks at him kindly from its place to comfort him.' + X],
  ['One sparrow flutters happily in its place.' + X2, 'A sparrow hops a little closer and looks up at him to comfort him.' + X2],
];
ST.forEach((s, i) => { for (const [k, t] of [['happy', happy(PETS[i][0])], ['sad', sad(PETS[i][1])]]) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${t}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
