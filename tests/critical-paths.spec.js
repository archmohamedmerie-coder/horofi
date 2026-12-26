// @ts-check
/* اختبارات المسارات الحرجة — ستة فقط، كلٌّ منها يمنع خطأً سبّب رفضاً أو تسريباً فعلياً.
   القرار المتفق عليه (06.09.2026): لا إعادة بناء للتطبيق؛ الاختبارات تشغّل الملف
   الحقيقي كما هو وتستدعي دواله مباشرة. */
const { test, expect } = require('@playwright/test');
const { openApp, waitForScreen, signInAs, state } = require('./helpers');

const UID = 'user_A';
const child = (over = {}) => Object.assign(
  { id: 'c1', name: 'سارة', gender: 'female', country: '', nisba_m: '', nisba_f: '', progress: ['ب', 'ت'], stats: { rewardsVersion: 2 } },
  over,
);

/* ─────────────────────────────────────────────────────────────
   1) التوجيه في onAuthStateChanged
   الخطأ الذي يمنعه: الارتداد إلى شاشة التهيئة في كل فتح لمن تخطّاها
   (كان أحد أسباب رفض آبل 5.1.1 الثالث). */
test('1) onAuthStateChanged يوجّه صحيحاً: اسم / تخطّي بلا اسم / لا أطفال / خروج', async ({ page }) => {
  await openApp(page, { seed: {
    [`horofiChildren_${UID}`]: [child()],
    [`horofiActiveChild_${UID}`]: 'c1',
  } });

  // (أ) طفل باسم → الرئيسية، والتحية باسمه
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  let s = await state(page);
  expect(s.uid).toBe(UID);
  expect(s.profileName).toBe('سارة');
  expect(s.greeting).toContain('سارة');
  expect(s.completed).toEqual(['ب', 'ت']);

  // (ب) خروج → شاشة الدخول بهيئتها الطبيعية (زر الضيف ظاهر، زر العودة مخفي)
  await signInAs(page, null, 'login');
  s = await state(page);
  expect(s.uid).toBeNull();
  expect(s.backBtn).toBe('none');
  expect(s.guestSec).toBe('');

  // (ج) مستخدم تخطّى التهيئة: طفل محفوظ بلا اسم → الرئيسية لا التهيئة
  await page.evaluate((uid) => {
    localStorage.setItem(`horofiChildren_${uid}`, JSON.stringify([{ id: 'c9', name: '', gender: 'male', progress: [], stats: { rewardsVersion: 2 } }]));
    localStorage.setItem(`horofiActiveChild_${uid}`, 'c9');
  }, 'user_skipped');
  await signInAs(page, { uid: 'user_skipped', isAnonymous: true }, 'home');
  s = await state(page);
  expect(s.profileName).toBe('');
  expect(s.children).toHaveLength(1);

  // (د) مستخدم بلا أي أطفال → التهيئة
  await signInAs(page, null, 'login');
  await signInAs(page, { uid: 'user_fresh', isAnonymous: true }, 'onboarding');
});

/* ─────────────────────────────────────────────────────────────
   2) تنظيف logoutUser() الكامل
   الخطأ الذي يمنعه: تسريب اسم طفل المستخدم السابق إلى المستخدم/الضيف التالي
   على نفس الجهاز عبر PROFILE أو المفتاحين القديمين غير المرتبطين بـuid. */
test('2) logoutUser يمسح كل أثر للطفل السابق ولا يسرّبه للمستخدم التالي', async ({ page }) => {
  /* أُصلح 19.09.2026: saveChildren لا تكتب بلا uid، وlogoutUser/deleteAccount يحذفان المفتاحين القديمين. */
  await openApp(page, { seed: {
    [`horofiChildren_${UID}`]: [child({ name: 'ليلى', progress: ['ب', 'ت', 'ث'] })],
    [`horofiActiveChild_${UID}`]: 'c1',
    // المفتاحان القديمان (بلا uid) — saveProfile تكتبهما كنسخة احتياطية
    horofiProfile: { name: 'ليلى', gender: 'female' },
    horofiProgress: ['ب', 'ت', 'ث'],
  } });
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  expect((await state(page)).profileName).toBe('ليلى');

  await page.evaluate(() => logoutUser()); // confirm() تُقبل تلقائياً في helpers
  await waitForScreen(page, 'login');

  const s = await state(page);
  expect(s.uid).toBeNull();
  expect(s.profileName).toBe('');
  expect(s.children).toEqual([]);
  expect(s.activeChild).toBeNull();
  expect(s.completed).toEqual([]);
  expect(s.greeting).not.toContain('ليلى');
  expect(s.ls.horofiProfile).toBeUndefined();
  expect(s.ls.horofiProgress).toBeUndefined();
  // بيانات المستخدم A نفسها تبقى تحت مفتاحه (لا تُحذف — هي حسابه)
  expect(s.ls[`horofiChildren_${UID}`]).toContain('ليلى');

  // ضيف جديد على نفس الجهاز: لا يرث ليلى عبر مسار الترحيل
  await signInAs(page, { uid: 'guest_B', isAnonymous: true }, 'onboarding');
  const t = await state(page);
  expect(t.children).toEqual([]);
  expect(t.profileName).toBe('');
  expect(JSON.stringify(t.ls)).not.toContain(`horofiChildren_guest_B`);
});

/* ─────────────────────────────────────────────────────────────
   3) ترقية الضيف تُبقي نفس الـuid
   الخطأ الذي يمنعه: إنشاء uid جديد عند التسجيل يُفقد الاشتراك المدفوع
   (users/{uid}) وتقدّم الأطفال (المفاتيح المرتبطة بـuid). */
test('3) doRegister لضيف يستخدم linkWithCredential ولا يغيّر الـuid', async ({ page }) => {
  /* أُصلح 19.09.2026: إعادة التوجيه بعد الترقية تفحص CHILDREN.length كما في onAuthStateChanged. */
  await openApp(page);
  await signInAs(page, { uid: 'anon_77', isAnonymous: true }, 'onboarding');
  await page.evaluate(() => skipOnboarding());
  await waitForScreen(page, 'home');
  const before = await state(page);
  expect(before.children).toHaveLength(1);

  await page.evaluate(() => {
    upgradeGuestAccount();
    document.getElementById('regEmail').value = 'parent@example.com';
    document.getElementById('regPass').value = 'Strong#Pass1';
    document.getElementById('regConfirm').value = 'Strong#Pass1';
    doRegister();
  });
  await page.waitForFunction(() => /✅/.test(document.getElementById('regErr').textContent));
  await waitForScreen(page, 'home', 4000); // تعيد التوجيه بعد 1200ms

  const calls = await page.evaluate(() => window.__fb.calls);
  expect(calls.linkWithCredential).toBe(1);
  expect(calls.createUserWithEmailAndPassword).toBe(0);

  const user = await page.evaluate(() => ({ uid: window.__fb.currentUser.uid, anon: window.__fb.currentUser.isAnonymous, email: window.__fb.currentUser.email }));
  expect(user.uid).toBe('anon_77');
  expect(user.anon).toBe(false);
  expect(user.email).toBe('parent@example.com');

  const after = await state(page);
  expect(after.uid).toBe('anon_77');
  expect(after.children).toEqual(before.children); // الطفل نفسه بقي
  expect(await page.evaluate(() => document.getElementById('regErr').textContent)).toContain('تقدّم أطفالك محفوظ');
});

/* ─────────────────────────────────────────────────────────────
   4) بوابة الاشتراك: Firestore هو المرجع لا localStorage
   الخطأ الذي يمنعه: فتح الحروف المدفوعة لمن عبث بـlocalStorage أو لمن انتهى
   اشتراكه بينما الجهاز يحتفظ بقيمة قديمة. */
test('4) isLetterFree لا يمنح وصولاً من localStorage وحده — لقطة Firestore تحكم', async ({ page }) => {
  await openApp(page, { seed: { horofiSubscribed: '1' } }); // قيمة مزوَّرة/قديمة
  expect(await page.evaluate(() => FREE_LETTERS)).toEqual(['ا', 'ب']); // قرار 22.09: الألف والباء

  // لا مستند للمستخدم في Firestore → غير مشترك رغم localStorage
  await signInAs(page, { uid: 'sub_user', email: 's@x.y' }, 'onboarding');
  await page.waitForFunction(() => isSubscribed === false);
  // ا وب مفتوحان، وت أُغلق بقرار 22.09، وع مغلق كبقية الحروف
  expect(await page.evaluate(() => [isLetterFree('ا'), isLetterFree('ب'), isLetterFree('ت'), isLetterFree('ع'), localStorage.getItem('horofiSubscribed')])).toEqual([true, true, false, false, '0']);

  // الخادم يكتب subscribed:false صراحةً → يبقى مغلقاً
  await page.evaluate(() => window.__fb.serverWrite('users/sub_user', { subscribed: false }));
  expect(await page.evaluate(() => isLetterFree('ع'))).toBe(false);

  // الخادم (Cloud Function بعد دفع حقيقي) يكتب subscribed:true → يُفتح
  await page.evaluate(() => window.__fb.serverWrite('users/sub_user', { subscribed: true }));
  await page.waitForFunction(() => isSubscribed === true);
  expect(await page.evaluate(() => isLetterFree('ع'))).toBe(true);

  // انتهى الاشتراك → يُغلق فوراً حتى مع بقاء '1' في localStorage
  await page.evaluate(() => { localStorage.setItem('horofiSubscribed', '1'); window.__fb.serverWrite('users/sub_user', { subscribed: false }); });
  await page.waitForFunction(() => isSubscribed === false);
  expect(await page.evaluate(() => isLetterFree('ع'))).toBe(false);
});

/* ─────────────────────────────────────────────────────────────
   5) skipOnboarding يُنشئ طفلاً بلا اسم ولا يرتدّ للتهيئة عند إعادة الفتح
   الخطأ الذي يمنعه: رفض آبل 5.1.1(v) — إلزام المستخدم ببيانات الطفل. */
test('5) skipOnboarding: طفل بلا اسم، الرئيسية، ولا عودة للتهيئة عند إعادة الفتح', async ({ page }) => {
  await openApp(page);
  await signInAs(page, { uid: 'skipper', isAnonymous: true }, 'onboarding');

  await page.evaluate(() => skipOnboarding());
  await waitForScreen(page, 'home');
  let s = await state(page);
  expect(s.children).toHaveLength(1);
  expect(s.children[0].name).toBe('');
  expect(s.activeChild).toBe(s.children[0].id);
  expect(s.ls[`horofiChildren_skipper`]).toBeDefined();

  // إعادة فتح التطبيق = إعادة إطلاق onAuthStateChanged بنفس المستخدم
  await signInAs(page, null, 'login');
  await signInAs(page, { uid: 'skipper', isAnonymous: true }, 'home');
  s = await state(page);
  expect(s.screen).toBe('home');
  expect(s.children).toHaveLength(1);
});

/* ─────────────────────────────────────────────────────────────
   6) شاشة الدخول لمستخدم مسجَّل: مخرج واضح
   الخطأ الذي يمنعه: الطريق المسدود الذي أوقف مراجع آبل (09.09): ضيف عاد إلى
   شاشة الدخول فلم يجد زر الضيف ولا طريقاً واضحاً للعودة. */
test('6) شاشة الدخول: للمسجَّل زرّ عودة ظاهر وزرّ الضيف مخفي، وللخارج العكس', async ({ page }) => {
  await openApp(page);

  // ضيف داخل التطبيق يفتح شاشة الدخول للترقية
  await signInAs(page, { uid: 'g1', isAnonymous: true }, 'onboarding');
  await page.evaluate(() => upgradeGuestAccount());
  await waitForScreen(page, 'login');
  let s = await state(page);
  expect(s.backBtn).toBe('block');
  expect(s.guestSec).toBe('none');
  const backText = await page.evaluate(() => document.getElementById('loginBackBtn').innerText);
  expect(backText).toContain('العودة إلى التطبيق');
  expect(backText).toContain('Back to the app');
  // الزر يعيده فعلاً إلى التطبيق
  await page.evaluate(() => document.getElementById('loginBackBtn').click());
  await waitForScreen(page, 'home');

  // زر الرجوع في الجهاز من شاشة الدخول لمسجَّل يعيده أيضاً ولا يُخرجه
  await page.evaluate(() => { nav('login'); handleHardwareBack(); });
  await waitForScreen(page, 'home');

  // بعد الخروج: زر الضيف يعود والعودة تختفي
  await signInAs(page, null, 'login');
  s = await state(page);
  expect(s.backBtn).toBe('none');
  expect(s.guestSec).toBe('');
});

/* ─────────────────────────────────────────────────────────────
   7) حساب واحد على جهازين: لا يُفقَد التقدّم الأحدث
   الشبهة (11.09): pullChildrenFromCloud تُفضّل المحلي على السحابي متى وُجد
   الاثنان وتكتبه فوق السحابة بلا مقارنة — فجهاز قديم يُعيد تقدّماً أقدم
   فوق الأحدث، ثم يرث أي جهاز جديد النسخة الناقصة.
   كل «جهاز» سياق متصفح مستقل (localStorage منفصل)؛ السحابة تُنقَل بينها يدوياً
   لأن المحاكي في الذاكرة لكل صفحة. */
