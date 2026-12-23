// يكتب prompts.txt لصور رحلة الغين «🇲🇦 المغرب» بقوالب الظاء (23.12.2026)
// خطوتان كما في الظاء: الصورة بلا ناس أولاً (raw/*_nopeople.png)، ثم إضافة أهل المغرب بوصف EDIT
// video_prompts.txt: مقاطع الطريق الستة ثم الفرح والحزن بقالب الفاء؛ العبارتان من docs/journey-emotion-phrases.md
// عبارة الحزن الأولى «وها أنا قد عدت بخفي حنين» فشل نطقها مرتين، واستبدلها المستخدم في 23.12
// عبارة الفرح آية (الحجرات 13): تُقال بصوت واضح هادئ، بلا صراخ ولا قفز ولا موسيقى
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/ghayn');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const TAIL = ` No people, no cars, ${NOFLAG}, no writing.`; // حدّ وصف الصورة في MagicLight 500 حرف
const EDIT = `Keep image 1 exactly as it is: same boy, same back view, same place and size, same landmark, animals, light and camera. Only add a few Moroccan locals in traditional djellabas and kaftans, men, women and children, standing on both sides, clapping for him. Nobody in front of the boy, nobody covers the landmark. Pixar 3D style, vertical. No cars, ${NOFLAG}, no writing.`;
const START = "a wide dry flat dirt path in the green Rif mountains of Morocco, leading to a small town of blue and white houses on the slope far ahead. The boy at the start of the path at the centre, looking ahead. Low stone walls, wild flowers, two small birds on a wall. Clear morning light.";
// [الصورة، المرجع، وصف الصورة]
const ST = [
  ['st1_chefchaouen', 'chefchaouen', "Chefchaouen, Morocco: the bright blue alley of image 2 with wide blue steps, blue and white walls, clay flower pots, but wider and sunny. The boy on flat blue paving in front of the steps, looking up at them. One single cat sitting on a step. Morning light."],
  ['st2_boujloud', 'bab', "Bab Boujloud, the Blue Gate of Fes, Morocco: the gate of image 2 with its big horseshoe arch, two small side arches and battlements, but its tiles are deep cobalt blue. The boy on a wide empty stone square, looking at the gate. One single donkey standing at the side. Bright daylight."],
  ['st3_hassan', 'hassan', "Hassan II Mosque in Casablanca, Morocco, as in image 2: one very tall square minaret with green tiles, the wide pale building with green roofs, blue sea beside it. The boy on a wide pale stone plaza, looking up at the minaret. Seagulls on the ground. Bright daylight."],
  ['st4_koutoubia', 'koutoubia', "Koutoubia Mosque in Marrakech, Morocco, as in image 2: one tall square sandstone minaret with a turquoise tile band and golden balls on top, low walls, palm trees. The boy on a wide pink stone plaza, looking up at the minaret. Pigeons on the ground. Warm afternoon light."],
  ['st5_ait', 'ait', "Ait Benhaddou, Morocco: the hill village of image 2, much closer: many red-brown mud-brick houses and square towers with carved patterns, climbing the hill, palm trees below. The boy on a wide dry sandy path, looking up at it. One single goat beside the path. Golden light."],
  ['st6_merzouga', 'merzouga', "Merzouga, Morocco: the huge smooth orange sand dunes of image 2 under a clear blue sky, empty sand, no caravan. The boy on flat sand at the foot of the dunes, looking up at them. One single camel with a colourful saddle kneeling at the side. Warm golden light."],
];
// مقاطع الطريق بقالب الظاء (لا كلام فيها، فلا تنتظر العبارات)
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const ROAD_B = `, with the animals exactly as in the end frame. Moroccan locals in traditional djellabas and kaftans stand along both sides of the way, clapping and cheering him on as he runs past, like in a race. They say no words. No statues, ${NOFLAG}, no barriers, no text, no cars.`;
const HILLS = 'low, smooth and empty hills with a clear empty skyline';
const ROADS = [
  'runs happily along the dry dirt path between low stone walls and olive trees toward the blue town, then into a wide sunny alley with bright blue walls and flat blue paving. In the last seconds he reaches the foot of the wide blue steps, slows down and stops, standing still, looking up at the steps',
  `runs happily up the wide blue steps through the middle of the alley, out of the blue town onto a dry dirt path between ${HILLS}, then onto a wide stone square. In the last seconds he reaches the middle of the square, slows down and stops, standing still, looking up at the big blue gate`,
  'runs happily through the big central arch of the blue gate, along a wide stone lane between plain sand-coloured walls, then out onto a wide pale stone plaza beside the blue sea. In the last seconds he reaches the middle of the plaza, slows down and stops, standing still, looking up at the very tall minaret with green tiles',
  'turns away from the sea and runs happily along a wide dry path between rows of tall palm trees and low pink walls onto a wide pink stone plaza. In the last seconds he reaches the middle of the plaza, slows down and stops, standing still, looking up at the tall sandstone minaret',
  `turns away from the minaret and runs happily along a dry sandy path between ${HILLS}, past a few palm trees. In the last seconds he reaches the wide sandy path below the red-brown mud-brick village on the hill, slows down and stops, standing still, looking up at the village`,
  'turns away from the village and runs happily along a dry sandy path past the last palm trees, the ground slowly turning into smooth orange sand between low, empty dunes. In the last seconds he reaches the flat sand at the foot of the huge dunes, slows down and stops, standing still, looking up at the dunes',
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الغين «🇲🇦 المغرب»',
  `0|-|${HEAD}${START}${TAIL}`, ...ST.map((s, i) => `${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${TAIL}`),
  '# التعديل بإضافة الناس: مرجع واحد = الصورة نفسها بلا ناس (raw/*_nopeople.png)', `edit|raw/<name>_nopeople.png|${EDIT}`];
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');
console.log(img.filter(l => l[0] !== '#').map(l => l.split('|')[2].length).join(' '));
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/ghayn/) — رحلة الغين «🇲🇦 المغرب»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_rif'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
const ONLY = ' He says nothing else, no other words, no other language. The locals say no words.';
const SAY_HAPPY = 'While facing the camera he says in a clear, proud and warm voice, at a calm natural pace, his mouth fully visible, in Arabic only one phrase, as one continuous sentence: "إِنَّ أَكْرَمَكُمْ عِنْدَ اللَّهِ أَتْقَاكُمْ" (inna akramakum ʿinda ḷḷāhi atqākum). The word "اللَّهِ" is pronounced with a heavy, deep, dark, emphatic double L and a deep open "aa", exactly as in the Arabic name "Allah" (IPA: ʕinda ɫɫɑːhi), never with a light thin L. Every word is pronounced fully and correctly. He says the sentence exactly once from beginning to end; no word is repeated, no stutter, no shouting. After the last word he closes his mouth and keeps smiling. No music, no singing.' + ONLY;
const SAY_SAD = 'Only once he faces the camera he says softly and sadly, disappointed with himself, at a natural speaking pace and very clearly, his mouth fully visible, in Arabic only one phrase: "تَبًّا! يَجِبُ أَنْ أُرَكِّزَ أَكْثَرْ" (tabban! yajibu an urakkiza akthar), with one very short pause after "tabban". Pronunciation (IPA): tabban, jadʒibu ʔan ʔurakkiza ʔakθar. "تَبًّا" has a double B and ends with a clear "an"; "أُرَكِّزَ" starts with "u" and has a double K; "أَكْثَرْ" has a soft "th" as in English "think", never "s" or "t". He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth and stays silent. He finishes speaking completely before he starts to turn back.' + ONLY;
const happy = a => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible, standing upright on both feet. ${SAY_HAPPY} After he has finished speaking he raises both arms to cheer. ${a} The locals around smile at him and clap softly.` + BACK;
const sad = a => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${SAY_SAD} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK;
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
const X2 = ' Only that one animal moves; the others stay still in their places and never circle the boy.';
// [حيوان الفرح، حيوان الحزن] لكل محطة، كما يظهر في صور «people»
const PETS = [
  ['The cat swings its tail happily on its step.' + X, 'The cat turns its head and looks at him kindly from its step to comfort him.' + X],
  ['The donkey lifts its head and moves its ears happily in its place.' + X, 'The donkey lowers its head and looks at him kindly from its place to comfort him.' + X],
  ['One seagull flaps its wings happily in its place.' + X2, 'One seagull turns its head and looks at him kindly from its place to comfort him.' + X2],
  ['One pigeon flutters happily in its place.' + X2, 'A pigeon hops a little closer and looks up at him to comfort him.' + X2],
  ['The goat lifts its head happily in its place.' + X, 'The goat turns its head and looks at him kindly from its place to comfort him.' + X],
  ['The camel lifts its head happily in its place.' + X, 'The camel lowers its head and looks at him kindly from its place to comfort him.' + X],
];
ST.forEach((s, i) => { for (const [k, t] of [['happy', happy(PETS[i][0])], ['sad', sad(PETS[i][1])]]) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${t}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
