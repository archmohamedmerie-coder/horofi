/* يولّد كل نسخ الشعار من design/logo_redraw/logo.svg بمقاساتها ومواضعها الحالية:
     node scripts/build-logo-assets.cjs
   يشمل: logo.png وLogo.jpeg، وطبقات الافتتاح splash/، وأيقونات أندرويد وiOS وشاشات البدء، وأيقونة صفحة الهبوط وصور المتجر. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const sharp = require(path.join(ROOT, 'android-app/node_modules/sharp'));
const p = f => path.join(ROOT, f);
const src = fs.readFileSync(p('design/logo_redraw/logo.svg'), 'utf8').replace(/\r/g, '');
const full = src.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

const FRAME = { x: 68, y: 146, w: 822 };                  // الإطار الأحمر داخل logo.svg
const BOX = { x: 68, y: 17, w: 928, h: 951 };             // الشعار كله مع الريشة
const VISIBLE = 0.88;                                     // نسبة الإطار من المساحة الظاهرة في الأيقونة

/* عنصر من الشعار حسب id */
function part(id){
  const m = src.match(id === 'feather' ? /<g id="feather">[\s\S]*<\/g>\n<\/g>/ : new RegExp(`<(path|rect) id="${id}"[^>]*/>`));
  if (!m) throw new Error('عنصر مفقود في logo.svg: ' + id);
  return m[0];
}
function swap(s, map){
  for (const [a, b] of map){ if (!s.includes(a)) throw new Error('لون مفقود: ' + a); s = s.split(a).join(b); }
  return s;
}
const tint = (s, c) => s.replace(/fill="#[0-9A-F]{6}"/g, `fill="${c}"`);

/* يرسم body بمقياس s مزاحاً إلى (x,y) على لوحة W×H؛ الصغير يُرسم بأربعة أضعاف ثم يُصغَّر */
function draw(W, H, s, x, y, body, bg){
  const k = Math.max(W, H) <= 1100 ? 4 : 1;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * k}" height="${H * k}" viewBox="0 0 ${W} ${H}">`
    + `${bg || ''}<g transform="translate(${x} ${y}) scale(${s})">${body}</g></svg>`;
  return sharp(Buffer.from(svg), { limitInputPixels: false }).resize(W, H);
}
const fill = (c, x = 0, y = 0, w = '100%', h = '100%') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
/* الإطار في الوسط بعرض frac من اللوحة (الريشة قد تتجاوز الحافة) */
function framed(S, frac){
  const s = S * frac / FRAME.w, o = S * (1 - frac) / 2;
  return draw(S, S, s, o - FRAME.x * s, o - FRAME.y * s, full, fill('#fff'));
}
/* الشعار كاملاً مع الريشة داخل مربع أبيض عند (x,y) */
function fitted(S){
  const s = S * 0.925 / BOX.h;
  return { s, x: (S - BOX.w * s) / 2 - BOX.x * s, y: (S - BOX.h * s) / 2 - BOX.y * s };
}
const written = [];
async function save(img, ...files){
  const buf = await img.toBuffer();
  for (const f of files){ if (!fs.existsSync(p(f))) throw new Error('ملف غير موجود: ' + f); fs.writeFileSync(p(f), buf); written.push(f); }
}
const png = img => img.png({ compressionLevel: 9 });

