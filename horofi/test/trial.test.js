const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeEmail, emailFingerprint, trialVerdict, TRIAL_DAYS, DAY_MS } = require("../trial");

const P = "pepper-0123456789abcdef";
const tok = (x = {}) => ({ email: "a@b.com", email_verified: true, firebase: { sign_in_provider: "password" }, ...x });

test("التطبيع: الأحرف ونقاط Gmail و+tag", () => {
  assert.equal(normalizeEmail(" A.B+x@GMail.com "), "ab@gmail.com");
  assert.equal(normalizeEmail("a.b@googlemail.com"), "ab@gmail.com");
  assert.equal(normalizeEmail("a.b+promo@outlook.com"), "a.b@outlook.com");
  assert.equal(normalizeEmail("bad"), null);
  assert.equal(normalizeEmail("+x@y.com"), null);
});

test("البصمة ثابتة للبريد المكافئ ولا تحوي البريد، وتتطلب مفتاحاً", () => {
  const a = emailFingerprint("A.B@gmail.com", P);
  assert.equal(a, emailFingerprint("ab+1@gmail.com", P));
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, emailFingerprint("ab@gmail.com", P + "x"));
  assert.equal(emailFingerprint("ab@gmail.com", "short"), null);
});

test("الحكم", () => {
  const now = 1e12;
  assert.equal(trialVerdict({ token: tok(), platform: "ios", now }).reason, "platform");
  assert.equal(trialVerdict({ token: tok({ email_verified: false }), platform: "android", now }).reason, "not-verified");
  assert.equal(trialVerdict({ token: tok({ firebase: { sign_in_provider: "anonymous" } }), platform: "android", now }).reason, "no-email");
  assert.equal(trialVerdict({ token: tok(), platform: "android", claimExists: true, now }).reason, "used");
  assert.equal(trialVerdict({ token: tok(), platform: "android", userDoc: { subscribed: true }, now }).reason, "subscribed");
  const ok = trialVerdict({ token: tok(), platform: "android", now });
  assert.deepEqual(ok, { ok: true, already: false, trialUntil: now + TRIAL_DAYS * DAY_MS });
  // إعادة الطلب من نفس الحساب: يعاد التاريخ نفسه ولا يُستهلك شيء
  assert.deepEqual(trialVerdict({ token: tok(), platform: "android", userDoc: { trialUntil: 5 }, claimExists: true, now }),
    { ok: true, already: true, trialUntil: 5 });
});
