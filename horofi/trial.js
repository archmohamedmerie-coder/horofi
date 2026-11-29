/*
  الشهر المجاني — أندرويد فقط (قرار 22.11.2026) — منطق نقيّ يُختبَر بلا شبكة
  ────────────────────────────────────────────────────────
  - يُمنح مرة واحدة لكل بريد مؤكَّد. لا نحفظ البريد نفسه في trialClaims بل **بصمة
    HMAC-SHA256** بمفتاح سرّي (TRIAL_EMAIL_PEPPER) كي لا تُعكس بقاموس بريد، وكي
    لا يتكرر الشهر بحذف الحساب وإعادة التسجيل بنفس البريد.
  - التطبيع قبل البصمة يغلق أسهل التحايلات: الأحرف الكبيرة، و+tag في أي نطاق،
    والنقاط في Gmail (a.b@gmail.com = ab@gmail.com).
  - الوصول نفسه يقرؤه التطبيق من users/{uid}.trialUntil (أندرويد فقط)؛ لا يمسّ
    subscribed ولا mergeEntitlement، فانتهاؤه لا يقفل اشتراكاً مدفوعاً.
  - iOS يتجاهل trialUntil كلياً (Apple 3.1.1: فتح المحتوى المدفوع عبر IAP وحده).
*/
const crypto = require("crypto");

const TRIAL_DAYS = 30;
const DAY_MS = 864e5;

function normalizeEmail(email) {
  if (typeof email !== "string") return null;
  const e = email.trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (at < 1 || at === e.length - 1) return null;
  let local = e.slice(0, at);
  let domain = e.slice(at + 1);
  const plus = local.indexOf("+");
  if (plus >= 0) local = local.slice(0, plus);
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  if (!local) return null;
  return `${local}@${domain}`;
}

function emailFingerprint(email, pepper) {
  const n = normalizeEmail(email);
  if (!n || typeof pepper !== "string" || pepper.length < 16) return null;
  return crypto.createHmac("sha256", pepper).update(n).digest("hex");
}

/* الحكم قبل الكتابة. token = request.auth.token (Firebase ID token) */
function trialVerdict({ token, platform, userDoc, claimExists, now = Date.now() }) {
  if (platform !== "android") return { ok: false, reason: "platform" };
  if (!token || !token.email || token.firebase?.sign_in_provider === "anonymous") return { ok: false, reason: "no-email" };
  if (token.email_verified !== true) return { ok: false, reason: "not-verified" };
  const doc = userDoc || {};
  if (typeof doc.trialUntil === "number") return { ok: true, already: true, trialUntil: doc.trialUntil };
  if (doc.subscribed === true) return { ok: false, reason: "subscribed" };
  if (claimExists) return { ok: false, reason: "used" };
  return { ok: true, already: false, trialUntil: now + TRIAL_DAYS * DAY_MS };
}

module.exports = { TRIAL_DAYS, DAY_MS, normalizeEmail, emailFingerprint, trialVerdict };