(async () => {
  // الشعار داخل التطبيق
  await save(png(draw(600, 610, 600 / 1024, 0, 0, full)), 'logo.png', 'android-app/www/logo.png');
  await save(draw(1024, 1041, 1, 0, 0, full, fill('#fff')).flatten({ background: '#fff' }).jpeg({ quality: 95, chromaSubsampling: '4:4:4' }), 'Logo.jpeg', 'android-app/www/Logo.jpeg');

  // طبقات حركة الافتتاح (playLogoIntro)
  const feather = part('feather'), bowl = part('sad_bowl'), head = part('sad_head');
  // الصاد المكتوبة أولاً: الرأس بلا الذراع القصيرة، مقصوصة على امتداد حدّ القاع
  const sad = '<clipPath id="noArm"><path d="M598.2 463.7L620 506V600H800V380H598.2Z"/></clipPath>' + bowl + `<g clip-path="url(#noArm)">${head}</g>`;
  const black = ['haa', 'hur', 'waw', 'kaf'].map(part).join(''), red = part('fa') + part('x') + bowl;
  const layers = {
    frame: part('frame'), bar: part('bar'), black, red, red_black: tint(red, '#111111'),
    sad_black: tint(sad, '#111111'), sad_red: tint(sad, '#D00000'), sad_green: head, feather,
    pen_black: swap(feather, [['fill="#0B6936"', 'fill="#33363B"']]),
    pen_red: swap(feather, [['fill="#0B6936"', 'fill="#B31212"'], ['<path fill="#111111"', '<path fill="#6E0505"']]),
  };
  for (const n in layers) await save(draw(800, 813, 800 / 1024, 0, 0, layers[n]).webp({ quality: 92, alphaQuality: 100 }), `splash/${n}.webp`, `android-app/www/splash/${n}.webp`);

  // الأيقونات
  const ios = 'android-app/ios/App/App/Assets.xcassets/', res = 'android-app/android/app/src/main/res/';
  const flat = img => png(img.flatten({ background: '#fff' }).removeAlpha()); // آبل وPlay ترفضان الشفافية
  await save(flat(framed(1024, VISIBLE)), 'android-app/resources/icon.png', ios + 'AppIcon.appiconset/AppIcon-512@2x.png');
  await save(flat(framed(1024, VISIBLE * 2 / 3)), 'android-app/resources/icon-foreground.png');
  await save(flat(framed(512, VISIBLE)), 'store_screenshots/play_icon_512.png');
  for (const [S, f] of [[192, 'img/icon.png'], [512, 'store_screenshots/icon_512.png']]){
    const q = fitted(S); await save(flat(draw(S, S, q.s, q.x, q.y, full, fill('#fff'))), f);
  }
  for (const [d, k] of Object.entries({ ldpi: .75, mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })){
    const dir = res + `mipmap-${d}/`, S = 48 * k;
    await save(flat(framed(108 * k, VISIBLE * 2 / 3)), dir + 'ic_launcher_foreground.png');
    for (const n of ['ic_launcher.png', 'ic_launcher_round.png']){ // شكل القصّ (زوايا دائرية أو دائرة) من شفافية الملف الحالي
      const mask = await sharp(fs.readFileSync(p(dir + n))).ensureAlpha().extractChannel(3).raw().toBuffer();
      const rgb = await framed(S, VISIBLE).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer();
      const out = Buffer.alloc(S * S * 4);
      for (let i = 0; i < S * S; i++){ rgb.copy(out, i * 4, i * 3, i * 3 + 3); out[i * 4 + 3] = mask[i]; }
      await save(png(sharp(out, { raw: { width: S, height: S, channels: 4 } })), dir + n);
    }
  }

  // شاشات البدء: عرض بطاقة الشعار حسب أقصر ضلع
  const CARD = { 240: 144, 320: 216, 480: 360, 720: 576, 960: 720, 1280: 864, 2732: 1229 };
  const day = (W, H) => {
    const w = CARD[Math.min(W, H)], s = w / 1024, h = Math.round(1041 * s), x = Math.round((W - w) / 2), y = Math.round((H - h) / 2);
    return png(draw(W, H, s, x, y, full, fill('#9B5DE5') + fill('#fff', x, y, w, h)).flatten({ background: '#9B5DE5' }));
  };
  const night = (W, H) => {
    const S = W === 2732 ? 204 : Math.round(W * .2), x = Math.round((W - S) / 2), y = Math.round((H - S) / 2), q = fitted(S);
    return png(draw(W, H, q.s, x + q.x, y + q.y, full, fill('#111111') + fill('#fff', x, y, S, S)).flatten({ background: '#111111' }));
  };
  for (const d of fs.readdirSync(p(res)).filter(d => d.startsWith('drawable') && fs.existsSync(p(res + d + '/splash.png')))){
    const m = await sharp(fs.readFileSync(p(res + d + '/splash.png'))).metadata();
    await save((d.includes('night') ? night : day)(m.width, m.height), res + d + '/splash.png');
  }
  const sp = ios + 'Splash.imageset/Default@';
  await save(day(2732, 2732), 'android-app/resources/splash.png', ...[1, 2, 3].map(n => `${sp}${n}x~universal~anyany.png`));
  await save(night(2732, 2732), ...[1, 2, 3].map(n => `${sp}${n}x~universal~anyany-dark.png`));

  // صورة متجر Play العريضة: البطاقة البيضاء وحدها (40,70 بمقاس 360)
  const q = fitted(360), card = await png(draw(360, 360, q.s, q.x, q.y, full, fill('#fff'))).toBuffer();
  const fg = 'store_screenshots/feature_graphic.png';
  await save(png(sharp(fs.readFileSync(p(fg))).composite([{ input: card, left: 40, top: 70 }])), fg);

  console.log(written.length + ' ملفاً');
})().catch(e => { console.error(e); process.exit(1); });
