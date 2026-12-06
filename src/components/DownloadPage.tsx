import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Download,
  Smartphone,
  QrCode,
  Share2,
  Copy,
  Check,
  CheckCircle2,
  Home,
  ArrowRight,
} from 'lucide-react';
import { DeviceInfo } from '../utils/pwa-utils';
import { Language, Theme } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';

interface DownloadPageProps {
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  appUrl: string;
  language: Language;
  theme: Theme;
  onInstall?: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
  onOpenInstallModal: () => void;
  onBackToApp: () => void;
}

export const DownloadPage: React.FC<DownloadPageProps> = ({
  deviceInfo,
  isInstallable,
  isInstalled,
  appUrl,
  language = 'ar',
  theme = 'light',
  onInstall,
  onOpenInstallModal,
  onBackToApp,
}) => {
  const { appConfig } = useFirebase();
  const isAr = language === 'ar';
  const validApkUrl = /^https:\/\/.+/i.test((appConfig.androidApkUrl || '').trim())
    ? appConfig.androidApkUrl.trim()
    : '';

  const [copied, setCopied] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<'android' | 'ios' | 'desktop'>(
    deviceInfo.platform === 'ios' ? 'ios' : deviceInfo.platform === 'android' ? 'android' : 'desktop'
  );

  const finalUrl = appUrl || (typeof window !== 'undefined' ? window.location.href : '');

  const handleCopyLink = () => {
    navigator.clipboard.writeText(finalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const whatsappShareText = isAr
    ? `تطبيق ماميز (Mammies) الشامل لرعاية الأم والطفل وحل مشكلات العناد ومصحف المعلم:\n${finalUrl}`
    : `Mammies App for Child Care, Parenting & Quran:\n${finalUrl}`;

  const handleInstallClick = async () => {
    if (isInstallable && onInstall) {
      try {
        const res = await onInstall();
        if (res === 'accepted') return;
      } catch {}
    }
    onOpenInstallModal();
  };

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8 bg-[#FAF8F5] dark:bg-[#12100F] text-stone-900 dark:text-stone-100 transition-colors duration-200">
      <div className="max-w-5xl mx-auto space-y-10">
        {/* Top Breadcrumb Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-stone-200 dark:border-[#2E2A27]">
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-[#1D4ED8] text-stone-800 dark:text-stone-200"
          >
            <Home className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>{isAr ? 'العودة للتطبيق الكامل' : 'Back to Full App'}</span>
          </button>

          <div className="text-xs font-bold text-stone-500 dark:text-stone-400">
            {isAr ? 'مركز التحميل الرسمي · إصدار 1.0' : 'Official Download Center · v1.0'}
          </div>
        </div>

        {/* Page Editorial Header */}
        <div className="space-y-3 max-w-2xl">
          <div className="text-xs font-bold tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
            {deviceInfo.platform === 'ios'
              ? 'آيفون / iOS'
              : deviceInfo.platform === 'android'
              ? 'أندرويد / Android'
              : isAr
              ? 'كمبيوتر وهاتف'
              : 'Desktop & Mobile'}{' '}
            · {isAr ? 'آمن ومشفر' : '100% Secure'} ·{' '}
            {isAr ? 'حجم خفيف (~1MB)' : 'Lightweight (~1MB)'}
          </div>

          <h1 className="text-3xl sm:text-4xl font-black tracking-tight [text-wrap:balance]">
            {isAr ? 'تثبيت تطبيق ماميز (Mammies)' : 'Install Mammies App'}
          </h1>

          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
            {isAr
              ? 'ثبّتي تطبيق ماميز (Mammies) على هاتف الأم مباشرة من المتصفح (PWA) بنقرة واحدة، مع إرشادات تربوية يومية تعمل بسرعة وخفة.'
              : 'Install Mammies directly on Mom’s phone from the browser (PWA) in one tap for fast daily parenting care.'}
          </p>
        </div>

        {/* Primary Download Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Card 1: Instant PWA Install */}
          <div className="p-6 sm:p-7 rounded-3xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA]">01</span>
                <span className="text-teal-700 dark:text-teal-400">
                  {isAr ? 'الطريقة الموصى بها لجميع الهواتف' : 'Recommended for All Devices'}
                </span>
              </div>

              <div>
                <h2 className="text-xl font-black text-stone-900 dark:text-stone-50">
                  {isAr ? 'التثبيت الفوري من المتصفح (PWA)' : 'Instant Browser Install (PWA)'}
                </h2>
                <p className="text-xs sm:text-sm mt-1.5 leading-relaxed text-stone-600 dark:text-stone-400">
                  {isAr
                    ? 'يضيف أيقونة التطبيق مباشرة إلى شاشة هاتفك الرئيسية بنقرة واحدة بدون متجر، ويعمل بملء الشاشة مع دعم كامل للأوفلاين.'
                    : 'Adds the app icon directly to your home screen in one tap with full-screen offline access.'}
                </p>
              </div>

              <ul className="text-xs space-y-2 text-stone-700 dark:text-stone-300 pt-1">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{isAr ? 'يعمل على أندرويد وآيفون والكمبيوتر' : 'Works on Android, iPhone & PC'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{isAr ? 'يفتح فوراً بدون استهلاك سعة التخزين' : 'Opens instantly without consuming storage'}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>{isAr ? 'تحديث تلقائي لأحدث نسخة' : 'Always updates automatically'}</span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {isInstalled
                  ? isAr
                    ? 'فتح التطبيق المثبت على جهازك'
                    : 'Open Installed App'
                  : isAr
                  ? 'تثبيت التطبيق على الموبايل الآن'
                  : 'Install App on Mobile Now'}
              </span>
            </button>
          </div>

          {/* Card 2: Mom PWA vs Child Android Companion Clarity */}
          <div className="p-6 sm:p-7 rounded-3xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="font-mono text-teal-700 dark:text-teal-400">02</span>
                <span className="text-stone-500 dark:text-stone-400">
                  {isAr ? 'توضيح وضع الأم والطفل' : 'Mom vs Child Device Setup'}
                </span>
              </div>

              <div>
                <h2 className="text-xl font-black text-stone-900 dark:text-stone-50">
                  {isAr ? 'هاتف الأم (PWA) وهاتف الطفل (تطبيق أندرويد منفصل)' : 'Mom Phone (PWA) & Child Phone (Android App)'}
                </h2>
                <p className="text-xs sm:text-sm mt-1.5 leading-relaxed text-stone-600 dark:text-stone-400">
                  {isAr
                    ? 'هاتف الأم يستخدم هذا الرابط المباشر (PWA) للوصول للاستشارات، خطط التربية، يوميات الرضيع، وإدارة العائلة، بينما يتطلب هاتف الطفل تطبيق أندرويد منفصلاً للتحكم المستمر.'
                    : 'Mom’s phone uses this web app (PWA), while the child’s phone requires a dedicated Android companion app for background parental controls.'}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-800/40 text-blue-950 dark:text-blue-200 text-[11px] leading-relaxed">
                <strong>{isAr ? 'لفتح أفضل تجربة تثبيت:' : 'For best installation:'}</strong>{' '}
                {isAr
                  ? 'افتحي الرابط في متصفح Chrome على أندرويد أو Safari على آيفون، ثم اختاري «إضافة إلى الشاشة الرئيسية».'
                  : 'Open the link in Chrome on Android or Safari on iPhone, then tap “Add to Home Screen”.'}
              </div>
            </div>

            <div className="space-y-2.5">
              {validApkUrl && (
                <a
                  href={validApkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm transition flex items-center justify-center gap-2 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>{isAr ? 'تحميل تطبيق الأندرويد الموحد (وضع الأم + الطفل APK)' : 'Download Unified Android APK (Mom + Child)'}</span>
                </a>
              )}
              <button
                type="button"
                onClick={onOpenInstallModal}
                className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
                <span>{isAr ? 'عرض خطوات التثبيت على هاتفكِ' : 'View Install Steps for Your Device'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* QR Code & Share Card */}
        <div className="p-6 sm:p-8 rounded-3xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] flex flex-col md:flex-row items-center gap-8 justify-between">
          <div className="space-y-4 flex-1 text-center md:text-right">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
              <QrCode className="w-4 h-4" />
              <span>{isAr ? 'مسح سريع بكاميرا الهاتف' : 'Quick Camera Scan'}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black">
              {isAr ? 'افتحي التطبيق على موبايلك في ثانية' : 'Open on Your Phone Instantly'}
            </h2>

            <p className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-400">
              {isAr
                ? 'وجّهي كاميرا هاتفك نحو الرمز الجانبي لفتح صفحة التحميل مباشرة على المتصفح، أو انسخي الرابط وأرسليه عبر واتساب.'
                : 'Point your phone camera at the QR code or copy the direct link below to share via WhatsApp.'}
            </p>

            <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#F3EFE8] dark:bg-[#24211F] border border-stone-200 dark:border-[#2E2A27]">
              <input
                type="text"
                readOnly
                value={finalUrl}
                className="bg-transparent text-xs text-stone-700 dark:text-stone-300 font-mono px-2.5 flex-1 focus:outline-none overflow-hidden text-ellipsis text-left"
                dir="ltr"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[38px] px-3.5 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                    <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{isAr ? 'نسخ الرابط' : 'Copy Link'}</span>
                  </>
                )}
              </button>
            </div>

            <div>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(whatsappShareText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-bold transition items-center gap-2"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'مشاركة الرابط عبر واتساب' : 'Share via WhatsApp'}</span>
              </a>
            </div>
          </div>

          <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-sm shrink-0 text-center">
            <QRCodeSVG
              value={finalUrl}
              size={170}
              level="H"
              includeMargin={true}
              imageSettings={{
                src: '/icon.svg',
                x: undefined,
                y: undefined,
                height: 34,
                width: 34,
                excavate: true,
              }}
            />
            <span className="block text-[11px] font-bold text-stone-600 mt-2 font-mono">
              Scan with Camera
            </span>
          </div>
        </div>

        {/* Step-by-Step Guide Tabs */}
        <div className="p-6 sm:p-8 rounded-3xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-200 dark:border-[#2E2A27] pb-4">
            <div>
              <h2 className="text-lg sm:text-xl font-black">
                {isAr ? 'دليل التثبيت خطوة بخطوة' : 'Step-by-Step Installation Guide'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {isAr ? 'اختاري نوع جهازكِ لعرض الخطوات الدقيقة' : 'Select your device platform'}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#24211F] border border-stone-200 dark:border-[#2E2A27]">
              {(['android', 'ios', 'desktop'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveGuideTab(tab)}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                    activeGuideTab === tab
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>
                    {tab === 'android'
                      ? isAr ? 'أندرويد' : 'Android'
                      : tab === 'ios'
                      ? isAr ? 'آيفون' : 'iPhone'
                      : isAr ? 'كمبيوتر' : 'Desktop'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {activeGuideTab === 'android' && (
              <>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">01</div>
                  <h3 className="text-sm font-bold">اضغطي زر التثبيت</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    انقري على «تثبيت التطبيق على الموبايل الآن» بالأعلى، أو اضغطي الثلاث نقاط (⋮) في متصفح Chrome.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">02</div>
                  <h3 className="text-sm font-bold">تأكيد التثبيت</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    ستظهر رسالة تأكيد من المتصفح لوضع أيقونة ماميز على جهازك، اضغطي «تثبيت» (Install).
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">03</div>
                  <h3 className="text-sm font-bold">الفتح والاستخدام</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    تظهر أيقونة التطبيق على شاشة هاتفك الرئيسية، افتحيها واستمتعي بالاستخدام السلس بدون إنترنت.
                  </p>
                </div>
              </>
            )}

            {activeGuideTab === 'ios' && (
              <>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">01</div>
                  <h3 className="text-sm font-bold">افتحي في Safari</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    تأكدي من فتح الرابط في متصفح Safari الأصلي بالآيفون وليس من داخل فيسبوك أو إنستغرام.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">02</div>
                  <h3 className="text-sm font-bold">اضغطي زر المشاركة</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    في الشريط السفلي لمتصفح Safari، اضغطي على أيقونة المربع ذي السهم لأعلى (Share).
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">03</div>
                  <h3 className="text-sm font-bold">إضافة للشاشة الرئيسية</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    مرري للأسفل واختاري «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)، ثم اضغطي «إضافة».
                  </p>
                </div>
              </>
            )}

            {activeGuideTab === 'desktop' && (
              <>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">01</div>
                  <h3 className="text-sm font-bold">أيقونة التثبيت بشريط العنوان</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    في متصفح Chrome أو Edge، اضغطي على أيقونة التثبيت الصغيرة بجانب عنوان الموقع.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">02</div>
                  <h3 className="text-sm font-bold">تأكيد التثبيت</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    اضغطي على «تثبيت» لتشغيل ماميز كتطبيق سطح مكتب مستقل وسريع الاستجابة.
                  </p>
                </div>
                <div className="space-y-1.5">
                  <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">03</div>
                  <h3 className="text-sm font-bold">نافذة مستقلة دائمة</h3>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    يفتح التطبيق في نافذته الخاصة دون أشرطة المتصفح مع حفظ بياناتك محلياً.
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Return Button */}
        <div className="text-center pt-2 pb-6">
          <button
            type="button"
            onClick={onBackToApp}
            className="min-h-[48px] px-7 py-3 rounded-2xl bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:hover:bg-stone-200 text-white dark:text-stone-900 font-bold text-sm transition inline-flex items-center gap-2 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>{isAr ? 'العودة لتصفح التطبيق الكامل' : 'Return to Full Application'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
