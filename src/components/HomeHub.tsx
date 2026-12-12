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
  MapPin,
  ShieldOff,
  BellRing,
  NotebookPen,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { DeviceInfo, normalizeApkDownloadUrl } from '../utils/pwa-utils';
import { useFirebase } from '../contexts/FirebaseContext';
import { AppTab } from './BottomNavBar';
import {
  getSavedAudienceGender,
  setSavedAudienceGender,
  submitVisitorLead,
  AudienceGender,
} from '../utils/visitorTracking';
import familyRadarHeroImg from '../assets/images/family_radar_hero_1795537661725.jpg';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';

export type RadarSubTab = 'monitor' | 'geofence' | 'screentime' | 'pair';

interface HomeHubProps {
  language: Language;
  theme: Theme;
  deviceInfo: DeviceInfo;
  isInstallable: boolean;
  isInstalled: boolean;
  isOnline: boolean;
  appUrl: string;
  onSelectTab: (tab: AppTab) => void;
  onOpenRadarFeature?: (subTab: RadarSubTab) => void;
  onOpenInstallModal: () => void;
  onOpenQrModal: () => void;
  onOpenAdminPortal: () => void;
  onInstall?: () => Promise<'accepted' | 'dismissed' | 'unsupported'>;
}

function getArabicGreetingPrefix(): string {
  try {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'صباح الخير';
    if (hour >= 12 && hour < 17) return 'أهلاً بكِ';
    return 'مساء الخير';
  } catch {
    return 'أهلاً بكِ';
  }
}

