// يكتب prompts.txt و video_prompts.txt لرحلة الدال «🇸🇾 سوريا 2» بقوالب رحلات ش/ص/ط نفسها (17.12.2026)
// الجديد: عبارة الفرح/الحزن العربية داخل وصف كل مقطع، كي تتحرك الشفاه معها
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/dal');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
const TAIL = ' No people, no statues, no faces, no readable writing, no text.';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const ROAD_B = ', with the animals exactly as in the end frame. No people, no statues, no text, no cars.';
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. ';
const BACK = ' Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is and never walks toward the camera. No people, no text.';
const ONLY = ' He says nothing else, no other words, no other language.';
const SAY_HAPPY = 'While facing the camera he shouts clearly in Arabic only one phrase: "جَيِّدٌ جِدًّا!" (jayyidun jiddan).' + ONLY;
const SAY_SAD = 'While facing the camera he says softly and sadly in Arabic only one phrase: "سَأُعِيدُ الْمُحَاوَلَة" (sa-u\'eedu al-muhawala).' + ONLY;
const happy = a => STILL + `He turns around to face the camera with a big happy smile, his joyful face clearly visible, jumps up and down and raises both arms to cheer. ${SAY_HAPPY} ${a}` + BACK;
const sad = a => STILL + `He slowly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop and he lowers his head. ${SAY_SAD} ${a}` + BACK;

const START = 'a quiet stone-paved lane in old Damascus, Syria, pale stone and striped walls, jasmine over a wall, a tall stone archway far ahead. The boy stands in the lane at the centre, looking ahead. Sparrows on a wall. Soft morning light. No people, no cars, no text.';
// [الصورة، المرجع، وصف الصورة، الطريق إليها، حيوان الفرح، حيوان الحزن]
const ST = [
  ['st1_hamidiyah', 'hamidiyah', 'the Al-Hamidiyah covered market in Damascus, Syria, as in image 2: a long straight stone street under a very high arched dark metal roof with tiny holes of sunlight, two-storey shops with closed wooden doors. The boy in the middle of the empty street, looking along it. Pigeons on the ground. Warm light beams.',
    'runs happily along the stone lane and through the tall archway. In the last seconds he reaches the middle of the covered market street, slows down and stops, standing still, looking along the high arched roof', 'The pigeons flutter happily around him.', 'A pigeon walks closer and looks up at him to comfort him.'],
  ['st2_hermon', 'hermon', 'Mount Hermon in Syria, as in image 2: a wide, broad mountain covered with white snow under a clear blue sky, green slopes and rocks below. The boy on a grassy path with patches of snow, looking at the snowy mountain. A red fox sitting on a rock. Bright clear morning light.',
    'runs happily out of the far end of the market into the daylight, then up a green hillside path. In the last seconds he reaches the grassy path with patches of snow, slows down and stops, standing still, looking at the snowy mountain', 'The fox hops happily around him.', 'The fox walks closer and looks up at him to comfort him.'],
  ['st3_krak', 'krak', 'the castle Krak des Chevaliers in Syria, as in image 2: a huge pale stone castle with round towers and double walls on top of a green hill. The boy on a grassy path below the castle, looking up at it. Two goats on the grass. Warm golden light.',
    'runs happily down from the snow through green hills with wildflowers. In the last seconds he reaches the grassy path below the castle, slows down and stops, standing still, looking up at the huge stone castle', 'The goats skip happily around him.', 'A goat walks closer and nudges him gently to comfort him.'],
  ['st4_idlib', 'idlib', 'the green countryside of Idlib, Syria, as in image 2: ancient pale limestone houses with square doorways and triangular gables, standing among old olive trees and red soil. The boy on a path between the olive trees, looking at the stone houses. A small grey donkey under a tree. Soft afternoon light.',
    'runs happily north through green hills into groves of old olive trees. In the last seconds he reaches the path between the olive trees, slows down and stops, standing still, looking at the ancient stone houses', 'The donkey trots happily around him.', 'The donkey walks closer and lowers its head to him to comfort him.'],
  ['st5_euphrates', 'euphrates', 'the Euphrates river near Deir ez-Zor, Syria, as in image 2: a very wide calm blue-green river, sandy banks with reeds and green trees, a small empty wooden boat at the shore, low desert cliffs far away. No bridge. The boy on the sandy bank, looking at the river. White ducks near the reeds. Golden light.',
    'runs happily east out of the olive groves across a wide grassy plain. In the last seconds he reaches the sandy river bank, slows down and stops, standing still, looking at the wide river', 'The ducks flap their wings happily around him.', 'A duck waddles closer and looks up at him to comfort him.'],
  ['st6_palmyra', 'palmyra', 'ancient Palmyra in Syria before 2015, as in image 2: the complete monumental triple stone arch and a long row of tall golden columns along a wide sandy street, palm trees, desert hills behind. Nothing destroyed. The boy on the street, looking at the arch. A young camel beside a column. Soft sunset light.',
    'runs happily away from the river across the golden desert toward a palm oasis. In the last seconds he reaches the wide sandy street, slows down and stops, standing still, looking at the tall stone arch and columns', 'The young camel trots happily around him.', 'The young camel walks closer and lowers its head to him to comfort him.'],
];

fs.mkdirSync(path.join(OUT, 'refs'), {recursive: true}); fs.mkdirSync(path.join(OUT, 'raw'), {recursive: true});
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الدال «🇸🇾 سوريا 2» — لم تُولَّد بعد',
  `0|-|${HEAD}${START}`, ...ST.map((s, i) => `${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${TAIL}`)];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/dal/) — رحلة الدال «🇸🇾 سوريا 2»'];
ST.forEach((s, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_damascus'}.png|${s[0]}.png|10|${ROAD_A}${s[3]}${ROAD_B}`));
ST.forEach((s, i) => { for (const [k, t] of [['happy', happy(s[4])], ['sad', sad(s[5])]]) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${t}`); });
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
