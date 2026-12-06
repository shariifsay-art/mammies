import React, { useState } from 'react';
import {
  Download,
  Share2,
  CheckCircle2,
  X,
  Smartphone,
  QrCode,
  ShieldCheck,
  HardDriveDownload,
  Check,
  WifiOff,
  RefreshCw,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { QRCodeSVG } from 'qrcode.react';
import { DeviceInfo, getInstallSteps } from '../utils/pwa-utils';
import { clearPwaCacheAndReload } from '../utils/pwaDiagnostics';
import { useFirebase } from '../contexts/FirebaseContext';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  onInstall: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
  appUrl: string;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  isOpen,
  onClose,
  deviceInfo,
  isInstallable,
  isInstalled,
  onInstall,
  appUrl,
}) => {
  const { appConfig } = useFirebase();
  const [activeTab, setActiveTab] = useState<'prompt' | 'qr' | 'guide'>('prompt');
  const [installStatus, setInstallStatus] = useState<'idle' | 'installing' | 'success'>('idle');
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen) return null;
  const validApkUrl = /^https:\/\/.+/i.test((appConfig.androidApkUrl || '').trim())
    ? appConfig.androidApkUrl.trim()
    : '';

  const triggerConfetti = () => {
    confetti({
      particleCount: 70,
      spread: 65,
      origin: { y: 0.6 },
    });
  };

  const handleNativeInstall = async () => {
    setInstallStatus('installing');
    const outcome = await onInstall();
    if (outcome === 'accepted') {
      setInstallStatus('success');
      triggerConfetti();
    } else {
      setInstallStatus('idle');
    }
  };

  const steps = getInstallSteps(deviceInfo.platform);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/70 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-xl bg-white dark:bg-[#1B1917] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-[#2E2A27] rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="relative px-6 pt-6 pb-4 border-b border-stone-200 dark:border-[#2E2A27] bg-[#FAF8F5] dark:bg-[#12100F]">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="absolute top-5 left-5 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-stone-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200/60 dark:hover:bg-[#24211F] transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3.5">
            <img
              src={appIconMark}
              alt="ماميز"
              className="w-12 h-12 rounded-2xl object-cover shadow-sm shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h2 id="modal-title" className="text-lg sm:text-xl font-black">
                تنزيل وتثبيت تطبيق ماميز (Mammies)
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                رعاية الأم والطفل · تثبيت مباشر على هاتف الأم (PWA) بدون متجر
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="grid grid-cols-3 gap-1.5 mt-5 p-1 rounded-xl bg-[#F3EFE8] dark:bg-[#24211F] border border-stone-200 dark:border-[#2E2A27]">
            <button
              type="button"
              onClick={() => setActiveTab('prompt')}
              className={`min-h-[40px] px-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'prompt'
                  ? 'bg-white dark:bg-[#1B1917] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <HardDriveDownload className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>التثبيت الفوري</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('qr')}
              className={`min-h-[40px] px-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'qr'
                  ? 'bg-white dark:bg-[#1B1917] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <QrCode className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>كود QR</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`min-h-[40px] px-2 text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'guide'
                  ? 'bg-white dark:bg-[#1B1917] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>الخطوات</span>
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {installStatus === 'success' || isInstalled ? (
            <div className="text-center py-6 px-4 bg-orange-50 dark:bg-[#2B1006] border border-orange-300 dark:border-[#FF7900]/40 rounded-2xl space-y-3.5">
              <div className="w-14 h-14 mx-auto bg-orange-100 dark:bg-[#FF7900]/20 text-[#EA580C] dark:text-[#FF9E44] rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-stone-900 dark:text-white">
                التطبيق مثبت على جهازك
              </h3>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-orange-100/90 max-w-sm mx-auto leading-relaxed">
                إذا كنتِ لا ترين التحديثات الجديدة بعد نشرها، اضغطي زر «تحديث لأحدث إصدار» لمسح الذاكرة المؤقتة القديمة وجلب التصميم والمزايا الجديدة فوراً.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => clearPwaCacheAndReload(false)}
                  className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-sm font-black transition flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>تحديث لأحدث إصدار الآن</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto min-h-[46px] px-5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-sm font-bold transition cursor-pointer"
                >
                  متابعة داخل التطبيق
                </button>
              </div>
            </div>
          ) : activeTab === 'prompt' ? (
            <div className="space-y-5">
              {/* Device Context */}
              <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-start gap-3">
                <Smartphone className="w-5 h-5 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <div className="font-bold">
                    جهازك الحالي:{' '}
                    <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
                      {deviceInfo.platform === 'ios'
                        ? 'آيفون / آيباد (Apple iOS)'
                        : deviceInfo.platform === 'android'
                        ? 'هاتف أندرويد (Android)'
                        : 'جهاز كمبيوتر / لابتوب (Desktop)'}
                    </span>
                  </div>
                  <p className="text-stone-600 dark:text-stone-400 leading-relaxed">
                    {deviceInfo.platform === 'ios'
                      ? 'على أجهزة iOS، يتيح لك متصفح Safari إضافة التطبيق إلى شاشتك الرئيسية ليعمل كتطبيق كامل الشاشة.'
                      : deviceInfo.platform === 'android'
                      ? 'يدعم نظام أندرويد التثبيت الفوري بنقرة واحدة مباشرة من المتصفح دون الحاجة لملفات خارجية.'
                      : 'يمكنك تثبيت التطبيق مباشرة على جهازك أو مسح كود QR بكاميرا هاتفك لتنزيله على الموبايل فوراً.'}
                  </p>
                </div>
              </div>

              {isInstallable ? (
                <button
                  type="button"
                  onClick={handleNativeInstall}
                  className="w-full min-h-[52px] py-3.5 px-6 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-bold text-sm transition flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Download className="w-5 h-5" />
                  <span>اضغط هنا لتثبيت التطبيق فوراً</span>
                </button>
              ) : deviceInfo.platform === 'ios' ? (
                <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-2.5">
                  <div className="flex items-center gap-2 text-[#1D4ED8] dark:text-[#60A5FA] font-bold text-sm">
                    <Share2 className="w-4 h-4" />
                    <span>طريقة التثبيت على آيفون (خطوتان بسيطتان):</span>
                  </div>
                  <ol className="text-xs text-stone-700 dark:text-stone-300 space-y-1.5 pr-2 list-decimal list-inside leading-relaxed">
                    <li>اضغط على أيقونة <strong>المشاركة (Share)</strong> في أسفل متصفح Safari.</li>
                    <li>مرر للأسفل واضغط على <strong>"إضافة إلى الشاشة الرئيسية" (Add to Home Screen)</strong>.</li>
                    <li>اضغط على <strong>"إضافة" (Add)</strong>، وسيظهر التطبيق على شاشتك فوراً.</li>
                  </ol>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] space-y-2.5 text-right">
                  <div className="flex items-center gap-2 text-[#1D4ED8] dark:text-[#60A5FA] font-bold text-sm">
                    <Smartphone className="w-4 h-4" />
                    <span>التثبيت التلقائي عبر Chrome (بدون أخطاء):</span>
                  </div>
                  <ol className="text-xs text-stone-700 dark:text-stone-300 space-y-1.5 pr-2 list-decimal list-inside leading-relaxed">
                    <li>اضغط على قائمة الثلاث نقاط <code className="px-1.5 py-0.5 rounded bg-stone-200 dark:bg-[#24211F] font-mono">⋮</code> بأعلى المتصفح.</li>
                    <li>اختر <strong>"تثبيت التطبيق" (Install app)</strong> أو <strong>"إضافة إلى الشاشة الرئيسية"</strong>.</li>
                    <li>اضغط <strong>"تثبيت"</strong> وسيظهر التطبيق على هاتفك فوراً.</li>
                  </ol>
                </div>
              )}

              {validApkUrl && (
                <a
                  href={validApkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[50px] py-3 px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-black text-sm transition flex items-center justify-center gap-2 shadow-sm"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>تحميل تطبيق الأندرويد الموحد (وضع الأم + وضع الطفل .apk)</span>
                </a>
              )}

              <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-800/40 text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                <strong>ملاحظة التثبيت:</strong> هاتف الأم يستخدم هذا الرابط المباشر (PWA)، ويمكن للأندرويد استخدام ملف APK الموحد لوضع الأم ووضع الطفل.
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs text-stone-600 dark:text-stone-300">
                <div className="p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span>حجم خفيف (&lt; 1MB)</span>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-center gap-2">
                  <WifiOff className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0" />
                  <span>يعمل بدون إنترنت</span>
                </div>
              </div>
            </div>
          ) : activeTab === 'qr' ? (
            <div className="flex flex-col items-center text-center space-y-4">
              <div className="p-4 bg-white rounded-2xl border border-stone-200 shadow-sm">
                <QRCodeSVG
                  value={appUrl || window.location.href}
                  size={185}
                  level="H"
                  includeMargin={true}
                  imageSettings={{
                    src: '/icon.svg',
                    x: undefined,
                    y: undefined,
                    height: 36,
                    width: 36,
                    excavate: true,
                  }}
                />
              </div>

              <div className="space-y-1 max-w-sm">
                <h3 className="text-base font-bold">امسح الكود بكاميرا هاتفك</h3>
                <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                  وجّه كاميرا موبايلك نحو الرمز لفتح رابط التثبيت مباشرة على الهاتف.
                </p>
              </div>

              <div className="w-full flex items-center gap-2 p-1.5 bg-[#F3EFE8] dark:bg-[#24211F] rounded-xl border border-stone-200 dark:border-[#2E2A27]">
                <input
                  type="text"
                  readOnly
                  value={appUrl || window.location.href}
                  className="bg-transparent text-xs text-stone-700 dark:text-stone-300 px-2 flex-1 focus:outline-none overflow-hidden text-ellipsis text-left font-mono"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(appUrl || window.location.href);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 2500);
                  }}
                  className="min-h-[36px] px-3 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-lg text-xs font-bold shrink-0 transition flex items-center gap-1 cursor-pointer"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-emerald-600" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <span>نسخ الرابط</span>
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <h3 className="text-sm font-bold">
                خطوات التثبيت لجهازك ({deviceInfo.platform === 'ios' ? 'آيفون' : deviceInfo.platform === 'android' ? 'أندرويد' : 'الكمبيوتر'}):
              </h3>
              <div className="space-y-2.5">
                {steps.map((st) => (
                  <div
                    key={st.step}
                    className="p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-start gap-3"
                  >
                    <div className="w-7 h-7 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center text-xs font-mono font-bold shrink-0">
                      {st.step}
                    </div>
                    <div className="space-y-0.5 text-xs">
                      <div className="font-bold">{st.titleAr}</div>
                      <p className="text-stone-600 dark:text-stone-400 leading-relaxed">{st.descAr}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-stone-200 dark:border-[#2E2A27] bg-[#FAF8F5] dark:bg-[#12100F] flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
          <span>متوافق 100% مع معايير PWA</span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-xl bg-stone-200/70 dark:bg-[#24211F] hover:bg-stone-300/70 dark:hover:bg-stone-800 text-stone-800 dark:text-stone-200 font-bold transition cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
