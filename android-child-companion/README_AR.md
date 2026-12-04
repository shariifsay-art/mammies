# دليل تشغيل تطبيق الطفل المصاحب للأندرويد (Mammies Kids Safety)

هذا المجلد يحتوي على الكود البرمجي الكامل لتطبيق **هاتف الطفل (Native Android Kotlin)** المتوافق 100% مع قاعدة بيانات **Firebase Firestore** ونظام الأوامر عن بُعد (**FCM**) في تطبيق ماميز.

---

## هل الأدوات المطلوبة مجانية؟
**نعم، 100% مجانية:**
1. **Android Studio (البرنامج الرسمي من Google):** مجاني تماماً للتحميل والاستخدام على Windows أو Mac أو Linux.
2. **Firebase (Auth + Firestore + Cloud Messaging):** مجاني على باقة **Spark المجانية** (وإرسال إشعارات الأوامر عبر FCM مجاني بالكامل بلا حد أقصى).
3. **بناء ملف APK للتجربة على هواتفك:** مجاني تماماً ولا يحتاج أي اشتراك.
4. *(الرسوم الوحيدة الاختيارية في النهاية فقط إذا قررت النشر العام على متجر Google Play: 25 دولاراً تدفعها لمرة واحدة في العمر لفتح حساب مطور Google Play).*

---

## خطوات التشغيل وبناء ملف APK في 5 دقائق:

### الخطوة 1: تنزيل Android Studio (مجاناً)
- حمّل وثبّت **Android Studio** من الموقع الرسمي: `https://developer.android.com/studio`

### الخطوة 2: تنزيل ملف `google-services.json` من مشروعك في Firebase
1. افتح لوحة **Firebase Console** واختر مشروعك: `fluent-kite-mv0ns`.
2. اضغط علامة الترس (Project Settings) → **Your apps** → اختر **Add app** → **Android**.
3. اكتب **Android package name** مطابقاً تماماً لهذا الكود:
   `com.mammies.kidssafety`
4. حمّل ملف **`google-services.json`** وضعه مباشرة داخل المجلد:
   `android-child-companion/app/google-services.json`
5. *(مهم جداً لتسجيل دخول Google)*: من Android Studio شغّل Gradle task `signingReport` لنسخ بصمة **SHA-1** وإضافتها في **Firebase Console → Project Settings → SHA certificate fingerprints**.

### الخطوة 3: فتح المشروع وبناء APK
1. افتح برنامج **Android Studio** ← اختر **Open** ← حدّد مجلد **`android-child-companion`**.
2. انتظر دقيقة حتى ينتهي Gradle Sync.
3. من القائمة العلوية اختر:
   **Build → Build Bundle(s) / APK(s) → Build APK(s)**
4. سيظهر إشعار بالأسفل فيه رابط **locate** يفتح لك ملف `app-debug.apk` الجاهز للتثبيت مباشرة على هاتف الطفل!

---

## الصلاحيات التي يمنحها التطبيق لهاتف الطفل أثناء الإعداد الأول:
1. **صلاحية مسؤول الجهاز (Device Admin):** لقفل الشاشة بالكامل فور ضغط الأم على "قفل الشاشة".
2. **خدمة إمكانية الوصول (Accessibility Service):** لاكتشاف فتح التطبيقات المحظورة (مثل يوتيوب، تيك توك، روبلوكس، إنستجرام) وإغلاقها فوراً.
3. **الموقع في الخلفية (Background Location) + الإشعارات:** لتحديث موقع GPS ونسبة البطارية واستقبال أوامر ماما في الخلفية 24 ساعة مع إظهار إشعار دائم واضح يحترم سياسات Google Play.
