import React, { useState } from 'react';
import {
  Download,
  QrCode,
  ArrowDownToLine,
  Copy,
  Check,
  ExternalLink,
  BookOpen,
  Brain,
  Radio,
  Package,
  Stethoscope,
  Baby,
} from 'lucide-react';
import { DeviceInfo } from '../utils/pwa-utils';
import { Language, Theme, TRANSLATIONS } from '../utils/translations';
import { AppPackageDownloadButton } from './AppPackageDownloadButton';
import familyRadarHeroImg from '../assets/images/family_radar_hero_1795537661725.jpg';

interface HeroDownloadBannerProps {
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  appUrl: string;
  language?: Language;
  theme?: Theme;
  onInstall?: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
  onOpenInstallModal: () => void;
  onOpenQrModal: () => void;
  onScrollToApp: () => void;
  onScrollToPairing?: () => void;
  onScrollToPlayStore?: () => void;
  onScrollToQuran?: () => void;
  onScrollToProblemSolver?: () => void;
  onOpenAIChat?: () => void;
  onOpenDownloadPage?: () => void;
}

export const HeroDownloadBanner: React.FC<HeroDownloadBannerProps> = ({
  deviceInfo,
  isInstallable,
  isInstalled,
  isOnline,
  appUrl,
  language = 'ar',
  theme = 'light',
  onInstall,
  onOpenInstallModal,
  onOpenQrModal,
  onScrollToApp,
  onScrollToPairing,
  onScrollToPlayStore,
  onScrollToQuran,
  onScrollToProblemSolver,
  onOpenAIChat,
  onOpenDownloadPage,
}) => {
  const isAr = language === 'ar';
  const t = TRANSLATIONS[language];
  const [copied, setCopied] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleMainDownloadClick = async () => {
    if (isInstallable && onInstall) {
      try {
        const result = await onInstall();
        if (result === 'accepted') return;
      } catch {
        // Fallback to modal
      }
    }
    onOpenInstallModal();
  };

  const handleCopyLink = () => {
    const urlToCopy = appUrl || window.location.href;
    navigator.clipboard.writeText(urlToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const platformLabel =
    deviceInfo.platform === 'ios'
      ? isAr
        ? 'آيفون iOS'
        : 'iPhone iOS'
      : deviceInfo.platform === 'android'
      ? isAr
        ? 'أندرويد'
        : 'Android'
      : isAr
      ? 'الكمبيوتر'
      : 'Desktop';

  return (
    <section className="py-10 sm:py-14 px-4 sm:px-6 lg:px-8 border-b border-stone-200 dark:border-[#2E2A27] bg-[#FAF8F5] dark:bg-[#12100F] transition-colors duration-200">
      <div className="max-w-6xl mx-auto">
        {/* Asymmetric Editorial Split Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Primary Narrative & Action Column */}
          <div className="lg:col-span-7 space-y-6 text-right" dir={isAr ? 'rtl' : 'ltr'}>
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-bold tracking-wide text-stone-500 dark:text-stone-400">
              <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
                {isAr ? 'ملاذ الأم والطفل' : 'Mother & Child Sanctuary'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{platformLabel}</span>
              <span aria-hidden="true">·</span>
              <span className={isOnline ? 'text-teal-700 dark:text-teal-400' : 'text-amber-700 dark:text-amber-400'}>
                {isOnline ? (isAr ? 'متصل وجاهز' : 'Online & Ready') : isAr ? 'وضع الأوفلاين' : 'Offline Mode'}
              </span>
            </div>

            {/* Headline & Value Proposition */}
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.2] text-stone-900 dark:text-stone-50 [text-wrap:balance]">
                {t.heroTitle}{' '}
                <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
                  {t.heroTitleHighlight}
                </span>
              </h1>

              <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-300 max-w-2xl">
                {t.heroDescription}
              </p>
            </div>

            {/* Dominant Primary Install CTA + Package Download Control */}
            <div className="space-y-4 max-w-xl">
              <button
                type="button"
                onClick={handleMainDownloadClick}
                id="main-download-button"
                className="w-full py-4 px-6 rounded-2xl bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] text-white transition flex items-center justify-between gap-4 cursor-pointer shadow-lg shadow-[#1D4ED8]/25 group min-h-[68px]"
              >
                <div className="flex items-center gap-3.5 text-start">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                    <ArrowDownToLine className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base sm:text-lg font-extrabold leading-snug">
                      {t.mainDownloadBtn}
                    </div>
                    <div className="text-xs text-blue-100/90 mt-0.5 font-medium">
                      {isInstalled ? t.mainDownloadInstalled : t.mainDownloadSub}
                    </div>
                  </div>
                </div>
                <Download className="w-5 h-5 opacity-80 group-hover:translate-y-0.5 transition shrink-0" />
              </button>

              {/* Package Downloader (.APK / .IPA) with Post-Download Prompt */}
              <div className="p-4 rounded-2xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                <AppPackageDownloadButton
                  deviceInfo={deviceInfo}
                  isInstallable={isInstallable}
                  isInstalled={isInstalled}
                  language={language}
                  theme={theme}
                  onInstall={onInstall}
                  onOpenInstallModal={onOpenInstallModal}
                  onOpenApp={onScrollToApp}
                  variant="hero"
                />
              </div>

              {/* Clean Direct Mobile URL Copy Bar */}
              <div className="flex items-center gap-2 p-1.5 rounded-xl bg-[#F3EFE8] dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27]">
                <input
                  type="text"
                  readOnly
                  aria-label={isAr ? 'رابط التطبيق المباشر' : 'Direct app URL'}
                  value={appUrl || (typeof window !== 'undefined' ? window.location.href : '')}
                  className="bg-transparent text-xs text-stone-700 dark:text-stone-300 font-mono px-2.5 flex-1 focus:outline-none overflow-hidden text-ellipsis text-left"
                  dir="ltr"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="min-h-[38px] px-3 rounded-lg bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90 text-xs font-bold transition flex items-center gap-1.5 shrink-0 cursor-pointer"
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
                <a
                  href={appUrl || (typeof window !== 'undefined' ? window.location.href : '#')}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-[38px] min-h-[38px] rounded-lg bg-white dark:bg-[#24211F] border border-stone-200 dark:border-[#2E2A27] text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white transition flex items-center justify-center shrink-0"
                  title={isAr ? 'فتح في نافذة جديدة' : 'Open in new window'}
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>

            {/* Clean Quick Section Links */}
            <div className="pt-2 flex flex-wrap items-center gap-2">
              {onOpenDownloadPage && (
                <button
                  type="button"
                  onClick={onOpenDownloadPage}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-[#1D4ED8] text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>{isAr ? 'صفحة التحميل المستقلة' : 'Download Page'}</span>
                </button>
              )}

              {onScrollToProblemSolver && (
                <button
                  type="button"
                  onClick={onScrollToProblemSolver}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-[#1D4ED8] text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Brain className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>{isAr ? 'دليل السلوك والعناد' : 'Behavior Guide'}</span>
                </button>
              )}

              {onScrollToQuran && (
                <button
                  type="button"
                  onClick={onScrollToQuran}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-teal-600 text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{isAr ? 'المصحف المعلم' : 'Quran Teacher'}</span>
                </button>
              )}

              {onScrollToPairing && (
                <button
                  type="button"
                  onClick={onScrollToPairing}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-[#1D4ED8] text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Radio className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>{isAr ? 'ربط هاتف الطفل' : 'Child Safety Link'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onScrollToApp}
                className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-stone-400 text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Baby className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>{isAr ? 'يوميات الرضيع' : 'Baby Tracker'}</span>
              </button>

              {onOpenAIChat && (
                <button
                  type="button"
                  onClick={onOpenAIChat}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-[#1D4ED8] text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>{isAr ? 'د. مريم الذكية' : 'Dr. Mariam AI'}</span>
                </button>
              )}

              {onScrollToPlayStore && (
                <button
                  type="button"
                  onClick={onScrollToPlayStore}
                  className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-teal-600 text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                  <span>{isAr ? 'متجر Google Play' : 'Play Readiness'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenQrModal}
                className="min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1B1917] border border-stone-200 dark:border-[#2E2A27] hover:border-stone-400 text-stone-800 dark:text-stone-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-stone-600 dark:text-stone-400" />
                <span>{isAr ? 'رمز QR' : 'QR Code'}</span>
              </button>
            </div>
          </div>

          {/* Editorial Illustration Showcase Column */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl overflow-hidden border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] shadow-sm">
              {!imgFailed ? (
                <img
                  src={familyRadarHeroImg}
                  alt={isAr ? 'رادار حماية الأبناء مع برج الاتصالات وموجات الإشارة ومتابعة الموقع المباشر' : 'Family safety radar with communication tower and signal waves'}
                  onError={() => setImgFailed(true)}
                  className="w-full aspect-[4/3] object-cover block"
                />
              ) : (
                <div className="w-full aspect-[4/3] bg-[#F3EFE8] dark:bg-[#24211F] flex items-center justify-center p-8 text-center">
                  <div className="space-y-2">
                    <Baby className="w-12 h-12 mx-auto text-[#1D4ED8]" />
                    <p className="text-sm font-bold text-stone-700 dark:text-stone-200">
                      {isAr ? 'رعاية الأم والطفل في كل خطوة' : 'Calm Mother & Child Care'}
                    </p>
                  </div>
                </div>
              )}

              <div className="p-4 sm:p-5 border-t border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-stone-900 dark:text-stone-100">
                    {isAr ? 'حجم فائق الخفة · أقل من 1 ميجابايت' : 'Ultra-lightweight · Under 1 MB'}
                  </div>
                  <div className="text-stone-500 dark:text-stone-400 mt-0.5">
                    {isAr ? 'يفتح فوراً ويعمل بكفاءة تامة بدون إنترنت' : 'Opens instantly and runs reliably offline'}
                  </div>
                </div>
                <span className="font-mono text-xs font-bold text-teal-700 dark:text-teal-400 tabular-nums shrink-0">
                  PWA v1.0
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Architectural 3-Column Feature Strip */}
        <div className="mt-12 pt-8 border-t border-stone-200 dark:border-[#2E2A27] grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          <div className="space-y-1.5">
            <div className="text-xs font-mono font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">01</div>
            <h2 className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
              {isAr ? 'تثبيت فوري بدون متجر' : 'Instant Store-Free Install'}
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {isAr
                ? 'لا حاجة لانتظار متاجر التطبيقات أو إنشاء حسابات معقدة؛ يثبت على شاشتك الرئيسية في ثوانٍ.'
                : 'No app store wait or account creation required; installs cleanly to your home screen in seconds.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">02</div>
            <h2 className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
              {isAr ? 'يعمل بكفاءة بدون إنترنت' : 'Reliable Offline Experience'}
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {isAr
                ? 'يعتمد على التخزين المحلي والعمل أوفلاين لمتابعة الرضاعة والتطعيمات والمصحف في أي وقت.'
                : 'Built with offline storage so feeding logs, vaccines, and guidance stay accessible anywhere.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-mono font-bold text-amber-700 dark:text-amber-400 tabular-nums">03</div>
            <h2 className="text-sm font-extrabold text-stone-900 dark:text-stone-100">
              {isAr ? 'شاشة كاملة وتجربة أصلية' : 'Full-Screen Native Feel'}
            </h2>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              {isAr
                ? 'يختفي شريط المتصفح عند التثبيت لتستمتعي بمساحة هادئة وسريعة الاستجابة على الموبايل.'
                : 'Opens in standalone full-screen mode without browser bars for calm, responsive mobile use.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
