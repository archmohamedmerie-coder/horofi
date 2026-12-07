/*
  إعادة بناء صوت مقاطع الفرح والحزن في الرحلات (05.12):
  - صوت الطفل في كل المقاطع يُوحَّد علوّه إلى TARGET LUFS (ربح ثابت + محدّد قمم، فلا تتغيّر ديناميكية الصوت).
  - موسيقى فرح/حزن تحته (prototypes/assets/audio/reaction_music/{happy,sad}.mp3) أخفض منه بـMUSIC_DB، بظهور واختفاء تدريجيين.
  - VOICE_FROM: صوت حزن ط («أوووف…» غير واضح) يُستبدل بـ«صعبة…» من حزن ص، مزاحاً ليطابق فم الطفل.
  الصورة تُنسخ كما هي (-c:v copy). الأصل يُحفظ مرة واحدة في journeys/_orig/ وكل تشغيل يبني منه، فالتشغيل المتكرر آمن.

  الاستخدام: node scripts/mix-reaction-audio.cjs [الحرف...]
  بعده: node scripts/check-reaction-audio.cjs --target=-16
*/
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const JDIR = path.join(ROOT, 'prototypes', 'assets', 'journeys');
const ORIG = path.join(JDIR, '_orig');
const MUSIC = path.join(ROOT, 'prototypes', 'assets', 'audio', 'reaction_music');
const TARGET = -16, MUSIC_DB = -14;
// صوت مقطع يُؤخذ من مقطع آخر: {الحرف: {النوع: [مقطع المصدر بنفس رقم الوقفة, إزاحة بالثواني (سالب = أبكر)]}}
// «صعبة…» في حزن ص بين 1.9 و2.6 ث، وفم الطفل في حزن ط يتحرك من 1.0 ث
const VOICE_FROM = { 'ط': { sad: ['ص', -0.9] } };

const only = process.argv.slice(2).filter(a => !a.startsWith('--'));
const probe = (f, e) => execFileSync('ffprobe', ['-v', 'error', ...e, '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim();
function lufsOf(file, af){
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', (af ? af + ',' : '') + 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${file}: ${r.stderr.slice(-300)}`);
  const v = +(r.stderr.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0];
  if (!isFinite(v)) throw new Error(`no loudness for ${file}`);
  return v;
}
const orig = rel => { const o = path.join(ORIG, rel); if (!fs.existsSync(o)){ fs.mkdirSync(path.dirname(o), { recursive: true }); fs.copyFileSync(path.join(JDIR, rel), o); } return o; };

// قطع الموسيقى لكل نوع: happy.mp3 أو happy_1.mp3, happy_2.mp3… تتناوب بين الوقفات والحروف للتنويع
const tracks = kind => fs.existsSync(MUSIC) ? fs.readdirSync(MUSIC).filter(x => new RegExp(`^${kind}(_\\d+)?\\.mp3$`).test(x)).sort().map(x => path.join(MUSIC, x)) : [];
const TRACKS = { happy: tracks('happy'), sad: tracks('sad') };

let n = 0;
for (const [fi, f] of fs.readdirSync(JDIR).filter(f => f.endsWith('.json')).sort().entries()) {
  const J = JSON.parse(fs.readFileSync(path.join(JDIR, f), 'utf8'));
  if (only.length && !only.includes(J.letter)) continue;
  J.stops.forEach((s, si) => {
    for (const kind of ['happy', 'sad']) {
      const rel = s[kind], src = orig(rel), dst = path.join(JDIR, rel);
      const dur = +probe(src, ['-show_entries', 'format=duration']);
      const over = VOICE_FROM[J.letter] && VOICE_FROM[J.letter][kind];
      const vSrc = over ? orig(rel.replace(J.letter + '/', over[0] + '/')) : src;
      const shift = over ? over[1] : 0;
      // صوت الطفل: إزاحة إن لزم، ثم ربح ثابت إلى الهدف
      const shiftAf = shift < 0 ? `atrim=start=${-shift},asetpts=PTS-STARTPTS` : shift > 0 ? `adelay=${Math.round(shift * 1000)}:all=1` : 'anull';
      const vGain = TARGET - lufsOf(vSrc, shiftAf);
      const inputs = ['-i', src, '-i', vSrc];
      let fc = `[1:a]${shiftAf},volume=${vGain.toFixed(2)}dB,apad,atrim=0:${dur}[v]`, out = '[v]';
      const list = TRACKS[kind], mus = list.length ? list[(si + fi) % list.length] : null;
      if (mus) {
        const mGain = TARGET + MUSIC_DB - lufsOf(mus);
        inputs.push('-stream_loop', '-1', '-i', mus);
        fc += `;[2:a]atrim=0:${dur},asetpts=PTS-STARTPTS,volume=${mGain.toFixed(2)}dB,afade=t=in:d=0.3,afade=t=out:st=${(dur - 0.6).toFixed(2)}:d=0.6[m]` +
              `;[v][m]amix=inputs=2:duration=first:normalize=0[mx]`;
        out = '[mx]';
      }
      fc += `;${out}alimiter=limit=0.89:level=false,aformat=sample_rates=44100:channel_layouts=stereo[a]`;
      const tmp = dst + '.tmp.mp4';
      const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', fc, '-map', '0:v:0', '-map', '[a]',
        '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', tmp], { encoding: 'utf8' });
      if (r.status !== 0) throw new Error(`mix failed for ${rel}: ${r.stderr}`);
      fs.renameSync(tmp, dst);
      n++;
    }
  });
}
console.log(`mixed ${n} clips (music: happy=${TRACKS.happy.length} tracks, sad=${TRACKS.sad.length} tracks)`);