export const HomeHub: React.FC<HomeHubProps> = ({
  language,
  isInstallable,
  isInstalled,
  isOnline,
  appUrl,
  onSelectTab,
  onOpenRadarFeature,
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
    openAuthModal,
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

  const openRadarAt = (subTab: RadarSubTab) => {
    if (onOpenRadarFeature) {
      onOpenRadarFeature(subTab);
    } else {
      onSelectTab('radar');
    }
  };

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
    setTimeout(() => setRoleSavedFeedback(false), 3200);
  };

  const firstName = userProfile?.displayName?.split(' ')[0];
  const greetingPrefix = getArabicGreetingPrefix();
  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;
  const rawWa = (appConfig.customerServiceWhatsapp || '201220711637').replace(/[^0-9]/g, '');
  const cleanWa = rawWa.startsWith('01') && rawWa.length === 11 ? `2${rawWa}` : rawWa || '201220711637';
  const isFreePromo = appConfig.freeLaunchPromoEnabled !== false;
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
  const gaugeProgress = isFreePromo || isPaidPlan
    ? 1
    : user
    ? Math.max(0, Math.min(1, trialRemainingHours / Math.max(1, trialTotalHours)))
    : 1;
  const ringRadius = 21;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCircumference * (1 - gaugeProgress);

  // 8 My Orange Circular/Square Feature Tiles showcasing Child Phone Control + Core Family Services
  const radarCapabilityTiles: Array<{
    id: string;
    titleAr: string;
    titleEn: string;
    subAr: string;
    subEn: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    action: () => void;
    highlight?: boolean;
  }> = [
    {
      id: 'gps',
      titleAr: 'تحديد موقع لحظي',
      titleEn: 'Live Location',
      subAr: 'اطمئني عليه الآن',
      subEn: 'Real-time GPS',
      icon: MapPin,
      action: () => openRadarAt('monitor'),
      highlight: true,
    },
    {
      id: 'screentime',
      titleAr: 'حظر وقت الشاشة',
      titleEn: 'Screen Lock',
      subAr: 'ساعات يومية وقفل',
      subEn: 'Daily usage limits',
      icon: Clock,
      action: () => openRadarAt('screentime'),
    },
    {
      id: 'apps',
      titleAr: 'حظر التطبيقات',
      titleEn: 'Block Apps',
      subAr: 'منع الألعاب والروابط',
      subEn: 'Restrict games',
      icon: ShieldOff,
      action: () => openRadarAt('screentime'),
    },
    {
      id: 'sos',
      titleAr: 'استغاثة فورية SOS',
      titleEn: 'Instant SOS',
      subAr: 'تنبيه طوارئ وصوت',
      subEn: 'Emergency alarm',
      icon: BellRing,
      action: () => openRadarAt('monitor'),
      highlight: true,
    },
    {
      id: 'checkin',
      titleAr: 'اطمئني على هاتفه',
      titleEn: 'Phone Status',
      subAr: 'الشحن ورنين الهاتف',
      subEn: 'Battery & ring',
      icon: Smartphone,
      action: () => openRadarAt('monitor'),
    },
    {
      id: 'geofence',
      titleAr: 'المناطق الآمنة',
      titleEn: 'Safe Zones',
      subAr: 'البيت والمدرسة',
      subEn: 'Home & school',
      icon: ShieldCheck,
      action: () => openRadarAt('geofence'),
    },
    {
      id: 'pair',
      titleAr: 'كود الربط السريع',
      titleEn: 'Quick QR Pair',
      subAr: 'ربط في 30 ثانية',
      subEn: 'Link in seconds',
      icon: QrCode,
      action: () => openRadarAt('pair'),
      highlight: true,
    },
    {
      id: 'clinic',
      titleAr: 'الطبيبة والتربية',
      titleEn: 'Clinic & Kids',
      subAr: 'استشارات 24 ساعة',
      subEn: '24/7 AI doctors',
      icon: Stethoscope,
      action: () => onSelectTab('clinic'),
    },
  ];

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
      titleAr: 'رادار الأسرة ومدير الهواتف',
      titleEn: 'Family Radar & Child Phone Manager',
      descAr: 'اطمئني على أولادك لحظة بلحظة: تحديد الموقع، حظر التطبيقات، وقت الشاشة، واستغاثة SOS.',
      descEn: 'Follow family location, screen limits, app locks, and instant SOS safety alerts.',
      metaAr: 'رادار الأسرة المباشر',
      metaEn: 'Family Radar',
      icon: Radar,
    },
    agenda: {
      tab: 'agenda',
      titleAr: 'أجندة ومذكرة الأسرة',
      titleEn: 'Family Agenda & Journal',
      descAr: 'صندوق مستقل لكل فرد: سجلات التربية والسلوكيات، سطور الأحداث، وأرشيف الذكريات.',
      descEn: 'One box per family member: behavior logs, daily lines, and searchable memory archive.',
      metaAr: 'صندوق لكل فرد',
      metaEn: 'Family Archive',
      icon: NotebookPen,
    },
    clinic: {
      tab: 'clinic',
      titleAr: 'الطبيبة والاستشارات الذكية',
      titleEn: 'Smart Clinic AI',
      descAr: 'د. مريم لطب الأطفال والتربية وأ. سلمى للدعم الأسري — متاح مجاناً بدون تسجيل.',
      descEn: 'Dr. Mariam pediatric AI & Ms. Salma family guide — open free access.',
      metaAr: 'د. مريم وأ. سلمى',
      metaEn: '24/7 Free AI',
      icon: Stethoscope,
    },
    kids: {
      tab: 'kids',
      titleAr: 'نصائح التربية والمصحف المعلم',
      titleEn: 'Parenting Tips & Quran',
      descAr: 'دليل حل العناد وشجار الإخوة، لوحة النجوم، والمصحف المعلم للأطفال.',
      descEn: 'Behavior plans, star rewards board, and Quran memorization.',
      metaAr: 'تربية + قرآن',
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
      titleAr: 'الباقات والعضوية',
      titleEn: 'Plans & Membership',
      descAr: isFreePromo
        ? 'جميع الباقات والمزايا مفتوحة مجاناً بالكامل بمناسبة الإصدار الجديد.'
        : 'الاشتراكات الشهرية وباقات حماية هواتف الأبناء.',
      descEn: isFreePromo ? 'All features are completely free during launch.' : 'Family protection plans.',
      metaAr: isFreePromo ? 'مجاناً 100%' : 'باقات الأسرة',
      metaEn: isFreePromo ? '100% Free' : 'Family Plans',
      icon: Crown,
    },
  };

  const configuredOrderRaw =
    appConfig.activeServicesOrder && appConfig.activeServicesOrder.length > 0
      ? appConfig.activeServicesOrder
      : ['radar', 'agenda', 'clinic', 'kids', 'baby'];

  const configuredOrder = configuredOrderRaw.includes('agenda')
    ? configuredOrderRaw
    : ['radar', 'agenda', ...configuredOrderRaw.filter((id) => id !== 'radar')];

  const quickDestinations = configuredOrder
    .map((id) => servicesMap[id])
    .filter(Boolean);

  return (
    <section className="py-2.5 sm:py-3.5 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-3 sm:space-y-3.5 overflow-x-clip">
      {/* 1. Compact My Orange Greeting Header Strip (تحية المشترك بأعلى الشاشة) */}
      <div className="rounded-2xl sm:rounded-3xl orange-luxury-card px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={appIconMark}
              alt={isAr ? 'شعار تطبيق ماميز' : 'Mammies App Logo'}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full object-cover ring-2 ring-[#FF7900] shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm font-black leading-tight">
                <span className="text-[#FF7900]">
                  {isAr ? 'ماميز · رادار الأسرة ومدير هواتف الأبناء' : 'Mammies · Family Radar & Phone Manager'}
                </span>
                <span aria-hidden="true" className="text-neutral-500">·</span>
                <span className={isOnline ? 'text-neutral-100' : 'text-amber-300'}>
                  {isOnline ? (isAr ? 'متصل' : 'Online') : isAr ? 'أوفلاين' : 'Offline'}
                </span>
              </div>
              <h1 className="text-base sm:text-xl font-black tracking-tight text-white mt-0.5 leading-tight [text-wrap:balance]">
                {isAr
                  ? firstName
                    ? `${greetingPrefix} يا ${firstName} — إزيك النهارده؟`
                    : `${greetingPrefix} يا ماما — إزيك النهارده؟`
                  : firstName
                  ? `Hello, ${firstName}!`
                  : 'Hello Mom — Welcome to Mammies'}
              </h1>
            </div>
          </div>

          {/* Right Compact My Orange Ring Gauge */}
          <div className="flex items-center justify-between md:justify-end gap-3 px-3 py-1.5 sm:px-4 sm:py-2 rounded-2xl bg-white/8 border border-white/15 shrink-0">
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
                <span className="absolute text-[10px] font-black text-white tabular-nums">
                  {isFreePromo ? (isAr ? 'مجاني' : 'FREE') : isPaidPlan ? 'PRO' : user ? `${trialRemainingHours}h` : `${trialTotalHours}h`}
                </span>
              </div>

              <div className="min-w-0 leading-tight">
                <div className="text-[11px] sm:text-xs font-black text-[#FF7900]">
                  {isFreePromo
                    ? isAr
                      ? 'بمناسبة الإصدار الجديد'
                      : 'Launch Special'
                    : isPaidPlan
                    ? isAr
                      ? 'الباقة المفعلة'
                      : 'Active Plan'
                    : isAr
                    ? 'تجربة مجانية'
                    : 'Free Trial'}
                </div>
                <div className="text-xs sm:text-sm font-black text-white whitespace-nowrap">
                  {isFreePromo
                    ? isAr
                      ? 'كل المزايا مجاناً 100%'
                      : 'All Features 100% Free'
                    : isPaidPlan
                    ? isAr
                      ? 'حماية الأسرة مفعلة'
                      : 'Protection Active'
                    : user && isTrialExpired
                    ? isAr
                      ? 'باقات الحماية'
                      : 'Plans'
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
              onClick={() => openRadarAt('pair')}
              className="min-h-[40px] px-3.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition cursor-pointer whitespace-nowrap shrink-0"
            >
              {isAr ? 'اربطي هاتف' : 'Pair Phone'}
            </button>
          </div>
        </div>
      </div>

      {/* 2. Compact Instant Announcement / Launch Promo Strip (بوكس الإعلان الفوري — سطرين أنيقين لا يأخذ نصف الشاشة) */}
      {(appConfig.announcementActive || isFreePromo) && (
        <div className="rounded-2xl bg-[#FFF4EB] dark:bg-[#18181B] border border-[#FF7900]/45 px-3.5 py-2 sm:px-5 sm:py-2.5 flex items-center justify-between gap-2.5 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[#FF7900] text-white flex items-center justify-center shrink-0">
              <Megaphone className="w-4 h-4" strokeWidth={2.35} />
            </span>
            <div className="min-w-0 text-xs sm:text-sm leading-snug">
              <strong className="font-black text-[#FF7900] me-1.5">
                {appConfig.announcementActive && appConfig.announcementTitle
                  ? appConfig.announcementTitle
                  : isAr
                  ? 'عرض التحديث الجديد:'
                  : 'New Release Offer:'}
              </strong>
              <span className="font-bold text-[#111114] dark:text-neutral-100">
                {appConfig.announcementActive && appConfig.announcementBody
                  ? appConfig.announcementBody
                  : isAr
                  ? `عرض إطلاق مجاني مؤقت بمناسبة الإصدار الجديد (بدلاً من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر) لكل المزايا وربط الهواتف!`
                  : `Limited-time free launch period (reg. ${appConfig.plan1DevicePriceEgp || 99} EGP/mo) for all features and child phone links!`}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openRadarAt('pair')}
            className="min-h-[36px] px-3 rounded-xl bg-[#111114] dark:bg-[#FF7900] hover:opacity-90 text-white text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            {isAr ? 'جرّبي مجاناً' : 'Try Free'}
          </button>
        </div>
      )}

      {/* 3. Hero Card: رادار الأسرة ومدير هواتف الأبناء + توضيح خطوات الربط بسلاسة */}
      <div className="rounded-2xl sm:rounded-3xl orange-surface-card overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
            <div className="space-y-1.5">
              <div className="text-xs sm:text-sm font-black text-[#FF7900]">
                {isAr ? 'الخدمة الرئيسية في ماميز' : 'Core Family Shield'}
              </div>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[#111114] dark:text-white leading-snug [text-wrap:balance]">
                {isAr
                  ? 'رادار الأسرة ومدير هواتف الأبناء'
                  : 'Family Radar & Child Phone Manager'}
              </h2>
              <p className="text-sm sm:text-base font-bold leading-snug text-neutral-700 dark:text-neutral-200">
                {isAr
                  ? 'اطمئني على أولادكِ من هاتفكِ لحظة بلحظة: تحديد الموقع المباشر، حظر التطبيقات، تنظيم وقت الشاشة، واستغاثة SOS — بالإضافة للطبيبة الذكية والتربية والرضيع.'
                  : 'Follow your kids safely in real time: GPS tracking, app blocking, screen time lock, and SOS alerts, plus AI clinic & parenting tools.'}
              </p>

              {/* Smooth 3-Step Pairing Guide Inline */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openRadarAt('pair')}
                  className="py-2 px-2 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-200 dark:border-white/10 text-center cursor-pointer transition"
                >
                  <div className="text-[11px] sm:text-xs font-black text-[#FF7900]">1. كود الأسرة</div>
                  <div className="text-[11px] sm:text-xs font-bold text-[#111114] dark:text-white truncate mt-0.5">
                    {isAr ? 'استخرجي الكود هنا' : 'Get code'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openRadarAt('pair')}
                  className="py-2 px-2 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-200 dark:border-white/10 text-center cursor-pointer transition"
                >
                  <div className="text-[11px] sm:text-xs font-black text-[#FF7900]">2. ربط الهاتف</div>
                  <div className="text-[11px] sm:text-xs font-bold text-[#111114] dark:text-white truncate mt-0.5">
                    {isAr ? 'امسحي QR من ابنه' : 'Scan QR'}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openRadarAt('monitor')}
                  className="py-2 px-2 rounded-xl bg-[#F5F5F7] dark:bg-[#111114] hover:border-[#FF7900] border border-neutral-200 dark:border-white/10 text-center cursor-pointer transition"
                >
                  <div className="text-[11px] sm:text-xs font-black text-[#FF7900]">3. اطمئنان فوري</div>
                  <div className="text-[11px] sm:text-xs font-bold text-[#111114] dark:text-white truncate mt-0.5">
                    {isAr ? 'تابعي وتحكّمي مجاناً' : 'Live control'}
                  </div>
                </button>
              </div>
            </div>

            {/* Clean Primary CTAs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => openRadarAt('monitor')}
                className="min-h-[46px] px-4 py-2.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-sm sm:text-base font-black transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Radar className="w-5 h-5 shrink-0" strokeWidth={2.35} />
                <span>{isAr ? 'افتحي رادار الأسرة مجاناً' : 'Open Family Radar Free'}</span>
              </button>

              <button
                type="button"
                onClick={() => openRadarAt('pair')}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white text-sm sm:text-base font-black transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <QrCode className="w-5 h-5 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span>{isAr ? 'ابدئي ربط هاتف الطفل الآن' : 'Pair Child Phone Now'}</span>
              </button>
            </div>
          </div>

          {/* Right/End Compact Visual Card */}
          <div
            data-slot="hero-visual-slot"
            className="lg:col-span-4 relative h-[96px] sm:h-[130px] lg:h-auto lg:min-h-full bg-[#111114] border-t lg:border-t-0 lg:border-s border-neutral-200 dark:border-white/10"
          >
            {!heroImgFailed ? (
              <>
                <img
                  src={familyRadarHeroImg}
                  alt={isAr ? 'رادار الأسرة ومدير هواتف الأبناء عبر برج الاتصالات وموجات الإشارة' : 'Family safety radar with communication tower and signal waves'}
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
                  {isAr ? 'رادار الأسرة ومدير هواتف الأبناء' : 'Family Radar'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Above-the-Fold Quick WhatsApp / Email Free Activation Strip (Only for guests) */}
      {!user && (
        <div className="rounded-2xl sm:rounded-3xl orange-luxury-card p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1.5 text-[#FF7900] text-xs font-black">
                <Sparkles className="w-4 h-4 text-[#FF7900]" strokeWidth={2.35} />
                <span>
                  {isFreePromo
                    ? isAr
                      ? 'تفعيل سريع في 5 ثوانٍ · مجاناً بمناسبة الإصدار الجديد'
                      : '5-Second Activation · Free Launch Offer'
                    : isAr
                    ? 'هدية الترحيب · تجربة 24 ساعة مجانية'
                    : 'Welcome Gift · 24h Free Trial'}
                </span>
              </div>
              <h2 className="text-sm sm:text-base font-black tracking-tight text-white leading-snug">
                {isAr
                  ? 'سجّلي رقم الواتساب أو بريدكِ الآن لاستلام كود ربط هاتف طفلكِ فوراً'
                  : 'Enter your WhatsApp or email to receive your free pairing code instantly'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => openAuthModal()}
              className="min-h-[38px] px-3.5 rounded-xl orange-luxury-subcard text-white font-black text-xs transition flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-center whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>{isAr ? 'أو افتحي حساب كامل' : 'Full Free Account'}</span>
            </button>
          </div>

          {leadSubmitted ? (
            <div className="p-3 rounded-2xl bg-white/10 border border-[#FF7900]/45 text-white text-xs sm:text-sm font-bold flex items-center gap-2">
              <Check className="w-4 h-4 text-[#FF7900] shrink-0" />
              <span>
                {isAr
                  ? 'تم تسجيل بياناتكِ بنجاح! يمكنكِ تصفح كل الأقسام وتجربة رادار الأسرة مجاناً الآن.'
                  : 'Saved! You can explore all sections and test Family Radar free now.'}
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
                placeholder={isAr ? 'رقم الواتساب (مثال: 010...) أو الإيميل' : 'WhatsApp number or email'}
                dir="auto"
                className="sm:col-span-5 min-h-[44px] px-3.5 rounded-xl bg-white/8 border border-white/15 text-white placeholder:text-neutral-400 text-xs focus:outline-none focus:border-[#FF7900]"
              />
              <button
                type="submit"
                disabled={leadBusy}
                className="sm:col-span-4 min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <span>{leadBusy ? (isAr ? 'جارٍ الحفظ...' : 'Saving...') : (isAr ? 'ارسلي لي التفعيل مجاناً' : 'Get Free Access')}</span>
              </button>
            </form>
          )}

          {leadError && (
            <p className="text-xs font-bold text-amber-300">{leadError}</p>
          )}
        </div>
      )}

      {/* 4. Signature My Orange Circular & Square Feature Grid ("إمكانيات ربط هاتف الأبناء بخط عريض واضح") */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-xl font-black text-[#111114] dark:text-white">
            {isAr ? 'ماذا يقدم لكِ مدير هواتف الأبناء؟' : 'Child Phone Control Features'}
          </h2>
          <span className="text-xs sm:text-sm font-black text-[#FF7900]">
            {isAr ? 'مفتوحة مجاناً الآن' : 'All Unlocked Free'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {radarCapabilityTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.action}
                className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-3.5 sm:p-4 flex flex-col items-center text-center gap-2.5 transition cursor-pointer group"
              >
                <span
                  className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    tile.highlight
                      ? 'orange-luxury-accent text-white shadow-sm'
                      : 'bg-[#111114] dark:bg-white/10 text-[#FF7900]'
                  }`}
                >
                  <Icon className="w-6 h-6 sm:w-7 sm:h-7" strokeWidth={2.25} />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="text-sm sm:text-base font-black text-[#111114] dark:text-white leading-tight">
                    {isAr ? tile.titleAr : tile.titleEn}
                  </div>
                  <div className="text-xs font-bold text-neutral-600 dark:text-neutral-300 leading-tight">
                    {isAr ? tile.subAr : tile.subEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Symmetrical 4-Tile Quick Actions Bar (Zero Prices During Free Promo) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={handleInstallAction}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-3.5 text-start flex items-center gap-3 transition cursor-pointer min-h-[70px]"
        >
          <span className="w-10 h-10 rounded-full bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">
              {isInstalled ? (isAr ? 'خيارات التثبيت' : 'Install Options') : isAr ? 'تثبيت التطبيق' : 'Install App'}
            </div>
            <div className="text-xs font-bold text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'على شاشة الهاتف' : 'Add to home screen'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('store')}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-3.5 text-start flex items-center gap-3 transition cursor-pointer min-h-[70px]"
        >
          <span className="w-10 h-10 rounded-full bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">
              {isFreePromo ? (isAr ? 'الباقات مجاناً الآن' : 'Free Launch Plans') : isAr ? 'الباقات والاشتراك' : 'Plans & Pro'}
            </div>
            <div className="text-xs font-bold text-[#FF7900] truncate">
              {isFreePromo
                ? isAr
                  ? 'مفتوحة 100% مجاناً'
                  : '100% Free now'
                : isAr
                ? `من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر`
                : `From ${appConfig.plan1DevicePriceEgp || 99} EGP`}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenQrModal}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-3.5 text-start flex items-center gap-3 transition cursor-pointer min-h-[70px]"
        >
          <span className="w-10 h-10 rounded-full bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black truncate">{isAr ? 'مشاركة QR' : 'Share QR'}</div>
            <div className="text-xs font-bold text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'مسح بكاميرا الهاتف' : 'Scan to open'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-3.5 text-start flex items-center gap-3 transition cursor-pointer min-h-[70px]"
        >
          <span className="w-10 h-10 rounded-full bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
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
            <div className="text-xs font-bold text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'مشاركة سريعة للأسرة' : 'Share with family'}
            </div>
          </div>
        </button>
      </div>

      {/* Dedicated Full-Width Android App Strip (Only when APK link configured) */}
      {validApkUrl && (
        <div className="rounded-2xl bg-[#111114] text-white border border-[#FF7900]/35 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-black text-white">
                {isAr ? 'تطبيق ماميز للأندرويد متاح للتنزيل المباشر (وضع الأم + وضع الطفل)' : 'Mammies Android App Available for Direct Download'}
              </div>
              <div className="text-xs text-neutral-400">
                {isAr ? 'حمّلي التطبيق على هاتفكِ أو هاتف طفلكِ بضغطة واحدة مجاناً' : 'Install directly on Android phones'}
              </div>
            </div>
          </div>
          <a
            href={validApkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تنزيل للأندرويد' : 'Download Android'}</span>
          </a>
        </div>
      )}

      {/* Featured Family Agenda Banner */}
      <div className="rounded-2xl sm:rounded-3xl orange-surface-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 border-[#FF7900]/35">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <span className="w-11 h-11 rounded-2xl orange-luxury-accent text-white flex items-center justify-center shrink-0">
            <NotebookPen className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0 space-y-0.5">
            <div className="text-xs font-black text-[#FF7900]">
              {isAr ? 'ميزة جديدة للأسرة · صندوق خاص لكل فرد' : 'New Family Feature · One Box per Member'}
            </div>
            <h2 className="text-sm sm:text-base font-black text-[#111114] dark:text-white leading-snug">
              {isAr
                ? 'أجندة ومذكرة الأسرة — سجلات التربية والسلوكيات وأرشيف الأحداث للذكرى'
                : 'Family Agenda & Journal — Behavior Logs & Memories Archive'}
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'صندوق منظم لكل طفل ولكل فرد لكتابة سطور الأحداث، مواقف التربية، وكلام الأطفال الجميل في أرشيف دائم.'
                : 'Keep each child or family member’s parenting notes, quotes, and daily events neatly archived.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectTab('agenda')}
          className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer shrink-0 whitespace-nowrap"
        >
          <NotebookPen className="w-4 h-4 shrink-0" />
          <span>{isAr ? 'افتحي أجندة الأسرة' : 'Open Family Agenda'}</span>
        </button>
      </div>

      {/* 6. Symmetrical Core Family Workspaces ("أقسام التطبيق الشاملة") */}
      <div id="app-sections" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-xl font-black text-[#111114] dark:text-white">
            {isAr ? 'كل خدمات ماميز للأسرة' : 'All Mammies Family Services'}
          </h2>
          <span className="text-xs font-extrabold text-[#FF7900]">
            {isAr ? 'اختاري القسم المطلوب' : 'Choose a workspace'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {quickDestinations.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={`${item.tab}-${item.titleEn}`}
                type="button"
                onClick={() => onSelectTab(item.tab)}
                className="group text-start p-4 sm:p-5 rounded-2xl orange-surface-card hover:border-[#FF7900] transition duration-200 flex flex-col justify-between gap-3 cursor-pointer h-full min-h-[164px]"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="w-11 h-11 rounded-full bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={2.25} />
                  </span>
                  <ArrowIcon className="w-5 h-5 text-neutral-400 group-hover:text-[#FF7900] transition shrink-0" strokeWidth={2.25} />
                </div>

                <div className="space-y-1">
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

      {/* 7. Free Launch Access Banner (Full-Width Clean Card) */}
      {!isPaidPlan && (
        <div className="rounded-3xl orange-surface-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-black text-[#FF7900]">
              <Sparkles className="w-4 h-4 shrink-0" strokeWidth={2.3} />
              <span>
                {isFreePromo
                  ? isAr
                    ? 'فترة مجانية تماماً بمناسبة الإصدار الجديد'
                    : 'Free Launch Offer'
                  : user && isTrialExpired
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
              {isFreePromo
                ? isAr
                  ? 'فعّلي رادار الأسرة ومدير هواتف الأبناء مجاناً الآن — جرّبي ومش هتخسري!'
                  : 'Activate Family Radar & Child Phone Control free now!'
                : user && isTrialExpired
                ? isAr
                  ? 'اشتركي في باقات ماميز لحفظ سجلات الأسرة وتفعيل رادار الأسرة'
                  : 'Upgrade to Mammies Pro to unlock full Family Radar'
                : isAr
                ? 'جربي رادار الأسرة والطبيبة مجاناً أو سجلي لحفظ السجلات'
                : 'Try Family Radar & Smart Clinic free or sign in'}
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FF7900]" />
                <span>{isAr ? 'آمن ومشفر للأسرة' : 'Safe & encrypted'}</span>
              </span>
              <span>·</span>
              <span>
                {isFreePromo
                  ? isAr
                    ? `مجاناً الآن خلال فترة الإطلاق (بدلاً من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر)`
                    : `Free during launch (reg. ${appConfig.plan1DevicePriceEgp || 99} EGP/mo) — No card required`
                  : isAr
                  ? `الباقات تبدأ من ${appConfig.plan1DevicePriceEgp || 99} ج.م/شهر`
                  : `From ${appConfig.plan1DevicePriceEgp || 99} EGP/mo`}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!user ? (
              <button
                type="button"
                onClick={() => openAuthModal()}
                disabled={authLoading}
                className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>
                  {authLoading
                    ? isAr
                      ? 'جارٍ الدخول...'
                      : 'Wait...'
                    : isAr
                    ? 'فعّلي حسابكِ مجاناً الآن'
                    : 'Activate Free Account'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openRadarAt('pair')}
                className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <QrCode className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'ربط هاتف طفل مجاناً' : 'Pair Child Phone Free'}</span>
              </button>
            )}

            <a
              href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                'السلام عليكم، أستخدم تطبيق ماميز (Mammies) وأرغب في مساعدة سريعة في ربط الهاتف'
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shrink-0"
            >
              <MessageCircle className="w-4 h-4 text-[#FF7900]" />
              <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
            </a>
          </div>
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
