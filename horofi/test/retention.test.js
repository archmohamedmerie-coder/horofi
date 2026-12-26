/* اختبارات حذف الحسابات المهجورة — node --test (بلا شبكة) */
const test = require("node:test");
const assert = require("node:assert/strict");
const { DELETE_ENABLED, DAY_MS, INACTIVE_DAYS, retentionVerdict, hasPurchaseTrace, cleanupAbandonedAccounts } = require("../retention");

const NOW = Date.parse("2029-03-05T03:00:00Z");
const ago = (days) => new Date(NOW - days * DAY_MS).toUTCString(); // صيغة Admin SDK
const ts = (days) => ({ toMillis: () => NOW - days * DAY_MS });
const account = (uid, refreshDays, signInDays = 1000) => ({
  uid, metadata: { creationTime: ago(1000), lastSignInTime: ago(signInDays), lastRefreshTime: refreshDays === null ? null : ago(refreshDays) },
});
const verdict = (user, doc) => retentionVerdict({ user, doc, now: NOW });

/* Auth وFirestore في الذاكرة. pageSize صغير كي يُختبر التصفّح */
function world({ users, docs = {}, purchases = {}, pageSize = 2, onGetUser, failDelete }) {
  const log = [];
  const accounts = new Map(users.map((u) => [u.uid, u]));
  const store = new Map(Object.entries(docs));
  const errors = [];
  const auth = {
    async listUsers(_max, token) {
      const all = [...accounts.values()];
      const start = Number(token || 0);
      const next = start + pageSize;
      return { users: all.slice(start, next), pageToken: next < all.length ? String(next) : undefined };
    },
    async getUser(uid) {
      if (onGetUser) onGetUser(uid, { accounts, store });
      if (!accounts.has(uid)) throw Object.assign(new Error("none"), { code: "auth/user-not-found" });
      return accounts.get(uid);
    },
    async deleteUser(uid) {
      if (failDelete === uid) throw new Error("network");
      accounts.delete(uid); log.push(`auth:${uid}`);
    },
  };
  const db = {
    collection: (c) => ({
      doc: (id) => ({
        async get() { const d = store.get(id); return { exists: !!d, data: () => d, updateTime: d }; },
        async delete({ lastUpdateTime }) {
          if (store.get(id) !== lastUpdateTime) throw new Error("FAILED_PRECONDITION");
          store.delete(id); log.push(`doc:${id}`);
        },
      }),
      where: (field, op, uid) => ({
        limit: () => ({
          async get() {
            const hit = (purchases[c] || []).some((p) => (op === "==" ? p[field] === uid : (p[field] || []).includes(uid)));
            return { empty: !hit };
          },
        }),
      }),
    }),
  };
  const logger = { info() {}, error: (...a) => errors.push(a) };
  const run = (opts = {}) => cleanupAbandonedAccounts({ auth, db, logger, now: NOW, deleteEnabled: true, ...opts });
  return { run, accounts, store, log, errors };
}

test("الوضع الافتراضي عدّ بلا حذف", async () => {
  assert.equal(DELETE_ENABLED, false);
  const w = world({ users: [account("old", 800)], docs: { old: { childrenData: [] } } });
  const c = await w.run({ deleteEnabled: undefined });
  assert.equal(c.abandoned, 1);
  assert.equal(c.deleted, 0);
  assert.equal(c.longestInactiveDays, 800);
  assert.deepEqual(w.log, []);
});

test("الحدّ لا يقلّ عن 24 شهراً تقويمياً", () => {
  assert.equal(verdict(account("a", INACTIVE_DAYS - 1)), "active");
  assert.equal(verdict(account("a", INACTIVE_DAYS)), "delete");
  // أطول 24 شهراً: تضمّ 29 فبراير
  assert.ok(INACTIVE_DAYS * DAY_MS >= Date.parse("2029-01-01") - Date.parse("2027-01-01"));
});

