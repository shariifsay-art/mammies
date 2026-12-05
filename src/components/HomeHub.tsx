import React, { useState } from 'react';
import {
  Radar,
  Stethoscope,
  BookOpen,
  Baby,
  Download,
  QrCode,
  Copy,
  Check,
  ArrowUpLeft,
  ArrowUpRight,
  Sparkles,
  Crown,
  MessageCircle,
  ShieldCheck,
  Clock,
  Megaphone,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { DeviceInfo } from '../utils/pwa-utils';
import { useFirebase } from '../contexts/FirebaseContext';
import { AppTab } from './BottomNavBar';
import {
  getSavedAudienceGender,
  setSavedAudienceGender,
  logVisitorHit,
  AudienceGender,
} from '../utils/visitorTracking';
import familyRadarHeroImg from '../assets/images/family_radar_hero_1795537661725.jpg';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';

interface HomeHubProps {
  language: Language;
  theme: Theme;
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  appUrl: string;
  onSelectTab: (tab: AppTab) => void;
  onOpenInstallModal: () => void;
  onOpenQrModal: () => void;
  onOpenAdminPortal: () => void;
  onInstall?: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
}

export const HomeHub: React.FC<HomeHubProps> = ({
  language,
  isInstallable,
  isInstalled,
  isOnline,
  appUrl,
  onSelectTab,
  onOpenInstallModal,
  onOpenQrModal,
  onInstall,
}) => {
  const {
    user,
    userProfile,
    appConfig,
    isTrialExpired,
    trialRemainingHours,
    signInWithGoogle,
    authLoading,
  } = useFirebase();
  const isAr = language === 'ar';
  const [copied, setCopied] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [audienceGender, setAudienceGender] = useState<AudienceGender>(() => getSavedAudienceGender());
  const [roleSavedFeedback, setRoleSavedFeedback] = useState(false);

  const handleSelectAudienceRole = (role: 'female' | 'male') => {
    setSavedAudienceGender(role);
    setAudienceGender(role);
    setRoleSavedFeedback(true);
    try {
      const sentKey = 'mammies_role_analytics_sent';
      if (!sessionStorage.getItem(sentKey)) {
        sessionStorage.setItem(sentKey, role);
        logVisitorHit({ audienceGender: role, interestSection: 'home', user });
      }
    } catch {}
    setTimeout(() => setRoleSavedFeedback(false), 3200);
  };

  const firstName = userProfile?.displayName?.split(' ')[0];
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;
  const rawWa = (appConfig.customerServiceWhatsapp || '201220711637').replace(/[^0-9]/g, '');
  const cleanWa = rawWa.startsWith('01') && rawWa.length === 11 ? `2${rawWa}` : rawWa || '201220711637';
  const isPaidPlan = Boolean(userProfile?.plan && userProfile.plan !== 'free');

  const handleInstallAction = async () => {
    if (isInstallable && onInstall) {
      try {
        const res = await onInstall();
        if (res === 'accepted') return;
      } catch {}
    }
    onOpenInstallModal();
  };

  const handleCopy = () => {
    const url = appUrl || (typeof window !== 'undefined' ? window.location.href : '');
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const servicesMap: Record<
    string,
    {
      tab: AppTab;
      titleAr: string;
      titleEn: string;
      descAr: string;
      descEn: string;
      metaAr: string;
      metaEn: string;
      icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    }
  > = {
    radar: {
      tab: 'radar',
      titleAr: 'رادار هاتف الأبناء',
      titleEn: 'Kids & Teens Radar',
      descAr: 'الموقع المباشر GPS، البطارية، قفل الشاشة، وزر استغاثة SOS.',
      descEn: 'Live GPS, battery status, remote lock, and instant SOS alerts.',
      metaAr: 'حماية الأسرة',
      metaEn: 'Safety Link',
      icon: Radar,
    },
    clinic: {
      tab: 'clinic',
      titleAr: 'الطبيبة والاستشارات',
      titleEn: 'Smart Clinic AI',
      descAr: 'د. مريم لطب الأطفال والتربية وأ. سلمى للدعم الأسري والنفسي.',
      descEn: 'Dr. Mariam pediatric AI & Ms. Salma family counselor.',
      metaAr: 'استشارة فورية',
      metaEn: '24/7 Care',
      icon: Stethoscope,
    },
    kids: {
      tab: 'kids',
      titleAr: 'ركن الأطفال والتربية',
      titleEn: 'Kids & Behavior',
      descAr: 'دليل حل العناد وشجار الإخوة، لوحة النجوم، والمصحف المعلم.',
      descEn: 'Behavior plans, star rewards board, and Quran memorization.',
      metaAr: 'سلوك + قرآن',
      metaEn: 'Guide & Quran',
      icon: BookOpen,
    },
    baby: {
      tab: 'baby',
      titleAr: 'يوميات الرضيع والحمل',
      titleEn: 'Baby & Pregnancy',
      descAr: 'سجل الرضاعة والوجبات، جدول التطعيمات، وحاسبة موعد الولادة.',
      descEn: 'Feeding logs, mandatory vaccines tracker, and due-date calculator.',
      metaAr: userProfile?.babyName ? `${userProfile.babyName} · ${userProfile.babyAgeMonths ?? 7} شهور` : 'سجل يومي',
      metaEn: 'Daily Log',
      icon: Baby,
    },
    quran: {
      tab: 'kids',
      titleAr: 'المصحف المعلم للأطفال',
      titleEn: 'Kids Quran & Recitation',
      descAr: 'تلاوة صوتية وترديد الآيات لحفظ وتدبر قصار السور للأطفال.',
      descEn: 'Audio recitation and verse repetitions for children.',
      metaAr: 'تلاوة وترديد',
      metaEn: 'Audio Quran',
      icon: BookOpen,
    },
    store: {
      tab: 'store',
      titleAr: 'متجر mamiz وباقات Pro',
      titleEn: 'mamiz Store & Pro',
      descAr: 'الاشتراكات الشهرية والسنوية، الدفع بالمحافظ وفوري والفيزا.',
      descEn: 'Monthly & yearly plans with Egyptian wallets, Fawry, and cards.',
      metaAr: 'باقات وحماية',
      metaEn: 'Plans & Pro',
      icon: Crown,
    },
  };

  const configuredOrder =
    appConfig.activeServicesOrder && appConfig.activeServicesOrder.length > 0
      ? appConfig.activeServicesOrder
      : ['radar', 'clinic', 'kids', 'baby'];

  const quickDestinations = configuredOrder
    .map((id) => servicesMap[id])
    .filter(Boolean);

  return (
    <section className="py-5 sm:py-8 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-6 sm:space-y-8 overflow-x-clip">
      {/* Owner Live Announcement Card on Home Surface */}
      {appConfig.announcementActive && (appConfig.announcementTitle || appConfig.announcementBody) && (
        <div className="p-4 sm:px-6 rounded-2xl bg-gradient-to-r from-[#9A3412] via-[#C2410C] to-[#EA580C] text-white shadow-md border border-[#FF9E44]/40 flex items-start sm:items-center gap-3">
          <span className="w-9 h-9 rounded-xl bg-black/25 flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5 text-[#FFBE7B]" strokeWidth={2.3} />
          </span>
          <div className="min-w-0 space-y-0.5">
            {appConfig.announcementTitle && (
              <div className="text-xs sm:text-sm font-black text-white">{appConfig.announcementTitle}</div>
            )}
            {appConfig.announcementBody && (
              <p className="text-xs text-orange-50 leading-relaxed">{appConfig.announcementBody}</p>
            )}
          </div>
        </div>
      )}

      {/* Luxury Dark Orange Welcome Sanctuary Split */}
      <div className="rounded-3xl orange-luxury-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Narrative & Primary Action */}
          <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between space-y-5 sm:space-y-6 min-w-0">
            <div className="space-y-4">
              <div className="flex items-center gap-3.5">
                <img
                  src={appIconMark}
                  alt={isAr ? 'أيقونة تطبيق mamiz' : 'mamiz App Icon'}
                  className="w-14 h-14 rounded-2xl object-cover shadow-md border border-[#FF7900]/60 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                    <span className="text-[#FF7900]">
                      {isAr ? 'تطبيق mamiz' : 'mamiz App'}
                    </span>
                    <span aria-hidden="true" className="text-orange-300/60">·</span>
                    <span className={isOnline ? 'text-emerald-300' : 'text-amber-300'}>
                      {isOnline ? (isAr ? 'متصل وجاهز' : 'Online') : isAr ? 'أوفلاين' : 'Offline'}
                    </span>
                  </div>
                  <h1 className="text-xl sm:text-3xl font-black tracking-tight text-white mt-0.5 [text-wrap:balance] leading-snug">
                    {isAr
                      ? firstName
                        ? `أهلاً بكِ يا ${firstName}`
                        : 'mamiz — رعاية الأم والأسرة في مكان واحد'
                      : firstName
                      ? `Welcome back, ${firstName}`
                      : 'mamiz — Mother & Family Care in One Place'}
                  </h1>
                </div>
              </div>

              <p className="text-sm sm:text-base leading-relaxed text-orange-100/95 max-w-xl">
                {isAr
                  ? 'أقسام واضحة للاستخدام اليومي: أمان الأسرة ومشاركة الموقع بعد الربط، متابعة الرضيع والحمل، أدوات التربية والمصحف، واستشارات مساعدة ذكية.'
                  : 'Clear everyday tools: family safety & location sharing, baby & pregnancy tracking, parenting guides, and smart assistant guidance.'}
              </p>
            </div>

            {/* Responsive Primary CTA + Secondary Actions */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                disabled={authLoading}
                onClick={async () => {
                  if (!user) {
                    const signedIn = await signInWithGoogle();
                    if (signedIn) {
                      onSelectTab('radar');
                    }
                    return;
                  }
                  onSelectTab('radar');
                }}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black transition flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 shrink-0" strokeWidth={2.25} />
                <span>
                  {authLoading
                    ? isAr
                      ? 'جارٍ تفعيل التجربة...'
                      : 'Activating Trial...'
                    : isAr
                    ? 'جرّبي مجاناً 24 ساعة الآن'
                    : 'Start 24h Free Trial'}
                </span>
              </button>

              {!isInstalled && (
                <button
                  type="button"
                  onClick={handleInstallAction}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Download className="w-4 h-4 shrink-0" strokeWidth={2.25} />
                  <span>{isAr ? 'تثبيت التطبيق' : 'Install App'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSelectTab('store')}
                className="min-h-[46px] px-4 py-2.5 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-white text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-4 h-4 text-amber-300" strokeWidth={2.25} />
                <span>{isAr ? 'الباقات والاشتراك' : 'Plans & Store'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  document.getElementById('app-sections')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-white text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isAr ? 'تعرّف على المزايا' : 'Explore Features'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenQrModal}
                aria-label={isAr ? 'مشاركة رمز QR' : 'Share QR'}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-white text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <QrCode className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'QR' : 'QR'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[46px] px-3.5 py-2.5 rounded-xl orange-luxury-subcard hover:border-[#FF7900] text-white text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" strokeWidth={2.25} />
                    <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                    <span>{isAr ? 'نسخ الرابط' : 'Copy Link'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Flexible Hero Visual Slot */}
          <div
            data-slot="hero-visual-slot"
            className="lg:col-span-5 relative min-h-[200px] lg:min-h-full bg-[#2B0D04] border-t lg:border-t-0 lg:border-s border-[#FF7900]/30"
          >
            {!heroImgFailed ? (
              <img
                src={familyRadarHeroImg}
                alt={isAr ? 'رادار أمان الأسرة ومشاركة الموقع المباشر عبر برج الاتصالات وموجات الإشارة' : 'Family safety radar with communication tower and signal waves'}
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover block max-h-[280px] lg:max-h-none"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center gap-2">
                <Sparkles className="w-10 h-10 text-[#FF7900]" strokeWidth={2.25} />
                <span className="text-sm font-bold text-orange-100">
                  {isAr ? 'ماميز — رعاية الأم والأسرة' : 'Mammies Family Care'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Live 24-Hour Free Trial & Conversion Strip */}
      {!isPaidPlan && (
        <div className="rounded-3xl bg-white dark:bg-[#1B1917] border-2 border-emerald-500/35 p-5 sm:p-6 shadow-md flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-black text-emerald-700 dark:text-emerald-300">
              <Clock className="w-4 h-4" strokeWidth={2.3} />
              <span>
                {user && isTrialExpired
                  ? isAr
                    ? 'انتهت تجربة الـ 24 ساعة المجانية'
                    : 'Your 24h Free Trial Has Ended'
                  : user
                  ? isAr
                    ? `تجربتكِ المجانية سارية الآن · متبقي ${trialRemainingHours} ساعة`
                    : `Free Trial Active · ${trialRemainingHours}h left`
                  : isAr
                  ? 'تجربة مجانية كاملة 24 ساعة — بدون فيزا أو التزام'
                  : 'Full 24h Free Trial — No Card Required'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-stone-900 dark:text-stone-50">
              {user && isTrialExpired
                ? isAr
                  ? 'فعّلي الاشتراك الآن لمتابعة تتبع هاتف طفلكِ وحمايته على مدار الساعة'
                  : 'Upgrade now to continue protecting your child device'
                : isAr
                ? 'جرّبي رادار الأبناء، قفل الشاشة، واستشارات د. مريم مجاناً 24 ساعة ثم اشتركي باقتكِ'
                : 'Try Child Radar, Screen Lock & Dr. Mariam free for 24 hours'}
            </h2>
            <p className="text-xs text-stone-600 dark:text-stone-300 leading-relaxed flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>{isAr ? 'تبدئين مجاناً بضغطة واحدة' : '1-tap free start'}</span>
              </span>
              <span>·</span>
              <span>{isAr ? `تبدأ الباقات بعد التجربة من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر` : `Plans from ${appConfig.plan1DevicePriceEgp || 99} EGP/mo`}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!user ? (
              <button
                type="button"
                onClick={async () => {
                  await signInWithGoogle();
                  onSelectTab('radar');
                }}
                disabled={authLoading}
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{authLoading ? (isAr ? 'جارٍ التفعيل...' : 'Starting...') : (isAr ? 'ابدئي التجربة المجانية 24 ساعة' : 'Start 24h Free Trial')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectTab(isTrialExpired ? 'store' : 'radar')}
                className="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shadow-sm"
              >
                <Crown className="w-4 h-4" />
                <span>
                  {isTrialExpired
                    ? isAr
                      ? 'الترقية والاشتراك الآن'
                      : 'Upgrade Plan Now'
                    : isAr
                    ? 'جربي ربط هاتف الطفل الآن'
                    : 'Pair Child Phone Now'}
                </span>
              </button>
            )}

            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                'السلام عليكم، أريد تجربة تطبيق ماميز مجاناً 24 ساعة وعندي استفسار قبل الاشتراك'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center gap-1.5 transition shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isAr ? 'تواصل عبر واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
        </div>
      )}

      {/* Luxury Orange Telecom Highlight Banner */}
      <div className="relative overflow-hidden rounded-3xl orange-luxury-card p-5 sm:p-8">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-48 h-48 rounded-full bg-[#FF7900]/20 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-[#FF9E44] text-sm font-black">
              <Radar className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.35} />
              <span>{isAr ? 'أمان الأسرة ومشاركة الموقع' : 'Family Safety & Location Sharing'}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white leading-snug">
              {isAr
                ? 'ربط هاتف الأبناء ومشاركة الموقع وأوقات الاستخدام'
                : 'Family Device Link, Location Sharing & Screen Limits'}
            </h2>
            <p className="text-sm sm:text-base text-orange-50/95 leading-relaxed">
              {isAr
                ? 'يمكنكِ ربط هاتف الابن بعد تسجيل الدخول والموافقة وتفعيل أذونات الموقع على الجهاز، لمتابعة الموقع وحالة البطارية وتنظيم أوقات الشاشة وإرسال تنبيهات الطوارئ SOS.'
                : 'Link a family device after sign-in, mutual consent, and enabling location permissions to view shared location, battery status, screen limits, and SOS alerts.'}
            </p>
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('radar')}
              className="min-h-[48px] px-6 rounded-2xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center gap-2 cursor-pointer shadow-lg"
            >
              <Radar className="w-5 h-5" strokeWidth={2.25} />
              <span>{isAr ? 'استكشاف رادار الأسرة' : 'Open Family Radar'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Optional Quick Audience Role Selector (Self-Reported Mother vs Father for Personalized Tips) */}
      {(audienceGender === 'unspecified' || roleSavedFeedback) && (
        <div className="rounded-2xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          {roleSavedFeedback ? (
            <div className="flex items-center gap-2 text-sm font-black text-emerald-700 dark:text-emerald-300">
              <Check className="w-5 h-5" />
              <span>
                {isAr
                  ? 'تم حفظ اختيارك وتخصيص النصائح والخدمات لتناسب اهتماماتك.'
                  : 'Preference saved! Tips and guidance are now tailored for you.'}
              </span>
            </div>
          ) : (
            <>
              <div className="text-xs sm:text-sm font-bold text-stone-800 dark:text-stone-100">
                {isAr
                  ? 'لتخصيص النصائح والمحتوى اليومي لك، هل تتصفح التطبيق بصفتك:'
                  : 'To tailor daily tips & guides, are you browsing as:'}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSelectAudienceRole('female')}
                  className="min-h-[42px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition cursor-pointer"
                >
                  {isAr ? 'أم / سيدة' : 'Mother / Woman'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectAudienceRole('male')}
                  className="min-h-[42px] px-4 rounded-xl orange-luxury-card hover:brightness-110 text-white text-xs sm:text-sm font-black transition cursor-pointer"
                >
                  {isAr ? 'أب / رجل' : 'Father / Man'}
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Luxury Dark Orange Destination Boxes */}
      <div id="app-sections" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-xl font-black text-stone-900 dark:text-stone-50">
            {isAr ? 'أقسام التطبيق الرئيسية' : 'Core App Sections'}
          </h2>
          <span className="text-xs font-bold text-[#EA580C] dark:text-[#FF7900]">
            {isAr ? 'اختاري المساحة المطلوبة' : 'Choose a workspace'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickDestinations.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={`${item.tab}-${item.titleEn}`}
                type="button"
                onClick={() => onSelectTab(item.tab)}
                className="group text-start p-5 rounded-2xl orange-luxury-card transition duration-200 flex flex-col justify-between gap-4 cursor-pointer min-h-[164px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="w-12 h-12 rounded-xl bg-[#FF7900]/20 border border-[#FF7900]/45 text-[#FF7900] flex items-center justify-center shrink-0">
                    <Icon className="w-6 h-6" strokeWidth={2.25} />
                  </span>
                  <ArrowIcon className="w-5 h-5 text-orange-200/80 group-hover:text-[#FF7900] transition shrink-0" strokeWidth={2.25} />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold text-[#FF7900]">
                    {isAr ? item.metaAr : item.metaEn}
                  </div>
                  <h3 className="text-base font-black text-white leading-snug">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-orange-100/90">
                    {isAr ? item.descAr : item.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
