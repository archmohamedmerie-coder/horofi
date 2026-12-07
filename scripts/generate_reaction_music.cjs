/*
  توليد مقترحات موسيقى الفرح والحزن تحت صوت الطفل في مقاطع الرحلات (05.12) — ElevenLabs sound-generation.
  تُحفظ في prototypes/assets/audio/reaction_music/candidates/{happy,sad}_N.mp3 ليختار المستخدم بالسمع.

  الاستخدام: node scripts/generate_reaction_music.cjs [happy|sad] [--n=3]
*/
const fs = require('fs');
const path = require('path');
const os = require('os');

const KEY = fs.readFileSync(path.join(os.homedir(), '.elevenlabs_key'), 'utf8').trim();
const OUT = path.join(__dirname, '..', 'prototypes', 'assets', 'audio', 'reaction_music', 'candidates');
const args = process.argv.slice(2);
const N = +((args.find(a => a.startsWith('--n=')) || '').split('=')[1]) || 3;
const kinds = args.filter(a => !a.startsWith('--'));

const PROMPTS = {
  happy: 'Short cheerful children\'s cartoon celebration music, bright pizzicato strings and glockenspiel, playful and warm, no vocals, no drums solo',
  sad: 'Short gentle sad children\'s cartoon music, soft slow piano and warm strings, tender and comforting, not scary, no vocals',
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const kind of kinds.length ? kinds : Object.keys(PROMPTS)) {
    for (let i = 1; i <= N; i++) {
      const res = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
        method: 'POST',
        headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: PROMPTS[kind], duration_seconds: 6, prompt_influence: 0.5 }),
      });
      if (!res.ok) throw new Error(`${kind}_${i}: ${res.status} ${await res.text()}`);
      const out = path.join(OUT, `${kind}_${i}.mp3`);
      fs.writeFileSync(out, Buffer.from(await res.arrayBuffer()));
      console.log('saved', path.relative(process.cwd(), out));
    }
  }
})().catch(e => { console.error(e.message); process.exit(1); });
