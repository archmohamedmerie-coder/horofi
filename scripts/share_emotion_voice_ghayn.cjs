// يضع صوتي شفشاون happy_1 وsad_1 اللذين اختارهما المستخدم (23.12) على بقية مقاطع مشاعر الغين، مع مطابقة بداية حركة الفم.
// جملة الحزن كاملة بإعادة «يجب أن أركّز أكثر» كما في sad_1 (قرار المستخدم الأخير).
// المصدر ghayn/raw/ (لا يُمسّ)، والناتج ghayn/emotions/. التشغيل من جذر المشروع: node scripts/share_emotion_voice_ghayn.cjs
const { execFileSync } = require('child_process'), fs = require('fs');
const RAW = 'prototypes/assets/ghayn/raw/', OUT = 'prototypes/assets/ghayn/emotions/', SR = 48000, PAD = 0.05;
const ff = (a, input) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { input, maxBuffer: 1e9 });
const pcmArgs = ['-ac', '2', '-ar', String(SR), '-f', 'f32le'];
const toF = b => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const load = f => toF(ff(['-i', f, '-vn', ...pcmArgs, '-']));
const cut = (x, a, b) => x.slice(Math.round(a * SR) * 2, Math.round(b * SR) * 2);
const stretch = (x, r) => Math.abs(r - 1) < 0.005 ? x :
  toF(ff([...pcmArgs, '-i', '-', '-af', `atempo=${(1 / r).toFixed(4)}`, ...pcmArgs, '-'], Buffer.from(x.buffer, x.byteOffset, x.byteLength)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// [بداية، نهاية] كل جزء من الكلام بالثواني (قياس design/fa_check/_speech.cjs)
// الفرح جزآن حول وقفة القاف في «أتْـقاكم»، والحزن «تبّاً» ثم بقية الجملة ثم إعادتها
const SRC = { sad: [[0.52, 1.00], [1.42, 2.84], [3.22, 4.80]], happy: [[0.70, 3.38], [3.68, 4.56]] };
const DST = {
  sad_1: ['sad_1', null], sad_2: ['sad_2_v3', [[0.94, 1.40], [1.90, 3.32], [3.46, 5.04]]], sad_3: ['sad_3', [[0.68, 1.26], [1.80, 3.10], [3.20, 4.78]]],
  sad_4: ['sad_4', [[1.60, 2.02], [2.58, 4.00], [4.24, 5.82]]], sad_5: ['sad_5', [[1.04, 1.38], [1.86, 3.26], [3.54, 5.09]]], sad_6: ['sad_6', [[0.94, 1.38], [1.90, 3.32], [3.46, 5.04]]],
  happy_1: ['happy_1', null], happy_2: ['happy_2_v2', [[0.64, 3.24], [3.48, 4.32]]], happy_3: ['happy_3', [[0.78, 3.04], [3.36, 4.32]]],
  happy_4: ['happy_4', [[0.72, 3.12], [3.40, 4.10]]], happy_5: ['happy_5', [[0.66, 3.32], [3.56, 4.44]]], happy_6: ['happy_6', [[0.68, 3.06], [3.32, 4.20]]],
};
// كلام sad_4 يبدأ متأخراً فلا تتسع مدته للجملة كاملة: تصفيق الناس بعد استدارة الطفل يُعاد 9 لقطات إلى الخلف ثم إلى الأمام
const LONGER = { sad_4: { add: 18 / 24, vf: '[1:v]split=3[a][b][c];[a]trim=end_frame=122[x];[b]trim=start_frame=112:end_frame=121,reverse,setpts=PTS-STARTPTS[y];[c]trim=start_frame=113,setpts=PTS-STARTPTS[z];[x][y][z]concat=n=3,setpts=N/24/TB[v]' } };
const voice = { sad: load(RAW + 'sad_1.mp4'), happy: load(RAW + 'happy_1.mp4') };
for (const [name, [file, dst, min = 0.92]] of Object.entries(DST)) {
  if (!dst) { fs.copyFileSync(RAW + file + '.mp4', OUT + name + '.mp4'); continue; }
  const kind = name.split('_')[0], src = SRC[kind], v = voice[kind], own = load(RAW + file + '.mp4'), long = LONGER[name];
  const out = new Float32Array(own.length + (long ? Math.round(long.add * SR) * 2 : 0)); out.set(own);
  const total = out.length / 2 / SR, start = dst[0][0] - PAD, parts = [], log = [];
  src.forEach(([a, b], i) => {
    const [ta, tb] = dst[i], r = clamp((tb - ta) / (b - a), min, 1.12); // لا نبطئ الصوت المعتمد أكثر من 12%، ولا نسرّعه أكثر من 8%
    const sp = stretch(cut(v, a - PAD, b + PAD), r), spEnd = ta - PAD + sp.length / 2 / SR;
    parts.push([ta - PAD, sp]); log.push(r.toFixed(2));
    // ما بعد الكلام: صوت المكان من المقطع المعتمد حتى الجزء التالي أو نهاية الكلام الأصلي
    const next = dst[i + 1] ? dst[i + 1][0] - PAD : Math.min(total, tb + 0.1), need = kind === 'sad' && !src[i + 1] ? 0 : next - spEnd;
    if (need > 0.02) {
      const amb = cut(v, b + PAD, src[i + 1] ? src[i + 1][0] - PAD : 5.16), len = amb.length / 2 / SR;
      parts.push([spEnd, src[i + 1] ? stretch(amb, need / len) : amb.slice(0, Math.round(Math.min(need, len) * SR) * 2)]);
    }
  });
  const X = Math.round(0.02 * SR), end = kind === 'sad' ? total : Math.max(...parts.map(([t, x]) => t + x.length / 2 / SR));
  const i0 = Math.round(start * SR), i1 = Math.min(out.length / 2, Math.round(end * SR));
  for (let i = i0; i < i1; i++) { // كتم الصوت الأصلي بتلاشٍ قصير
    const g = clamp(Math.max(1 - (i - i0) / X, i1 === out.length / 2 ? 0 : 1 - (i1 - i) / X), 0, 1);
    out[i * 2] *= g; out[i * 2 + 1] *= g;
  }
  const F = Math.round(0.01 * SR);
  for (const [t, x] of parts) {
    const o = Math.round(t * SR), n = x.length / 2;
    for (let i = 0; i < n && o + i < out.length / 2; i++) {
      const g = Math.min(1, (i + 1) / F, (n - i) / F);
      out[(o + i) * 2] += x[i * 2] * g; out[(o + i) * 2 + 1] += x[i * 2 + 1] * g;
    }
  }
  const video = long ? ['-filter_complex', long.vf, '-map', '[v]', '-map', '0:a', '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p'] : ['-map', '1:v', '-map', '0:a', '-c:v', 'copy'];
  ff([...pcmArgs, '-i', '-', '-i', RAW + file + '.mp4', ...video, '-c:a', 'aac', '-b:a', '192k', OUT + name + '.mp4'], Buffer.from(out.buffer));
  console.log(name, 'stretch', log.join(','));
}
