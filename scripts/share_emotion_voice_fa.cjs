// يضع صوت happy_6 وsad_6 المعتمدين (23.12) على بقية مقاطع مشاعر الفاء، مع مطابقة بداية حركة الفم.
// المصدر fa/raw/ (لا يُمسّ)، والناتج fa/emotions/. التشغيل من جذر المشروع: node scripts/share_emotion_voice_fa.cjs
const { execFileSync } = require('child_process'), fs = require('fs');
const RAW = 'prototypes/assets/fa/raw/', OUT = 'prototypes/assets/fa/emotions/', SR = 48000, PAD = 0.05;
const ff = (a, input) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a], { input, maxBuffer: 1e9 });
const pcmArgs = ['-ac', '2', '-ar', String(SR), '-f', 'f32le'];
const toF = b => new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const load = f => toF(ff(['-i', f, '-vn', ...pcmArgs, '-']));
const cut = (x, a, b) => x.slice(Math.round(a * SR) * 2, Math.round(b * SR) * 2);
const stretch = (x, r) => Math.abs(r - 1) < 0.005 ? x :
  toF(ff([...pcmArgs, '-i', '-', '-af', `atempo=${(1 / r).toFixed(4)}`, ...pcmArgs, '-'], Buffer.from(x.buffer, x.byteOffset, x.byteLength)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// [بداية، نهاية] كل جزء من الكلام بالثواني (قياس design/fa_check/_speech.cjs)
const SRC = { sad: [[0.86, 3.64]], happy: [[0.52, 1.66], [2.02, 4.28]] };
const DST = {
  sad_1: ['sad_1_v2', [[1.0, 3.6]]], sad_2: ['sad_2_v2', [[0.78, 3.46]]], sad_3: ['sad_3', [[1.1, 4.46]]],
  sad_4: ['sad_4', [[1.9, 4.8]]], sad_5: ['sad_5', [[0.86, 4.86]]], sad_6: ['sad_6', null],
  happy_1: ['happy_1', [[0.3, 1.44], [1.86, 4.02]]], happy_2: ['happy_2', [[0.48, 1.8], [2.24, 4.4]]],
  happy_3: ['happy_3', [[0.8, 1.86], [2.32, 4.42]]], happy_4: ['happy_4', [[0.4, 1.6], [2.12, 4.56]]],
  happy_5: ['happy_5', [[0.32, 1.66], [2.14, 4.66]]], happy_6: ['happy_6', null],
};
const voice = { sad: load(RAW + 'sad_6.mp4'), happy: load(RAW + 'happy_6.mp4') };
for (const [name, [file, dst]] of Object.entries(DST)) {
  if (!dst) { fs.copyFileSync(RAW + file + '.mp4', OUT + name + '.mp4'); continue; }
  const kind = name.split('_')[0], src = SRC[kind], v = voice[kind], own = load(RAW + file + '.mp4'), out = Float32Array.from(own);
  const total = own.length / 2 / SR, start = dst[0][0] - PAD, parts = [], log = [];
  src.forEach(([a, b], i) => {
    const [ta, tb] = dst[i], r = clamp((tb - ta) / (b - a), 0.92, 1.12); // لا نبطئ الصوت المعتمد أكثر من 12%
    const sp = stretch(cut(v, a - PAD, b + PAD), r), spEnd = ta - PAD + sp.length / 2 / SR;
    parts.push([ta - PAD, sp]); log.push(r.toFixed(2));
    // ما بعد الكلام: صوت المكان من المقطع المعتمد حتى الجزء التالي أو نهاية الكلام الأصلي
    const next = dst[i + 1] ? dst[i + 1][0] - PAD : Math.min(total, tb + 0.1), need = next - spEnd;
    if (need > 0.02) {
      const amb = cut(v, b + PAD, src[i + 1] ? src[i + 1][0] - PAD : 5.16), len = amb.length / 2 / SR;
      parts.push([spEnd, src[i + 1] ? stretch(amb, need / len) : amb.slice(0, Math.round(Math.min(need, len) * SR) * 2)]);
    }
  });
  const X = Math.round(0.02 * SR), end = Math.max(...parts.map(([t, x]) => t + x.length / 2 / SR));
  const i0 = Math.round(start * SR), i1 = Math.min(own.length / 2, Math.round(end * SR));
  for (let i = i0; i < i1; i++) { // كتم الصوت الأصلي بتلاشٍ قصير
    const g = clamp(Math.max(1 - (i - i0) / X, i1 === own.length / 2 ? 0 : 1 - (i1 - i) / X), 0, 1);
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
  ff([...pcmArgs, '-i', '-', '-i', RAW + file + '.mp4', '-map', '1:v', '-map', '0:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', OUT + name + '.mp4'], Buffer.from(out.buffer));
  console.log(name, 'stretch', log.join(','));
}
