/*
  اختبار firestore.rules على محاكي Firestore الحقيقي.
  التشغيل: npm run test:rules (يشغّل المحاكي ثم node --test على هذا المجلد).
*/
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require("@firebase/rules-unit-testing");
const { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp } = require("firebase/firestore");

let env;
test.before(async () => {
  env = await initializeTestEnvironment({
    projectId: "horofi-rules-test",
    firestore: { rules: fs.readFileSync(path.join(__dirname, "..", "firestore.rules"), "utf8") },
  });
});
test.after(() => env && env.cleanup());
test.beforeEach(() => env.clearFirestore());

const db = (uid) => env.authenticatedContext(uid).firestore();
const kids = (n) => Array.from({ length: n }, (_, i) => ({ id: `c${i}`, name: `طفل ${i}`, progress: [] }));
const ids = (n) => Array.from({ length: n }, (_, i) => `c${i}`);
const fields = (extra = {}) => ({ childrenData: kids(2), childrenUpdatedAt: serverTimestamp(), platform: "android", ...extra });
async function seed(uid, data) {
  await env.withSecurityRulesDisabled((ctx) => setDoc(doc(ctx.firestore(), "users", uid), data));
}

test("العميل يكتب حقوله المسموحة كما يرسلها التطبيق", async () => {
  await assertSucceeds(setDoc(doc(db("u1"), "users", "u1"), fields()));
  await assertSucceeds(updateDoc(doc(db("u1"), "users", "u1"), fields({ deletedChildIds: ["c9"], platform: "ios" })));
  await assertSucceeds(updateDoc(doc(db("u1"), "users", "u1"), fields({ platform: "web" })));
  await assertSucceeds(getDoc(doc(db("u1"), "users", "u1")));
});

test("حدود الطول: 50 طفلاً و500 معرّف محذوف مقبولة، وما فوقها مرفوض", async () => {
  await assertSucceeds(setDoc(doc(db("u1"), "users", "u1"), fields({ childrenData: kids(50), deletedChildIds: ids(500) })));
  await assertFails(updateDoc(doc(db("u1"), "users", "u1"), { childrenData: kids(51) }));
  await assertFails(updateDoc(doc(db("u1"), "users", "u1"), { deletedChildIds: ids(501) }));
  await assertFails(setDoc(doc(db("u2"), "users", "u2"), fields({ childrenData: kids(51) })));
});

test("الأنواع: childrenData قائمة، platform من القيم المعروفة، childrenUpdatedAt وقت", async () => {
  await assertFails(setDoc(doc(db("u1"), "users", "u1"), fields({ childrenData: "x".repeat(1000) })));
  await assertFails(setDoc(doc(db("u1"), "users", "u1"), fields({ platform: "x".repeat(500) })));
  await assertFails(setDoc(doc(db("u1"), "users", "u1"), fields({ childrenUpdatedAt: "اليوم" })));
  await assertFails(setDoc(doc(db("u1"), "users", "u1"), fields({ deletedChildIds: { a: 1 } })));
});

test("حقول الوصول المدفوع محمية: لا إنشاء بها ولا تعديل لها", async () => {
  await assertFails(setDoc(doc(db("u1"), "users", "u1"), fields({ subscribed: true })));
  await seed("u2", { subscribed: false, lifetime: false });
  await assertFails(updateDoc(doc(db("u2"), "users", "u2"), { subscribed: true }));
  await assertFails(updateDoc(doc(db("u2"), "users", "u2"), { lifetime: true }));
  await assertFails(updateDoc(doc(db("u2"), "users", "u2"), { trialUntil: Date.now() + 864e5 }));
  await assertSucceeds(updateDoc(doc(db("u2"), "users", "u2"), fields()));
});

test("لا وصول لمستند مستخدم آخر، ولا لغير المسجّل", async () => {
  await seed("u1", { subscribed: true });
  await assertFails(getDoc(doc(db("u2"), "users", "u1")));
  await assertFails(updateDoc(doc(db("u2"), "users", "u1"), fields()));
  await assertFails(deleteDoc(doc(db("u2"), "users", "u1")));
  await assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "users", "u1")));
  await assertSucceeds(deleteDoc(doc(db("u1"), "users", "u1")));
});

test("config: قراءة للجميع، كتابة لا أحد", async () => {
  await assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "config", "appVersion")));
  await assertFails(setDoc(doc(db("u1"), "config", "appVersion"), { android: 99 }));
});
