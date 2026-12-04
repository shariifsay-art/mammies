import React, { useState } from 'react';
import {
  Copy,
  Check,
  FileCode,
  Smartphone,
  Sparkles,
  Calendar,
  Users,
  Clock,
  CheckCircle2,
  Award,
  MessageSquare,
  Download,
  Image,
  Layers,
  ShieldCheck,
} from 'lucide-react';

import { Language } from '../utils/translations';

interface GooglePlayReadinessProps {
  appUrl: string;
  language?: Language;
}

export const GooglePlayReadiness: React.FC<GooglePlayReadinessProps> = ({
  appUrl,
  language = 'ar',
}) => {
  const isAr = language === 'ar';
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [completedDays, setCompletedDays] = useState<number[]>([1, 2, 3]);
  const [activeStage, setActiveStage] = useState<number>(1);
  const [iconPreviewShape, setIconPreviewShape] = useState<'squircle' | 'circle' | 'square'>('squircle');
  const [apkDownloaded, setApkDownloaded] = useState(false);

  const toggleDay = (day: number) => {
    setCompletedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const inviteMessage = `السلام عليكم! يسعدني دعوتك للمشاركة في اختبار النسخة الأولى من تطبيق "mamiz" لرعاية الأم والطفل وحماية الأبناء عبر نظام GPS المباشر.
رابط تثبيت التطبيق وتجربته: ${appUrl || window.location.href}
برجاء فتح الرابط وتثبيت التطبيق على هاتفك وتركه لمدة 14 يوماً مع تجربته. رأيك وملاحظاتك ستساعدنا جداً في إطلاق التطبيق رسمياً على متجر Google Play! شكراً جزيلاً لدعمك.`;

  const handleCopy = (text: string, sectionKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionKey);
    setTimeout(() => setCopiedSection(null), 2500);
  };

  const assetLinksJson = JSON.stringify(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'com.mamiz.kidssafety',
          sha256_cert_fingerprints: [
            '14:6D:E9:7F:0F:7B:08:92:47:82:1A:78:A6:6E:1D:91:EF:7E:6F:09:A6:21:49:57:3B:56:55:F3:33:4F:2E:11',
          ],
        },
      },
    ],
    null,
    2
  );

  const playStoreDescription = `mamiz - التطبيق الأول لربط هاتف الطفل بهاتف الأم وحماية الأسرة

الميزات الرئيسية:
- ربط فوري ومشفر بين هاتف الأم وهاتف الطفل بكود سريع.
- متابعة الموقع المباشر للطفل عبر نظام GPS مع تنبيهات المناطق الآمنة (المنزل، المدرسة، النادي).
- زر استغاثة طوارئ SOS فوري يُطلق إنذاراً بصوت عالي على هاتف الأم متضمناً الإحداثيات الدقيقة.
- التحكم في وقت الشاشة وإمكانية قفل الهاتف عن بُعد لوقت المذاكرة والنوم.
- مراقبة مستوى شحن بطارية هاتف الطفل وتنبيهات انخفاض الطاقة.
- مفكرة رعاية الرضيع وجدول التطعيمات الإلزامية ودليل تغذية الطفل.

فئة التطبيق: الأمومة والطفولة / رعاية الأسرة
الناشر: mamiz Safety Labs`;

  return (
    <section
      id="google-play-readiness"
      className="py-14 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto border-b border-stone-200 dark:border-[#2E2A27]"
    >
      <div className="space-y-2 max-w-2xl mb-8">
        <div className="text-xs font-bold tracking-wide text-teal-700 dark:text-teal-400">
          {isAr
            ? 'تجهيزات النشر الرسمي · Google Play Console'
            : 'Official Release & Store Setup · Google Play Console'}
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-stone-900 dark:text-stone-50">
          {isAr
            ? 'التثبيت وملف APK ومتجر Google Play'
            : 'Install, Direct APK & Google Play Store'}
        </h2>
        <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
          {isAr
            ? 'حمّلي حزمة APK للأندرويد مباشرة، مع بيانات رفع التطبيق على متجر جوجل بلاي، وخطة اختبار الـ 20 مجرّباً لمدة 14 يوماً، وحزمة الأيقونات الرسمية.'
            : 'Download the direct Android APK package, view Google Play Console specs, track the 14-day closed testing plan, and download official store icons.'}
        </p>
      </div>

      {/* Direct APK Download Banner */}
      <div className="p-5 sm:p-6 mb-8 rounded-3xl bg-gradient-to-br from-[#1D4ED8]/10 via-white to-teal-50/60 dark:from-[#1D4ED8]/20 dark:via-[#1B1917] dark:to-teal-950/20 border-2 border-[#1D4ED8]/30 dark:border-[#60A5FA]/30 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-md">
            <Smartphone className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{isAr ? 'حزمة أندرويد المباشرة · إصدار v1.0' : 'Direct Android Package · v1.0'}</span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-50">
              {isAr ? 'تنزيل ملف تطبيق mamiz للأندرويد (APK)' : 'Download mamiz Android App (APK)'}
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed max-w-xl">
              {isAr
                ? 'اضغطي على زر التحميل لتنزيل ملف Mammies-Kids-Safe-v1.0.apk مباشرة إلى جهازك بصيغة Android Package المعتمدة.'
                : 'Click the button to download Mammies-Kids-Safe-v1.0.apk directly to your device as a standard Android package.'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto shrink-0">
          <a
            href="/Mammies-Kids-Safe-v1.0.apk"
            download="Mammies-Kids-Safe-v1.0.apk"
            onClick={() => {
              setApkDownloaded(true);
              setTimeout(() => setApkDownloaded(false), 4000);
            }}
            className="min-h-[48px] px-6 py-3 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white font-black text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2.5 whitespace-nowrap cursor-pointer"
          >
            {apkDownloaded ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>{isAr ? 'بدأ تنزيل ملف APK...' : 'APK Download Started...'}</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'تنزيل ملف APK الآن' : 'Download APK Now'}</span>
              </>
            )}
          </a>
        </div>
      </div>

      {/* Official Google Play Icon Kit (512x512, 192x192, SVG) */}
      <div className="p-6 mb-8 rounded-3xl bg-gradient-to-br from-white via-blue-50/25 to-teal-50/20 dark:from-[#1B1917] dark:via-[#171C26] dark:to-[#172021] border border-stone-200 dark:border-[#2E2A27] shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100/70 dark:bg-blue-950/40 text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>أيقونة ماميز الرسمية المعتمدة لمتجر Google Play (معايير 2026)</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-stone-900 dark:text-stone-50">
              حزمة الأيقونات عالية الدقة (PNG 512×512 & 192×192 & SVG)
            </h3>
            <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed max-w-2xl">
              تم تصميم الشعار الرسمي لتطبيق «ماميز» ليمثل احتضان ورعاية الأم للطفل مع درع الأمان القلبي باللون الأزرق الملكي الياقوتي الفاخر (Royal Sapphire Blue)، بدقة فائقة وبما يطابق حرفياً كافة مواصفات Google Play Store الرسمية.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-stone-100 dark:bg-stone-800/80 border border-stone-200 dark:border-stone-700/60 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setIconPreviewShape('squircle')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                iconPreviewShape === 'squircle'
                  ? 'bg-white dark:bg-[#12100F] text-[#1D4ED8] shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
              }`}
            >
              Google Play (Squircle)
            </button>
            <button
              type="button"
              onClick={() => setIconPreviewShape('circle')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                iconPreviewShape === 'circle'
                  ? 'bg-white dark:bg-[#12100F] text-[#1D4ED8] shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
              }`}
            >
              Android (Circle)
            </button>
            <button
              type="button"
              onClick={() => setIconPreviewShape('square')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                iconPreviewShape === 'square'
                  ? 'bg-white dark:bg-[#12100F] text-[#1D4ED8] shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900'
              }`}
            >
              Maskable Full
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Visual Icon Preview */}
          <div className="md:col-span-5 flex flex-col items-center justify-center p-6 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27]">
            <div className="relative group">
              <div
                className={`w-36 h-36 sm:w-44 sm:h-44 transition-all duration-300 shadow-xl overflow-hidden flex items-center justify-center bg-gradient-to-br from-[#0B192C] via-[#1E3A8A] to-[#1D4ED8] ${
                  iconPreviewShape === 'squircle'
                    ? 'rounded-[34px] ring-4 ring-[#1D4ED8]/20'
                    : iconPreviewShape === 'circle'
                    ? 'rounded-full ring-4 ring-[#0D9488]/30'
                    : 'rounded-none ring-2 ring-stone-300 dark:ring-stone-700'
                }`}
              >
                <img
                  src={iconPreviewShape === 'square' ? '/pwa-maskable-512x512.png' : '/google-play-icon-512.png'}
                  alt="أيقونة ماميز الرسمية"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-stone-900/90 text-white font-mono text-[10px] font-bold shadow-xs whitespace-nowrap">
                512 × 512 px (Google Play)
              </div>
            </div>

            <p className="mt-5 text-[11px] text-stone-500 dark:text-stone-400 text-center">
              معاينة الأيقونة الحقيقية كما ستظهر للمستخدمين على شاشات أندرويد ومتجر جوجل بلاي
            </p>
          </div>

          {/* Icon Technical Specs & Direct Downloads */}
          <div className="md:col-span-7 space-y-4">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                <span className="text-stone-500 dark:text-stone-400 block text-[11px]">الأبعاد الرسمية:</span>
                <span className="font-mono font-bold text-stone-900 dark:text-stone-100">512 × 512 px & 192 × 192 px</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                <span className="text-stone-500 dark:text-stone-400 block text-[11px]">التنسيقات المعتمدة:</span>
                <span className="font-bold text-teal-700 dark:text-teal-400">PNG 32-bit & SVG Vector</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                <span className="text-stone-500 dark:text-stone-400 block text-[11px]">منطقة الأمان (Safe Zone):</span>
                <span className="font-bold text-stone-900 dark:text-stone-100">15% Margin (بدون قص)</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                <span className="text-stone-500 dark:text-stone-400 block text-[11px]">توافق الأجهزة:</span>
                <span className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">Google Play & Android 14+</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>تحميل ملفات الأيقونة مباشرة بجودة فائقة:</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <a
                  href="/google-play-icon-512.png"
                  download="mammies-playstore-512x512.png"
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF8F5] hover:bg-stone-200 dark:bg-[#12100F] dark:hover:bg-stone-800 border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Image className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>أيقونة متجر Google Play</span>
                  </span>
                  <span className="font-mono text-[10px] text-stone-500">PNG 512×512</span>
                </a>

                <a
                  href="/pwa-192x192.png"
                  download="mammies-launcher-192x192.png"
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF8F5] hover:bg-stone-200 dark:bg-[#12100F] dark:hover:bg-stone-800 border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-teal-600" />
                    <span>أيقونة المشغل (Launcher)</span>
                  </span>
                  <span className="font-mono text-[10px] text-stone-500">PNG 192×192</span>
                </a>

                <a
                  href="/icon.svg"
                  download="mammies-master-icon.svg"
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF8F5] hover:bg-stone-200 dark:bg-[#12100F] dark:hover:bg-stone-800 border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <FileCode className="w-3.5 h-3.5 text-amber-600" />
                    <span>ملف المتجه الأصلي Master</span>
                  </span>
                  <span className="font-mono text-[10px] text-stone-500">SVG فائق الدقة</span>
                </a>

                <a
                  href="/pwa-maskable-512x512.png"
                  download="mammies-maskable-512x512.png"
                  className="min-h-[40px] px-3 rounded-xl bg-[#FAF8F5] hover:bg-stone-200 dark:bg-[#12100F] dark:hover:bg-stone-800 border border-stone-200 dark:border-[#2E2A27] text-stone-800 dark:text-stone-200 font-bold text-xs transition flex items-center justify-between"
                >
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-purple-600" />
                    <span>أيقونة Adaptive متكيفة</span>
                  </span>
                  <span className="font-mono text-[10px] text-stone-500">Maskable 512</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
            <Smartphone className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>مواصفات الحزمة لـ Google Play Console</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex justify-between gap-2">
              <span className="text-stone-500 dark:text-stone-400">اسم الحزمة (Package ID):</span>
              <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-mono font-bold" dir="ltr">com.mammies.kidssafety</span>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex justify-between gap-2">
              <span className="text-stone-500 dark:text-stone-400">فئة التطبيق:</span>
              <span className="text-stone-900 dark:text-stone-100 font-bold">Parenting / رعاية الأسرة</span>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex justify-between gap-2">
              <span className="text-stone-500 dark:text-stone-400">إصدار أندرويد المستهدف:</span>
              <span className="text-teal-700 dark:text-teal-400 font-mono font-bold">Target SDK 34 (Android 14+)</span>
            </div>

            <div className="p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex justify-between gap-2">
              <span className="text-stone-500 dark:text-stone-400">التصنيف العمري:</span>
              <span className="text-stone-900 dark:text-stone-100 font-bold">Everyone (مناسب للجميع)</span>
            </div>
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
              <FileCode className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>ملف التحقق TWA (Asset Links JSON)</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(assetLinksJson, 'assetlinks')}
              className="min-h-[34px] px-3 bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-stone-700 dark:text-stone-200 text-xs font-bold rounded-lg transition flex items-center gap-1 cursor-pointer"
            >
              {copiedSection === 'assetlinks' ? <Check className="w-3.5 h-3.5 text-teal-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>نسخ الكود</span>
            </button>
          </div>

          <pre className="p-3 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-[10px] text-stone-700 dark:text-stone-300 font-mono overflow-x-auto text-left max-h-40" dir="ltr">
            {assetLinksJson}
          </pre>
        </div>

        <div className="md:col-span-2 p-5 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-stone-900 dark:text-stone-100">
              <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>نص وصف التطبيق المقترح لمتجر جوجل بلاي</span>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(playStoreDescription, 'desc')}
              className="min-h-[36px] px-3.5 bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 text-xs font-bold rounded-xl transition flex items-center gap-1.5 cursor-pointer"
            >
              {copiedSection === 'desc' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>نسخ الوصف</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs text-stone-700 dark:text-stone-300 whitespace-pre-line leading-relaxed">
            {playStoreDescription}
          </div>
        </div>
      </div>

      {/* 14-DAY TESTER TRACKER */}
      <div className="mt-8 p-6 sm:p-8 rounded-3xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-stone-200 dark:border-[#2E2A27] pb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-50">
                دليل اختبار الـ 20 شخصاً لمدة 14 يوماً (Closed Testing)
              </h3>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                شرح خطوة بخطوة لإدارة الاختبار في Google Play Console مع متابعة الأيام الـ 14
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs text-stone-500 dark:text-stone-400">الجاهزية:</span>
            <span className="text-sm font-mono font-black tabular-nums text-teal-700 dark:text-teal-400">
              {Math.round((completedDays.length / 14) * 100)}%
            </span>
          </div>
        </div>

        {/* 4 Stages */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="text-sm font-bold text-stone-900 dark:text-stone-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#1D4ED8]" />
              <span>مراحل التجربة على مدار 14 يوماً</span>
            </div>

            <div className="inline-flex gap-1 p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-[11px] font-bold">
              {[
                { stage: 1, label: 'أيام 1-3' },
                { stage: 2, label: 'أيام 4-7' },
                { stage: 3, label: 'أيام 8-10' },
                { stage: 4, label: 'أيام 11-14' },
              ].map((s) => (
                <button
                  key={s.stage}
                  type="button"
                  onClick={() => setActiveStage(s.stage)}
                  className={`min-h-[34px] px-3 rounded-lg transition cursor-pointer ${
                    activeStage === s.stage
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs space-y-2">
            {activeStage === 1 && (
              <>
                <div className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">المرحلة الأولى (الأيام 1 - 3): التثبيت والربط الأولي</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  التأكد من تثبيت التطبيق على هواتف الأمهات، تجربة كود الربط MOM-XXXX أو QR، وفحص مؤشر بطارية هاتف الطفل.
                </p>
              </>
            )}
            {activeStage === 2 && (
              <>
                <div className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">المرحلة الثانية (الأيام 4 - 7): اختبار الأمان وزر SOS</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  متابعة خريطة GPS، اختبار زر الطوارئ SOS ونغمة التنبيه، وفحص تنبيهات المناطق الآمنة للمنزل والمدرسة.
                </p>
              </>
            )}
            {activeStage === 3 && (
              <>
                <div className="font-bold text-teal-700 dark:text-teal-400">المرحلة الثالثة (الأيام 8 - 10): يوميات الرضيع والمصحف</div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  تسجيل وجبات الرضاعة والتطعيمات، استخدام حاسبة الحمل، وتشغيل التلاوات التعليمية في المصحف المعلم.
                </p>
              </>
            )}
            {activeStage === 4 && (
              <>
                <div className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <Award className="w-4 h-4" />
                  <span>المرحلة الرابعة (الأيام 11 - 14): قفل الشاشة والاعتماد النهائي</span>
                </div>
                <p className="text-stone-600 dark:text-stone-300 leading-relaxed">
                  فحص وضع عدم الاتصال (Offline) ثم الضغط على Apply for Production في اليوم الـ 14 داخل Google Play Console.
                </p>
              </>
            )}
          </div>
        </div>

        {/* 14-Day Grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-900 dark:text-stone-100 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <span>متابعة الأيام الـ 14 تفاعلياً:</span>
            </span>
            <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-mono font-bold tabular-nums">
              {completedDays.length} / 14 يوماً
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: 14 }, (_, i) => i + 1).map((day) => {
              const isDone = completedDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`min-h-[48px] py-2 px-1 rounded-xl text-xs font-bold font-mono tabular-nums transition flex flex-col items-center justify-center gap-0.5 cursor-pointer border ${
                    isDone
                      ? 'bg-teal-50 dark:bg-teal-950/30 border-teal-500 text-teal-800 dark:text-teal-300'
                      : 'bg-[#FAF8F5] dark:bg-[#12100F] border-stone-200 dark:border-[#2E2A27] text-stone-500 dark:text-stone-400 hover:border-stone-400'
                  }`}
                >
                  <span className="text-[10px]">يوم {day}</span>
                  {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : <span className="text-[10px]">—</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* WhatsApp Invite Box */}
        <div className="p-4 rounded-2xl bg-teal-50/60 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="space-y-1 text-right">
            <div className="font-bold text-teal-900 dark:text-teal-200 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4" />
              <span>رسالة واتساب جاهزة لدعوة المجرّبين</span>
            </div>
            <p className="text-stone-600 dark:text-stone-300 text-[11px]">
              انسخي هذه الرسالة وأرسليها لبدء احتساب فترة الـ 14 يوماً.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleCopy(inviteMessage, 'invite')}
            className="min-h-[42px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs transition flex items-center gap-2 shrink-0 cursor-pointer"
          >
            {copiedSection === 'invite' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedSection === 'invite' ? 'تم النسخ' : 'نسخ رسالة الدعوة'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
