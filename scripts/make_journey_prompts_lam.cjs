// يكتب prompts.txt لصور رحلة اللام «🇱🇧 لبنان» بقالب الكاف (24.12.2026): الناس من أول توليد وبلا أعلام
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/lam');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
const PEOPLE = ' Lebanese men, women and children in colourful clothes on both sides clap for him, nobody in front. No cars, no flags, flagpoles or banners, no writing.'; // حدّ وصف الصورة في MagicLight 500 حرف
const START = 'a village in Lebanon: a wide pale stone path between old stone houses with red tiled roofs, flower pots and grapevines, green hills behind, no cedar trees, no sea. One small bird on a low wall. Clear morning light.';
// [الصورة، المرجع، وصف الصورة]. المحطة 4 (جعيتا) بلا صورة في Unsplash ولا Pexels: أبقاها المستخدم (24.12) فتُولَّد من الوصف وحده
const ST = [
  ['st1_cedar', 'cedar', 'the Cedars of Lebanon, as in image 2: one huge old cedar tree with wide flat layers of green branches, seen whole, more cedars behind, a little snow. The boy on a wide earth path, looking up. One single red squirrel at the side. Bright daylight.'],
  ['st2_byblos', 'byblos', 'the old harbour of Byblos, as in image 2: a small round harbour full of colourful wooden boats, old stone tower by the sea. The boy on a wide stone quay, looking ahead. One single white pelican at the side. Warm morning light.'],
  ['st3_cablecar', 'cablecar', 'Jounieh cable car, Lebanon: plain round blue cabins like in image 2 hang on cables above a green mountain, a blue bay and city far below. The boy on a wide stone terrace, looking up. One single hedgehog at the side. Blue sky.'],
  ['st4_jeita', null, 'inside Jeita Grotto, Lebanon: a huge high cave hall, pale golden stalactites hang from the roof, tall stone columns, a turquoise lake below. The boy on a wide stone walkway, looking up. One single small bat on a low rock. Warm golden light.'],
  ['st5_raouche', 'raouche', 'Raouche Rocks in Beirut, as in image 2: two giant pale rocks standing in the sea, the bigger one with an arch through it. The boy on a wide seaside promenade, looking at them. One single red crab at the side. Pink and orange sunset sky.'],
  ['st6_sidon', 'sidon', 'Sidon Sea Castle, as in image 2: an old sand-coloured stone castle in the blue sea, a wide stone bridge leads to it. The boy on the start of the bridge, looking ahead. One single white goose at the side. Bright midday, clear sky.'],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة اللام «🇱🇧 لبنان»',
  `0|-|${HEAD}${START}${PEOPLE}`];
ST.forEach((s, i) => { img.push(`${i + 1}|${s[1] ? s[1] + '.jpg' : '-'}|${HEAD}${s[2]}${PEOPLE}`); });
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));

