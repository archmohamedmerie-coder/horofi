/*
  فحص صوت مقاطع الفرح والحزن في كل الرحلات (05.12): هل في المقطع صوت، ومتى يبدأ وينتهي، وما علوّه.
  المصدر: prototypes/assets/journeys/*.json (sad, happy) والمقاطع في المجلد نفسه.

  الاستخدام: node scripts/check-reaction-audio.cjs [الحرف...]
  يخرج بالرمز 1 إن وُجد مقطع بلا مسار صوت أو صامت، أو مستوى صوته بعيد عن الهدف (--target=-16 LUFS ±2، اختياري).
  ملاحظة: «صوت متصل بلا صمت» لا يعني بالضرورة كلاماً (قد يكون ضجيجاً)؛ يُعلَّم ليُسمَع.
*/
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const JDIR = path.join(__dirname, '..', 'prototypes', 'assets', 'journeys');
const args = process.argv.slice(2), only = args.filter(a => !a.startsWith('--'));
const tArg = args.find(a => a.startsWith('--target='));
const TARGET = tArg ? +tArg.split('=')[1] : null;

const ffErr = (file, af) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', af, '-f', 'null', '-'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg failed on ${file}: ${r.stderr.slice(-300)}`);
  return r.stderr;
};

let bad = 0;
const rows = [];
for (const f of fs.readdirSync(JDIR).filter(f => f.endsWith('.json')).sort()) {
  const J = JSON.parse(fs.readFileSync(path.join(JDIR, f), 'utf8'));
  if (only.length && !only.includes(J.letter)) continue;
  J.stops.forEach((s, i) => {
    for (const kind of ['happy', 'sad']) {
      const file = path.join(JDIR, s[kind]);
      const row = { clip: s[kind], note: '' };
      if (!fs.existsSync(file)) { row.note = 'MISSING FILE'; bad++; rows.push(row); continue; }
      const streams = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim();
      if (!streams) { row.note = 'NO AUDIO TRACK'; bad++; rows.push(row); continue; }
      const dur = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim();
      const lufs = +(ffErr(file, 'ebur128').match(/I:\s+(-?[\d.]+) LUFS/g) || ['I: NaN']).pop().match(/-?[\d.]+|NaN/)[0];
      // مقاطع الصوت (غير الصمت) بعتبة -45dB
      const sil = ffErr(file, 'silencedetect=n=-45dB:d=0.25');
      const starts = [...sil.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => +m[1]);
      const ends = [...sil.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
      const silent = []; starts.forEach((st, k) => silent.push([Math.max(0, st), ends[k] !== undefined ? ends[k] : dur]));
      const totalSil = silent.reduce((a, [x, y]) => a + (y - x), 0);
      let snd = []; let t = 0;
      for (const [x, y] of silent) { if (x - t > 0.05) snd.push([t, x]); t = y; }
      if (dur - t > 0.05) snd.push([t, dur]);
      Object.assign(row, { lufs: isFinite(lufs) ? lufs.toFixed(1) : '-inf', sound: snd.map(([x, y]) => `${x.toFixed(1)}–${y.toFixed(1)}`).join(' ') || '—' });
      if (!snd.length || !isFinite(lufs)) { row.note = 'SILENT'; bad++; }
      else if (totalSil < 0.05) row.note = 'continuous sound (listen: voice or noise?)';
      if (TARGET !== null && isFinite(lufs) && Math.abs(lufs - TARGET) > 2) { row.note += (row.note ? '; ' : '') + `LOUDNESS off target ${TARGET}`; bad++; }
      rows.push(row);
    }
  });
}
for (const r of rows) console.log([r.clip.padEnd(14), String(r.lufs ?? '').padStart(6), (r.sound ?? '').padEnd(22), r.note].join('  '));
console.log(`\n${rows.length} clips, ${bad} problem(s)`);
process.exit(bad ? 1 : 0);