test('7) جهازان بحساب واحد: الجهاز القديم لا يمحو تقدّم الجهاز الأحدث', async ({ browser }) => {
  /* أُصلح 19.09.2026: pullChildrenFromCloud تدمج الجهتين بمبدأ «لا يُنقص أبداً» (mergeChildrenLists). */
  const FIVE = ['ب', 'ت', 'ث', 'ج', 'ح'];
  const cloudPath = `users/${UID}`;

  // الجهاز A: الطفل أنجز خمسة أحرف، ورُفعت للسحابة
  const ctxA = await browser.newContext({ locale: 'ar' });
  const pageA = await ctxA.newPage();
  await openApp(pageA, { seed: { [`horofiChildren_${UID}`]: [child({ progress: FIVE })], [`horofiActiveChild_${UID}`]: 'c1' } });
  await signInAs(pageA, { uid: UID, email: 'a@x.y' }, 'home');
  expect((await state(pageA)).completed).toEqual(FIVE);
  await pageA.waitForFunction((p) => !!window.__fb.store[p]?.childrenData, cloudPath);
  const cloudAfterA = await pageA.evaluate((p) => window.__fb.store[p], cloudPath);
  expect(cloudAfterA.childrenData[0].progress).toEqual(FIVE);
  await ctxA.close();

  // الجهاز B: نسخة محلية قديمة بحرفين فقط، ثم يسجّل الدخول بالحساب نفسه
  const ctxB = await browser.newContext({ locale: 'ar' });
  const pageB = await ctxB.newPage();
  await openApp(pageB, { seed: { [`horofiChildren_${UID}`]: [child({ progress: ['ب', 'ت'] })], [`horofiActiveChild_${UID}`]: 'c1' } });
  await pageB.evaluate(([p, d]) => window.__fb.serverWrite(p, d), [cloudPath, cloudAfterA]);
  await signInAs(pageB, { uid: UID, email: 'a@x.y' }, 'home');
  await pageB.waitForTimeout(2500); // أطول من مهلة syncChildrenToCloud (2000ms)
  const cloudAfterB = await pageB.evaluate((p) => window.__fb.store[p], cloudPath);
  // الجهاز B نفسه يكتسب تقدّم A — «لا يُنقص أبداً» في الاتجاهين
  expect((await state(pageB)).completed).toEqual(FIVE);
  // قواعد الدمج على طفل واحد: النقاط الأكبر، الشارات اتحاد، الاسم من الأحدث نشاطاً
  const merged = await pageB.evaluate(() => mergeChild(
    { id: 'c1', name: 'قديم', progress: ['ب'], stats: { lastPlayed: 1, points: 30, totalCorrect: 5, earnedBadges: ['a'], started: 100 }, writingBadges: { 'ب': ['w1'] } },
    { id: 'c1', name: 'جديد', progress: ['ت'], stats: { lastPlayed: 2, points: 10, totalCorrect: 9, earnedBadges: ['b'], started: 200 }, writingBadges: { 'ب': ['w2'], 'ت': ['w3'] } },
  ));
  expect(merged.name).toBe('جديد');
  expect(merged.progress.sort()).toEqual(['ب', 'ت']);
  expect(merged.stats).toMatchObject({ lastPlayed: 2, points: 30, totalCorrect: 9, started: 100 });
  expect(merged.stats.earnedBadges.sort()).toEqual(['a', 'b']);
  expect(merged.writingBadges).toEqual({ 'ب': ['w1', 'w2'], 'ت': ['w3'] });
  await ctxB.close();

  // السحابة يجب أن تبقى على الأحرف الخمسة — الجهاز B لا يملك ما هو أحدث
  expect(cloudAfterB.childrenData[0].progress).toEqual(FIVE);

  // الجهاز A أُعيد تثبيته (لا بيانات محلية) → يستعيد من السحابة: يجب أن يجد الخمسة
  const ctxA2 = await browser.newContext({ locale: 'ar' });
  const pageA2 = await ctxA2.newPage();
  await openApp(pageA2);
  await pageA2.evaluate(([p, d]) => window.__fb.serverWrite(p, d), [cloudPath, cloudAfterB]);
  await signInAs(pageA2, { uid: UID, email: 'a@x.y' }, 'home');
  expect((await state(pageA2)).completed).toEqual(FIVE);
  await ctxA2.close();
});

/* ─────────────────────────────────────────────────────────────
   8–15) الوصول المدفوع عبر المتجرين — ثلاثة خيارات: شهري، سنوي، دائم (17.10.2026)
   بديل Capacitor وهمي يحاكي @squareetlabs/capacitor-subscriptions (مع patch Horofi)
   كما يتصرّف فعلاً: في أندرويد purchaseProduct يُرجع «فُتحت النافذة» فقط، والنتيجة
   تصل بحدث ANDROID-PURCHASE-RESPONSE؛ وgetLatestTransaction لا يجد شيئاً قبل الشراء،
   ولكل منتج سعره ومشترياته. */
async function openNative(page, platform, seed) {
  await page.addInitScript((platform) => {
    const listeners = {};
    const PRICES = platform === 'android'
      ? { horofi_monthly: '29,90 kr', horofi_yearly: '99,00 kr', horofi_lifetime: '149,00 kr' }
      : { 'com.Horofi.monthly2eur': '2,99 €', 'com.horofi.yearly': '9,99 €', 'com.horofi.lifetime': '14,99 €' };
    const sub = {
      calls: [],
      owned: {},             // معرّف المنتج ← purchaseToken بعد اكتمال الشراء (أندرويد)
      lastPurchase: null,
      async getProductDetails(o) { sub.calls.push(['getProductDetails', o]); return PRICES[o.productIdentifier] ? { responseCode: 0, data: { price: PRICES[o.productIdentifier] } } : { responseCode: 1 }; },
      async purchaseProduct(o) {
        sub.calls.push(['purchaseProduct', o]); sub.lastPurchase = o.productIdentifier;
        if (platform === 'ios') { sub.owned[o.productIdentifier] = 'tx_' + o.productIdentifier; return { responseCode: 0 }; }
        return { responseCode: 0, responseMessage: 'Successfully opened native popover' };
      },
      async getLatestTransaction(o) {
        sub.calls.push(['getLatestTransaction', o]);
        // StoreKit: لا معاملة لمنتج لم يُشترَ على هذا الـApple ID (responseCode 2)
        if (platform === 'ios') return sub.owned[o.productIdentifier] ? { responseCode: 0, data: { transactionId: sub.owned[o.productIdentifier] } } : { responseCode: 2 };
        const t = sub.owned[o.productIdentifier];
        return t ? { responseCode: 0, data: { purchaseToken: t } } : { responseCode: 3 };
      },
      manageSubscriptions(o) { sub.calls.push(['manageSubscriptions', o]); return new Promise(() => {}); }, // لا ينتهي أبداً في أندرويد
      async addListener(ev, cb) { (listeners[ev] = listeners[ev] || []).push(cb); return { remove() { listeners[ev] = (listeners[ev] || []).filter((x) => x !== cb); } }; },
      // يحاكي Google بعد أن يُكمل وليّ الأمر الدفع أو يلغيه
      finish(result, token) { if (token) sub.owned[sub.lastPurchase] = token; (listeners['ANDROID-PURCHASE-RESPONSE'] || []).forEach((cb) => cb(result)); },
    };
    // يحاكي @capacitor/local-notifications: المعرّف نفسه يستبدل الموعد، والجدولة بلا إذن تُرفض
    const ln = {
      display: 'prompt', answer: 'granted', fail: false, requests: 0, schedules: 0, pending: {},
      async checkPermissions() { return { display: ln.display }; },
      async requestPermissions() { ln.requests++; if (ln.display === 'prompt') ln.display = ln.answer; return { display: ln.display }; },
      async schedule(o) {
        if (ln.fail || ln.display !== 'granted') throw new Error('Notifications not enabled on this device');
        ln.schedules++; o.notifications.forEach((n) => { ln.pending[n.id] = n; });
      },
      async cancel(o) { o.notifications.forEach((n) => { delete ln.pending[n.id]; }); },
    };
    window.__ln = ln;
    window.__sub = sub;
    window.__opened = [];
    window.__alerts = [];
    window.alert = (m) => { window.__alerts.push(String(m)); };
    window.Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => platform,
      Plugins: {
        App: { addListener: () => {}, exitApp: () => {}, getInfo: async () => ({ build: '999' }) },
        Browser: { open: (o) => { window.__opened.push(o.url); } },
        Subscriptions: sub,
        LocalNotifications: ln,
      },
    };
  }, platform);
  await openApp(page, { seed });
}
const solveGate = (page) => page.evaluate(() => { document.getElementById('pgInput').value = String(PG_ANSWER); pgConfirm(); });
const subCalls = (page, name) => page.evaluate((n) => window.__sub.calls.filter((c) => c[0] === n).map((c) => c[1]), name);
const callsTo = (page, name) => page.evaluate((n) => window.__fb.callLog.filter((c) => c.name === n).map((c) => c.data), name);
const priceOf = (page, plan) => page.evaluate((p) => document.getElementById('planPrice-' + p).textContent, plan);
async function nativeUser(page, platform, uid) {
  await openNative(page, platform);
  await signInAs(page, { uid, email: uid + '@x.y' }, 'onboarding');
  await page.evaluate(() => skipOnboarding());
  await waitForScreen(page, 'home');
}

test('8) أندرويد: الشهري عبر Google Play — البوابة أولاً، ولا فتح قبل تأكيد الخادم، ولا Stripe', async ({ page }) => {
  await nativeUser(page, 'android', 'g_user');
  // الخادم يؤكّد فقط الرمز الذي أصدرته Google فعلاً
  await page.evaluate(() => {
    window.__fb.callables.verifyGoogleSubscription = async (d) => ({ data: { subscribed: d.purchaseToken === 'gp_token_OK_1234567890' } });
  });

  await page.evaluate(() => showSubscriptionPage());
  await waitForScreen(page, 'subscription');
  const ui = await page.evaluate(() => ({
    store: document.getElementById('subStoreBox').style.display,
    web: document.getElementById('subWebBox').style.display,
    storeName: document.getElementById('subStoreName').textContent,
    renew: document.getElementById('subRenewNote').textContent,
    defaultPlan: selectedPlan,
    stripeInPage: /stripe/i.test(document.getElementById('subscription').innerText) || /buy.stripe.com|activateSubscription/.test(document.documentElement.outerHTML),
  }));
  expect(ui).toEqual({ store: '', web: 'none', storeName: 'شراء آمن عبر Google Play', renew: 'ما لم تُلغه قبل موعد التجديد', defaultPlan: 'lifetime', stripeInPage: false });
  // الأسعار الثلاثة بعملة بلد المستخدم كما يرسلها المتجر — والدائم يُسأل عنه كمنتج INAPP
  await page.waitForFunction(() => document.getElementById('planPrice-monthly').textContent === '29,90 kr / شهر');
  expect(await priceOf(page, 'yearly')).toBe('99,00 kr / سنة');
  expect(await priceOf(page, 'lifetime')).toBe('149,00 kr مرة واحدة');
  expect(await subCalls(page, 'getProductDetails')).toEqual(expect.arrayContaining([
    { productIdentifier: 'horofi_lifetime', productType: 'inapp' },
    { productIdentifier: 'horofi_yearly' },
    { productIdentifier: 'horofi_monthly' },
  ]));

  // اختيار الشهري: نصّ الشروط للاشتراك وزرّ «اشترك»
  await page.evaluate(() => selectPlan('monthly'));
  expect(await page.evaluate(() => [
    document.getElementById('subTermsSub').style.display,
    document.getElementById('subTermsLife').style.display,
    document.getElementById('subTermsPeriod').textContent,
    document.querySelector('#subStoreBuyBtn span').textContent,
    document.getElementById('planOpt-monthly').getAttribute('aria-checked'),
  ])).toEqual(['', 'none', 'شهر واحد', '🔒 اشترك الآن', 'true']);

  // (أ) الشراء يمرّ من بوابة وليّ الأمر أولاً — لا شيء يصل للمتجر قبل حلّها
  await page.evaluate(() => purchaseStoreSubscription());
  expect(await page.evaluate(() => document.getElementById('pgOverlay').style.display)).toBe('flex');
  expect(await subCalls(page, 'purchaseProduct')).toEqual([]);
  await solveGate(page);
  await page.waitForFunction(() => window.__sub.calls.some((c) => c[0] === 'purchaseProduct'));
  expect(await subCalls(page, 'purchaseProduct')).toEqual([{ productIdentifier: 'horofi_monthly' }]);

  // (ب) نافذة Google مفتوحة ولم يكتمل الدفع: لا فتح إطلاقاً
  expect(await page.evaluate(() => [isSubscribed, isLetterFree('ع')])).toEqual([false, false]);

  // (ج) وليّ الأمر ألغى: رسالة، ولا استدعاء للخادم
  await page.evaluate(() => window.__sub.finish({ successful: false }));
  await page.waitForFunction(() => document.getElementById('subStoreMsg').textContent === 'لم تكتمل عملية الشراء');
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([]);
  expect(await page.evaluate(() => document.getElementById('subStoreBuyBtn').disabled)).toBe(false);

  // (د) المحاولة الثانية تكتمل: الرمز ومعرّف المنتج يُرسلان للخادم، والخادم وحده يفتح
  await page.evaluate(() => purchaseStoreSubscription());
  await solveGate(page);
  await page.waitForFunction(() => window.__sub.calls.filter((c) => c[0] === 'purchaseProduct').length === 2);
  await page.evaluate(() => window.__sub.finish({ successful: 0 }, 'gp_token_OK_1234567890'));
  await page.waitForFunction(() => isSubscribed === true);
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([{ purchaseToken: 'gp_token_OK_1234567890', productId: 'horofi_monthly' }]);
  expect(await page.evaluate(() => isLetterFree('ع'))).toBe(true);
  await waitForScreen(page, 'letters');
});

test('9) أندرويد: الخادم يرفض ⇒ يبقى مقفلاً؛ و«إدارة الاشتراك» تذهب لمنتجه ومصدره الصحيحين', async ({ page }) => {
  await nativeUser(page, 'android', 'g_user2');

  // الخادم يرفض (مثلاً اشتراك منتهٍ) ⇒ لا فتح محلي أبداً
  await page.evaluate(() => { window.__fb.callables.verifyGoogleSubscription = async () => ({ data: { subscribed: false } }); });
  await page.evaluate(() => { showSubscriptionPage(); selectPlan('monthly'); });
  await page.evaluate(() => purchaseStoreSubscription());
  await solveGate(page);
  await page.waitForFunction(() => window.__sub.calls.some((c) => c[0] === 'purchaseProduct'));
  await page.evaluate(() => window.__sub.finish({ successful: 0 }, 'gp_token_expired_1234567890'));
  await page.waitForFunction(() => /تعذّر إتمام الشراء/.test(document.getElementById('subStoreMsg').textContent));
  expect(await page.evaluate(() => [isSubscribed, isLetterFree('ع')])).toEqual([false, false]);

  // مشترك Google قديم (بلا حقل المنتج) ⇒ صفحة الشهري في Google Play (بلا انتظار — الاستدعاء لا ينتهي)
  await page.evaluate(() => window.__fb.serverWrite('users/g_user2', { googlePlatform: true }));
  await page.evaluate(() => doManageSubscription());
  await page.waitForFunction(() => window.__sub.calls.some((c) => c[0] === 'manageSubscriptions'));
  expect(await subCalls(page, 'manageSubscriptions')).toEqual([{ productIdentifier: 'horofi_monthly', bid: 'com.horofi.app' }]);

  // مشترك السنوي ⇒ صفحة السنوي، لا الشهري («لم نجد اشتراكك» كانت ستظهر)
  await page.evaluate(() => window.__fb.serverWrite('users/g_user2', { googlePlatform: true, subscriptionActive: true, googleSubscriptionProductId: 'horofi_yearly' }));
  await page.evaluate(() => doManageSubscription());
  await page.waitForFunction(() => window.__sub.calls.filter((c) => c[0] === 'manageSubscriptions').length === 2);
  expect((await subCalls(page, 'manageSubscriptions'))[1]).toEqual({ productIdentifier: 'horofi_yearly', bid: 'com.horofi.app' });

  // اشتراك آبل أو تفعيل يدوي على أندرويد ⇒ رسالة فقط، لا صفحة Google
  // (serverWrite يدمج الحقول، فنُلغي المصدر السابق صراحةً)
  await page.evaluate(() => window.__fb.serverWrite('users/g_user2', { googlePlatform: false, applePlatform: true }));
  await page.evaluate(() => doManageSubscription());
  await page.evaluate(() => window.__fb.serverWrite('users/g_user2', { googlePlatform: false, applePlatform: false, subscribed: true }));
  await page.evaluate(() => doManageSubscription());
  expect(await page.evaluate(() => window.__alerts)).toEqual([
    'اشتراكك عبر آبل — تديره من إعدادات الآيفون (الاشتراكات).',
    'اشتراكك مفعَّل مباشرة ولا يحتاج إلى إدارة.',
  ]);
  expect((await subCalls(page, 'manageSubscriptions')).length).toBe(2);
});

