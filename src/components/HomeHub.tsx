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
  Smartphone,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { DeviceInfo, normalizeApkDownloadUrl } from '../utils/pwa-utils';
import { useFirebase } from '../contexts/FirebaseContext';
import { AppTab } from './BottomNavBar';
import {
  getSavedAudienceGender,
  setSavedAudienceGender,
  logVisitorHit,
  submitVisitorLead,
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
  const [leadName, setLeadName] = useState('');
  const [leadContact, setLeadContact] = useState('');
  const [leadBusy, setLeadBusy] = useState(false);
  const [leadError, setLeadError] = useState<string | null>(null);
  const [leadSubmitted, setLeadSubmitted] = useState(() => {
    try {
      return localStorage.getItem('mammies_lead_saved') === 'true';
    } catch {
      return false;
    }
  });

  const handleSaveVisitorLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setLeadError(null);
    setLeadBusy(true);
    try {
      const res = await submitVisitorLead({
        contactInput: leadContact,
        name: leadName,
        source: 'home_gift_banner',
      });
      if (!res.ok) {
        setLeadError(res.errorAr || 'يرجى كتابة رقم واتساب أو بريد إلكتروني صحيح.');
        return;
      }
      try {
        localStorage.setItem('mammies_lead_saved', 'true');
      } catch {}
      setLeadSubmitted(true);
    } catch {
      setLeadError('تعذر حفظ البيانات حالياً، يرجى المحاولة مرة أخرى.');
    } finally {
      setLeadBusy(false);
    }
  };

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
  const validApkUrl = normalizeApkDownloadUrl(appConfig.androidApkUrl);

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

  // My Orange SVG Circular Ring Status Values
  const trialTotalHours = appConfig.freeTrialHours || 24;
  const gaugeProgress = isPaidPlan
    ? 1
    : user
    ? Math.max(0, Math.min(1, trialRemainingHours / Math.max(1, trialTotalHours)))
    : 1;
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - gaugeProgress);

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
      titleAr: 'رادار الأسرة والحماية',
      titleEn: 'Family Radar & Safety',
      descAr: 'متابعة موقع الأسرة، تنظيم وقت الشاشة، حظر التطبيقات، وتنبيهات الأمان الفورية.',
      descEn: 'Follow family location, screen limits, app locks, and instant SOS safety alerts.',
      metaAr: 'رادار الأسرة المباشر',
      metaEn: 'Family Radar',
      icon: Radar,
    },
    clinic: {
      tab: 'clinic',
      titleAr: 'الطبيبة والاستشارات',
      titleEn: 'Smart Clinic AI',
      descAr: 'د. مريم لطب الأطفال والتربية وأ. سلمى للدعم الأسري — متاح بدون تسجيل دخول.',
      descEn: 'Dr. Mariam pediatric AI & Ms. Salma family guide — available without login.',
      metaAr: 'متاح بدون تسجيل',
      metaEn: 'Open Access',
      icon: Stethoscope,
    },
    kids: {
      tab: 'kids',
      titleAr: 'نصائح التربية والأطفال',
      titleEn: 'Parenting Tips & Kids',
      descAr: 'دليل حل العناد وشجار الإخوة، لوحة النجوم، والمصحف المعلم مجاناً بدون تسجيل.',
      descEn: 'Behavior plans, star rewards board, and Quran memorization with no login.',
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
      titleAr: 'متجر ماميز (Mammies) وباقات Pro',
      titleEn: 'Mammies Store & Pro',
      descAr: 'الاشتراكات الشهرية والسنوية، الدفع بالمحافظ وفوري والفيزا.',
      descEn: 'Monthly & yearly plans with Egyptian wallets, Fawry, and cards.',
      metaAr: 'باقات الأسرة',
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
    <section className="py-2.5 sm:py-3.5 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-3 sm:space-y-3.5 overflow-x-clip">
      {/* Owner Live Announcement Strip */}
      {appConfig.announcementActive && (appConfig.announcementTitle || appConfig.announcementBody) && (
        <div className="p-3 sm:px-5 rounded-2xl bg-[#111114] text-white border border-[#FF7900]/45 flex items-start sm:items-center gap-3 shadow-sm">
          <span className="w-8 h-8 rounded-xl bg-[#FF7900]/15 border border-[#FF7900]/35 flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4 text-[#FF7900]" strokeWidth={2.3} />
          </span>
          <div className="min-w-0 space-y-0.5">
            {appConfig.announcementTitle && (
              <div className="text-xs sm:text-sm font-black text-[#FF7900]">{appConfig.announcementTitle}</div>
            )}
            {appConfig.announcementBody && (
              <p className="text-xs text-neutral-200 leading-snug">{appConfig.announcementBody}</p>
            )}
          </div>
        </div>
      )}

      {/* 1. Top Page Header Banner ("هيدر أعلى الصفحة") — Compact Vertical Height + Bold Readable Type */}
      <div className="rounded-2xl sm:rounded-3xl orange-luxury-card px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={appIconMark}
              alt={isAr ? 'شعار تطبيق ماميز' : 'Mammies App Logo'}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl object-cover ring-2 ring-[#FF7900]/65 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-black leading-tight">
                <span className="text-[#FF7900]">
                  {isAr ? 'تطبيق ماميز · منصة الأسرة' : 'Mammies Family Platform'}
                </span>
                <span aria-hidden="true" className="text-neutral-500">·</span>
                <span className={isOnline ? 'text-neutral-100' : 'text-amber-300'}>
                  {isOnline ? (isAr ? 'متصل وجاهز' : 'Online') : isAr ? 'أوفلاين' : 'Offline'}
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white mt-0.5 leading-tight [text-wrap:balance]">
                {isAr
                  ? firstName
                    ? `أهلاً بكِ يا ${firstName} في ماميز`
                    : 'أهلاً بكِ في ماميز لرعاية وأمان الأسرة'
                  : firstName
                  ? `Welcome back, ${firstName}`
                  : 'Welcome to Mammies Family Care'}
              </h1>
            </div>
          </div>

          {/* Compact Right Account / Trial Gauge Strip */}
          <div className="flex items-center justify-between md:justify-end gap-3 px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white/8 border border-white/15 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="relative w-10 h-10 flex items-center justify-center shrink-0">
                <svg className="w-10 h-10 -rotate-90" viewBox="0 0 52 52" aria-hidden="true">
                  <circle
                    cx="26"
                    cy="26"
                    r={ringRadius}
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="4.5"
                    fill="none"
                  />
                  <circle
                    cx="26"
                    cy="26"
                    r={ringRadius}
                    stroke="#FF7900"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringDashOffset}
                  />
                </svg>
                <span className="absolute text-[11px] font-black text-white tabular-nums">
                  {isPaidPlan ? 'PRO' : user ? `${trialRemainingHours}h` : `${trialTotalHours}h`}
                </span>
              </div>

              <div className="min-w-0 leading-tight">
                <div className="text-xs font-black text-[#FF7900]">
                  {isPaidPlan
                    ? isAr
                      ? 'الباقة المفعلة'
                      : 'Active Plan'
                    : user && isTrialExpired
                    ? isAr
                      ? 'انتهت التجربة'
                      : 'Trial Ended'
                    : isAr
                    ? 'تجربة مجانية'
                    : 'Free Trial'}
                </div>
                <div className="text-sm sm:text-base font-black text-white whitespace-nowrap">
                  {isPaidPlan
                    ? isAr
                      ? 'حماية الأسرة مفعلة'
                      : 'Protection Active'
                    : user && isTrialExpired
                    ? isAr
                      ? 'جددي باقتك الآن'
                      : 'Upgrade Now'
                    : user
                    ? isAr
                      ? `متبقي ${trialRemainingHours} ساعة`
                      : `${trialRemainingHours}h left`
                    : isAr
                    ? `${trialTotalHours} ساعة مجاناً`
                    : `${trialTotalHours}h Free`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectTab(isPaidPlan ? 'radar' : 'store')}
              className="min-h-[40px] px-3.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {isPaidPlan
                ? isAr
                  ? 'رادار الأسرة'
                  : 'Family Radar'
                : isAr
                ? 'الباقات'
                : 'Plans'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Quick App Introduction Card ("بطاقة تعريف سريعة للتطبيق") — Sleek Compact Height + Bold Readable Type */}
      <div className="rounded-2xl sm:rounded-3xl orange-surface-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
            <div className="space-y-2">
              <div className="text-xs sm:text-sm font-black text-[#FF7900] tracking-wide">
                {isAr ? 'تعريف سريع بالتطبيق' : 'Quick App Overview'}
              </div>
              <h2 className="text-lg sm:text-2xl font-black tracking-tight text-[#111114] dark:text-white leading-snug [text-wrap:balance]">
                {isAr
                  ? 'كل أدوات أمان الأسرة والتربية والرعاية الطبية في مكان واحد'
                  : 'All Family Safety, Parenting & Pediatric Care Tools in One Place'}
              </h2>
              <p className="text-sm sm:text-base font-bold leading-snug text-neutral-700 dark:text-neutral-200">
                {isAr
                  ? 'رادار الأسرة المباشر، واستشارات د. مريم وأ. سلمى الفورية، ودليل التربية والمصحف المعلم ويوميات الرضيع بواجهة سهلة.'
                  : 'Live Family Radar, instant AI medical and parenting guidance, kids Quran, and daily baby logs in one place.'}
              </p>

              {/* 3 Compact Horizontal Highlights (Never stacks 3-tall on mobile) */}
              <div className="grid grid-cols-3 gap-2 pt-0.5">
                <div className="py-2 px-2 sm:px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200/90 dark:border-white/10 text-center">
                  <div className="text-xs sm:text-sm font-black text-[#111114] dark:text-white truncate">
                    {isAr ? 'رادار الأسرة' : 'Family Radar'}
                  </div>
                  <div className="hidden sm:block text-[11px] font-bold text-neutral-600 dark:text-neutral-300 mt-0.5 truncate">
                    {isAr ? 'أمان ومتابعة مباشرة' : 'Live protection'}
                  </div>
                </div>
                <div className="py-2 px-2 sm:px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200/90 dark:border-white/10 text-center">
                  <div className="text-xs sm:text-sm font-black text-[#111114] dark:text-white truncate">
                    {isAr ? 'الطبيبة الذكية' : 'Smart Clinic'}
                  </div>
                  <div className="hidden sm:block text-[11px] font-bold text-neutral-600 dark:text-neutral-300 mt-0.5 truncate">
                    {isAr ? 'استشارات 24 ساعة' : '24/7 guidance'}
                  </div>
                </div>
                <div className="py-2 px-2 sm:px-3 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200/90 dark:border-white/10 text-center">
                  <div className="text-xs sm:text-sm font-black text-[#111114] dark:text-white truncate">
                    {isAr ? 'التربية والرضيع' : 'Kids & Baby'}
                  </div>
                  <div className="hidden sm:block text-[11px] font-bold text-neutral-600 dark:text-neutral-300 mt-0.5 truncate">
                    {isAr ? 'دخول فوري مجاني' : 'Instant access'}
                  </div>
                </div>
              </div>
            </div>

            {/* Symmetrical Compact Action Grid (Featured Primary: رادار الأسرة) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => onSelectTab('radar')}
                className="col-span-2 sm:col-span-1 min-h-[44px] px-3 py-2 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-sm sm:text-base font-black transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Radar className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" strokeWidth={2.35} />
                <span>{isAr ? 'رادار الأسرة' : 'Family Radar'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('clinic')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white text-sm sm:text-base font-black transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Stethoscope className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>{isAr ? 'الطبيبة الذكية' : 'Smart Doctor'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('kids')}
                className="min-h-[44px] px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-300 dark:border-white/15 text-[#111114] dark:text-white text-sm sm:text-base font-black transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>{isAr ? 'نصائح التربية' : 'Parenting Tips'}</span>
              </button>
            </div>
          </div>

          {/* Right/End Compact Blended Visual Card */}
          <div
            data-slot="hero-visual-slot"
            className="lg:col-span-4 relative h-[96px] sm:h-[130px] lg:h-auto lg:min-h-full bg-[#111114] border-t lg:border-t-0 lg:border-s border-neutral-200 dark:border-white/10"
          >
            {!heroImgFailed ? (
              <>
                <img
                  src={familyRadarHeroImg}
                  alt={isAr ? 'رادار أمان الأسرة ومشاركة الموقع المباشر عبر برج الاتصالات وموجات الإشارة' : 'Family safety radar with communication tower and signal waves'}
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover block"
                  referrerPolicy="no-referrer"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111114]/70 via-transparent to-transparent" />
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-2">
                <Sparkles className="w-8 h-8 text-[#FF7900]" strokeWidth={2.25} />
                <span className="text-sm font-bold text-neutral-200">
                  {isAr ? 'ماميز — رعاية وأمان الأسرة' : 'Mammies Family Care'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. Symmetrical 4-Tile Quick Actions Bar (Zero Orphan Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={handleInstallAction}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[76px]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">
              {isInstalled ? (isAr ? 'خيارات التثبيت' : 'Install Options') : isAr ? 'تثبيت التطبيق' : 'Install App'}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'على شاشة الهاتف' : 'Add to home screen'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('store')}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[76px]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">{isAr ? 'الباقات والاشتراك' : 'Plans & Pro'}</div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? `من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر` : `From ${appConfig.plan1DevicePriceEgp || 99} EGP`}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenQrModal}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[76px]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">{isAr ? 'مشاركة QR' : 'Share QR'}</div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'مسح بكاميرا الهاتف' : 'Scan to open'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[76px]"
        >
          <span className="w-10 h-10 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            {copied ? (
              <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.25} />
            ) : (
              <Copy className="w-5 h-5" strokeWidth={2.25} />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">
              {copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الرابط' : 'Copy Link'}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'مشاركة سريعة للأسرة' : 'Share with family'}
            </div>
          </div>
        </button>
      </div>

      {/* Dedicated Full-Width Android App Strip (Only when APK link configured — keeps 4-tile grid balanced) */}
      {validApkUrl && (
        <div className="rounded-2xl bg-[#111114] text-white border border-[#FF7900]/35 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black text-white">
                {isAr ? 'نسخة تطبيق ماميز للأندرويد متاحة للتنزيل المباشر' : 'Mammies Android App Available for Direct Download'}
              </div>
              <div className="text-[11px] text-neutral-400">
                {isAr ? 'حمّلي التطبيق على هاتفكِ أو هواتف الأسرة بضغطة واحدة' : 'Install directly on Android phones'}
              </div>
            </div>
          </div>
          <a
            href={validApkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black flex items-center justify-center gap-2 transition shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تنزيل للأندرويد' : 'Download Android'}</span>
          </a>
        </div>
      )}

      {/* 4. Symmetrical Core Family Workspaces ("أقسام التطبيق الرئيسية") */}
      <div id="app-sections" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-xl font-black text-[#111114] dark:text-white">
            {isAr ? 'أقسام التطبيق الرئيسية' : 'Core App Sections'}
          </h2>
          <span className="text-xs font-extrabold text-[#FF7900]">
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
                className="group text-start p-5 rounded-2xl orange-surface-card hover:border-[#FF7900] transition duration-200 flex flex-col justify-between gap-4 cursor-pointer h-full min-h-[172px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="w-11 h-11 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={2.25} />
                  </span>
                  <ArrowIcon className="w-5 h-5 text-neutral-400 group-hover:text-[#FF7900] transition shrink-0" strokeWidth={2.25} />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold text-[#FF7900]">
                    {isAr ? item.metaAr : item.metaEn}
                  </div>
                  <h3 className="text-base font-black text-[#111114] dark:text-white leading-snug">
                    {isAr ? item.titleAr : item.titleEn}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                    {isAr ? item.descAr : item.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Unified Trial Access & Visitor Lead Split Grid (Balanced Proportions) */}
      {(!isPaidPlan || !user) && (
        <div className={`grid grid-cols-1 ${!user && !isPaidPlan ? 'lg:grid-cols-12' : ''} gap-4 items-stretch`}>
          {!isPaidPlan && (
            <div
              className={`${
                !user ? 'lg:col-span-5' : ''
              } rounded-3xl orange-surface-card p-5 sm:p-6 flex flex-col justify-between gap-5`}
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
                  <Clock className="w-4 h-4 shrink-0" strokeWidth={2.3} />
                  <span>
                    {user && isTrialExpired
                      ? isAr
                        ? 'انتهت تجربة الـ 24 ساعة المجانية'
                        : 'Your 24h Free Trial Has Ended'
                      : user
                      ? isAr
                        ? `تجربتكِ المجانية سارية · متبقي ${trialRemainingHours} ساعة`
                        : `Free Trial Active · ${trialRemainingHours}h left`
                      : isAr
                      ? 'دخول فوري بدون تسجيل'
                      : 'Instant Guest Access'}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white leading-snug">
                  {user && isTrialExpired
                    ? isAr
                      ? 'اشتركي في باقات ماميز لحفظ سجلات الأسرة وتفعيل رادار الأسرة'
                      : 'Upgrade to Mammies Pro to unlock full Family Radar'
                    : isAr
                    ? 'جربي رادار الأسرة والطبيبة مجاناً أو سجلي بـ Google لحفظ السجلات'
                    : 'Try Family Radar & Smart Clinic free or sign in with Google'}
                </h2>
                <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#FF7900]" />
                    <span>{isAr ? 'آمن ومشفر للأسرة' : 'Safe & encrypted'}</span>
                  </span>
                  <span>·</span>
                  <span>{isAr ? `الباقات تبدأ من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر` : `From ${appConfig.plan1DevicePriceEgp || 99} EGP/mo`}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {!user ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await signInWithGoogle();
                    }}
                    disabled={authLoading}
                    className="flex-1 min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>{authLoading ? (isAr ? 'جارٍ الدخول...' : 'Wait...') : (isAr ? 'دخول بـ Google لحفظ السجل' : 'Sign in with Google')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectTab(isTrialExpired ? 'store' : 'radar')}
                    className="flex-1 min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Crown className="w-4 h-4 shrink-0" />
                    <span>
                      {isTrialExpired
                        ? isAr
                          ? 'الترقية والاشتراك الآن'
                          : 'Upgrade Plan Now'
                        : isAr
                        ? 'فتح رادار الأسرة'
                        : 'Open Family Radar'}
                    </span>
                  </button>
                )}

                <a
                  href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                    'السلام عليكم، أستفسر عن تطبيق ماميز (Mammies) قبل الاشتراك'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white font-black text-xs flex items-center justify-center gap-1.5 transition shrink-0"
                >
                  <MessageCircle className="w-4 h-4 text-[#FF7900]" />
                  <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                </a>
              </div>
            </div>
          )}

          {!user && (
            <div className="lg:col-span-7 rounded-3xl orange-luxury-card p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-[#FF7900] text-xs font-black">
                    <Sparkles className="w-4 h-4 text-[#FF7900]" strokeWidth={2.35} />
                    <span>{isAr ? 'هدية الترحيب · تجربة 24 ساعة مجانية' : 'Welcome Gift · 24h Free Trial'}</span>
                  </div>
                  <h2 className="text-base sm:text-lg font-black tracking-tight text-white leading-snug">
                    {isAr
                      ? 'سجّلي رقم الواتساب أو بريدكِ لاستلام رابط التفعيل في ثوانٍ'
                      : 'Leave your WhatsApp or email to receive your free 24h access link'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectTab('radar')}
                  className="min-h-[40px] px-4 rounded-xl orange-luxury-subcard text-white font-black text-xs transition flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center whitespace-nowrap"
                >
                  <Radar className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                  <span>{isAr ? 'رادار الأسرة' : 'Family Radar'}</span>
                </button>
              </div>

              {leadSubmitted ? (
                <div className="p-3.5 rounded-2xl bg-white/10 border border-[#FF7900]/45 text-white text-xs sm:text-sm font-bold flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#FF7900] shrink-0" />
                  <span>
                    {isAr
                      ? 'تم تسجيل بياناتك بنجاح! يمكنكِ تصفح كل الأقسام الآن أو التواصل عبر واتساب في أي وقت.'
                      : 'Saved! You can explore all sections right away.'}
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSaveVisitorLead} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={leadName}
                    onChange={(e) => setLeadName(e.target.value)}
                    placeholder={isAr ? 'الاسم (اختياري)' : 'Name (optional)'}
                    className="sm:col-span-3 min-h-[44px] px-3.5 rounded-xl bg-white/8 border border-white/15 text-white placeholder:text-neutral-400 text-xs focus:outline-none focus:border-[#FF7900]"
                  />
                  <input
                    type="text"
                    required
                    value={leadContact}
                    onChange={(e) => {
                      setLeadContact(e.target.value);
                      if (leadError) setLeadError(null);
                    }}
                    placeholder={isAr ? 'رقم الواتساب أو البريد الإلكتروني' : 'WhatsApp number or email'}
                    dir="auto"
                    className="sm:col-span-5 min-h-[44px] px-3.5 rounded-xl bg-white/8 border border-white/15 text-white placeholder:text-neutral-400 text-xs focus:outline-none focus:border-[#FF7900]"
                  />
                  <button
                    type="submit"
                    disabled={leadBusy}
                    className="sm:col-span-4 min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <span>{leadBusy ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : (isAr ? 'احفظي لي التنبيه مجاناً' : 'Save Free Access')}</span>
                  </button>
                </form>
              )}

              {leadError && (
                <p className="text-xs font-bold text-amber-300">{leadError}</p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Optional Quick Audience Role Selector */}
      {(audienceGender === 'unspecified' || roleSavedFeedback) && (
        <div className="rounded-2xl orange-surface-card p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {roleSavedFeedback ? (
            <div className="flex items-center gap-2 text-sm font-black text-[#FF7900]">
              <Check className="w-5 h-5" />
              <span>
                {isAr
                  ? 'تم حفظ اختيارك وتخصيص النصائح والخدمات لتناسب اهتماماتك.'
                  : 'Preference saved! Tips and guidance are now tailored for you.'}
              </span>
            </div>
          ) : (
            <>
              <div className="text-xs sm:text-sm font-bold text-[#111114] dark:text-neutral-100">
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
                  className="min-h-[42px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white text-xs sm:text-sm font-black transition cursor-pointer"
                >
                  {isAr ? 'أب / رجل' : 'Father / Man'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};
