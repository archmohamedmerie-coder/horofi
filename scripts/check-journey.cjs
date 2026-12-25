// يلعب رحلات الحروف كاملة في Chrome ويتأكد أن كل مقاطع الحزن والفرح الـ12 والفيلم تكتمل في اللعبة، بلا أخطاء ولا ملفات ناقصة
// (خطأ مضمون في أول سؤال من كل محطة، ثم الصواب). الأجزاء تعمل بالتوازي، والفيلم والأصوات والمقاطع مسرَّعة.
// يعرف الجواب الصحيح بوسم يُضاف إلى صفحة الرحلة في الذاكرة فقط؛ لا يعدّل أي ملف.
// الاستعمال من جذر المشروع: node scripts/check-journey.cjs ن ل   — بلا حروف: كل الرحلات التي لها فيلمها
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('@playwright/test');
const ROOT = path.resolve(__dirname, '..'), DIR = path.join(ROOT, 'prototypes/assets/journeys');
const PARALLEL = 12, LIMIT = 120000;
const TYPES = { html: 'text/html', js: 'text/javascript', json: 'application/json', css: 'text/css', mp4: 'video/mp4', mp3: 'audio/mpeg', png: 'image/png', jpg: 'image/jpeg', svg: 'image/svg+xml', woff2: 'font/woff2' };
const load = l => JSON.parse(fs.readFileSync(path.join(DIR, l + '.json'), 'utf8'));
const letters = process.argv.slice(2).length ? process.argv.slice(2)
  : fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => f[0]).filter(l => load(l).film.startsWith(l + '/'));

function tagAnswers(html) {
  const HOOK = 'e.onclick = async () => {';
  const parts = html.split(HOOK);
  if (parts.length !== 3) throw new Error('journey.html تغيّر: عدد مواضع الاختيار ' + (parts.length - 1) + ' لا 2');
  return parts[0] + 'e.dataset.right = +(form === q.correct); ' + HOOK + parts[1] + 'e.dataset.right = +o.ok; ' + HOOK + parts[2];
}

// خادم ملفات صغير يدعم Range كي يعمل currentTime في الفيديو
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
  const type = TYPES[path.extname(f).slice(1)] || 'application/octet-stream';
  if (rel.endsWith('/forest-cine/journey.html')) { r.writeHead(200, { 'content-type': type }); return r.end(tagAnswers(fs.readFileSync(f, 'utf8'))); }
  const size = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
  const a = m ? +m[1] : 0, z = m && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (a >= size) { r.writeHead(416); return r.end(); }
  r.writeHead(m ? 206 : 200, { 'content-type': type, 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m && { 'content-range': `bytes ${a}-${z}/${size}` }) });
  fs.createReadStream(f, { start: a, end: z }).on('error', () => r.destroy()).pipe(r);
});

async function playPart(browser, base, letter, ch) {
  const J = load(letter), t0 = Date.now(), bad = [];
  const ctx = await browser.newContext({ viewport: { width: 412, height: 732 } }), p = await ctx.newPage();
  try {
    p.on('pageerror', e => bad.push('JS ' + e.message));
    p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + decodeURIComponent(r.url()).replace(base, '')); });
    await p.addInitScript(() => {
      window.DONE = {};
      const wait = window.setTimeout;   // المهل بنصف مدتها كالمقاطع (×2)، فتبقى النسبة بينهما كما في اللعبة
      window.setTimeout = (f, ms, ...a) => wait(f, (ms || 0) / 2, ...a);
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        if (this.tagName === 'AUDIO') this.playbackRate = 8; else if (this.dataset.f) this.playbackRate = 2;
        return play.call(this);
      };
      document.addEventListener('ended', e => { if (e.target.tagName === 'VIDEO') DONE[e.target.dataset.f || 'film'] = 1; }, true);
      document.addEventListener('error', e => { if (e.target.tagName === 'VIDEO') DONE['خطأ ' + (e.target.dataset.f || 'film')] = 1; }, true);
    });
    await p.goto(`${base}/prototypes/forest-cine/journey.html?l=${encodeURIComponent(letter)}&ch=${ch}&speed=4`);
    await p.click('#start button', { timeout: 30000 });
    let end = false, answered = false;
    while (!end && Date.now() - t0 < LIMIT) {
      const s = await p.evaluate(() => {
        const sad = [...document.querySelectorAll('video')].find(v => /sad/.test(v.dataset.f || ''));
        const pads = [...document.querySelectorAll('.pad.show:not(.bad):not(.sink):not(.ok)')];
        const pick = pads.find(x => !!+x.dataset.right === !!(sad && DONE[sad.dataset.f]));
        if (pick) pick.click();
        const btn = document.querySelector('.screen:not(#start) button');
        return { picked: !!pick, btn: btn && btn.textContent };
      });
      answered = answered || s.picked; end = answered && !!s.btn;
      await p.waitForTimeout(150);
    }
    const done = await p.evaluate(() => Object.keys(DONE));
    const want = J.stops.slice(ch * 2 - 2, ch * 2).flatMap(x => [x.sad, x.happy]).concat(ch === 3 ? ['film'] : []);
    want.filter(w => !done.includes(w)).forEach(w => bad.push('لم يكتمل ' + w));
    done.filter(d => d.startsWith('خطأ')).forEach(d => bad.push(d));
    if (!end) bad.push('لم يصل إلى نهاية الجزء');
  } catch (e) { bad.push('توقف: ' + e.message.split('\n')[0]); }
  await ctx.close();
  return { letter, ch, sec: Math.round((Date.now() - t0) / 1000), bad };
}

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
  const jobs = letters.flatMap(l => [1, 2, 3].map(ch => [l, ch])), out = [];
  await Promise.all(Array.from({ length: PARALLEL }, async () => { while (jobs.length) out.push(await playPart(browser, base, ...jobs.shift())); }));
  await browser.close(); server.close(); server.closeAllConnections();
  for (const l of letters) {
    const r = out.filter(o => o.letter === l), bad = r.flatMap(o => o.bad.map(b => `الجزء ${o.ch}: ${b}`));
    console.log(bad.length ? 'فشل ' : 'سليم ', l, load(l).title, r.map(o => o.sec + 'ث').join(' '), bad.length ? '\n   ' + bad.join('\n   ') : '');
    if (bad.length) process.exitCode = 1;
  }
})();