test('10) iOS: البوابة، ثم StoreKit، ثم تحقّق الخادم بمعرّف المعاملة — للشهري والدائم', async ({ page }) => {
  await nativeUser(page, 'ios', 'a_user');
  await page.evaluate(() => { window.__fb.callables.verifyAppleSubscription = async (d) => ({ data: { subscribed: d.transactionId === 'tx_com.horofi.lifetime' } }); });

  await page.evaluate(() => showSubscriptionPage());
  const ui = await page.evaluate(() => ({
    storeName: document.getElementById('subStoreName').textContent,
    renew: document.getElementById('subRenewNote').textContent,
    web: document.getElementById('subWebBox').style.display,
  }));
  expect(ui).toEqual({ storeName: 'شراء آمن عبر App Store', renew: 'ما لم تُلغه قبل 24 ساعة من نهاية المدة', web: 'none' });
  await page.waitForFunction(() => document.getElementById('planPrice-lifetime').textContent === '14,99 € مرة واحدة');
  expect(await priceOf(page, 'monthly')).toBe('2,99 € / شهر');
  expect(await priceOf(page, 'yearly')).toBe('9,99 € / سنة');
  // iOS لا يحتاج productType: StoreKit يعرف نوع المنتج بنفسه
  expect(await subCalls(page, 'getProductDetails')).toEqual(expect.arrayContaining([
    { productIdentifier: 'com.horofi.lifetime' }, { productIdentifier: 'com.horofi.yearly' }, { productIdentifier: 'com.Horofi.monthly2eur' },
  ]));

  // الشهري: الخادم يرفض في هذا الاختبار ⇒ يبقى مقفلاً
  await page.evaluate(() => selectPlan('monthly'));
  await page.evaluate(() => purchaseStoreSubscription());
  expect(await subCalls(page, 'purchaseProduct')).toEqual([]);
  await solveGate(page);
  await page.waitForFunction(() => /تعذّر إتمام الشراء/.test(document.getElementById('subStoreMsg').textContent));
  expect(await subCalls(page, 'purchaseProduct')).toEqual([{ productIdentifier: 'com.Horofi.monthly2eur' }]);
  expect(await page.evaluate(() => isSubscribed)).toBe(false);

  // الدائم: يُقبل
  await page.evaluate(() => selectPlan('lifetime'));
  expect(await page.evaluate(() => [document.getElementById('subTermsLife').style.display, document.querySelector('#subStoreBuyBtn span').textContent])).toEqual(['', '🔓 اشترِ الآن']);
  await page.evaluate(() => purchaseStoreSubscription());
  await solveGate(page);
  await page.waitForFunction(() => isSubscribed === true);
  expect((await subCalls(page, 'purchaseProduct'))[1]).toEqual({ productIdentifier: 'com.horofi.lifetime' });
  expect(await callsTo(page, 'verifyAppleSubscription')).toEqual([{ transactionId: 'tx_com.Horofi.monthly2eur' }, { transactionId: 'tx_com.horofi.lifetime' }]);
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([]);
});

test('11) الويب: لا بيع إطلاقاً — روابط المتجرين فقط وخلف بوابة وليّ الأمر، والأسعار الاحتياطية الثلاثة', async ({ page }) => {
  await openApp(page);
  await signInAs(page, { uid: 'w_user', email: 'w@x.y' }, 'onboarding');
  await page.evaluate(() => skipOnboarding());
  await waitForScreen(page, 'home');
  await page.evaluate(() => showSubscriptionPage());
  const ui = await page.evaluate(() => ({
    store: document.getElementById('subStoreBox').style.display,
    web: document.getElementById('subWebBox').style.display,
    prices: ['lifetime', 'yearly', 'monthly'].map((p) => document.getElementById('planPrice-' + p).textContent),
    stripeInPage: /stripe/i.test(document.getElementById('subscription').innerText) || /buy.stripe.com|activateSubscription/.test(document.documentElement.outerHTML),
    stripeConst: typeof STRIPE_URL,
  }));
  expect(ui).toEqual({ store: 'none', web: '', prices: ['14.99 € مرة واحدة', '9.99 € / سنة', '2.99 € / شهر'], stripeInPage: false, stripeConst: 'undefined' });

  await page.evaluate(() => { window.__opened = []; window.open = (u) => { window.__opened.push(u); }; openStoreListing('android'); });
  expect(await page.evaluate(() => [document.getElementById('pgOverlay').style.display, window.__opened.length])).toEqual(['flex', 0]);
  await solveGate(page);
  expect(await page.evaluate(() => window.__opened)).toEqual(['https://play.google.com/store/apps/details?id=com.horofi.app']);
});

test('12) أندرويد: الشراء الدائم منتج INAPP — يُطلب ويُستعلَم بـ productType، والخادم يتلقّى معرّفه', async ({ page }) => {
  await nativeUser(page, 'android', 'g_life');
  await page.evaluate(() => { window.__fb.callables.verifyGoogleSubscription = async (d) => ({ data: { subscribed: d.productId === 'horofi_lifetime' && d.purchaseToken === 'gp_life_1234567890123' } }); });
  await page.evaluate(() => showSubscriptionPage());
  // الدائم هو الاختيار الافتراضي وزرّه «اشترِ» لا «اشترك»
  expect(await page.evaluate(() => [selectedPlan, document.querySelector('#subStoreBuyBtn span').textContent, document.getElementById('subTermsSub').style.display])).toEqual(['lifetime', '🔓 اشترِ الآن', 'none']);

  await page.evaluate(() => purchaseStoreSubscription());
  await solveGate(page);
  await page.waitForFunction(() => window.__sub.calls.some((c) => c[0] === 'purchaseProduct'));
  expect(await subCalls(page, 'purchaseProduct')).toEqual([{ productIdentifier: 'horofi_lifetime', productType: 'inapp' }]);
  await page.evaluate(() => window.__sub.finish({ successful: 0 }, 'gp_life_1234567890123'));
  await page.waitForFunction(() => isSubscribed === true);
  expect(await subCalls(page, 'getLatestTransaction')).toContainEqual({ productIdentifier: 'horofi_lifetime', productType: 'inapp' });
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([{ purchaseToken: 'gp_life_1234567890123', productId: 'horofi_lifetime' }]);
});

test('13) أندرويد: السنوي يُشترى بمنتجه هو ونصّ شروطه سنوي', async ({ page }) => {
  await nativeUser(page, 'android', 'g_year');
  await page.evaluate(() => { window.__fb.callables.verifyGoogleSubscription = async (d) => ({ data: { subscribed: d.productId === 'horofi_yearly' } }); });
  await page.evaluate(() => { showSubscriptionPage(); selectPlan('yearly'); });
  expect(await page.evaluate(() => [
    document.getElementById('subTermsName').textContent,
    document.getElementById('subTermsPeriod').textContent,
    document.getElementById('subTermsEvery').textContent,
  ])).toEqual(['فتح جميع الحروف – سنوي', 'سنة واحدة', 'كل سنة']);
  await page.evaluate(() => purchaseStoreSubscription());
  await solveGate(page);
  await page.waitForFunction(() => window.__sub.calls.some((c) => c[0] === 'purchaseProduct'));
  expect(await subCalls(page, 'purchaseProduct')).toEqual([{ productIdentifier: 'horofi_yearly' }]);
  await page.evaluate(() => window.__sub.finish({ successful: 0 }, 'gp_year_1234567890123'));
  await page.waitForFunction(() => isSubscribed === true);
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([{ purchaseToken: 'gp_year_1234567890123', productId: 'horofi_yearly' }]);
});

test('14) الاستعادة تمرّ على الخيارات الثلاثة (الدائم أولاً) وتتوقّف عند أول ما يقبله الخادم', async ({ page }) => {
  await nativeUser(page, 'android', 'g_rest');
  // على حساب Google في الجهاز: اشتراك سنوي فقط (لا دائم)
  await page.evaluate(() => {
    window.__sub.owned = { horofi_yearly: 'gp_year_restore_1234567890' };
    window.__fb.callables.verifyGoogleSubscription = async (d) => ({ data: { subscribed: d.productId === 'horofi_yearly' } });
  });
  await page.evaluate(() => showSubscriptionPage());
  await page.evaluate(() => restoreStorePurchases());
  await page.waitForFunction(() => isSubscribed === true);
  const looked = (await subCalls(page, 'getLatestTransaction')).map((o) => o.productIdentifier);
  expect(looked.slice(0, 2)).toEqual(['horofi_lifetime', 'horofi_yearly']);
  expect(looked).not.toContain('horofi_monthly'); // توقّف بعد القبول
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([{ purchaseToken: 'gp_year_restore_1234567890', productId: 'horofi_yearly' }]);

  // لا مشتريات إطلاقاً ⇒ رسالة واضحة ولا فتح
  const page2 = await page.context().newPage();
  await nativeUser(page2, 'android', 'g_none');
  await page2.evaluate(() => { showSubscriptionPage(); });
  await page2.evaluate(() => restoreStorePurchases());
  await page2.waitForFunction(() => /لم نجد مشتريات سابقة/.test(document.getElementById('subStoreMsg').textContent));
  expect(await page2.evaluate(() => isSubscribed)).toBe(false);
  expect(await callsTo(page2, 'verifyGoogleSubscription')).toEqual([]);
});

test('15) صاحب الشراء الدائم: «مُفعَّل — شراء دائم» بلا زرّ إدارة، والإدارة لا تفتح أي متجر', async ({ page }) => {
  await nativeUser(page, 'android', 'g_owner');
  await page.evaluate(() => window.__fb.serverWrite('users/g_owner', { subscribed: true, lifetime: true, subscriptionActive: false, googlePlatform: true }));
  await page.waitForFunction(() => isSubscribed === true);
  await page.evaluate(() => buildAccountScreen());
  const acc = await page.evaluate(() => ({
    text: document.getElementById('accountBody').innerText,
    manage: !!document.getElementById('manageSubBtn'),
  }));
  expect(acc.text).toContain('مُفعَّل ✅ — شراء دائم');
  expect(acc.manage).toBe(false);
  await page.evaluate(() => doManageSubscription());
  expect(await page.evaluate(() => window.__alerts)).toEqual(['شراؤك دائم: لا اشتراك يتجدّد ولا شيء يحتاج إلى إدارة.']);
  expect(await subCalls(page, 'manageSubscriptions')).toEqual([]);

  // دائم + اشتراك ما زال سارياً ⇒ الزرّ يظهر كي يستطيع إلغاء الاشتراك
  await page.evaluate(() => window.__fb.serverWrite('users/g_owner', { subscriptionActive: true, subscriptionPlan: 'monthly' }));
  await page.waitForFunction(() => _subDoc.subscriptionActive === true);
  await page.evaluate(() => buildAccountScreen());
  expect(await page.evaluate(() => !!document.getElementById('manageSubBtn'))).toBe(true);
});

/* ─────────────────────────────────────────────────────────────
   16–17) تبديل الحساب على نفس الجهاز (اختبار 22.10 على هاتف حقيقي): المشتريات مسجّلة
   على حساب المتجر لا على حساب التطبيق — فالحساب التالي يُستعاد له الشراء تلقائياً،
   ولا يرث «مفتوح» من الذاكرة المؤقتة للحساب السابق ثم يُقفل. */
async function switchAccount(page, nextUid) {
  await page.evaluate(() => window.__fb.setUser(null));
  await page.waitForFunction(() => CURRENT_UID === null);
  await page.evaluate((uid) => window.__fb.setUser(window.__fb.mkUser({ uid })), nextUid);
  await page.waitForFunction((uid) => CURRENT_UID === uid, nextUid);
}

test('16) أندرويد: خروج ثم ضيف جديد ⇒ لا يرث «مفتوح» من السابق، والشراء الدائم يُستعاد له تلقائياً', async ({ page }) => {
  await nativeUser(page, 'android', 'g_first');
  await page.evaluate(() => {
    window.__fb.callables.verifyGoogleSubscription = async (d) => ({ data: { subscribed: d.productId === 'horofi_lifetime' && d.purchaseToken === 'gp_life_owned_123456789' } });
  });
  // الحساب الأول مفتوح من الخادم، والذاكرة المؤقتة تقول ذلك
  await page.evaluate(() => window.__fb.serverWrite('users/g_first', { subscribed: true, lifetime: true }));
  await page.waitForFunction(() => isSubscribed === true && localStorage.getItem('horofiSubscribed') === '1');
  // صاحب الجهاز اشترى الدائم على حساب Google
  await page.evaluate(() => { window.__sub.owned = { horofi_lifetime: 'gp_life_owned_123456789' }; });

  await page.evaluate(() => window.__fb.setUser(null));
  await page.waitForFunction(() => CURRENT_UID === null);
  expect(await page.evaluate(() => [isSubscribed, localStorage.getItem('horofiSubscribed')])).toEqual([false, null]);

  await page.evaluate(() => window.__fb.setUser(window.__fb.mkUser({ uid: 'g_guest2' })));
  await page.waitForFunction(() => CURRENT_UID === 'g_guest2');
  expect(await page.evaluate(() => isSubscribed)).toBe(false); // لا وراثة من الحساب السابق
  // بلا إعادة تشغيل وبلا ضغط «استعادة»
  await page.waitForFunction(() => isSubscribed === true, null, { timeout: 8000 });
  expect(await callsTo(page, 'verifyGoogleSubscription')).toEqual([{ purchaseToken: 'gp_life_owned_123456789', productId: 'horofi_lifetime' }]);
  expect(await page.evaluate(() => isLetterFree('ع'))).toBe(true);
});

