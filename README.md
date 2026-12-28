# نور أرن 2.0

## 1) الحصول على APK
**الطريقة أ (بدون تثبيت شيء):**
1. أنشئ مستودعاً **خاصاً** على GitHub.
2. فك الضغط وارفع محتويات المجلد كلها (ومنها المجلد المخفي `.github`). الأسهل عبر GitHub Desktop.
3. افتح تبويب **Actions** ← **Build APK** ← انتظر انتهاء التشغيل.
4. نزّل `noor-arn-apk` من أسفل صفحة التشغيل، وفك ضغطه، وثبّت ملف APK على الهاتف.

**الطريقة ب:** افتح المجلد في Android Studio ثم Build ← Build APK(s).

إن فشل البناء، أرسل نص الخطأ.

## 2) ربط حساب Google
1. في Google Cloud Console أنشئ مشروعاً واضبط شاشة الموافقة.
2. أنشئ OAuth Client من نوع **Android**:
   - اسم الحزمة: `com.noorarn.game`
   - SHA-1: خاص بمفتاح التوقيع (يلزم مفتاح ثابت في app/debug.keystore داخل مستودع خاص)
3. أنشئ OAuth Client من نوع **Web application**، وضع معرّفه في `app/src/main/res/values/strings.xml` داخل `google_web_client_id`.

عند النشر أضف أيضاً SHA-1 الخاص بمفتاح Google Play.
الربط يعرّف الحساب فقط، ولا يزامن التقدم بين الأجهزة (يحتاج خادماً).

## 3) حزم الشراء
أنشئ في Play Console منتجات لمرة واحدة بهذه المعرّفات:
`gems_small` · `gems_medium` · `gems_large` · `starter_pack` · `golden_hero`

الأسعار تحددها أنت هناك وتظهر في اللعبة تلقائياً. اختبر بحساب "License tester" قبل النشر.
التحقق من الشراء يتم على الجهاز؛ للحماية من الغش أضف تحققاً عبر خادم.

## 4) النشر على Google Play
يلزم ملف AAB موقّع بمفتاحك الخاص (Build ← Generate Signed Bundle).
لا تستخدم مفتاح الاختبار للنشر.

## هيكل الكود
`app/src/main/assets/js`: `data.js` (الأسلحة والمهمات والمتجر)، `game.js` (القتال والمناطق)،
`render.js` (الرسم)، `ui.js` (القوائم والتحكم)، `core.js` (الحسابات والحفظ).
