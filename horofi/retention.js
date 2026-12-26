/*
  حذف الحسابات المهجورة (قرار 26.12.2026) — يُستدعى أسبوعياً من index.js
  ────────────────────────────────────────────────────────
  - مهجور = لا نشاط منذ 24 شهراً: لا تجديد لرمز الدخول (يحدث عند فتح التطبيق متصلاً)،
    ولا دخول، ولا مزامنة تقدّم، ولا شهر مجاني.
  - من اشترى يُستثنى دائماً، حتى بعد انتهاء اشتراكه أو استرداده.
  - الحذف نهائي، فالقاعدة عند أي شك: لا يُحذف. وقت مفقود، أو حقل لا نعرفه في مستند
    المستخدم، أو أثر في فهرسَي الشراء ⇒ يبقى الحساب ويظهر في العدّ.
  - DELETE_ENABLED = false ⇒ يعدّ فقط ولا يحذف شيئاً. لا يُحوَّل إلى true إلا بعد
    مراجعة سجلّ تشغيل حقيقي، ثم إعادة النشر.
  ما يبقى بعد الحذف هو نفسه عند حذف المستخدم لحسابه: trialClaims (بصمة) وفهرسا الشراء.
*/
const DELETE_ENABLED = false;

const DAY_MS = 864e5;
const INACTIVE_DAYS = 731; // أطول 24 شهراً ممكنة (سنة منها كبيسة)
const MAX_DELETES_PER_RUN = 500; // والباقي في الأسبوع التالي

/* الحقول التي قد يحملها مستند من لم يشترِ قط (firestore.rules + claimAndroidTrial).
   أي حقل آخر له قيمة يكتبه مسار الشراء ⇒ لا حذف. */
const NON_PURCHASE_FIELDS = new Set([
  "childrenData", "childrenUpdatedAt", "platform", "deletedChildIds", "trialUntil", "trialStartedAt",
]);

function toMs(v) {
  if (v === null || v === undefined) return null;
  const ms = typeof v === "number" ? v : typeof v.toMillis === "function" ? v.toMillis() : Date.parse(v);
  return Number.isFinite(ms) ? ms : null;
}

/* آخر نشاط معروف من Firebase Auth، أو null إن كان وقت تجديد الرمز غير معروف:
   من يبقى داخلاً سنوات لا يتغيّر عنده lastSignInTime، فلا يصلح وحده للحذف. */
function authLastActiveMs(user) {
  const m = (user && user.metadata) || {};
  const refresh = toMs(m.lastRefreshTime);
  if (refresh === null) return null;
  return Math.max(refresh, toMs(m.lastSignInTime) ?? 0, toMs(m.creationTime) ?? 0);
}

function hasPurchaseTrace(doc) {
  return Object.entries(doc || {}).some(([k, v]) =>
    !NON_PURCHASE_FIELDS.has(k) && v !== false && v !== null && v !== undefined);
}

/* الحكم على حساب واحد: "delete" أو سبب إبقائه */
function retentionVerdict({ user, doc, now }) {
  const cutoff = now - INACTIVE_DAYS * DAY_MS;
  const authMs = authLastActiveMs(user);
  if (authMs === null) return "unknown";
  if (authMs > cutoff) return "active";
  if (hasPurchaseTrace(doc)) return "purchased";
  const docMs = Math.max(0, ...["childrenUpdatedAt", "trialStartedAt", "trialUntil"].map((k) => toMs(doc && doc[k]) ?? 0));
  return docMs > cutoff ? "active" : "delete";
}

/* فهرسا الشراء يحملان uid حتى لو فشلت الكتابة في مستند المستخدم بعد الربط */
async function linkedToPurchase(db, uid) {
  for (const name of ["appleTransactions", "googlePurchases"]) {
    const col = db.collection(name);
    const [byList, byUid] = await Promise.all([
      col.where("uids", "array-contains", uid).limit(1).get(),
      col.where("uid", "==", uid).limit(1).get(),
    ]);
    if (!byList.empty || !byUid.empty) return true;
  }
  return false;
}

async function cleanupAbandonedAccounts({ auth, db, logger, now = Date.now(), deleteEnabled = DELETE_ENABLED, maxDeletes = MAX_DELETES_PER_RUN }) {
  const counts = { scanned: 0, active: 0, unknown: 0, purchased: 0, abandoned: 0, deleted: 0, failed: 0, longestInactiveDays: 0 };

  // جمع المرشّحين أولاً: الحذف أثناء التصفّح قد يُسقط حسابات من الصفحات
  const candidates = [];
  let pageToken;
  do {
    const page = await auth.listUsers(1000, pageToken);
    for (const user of page.users) {
      counts.scanned++;
      const ms = authLastActiveMs(user);
      if (ms !== null) counts.longestInactiveDays = Math.max(counts.longestInactiveDays, Math.floor((now - ms) / DAY_MS));
      const v = retentionVerdict({ user, doc: null, now });
      if (v === "delete") candidates.push(user.uid);
      else counts[v]++;
    }
    pageToken = page.pageToken;
  } while (pageToken);

  for (const uid of candidates) {
    if (counts.deleted >= maxDeletes) break;
    try {
      const ref = db.collection("users").doc(uid);
      const snap = await ref.get();
      let verdict = retentionVerdict({ user: await auth.getUser(uid), doc: snap.exists ? snap.data() : null, now });
      if (verdict === "delete" && await linkedToPurchase(db, uid)) verdict = "purchased";
      if (verdict !== "delete") { counts[verdict]++; continue; }
      counts.abandoned++;
      if (!deleteEnabled) continue;
      // المستند قبل الحساب: إن فشل ما بعده بقي الحساب في القائمة ويُعاد في الأسبوع التالي.
      // الشرط يُفشل الحذف إن كُتب شيء (شراء أو مزامنة) بعد القراءة.
      if (snap.exists) await ref.delete({ lastUpdateTime: snap.updateTime });
      await auth.deleteUser(uid);
      counts.deleted++;
    } catch (err) {
      if (err && err.code === "auth/user-not-found") continue; // حذفه صاحبه أثناء التشغيل
      counts.failed++;
      logger.error(`❌ مراجعة الحساب المهجور ${uid} فشلت:`, err);
    }
  }

  logger.info(`🧹 الحسابات المهجورة (${deleteEnabled ? "حذف" : "عدّ فقط"}): ${JSON.stringify(counts)}`);
  if (counts.failed) throw new Error(`فشلت مراجعة ${counts.failed} حساباً مهجوراً`);
  return counts;
}

module.exports = { DELETE_ENABLED, DAY_MS, INACTIVE_DAYS, authLastActiveMs, hasPurchaseTrace, retentionVerdict, cleanupAbandonedAccounts };