test('17) iOS: حساب جديد على نفس الـApple ID ⇒ يُستعاد الشراء الدائم بصمت، والمنتهي لا يفتح', async ({ page }) => {
  await nativeUser(page, 'ios', 'a_first');
  await page.evaluate(() => {
    // الشهري قديم ومنتهٍ (الخادم يرفضه)، والدائم ساري
    window.__sub.owned = { 'com.Horofi.monthly2eur': 'tx_old_monthly', 'com.horofi.lifetime': 'tx_life_1' };
    window.__fb.callables.verifyAppleSubscription = async (d) => {
      if (d.transactionId === 'tx_life_1') return { data: { subscribed: true } };
      const e = new Error('الشراء غير فعّال حالياً'); e.code = 'failed-precondition'; throw e;
    };
  });
  await switchAccount(page, 'a_guest2');
  await page.waitForFunction(() => isSubscribed === true, null, { timeout: 8000 });
  // الدائم أولاً في الترتيب، فيكفي ولا يُسأل الخادم عن غيره
  expect(await callsTo(page, 'verifyAppleSubscription')).toEqual([{ transactionId: 'tx_life_1' }]);

  // حساب ثالث، والجهاز لا يملك إلا الشهري المنتهي ⇒ يبقى مقفلاً
  await page.evaluate(() => { window.__sub.owned = { 'com.Horofi.monthly2eur': 'tx_old_monthly' }; window.__fb.callLog.length = 0; });
  await switchAccount(page, 'a_guest3');
  await page.waitForFunction(() => window.__fb.callLog.some((c) => c.name === 'verifyAppleSubscription'), null, { timeout: 8000 });
  await page.waitForTimeout(300);
  expect(await callsTo(page, 'verifyAppleSubscription')).toEqual([{ transactionId: 'tx_old_monthly' }]);
  expect(await page.evaluate(() => [isSubscribed, isLetterFree('ع')])).toEqual([false, false]);
});

/* ─────────────────────────────────────────────────────────────
   18) لا يغادر اسم الطفل الجهاز إلى خدمة صوت خارجية
   الخطأ الذي يمنعه: completeOnboarding كانت ترسل الاسم إلى ElevenLabs مع مفتاح سرّي
   مكشوف، وتخزّن الصوت في localStorage، ولا تشغّله أبداً (مراجعة 22.10.2026، البندان 2 و3). */
test('18) التهيئة باسم لا ترسله لأي خدمة خارجية، وتُمحى أصوات الأسماء المخزّنة سابقاً', async ({ page }) => {
  const external = [];
  page.on('request', (r) => { if (!/^https?:\/\/localhost/.test(r.url()) && !/firebasejs/.test(r.url())) external.push(r.method() + ' ' + r.url()); });
  await openApp(page, { seed: { 'horofi_name_سارة': 'AAAA' } }); // بقايا نسخة سابقة على الجهاز
  await signInAs(page, { uid: 'user_new', isAnonymous: true }, 'onboarding');

  await page.fill('#obName', 'ليلى');
  await page.selectOption('#obCountry', { index: 1 });
  await page.evaluate(() => completeOnboarding());
  await waitForScreen(page, 'home');
  await page.waitForTimeout(1500);

  expect(external.filter((u) => /elevenlabs|allorigins|corsproxy/i.test(u))).toEqual([]);
  expect(external.filter((u) => u.startsWith('POST'))).toEqual([]);
  const s = await state(page);
  expect(s.profileName).toBe('ليلى');
  expect(Object.keys(s.ls).filter((k) => k.startsWith('horofi_name_'))).toEqual([]);
  const html = await page.evaluate(() => document.documentElement.outerHTML);
  expect(html).not.toMatch(/sk_[0-9a-f]{20,}|elevenlabs|allorigins|corsproxy/i);
});

/* ─────────────────────────────────────────────────────────────
   19) سلامة جولات الحروف المتصلة في كل المستويات (والقوائم القديمة لمسار الكتابة)
   الأخطاء التي يمنعها (مراجعة 22.10.2026، البنود 4–6):
   - حرف يتكرّر في الكلمة فيُعلَّم أول ظهور له بينما السؤال عن آخرها (تأسس، شقق…).
   - كلمة لا تحوي حرفها أصلاً (استشفى بالألف المقصورة في قائمة الياء) ⇒ targetIdx = -1.
   - حرف بلا أشكال في ARFORMS (ؤ، ئ، آ) ⇒ كلمة مشوّهة وجولة تركيب لا تُحلّ. */
test('19) كل جولة تشير إلى الحرف الصحيح في الموضع الذي يسأل عنه، وكل حرف له أشكاله', async ({ page }) => {
  await openApp(page);
  const problems = await page.evaluate(() => {
    /* eslint-disable no-undef */
    const out = [];
    const connects = (ch) => !!(ch && ARFORMS[ch] && ARFORMS[ch].c);
    for (const L of CONNECTING_LETTERS) {
      for (const level of [null, 'beginner', 'intermediate', 'advanced']) {
        CURRENT_LEVEL = level;
        for (const R of buildRoundsForConnecting(L)) {
          const tag = `${L.char}/${level || 'legacy'}/${R.cat}/${R.letters.join('')}`;
          const i = R.targetIdx, n = R.letters.length;
          if (R.letters[i] !== L.char) { out.push(tag + ': الحرف غير موجود'); continue; }
          const where = R.cat === 'start' ? i === 0 : R.cat.startsWith('end') ? i === n - 1 : (i > 0 && i < n - 1);
          if (!where) out.push(`${tag}: الموضع ${i}`);
          if (R.cat !== 'start' && connects(R.letters[i - 1]) !== R.cat.endsWith('_c')) out.push(`${tag}: ما قبله لا يطابق ${R.cat}`);
        }
      }
    }
    CURRENT_LEVEL = null;
    const words = new Set();
    const walk = (o) => { if (Array.isArray(o)) o.forEach((x) => (typeof x === 'string' ? words.add(x) : walk(x))); else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => { if (!/D$/.test(k)) walk(v); }); };
    [...CONNECTING_LETTERS, ...NONCONNECTING_LETTERS].forEach(walk);
    for (const w of words) for (const ch of w) if (/[ء-ي]/.test(ch) && !ARFORMS[ch]) out.push(`${w}: «${ch}» بلا أشكال`);
    return out;
    /* eslint-enable no-undef */
  });
  expect(problems).toEqual([]);
});

/* ─────────────────────────────────────────────────────────────
   20) زر الرجوع في أندرويد يغلق النافذة الظاهرة أولاً ولا يغادر الشاشة تحتها
   الخطأ الذي يمنعه (مراجعة 22.10.2026، البند 7): الرجوع أثناء نافذة الشارة كان يغادر
   شاشة اللعب والنافذة باقية، ثم يُكمِل إغلاقها تدفّق اللعبة من شاشة أخرى. */
test('20) أندرويد: الرجوع يغلق نافذة الشارة وبوابة وليّ الأمر دون مغادرة الشاشة', async ({ page }) => {
  await nativeUser(page, 'android', 'g_back');
  const r = await page.evaluate(() => {
    /* eslint-disable no-undef */
    const out = {};
    nav('game');
    let continued = 0;
    window._badgeDoneCallback = () => { continued++; };
    showBadgePopup(BADGES[0]);
    handleHardwareBack();
    out.badgeOpen = document.getElementById('badgePopup').classList.contains('show');
    out.afterBadge = document.querySelector('.screen.active').id;
    out.continued = continued;

    let ran = false;
    parentalGate(() => { ran = true; });
    handleHardwareBack();
    out.gateShown = document.getElementById('pgOverlay').style.display;
    out.afterGate = document.querySelector('.screen.active').id;
    out.ran = ran;
    return out;
    /* eslint-enable no-undef */
  });
  expect(r).toEqual({ badgeOpen: false, afterBadge: 'game', continued: 1, gateShown: 'none', afterGate: 'game', ran: false });
});

/* ─────────────────────────────────────────────────────────────
   21) حذف الحساب لا يمحو شيئاً قبل التأكد من إمكانه، وينبّه أن اشتراك المتجر لا يُلغى
   الخطأ الذي يمنعه (مراجعة 22.10.2026، البند 8): المستند (ومعه حالة الاشتراك) كان يُحذف
   أولاً ثم يفشل user.delete() لقِدَم الدخول، فيبقى المستخدم مسجَّلاً ومقفلاً. */
test('21) حذف الحساب: دخول قديم لا يحذف شيئاً؛ حديث يحذف كل شيء وينبّه للاشتراك؛ الضيف يُخرَج', async ({ page }) => {
  const dialogs = [];
  page.on('dialog', (d) => dialogs.push(d.message()));
  await openApp(page, { seed: { [`horofiChildren_${UID}`]: [child()], [`horofiActiveChild_${UID}`]: 'c1' } });
  const login = (uid, minutesAgo, extra = {}) => page.evaluate(({ uid, minutesAgo, extra }) => {
    const u = window.__fb.mkUser(Object.assign({ uid, email: uid + '@x.y' }, extra));
    // ساعة الخادم متأخرة 6 دقائق عن ساعة الجهاز عمداً: الحكم يجب أن يعتمد على وقتَي الخادم وحدهما
    const server = () => Date.now() - 6 * 60000;
    u.getIdTokenResult = async () => ({ issuedAtTime: new Date(server()).toUTCString(), authTime: new Date(server() - minutesAgo * 60000).toUTCString() });
    if (extra.failDelete) u.delete = async () => { const e = new Error('recent login required'); e.code = 'auth/requires-recent-login'; throw e; };
    window.__fb.setUser(u);
  }, { uid, minutesAgo, extra });
  const docExists = (uid) => page.evaluate((p) => !!window.__fb.store[p], 'users/' + uid);

  // (أ) دخول قبل ساعة: لا يُحذف شيء، والمستخدم باقٍ
  await login(UID, 60);
  await waitForScreen(page, 'home');
  await page.evaluate((uid) => window.__fb.serverWrite('users/' + uid, { subscribed: true, subscriptionActive: true, googlePlatform: true }), UID);
  await page.waitForFunction(() => isSubscribed === true);
  await page.evaluate(() => deleteAccount());
  expect(dialogs.at(-1)).toContain('أعد الدخول');
  expect(dialogs.at(-2)).toContain('لا يلغي اشتراكك في Google Play');
  expect(await docExists(UID)).toBe(true);
  let s = await state(page);
  expect([s.uid, s.subscribed, s.children.length]).toEqual([UID, true, 1]);
  expect(s.ls[`horofiChildren_${UID}`]).toBeTruthy();

  // (ب) دخول قبل دقيقة: يُحذف المستند والحساب وكل أثر محلي
  await login(UID, 1);
  await page.waitForTimeout(200);
  await page.evaluate(() => deleteAccount());
  await waitForScreen(page, 'login');
  expect(await docExists(UID)).toBe(false);
  s = await state(page);
  expect([s.uid, s.profileName, s.children.length]).toEqual([null, '', 0]);
  expect(Object.keys(s.ls).filter((k) => /horofiChildren|horofiActiveChild|horofiProfile|horofiSubscribed/.test(k))).toEqual([]);

  // (ج) ضيف قديم الدخول يرفض Firebase حذفه: تُحذف بياناته ويُخرَج بدل البقاء عالقاً
  await login('guest_old', 600, { isAnonymous: true, email: null, failDelete: true });
  await waitForScreen(page, 'onboarding');
  await page.evaluate(() => skipOnboarding());
  await page.waitForTimeout(2300); // مهلة المزامنة 2000ms
  expect(await docExists('guest_old')).toBe(false); // بيانات الضيف لا تُرفع
  await page.evaluate(() => window.__fb.serverWrite('users/guest_old', { lifetime: true })); // مستند الشراء يكتبه الخادم
  await page.evaluate(() => deleteAccount());
  await waitForScreen(page, 'login');
  expect(await docExists('guest_old')).toBe(false);
  expect((await state(page)).uid).toBeNull();
});

/* ─────────────────────────────────────────────────────────────
   22) مسار «الكتابة فقط» يأخذ كلماته من المستويات المتاحة لا من القوائم القديمة
   الخطأ الذي يمنعه (مراجعة 22.10.2026): القوائم القديمة في جذر الحرف فيها 235 كلمة
   بلا صوت، ولا يستخدمها غير هذا المسار. */
test('22) «الكتابة فقط»: كلمات المبتدئ لغير المشترك، والمستويات الثلاثة للمشترك', async ({ page }) => {
  await openApp(page);
  const r = await page.evaluate(() => {
    /* eslint-disable no-undef */
    const levelWords = (L, lvs) => new Set(lvs.flatMap((lv) => ['start', 'mid_c', 'mid_n', 'end_c', 'end_n'].flatMap((c) => L.levels[lv][c] || [])));
    const out = { bad: [], free: 0, paid: 0 };
    for (const L of CONNECTING_LETTERS) {
      for (const sub of [false, true]) {
        isSubscribed = sub;
        const words = writingOnlyRoundsFor(L).map((R) => R.letters.join(''));
        const allowed = levelWords(L, sub ? ['beginner', 'intermediate', 'advanced'] : ['beginner']);
        words.filter((w) => !allowed.has(w)).forEach((w) => out.bad.push(`${L.char}/${sub ? 'مشترك' : 'مجاني'}: ${w}`));
        if (CURRENT_LEVEL !== null) out.bad.push(L.char + ': CURRENT_LEVEL لم يُعَد إلى null');
        out[sub ? 'paid' : 'free'] += words.length;
      }
    }
    isSubscribed = false;
    return out;
    /* eslint-enable no-undef */
  });
  expect(r.bad).toEqual([]);
  expect(r.free).toBe(22 * 15);
  expect(r.paid).toBe(22 * 45);
});

/* ─────────────────────────────────────────────────────────────
   23) حذف طفل ينتقل إلى كل الأجهزة ولا يعود
   الخطأ الذي يمنعه (مراجعة 22.10.2026، البند 10): الدمج «لا يُنقص أبداً» بلا سجلّ حذف، فكان
   جهاز آخر ما زال يحمل الطفل يعيد رفعه — وكذلك أي نسخة قديمة من التطبيق. */
test('23) حذف طفل: لا يعود من جهاز آخر ولا من نسخة قديمة، ومن لم يحذف لا يتغيّر ما يكتبه', async ({ browser }) => {
  const cloudPath = `users/${UID}`;
  const two = [child(), child({ id: 'c2', name: 'عمر', progress: ['ب'] })];
  const seed = { [`horofiChildren_${UID}`]: two, [`horofiActiveChild_${UID}`]: 'c1' };

  // الجهاز A: لا حذف بعد ⇒ لا يُكتب الحقل الجديد أصلاً
  const ctxA = await browser.newContext({ locale: 'ar' });
  const pageA = await ctxA.newPage();
  await openApp(pageA, { seed });
  await signInAs(pageA, { uid: UID, email: 'a@x.y' }, 'home');
  await pageA.waitForFunction((p) => window.__fb.store[p]?.childrenData?.length === 2, cloudPath);
  expect(await pageA.evaluate((p) => 'deletedChildIds' in window.__fb.store[p], cloudPath)).toBe(false);
  // ثم يحذف «عمر»
  await pageA.evaluate(() => deleteChild('c2'));
  await pageA.waitForFunction((p) => window.__fb.store[p]?.childrenData?.length === 1, cloudPath, { timeout: 5000 });
  const cloudAfterA = await pageA.evaluate((p) => window.__fb.store[p], cloudPath);
  expect(cloudAfterA.deletedChildIds).toEqual(['c2']);
  await ctxA.close();

  // الجهاز B ما زال يحمل الطفلين محلياً
  const ctxB = await browser.newContext({ locale: 'ar' });
  const pageB = await ctxB.newPage();
  await openApp(pageB, { seed });
  await pageB.evaluate(([p, d]) => window.__fb.serverWrite(p, d), [cloudPath, cloudAfterA]);
  await signInAs(pageB, { uid: UID, email: 'a@x.y' }, 'home');
  await pageB.waitForTimeout(500);
  expect((await state(pageB)).children.map((c) => c.id)).toEqual(['c1']);
  const cloudAfterB = await pageB.evaluate((p) => window.__fb.store[p], cloudPath);
  expect(cloudAfterB.childrenData.map((c) => c.id)).toEqual(['c1']);
  await ctxB.close();

  // نسخة قديمة من التطبيق أعادت رفع «عمر» (لا تعرف السجلّ) ⇒ جهاز جديد لا يعرضه ويصحّح السحابة
  const ctxC = await browser.newContext({ locale: 'ar' });
  const pageC = await ctxC.newPage();
  await openApp(pageC);
  await pageC.evaluate(([p, d]) => window.__fb.serverWrite(p, d), [cloudPath, { childrenData: two, deletedChildIds: ['c2'] }]);
  await signInAs(pageC, { uid: UID, email: 'a@x.y' }, 'home');
  await pageC.waitForFunction((p) => window.__fb.store[p].childrenData.length === 1, cloudPath, { timeout: 5000 });
  expect((await state(pageC)).children.map((c) => c.id)).toEqual(['c1']);
  await ctxC.close();
});

