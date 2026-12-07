/*
  موسيقى فرح/حزن مجانية تُصنع بالكود (05.12) — بديل ElevenLabs بعد نفاد الرصيد، وبلا ترخيص خارجي.
  نغمات صندوق موسيقى/بيانو ناعم (توافقيات تخمد أُسّياً) + صدى خفيف بـffmpeg، مدة 6 ث.
  المقترحات في prototypes/assets/audio/reaction_music/candidates/؛ المختار يُنسخ إلى reaction_music/{happy,sad}.mp3.

  الاستخدام: node scripts/synth_reaction_music.cjs
*/
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const OUT = path.join(__dirname, '..', 'prototypes', 'assets', 'audio', 'reaction_music', 'candidates');
const SR = 44100, LEN = 6;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);   // MIDI ⇐ تردد

// timbres: [نسبة التوافقي, سعة] وزمن الخمود
const TIMBRES = {
  musicbox: { partials: [[1, 1], [2, .35], [3, .12], [4.2, .08]], decay: 1.1 },
  pizz:     { partials: [[1, 1], [2, .5], [3, .25], [4, .12]], decay: .28 },
  piano:    { partials: [[1, 1], [2, .45], [3, .2], [4, .1], [5, .05]], decay: 1.8 },
};

// كل قطعة: [زمن البداية بالثواني, MIDI, شدة]
const beat = (bpm, notes) => notes.map(([b, m, v = 1]) => [b * 60 / bpm, m, v]);
const PIECES = {
  // C الكبير: I–V–vi–IV بأربيجات مرحة
  happy_1: ['musicbox', beat(150, [[0,72],[.5,76],[1,79],[1.5,84],[2,79],[2.5,83],[3,86],[3.5,83],[4,81],[4.5,84],[5,88],[5.5,84],[6,77],[6.5,81],[7,84],[7.5,89],[8,84,.9],[8.5,88,.9],[9,91,.9],[10,96,.8],
                          [0,48,.5],[2,55,.5],[4,57,.5],[6,53,.5],[8,48,.5]])],
  happy_2: ['pizz', beat(160, [[0,67],[.5,72],[1,76],[1.5,72],[2,74],[2.5,79],[3,83],[3.5,79],[4,76],[4.5,81],[5,84],[5.5,81],[6,77],[6.5,81],[7,84],[7.5,86],[8,88],[9,84],[10,91,.8],
                          [0,48,.6],[1,55,.4],[2,55,.6],[3,50,.4],[4,57,.6],[5,52,.4],[6,53,.6],[7,48,.4],[8,48,.6],[10,48,.5]])],
  // A الصغير: نزول بطيء ناعم
  sad_1: ['piano', beat(70, [[0,76],[1,72],[2,69],[3,71,.9],[4,67,.8],[5,69,.8],
                          [0,45,.6],[0,52,.4],[2,41,.6],[2,48,.4],[4,43,.6],[4,50,.4],[5,45,.5]])],
  sad_2: ['musicbox', beat(66, [[0,81,.8],[.5,76,.7],[1,72,.7],[1.5,76,.6],[2,77,.8],[2.5,72,.7],[3,69,.7],[3.5,72,.6],[4,74,.7],[4.5,71,.6],[5,68,.6],[5.5,69,.7],
                          [0,57,.4],[2,53,.4],[4,52,.4]])],
};

function render([timbre, notes]){
  const T = TIMBRES[timbre], buf = new Float32Array(SR * LEN);
  for (const [t0, m, v] of notes) {
    const f = hz(m), s0 = Math.floor(t0 * SR);
    for (let i = 0; s0 + i < buf.length; i++) {
      const t = i / SR, env = Math.min(1, t / .004) * Math.exp(-t / T.decay * (1 + (m - 60) / 48));
      if (t > .01 && env < 1e-4) break;
      let x = 0; for (const [r, a] of T.partials) x += a * Math.sin(2 * Math.PI * f * r * t) * Math.exp(-t * r * .6);
      buf[s0 + i] += x * env * v * .18;
    }
  }
  // خفوت في آخر نصف ثانية
  for (let i = 0; i < SR * .5; i++) buf[buf.length - 1 - i] *= i / (SR * .5);
  const pcm = Buffer.alloc(buf.length * 2);
  buf.forEach((x, i) => pcm.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(x * 32767))), i * 2));
  return pcm;
}

fs.mkdirSync(OUT, { recursive: true });
for (const [name, piece] of Object.entries(PIECES)) {
  const raw = path.join(OUT, name + '.pcm'), out = path.join(OUT, name + '.mp3');
  fs.writeFileSync(raw, render(piece));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', raw,
    '-af', 'aecho=0.8:0.6:60|120:0.25|0.15,loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-q:a', '2', out]);
  fs.unlinkSync(raw);
  console.log('saved', path.relative(process.cwd(), out));
}