// ===== أوصاف مقاطع الطريق (24.12.2026) بقالب الكاف، بعد اعتماد الصور السبع. =====
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const ROAD_B = `, with the animal exactly as in the end frame. Lebanese locals, men, women and children in colourful clothes, stand along both sides of the way, clapping and cheering him on as he runs past, like in a race. They say no words. His feet always touch dry ground, no splashes. No statues, ${NOFLAG}, no barriers, no text, no cars.`;
const ROADS = [
  'runs happily along the wide pale stone path between the old stone houses with red tiled roofs, out of the village and up a wide earth path between green cedar trees with a little snow at the sides. In the last seconds he reaches the middle of the wide earth path, slows down and stops, standing still, looking up at the one huge old cedar tree with wide flat layers of branches',
  'turns away from the huge cedar tree and runs happily down a wide earth path between green trees, then along a wide stone lane between old sand-coloured stone walls while the light slowly turns to warm morning light, and out onto a wide stone quay. In the last seconds he reaches the middle of the quay, slows down and stops, standing still, looking ahead at the small harbour with colourful wooden boats and the old stone tower by the sea',
  // 24.12: أُعيد 3 و5 لظهور أعلام وتمثال؛ يُوصف ما حول الطريق كله كي لا يخترع الموديل شيئاً
  'runs happily straight ahead along the wide stone quay, then up a wide stone path with only thick green pine trees and low bushes on both sides, then onto a wide stone terrace high above the blue bay. The sky above the trees is completely empty and clear, nothing tall stands beside the way except the green trees. The small hedgehog only appears in the last seconds, sitting still at the side. In the last seconds he reaches the middle of the terrace, slows down and stops, standing still, looking up at the round blue cable car cabins hanging on their cables',
  'turns away from the cable cars and runs happily along a wide stone path between green trees and pale rocks, then in through a high wide natural cave opening in the mountain, while the daylight slowly turns to warm golden light. In the last seconds he reaches the middle of the wide stone walkway inside the huge cave, slows down and stops, standing still, looking up at the golden stalactites above the turquoise lake',
  'runs happily along the wide stone walkway of the golden cave, out through a high wide natural cave opening straight onto a wide plain stone promenade beside the sea under a pink and orange sunset sky. The promenade is plain and empty, with only the clapping people, the open sea and the empty sky around it, no lamp posts, no poles, no monuments, nothing tall except the two rocks. In the last seconds he reaches the middle of the wide seaside promenade, slows down and stops, standing still, looking at the two giant pale rocks standing in the sea',
  'turns away from the two giant rocks and runs happily along a wide seaside promenade between palm trees while the sunset sky slowly turns to bright blue midday, then onto the start of a wide old stone bridge. In the last seconds he reaches the start of the bridge, slows down and stops, standing still, looking ahead at the old sand-coloured stone castle in the blue sea',
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/lam/) — رحلة اللام «🇱🇧 لبنان»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_village'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
// عبارتا المستخدم (24.12)، والتشكيل من Claude: [النص المشكول، النقل اللاتيني، اللغة]. كلتاهما فصحى: رفض المستخدم العامية (24.12)
const PHRASE = {
  happy: ['إِنَّنَا الْأَبْطَالُ، لَا نَحْنِي الْجِبَاهْ!', 'innanā l-abṭālu, lā naḥnī l-jibāh', 'Arabic'],
  sad: ['مَا قِصَّةُ مُخِّي النَّعْسَانْ؟', 'mā qiṣṣatu mukhkhī n-naʿsān', 'Arabic'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
const ONCE = ' He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.';
const say = (how, [ar, lat, lang]) => `Only once he faces the camera he ${how}, his mouth fully visible, in ${lang} only one phrase: "${ar}" (${lat}).${ONCE}`;
const EMO = {
  happy: (p, a) => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible. ${say('shouts happily and very clearly, at a natural speaking pace', p)} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him the whole time.` + BACK,
  sad: (p, a) => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('says softly and sadly, at a natural speaking pace and very clearly', p)} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The red squirrel makes small happy hops on the spot with its bushy tail up.' + X, sad: 'The red squirrel becomes sad too: its bushy tail drops to the ground and it lowers its head in its place.' + X },
  { happy: 'The white pelican happily lifts its head high and flaps its wings in its place.' + X, sad: 'The white pelican becomes sad too: it slowly lowers its long beak to its chest and lets its wings droop in its place.' + X },
  { happy: 'The hedgehog happily lifts its little nose high and bounces on its feet in its place.' + X, sad: 'The hedgehog becomes sad too: it lowers its nose to the ground and half closes its eyes in its place.' + X },
  { happy: 'The small bat happily opens and flaps its wings while it stays on its low rock.' + X, sad: 'The small bat becomes sad too: it folds its wings around itself, its ears droop and it lowers its head on its low rock.' + X },
  { happy: 'The red crab happily lifts both claws high and waves them in its place.' + X, sad: 'The red crab becomes sad too: it slowly lowers both claws to the ground and sinks down in its place.' + X },
  { happy: 'The white goose happily stretches its neck high and flaps its wings in its place.' + X, sad: 'The white goose becomes sad too: it slowly bends its neck down, lowers its head and lets its wings droop in its place.' + X },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PHRASE[k], PETS[i][k])}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