/* ─────────────────────────────────────────────────────────────
   24) اسم الطفل يُعرض نصاً لا يُفسَّر HTML (التحية، قائمة الأطفال، تقرير الأهل، شاشة الحساب) */
test('24) اسم فيه وسوم HTML يُعرض حرفياً في كل الشاشات ولا يُنفَّذ', async ({ page }) => {
  const evil = '<img src=x onerror="window.__pwned=1">سارة';
  await openApp(page, { seed: { [`horofiChildren_${UID}`]: [child({ name: evil })], [`horofiActiveChild_${UID}`]: 'c1' } });
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  const r = await page.evaluate(() => {
    /* eslint-disable no-undef */
    buildChildrenList(); const list = document.getElementById('childrenList') || document.body;
    openAccount();
    return {
      greeting: document.getElementById('homeGreeting').textContent,
      imgs: document.querySelectorAll('img[src="x"]').length,
      pwned: !!window.__pwned,
      listHasText: (list.textContent || '').includes('<img'),
    };
    /* eslint-enable no-undef */
  });
  await page.waitForTimeout(300);
  expect(r.greeting).toContain('<img src=x');
  expect(r.imgs).toBe(0);
  expect(r.pwned).toBe(false);
  expect(await page.evaluate(() => !!window.__pwned)).toBe(false);
});

/* ─────────────────────────────────────────────────────────────
   25–28) الاستئناف: الخروج من تمرين ثم العودة يكمل من حيث توقف الطفل (طلب 23.10.2026)
   ───────────────────────────────────────────────────────────── */
/* eslint-disable no-undef */
// يجيب الجولة الحالية إجابة صحيحة (أو خاطئة) ويغلق أي نافذة شارة، دون ضغط «التالي»
async function answerRound(page, correct = true) {
  await page.evaluate((ok) => {
    const R = ROUNDS[RI];
    let want;
    if (CL.kind === 'connecting') {
      want = shapeWord(R.letters, { [R.targetIdx]: R.correctForm }, R.diac);
      if (R.isStart && (R.correctForm === 'med' || R.correctForm === 'fin')) want = 'ـ' + want;
    } else want = shapeWord(R.letters, {}, R.diac);
    const cards = [...document.querySelectorAll('#gbody .icard')];
    cards.find((c) => (c.querySelector('.word-txt').innerHTML === want) === ok).click();
  }, correct);
  await page.waitForFunction(() => {
    if (document.getElementById('badgePopup').classList.contains('show')) closeBadgePopup();
    return !!document.querySelector('#gbody .btn-next.show');
  }, null, { timeout: 15000 });
}
const nextBtn = (page) => page.evaluate(() => document.querySelector('#gbody .btn-next').click());
const gameState = (page) => page.evaluate(() => {
  const rl = document.getElementById('restartLink');
  return {
    screen: document.querySelector('.screen.active').id, RI, score, lives,
    words: (ROUNDS || []).map((r) => r.letters.join('')),
    badge: (document.querySelector('#gbody .rbadge') || {}).textContent || '',
    sessions: activeChild().stats.sessions || 0, points: activeChild().stats.points || 0,
    restartVisible: !!rl && rl.style.display !== 'none',
  };
});
async function openWithChild(page, children, { journeys = false } = {}) {
  // الرحلات مفعّلة افتراضياً منذ 19.11؛ اختبارات الدرس العادي تبدأ بها موقوفة. البذرة تُعاد في كل صفحة
  // تُفتح (وصفحة الرحلة منها)، فاختبارا الرحلة 31/32 يطلبانها بلا بذرة الإيقاف ويوقفانها يدوياً
  const seed = { [`horofiChildren_${UID}`]: children || [child({ progress: [] })], [`horofiActiveChild_${UID}`]: 'c1' };
  if (!journeys) seed.horofi_journeys = '0';
  await openApp(page, { seed });
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  await page.evaluate(() => { soundEnabled = false; });
}
const openLevel = (page, level, fresh) => page.evaluate(([lv, fr]) => { openLevelSelect(CONNECTING_LETTERS[0]); chooseLevel(lv, fr); }, [level, !!fresh]);
const back = (page) => page.evaluate(() => gameBack());

test('25) حرف متصل: الخروج بعد 7 جولات ثم العودة يكمل من الجولة 8 بنفس الكلمات والنقاط والقلوب، بلا جلسة جديدة', async ({ page }) => {
  await openWithChild(page);
  await openLevel(page, 'beginner');
  for (let i = 0; i < 7; i++) { await answerRound(page, i !== 2); await nextBtn(page); }
  const before = await gameState(page);
  expect(before.RI).toBe(7);
  await back(page);
  expect((await gameState(page)).screen).toBe('levelSelect');
  expect(await page.evaluate(() => document.getElementById('lvlRes-beginner').textContent)).toContain('8 من 15');

  await openLevel(page, 'beginner');
  const after = await gameState(page);
  expect(after.screen).toBe('game');
  expect([after.RI, after.score, after.lives, after.words]).toEqual([before.RI, before.score, before.lives, before.words]);
  expect(after.badge).toContain('جولة 8 من 15');
  expect(after.sessions).toBe(before.sessions); // الاستئناف ليس جلسة جديدة

  // أجاب الجولة 8 ثم خرج قبل «التالي» ⇒ يعود إلى الجولة 9، والنقاط لا تُحسب مرتين
  await answerRound(page, true);
  const answered = await gameState(page);
  await back(page);
  await openLevel(page, 'beginner');
  const again = await gameState(page);
  expect(again.RI).toBe(8);
  expect([again.score, again.points]).toEqual([answered.score, answered.points]);

  // «من البداية» يبدأ من الصفر ويُسقط الحفظ
  await back(page);
  await openLevel(page, 'beginner', true);
  expect((await gameState(page)).RI).toBe(0);
  await back(page);
  expect(await page.evaluate(() => document.getElementById('lvlRes-beginner').textContent)).toBe('كلمات سهلة قصيرة'); // يعود الوصف الأصلي
  expect(await page.evaluate(() => document.getElementById('lvlRestart-beginner').style.display)).toBe('none');
});

test('26) تغيُّر كلمات الحرف بعد تحديث التطبيق يُسقط الحفظ القديم ولا يستعيد كلمات حُذفت', async ({ page }) => {
  await openWithChild(page);
  await openLevel(page, 'beginner');
  for (let i = 0; i < 3; i++) { await answerRound(page); await nextBtn(page); }
  await back(page);
  await page.evaluate(() => { CONNECTING_LETTERS[0].levels.beginner.start[0] = 'بطة'; CONNECTING_LETTERS[0].levels.beginner.startD[0] = ['َ', 'ّ', 'َ']; });
  await openLevel(page, 'beginner');
  const s = await gameState(page);
  expect(s.RI).toBe(0);
  expect(s.words[0]).toBe('بطة');
});

test('27) حرف غير متصل (ترتيب عشوائي): نفس الجولات بنفس الترتيب، ورابط «من البداية» ظاهر، وشاشة ما بين المرحلتين تُستعاد', async ({ page }) => {
  await openWithChild(page);
  const start = () => page.evaluate(() => startNonConnectingLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'د')));
  await start();
  for (let i = 0; i < 3; i++) { await answerRound(page); await nextBtn(page); }
  const before = await gameState(page);
  await back(page);
  await start();
  const after = await gameState(page);
  expect([after.RI, after.words]).toEqual([before.RI, before.words]);
  expect(after.restartVisible).toBe(true);
  // إكمال جولات التمييز ⇒ شاشة «بقي اختبار الكتابة»؛ الخروج منها ثم العودة يُعيدها هي
  while (await page.evaluate(() => RI) < before.words.length) {
    await answerRound(page); await nextBtn(page);
  }
  await page.waitForFunction(() => document.querySelector('.screen.active').id === 'done');
  await page.evaluate(() => nav('letters'));
  await start();
  expect((await gameState(page)).screen).toBe('done');
  expect(await page.evaluate(() => document.getElementById('doneBtns').textContent)).toContain('ابدأ اختبار الكتابة');
  // «من البداية» من داخل مرحلة الكتابة يعيد التمرين كله
  await page.evaluate(() => { startWritingStage(); restartExercise(); });
  expect(await page.evaluate(() => [RI, WROUNDS])).toEqual([0, null]);
});

test('28) مرحلة الكتابة تُستأنف بنفس الأسئلة، والحفظ لكل طفل ولكل حساب، ويُمسح بـ«العب مرة أخرى» وبنفاد القلوب وبحذف الطفل', async ({ page }) => {
  await openWithChild(page, [child({ progress: [] }), child({ id: 'c2', name: 'عمر', progress: [] })]);
  const writeB = () => page.evaluate(() => startWritingOnly(CONNECTING_LETTERS[0]));
  await writeB();
  await page.evaluate(() => { window._hasTracedAllCells = () => true; }); // دقة التتبّع خارج هذا الاختبار
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => evaluateTraceAnswer());
    await page.waitForFunction(() => {
      if (document.getElementById('badgePopup').classList.contains('show')) closeBadgePopup();
      return !!document.querySelector('#gbody .btn-next.show');
    });
    await nextBtn(page);
  }
  const w = await page.evaluate(() => ({ WRI, targets: WROUNDS.map((x) => x.target), score }));
  expect(w.WRI).toBe(2);
  await back(page);
  await writeB();
  expect(await page.evaluate(() => ({ WRI, targets: WROUNDS.map((x) => x.target), score }))).toEqual(w);

  // طفل آخر لا يرث الحفظ
  await page.evaluate(() => { gameBack(); switchChild('c2'); });
  await writeB();
  expect(await page.evaluate(() => WRI)).toBe(0);
  // حساب آخر على نفس الجهاز لا يرثه، والحساب الأول يجده عند عودته
  await page.evaluate(() => { gameBack(); switchChild('c1'); });
  await signInAs(page, null, 'login');
  await signInAs(page, { uid: 'other', isAnonymous: true }, 'onboarding');
  await page.evaluate(() => { skipOnboarding(); soundEnabled = false; });
  await writeB();
  expect(await page.evaluate(() => WRI)).toBe(0);
  await back(page);
  await signInAs(page, null, 'login');
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  await page.evaluate(() => { soundEnabled = false; switchChild('c1'); });
  await writeB();
  expect(await page.evaluate(() => WRI)).toBe(2);

  // «العب مرة أخرى» يبدأ من الصفر
  await page.evaluate(() => playAgain());
  expect(await page.evaluate(() => WRI)).toBe(0);

  // نفاد القلوب يُسقط الحفظ
  await back(page);
  await openLevel(page, 'beginner');
  for (let i = 0; i < 3; i++) { await answerRound(page, false); if (i < 2) await nextBtn(page); }
  await back(page);
  await openLevel(page, 'beginner');
  expect(await page.evaluate(() => [RI, lives])).toEqual([0, 3]);

  // حذف الطفل يحذف حفظه
  await back(page);
  await page.evaluate(() => deleteChild('c1'));
  const left = await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '{}'), `horofiResume_${UID}`);
  expect(Object.keys(left)).not.toContain('c1');
});
/* eslint-enable no-undef */

test('29) مرحلة الكتابة تعرض القلوب الفعلية لا قلوب لعبة سابقة', async ({ page }) => {
  await openWithChild(page);
  await page.evaluate(() => { lives = 1; setLives(); startWritingOnly(CONNECTING_LETTERS[1]); }); // eslint-disable-line no-undef
  expect(await page.evaluate(() => [lives, document.getElementById('lives').textContent])).toEqual([3, '❤️❤️❤️']); // eslint-disable-line no-undef
});

test('30) عدّاد النجوم في اللعبة يعرض نقاط الطفل المحفوظة منذ أول جولة', async ({ page }) => {
  await openApp(page, { seed: { [`horofiChildren_${UID}`]: [child({ stats: { rewardsVersion: 2, points: 37 } })], [`horofiActiveChild_${UID}`]: 'c1' } });
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  await page.evaluate(() => { soundEnabled = false; openLevelSelect(CONNECTING_LETTERS[0]); chooseLevel('beginner'); }); // eslint-disable-line no-undef
  expect(await page.evaluate(() => document.querySelector('#pointsBar .pts-val').textContent)).toBe('37');
});

// إطار الرحلة: عنصر iframe يظهر قبل أن يُفتح عنوانه، فالبحث عنه فوراً كان يرجع undefined تحت الحمل
async function journeyFrame(page, urlPart = 'journey.html') {
  const find = () => page.frames().find((f) => f.url().includes(urlPart));
  await expect.poll(() => !!find(), { timeout: 15000 }).toBe(true);
  return find();
}

/* ─────────────────────────────────────────────────────────────
   31) رحلة الحرف (مفعّلة افتراضياً؛ ?journeys=0 يوقفها للتطوير)
   الخطأ الذي يمنعه: أن يغيّر المفتاح الدرس العادي، أو أن تتخطّى الرحلة جزءاً، أو أن تكرّر
   كلمات الدرس، أو أن يعلق الدرس بعد الرحلة. */
