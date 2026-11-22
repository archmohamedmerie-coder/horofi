/*
  توليد الجمل الصوتية المكتوبة في audio/lines.json بإعدادات أصوات المعالم المعتمدة (19.11.2026):
  صوت Sara، speed 1.2 × atempo 1.25 (≈×1.5)، PCM 24k يُرمَّز MP3 مرة واحدة، بلا تعزيز المتحدّث.

  الاستخدام:
    node scripts/generate_voice_lines.js                      كل الجمل، يتخطّى الموجود
    node scripts/generate_voice_lines.js --seed=11 --suffix=_a  نسخة بديلة للمقارنة (file_a.mp3)
    node scripts/generate_voice_lines.js worlds/خ.mp3 --force   جملة واحدة
*/
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const KEY = fs.readFileSync(path.join(require('os').homedir(), '.elevenlabs_key'), 'utf8').trim();
const VOICE_ID = 'gMB389pj77Qe5nErWNjd'; // Sara — نفس صوت التطبيق
const FMT = 'pcm_24000';
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const force = args.includes('--force');
const SEED = +((args.find(a => a.startsWith('--seed=')) || '').split('=')[1]) || undefined;
const SUFFIX = (args.find(a => a.startsWith('--suffix=')) || '').split('=')[1] || '';
const only = args.filter(a => !a.startsWith('--'));
const { lines } = JSON.parse(fs.readFileSync(path.join(ROOT, 'audio', 'lines.json'), 'utf8'));

async function tts(text, out) {
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}?output_format=${FMT}`, {
    method: 'POST',
    headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', ...(SEED ? { seed: SEED } : {}),
      voice_settings: { stability: 0.75, similarity_boost: 0.80, style: 0.0, use_speaker_boost: false, speed: 1.2 } }),
  });
  if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
  const raw = out + '.raw.pcm';
  fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', '24000', '-ac', '1', '-i', raw, '-af',
    'atempo=1.25,silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse',
    '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-q:a', '2', out]);
  fs.unlinkSync(raw);
}

(async () => {
  for (const l of lines) {
    if (only.length && !only.includes(l.file)) continue;
    const out = path.join(ROOT, 'audio', l.file.replace(/\.mp3$/, SUFFIX + '.mp3'));
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (!force && fs.existsSync(out)) continue;
    console.log(path.relative(ROOT, out), ' ', l.text);
    await tts(l.text, out);
  }
})().catch(e => { console.error(e.message); process.exit(1); });