test("من بقي داخلاً ويفتح التطبيق نشِط ولو كان آخر دخول قديماً", () => {
  assert.equal(verdict(account("a", 3, 1000)), "active");
});

test("وقت نشاط مفقود أو فاسد ⇒ لا حذف", () => {
  assert.equal(verdict(account("a", null)), "unknown");
  assert.equal(verdict({ uid: "a", metadata: { lastRefreshTime: "Invalid Date" } }), "unknown");
  assert.equal(verdict({ uid: "a" }), "unknown");
});

test("نشاط في Firestore يُبقي الحساب", () => {
  assert.equal(verdict(account("a", 800), { childrenUpdatedAt: ts(10) }), "active");
  assert.equal(verdict(account("a", 800), { trialUntil: NOW - 10 * DAY_MS }), "active");
  assert.equal(verdict(account("a", 800), { childrenUpdatedAt: ts(800), trialUntil: NOW - 790 * DAY_MS }), "delete");
});

test("أي أثر شراء يُبقي الحساب، ولو منتهياً أو مسترداً أو حقلاً مجهولاً", () => {
  for (const doc of [
    { subscribed: true }, { lifetime: true }, { subscribed: false, paymentStatus: "refunded" },
    { subscribed: false, subscriptionPlan: "monthly" }, { stripeCustomerId: "cus_1" }, { fieldFromTheFuture: 1 },
  ]) assert.equal(verdict(account("a", 800), doc), "purchased", JSON.stringify(doc));
  assert.equal(hasPurchaseTrace({ childrenData: [], platform: "ios", subscribed: false }), false);
});

test("يحذف المهجور وحده، المستند ثم الحساب، عبر كل الصفحات", async () => {
  const w = world({
    users: [account("a1", 1), account("old1", 800), account("buyer", 900), account("a2", 5), account("guest", 750), account("linked", 800), account("legacy", 800)],
    docs: { a1: { childrenData: [] }, old1: { childrenData: [], platform: "android" }, buyer: { lifetime: true } },
    purchases: { googlePurchases: [{ uids: ["x", "linked"] }], appleTransactions: [{ uid: "legacy" }] },
  });
  const c = await w.run();
  assert.deepEqual(w.log, ["doc:old1", "auth:old1", "auth:guest"]);
  assert.deepEqual([...w.accounts.keys()], ["a1", "buyer", "a2", "linked", "legacy"]);
  assert.deepEqual([c.scanned, c.active, c.purchased, c.deleted, c.failed], [7, 2, 3, 2, 0]);
});

test("من عاد أثناء التشغيل لا يُحذف، ومن حذف حسابه بنفسه ليس خطأً", async () => {
  const w = world({
    users: [account("back", 800), account("gone", 800)],
    onGetUser: (uid, { accounts }) => (uid === "back" ? accounts.set("back", account("back", 0)) : accounts.delete("gone")),
  });
  const c = await w.run();
  assert.deepEqual(w.log, []);
  assert.equal(c.failed, 0);
});

test("كتابة بعد القراءة (شراء) تُفشل الحذف ويبقى الحساب", async () => {
  const w = world({
    users: [account("a", 800)], docs: { a: { childrenData: [] } },
    onGetUser: (uid, { store }) => store.set(uid, { lifetime: true }),
  });
  await assert.rejects(w.run(), /فشلت/);
  assert.deepEqual(w.log, []);
  assert.equal(w.errors.length, 1);
  assert.ok(w.accounts.has("a"));
});

test("فشل حساب لا يوقف البقية، ويظهر التشغيل فاشلاً", async () => {
  const w = world({ users: [account("a", 800), account("b", 800)], failDelete: "a" });
  await assert.rejects(w.run(), /1/);
  assert.deepEqual(w.log, ["auth:b"]);
});

test("سقف الحذف في التشغيل الواحد", async () => {
  const w = world({ users: ["a", "b", "c"].map((u) => account(u, 800)) });
  assert.equal((await w.run({ maxDeletes: 2 })).deleted, 2);
  assert.equal(w.accounts.size, 1);
});