test('31) رحلة الحرف: موقوفة الدرس 15 جولة بلا رحلة؛ افتراضياً 10 جولات والرحلة بعد 5 وبعد 10 وبعد الكتابة بلا تكرار كلمات الدرس', async ({ page }) => {
  // (أ) موقوفة (horofi_journeys=0): الدرس القديم كما هو
  await openWithChild(page, null, { journeys: true });
  await page.evaluate(() => localStorage.setItem('horofi_journeys', '0'));
  await openLevel(page, 'beginner');
  expect((await gameState(page)).words.length).toBe(15);
  for (let i = 0; i < 5; i++) { await answerRound(page, true); await nextBtn(page); }
  expect(await page.evaluate(() => !!document.getElementById('journeyOverlay'))).toBe(false);
  expect((await gameState(page)).RI).toBe(5);

  // (ب) افتراضياً (بلا قيمة محفوظة): 10 جولات، كلمتان لكل موضع بالترتيب نفسه
  await page.evaluate(() => localStorage.removeItem('horofi_journeys'));
  await back(page);
  await openLevel(page, 'beginner', true);
  const s0 = await gameState(page);
  expect(s0.words.length).toBe(10);
  const lessonWords = s0.words;
  const finishPart = async (part) => {
    await page.waitForSelector('#journeyOverlay iframe');
    const src = await page.evaluate(() => document.querySelector('#journeyOverlay iframe').src);
    expect(decodeURIComponent(src)).toContain(`journey.html?l=ب&ch=${part}&lv=beginner&embed=1`);
    const fr = await journeyFrame(page);
    await fr.waitForFunction(() => !!document.querySelector('#start h1') && document.querySelectorAll('video').length === 3, null, { timeout: 15000 });
    expect(await fr.evaluate(() => document.querySelector('#start h1').textContent)).toContain(`الجزء ${part}`);
    const plan = await fr.evaluate(() => JSON.parse(localStorage.getItem('horofi_journey_plan_ب_beginner')));
    await fr.evaluate(() => parent.postMessage({ type: 'horofi-journey-done' }, '*'));
    await page.waitForFunction(() => !document.getElementById('journeyOverlay'));
    return plan;
  };
  for (let i = 0; i < 5; i++) { await answerRound(page, true); await nextBtn(page); }
  // أثناء الرحلة: زرّ الرجوع وضغطة ثانية على «التالي» لا يحرّكان الدرس تحتها (خطأ التجربة على الهاتف 08.11)
  await page.waitForSelector('#journeyOverlay iframe');
  await page.evaluate(() => { handleHardwareBack(); nextRound(); });
  expect(await page.evaluate(() => [document.querySelector('.screen.active').id, RI, document.querySelectorAll('#journeyOverlay').length])).toEqual(['game', 5, 1]);
  const plan1 = await finishPart(1);
  // 12 كلمة مختلفة، ليس فيها أي كلمة من كلمات الدرس ولا المستبعدة
  const flat = plan1.flat();
  expect(flat.length).toBe(12);
  expect(new Set(flat).size).toBe(12);
  expect(flat.filter((w) => lessonWords.includes(w) || ['مزبلة', 'خراب'].includes(w))).toEqual([]);
  let s = await gameState(page);
  expect([s.screen, s.RI]).toEqual(['game', 5]);

  for (let i = 0; i < 5; i++) { await answerRound(page, true); await nextBtn(page); }
  const plan2 = await finishPart(2);
  expect(plan2).toEqual(plan1); // الجزء الثاني يستعمل الخطة نفسها فلا تتكرر كلمة بين الأجزاء
  await page.waitForFunction(() => document.querySelector('.screen.active').id === 'done');

  // نهاية الكتابة ⇒ الجزء الثالث ثم النتيجة النهائية
  await page.evaluate(() => { startWritingStage(); WRI = WROUNDS.length - 1; nextWriteRound(); });
  await page.waitForFunction(() => { if (document.getElementById('badgePopup').classList.contains('show')) closeBadgePopup(); return !!document.getElementById('journeyOverlay'); });
  expect(await finishPart(3)).toEqual(plan1);
  await page.waitForFunction(() => document.querySelector('.screen.active').id === 'done' && document.getElementById('doneBtns').textContent.includes('العب مرة أخرى'));

  // «أعد الرحلة» في شاشة النهاية: الرحلة كاملة (ch=0) بأسئلتها، بلا شاشات «هنا في التطبيق»
  await page.click('#journeyReplayBtn');
  await page.waitForSelector('#journeyOverlay iframe');
  expect(decodeURIComponent(await page.evaluate(() => document.querySelector('#journeyOverlay iframe').src))).toContain('journey.html?l=ب&ch=0&lv=beginner&embed=1');
  const fr = await journeyFrame(page, 'ch=0');
  await fr.waitForFunction(() => !!document.querySelector('#start button') && document.querySelectorAll('video').length === 3, null, { timeout: 15000 });
  expect(await fr.evaluate(() => [document.querySelector('#start p').textContent, document.querySelector('#start button').textContent])).toEqual(['نعيد الرحلة كاملة!', 'انطلق ←']);

  // زرّ الخروج: لمسة قصيرة لا تُخرج، والضغطة المطوّلة (ثانيتان) تُخرج إلى شاشة النهاية نفسها
  const box = await page.locator('#journeyOverlay button').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.waitForTimeout(400); await page.mouse.up();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => !!document.getElementById('journeyOverlay'))).toBe(true);
  await page.mouse.down(); await page.waitForTimeout(2300); await page.mouse.up();
  await page.waitForFunction(() => !document.getElementById('journeyOverlay'));
  expect(await page.evaluate(() => document.querySelector('.screen.active').id)).toBe('done');
});

test('32) رحلة الألف (غير متصل): موقوفة 15 جولة؛ افتراضياً 10 جولات بلا كلمات الرحلة، والرحلة بعد 5 وبعد 10 بسؤال الكلمتين، والقسم الخاص بلا رحلة', async ({ page }) => {
  await openWithChild(page, null, { journeys: true });
  const openAlif = (fresh) => page.evaluate((fr) => startSpecialIdentifyLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'ا'), fr), !!fresh);
  await page.evaluate(() => localStorage.setItem('horofi_journeys', '0'));
  await openAlif();
  expect((await gameState(page)).words.length).toBe(15);
  await back(page);

  await page.evaluate(() => localStorage.removeItem('horofi_journeys'));
  await openAlif(true);
  const s0 = await gameState(page);
  expect(s0.words.length).toBe(10);
  // كلمات الرحلة (idWords 3، 4، 8، 9، 14) ليست في الدرس، و«هنا» (13) فيه — الكلمة الوحيدة المكرّرة
  expect(s0.words.filter((w) => ['أنف', 'إوزة', 'دواء', 'نجاح', 'صحا'].includes(w))).toEqual([]);
  expect(s0.words).toContain('هنا');
  for (let i = 0; i < 5; i++) { await answerRound(page, true); await nextBtn(page); }
  await page.waitForSelector('#journeyOverlay iframe');
  expect(decodeURIComponent(await page.evaluate(() => document.querySelector('#journeyOverlay iframe').src))).toContain('journey.html?l=ا&ch=1');
  const fr = await journeyFrame(page);
  await fr.waitForFunction(() => !!document.querySelector('#start button') && document.querySelectorAll('video').length === 3, null, { timeout: 15000 });
  expect(await fr.evaluate(() => document.querySelector('#start h1').textContent)).toContain('الجزء 1');
  // الجزء الأول: محطتان، في كل منهما سؤال واحد بلوحتين عليهما كلمتان مختلفتان
  await fr.evaluate(() => document.querySelector('#start button').click());
  await fr.waitForFunction(() => document.querySelectorAll('.pad.wide').length === 2, null, { timeout: 30000 });
  const pads = await fr.evaluate(() => [...document.querySelectorAll('.pad.wide .l')].map((e) => e.textContent));
  expect(pads.length).toBe(2);
  expect(pads[0]).not.toBe(pads[1]);
  await fr.evaluate(() => parent.postMessage({ type: 'horofi-journey-done' }, '*'));
  await page.waitForFunction(() => !document.getElementById('journeyOverlay'));
  expect((await gameState(page)).RI).toBe(5);
  for (let i = 0; i < 5; i++) { await answerRound(page, true); await nextBtn(page); }
  await page.waitForSelector('#journeyOverlay iframe');
  expect(decodeURIComponent(await page.evaluate(() => document.querySelector('#journeyOverlay iframe').src))).toContain('l=ا&ch=2');
  await page.evaluate(() => document.getElementById('journeyOverlay').remove());

  // القسم الخاص (متصل أم منفصل) يبقى بلا رحلة ولا تغيير
  await page.evaluate(() => startNonConnectingLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'ا'), true));
  expect(await page.evaluate(() => journeyActive())).toBe(false);
});

/* 33) الحروف الـ16 التي تعيد أفلام الرحلات (08.12): كل جزء من كل رحلة يُحمَّل بلا خطأ ولا ملف مفقود،
   وخطته بعدد محطاته، وأول سؤال يظهر ببطاقاته */
