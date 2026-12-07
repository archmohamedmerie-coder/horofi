// يجمع مقاطع الرحلات في hosting/journeys/L<رمز الحرف>/ لنشرها على Firebase Hosting (firebase deploy --only hosting)
// الاستعمال: node scripts/build-journey-hosting.cjs   — الحروف = كل ملفات prototypes/assets/journeys/*.json
// ويكتب في "v" لكل رحلة بصمة محتوى مقاطعها (في الأصل وفي نسخة android-app/www): إن تغيّر مقطع تغيّرت البصمة،
// فيُنزّل التطبيق مقاطع الرحلة من جديد ويحذف القديمة (journey-cache.js).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const SRC = 'prototypes/assets/journeys', OUT = 'hosting/journeys';
const COPIES = [SRC, 'android-app/www/prototypes/assets/journeys'];
let n = 0, sz = 0;
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.json'))){
  const J = JSON.parse(fs.readFileSync(path.join(SRC, f), 'utf8'));
  const h = crypto.createHash('sha1');
  for (const p of new Set([J.film, ...J.stops.flatMap(s => [s.sad, s.happy])])){
    const i = p.indexOf('/'), d = path.join(OUT, 'L' + p.slice(0, i).codePointAt(0).toString(16));
    fs.mkdirSync(d, {recursive: true});
    const src = path.join(SRC, p); if (!fs.existsSync(src)){ console.log('MISSING', src); process.exitCode = 1; continue; }
    fs.copyFileSync(src, path.join(d, p.slice(i + 1))); n++; sz += fs.statSync(src).size;
    h.update(p).update(fs.readFileSync(src));
  }
  const v = h.digest('hex').slice(0, 10);
  for (const dir of COPIES){
    const jp = path.join(dir, f); if (!fs.existsSync(jp)){ console.log('NO COPY', jp); process.exitCode = 1; continue; }
    let s = fs.readFileSync(jp, 'utf8'); const old = JSON.parse(s).v;
    if (old === v) continue;
    s = /"v":\s*("[^"]*"|\d+)/.test(s) ? s.replace(/"v":\s*("[^"]*"|\d+)/, `"v": "${v}"`) : s.replace(/^\{/, `{\n  "v": "${v}",`);
    if (JSON.parse(s).v !== v) throw new Error('failed to set v in ' + jp);
    fs.writeFileSync(jp, s); console.log('v', jp, old, '→', v);
  }
}
if (!fs.existsSync('hosting/index.html')) fs.writeFileSync('hosting/index.html', '<!doctype html><meta charset="utf-8"><title>Horofi</title>\n');
console.log(n, 'files', (sz / 1e6).toFixed(1), 'MB');
