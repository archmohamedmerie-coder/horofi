// يكتب prompts.txt لصور رحلة الكاف «🇰🇼 الكويت» بقالب القاف (24.12.2026): الناس من أول توليد وبلا أعلام
// ثم video_prompts.txt لمقاطع الطريق والفرح والحزن، بعد اعتماد الصور السبع (24.12.2026)
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '../prototypes/assets/kaf');
const HEAD = 'Same boy, same back view, camera height and distance as image 1. Pixar 3D style, vertical. New place: ';
const PEOPLE = ' Kuwaiti men in white dishdashas, women in abayas and children on both sides clap for him, nobody in front. No cars, no flags, flagpoles or banners, no writing.'; // حدّ وصف الصورة في MagicLight 500 حرف
// 24.12: كانت صحراء الربيع، واستبدلها المستخدم
const START = "Al Shaheed Park in Kuwait: a wide pale stone path through a green garden with beds of red, yellow and purple flowers, a small calm pond at one side, round trees, no palms, no buildings. Two small birds on a stone. Clear morning light.";
// [الصورة، المرجع، وصف الصورة]. 1 و2 بديلان لفيلكا والمركز العلمي (لا صورة لهما في Unsplash ولا Pexels)، بقرار المستخدم 24.12
const ST = [
  ['st1_maritime', 'maritime', 'Maritime Museum in Kuwait, as in image 2: two big old wooden dhow ships with tall masts, on land, in warm brown colours. The boy on wide pale paving, looking up at them. One single sea turtle at the side. Bright daylight.'],
  ['st2_watertowers', 'watertowers', 'Kuwait water towers, as in image 2: a group of huge mushroom-shaped towers with blue and white stripes, seen whole. The boy on a wide pale stone square, looking up at them. One single white rabbit at the side. Bright daylight.'],
  ['st3_mubarakiya', 'mubarakiya', 'Souq Al-Mubarakiya, Kuwait, as in image 2: a wide market street under a dark wooden roof with a row of hanging lanterns, old wooden doors on both sides. The boy looks ahead. One single cat at the side. Warm lantern light.'],
  ['st4_mosque', 'mosque', 'the Grand Mosque of Kuwait, as in image 2: a wide sand-coloured building with tall square columns, one big low dome, one minaret. The boy on a wide pale stone court, looking up at it. White doves on the ground. Clear blue sky.'],
  ['st5_liberation', 'liberation', 'Liberation Tower in Kuwait City, as in image 2: one very tall slim tower with round decks and a long needle top, seen whole. The boy on a wide stone square, looking up. One single hoopoe on the ground. Pink and orange sunset sky.'],
  ['st6_towers', 'towers', 'Kuwait Towers, as in image 2: three tall white spikes, two of them carrying big balls of blue-green tiles, beside the blue sea. The boy on a wide seaside promenade, looking up. One single pink flamingo at the side. Bright midday.'],
];
fs.copyFileSync(path.join(OUT, '../tah/pyramids_frame.jpg'), path.join(OUT, 'pyramids_frame.jpg'));
const img = ['# n|ref (in refs/)|prompt — image 1 = pyramids_frame.jpg, image 2 = real landmark. GPT Image 2, 9:16. رحلة الكاف «🇰🇼 الكويت»',
  `0|-|${HEAD}${START}${PEOPLE}`, ...ST.map((s, i) => `${i + 1}|${s[1]}.jpg|${HEAD}${s[2]}${PEOPLE}`)];
for (const l of img) { const p = l.split('|')[2]; if (!l.startsWith('#') && p.length > 500) throw new Error(`${p.length} > 500: ${l.slice(0, 40)}`); }
fs.writeFileSync(path.join(OUT, 'prompts.txt'), img.join('\n') + '\n');
console.log(img.slice(1).map(l => l.split('|')[2].length).join(' '));