test('33) رحلات الحروف الـ16 المعادة: الأجزاء الثلاثة تُحمَّل بلا أخطاء، والخطة بعدد المحطات، وأول سؤال يظهر', async ({ page }) => {
  test.setTimeout(600_000);
  const LETTERS = ['د', 'ذ', 'ر', 'ز', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ي'];
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${decodeURIComponent(r.url())}`); });
  for (const ch of LETTERS) {
    for (const part of [1, 2, 3]) {
      await page.goto(`/prototypes/forest-cine/journey.html?l=${encodeURIComponent(ch)}&ch=${part}&lv=beginner&speed=8`);
      await page.waitForFunction(() => !!document.querySelector('#start button') && document.querySelectorAll('video').length === 3, null, { timeout: 15000 });
      expect(await page.evaluate(() => document.querySelector('#start h1').textContent), ch).toContain(`الجزء ${part}`);
      const [plan, stops] = await page.evaluate(async (c) => [JSON.parse(localStorage.getItem(`horofi_journey_plan_${c}_beginner`)),
        (await (await fetch(`/prototypes/assets/journeys/${encodeURIComponent(c)}.json`)).json()).stops.length], ch);
      expect(plan.length, ch).toBe(stops);
      expect(plan.flat().every((w) => w !== undefined && w !== null && w !== ''), ch).toBe(true);
      if (part === 1) {
        await page.evaluate(() => document.querySelector('#start button').click());
        await page.waitForFunction(() => document.querySelectorAll('.pad.show').length >= 2, null, { timeout: 60000 });
      }
      expect(errors, `${ch} ${part}`).toEqual([]);
    }
  }
});

/* ─────────────────────────────────────────────────────────────
   34–38) سجلّ الجلسات ch.log — مصدر تقرير الأهل (25.12.2026)
   ───────────────────────────────────────────────────────────── */
/* eslint-disable no-undef */
const logOf = (page) => page.evaluate(() => JSON.parse(JSON.stringify(activeChild().log || [])));
// ساعة الصفحة: تقديمها يحاكي مرور الوقت بلا انتظار
const skipTime = (page, ms) => page.evaluate((add) => {
  if (!window.__realNow) { window.__realNow = Date.now.bind(Date); window.__skew = 0; Date.now = () => window.__realNow() + window.__skew; }
  window.__skew += add;
}, ms);
const MIN = 60 * 1000;
const waitNext = (page) => page.waitForFunction(() => {
  if (document.getElementById('badgePopup').classList.contains('show')) closeBadgePopup();
  return !!document.querySelector('#gbody .btn-next.show');
}, null, { timeout: 15000 });
// يجيب جولات الكتابة كلها؛ أول تركيب خطأ مرتين، والثاني من المحاولة الثانية، والباقي من الأولى
async function finishWriting(page) {
  await page.evaluate(() => { window._hasTracedAllCells = () => true; });
  const seen = { trace: 0, assemble: 0 };
  while (await page.evaluate(() => WRI < WROUNDS.length)) {
    if (await page.evaluate(() => WROUNDS[WRI].kind) === 'assemble') {
      const n = seen.assemble++;
      await page.evaluate(async (wrongs) => {
        const right = () => _assembleExpected(WROUNDS[WRI].letters).slice();
        for (let i = 0; i < wrongs; i++) { _aSelected = []; await evaluateAssembleAnswer(); }
        if (wrongs < 2) { _aSelected = right(); await evaluateAssembleAnswer(); }
      }, n === 0 ? 2 : n === 1 ? 1 : 0);
    } else { seen.trace++; await page.evaluate(() => evaluateTraceAnswer()); }
    await waitNext(page); await nextBtn(page);
  }
  await page.waitForFunction(() => { // شارات الكتابة تظهر قبل شاشة النتيجة
    if (document.getElementById('badgePopup').classList.contains('show')) closeBadgePopup();
    return document.querySelector('.screen.active').id === 'done';
  });
  return seen;
}

test('34) سجلّ درس متصل كامل: كل إجابة مرة واحدة، والتتبّع منفصل، وشكل الخطأ وكلمته، ولا يُرفع إلى السحابة', async ({ page }) => {
  await openWithChild(page);
  await openLevel(page, 'beginner');
  expect(await logOf(page)).toEqual([]); // فتح الدرس وحده ليس جلسة
  const wrong = await page.evaluate(() => ({ word: ROUNDS[0].letters.join(''), form: ROUNDS[0].correctForm }));
  const total = await page.evaluate(() => ROUNDS.length);
  for (let i = 0; i < total; i++) { await answerRound(page, i !== 0); await nextBtn(page); }
  await waitForScreen(page, 'done');
  expect((await logOf(page))[0].e).toBeUndefined(); // بقيت الكتابة
  await page.evaluate(() => startWritingStage());
  const seen = await finishWriting(page);
  expect(seen.assemble).toBeGreaterThan(1);

  const log = await logOf(page);
  expect(log).toHaveLength(1);
  const s = log[0];
  expect(s).toMatchObject({ c: 'ب', m: 'connecting', v: 'beginner', e: 'done', j: 0, w: seen.trace });
  expect(s.r).toEqual([total - 1, 1]);
  expect(s.a).toEqual([seen.assemble - 2, 1, 1]);
  expect(Object.values(s.x).reduce((a, b) => a + b, 0)).toBe(2);
  expect(s.x[wrong.word]).toBeGreaterThan(0);
  expect(Object.keys(s.f)).toHaveLength(1);
  expect(Object.keys(s.f)[0]).toMatch(new RegExp(`^${wrong.form}>(ini|med|fin|iso)$`));

  await page.waitForTimeout(2300); // مهلة المزامنة 2000ms
  const cloud = await page.evaluate((p) => window.__fb.store[p].childrenData[0], `users/${UID}`);
  expect(cloud.name).toBe('سارة'); // المزامنة تمّت
  expect('log' in cloud).toBe(false);
  // الدخول التالي يدمج نسخة السحابة (بلا سجلّ) ولا يُضيّع سجلّ الجهاز
  await page.evaluate(() => pullChildrenFromCloud());
  expect(await logOf(page)).toHaveLength(1);
});

/* الضيف: اسم الطفل وتقدّمه لا يصلان الخادم، وما رفعه إصدار سابق يُنقل إلى الجهاز ثم يُحذف منه */
test('48) الضيف: بياناته على الجهاز وحده، والقديمة تُنقل ثم تُحذف من الخادم، وتُرفع بعد التسجيل فقط', async ({ page }) => {
  const P = 'users/anon_9', store = () => page.evaluate((p) => window.__fb.store[p], P);
  await openApp(page, { seed: { horofiChildren_anon_9: [child({ progress: ['ا'], log: [{ id: 's1', t: 1, u: 1, r: [1, 0], a: [0, 0, 0] }] })] } });
  await page.evaluate(([p, d]) => window.__fb.serverWrite(p, d), [P, { childrenData: [child({ progress: ['ب'] }), child({ id: 'c2', name: 'عمر' }), child({ id: 'c3' })], deletedChildIds: ['c3'], platform: 'android', childrenUpdatedAt: 'x', lifetime: true }]);
  // فشل الحفظ المحلي ⇒ لا حذف من الخادم
  await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); }; });
  await signInAs(page, { uid: 'anon_9', isAnonymous: true }, 'home');
  expect((await store()).childrenData).toHaveLength(3);
  await page.evaluate(() => { Storage.prototype.setItem = window.__set; });

  await signInAs(page, { uid: 'anon_9', isAnonymous: true }, 'home');
  await expect.poll(store).toEqual({ lifetime: true }); // الشراء باقٍ وحده
  const kids = await page.evaluate(() => CHILDREN.map((c) => [c.id, [...c.progress].sort(), (c.log || []).length]));
  expect(kids).toEqual([['c1', ['ا', 'ب'], 1], ['c2', ['ب', 'ت'], 0]]);

  await page.evaluate(() => saveProgress());
  await page.waitForTimeout(2300); // مهلة المزامنة 2000ms
  expect(await store()).toEqual({ lifetime: true });

  await page.evaluate(() => {
    upgradeGuestAccount();
    document.getElementById('regEmail').value = 'parent@example.com';
    document.getElementById('regPass').value = document.getElementById('regConfirm').value = 'Strong#Pass1';
    doRegister();
  });
  await expect.poll(async () => (await store()).childrenData?.map((c) => [c.id, 'log' in c]), { timeout: 6000 }).toEqual([['c1', false], ['c2', false]]);
});

test('35) الاستئناف القريب نفس الجلسة، وبعد 30 دقيقة أو «من البداية» جلسة جديدة، والتوقف لا يُحسب لعباً', async ({ page }) => {
  await openWithChild(page);
  await skipTime(page, 0);
  await openLevel(page, 'beginner');
  await answerRound(page); await nextBtn(page);
  await back(page); await skipTime(page, 10 * MIN);
  await openLevel(page, 'beginner');
  await answerRound(page); await nextBtn(page);
  let log = await logOf(page);
  expect(log).toHaveLength(1);
  expect(log[0].r).toEqual([2, 0]);
  expect(log[0].d).toBeLessThan(MIN); // الدقائق العشر خارج الدرس لا تُحسب

  await skipTime(page, 10 * MIN); // الشاشة مفتوحة والطفل غائب: 3 دقائق كحدّ أقصى
  await answerRound(page); await nextBtn(page);
  log = await logOf(page);
  expect(log).toHaveLength(1);
  expect(log[0].d).toBeGreaterThanOrEqual(3 * MIN);
  expect(log[0].d).toBeLessThan(4 * MIN);

  await back(page); await skipTime(page, 31 * MIN);
  await openLevel(page, 'beginner');
  await answerRound(page); await nextBtn(page);
  log = await logOf(page);
  expect(log.map((s) => s.r[0])).toEqual([3, 1]);

  await back(page);
  await openLevel(page, 'beginner', true); // من البداية
  await answerRound(page, false);
  log = await logOf(page);
  expect(log.map((s) => s.r)).toEqual([[3, 0], [1, 0], [0, 1]]);
  expect(new Set(log.map((s) => s.id)).size).toBe(3);
});

test('36) الحرف غير المتصل و«الكتابة فقط» ونفاد القلوب: كلها في السجلّ، وكلٌّ للطفل النشط', async ({ page }) => {
  await openWithChild(page, [child({ progress: [] }), child({ id: 'c2', name: 'عمر', progress: [] })]);
  await page.evaluate(() => startNonConnectingLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'د')));
  for (let i = 0; i < 3; i++) { await answerRound(page, false); await nextBtn(page); }
  await waitForScreen(page, 'done');
  let log = await logOf(page);
  expect(log).toHaveLength(1);
  expect(log[0]).toMatchObject({ c: 'د', m: 'nonconnecting', r: [0, 3], j: 3, f: {}, e: 'hearts' });
  expect('v' in log[0]).toBe(false);

  await page.evaluate(() => { switchChild('c2'); window._hasTracedAllCells = () => true; startWritingOnly(CONNECTING_LETTERS[0]); });
  await page.evaluate(() => evaluateTraceAnswer());
  log = await logOf(page);
  expect(log).toHaveLength(1);
  expect(log[0]).toMatchObject({ c: 'ب', m: 'writing', r: [0, 0], w: 1 });
  expect(await page.evaluate(() => CHILDREN.find((c) => c.id === 'c1').log.length)).toBe(1);
});

test('37) دمج السجلّ: جلسات الجهازين تُجمع، والنسخة القديمة لا تُضيّعها، والأكمل يفوز، والنتيجة لا تتبع ترتيب الدمج', async ({ page }) => {
  await openWithChild(page);
  const r = await page.evaluate(() => {
    const mk = (n, d) => Array.from({ length: n }, (_, i) => ({ id: d + i, t: 1000 + i, u: 1, r: [8, 2], a: [0, 0, 0], w: 0 }));
    const ch = (log, lp) => ({ id: 'c1', progress: [], stats: { lastPlayed: lp }, ...(log ? { log } : {}) });
    const ids = (c) => (c.log || []).map((s) => s.id).join();
    const part = { id: 'z', t: 1, r: [3, 0], a: [0, 0, 0], w: 0 }, full = { id: 'z', t: 1, r: [7, 1], a: [0, 0, 0], w: 0 };
    const A = ch(mk(100, 'a'), 1), B = ch(mk(100, 'b'), 2);
    const AB = mergeChild(A, B);
    return {
      two: mergeChild(ch(mk(10, 'a'), 1), ch(mk(8, 'b'), 2)).log.length,
      afterOldApp: mergeChild(ch(mk(10, 'a'), 1), ch(mk(5, 'a'), 9)).log.length, // السحابة أنقصتها نسخة قديمة
      cloudWithout: mergeChild(ch(mk(4, 'a'), 1), ch(null, 9)).log.length,
      none: 'log' in mergeChild(ch(null, 1), ch(null, 2)),
      corrupt: mergeChild(ch(mk(2, 'a'), 1), ch({ 0: 'x' }, 9)).log.length,
      fuller: [mergeChild(ch([part], 1), ch([full], 2)).log, mergeChild(ch([full], 1), ch([part], 2)).log].map((l) => l.map((s) => s.r[0])),
      cap: AB.log.length, sameOrder: ids(AB) === ids(mergeChild(B, A)), stable: ids(AB) === ids(mergeChild(AB, A)),
    };
  });
  expect(r).toEqual({ two: 18, afterOldApp: 10, cloudWithout: 4, none: false, corrupt: 2, fuller: [[7], [7]], cap: 120, sameOrder: true, stable: true });
});

test('38) ساعة جهاز متقدمة سنتين لا تمحو السجلّ، والسجلّ لا يتجاوز 120، وفشل الحفظ المحلي يُسجَّل', async ({ page }) => {
  const old = (n) => Array.from({ length: n }, (_, i) => ({ id: 'o' + i, t: 1700000000000 + i, u: 1700000000000 + i, d: 1, c: 'ت', m: 'connecting', v: 'beginner', r: [1, 0], a: [0, 0, 0], w: 0, x: {}, f: {}, j: 0, e: 'done' }));
  await openWithChild(page, [child({ progress: [], log: old(119) })]);
  await skipTime(page, 730 * 24 * 60 * MIN);
  await openLevel(page, 'beginner');
  await answerRound(page);
  expect(await logOf(page)).toHaveLength(120);
  await skipTime(page, -730 * 24 * 60 * MIN); // عادت الساعة صحيحة
  await openLevel(page, 'beginner', true);
  await answerRound(page);
  const log = await logOf(page);
  expect(log).toHaveLength(120);
  expect(log.filter((s) => s.c === 'ب')).toHaveLength(2);
  expect(log.filter((s) => s.c === 'ت').map((s) => s.id)).toEqual(old(119).slice(1).map((s) => s.id)); // الأقدم وحدها خرجت

  const warns = []; page.on('console', (m) => { if (m.type() === 'warning') warns.push(m.text()); });
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('QuotaExceededError'); }; saveChildren(); });
  await expect.poll(() => warns.some((w) => /local save failed/.test(w))).toBe(true);
});

/* ─────────────────────────────────────────────────────────────
   39–43) تقرير الأهل من ch.log، و«شاراتي»، وبطاقة الرئيسية (25.12.2026)
   ───────────────────────────────────────────────────────────── */
const DAY = 24 * 60 * MIN;
// جلسة مكتملة قبل عدد من الأيام؛ over يغيّر ما يلزم
let sesN = 0;
const ses = (daysAgo, over = {}) => { const t = Date.now() - daysAgo * DAY; return { id: 's' + (sesN++), t, u: t, d: 2 * MIN, c: 'ب', m: 'connecting', v: 'beginner', r: [0, 0], a: [0, 0, 0], w: 0, x: {}, f: {}, j: 0, e: 'done', ...over }; };
const openReport = async (page) => { await page.evaluate(() => openParentReport()); await solveGate(page); await waitForScreen(page, 'parent'); return page.evaluate(() => document.getElementById('parentReport').innerText.replace(/\s+/g, ' ')); };
const cardShown = (page) => page.evaluate(() => { const c = document.getElementById('reportCard'); return c.offsetParent ? c.innerText.replace(/\s+/g, ' ') : null; });

test('39) التقرير خلف البوابة: إجابة خاطئة أو إلغاء لا يفتحانه، و«شاراتي» بلا بوابة وبلا أرقام التقرير', async ({ page }) => {
  await openWithChild(page, [child({ progress: ['ب'], stats: { rewardsVersion: 2, earnedBadges: ['first_correct'] }, log: [ses(0, { r: [9, 1] })] })]);
  await page.click('text=📊 تقرير الأهل');
  expect((await state(page)).screen).toBe('home');
  expect(await page.evaluate(() => document.getElementById('parentReport').innerHTML)).toBe('');
  await page.evaluate(() => { document.getElementById('pgInput').value = String(PG_ANSWER + 1); pgConfirm(); });
  expect((await state(page)).screen).toBe('home');
  await page.evaluate(() => pgCancel());
  expect((await state(page)).screen).toBe('home');
  expect(await cardShown(page)).toContain('تقرير سارة جاهز'); // لم يُفتح، فالبطاقة باقية
  // ظاهرة بلا تمرير على أصغر هاتف، ولا تدفع زر «نبدأ التعلم» إلى أسفل
  await page.setViewportSize({ width: 320, height: 568 });
  const pos = await page.evaluate(() => {
    const y = (s) => document.querySelector(s).getBoundingClientRect();
    window.scrollTo(0, 0); // نقر زر التقرير مرّر الصفحة
    const out = { cardBottom: y('#reportCard').bottom, push: -Infinity };
    const card = document.getElementById('reportCard'), html = card.innerHTML, swarm = document.getElementById('wordSwarm');
    for (let i = 0; i < 50; i++){ // ترتيب الكلمات عشوائي، فيتغيّر ما يوفّره إخفاء بعضها
      delete swarm.dataset.built; buildWordSwarm();
      const start = y('#home > .btn').top;
      card.innerHTML = ''; card.style.display = 'none';
      out.push = Math.max(out.push, start - y('#home > .btn').top);
      card.innerHTML = html; card.style.display = '';
    }
    return out;
  });
  expect(pos.cardBottom).toBeGreaterThan(0);
  expect(pos.cardBottom).toBeLessThanOrEqual(568);
  expect(pos.push).toBeLessThanOrEqual(0);

  await page.click('text=🏅 شاراتي');
  await waitForScreen(page, 'badges');
  expect(await page.evaluate(() => document.getElementById('pgOverlay').style.display)).toBe('none');
  const b = await page.evaluate(() => ({ earned: document.querySelectorAll('#badgesBody .badge-item.earned').length, text: document.getElementById('badgesBody').innerText }));
  expect(b.earned).toBe(1);
  expect(b.text).not.toContain('الدقّة');
  await page.evaluate(() => handleHardwareBack());
  await waitForScreen(page, 'home');
});

test('40) أرقام الأسبوع: الأيام والدقائق والتمارين والدقة بلا تتبّع، والقديم والمستقبلي خارجها', async ({ page }) => {
  await openWithChild(page, [child({ progress: ['ب', 'ت'], log: [
    ses(0, { r: [7, 2], w: 8, x: { باب: 1, كتاب: 1 }, f: { 'fin>med': 2 } }),
    ses(0, { a: [3, 1, 1], w: 4, x: { كتاب: 1 }, e: undefined }),
    ses(6, { r: [4, 2], x: { كتاب: 1, لبن: 1 }, f: { 'fin>ini': 1, 'med>fin': 1 }, d: 5 * MIN }),
    ses(8, { r: [0, 9], x: { قديمة: 9 }, f: { 'ini>iso': 9 } }),
    ses(-3, { r: [0, 9], x: { مستقبل: 9 } }),
  ].map((s) => JSON.parse(JSON.stringify(s))) })]);
  const W = await page.evaluate(() => _weekSummary(activeChild()));
  expect(W).toMatchObject({ sessions: 3, days: 2, minutes: 9, accuracy: 75, form: { need: 'fin', n: 3, picked: 'med' }, letter: { c: 'ب', n: 5 } }); // 15 من 20
  expect(W.words).toHaveLength(3);
  expect(W.words[0]).toEqual(['كتاب', 3]);
  const t = await openReport(page);
  expect(t).toContain('75%');
  expect(t).toContain('نهاية الكلمة (3 أخطاء)، ويُختار بدلاً منه غالباً: وسط الكلمة');
  expect(t).toContain('2/28 حروف أُنجزت');
  expect(t).not.toMatch(/قديمة|مستقبل|أُتقنت|أتقن/);
});

test('41) الحدود: أقل من 10 إجابات بلا دقة، وخطأ واحد ليس نمطاً، وطفل بلا سجلّ، وسجلّ تالف، واسم بوسوم', async ({ page }) => {
  await openWithChild(page, [
    child({ progress: [], log: [ses(1, { r: [8, 1], x: { '<img src=x>': 1 }, f: { 'fin>med': 1 } })] }),
    child({ id: 'c2', name: '<b id="evil">عمر</b>', progress: [], stats: { rewardsVersion: 2 } }),
    child({ id: 'c3', name: '', progress: [], log: { 0: 'x' } }),
    child({ id: 'c4', name: 'ليث', progress: [], log: [ses(0, { c: 'ا', m: 'special', v: undefined, r: [10, 3], j: 3, x: { نجاح: 3 } })].map((s) => JSON.parse(JSON.stringify(s))) }),
  ]);
  const t = await openReport(page);
  expect(t).toContain('تظهر الدقّة بعد 10 إجابات');
  expect(t).not.toContain('أكثر شكل');
  expect(t.match(/لا تمارين مسجّلة/g)).toHaveLength(2);
  expect(t).toContain('وصل الحرف وفصله مع ا (3 أخطاء)');
  expect(await page.evaluate(() => [document.querySelectorAll('#evil, #parentReport img').length, document.querySelectorAll('#parentReport .pr-child').length])).toEqual([0, 4]);
});

test('42) الحرف المقترح: غير مقفل دائماً، والمراجعة تُلغى بدرس كامل بلا خطأ، ومعه نشاطه المنزلي وحده', async ({ page }) => {
  await openWithChild(page);
  const r = await page.evaluate((S) => {
    const L = (c, wrong, i) => ({ ...S, id: c + i, t: Date.now() - 1000 + i, c, r: [15 - wrong, wrong] });
    const pick = (progress, log) => { const x = _weekSummary({ progress, log }).letter; return x && x.c + x.n; };
    const out = {
      lockedErrors: pick([], [L('ت', 5, 1)]),            // ت مقفل ⇒ لا يُقترح رغم أخطائه
      review: pick(['ا', 'ب'], [L('ب', 3, 1)]),
      cleared: pick(['ا', 'ب'], [L('ب', 3, 1), L('ب', 0, 2)]),
      otherLevel: pick(['ا', 'ب'], [{ ...L('ب', 3, 1), v: 'advanced' }, L('ب', 0, 2)]), // نظيف في مبتدئ لا يمحو أخطاء متقدّم
      next: pick(['ا'], []),
      allFreeDone: pick(['ا', 'ب'], []),
    };
    isSubscribed = true;
    out.subscribed = pick(['ا', 'ب'], [L('ت', 5, 1)]); out.subscribedNext = pick(['ا', 'ب'], []);
    return out;
  }, ses(0));
  expect(r).toEqual({ lockedErrors: 'ا0', review: 'ب3', cleared: null, otherLevel: 'ب3', next: 'ب0', allFreeDone: null, subscribed: 'ت5', subscribedNext: 'ت0' });
  // النشاط المنزلي: نشاط الحرف المقترح وحده، ولكل حرف نشاط، وبلا حرف مقترح لا نشاط
  const acts = await page.evaluate(() => ({ keys: Object.keys(HOME_ACTIVITIES), order: ALPHABET_ORDER, full: Object.values(HOME_ACTIVITIES).every((a) => a.length === 2 && a[0] && a[1]) }));
  expect(acts.keys).toEqual(acts.order);
  expect(acts.full).toBe(true);
  const shown = await page.evaluate(() => {
    isSubscribed = false;
    const text = (progress) => { activeChild().progress = progress; activeChild().log = []; buildParentReport(); return document.getElementById('parentReport').textContent; };
    return { ba: text(['ا']), none: text(['ا', 'ب']), title: HOME_ACTIVITIES['ب'] };
  });
  expect(shown.ba).toContain('نشاط منزلي: ' + shown.title[0] + shown.title[1]);
  expect(shown.ba.match(/نشاط منزلي/g)).toHaveLength(1);
  expect(shown.none).not.toContain('نشاط منزلي');
});

test('43) البطاقة: تظهر بعد درس فعلي، وتختفي بفتح التقرير وتبقى مخفية بعد إعادة الدخول، وتعود بدرس جديد أو جلسة من جهاز آخر', async ({ page }) => {
  await openWithChild(page, [child({ progress: [] }), child({ id: 'c2', name: 'عمر', progress: [] })]);
  expect(await cardShown(page)).toBeNull();
  const fail = async () => { // نفاد القلوب ينهي الدرس
    await page.evaluate(() => startNonConnectingLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'ا'), true));
    for (let i = 0; i < 3; i++) { await answerRound(page, false); await nextBtn(page); }
    await waitForScreen(page, 'done');
    await page.evaluate(() => nav('home'));
  };
  await fail();
  expect(await cardShown(page)).toContain('تقرير سارة جاهز');
  await page.click('#reportCard'); await solveGate(page); await waitForScreen(page, 'parent');
  await page.evaluate(() => nav('home'));
  expect(await cardShown(page)).toBeNull();

  await signInAs(page, null, 'login');
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  expect(await cardShown(page)).toBeNull();

  await fail();
  expect(await cardShown(page)).toContain('تقرير سارة جاهز');
  // قيمة تالفة محفوظة لا تُعطّل الرئيسية، والخروج لا يترك اسم الطفل في البطاقة
  expect(await page.evaluate(() => { localStorage.setItem(_chKey('horofiReportSeen'), '{"a":1}'); buildHome(); return document.getElementById('reportCard').innerText; })).toContain('سارة');
  await page.evaluate(() => logoutUser()); await waitForScreen(page, 'login');
  expect(await page.evaluate(() => document.getElementById('reportCard').innerHTML)).toBe('');
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  await page.evaluate((s) => { CHILDREN.find((c) => c.id === 'c2').log = [s]; buildHome(); }, ses(0));
  expect(await cardShown(page)).toContain('تقرير أطفالك جاهز');
  // درس لم يكتمل لا يُظهرها
  await openReport(page);
  await page.evaluate(() => startNonConnectingLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'ا'), true));
  await answerRound(page); await page.evaluate(() => { gameBack(); nav('home'); });
  expect(await cardShown(page)).toBeNull();
});

/* ─────────────────────────────────────────────────────────────
   44–47) تذكير الأهل: إشعار من الجهاز بعد 3 و7 و14 يوماً بلا لعب (25.12.2026)
   ───────────────────────────────────────────────────────────── */
async function nativeWithChild(page, platform, at) {
  if (at) await page.clock.setFixedTime(at);
  await openNative(page, platform, { [`horofiChildren_${UID}`]: [child({ progress: [] })], [`horofiActiveChild_${UID}`]: 'c1', horofi_journeys: '0' });
  await signInAs(page, { uid: UID, email: 'a@x.y' }, 'home');
  await page.evaluate(() => { soundEnabled = false; });
}
const reminderBox = (page) => page.evaluate(() => document.getElementById('reminderBox').innerText.replace(/\s+/g, ' ').trim());
const reminderFlag = (page) => page.evaluate(() => localStorage.getItem('horofiReminder'));
// المواعيد المجدولة بالتوقيت المحلي؛ التاريخ المرسل نصاً يظهر هنا NOT-A-DATE (في iOS يُطلق الإشعار فوراً)
const reminders = (page) => page.evaluate(() => Object.values(window.__ln.pending).map((n) => {
  const d = n.schedule.at, p = (x) => String(x).padStart(2, '0');
  return d instanceof Date ? `${n.id}: ${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}` : 'NOT-A-DATE';
}));
const enableReminder = async (page) => { await openReport(page); await page.click('#reminderBox button'); await page.waitForSelector('text=أوقف التذكير'); };
const playOne = async (page) => { await page.evaluate(() => startNonConnectingLetter(NONCONNECTING_LETTERS.find((l) => l.char === 'ا'), true)); await answerRound(page); };

for (const platform of ['android', 'ios']) {
  test(`44) التذكير (${platform}): الإذن لا يُطلب إلا بزرّه خلف البوابة، ثلاثة مواعيد الساعة 17:00، ونص بلا اسم الطفل`, async ({ page }) => {
    // بعد 7 و14 يوماً يكون التوقيت الصيفي في أوروبا قد بدأ (28.03.2027): الموعد يبقى 17:00 محلياً
    await nativeWithChild(page, platform, new Date(2027, 2, 24, 21, 30));
    await playOne(page);
    await page.evaluate(() => { gameBack(); nav('home'); });
    expect(await reminderBox(page)).toBe('');
    await openReport(page);
    expect(await reminderBox(page)).toContain('فعّل التذكير');
    expect(await page.evaluate(() => [window.__ln.requests, window.__ln.schedules])).toEqual([0, 0]);

    await page.click('#reminderBox button');
    await page.waitForSelector('text=أوقف التذكير');
    expect(await reminderBox(page)).toContain('(مفعّل)');
    expect(await reminders(page)).toEqual(['3: 2027-03-27 17:00', '7: 2027-03-31 17:00', '14: 2027-04-07 17:00']);
    const sent = await page.evaluate(() => Object.values(window.__ln.pending).map((n) => ({ text: n.title + ' ' + n.body, idle: n.schedule.allowWhileIdle })));
    for (const n of sent) { expect(n.idle).toBe(true); expect(n.text.trim()).not.toBe(''); expect(n.text).not.toContain('سارة'); }
  });
}

test('45) التذكير: كل تمرين جديد يؤجّل المواعيد مرة واحدة، وبلا تفعيل لا يُجدول شيء، وفي الويب لا يظهر', async ({ page, browser }) => {
  await nativeWithChild(page, 'android', new Date(2026, 11, 28, 10, 0));
  await enableReminder(page);
  expect((await reminders(page))[0]).toBe('3: 2026-12-31 17:00');
  await page.clock.setFixedTime(new Date(2026, 11, 30, 18, 0));
  await playOne(page);
  expect(await reminders(page)).toEqual(['3: 2027-01-02 17:00', '7: 2027-01-06 17:00', '14: 2027-01-13 17:00']);
  await nextBtn(page); await answerRound(page); await nextBtn(page); await answerRound(page, false);
  expect(await page.evaluate(() => window.__ln.schedules)).toBe(2); // التفعيل ثم أول إجابة

  await page.evaluate(() => { gameBack(); nav('home'); });
  await openReport(page);
  await page.click('text=أوقف التذكير');
  await page.waitForSelector('text=فعّل التذكير');
  expect([await reminders(page), await reminderFlag(page)]).toEqual([[], null]);
  await playOne(page);
  expect(await reminders(page)).toEqual([]);

  const web = await (await browser.newContext()).newPage();
  await openWithChild(web);
  await openReport(web);
  expect(await web.evaluate(() => document.getElementById('reminderBox').innerHTML)).toBe('');
  await playOne(web);
  await web.context().close();
});

test('46) التذكير: رفض الإذن أو سحبه أو فشل الجدولة لا يُظهره مفعّلاً، والسبب مكتوب، والتمرين لا يتأثر', async ({ page }) => {
  await nativeWithChild(page, 'android');
  await page.evaluate(() => { window.__ln.answer = 'denied'; });
  await openReport(page);
  await page.click('#reminderBox button');
  await page.waitForSelector('#reminderBox [role=alert]');
  expect(await reminderBox(page)).toContain('إعدادات الجهاز');
  expect([await reminders(page), await reminderFlag(page)]).toEqual([[], null]);

  // سُمح به من الإعدادات، لكن الجدولة فشلت، ثم نجحت
  await page.evaluate(() => { window.__ln.display = 'granted'; window.__ln.fail = true; });
  await page.click('#reminderBox button');
  await page.waitForSelector('text=تعذّر تغيير التذكير');
  expect(await reminderFlag(page)).toBeNull();
  await page.evaluate(() => { window.__ln.fail = false; });
  await page.click('#reminderBox button');
  await page.waitForSelector('text=أوقف التذكير');
  expect(await page.evaluate(() => !!document.querySelector('#reminderBox [role=alert]'))).toBe(false);

  // سُحب الإذن بعد التفعيل: التقرير لا يقول «مفعّل»، والتمرين يعمل ويُسجَّل
  await page.evaluate(() => { window.__ln.display = 'denied'; nav('home'); });
  await openReport(page);
  expect(await reminderBox(page)).toContain('فعّل التذكير');
  expect(await reminderBox(page)).not.toContain('(مفعّل)');
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await playOne(page);
  expect((await logOf(page)).length).toBe(1);
  expect(errors).toEqual([]);
});

test('47) التذكير: الخروج وحذف الحساب يلغيانه، ولا يرثه الحساب التالي على الجهاز', async ({ page }) => {
  await nativeWithChild(page, 'android');
  for (const leave of ['logoutUser', 'deleteAccount']) {
    await enableReminder(page);
    expect((await reminders(page)).length).toBe(3);
    await page.evaluate((fn) => window[fn](), leave);
    await waitForScreen(page, 'login');
    await expect.poll(async () => [await reminders(page), await reminderFlag(page)], leave).toEqual([[], null]);

    const next = 'next_' + leave;
    await page.evaluate(([uid, ch]) => { localStorage.setItem(`horofiChildren_${uid}`, JSON.stringify([ch])); localStorage.setItem(`horofiActiveChild_${uid}`, 'c1'); }, [next, child({ name: 'عمر', progress: [] })]);
    await signInAs(page, { uid: next, email: next + '@x.y' }, 'home');
    await playOne(page);
    expect(await reminders(page), leave).toEqual([]);
    await page.evaluate(() => { gameBack(); nav('home'); });
  }
});
test('49) قائمة الحروف: فوق كل حرف دولة رحلته بلا تكرار اسم وكما في ملفها، بلا خروج عن المربع ولا تغطية بالقفل، ولا يظهر عند إيقاف الرحلات', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openApp(page);
  await page.evaluate(() => nav('letters'));
  const tiles = await page.evaluate(async () => {
    const box = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    return Promise.all([...document.querySelectorAll('#lgridConnecting .ltile')].map(async (t) => {
      const ch = t.querySelector('.lchar').textContent, j = t.querySelector('.ljourney');
      const title = (await (await fetch(`/prototypes/assets/journeys/${encodeURIComponent(ch)}.json`)).json()).title;
      const n = box(j), l = t.querySelector('.ltile-lock')?.getBoundingClientRect(), o = t.getBoundingClientRect();
      return { ch, name: j.textContent, title, square: Math.abs(t.offsetWidth - t.offsetHeight) <= 1,
        inside: n.left >= o.left && n.right <= o.right && n.top >= o.top && n.bottom <= t.querySelector('.lchar').getBoundingClientRect().top + 3 && j.scrollWidth <= j.clientWidth,
        locked: !!l && l.left < n.right && l.right > n.left && l.top < n.bottom && l.bottom > n.top };
    }));
  });
  expect(tiles.length).toBe(28);
  expect(new Set(tiles.map((t) => t.name)).size).toBe(28);
  for (const t of tiles) {
    // ب وخ عنوانهما في الملف «التراث» و«الخليج»، والقائمة تذكر دولهما
    if (!'بخ'.includes(t.ch)) expect(t.title, t.ch).toContain(t.name.replace(/ [12]$/, ''));
    expect(t.square, t.ch).toBe(true);
    expect(t.inside, t.ch).toBe(true);
    expect(t.locked, t.ch).toBe(false);
  }
  await expect(page.locator('#lgridSpecial .ljourney, #lgridWrite .ljourney')).toHaveCount(0);

  await page.evaluate(() => { localStorage.setItem('horofi_journeys', '0'); nav('home'); nav('letters'); });
  await expect(page.locator('.ljourney')).toHaveCount(0);
  await expect(page.locator('#journeysHint')).toBeHidden();
});
/* eslint-enable no-undef */
