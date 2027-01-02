import React, { useState } from 'react';
import {
  Radar,
  BookOpen,
  Baby,
  Download,
  QrCode,
  Copy,
  Check,
  ArrowUpLeft,
  ArrowUpRight,
  Crown,
  ShieldCheck,
  Clock,
  Megaphone,
  Smartphone,
  MapPin,
  ShieldOff,
  BellRing,
  NotebookPen,
  ChevronDown,
  HelpCircle,
  Sparkles,
  Bell,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { DeviceInfo, normalizeApkDownloadUrl } from '../utils/pwa-utils';
import { useFirebase } from '../contexts/FirebaseContext';
import { AppTab } from './BottomNavBar';
import {
  getSavedAudienceGender,
  setSavedAudienceGender,
  AudienceGender,
} from '../utils/visitorTracking';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';
import heroFamilyRadarImg from '../assets/images/hero_family_radar_1798904398632.jpg';

export type RadarSubTab = 'monitor' | 'geofence' | 'screentime' | 'apps' | 'sos' | 'battery' | 'pair';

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

export const HomeHub: React.FC<HomeHubProps> = ({
  language,
  isInstallable,
  isInstalled,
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
    openAuthModal,
    authLoading,
  } = useFirebase();

  const isAr = language === 'ar';
  const [copied, setCopied] = useState(false);
  const [audienceGender, setAudienceGender] = useState<AudienceGender>(() => getSavedAudienceGender());
  const [roleSavedFeedback, setRoleSavedFeedback] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [quickTopicId, setQuickTopicId] = useState<'stubborn' | 'screentime' | 'baby' | 'agenda'>('stubborn');

  const openRadarAt = (subTab: RadarSubTab) => {
    if (onOpenRadarFeature) {
      onOpenRadarFeature(subTab);
    } else {
      onSelectTab('radar');
    }
  };

  const handlePrimaryCta = () => {
    if (!user) {
      openAuthModal();
      return;
    }
    openRadarAt('pair');
  };

  const handleSelectAudienceRole = (role: 'female' | 'male') => {
    setSavedAudienceGender(role);
    setAudienceGender(role);
    setRoleSavedFeedback(true);
    setTimeout(() => setRoleSavedFeedback(false), 3200);
  };

  const ArrowIcon = isAr ? ArrowUpLeft : ArrowUpRight;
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

  // Pastel Icon Feature Cards with Crisp Attractive Tonal Frames
  const radarCapabilityTiles: Array<{
    id: string;
    titleAr: string;
    titleEn: string;
    subAr: string;
    subEn: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    iconBgClass: string;
    iconTextClass: string;
    frameClass: string;
    action: () => void;
    fullWidth?: boolean;
  }> = [
    {
      id: 'screentime',
      titleAr: 'تنظيم وقت الشاشة',
      titleEn: 'Screen Time',
      subAr: 'تحديد ساعات الاستخدام اليومي',
      subEn: 'Daily usage limits',
      icon: Clock,
      iconBgClass: 'bg-[#FFF3E8] dark:bg-orange-500/15 border border-[#F3CFAF] dark:border-orange-500/30',
      iconTextClass: 'text-[#F27405] dark:text-orange-300',
      frameClass: 'mammies-frame-orange',
      action: () => openRadarAt('screentime'),
    },
    {
      id: 'gps',
      titleAr: 'متابعة الموقع',
      titleEn: 'Location Check',
      subAr: 'تحديد دقيق وحالة الحركة',
      subEn: 'With device permission',
      icon: MapPin,
      iconBgClass: 'bg-[#E8F8F5] dark:bg-teal-500/15 border border-[#A7DDD5] dark:border-teal-500/30',
      iconTextClass: 'text-[#0D9488] dark:text-teal-300',
      frameClass: 'mammies-frame-teal',
      action: () => openRadarAt('monitor'),
    },
    {
      id: 'sos',
      titleAr: 'تنبيه طوارئ SOS',
      titleEn: 'SOS Alert',
      subAr: 'استغاثة فورية بضغطة واحدة',
      subEn: 'Instant emergency alert',
      icon: BellRing,
      iconBgClass: 'bg-[#FEECEE] dark:bg-rose-500/15 border border-[#F6BCC5] dark:border-rose-500/30',
      iconTextClass: 'text-[#E11D48] dark:text-rose-300',
      frameClass: 'mammies-frame-rose',
      action: () => openRadarAt('sos'),
    },
    {
      id: 'apps',
      titleAr: 'تقييد التطبيقات',
      titleEn: 'App Controls',
      subAr: 'إدارة الألعاب والبرامج',
      subEn: 'Manage games & apps',
      icon: ShieldOff,
      iconBgClass: 'bg-[#EEF2FF] dark:bg-indigo-500/15 border border-[#C7D2FE] dark:border-indigo-500/30',
      iconTextClass: 'text-[#4F46E5] dark:text-indigo-300',
      frameClass: 'mammies-frame-indigo',
      action: () => openRadarAt('apps'),
    },
    {
      id: 'checkin',
      titleAr: 'حالة الهاتف والبطارية',
      titleEn: 'Phone & Battery',
      subAr: 'متابعة الشحن والاتصال',
      subEn: 'Battery & ring alert',
      icon: Smartphone,
      iconBgClass: 'bg-[#FFF6E5] dark:bg-amber-500/15 border border-[#F5D89B] dark:border-amber-500/30',
      iconTextClass: 'text-[#D97706] dark:text-amber-300',
      frameClass: 'mammies-frame-amber',
      action: () => openRadarAt('battery'),
    },
    {
      id: 'geofence',
      titleAr: 'المناطق الآمنة',
      titleEn: 'Safe Zones',
      subAr: 'تنبيهات الدخول والخروج',
      subEn: 'Home & school range',
      icon: ShieldCheck,
      iconBgClass: 'bg-[#E8F8F5] dark:bg-teal-500/15 border border-[#A7DDD5] dark:border-teal-500/30',
      iconTextClass: 'text-[#0D9488] dark:text-teal-300',
      frameClass: 'mammies-frame-teal',
      action: () => openRadarAt('geofence'),
    },
    {
      id: 'pair',
      titleAr: 'كود الأسرة والـ QR',
      titleEn: 'Family Code & QR',
      subAr: 'ربط سريع وآمن لهاتف ابنك في دقيقة',
      subEn: 'Quick child phone pairing',
      icon: QrCode,
      iconBgClass: 'bg-[#F3EFFE] dark:bg-violet-500/15 border border-[#D4C3FB] dark:border-violet-500/30',
      iconTextClass: 'text-[#7C3AED] dark:text-violet-300',
      frameClass: 'mammies-frame-violet',
      action: () => openRadarAt('pair'),
      fullWidth: true,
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
      iconBgClass: string;
      iconTextClass: string;
    }
  > = {
    radar: {
      tab: 'radar',
      titleAr: 'رادار الأسرة',
      titleEn: 'Family Radar',
      descAr: 'تابع هاتف ابنك بعد الربط بالكود: الموقع، وقت الشاشة، تقييد التطبيقات، وزر الطوارئ.',
      descEn: 'Follow your linked child phone: location, screen time, app controls, and SOS.',
      metaAr: 'إدارة هواتف الأبناء',
      metaEn: 'Child Phone Manager',
      icon: Radar,
      iconBgClass: 'bg-[#FFF3E8] dark:bg-orange-500/15',
      iconTextClass: 'text-[#F27405] dark:text-orange-300',
    },
    agenda: {
      tab: 'agenda',
      titleAr: 'أجندة الأسرة',
      titleEn: 'Family Agenda',
      descAr: 'صندوق لكل فرد لكتابة مواقف التربية، الملاحظات اليومية، وأرشيف الذكريات.',
      descEn: 'A dedicated box per member for parenting logs, daily events, and memories.',
      metaAr: 'مذكرة منظمة',
      metaEn: 'Organized Notes',
      icon: NotebookPen,
      iconBgClass: 'bg-[#F3EFFE] dark:bg-violet-500/15',
      iconTextClass: 'text-[#7C3AED] dark:text-violet-300',
    },
    moms: {
      tab: 'moms',
      titleAr: 'ركن الأمهات اليومي',
      titleEn: 'Daily Mothers Hub',
      descAr: 'محتوى متجدد يومياً للأمهات، قائمة يومكِ الهادئة، ونصائح عملية لتربية أهدأ.',
      descEn: 'Daily rotating guidance, calm checklist, and practical parenting notes.',
      metaAr: 'محتوى يومي متجدد',
      metaEn: 'Daily Content',
      icon: Sparkles,
      iconBgClass: 'bg-[#FFF5EB] dark:bg-orange-500/15',
      iconTextClass: 'text-[#E06D10] dark:text-orange-300',
    },
    alerts: {
      tab: 'alerts',
      titleAr: 'التنبيهات والنشاط',
      titleEn: 'Alerts & Activity',
      descAr: 'سجل لحظي لتنبيهات الطوارئ والموقع وانخفاض البطارية ووقت الشاشة.',
      descEn: 'Live log of SOS, location, low battery, and screen time alerts.',
      metaAr: 'متابعة لحظية',
      metaEn: 'Live Log',
      icon: Bell,
      iconBgClass: 'bg-[#FDF0F2] dark:bg-rose-500/15',
      iconTextClass: 'text-[#BE123C] dark:text-rose-300',
    },
    kids: {
      tab: 'kids',
      titleAr: 'التربية والمصحف المعلم',
      titleEn: 'Parenting & Quran',
      descAr: 'خطط التعامل مع العناد وشجار الإخوة، مع المصحف المعلم للأطفال.',
      descEn: 'Practical behavior guides and audio Quran recitation.',
      metaAr: 'أدوات التربية',
      metaEn: 'Guide & Quran',
      icon: BookOpen,
      iconBgClass: 'bg-[#ECF6FF] dark:bg-sky-500/15',
      iconTextClass: 'text-[#0284C7] dark:text-sky-300',
    },
    baby: {
      tab: 'baby',
      titleAr: 'يوميات الرضيع والحمل',
      titleEn: 'Baby & Pregnancy',
      descAr: 'سجل الرضاعة والوجبات، جدول التطعيمات الأساسية، وحاسبة موعد الولادة.',
      descEn: 'Feeding logs, vaccines schedule, and due-date calculator.',
      metaAr: userProfile?.babyName ? `${userProfile.babyName} · ${userProfile.babyAgeMonths ?? 7} شهور` : 'سجل يومي',
      metaEn: 'Daily Log',
      icon: Baby,
      iconBgClass: 'bg-[#FEECEE] dark:bg-rose-500/15',
      iconTextClass: 'text-[#E11D48] dark:text-rose-300',
    },
    quran: {
      tab: 'kids',
      titleAr: 'المصحف المعلم للأطفال',
      titleEn: 'Kids Quran',
      descAr: 'تلاوة صوتية وترديد الآيات لمساعدة الأطفال على حفظ قصار السور.',
      descEn: 'Audio recitation and verse repetition for children.',
      metaAr: 'تلاوة وترديد',
      metaEn: 'Audio Quran',
      icon: BookOpen,
      iconBgClass: 'bg-[#ECF6FF] dark:bg-sky-500/15',
      iconTextClass: 'text-[#0284C7] dark:text-sky-300',
    },
    store: {
      tab: 'store',
      titleAr: 'الباقات والأسعار',
      titleEn: 'Plans & Pricing',
      descAr: 'تجربة مجانية 3 أيام ثم باقات شهرية مرنة بتفعيل تلقائي فوري.',
      descEn: '3-day free trial followed by flexible monthly plans with instant activation.',
      metaAr: '3 أيام مجاناً',
      metaEn: '3-Day Free Trial',
      icon: Crown,
      iconBgClass: 'bg-[#FFF3E8] dark:bg-orange-500/15',
      iconTextClass: 'text-[#F27405] dark:text-orange-300',
    },
  };

  const configuredOrderRaw =
    appConfig.activeServicesOrder && appConfig.activeServicesOrder.length > 0
      ? appConfig.activeServicesOrder.map((id) => (id === 'clinic' ? 'moms' : id))
      : ['radar', 'moms', 'kids', 'baby', 'agenda', 'alerts'];

  const configuredOrder = configuredOrderRaw.includes('moms')
    ? configuredOrderRaw
    : ['radar', 'moms', ...configuredOrderRaw.filter((id) => id !== 'radar')];

  const quickDestinations = configuredOrder
    .map((id) => servicesMap[id])
    .filter(Boolean);

  return (
    <section className="py-4 sm:py-6 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-5 overflow-x-clip">
      {/* 1. Soft Airy Gradient Hero Card + Dedicated Owner Live Announcement / Wisdom Space */}
      <div className="rounded-3xl mammies-hero-surface overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-4 text-center lg:text-start flex flex-col justify-center">
            <div className="flex items-center justify-center lg:justify-start gap-2.5">
              <img
                src={appIconMark}
                alt={isAr ? 'شعار تطبيق ماميز' : 'Mammies Logo'}
                className="w-11 h-11 rounded-2xl object-cover ring-2 ring-[#F26E1B]/40 shrink-0 shadow-xs"
                referrerPolicy="no-referrer"
              />
              <div className="text-start">
                <div className="text-sm sm:text-base font-black text-[#181B22] dark:text-white leading-tight">
                  {isAr ? 'ماميز' : 'Mammies'}
                </div>
                <div className="text-[11px] sm:text-xs font-bold text-[#647082] dark:text-neutral-400">
                  {isAr ? 'إدارة كاملة لهواتف الأبناء' : 'Complete family phone care'}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-[#181B22] dark:text-white leading-[1.3] [text-wrap:balance]">
                {isAr
                  ? 'رادار هواتف الأبناء — تحكم وأمان لأسرتك'
                  : 'Family Phone Radar — Smart Control & Peace of Mind'}
              </h1>
              <p className="text-sm sm:text-base font-semibold leading-relaxed text-[#525B6B] dark:text-neutral-300 max-w-xl mx-auto lg:mx-0">
                {isAr
                  ? 'تابع الموقع، نظّم وقت الشاشة، قيّد التطبيقات والألعاب، واستقبل نداءات SOS فوراً — منصة متكاملة للآباء والأمهات.'
                  : 'Location checks, screen time limits, app controls, and instant SOS — built for both dads and moms.'}
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
              <button
                type="button"
                onClick={handlePrimaryCta}
                disabled={authLoading}
                className="min-h-[48px] px-6 rounded-2xl orange-luxury-accent hover:opacity-95 text-white text-sm sm:text-base font-black transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Radar className="w-4 h-4 shrink-0" />
                <span>
                  {authLoading
                    ? isAr
                      ? 'جارٍ التحميل...'
                      : 'Loading...'
                    : isAr
                    ? 'اربط هاتف ابنك الآن ←'
                    : 'Link Child Phone →'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openRadarAt('monitor')}
                className="min-h-[48px] px-5 rounded-2xl bg-white dark:bg-white/10 hover:bg-[#FFF5EB] dark:hover:bg-white/15 border-2 border-[#CBD5E1] dark:border-white/20 text-[#181B22] dark:text-white text-sm font-black transition inline-flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <span>{isAr ? 'تجربة الرادار' : 'Try Radar'}</span>
              </button>
            </div>

            <div className="pt-1 flex items-center justify-center lg:justify-start gap-2 text-xs font-bold text-[#525B6B] dark:text-neutral-300">
              <Check className="w-4 h-4 text-[#0F766E] shrink-0" strokeWidth={2.5} />
              <span>
                {isAr
                  ? 'آمن ومشفر بالكامل · 3 أيام تجربة مجانية للأسرة'
                  : 'Secure & encrypted · 3-day free trial'}
              </span>
            </div>
          </div>

          {/* Dedicated Isolated Owner Space (Custom Note OR Bold Family Phone-Safety Poster) */}
          <div className="lg:col-span-5 border-t-[1.5px] lg:border-t-0 lg:border-s-[1.5px] border-[#E2D4C6] dark:border-white/12 flex flex-col">
            {appConfig.heroCardActive && (appConfig.heroCardTitle || appConfig.heroCardBody) ? (
              <div className="flex-1 min-h-[200px] sm:min-h-[240px] lg:min-h-[320px] p-6 sm:p-8 bg-gradient-to-br from-[#FFF5EB] via-[#FFFFFF] to-[#EEF4FC] dark:from-[#261B12] dark:via-[#191B22] dark:to-[#141D28] flex flex-col justify-center items-center text-center gap-3.5 relative overflow-hidden">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E05A0A] dark:text-orange-300">
                  <Sparkles className="w-4 h-4 text-[#F26E1B]" />
                  <span>{isAr ? 'رسالة من إدارة ماميز' : 'A Note from Mammies'}</span>
                </span>

                {appConfig.heroCardTitle && (
                  <h2 className="text-3xl sm:text-4xl font-black text-[#181B22] dark:text-white leading-[1.2] tracking-tight [text-wrap:balance]">
                    {appConfig.heroCardTitle}
                  </h2>
                )}

                {appConfig.heroCardBody && (
                  <p className="text-sm sm:text-base font-semibold text-[#525B6B] dark:text-neutral-200 leading-relaxed max-w-sm whitespace-pre-line">
                    {appConfig.heroCardBody}
                  </p>
                )}

                <div className="w-12 h-1 rounded-full bg-gradient-to-r from-[#F26E1B] to-[#F8B07B] mt-1" aria-hidden="true" />
              </div>
            ) : (
              <div className="flex-1 min-h-[250px] sm:min-h-[300px] lg:min-h-[340px] relative overflow-hidden bg-[#ECEEF2] dark:bg-[#17191E]">
                <img
                  src={heroFamilyRadarImg}
                  alt={
                    isAr
                      ? 'أم تحمل هاتفها وتتابع رادار أمان ابنها بسهولة'
                      : 'Mother holding smartphone showing family safety radar map'
                  }
                  className="absolute inset-0 w-full h-full object-cover object-[50%_22%]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#111827]/85 via-[#111827]/35 to-transparent pointer-events-none"
                />
                <div className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-2 text-white">
                  <div className="min-w-0">
                    <div className="text-sm sm:text-base font-black leading-tight drop-shadow-sm">
                      {isAr ? 'أمان أسرتك في جيبك' : 'Family Safety in Your Pocket'}
                    </div>
                    <div className="text-xs font-semibold text-white/90 leading-snug drop-shadow-sm">
                      {isAr ? 'رادار الموقع · وقت الشاشة · حظر التطبيقات' : 'Location Radar · Screen Time · App Controls'}
                    </div>
                  </div>
                  <span className="w-10 h-10 rounded-xl bg-[#F26E1B] text-white flex items-center justify-center shrink-0 shadow-md">
                    <Radar className="w-5 h-5" />
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Signature 2-Column Framed Pastel Icon Cards Grid */}
      <div className="space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {radarCapabilityTiles.filter((t) => !t.fullWidth).map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.action}
                className={`mammies-soft-card ${tile.frameClass} rounded-2xl p-3.5 sm:p-5 flex flex-col items-center justify-center text-center gap-2.5 hover:-translate-y-0.5 transition duration-150 cursor-pointer min-h-[142px]`}
              >
                <span
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${tile.iconBgClass} ${tile.iconTextClass}`}
                >
                  <Icon className="w-6 h-6" strokeWidth={2.05} />
                </span>
                <div className="space-y-1">
                  <div className="text-sm sm:text-base font-black text-[#14181F] dark:text-white leading-snug">
                    {isAr ? tile.titleAr : tile.titleEn}
                  </div>
                  <div className="text-xs font-semibold text-[#647082] dark:text-neutral-400 leading-snug">
                    {isAr ? tile.subAr : tile.subEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Full-Width QR Pairing Card */}
        {radarCapabilityTiles.filter((t) => t.fullWidth).map((tile) => {
          const Icon = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={tile.action}
              className={`w-full mammies-soft-card ${tile.frameClass} rounded-2xl p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-2 hover:-translate-y-0.5 transition duration-150 cursor-pointer min-h-[112px]`}
            >
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${tile.iconBgClass} ${tile.iconTextClass}`}
              >
                <Icon className="w-6 h-6" strokeWidth={2.05} />
              </span>
              <div className="space-y-0.5">
                <div className="text-sm sm:text-base font-black text-[#14181F] dark:text-white">
                  {isAr ? tile.titleAr : tile.titleEn}
                </div>
                <div className="text-xs font-semibold text-[#647082] dark:text-neutral-400">
                  {isAr ? tile.subAr : tile.subEn}
                </div>
              </div>
            </button>
          );
        })}

        {/* Soft Peach Ease-of-Use Strip (Exact Match to Mockup 1) */}
        <a
          href="#setup-steps"
          className="w-full rounded-2xl mammies-peach-strip px-4 py-3.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-black transition hover:brightness-[0.98]"
        >
          <ShieldCheck className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.3} />
          <span>{isAr ? 'سهولة في الاستخدام والربط · ابدئي في دقيقة واحدة' : 'Easy setup & pairing in under a minute'}</span>
        </a>
      </div>

      {/* 2. Interactive Instant Value Preview (Try BEFORE Signing Up) */}
      {(() => {
        const topics: Array<{
          id: 'stubborn' | 'screentime' | 'baby' | 'agenda';
          labelAr: string;
          labelEn: string;
          titleAr: string;
          titleEn: string;
          tipAr: string;
          tipEn: string;
          ctaAr: string;
          ctaEn: string;
          icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
          open: () => void;
        }> = [
          {
            id: 'stubborn',
            labelAr: 'عناد الطفل',
            labelEn: 'Stubbornness',
            titleAr: 'خطوة سريعة وقت نوبة العناد',
            titleEn: 'Quick Step During Tantrums',
            tipAr: 'بدل الأمر المباشر، اديله اختيارين مقبولين («تحب تلبس البيجامة الزرقا ولا الحمرا؟»)، وكرري الاتفاق بهدوء بدون صراخ.',
            tipEn: 'Offer two acceptable choices instead of a direct command, and keep your voice calm.',
            ctaAr: 'افتحي خطط التربية كاملة',
            ctaEn: 'Open Full Behavior Guide',
            icon: BookOpen,
            open: () => onSelectTab('kids'),
          },
          {
            id: 'screentime',
            labelAr: 'وقت الشاشة',
            labelEn: 'Screen Time',
            titleAr: 'إزاي تنهي وقت الموبايل بدون خناق؟',
            titleEn: 'End Screen Time Without Fighting',
            tipAr: 'نبّهي ابنك قبل الانتهاء بـ 5 دقائق، وخلي صوت المنبه هو اللي ينهي الوقت مع بديل ممتع جاهز (تلوين أو لعبة حركة).',
            tipEn: 'Give a 5-minute warning, let a timer end the session, and keep an offline activity ready.',
            ctaAr: 'افتحي رادار الأسرة (معاينة)',
            ctaEn: 'Open Family Radar Preview',
            icon: Clock,
            open: () => openRadarAt('screentime'),
          },
          {
            id: 'baby',
            labelAr: 'رضاعة وتطعيمات',
            labelEn: 'Baby & Vaccines',
            titleAr: 'تابعي يوم رضيعكِ في مكان واحد',
            titleEn: 'Track Your Baby Day Simply',
            tipAr: 'سجّلي ميعاد كل رضعة ووجبة ونوم عشان متتلخبطيش بالليل، وراجعي جدول التطعيمات الأساسية وموعد الجرعة الجاية.',
            tipEn: 'Log feeds, meals, and naps cleanly so you never lose track, alongside core vaccine dates.',
            ctaAr: 'افتحي يوميات الرضيع الآن',
            ctaEn: 'Open Baby Tracker Now',
            icon: Baby,
            open: () => onSelectTab('baby'),
          },
          {
            id: 'agenda',
            labelAr: 'أجندة الأسرة',
            labelEn: 'Family Agenda',
            titleAr: 'صندوق خاص لكل فرد في الأسرة',
            titleEn: 'One Box Per Family Member',
            tipAr: 'اكتبي المواقف اليومية والكلام الحلو والملاحظات التربوية لكل طفل في صندوقه المنفصل عشان تفضل ذكرى ومرجع ليكي.',
            tipEn: 'Keep parenting notes, milestones, and sweet quotes organized in a dedicated box for each child.',
            ctaAr: 'جرّبي أجندة الأسرة الآن',
            ctaEn: 'Open Family Agenda Now',
            icon: NotebookPen,
            open: () => onSelectTab('agenda'),
          },
        ];
        const activeTopic = topics.find((t) => t.id === quickTopicId) || topics[0];

        return (
          <div className="rounded-3xl orange-surface-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-[#111114] dark:text-white">
                  {isAr ? 'جرّبي بنفسك الآن (بدون تسجيل)' : 'Try Right Now (No Signup Needed)'}
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-neutral-600 dark:text-neutral-300 mt-0.5">
                  {isAr
                    ? 'اختاري أكتر حاجة شغلاكِ النهاردة وشوفي نصيحة عملية فورية:'
                    : 'Pick what matters most today for an instant practical tip:'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {topics.map((topic) => {
                const TopicIcon = topic.icon;
                const isSelected = topic.id === activeTopic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => setQuickTopicId(topic.id)}
                    className={`min-h-[48px] px-3 py-2.5 rounded-2xl border text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#FF7900] border-[#FF7900] text-white shadow-sm'
                        : 'bg-[#F5F5F7] dark:bg-[#111114] border-neutral-200 dark:border-white/10 text-[#111114] dark:text-neutral-200 hover:border-[#FF7900]/60'
                    }`}
                  >
                    <TopicIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-white' : 'text-[#FF7900]'}`} />
                    <span className="truncate">{isAr ? topic.labelAr : topic.labelEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-[#FF7900]/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="text-sm sm:text-base font-black text-[#FF7900]">
                  {isAr ? activeTopic.titleAr : activeTopic.titleEn}
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#111114] dark:text-neutral-200 leading-relaxed">
                  {isAr ? activeTopic.tipAr : activeTopic.tipEn}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={activeTopic.open}
                  className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white text-white dark:text-[#111114] hover:opacity-95 text-xs sm:text-sm font-black transition flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{isAr ? activeTopic.ctaAr : activeTopic.ctaEn}</span>
                  <ArrowIcon className="w-4 h-4" />
                </button>
                {!user && (
                  <button
                    type="button"
                    onClick={() => openAuthModal()}
                    className="min-h-[44px] px-4 rounded-xl border border-[#FF7900]/55 text-[#FF7900] hover:bg-[#FF7900]/10 text-xs sm:text-sm font-black transition cursor-pointer"
                  >
                    {isAr ? 'احفظي بحساب مجاني' : 'Save Free Account'}
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 3. Honest 3-Step Onboarding Explanation */}
      <div id="setup-steps" className="rounded-3xl mammies-soft-card mammies-frame-orange p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-black text-[#14181F] dark:text-white">
            {isAr ? 'إزاي تبدأ وتربط هاتف ابنك في 3 خطوات واضحة؟' : 'How to Start in 3 Clear Steps'}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#5A6270] dark:text-neutral-300">
            {isAr
              ? 'التسجيل الفوري بالبريد الإلكتروني أو حساب Google لكل ولي أمر.'
              : 'Instant sign up with Email or Google for any parent.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#111318] border-[1.5px] border-[#CBD5E1] dark:border-white/15 space-y-1.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#111114] dark:text-white">
              <span className="w-7 h-7 rounded-xl bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono shrink-0">1</span>
              <span>{isAr ? 'أنشئ حساب ولي الأمر' : 'Create Parent Account'}</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'اضغط «ابدأ مجاناً» وسجّل بالبريد الإلكتروني وكلمة المرور أو بحساب Google.'
                : 'Tap Start Free and sign in using Email & Password or your Google account.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#111318] border-[1.5px] border-[#CBD5E1] dark:border-white/15 space-y-1.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#111114] dark:text-white">
              <span className="w-7 h-7 rounded-xl bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono shrink-0">2</span>
              <span>{isAr ? 'خذ كود الأسرة' : 'Get Your Family Code'}</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'بعد الدخول، افتح «رادار الأسرة» ← «كود الربط والـ QR» ليظهر كود الأسرة الخاص بك.'
                : 'After signing in, open Family Radar -> Pairing Code & QR to view your family code.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F8FAFC] dark:bg-[#111318] border-[1.5px] border-[#CBD5E1] dark:border-white/15 space-y-1.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#111114] dark:text-white">
              <span className="w-7 h-7 rounded-xl bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono shrink-0">3</span>
              <span>{isAr ? 'اربط هاتف ابنك' : 'Link Child Phone'}</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'افتح التطبيق على هاتف ابنك، اختر «وضع هاتف الأبناء»، وأدخل الكود للتفعيل.'
                : 'Open Mammies on your child phone, switch to Child Mode, and enter the code.'}
            </p>
          </div>
        </div>
      </div>

      {/* Supporting Tools Shortcut Note (Radar tiles elevated right under Hero) */}

      {/* 4. Honest Pricing Status & Quick Tools Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={handleInstallAction}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[72px]"
        >
          <span className="w-11 h-11 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <Download className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-black truncate">
              {isInstalled ? (isAr ? 'خيارات التثبيت' : 'Install Options') : isAr ? 'تثبيت التطبيق' : 'Install App'}
            </div>
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'على شاشة الهاتف' : 'Add to home screen'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('store')}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[72px]"
        >
          <span className="w-11 h-11 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <Crown className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-black truncate">
              {isAr ? 'الباقات والأسعار' : 'Plans & Pricing'}
            </div>
            <div className="text-xs font-bold text-[#FF7900] truncate">
              {isAr ? '3 أيام مجاناً · باقات شهرية' : '3-day free trial · Plans'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenQrModal}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[72px]"
        >
          <span className="w-11 h-11 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" strokeWidth={2.25} />
          </span>
          <div className="min-w-0">
            <div className="text-sm font-black truncate">{isAr ? 'مشاركة QR' : 'Share QR'}</div>
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'مسح بكاميرا الهاتف' : 'Scan to open'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="orange-surface-card hover:border-[#FF7900] rounded-2xl p-4 text-start flex items-center gap-3 transition cursor-pointer min-h-[72px]"
        >
          <span className="w-11 h-11 rounded-xl bg-[#FF7900]/12 text-[#FF7900] flex items-center justify-center shrink-0">
            {copied ? (
              <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.25} />
            ) : (
              <Copy className="w-5 h-5" strokeWidth={2.25} />
            )}
          </span>
          <div className="min-w-0">
            <div className="text-sm font-black truncate">
              {copied ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الرابط' : 'Copy Link'}
            </div>
            <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 truncate">
              {isAr ? 'مشاركة للأسرة' : 'Share with family'}
            </div>
          </div>
        </button>
      </div>

      {/* Dedicated Android App Strip (Only when APK link configured) */}
      {validApkUrl && (
        <div className="rounded-2xl mammies-soft-card border-[#FDE1C8] dark:border-[#FF7900]/30 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-[#FFF3E8] dark:bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-black text-[#14181F] dark:text-white">
                {isAr ? 'تطبيق ماميز للأندرويد متاح للتنزيل المباشر' : 'Mammies Android App Available'}
              </div>
              <div className="text-xs text-[#6B7280] dark:text-neutral-400">
                {isAr ? 'حمّلي التطبيق على هاتفكِ أو هاتف طفلكِ مباشرة' : 'Download on Android phones'}
              </div>
            </div>
          </div>
          <a
            href={validApkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تنزيل للأندرويد' : 'Download Android'}</span>
          </a>
        </div>
      )}

      {/* 5. All Family Workspaces */}
      <div id="app-sections" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-black text-[#111114] dark:text-white">
            {isAr ? 'أقسام ماميز للأسرة' : 'Mammies Family Workspaces'}
          </h2>
          <span className="text-xs sm:text-sm font-black text-[#FF7900]">
            {isAr ? 'اختاري القسم المناسب' : 'Choose a section'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickDestinations.map((item) => {
            const Icon = item.icon;
            const frameTone =
              item.tab === 'radar'
                ? 'mammies-frame-orange'
                : item.tab === 'agenda'
                ? 'mammies-frame-violet'
                : item.tab === 'moms'
                ? 'mammies-frame-amber'
                : item.tab === 'alerts'
                ? 'mammies-frame-rose'
                : item.tab === 'kids'
                ? 'mammies-frame-indigo'
                : item.tab === 'baby'
                ? 'mammies-frame-teal'
                : 'mammies-frame-orange';
            return (
              <button
                key={`${item.tab}-${item.titleEn}`}
                type="button"
                onClick={() => onSelectTab(item.tab)}
                className={`group text-start p-5 rounded-2xl orange-surface-card ${frameTone} transition duration-200 flex flex-col justify-between gap-3 cursor-pointer h-full min-h-[168px] hover:-translate-y-0.5`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border border-black/5 dark:border-white/10 ${item.iconBgClass} ${item.iconTextClass}`}>
                    <Icon className="w-5 h-5" strokeWidth={2.15} />
                  </span>
                  <ArrowIcon className="w-5 h-5 text-neutral-400 group-hover:text-[#FF7900] transition shrink-0" strokeWidth={2.2} />
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-extrabold text-[#FF7900]">
                    {isAr ? item.metaAr : item.metaEn}
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-[#111114] dark:text-white leading-snug">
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

      {/* 6. Established Trial & Plans Banner */}
      <div className="rounded-3xl orange-surface-card mammies-frame-orange p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs sm:text-sm font-black text-[#FF7900]">
            {isAr ? 'فترة مجانية 3 أيام · باقات مرنة للأسرة' : '3-Day Free Trial · Flexible Family Plans'}
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white leading-snug">
            {isAr
              ? 'جرّب ماميز 3 أيام مجاناً — راحة بال لكل أب وأم'
              : 'Try Mammies Free for 3 Days — Peace of Mind for Every Parent'}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {isAr
              ? 'استمتع بكل مزايا رادار الأسرة وإدارة الهواتف لمدة 3 أيام كاملة، وبعدها اختر الباقة المناسبة لعدد هواتف أبنائك بتفعيل تلقائي فوري.'
              : 'Experience Family Radar and all phone tools free for 3 days, then choose a plan for your child devices with instant automatic activation.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('store')}
            className="min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Crown className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'عرض الباقات والأسعار' : 'View Plans'}</span>
          </button>
        </div>
      </div>

      {/* 7. FAQ Section in Clear Egyptian Arabic */}
      <div className="rounded-3xl orange-surface-card p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-neutral-200 dark:border-white/10">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#FF7900] shrink-0" strokeWidth={2.25} />
            <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white">
              {isAr ? 'أسئلة شائعة قبل ما تبدئي' : 'Frequently Asked Questions'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSelectTab('store')}
            className="text-xs sm:text-sm font-black text-[#FF7900] hover:underline cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
          >
            {isAr ? 'تفاصيل الباقات والنسخة المجانية' : 'Plans & Free Version Details'}
          </button>
        </div>

        <div className="divide-y divide-neutral-200 dark:divide-white/10">
          {[
            {
              qAr: 'إزاي أسجّل وأربط هاتف ابني؟',
              qEn: 'How do I sign up and link my child phone?',
              aAr: 'اضغط على «ابدأ مجاناً» وسجّل بالبريد الإلكتروني وكلمة المرور أو بحساب Google. بعد تسجيل الدخول، افتح تبويب «رادار الأسرة» ← «كود الربط والـ QR» للحصول على كود الأسرة، ثم افتح التطبيق على هاتف ابنك واختر «وضع هاتف الأبناء» وأدخل الكود.',
              aEn: 'Tap Start Free and sign in with Email & Password or Google. Then open Family Radar -> Pairing Code & QR to get your Family Code, open Mammies on your child phone in Child Mode, and enter the code.',
            },
            {
              qAr: 'كيف تعمل فترة التجربة والاشتراك في ماميز؟',
              qEn: 'How does the free trial and subscription work?',
              aAr: 'تحصل على تجربة مجانية كاملة لمدة 3 أيام عند التسجيل، وبعدها يمكنك اختيار الباقة المناسبة لعدد هواتف أبنائك بدفع إلكتروني آمن وتفعيل تلقائي فوري بدون أي تجديد خفي.',
              aEn: 'You get a full 3-day free trial upon sign-up, and afterwards you can pick a monthly plan matching your child devices with secure checkout and instant automatic activation.',
            },
            {
              qAr: 'إيه هي أجندة ومذكرة الأسرة؟ وبياناتي بتتحفظ فين؟',
              qEn: 'What is Family Agenda and where is my data saved?',
              aAr: 'أجندة الأسرة تمنحك صندوقاً منفصلاً لكل طفل أو فرد لتسجيل مواقف التربية والكلام الحلو والأحداث اليومية. البيانات تُحفظ محلياً على جهازك أو في حسابك على Google Firebase حسب صلاحيات كل حساب.',
              aEn: 'Family Agenda gives each member a separate box for parenting notes and memories, saved locally or in your Firebase account.',
            },
            {
              qAr: 'أين أجد تبويبات الرضيع والأم والإرشادات؟',
              qEn: 'Where can I find Baby, Mom, and family guidance tabs?',
              aAr: 'كل التبويبات موجودة مباشرة في الشريط السفلي: «الرضيع» ليوميات الرضاعة والنوم والتطعيمات، و«الأم» لمحتوى الأمهات اليومي، و«الحساب» للإرشادات الأسرية العامة.',
              aEn: 'All tabs live in the bottom bar: Baby for feeding/sleep/vaccines, Mom for daily guidance, and Account for general family tips.',
            },
          ].map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={faq.qEn} className="py-1">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[48px] py-2.5 flex items-center justify-between gap-3 text-start cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-black text-[#111114] dark:text-white leading-snug">
                    {isAr ? faq.qAr : faq.qEn}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#FF7900] shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="pb-3.5 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
                    {isAr ? faq.aAr : faq.aEn}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Quick Audience Role Selector */}
      {(audienceGender === 'unspecified' || roleSavedFeedback) && (
        <div className="rounded-2xl orange-surface-card p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {roleSavedFeedback ? (
            <div className="flex items-center gap-2 text-sm font-black text-[#FF7900]">
              <Check className="w-5 h-5" />
              <span>
                {isAr
                  ? 'تم حفظ اختيارك وتخصيص النصائح لتناسب اهتماماتك.'
                  : 'Preference saved!'}
              </span>
            </div>
          ) : (
            <>
              <div className="text-xs sm:text-sm font-bold text-[#111114] dark:text-neutral-100">
                {isAr
                  ? 'لتخصيص النصائح، تستخدم التطبيق بصفتك:'
                  : 'Are you using the app as:'}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleSelectAudienceRole('female')}
                  className="min-h-[44px] px-4 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition cursor-pointer"
                >
                  {isAr ? 'أم / سيدة' : 'Mother / Woman'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectAudienceRole('male')}
                  className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white text-xs sm:text-sm font-black transition cursor-pointer"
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
