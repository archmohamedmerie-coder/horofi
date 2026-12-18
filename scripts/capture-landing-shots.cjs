// لقطات صفحة الهبوط من التطبيق الحقيقي (18.12): التطبيق بمحاكي Firebase (tests/firebase-mock.js)،
// مستخدم بطفل اسمه سارة، شاشة 360×720 بدقة 1.5 ⇐ صور 540×1080 كالصور السابقة في img/.
// reducedMotion يتخطّى حركة افتتاح الشعار. الخطوط من Google مسموحة (كي تطابق اللقطة الجهاز)، وكل طلب خارجي آخر محجوب.
// الاستعمال (والخادم app على 4174 يعمل):  node scripts/capture-landing-shots.cjs
const { chromium } = require('playwright');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'img');
const MOCK = path.join(ROOT, 'tests', 'firebase-mock.js');
const BASE = 'http://localhost:4174';
const UID = 'user_A';
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 360, height: 720 }, deviceScaleFactor: 1.5, locale: 'ar', reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.route(/^https?:\/\/(?!localhost|fonts\.googleapis\.com|fonts\.gstatic\.com)/, r => r.abort());
  await page.route(/firebasejs\/.*\.js$/, r => r.fulfill({ body: '', contentType: 'application/javascript' }));
  await page.route(/firebasejs\/.*firebase-app-compat\.js$/, r => r.fulfill({ path: MOCK, contentType: 'application/javascript' }));
  page.on('dialog', d => d.accept());
  const kid = { id: 'c1', name: 'سارة', gender: 'female', country: '', nisba_m: '', nisba_f: '',
    progress: ['ا', 'ب', 'ت', 'ث', 'ج'], stats: { rewardsVersion: 2 } };
  await page.addInitScript(([uid, kid]) => {
    localStorage.setItem(`horofiChildren_${uid}`, JSON.stringify([kid]));
    localStorage.setItem(`horofiActiveChild_${uid}`, JSON.stringify('c1'));
  }, [UID, kid]);

  await page.goto('/horofi-v11-9-29.html');
  await page.waitForFunction(() => typeof window.nav === 'function' && !!window.__fb);
  await page.evaluate(uid => window.__fb.setUser(window.__fb.mkUser({ uid, email: 'a@x.y' })), UID);
  await page.waitForFunction(() => document.querySelector('.screen.active')?.id === 'home');
  await page.evaluate(() => { soundEnabled = false; isSubscribed = true; document.fonts.ready; });
  await sleep(1500);

  const shot = async name => { await sleep(1200); await page.screenshot({ path: path.join(OUT, name) }); console.log('captured', name); };

  await shot('home.png');
  await page.evaluate(() => { nav('letters'); window.scrollTo(0, 0); });
  await shot('letters.png');
  await page.evaluate(() => { openLevelSelect(CONNECTING_LETTERS[0]); window.scrollTo(0, 0); });
  await shot('levels.png');
  await page.evaluate(() => { chooseLevel('beginner', true); window.scrollTo(0, 0); });
  await shot('exercise.png');

  // تركيب الكلمة: أول جولة assemble لحرف الباء، مع اختيار شكل الحرف الأول كي تبدو اللوحة حيّة
  await page.evaluate(() => {
    startWritingOnly(CONNECTING_LETTERS[0]);
    WRI = WROUNDS.findIndex(w => w.kind === 'assemble');
    buildWriteRound(); window.scrollTo(0, 0);
  });
  await sleep(1000);
  // الحرفان الأولان بشكليهما الصحيحين: بداية ثم وسط (الحرف الأول متصل دائماً في جولات الباء)
  await page.evaluate(() => {
    const [a, b] = WROUNDS[WRI].letters;
    aTap(a, 'ini', ARFORMS[a].ini);
    aTap(b, 'med', ARFORMS[b].med);
  });
  await shot('exercise-assemble.png');

  // الكتابة بالإصبع: أول جولة glyph، وخط قصير على اللوح ليظهر أثر الإصبع
  await page.evaluate(() => {
    startWritingOnly(CONNECTING_LETTERS[0]);
    WRI = WROUNDS.findIndex(w => w.kind === 'glyph');
    buildWriteRound(); window.scrollTo(0, 0);
  });
  await sleep(1000);
  const b = await page.locator('#wCanvas').boundingBox();
  await page.mouse.move(b.x + b.width * .62, b.y + b.height * .45); await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(b.x + b.width * (.62 - .22 * i / 12), b.y + b.height * (.45 + .17 * i / 12));
  await page.mouse.up();
  await shot('exercise-trace.png');

  // الحروف الستة التي لا تتصل: الدال
  await page.evaluate(() => {
    startSpecialIdentifyLetter(NONCONNECTING_LETTERS.find(l => l.char === 'د'));
    window.scrollTo(0, 0);
  });
  await shot('exercise-special.png');

  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
