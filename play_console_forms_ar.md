# مسودة إجابات نماذج Play Console — صحّح حروفك

## 1. تصنيف المحتوى (Content Rating Questionnaire)

- **الفئة**: تطبيق تعليمي (Education / Reference, Utility & Productivity حسب القائمة المتاحة — اختر "Education")
- العنف: لا يوجد
- المحتوى الجنسي: لا يوجد
- اللغة البذيئة: لا يوجد
- المخدرات/الكحول/التبغ: لا يوجد
- القمار: لا يوجد
- التواصل مع مستخدمين آخرين (Chat/UGC): لا يوجد — لا توجد ميزة تواصل بين المستخدمين
- مشاركة الموقع الجغرافي: لا
- عمليات شراء داخل التطبيق: **نعم** (اشتراك شهري أو سنوي وشراء دائم عبر Google Play)

النتيجة المتوقعة: تصنيف عمري منخفض جداً (3+ أو ALL حسب النظام المحلي).

## 2. الجمهور المستهدف وسياسة الأطفال (Target Audience & Content / Families Policy)

- **الفئة العمرية المستهدفة**: التطبيق **موجّه بشكل أساسي للأطفال** لكن **يُدار بالكامل من قبل ولي الأمر** (إنشاء الحساب، الدفع، الإعدادات كلها بيد البالغ).
- عند سؤال Google "هل هذا تطبيق موجّه للأطفال بشكل أساسي (Primarily child-directed)؟" — الإجابة الصادقة هنا **نعم**، لأن الفئة المستهدفة الفعلية (المستخدم النهائي) هم الأطفال دون سن 13، حتى لو كان الحساب يُدار من الوالدين.
- هذا يُفعّل تلقائياً متطلبات **Google Play Families Policy**، وأهمها:
  - يجب أن تكون كل الإعلانات (إن وُجدت) مصنّفة للأطفال — **لا ينطبق، لا توجد إعلانات في التطبيق حالياً**.
  - لا يجوز جمع بيانات تعريف شخصية من الطفل نفسه دون رضا الوالدين الموثّق (COPPA) — **يحتاج انتباهاً**: حساب البريد لولي الأمر، لكن الدخول كضيف وكتابة اسم الطفل متاحان بلا بوابة، والتقدّم يُجمع من لعب الطفل.
  - يجب تفعيل "Data Safety" بدقة (القسم التالي).

## 3. نموذج أمان البيانات (Data Safety Form)

حُدّث 25.12.2026 بناءً على الكود الفعلي و`privacy.html`. الخدمات: Firebase Auth وFirestore وFunctions وCrashlytics، وGoogle Play للدفع. لا Stripe ولا ElevenLabs.
**الجدول للإصدار القادم (بلا `firebase-analytics`).** ما دام الإصدار 23 (2.5) متاحاً في أي مسار، فالنموذج يجب أن يغطيه أيضاً: Approximate location = نعم، وDevice or other IDs يشمل معرّف الإعلانات.
مطابقة ما تجمعه Firebase مع أسماء Google أدناه استنتاج من توثيق الجهتين، لا جدول رسمي.

| النوع في النموذج | تُجمع؟ | إلزامية؟ | الغرض | المصدر |
|---|---|---|---|---|
| Personal info → Name | نعم | اختيارية (يمكن التخطّي) | App functionality, Personalization | اسم الطفل الأول أو لقب؛ للمسجّلين بالبريد فقط بعد الإصدار 23 (الضيف على جهازه) |
| Personal info → Email address | نعم | اختيارية (يوجد دخول كضيف) | Account management, App functionality | حساب ولي الأمر |
| Personal info → User IDs | نعم | إلزامية | Account management, App functionality | رقم الحساب (uid)، وللضيف أيضاً |
| Personal info → Other info | نعم | اختيارية | Personalization | جنس الطفل وبلده |
| Financial info → Purchase history | نعم | اختيارية | App functionality | معرّف الشراء ونوعه |
| Financial info → User payment info | لا | — | — | يعالجها Google Play وحده |
| Location → Approximate location | لا | — | — | كانت Analytics تستنتجه حتى الإصدار 23 |
| App activity → App interactions | نعم | إلزامية | App functionality | التقدّم ووقت آخر لعب، للمسجّلين بالبريد؛ سجلّ التمارين يبقى على الجهاز |
| App info and performance → Crash logs | نعم | إلزامية | Analytics (الأعطال والأداء) | Crashlytics |
| App info and performance → Diagnostics | نعم | إلزامية | Analytics | معلومات الجهاز مع تقرير العطل |
| Device or other IDs | نعم | إلزامية | Analytics | معرّفات التثبيت العشوائية في Firebase (Crashlytics) |

- **Shared؟** لا لكل الأنواع: Google Firebase مزوّد خدمة يعالج البيانات نيابة عنّا، وGoogle لا تعدّ ذلك مشاركة.
- **Encrypted in transit؟** نعم (HTTPS).
- **هل يمكن طلب الحذف؟** نعم، من «حسابي» ← «حذف الحساب نهائياً» أو بالبريد. وتُحذف الحسابات المهجورة تلقائياً بعد 24 شهراً، إلا من اشترى. يبقى سجلّ الشراء وبصمة بريد الشهر المجاني (انظر البند 7 في سياسة الخصوصية).
- **نموذج Advertising ID (App content)**: الجواب «لا» يصحّ فقط بعد نشر إصدار بلا صلاحية `AD_ID`؛ الإصدار 23 يطلبها.

## 4. رابط سياسة الخصوصية (يُطلب في أكثر من مكان)

```
https://archmohamedmerie-coder.github.io/horofi/privacy.html
```
