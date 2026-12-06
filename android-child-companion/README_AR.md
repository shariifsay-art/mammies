# دليل تطبيق ماميز الموحد للأندرويد (Mammies Unified APK)

هذا المجلد (`android-child-companion`) يجمع بين:
1. **وضع الأم (Mom Mode):** يفتح لوحة تحكم ماميز الكاملة (`https://mammies-4iq7.vercel.app`) مع دعم Chrome Custom Tabs لتسجيل دخول Google بسهولة.
2. **وضع الطفل (Child Mode):** يعمل في الخلفية بشكل متواصل ومستقر بعد إعادة تشغيل الهاتف:
   - تتبع GPS فوري + دوري كل 15 دقيقة + نسبة البطارية وحالة الشحن (`/children/{parentUid}_{childUid}` و `/locations/{pairingCode}`).
   - حساب وقت الشاشة الحقيقي يومياً (`UsageStatsManager`) ومقارنته بالحد اليومي (`allowedMinutes`).
   - قفل الشاشة عن بُعد (`DevicePolicyManager.lockNow()` + شاشة قفل `LockScreenActivity`).
   - حظر التطبيقات لحظياً (`AppBlockerAccessibilityService`: يوتيوب، تيك توك، روبلوكس، إنستجرام، المتصفح).
   - تنفيذ الأوامر عن بُعد عبر **FCM** وعبر **Firestore live commands** فورياً.
   - حماية الإعدادات ومنع الحذف العشوائي برمز الأم السري + **Device Admin** + **BootReceiver**.

---

## كيف يتم بناء ملف الـ APK تلقائياً مجاناً؟

عند رفع التحديثات إلى GitHub من لوحة المالك (**نشر لـ GitHub و Vercel**)، يعمل مسار GitHub Actions تلقائياً (`.github/workflows/build-android-apk.yml`) لبناء ملف **`mammies-unified-v1.1.apk`** ورفعه في قسم **Releases** على GitHub مجاناً دون الحاجة لتنصيب Android Studio على جهازك!

وبعدها تنسخين رابط ملف الـ APK المباشر من GitHub Releases وتضعينه في **لوحة تحكم المالك ← رابط ملف Android APK الموحد المباشر** ليظهر زر التحميل المباشر لجميع الأمهات من نفس رابط الموقع:
`https://mammies-4iq7.vercel.app`
