# دليل تجهيز ونشر تطبيق ماميز (Mammies) للجمهور ومتاجر هواوي وسامسونج + XPay

هذا الملف هو قائمة التجهيز الرسمية الجاهزة قبل الرفع للجمهور والمتاجر.

---

## 1) توحيد أكواد الباقات (SKUs) بين XPay وهواوي وسامسونج
تم توحيد مُعرّفات الباقات في السيرفر (`server/billingCore.ts`) وتطبيق الأندرويد (`StoreBillingManager.kt`):

| مُعرّف الباقة (SKU) | الباقة | السعر المخطط (ج.م / شهر) |
|---|---|---|
| `mammies_pro_1` | هاتف الأم + هاتف الابن | 99 |
| `mammies_pro_2` | هاتف الأم + هاتفين للأبناء | 150 |
| `mammies_pro_3` | هاتف الأم + 3 هواتف للأبناء | 200 |
| `mammies_extra_device` | إضافة هاتف إضافي فوق 3 | 50 |

---

## 2) ربط منصة XPay (التفعيل التلقائي للحسابات)
فور استلام مفاتيح التفعيل من XPay، تُضاف على السيرفر/Vercel **فقط** (ممنوع وضعها في كود الواجهة أو بـ `VITE_`):
- `XPAY_API_KEY`
- `XPAY_COMMUNITY_ID`
- `XPAY_WEBHOOK_SECRET`
- `XPAY_ENV` (`sandbox` للتجربة ثم `live` عند الإطلاق)
- `FIREBASE_SERVICE_ACCOUNT_JSON` (للتفعيل التلقائي الآمن لحساب المستخدم في Firestore من الخادم)

**نقاط الربط الجاهزة في السيرفر:**
- فحص الحالة: `GET /api/billing/status`
- رابط Webhook الخاص بـ XPay: `POST /api/billing/xpay-webhook` (يتحقق من توقيع HMAC-SHA256 والمبلغ والباقة تلقائياً، ويرفض أي طلب غير موقّع).

---

## 3) تجهيز نسخة Release موقّعة لمتجر هواوي وسامسونج والجمهور
متاجر **Huawei AppGallery** و**Samsung Galaxy Store** و**Google Play** ترفض ملفات `debug`. لبناء نسخة `release` موقّعة تلقائياً عبر GitHub Actions:
1. أنشئي مفتاح توقيع (مرة واحدة فقط واحتفظي به في مكان آمن):
   `keytool -genkey -v -keystore mammies-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias mammies`
2. حوّلي الملف إلى Base64 وأضيفي الأسرار الأربعة التالية في **GitHub → Settings → Secrets and variables → Actions**:
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS`
   - `KEY_PASSWORD`
3. شغّلي Workflow **`Build Mammies Unified Android APK`** من تبويب **Actions** — سيبني تلقائياً ملف **`release` موقّع** وينشره في **`Releases`**.

---

## 4) متجر هواوي (Huawei AppGallery Connect)
1. سجّلي حساب مطور فردي من مصر (الهوية + إثبات ثانوي) واضبطي البلد **مصر**.
2. أنشئي تطبيق جديد بنفس الـ Package Name: `com.mammies.kidssafety`.
3. فعّلي خدمة **In-App Purchases (IAP Kit)** وضيفي ملف `agconnect-services.json` داخل `android-child-companion/app/`.
4. عرّفي الباقات الأربعة بنفس الـ SKUs بالجدول أعلاه.
5. أرفقي الروابط الرسمية:
   - سياسة الخصوصية: `https://mammies-4iq7.vercel.app/privacy`
   - الشروط والأحكام: `https://mammies-4iq7.vercel.app/terms`
   - الاستبدال والاسترجاع: `https://mammies-4iq7.vercel.app/refund`
   - العنوان والتواصل: القاهرة، المقطم — `shariifsay@gmail.com`

---

## 5) متجر سامسونج (Samsung Galaxy Store)
1. افتحي بوابة `https://seller.samsungapps.com`.
2. قدّمي على ترقية الحساب إلى **Commercial Seller** لتفعيل الشراء من داخل التطبيق.
3. ارفعي الـ APK الموقّع (`com.mammies.kidssafety`) حتى يظهر لك تبويب **In-App Purchase**.
4. ادمجي Samsung IAP SDK (`https://developer.samsung.com/iap`) ثم فعّلي `ENABLE_SAMSUNG_IAP = true` في `build.gradle.kts`، وعرّفي نفس الـ SKUs الأربعة.

---

## 6) نشر الـ APK للجمهور الآن (قبل اكتمال مراجعة المتاجر)
- انشري رابط التحميل المباشر من **GitHub Releases**:
  `https://github.com/shariifsay-art/mammies/releases/download/latest-apk/mammies-unified-v1.1.apk`
- ضعيه داخل **لوحة تحكم المالك** في خانة رابط الـ APK المباشر ليظهر زر التحميل لكل الزوار.
- بعد توقيع نسخة الـ Release، ارفعي نفس الملف الموقّع على **Huawei AppGallery** و**Samsung Galaxy Store** و**APKPure/Uptodown** للوصول لأكبر جمهور بأمان.
