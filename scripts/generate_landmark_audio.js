/*
  توليد صوت معلومة كل مَعلم في الرحلات: «هُنَا [الاسم]، [المكان].»
  المصدر: prototypes/assets/journeys/*.json (name, place, voice)، والملف يُحفَظ في المسار المكتوب في voice
  (مثلاً /audio/landmarks/ض_1.mp3 ⇒ audio/landmarks/ض_1.mp3).
  الصوت Sara نفسه بسرعة ×1.5 (speed 1.2 من ElevenLabs × atempo 1.25) — طلب المستخدم 19.11 بعد أن كانت بطيئة.
  الصوت يُطلب PCM خاماً ويُرمَّز MP3 مرة واحدة فقط (الترميز المزدوج سبّب «خربشة»).

  الاستخدام: node scripts/generate_landmark_audio.js [الحرف...]   — بلا حرف: كل الرحلات، ويتخطّى الموجود
             --force يعيد توليد الموجود
*/
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// المفتاح يُقرأ من ملف خارج المستودع (لا يُكتب في الكود أبداً): %USERPROFILE%\.elevenlabs_key
const ELEVENLABS_KEY = fs.readFileSync(path.join(require('os').homedir(), '.elevenlabs_key'), 'utf8').trim();
const FMT = process.env.FMT || 'pcm_24000';
const ELEVENLABS_MODEL = 'eleven_multilingual_v2';
const VOICE_ID = 'gMB389pj77Qe5nErWNjd'; // Sara — نفس صوت التطبيق

const ROOT = path.join(__dirname, '..');
const JDIR = path.join(ROOT, 'prototypes', 'assets', 'journeys');
const args = process.argv.slice(2), force = args.includes('--force'), only = args.filter(a => !a.startsWith('--'));
const SEED = +((args.find(a => a.startsWith('--seed=')) || '').split('=')[1]) || undefined, SUFFIX = (args.find(a => a.startsWith('--suffix=')) || '').split('=')[1] || '';

const items = [];
for (const f of fs.readdirSync(JDIR).filter(f => f.endsWith('.json'))) {
  const J = JSON.parse(fs.readFileSync(path.join(JDIR, f), 'utf8'));
  for (const s of J.stops) {
    if (!s.voice) continue;
    const base = path.basename(s.voice, '.mp3');
    if (only.length && !only.includes(J.letter) && !only.includes(base)) continue;
    const text = `هُنَا ${s.name.replace(/\s+/g, ' ')}، ${s.place.replace(/\s+/g, ' ')}.`;
    items.push({ letter: J.letter, out: path.join(ROOT, s.voice.replace(/^\//, '')).replace(/\.mp3$/, SUFFIX + '.mp3'), text });
  }
}

async function tts(text, outPath) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=${FMT}`, {
    method: 'POST',
    headers: { 'xi-api-key': ELEVENLABS_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text, model_id: ELEVENLABS_MODEL, ...(SEED ? { seed: SEED } : {}),
      voice_settings: { stability: 0.75, similarity_boost: 0.80, style: 0.0, use_speaker_boost: false, speed: 1.2 },
    }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const raw = outPath + (FMT.startsWith('pcm') ? '.raw.pcm' : '.raw.mp3');
  fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  // أحادي 44.1k/128k مثل بقية أصوات التطبيق، مع قصّ الصمت في الطرفين
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...(FMT.startsWith('pcm') ? ['-f', 's16le', '-ar', FMT.split('_')[1], '-ac', '1'] : []), '-i', raw, '-af',
    'atempo=1.25,silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
    '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '2', outPath]);
  fs.unlinkSync(raw);
}

(async () => {
  const list = [];
  for (const it of items) {
    fs.mkdirSync(path.dirname(it.out), { recursive: true });
    if (!force && fs.existsSync(it.out)) { list.push(it); continue; }
    process.stdout.write(`${path.basename(it.out)}  ${it.text}\n`);
    await tts(it.text, it.out);
    list.push(it);
  }
  if (!SUFFIX && !only.length) fs.writeFileSync(path.join(ROOT, 'audio', 'landmarks', '_texts.json'),
    JSON.stringify(list.map(x => ({ file: path.basename(x.out), letter: x.letter, text: x.text })), null, 1));
  console.log(list.length, 'files');
})().catch(e => { console.error(e.message); process.exit(1); });