// ===== أوصاف المقاطع (24.12.2026) بقالب القاف =====
const NOFLAG = 'no flags, no flagpoles, no banners anywhere';
const ROAD_A = 'Pixar style 3D animation. The camera follows directly behind the boy at his shoulder height, always at the same distance, smooth steady forward tracking. The boy keeps his back to the camera the whole time, never turns around, never shows his face. One continuous shot, no cuts. From the very first frame he ';
const ROAD_B = `, with the animals exactly as in the end frame. Kuwaiti locals, men in white dishdashas and white headscarves, women in black abayas, and children, stand along both sides of the way, clapping and cheering him on as he runs past, like in a race. They say no words. No statues, ${NOFLAG}, no barriers, no text, no cars.`;
const ROADS = [
  'runs happily along the pale stone path through the green garden, between the flower beds and the round trees, then out onto wide pale paving. In the last seconds he reaches the middle of the paving, slows down and stops, standing still, looking up at the two big old wooden ships with tall bare masts',
  'turns away from the ships and runs happily along a wide pale stone path between rows of palm trees, then out onto a wide pale stone square. In the last seconds he reaches the middle of the square, slows down and stops, standing still, looking up at the huge mushroom-shaped towers with blue and white stripes',
  'turns away from the striped towers and runs happily along a wide stone lane between palm trees and plain sand-coloured walls, then in under the dark wooden roof of the old market street. In the last seconds he reaches the middle of the street, slows down and stops, standing still, looking ahead under the row of hanging lanterns',
  'runs happily along the old market street under the hanging lanterns, out from under the wooden roof into bright daylight, along a wide pale stone path between palm trees. In the last seconds he reaches the wide pale stone court, slows down and stops, standing still, looking up at the wide sand-coloured mosque with its low dome and one minaret',
  'turns away from the mosque and runs happily along a wide stone path between rows of palm trees while the sky slowly turns to a pink and orange sunset, then onto a wide stone square. In the last seconds he reaches the middle of the square, slows down and stops, standing still, looking up at the one very tall slim tower',
  'turns away from the tall tower and runs happily along a wide stone path between rows of palm trees while the light slowly turns to bright midday, then onto a wide promenade beside the blue sea. In the last seconds he reaches the middle of the promenade, slows down and stops, standing still, looking up at the three white towers with blue-green balls',
];
const vid = ['# name|start|end|seconds|prompt   (relative to prototypes/assets/kaf/) — رحلة الكاف «🇰🇼 الكويت»'];
ROADS.forEach((r, i) => vid.push(`road_${i + 1}|${i ? ST[i - 1][0] : 'start_park'}.png|${ST[i][0]}.png|10|${ROAD_A}${r}${ROAD_B}`));
// عبارتا المستخدم (24.12): [النص المشكول، النقل اللاتيني]
const PHRASE = {
  happy: ['هَكَذَا يُجِيبُ مَنْ يُرَاجِعُ دُرُوسَهُ!', 'hākadhā yujību man yurājiʿu durūsahu'],
  sad: ['هَكَذَا سَيَغْضَبُ مُعَلِّمِي مِنِّي', 'hākadhā sa-yaghḍabu muʿallimī minnī'],
};
const STILL = 'Pixar style 3D animation. The camera stays completely still at the same height and distance, no zoom, no movement. The boy starts with his back to the camera. The front of his T-shirt has wide horizontal stripes in teal and dark green. ';
const BACK = ` Then he turns back and returns to standing still with his back to the camera in exactly the same place and pose as at the start. He stays exactly where he is on dry ground and never walks toward the camera. The locals stay in their places. ${NOFLAG[0].toUpperCase()}${NOFLAG.slice(1)}, no text.`;
const ONCE = ' He says the phrase exactly once from beginning to end; each word is spoken one single time, no word is repeated, no stutter, no hesitation. After the last word he closes his mouth. He finishes speaking completely before he starts to turn back. He says nothing else, no other words, no other language. The locals say no words.';
const say = (how, [ar, lat]) => `Only once he faces the camera he ${how}, his mouth fully visible, in Arabic only one phrase: "${ar}" (${lat}).${ONCE}`;
const EMO = {
  happy: (p, a) => STILL + `He quickly turns around to face the camera with a big happy smile, his joyful face clearly visible. ${say('shouts happily and very clearly, at a natural speaking pace', p)} After he has finished speaking he raises both arms to cheer. ${a} The locals around clap and cheer with him the whole time.` + BACK,
  sad: (p, a) => STILL + `He quickly turns around to face the camera with a clearly sad face, his sad eyes and pouting lips clearly visible, his shoulders drop. ${say('says softly and sadly, at a natural speaking pace and very clearly', p)} ${a} As soon as he turns around, all the locals on both sides, adults and children, stop clapping, their smiles disappear and they become clearly sad with him: sad eyes, lowered eyebrows, downturned mouths, some lower their heads, some put a hand on their heart. Nobody smiles, laughs or claps while he is sad. Only when he has turned his back again do they return to their starting pose.` + BACK,
};
const X = ' Only one single animal, never two; it stays in its place and never circles the boy.';
const X2 = ' The doves stay on the ground in their places and never circle the boy.';
// قاعدة المستخدم 24.12: الحيوان يفرح مع الفرح ويحزن مع الحزن (لا يواسي)
const PETS = [
  { happy: 'The sea turtle happily lifts its head high and waves one front flipper in its place.' + X, sad: 'The sea turtle becomes sad too: it slowly lowers its head to the ground and half closes its eyes in its place.' + X },
  { happy: 'The white rabbit makes small happy hops on the spot with its ears up.' + X, sad: 'The white rabbit becomes sad too: its long ears droop down and it lowers its head in its place.' + X },
  { happy: 'The cat happily lifts its tail high and swings it in its place.' + X, sad: 'The cat becomes sad too: it lowers its head, its ears go flat and its tail drops to the ground in its place.' + X },
  { happy: 'The white doves happily flap their wings in their places.' + X2, sad: 'The white doves become sad too: they lower their heads and let their wings droop in their places.' + X2 },
  { happy: 'The hoopoe happily opens its crest wide and flaps its wings in its place.' + X, sad: 'The hoopoe becomes sad too: it folds its crest flat, lowers its head and lets its wings droop in its place.' + X },
  { happy: 'The flamingo happily lifts its neck high and flaps its wings in its place.' + X, sad: 'The flamingo becomes sad too: it slowly bends its long neck down and lowers its head in its place.' + X },
];
ST.forEach((s, i) => { for (const k of ['happy', 'sad']) vid.push(`${k}_${i + 1}|${s[0]}.png|${s[0]}.png|5|${EMO[k](PHRASE[k], PETS[i][k])}`); });
fs.writeFileSync(path.join(OUT, 'video_prompts.txt'), vid.join('\n') + '\n');
console.log(vid.slice(1).map(l => l.split('|')[0] + ':' + l.split('|')[4].length).join(' '));
