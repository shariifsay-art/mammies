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
  ChevronDown,
  HelpCircle,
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
  const [heroImgFailed, setHeroImgFailed] = useState(false);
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
  const rawWa = (appConfig.customerServiceWhatsapp || '201220711637').replace(/[^0-9]/g, '');
  const cleanWa = rawWa.startsWith('01') && rawWa.length === 11 ? `2${rawWa}` : rawWa || '201220711637';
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

  // Balanced Feature Grid Cards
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
      titleAr: 'متابعة الموقع',
      titleEn: 'Location Check',
      subAr: 'بموافقة وإذن الهاتف',
      subEn: 'With device permission',
      icon: MapPin,
      action: () => openRadarAt('monitor'),
      highlight: true,
    },
    {
      id: 'screentime',
      titleAr: 'تنظيم وقت الشاشة',
      titleEn: 'Screen Limits',
      subAr: 'تحديد ساعات اليوم',
      subEn: 'Daily usage limits',
      icon: Clock,
      action: () => openRadarAt('screentime'),
    },
    {
      id: 'apps',
      titleAr: 'تقييد التطبيقات',
      titleEn: 'App Controls',
      subAr: 'إدارة الألعاب والبرامج',
      subEn: 'Manage games & apps',
      icon: ShieldOff,
      action: () => openRadarAt('screentime'),
    },
    {
      id: 'sos',
      titleAr: 'تنبيه طوارئ SOS',
      titleEn: 'SOS Alert',
      subAr: 'استغاثة من هاتف الابن',
      subEn: 'Child emergency signal',
      icon: BellRing,
      action: () => openRadarAt('monitor'),
      highlight: true,
    },
    {
      id: 'checkin',
      titleAr: 'حالة الهاتف والبطارية',
      titleEn: 'Phone & Battery',
      subAr: 'متابعة الشحن والرنين',
      subEn: 'Battery & ring alert',
      icon: Smartphone,
      action: () => openRadarAt('monitor'),
    },
    {
      id: 'geofence',
      titleAr: 'المناطق الآمنة',
      titleEn: 'Safe Zones',
      subAr: 'نطاق البيت والمدرسة',
      subEn: 'Home & school range',
      icon: ShieldCheck,
      action: () => openRadarAt('geofence'),
    },
    {
      id: 'pair',
      titleAr: 'كود الأسرة والـ QR',
      titleEn: 'Family Code & QR',
      subAr: 'لربط هاتف الابن بسهولة',
      subEn: 'Link child phone',
      icon: QrCode,
      action: () => openRadarAt('pair'),
      highlight: true,
    },
    {
      id: 'clinic',
      titleAr: 'الطبيبة الذكية',
      titleEn: 'Smart Assistant',
      subAr: 'نصائح طبية وتربوية عامة',
      subEn: 'General care tips',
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
      titleAr: 'رادار الأسرة',
      titleEn: 'Family Radar',
      descAr: 'تابعي هاتف ابنكِ بعد الربط بالكود: الموقع، وقت الشاشة، تقييد التطبيقات، وزر الطوارئ.',
      descEn: 'Follow your linked child phone: location, screen time, app controls, and SOS.',
      metaAr: 'إدارة هواتف الأبناء',
      metaEn: 'Child Phone Manager',
      icon: Radar,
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
    },
    clinic: {
      tab: 'clinic',
      titleAr: 'الطبيبة والاستشارات',
      titleEn: 'Smart Clinic',
      descAr: 'د. مريم لإرشادات الأطفال وأ. سلمى للدعم الأسري — معلومات عامة ولا تغني عن الطبيب.',
      descEn: 'Dr. Mariam & Ms. Salma general family guidance.',
      metaAr: 'د. مريم وأ. سلمى',
      metaEn: 'Smart Guidance',
      icon: Stethoscope,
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
    },
    store: {
      tab: 'store',
      titleAr: 'الباقات والأسعار',
      titleEn: 'Plans & Pricing',
      descAr: 'تفاصيل النسخة المجانية الحالية وخطط الباقات المستقبلية المخطط لها.',
      descEn: 'Current free version details and planned future packages.',
      metaAr: 'مجانية حالياً',
      metaEn: 'Currently Free',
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
    <section className="py-4 sm:py-6 px-3 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-6 overflow-x-clip">
      {/* Owner Live Global Announcement Banner ONLY when explicitly activated by Owner */}
      {appConfig.announcementActive && (appConfig.announcementTitle || appConfig.announcementBody) && (
        <div className="rounded-2xl bg-[#FFF4EB] dark:bg-[#18181B] border border-[#FF7900]/45 px-4 py-3 flex items-center gap-3 shadow-xs">
          <span className="w-8 h-8 rounded-full bg-[#FF7900] text-white flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" strokeWidth={2.35} />
          </span>
          <div className="min-w-0 text-xs sm:text-sm leading-relaxed">
            {appConfig.announcementTitle && (
              <strong className="font-black text-[#FF7900] me-1.5">{appConfig.announcementTitle}:</strong>
            )}
            <span className="font-bold text-[#111114] dark:text-neutral-100">{appConfig.announcementBody}</span>
          </div>
        </div>
      )}

      {/* 1. Clean Hero Section: Logo, Short Definition, and ONE Clear Primary CTA ("ابدئي مجاناً") */}
      <div className="rounded-3xl orange-luxury-card overflow-hidden border border-[#FF7900]/35">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-5 text-start">
            {/* Brand Identity Line */}
            <div className="flex items-center gap-3">
              <img
                src={appIconMark}
                alt={isAr ? 'شعار تطبيق ماميز' : 'Mammies Logo'}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl object-cover ring-2 ring-[#FF7900] shrink-0"
                referrerPolicy="no-referrer"
              />
              <div>
                <div className="text-base sm:text-lg font-black text-white leading-tight">
                  {isAr ? 'ماميز (Mammies)' : 'Mammies'}
                </div>
                <div className="text-xs sm:text-sm font-bold text-[#FF7900] mt-0.5">
                  {isAr ? 'النسخة الحالية مجانية للتجربة والتسويق' : 'Currently Free Marketing & Trial Version'}
                </div>
              </div>
            </div>

            {/* Clear Headline & Short Definition — Radar Leads as #1 Hero Feature */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-[#FF7900]">
                <Radar className="w-4 h-4 shrink-0" />
                <span>{isAr ? 'الميزة الرئيسية: رادار هواتف الأبناء' : 'Flagship Feature: Child Phone Radar'}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-white leading-[1.3] [text-wrap:balance]">
                {isAr
                  ? 'رادار هواتف الأبناء — اطمئني على أولادكِ ونظّمي وقت الشاشة'
                  : 'Child Phone Radar — Stay Connected & Guide Screen Time'}
              </h1>
              <p className="text-sm sm:text-base font-semibold leading-relaxed text-neutral-200 max-w-xl">
                {isAr
                  ? 'اربطي هاتف طفلكِ بالكود لمتابعة الموقع عند منح الإذن، تنظيم وقت الشاشة، تقييد التطبيقات، واستقبال تنبيه الطوارئ SOS — مع أجندة الأسرة والطبيبة الذكية ويوميات الرضيع في مكان واحد.'
                  : 'Link your child phone by code for location check with permission, screen time rules, app controls, and SOS alerts — plus Family Agenda, Smart Assistant, and Baby Tracker.'}
              </p>
            </div>

            {/* Lead CTA + Direct Radar Preview */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={handlePrimaryCta}
                disabled={authLoading}
                className="min-h-[52px] px-7 rounded-2xl orange-luxury-accent hover:opacity-95 text-white text-base font-black transition flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-60 w-full sm:w-auto"
              >
                <Radar className="w-5 h-5 shrink-0" />
                <span>
                  {authLoading
                    ? isAr
                      ? 'جارٍ التحميل...'
                      : 'Loading...'
                    : user
                    ? isAr
                      ? 'افتحي رادار الأبناء الآن'
                      : 'Open Child Radar'
                    : isAr
                    ? 'ابدئي مجاناً — فعّلي الرادار'
                    : 'Start Free — Open Radar'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => openRadarAt('monitor')}
                className="min-h-[52px] px-5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-black transition flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
              >
                <span>{isAr ? 'معاينة الرادار الآن' : 'Preview Radar'}</span>
                <ArrowIcon className="w-4 h-4 text-[#FF7900]" />
              </button>
            </div>

            <div className="text-xs font-bold text-neutral-300">
              {isAr
                ? 'النسخة الحالية مجانية للتجربة · بدون بطاقة بنكية أو بوابة دفع مفعّلة حالياً'
                : 'Currently free trial · No card or active online checkout'}
            </div>
          </div>

          {/* Clean Visual Column */}
          <div className="lg:col-span-5 h-48 sm:h-64 lg:h-full bg-[#18181B] border-t lg:border-t-0 lg:border-s border-white/10">
            {!heroImgFailed ? (
              <img
                src={familyRadarHeroImg}
                alt={isAr ? 'تطبيق ماميز — رادار هواتف الأبناء ورعاية الأسرة' : 'Mammies Child Phone Radar overview'}
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full object-cover block"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2">
                <Radar className="w-10 h-10 text-[#FF7900]" />
                <span className="text-sm font-bold text-neutral-200">
                  {isAr ? 'رادار هواتف الأبناء وأدوات التربية' : 'Child Phone Radar & Parenting Tools'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Flagship Compact Child Phone Radar Shortcuts (Immediately under Hero) */}
      <div className="rounded-3xl orange-surface-card border border-[#FF7900]/35 p-5 sm:p-6 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white flex items-center gap-2">
              <Radar className="w-5 h-5 text-[#FF7900] shrink-0" />
              <span>{isAr ? 'أدوات رادار هواتف الأبناء' : 'Child Phone Radar Tools'}</span>
            </h2>
            <p className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 mt-0.5">
              {isAr
                ? 'الموقع ووقت الشاشة والتنبيه الفوري — والتحكم في الخلفية وحظر التطبيقات عبر تطبيق أندرويد المرافق (APK).'
                : 'Location, screen time, and SOS alerts — background tracking and app blocking run via the Android companion APK.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openRadarAt('pair')}
            className="min-h-[40px] px-4 rounded-xl bg-[#FF7900] hover:bg-[#e66d00] text-white text-xs sm:text-sm font-black transition cursor-pointer shrink-0"
          >
            {isAr ? 'ربط هاتف ابنكِ ←' : 'Pair Child Phone →'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {radarCapabilityTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={tile.action}
                className="rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200/80 dark:border-white/10 hover:border-[#FF7900] p-3 flex items-center gap-2.5 text-start transition cursor-pointer group min-h-[60px]"
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    tile.highlight
                      ? 'orange-luxury-accent text-white shadow-xs'
                      : 'bg-white dark:bg-white/10 text-[#FF7900]'
                  }`}
                >
                  <Icon className="w-4 h-4" strokeWidth={2.25} />
                </span>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-black text-[#111114] dark:text-white leading-snug truncate">
                    {isAr ? tile.titleAr : tile.titleEn}
                  </div>
                  <div className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 truncate">
                    {isAr ? tile.subAr : tile.subEn}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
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
      <div className="rounded-3xl orange-surface-card p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg sm:text-xl font-black text-[#111114] dark:text-white">
            {isAr ? 'إزاي تبدئي وتربطي هاتف طفلكِ في 3 خطوات واضحة؟' : 'How to Start in 3 Clear Steps'}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-neutral-600 dark:text-neutral-300">
            {isAr
              ? 'التسجيل بالبريد الإلكتروني أو حساب Google (ورقم الواتساب اختياري للمساعدة فقط).'
              : 'Sign up with Email or Google (WhatsApp is optional for support only).'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#111114] dark:text-white">
              <span className="w-7 h-7 rounded-xl bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono shrink-0">1</span>
              <span>{isAr ? 'أنشئي حساب ولي الأمر' : 'Create Parent Account'}</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'اضغطي «ابدئي مجاناً» وسجّلي بالبريد الإلكتروني وكلمة المرور أو بحساب Google.'
                : 'Tap Start Free and sign in using Email & Password or your Google account.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#111114] dark:text-white">
              <span className="w-7 h-7 rounded-xl bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono shrink-0">2</span>
              <span>{isAr ? 'خدي كود الأسرة' : 'Get Your Family Code'}</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'بعد دخولك، افتحي «رادار الأسرة» ← «كود الربط والـ QR» ليظهر كود الأسرة الخاص بكِ.'
                : 'After signing in, open Family Radar -> Pairing Code & QR to view your family code.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#F5F5F7] dark:bg-[#111114] border border-neutral-200 dark:border-white/10 space-y-1.5">
            <div className="flex items-center gap-2 text-sm sm:text-base font-black text-[#111114] dark:text-white">
              <span className="w-7 h-7 rounded-xl bg-[#FF7900] text-white flex items-center justify-center text-xs font-mono shrink-0">3</span>
              <span>{isAr ? 'اربطي هاتف طفلكِ' : 'Link Child Phone'}</span>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
              {isAr
                ? 'افتحي التطبيق على هاتف الطفل، اختاري «وضع هاتف الأبناء»، وأدخلي الكود للتفعيل.'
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
              {isAr ? 'النسخة الحالية مجانية' : 'Currently free'}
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
        <div className="rounded-2xl bg-[#111114] text-white border border-[#FF7900]/35 p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" strokeWidth={2.25} />
            </span>
            <div className="min-w-0">
              <div className="text-sm font-black text-white">
                {isAr ? 'تطبيق ماميز للأندرويد متاح للتنزيل المباشر' : 'Mammies Android App Available'}
              </div>
              <div className="text-xs text-neutral-400">
                {isAr ? 'حمّلي التطبيق على هاتفكِ أو هاتف طفلكِ مجاناً' : 'Download on Android phones'}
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
            return (
              <button
                key={`${item.tab}-${item.titleEn}`}
                type="button"
                onClick={() => onSelectTab(item.tab)}
                className="group text-start p-5 rounded-2xl orange-surface-card hover:border-[#FF7900] transition duration-200 flex flex-col justify-between gap-3 cursor-pointer h-full min-h-[164px]"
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

      {/* 6. Honest Pricing & Support Summary Banner */}
      <div className="rounded-3xl orange-surface-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs sm:text-sm font-black text-[#FF7900]">
            {isAr ? 'معلومات الاستخدام والباقات' : 'Usage & Plans Information'}
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#111114] dark:text-white leading-snug">
            {isAr
              ? 'النسخة الحالية مجانية للتجربة والتسويق، ولا توجد بوابة دفع إلكترونية مفعّلة حالياً'
              : 'Current version is free for marketing & trial — no online payment gateway is active yet'}
          </h2>
          <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            {isAr
              ? 'يمكنكِ الاطلاع على تفاصيل الباقات المستقبلية المخطط لها من صفحة الأسعار، أو التواصل معنا عبر واتساب لأي استفسار.'
              : 'View planned future package details on the pricing page or contact us via WhatsApp for help.'}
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

          <a
            href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
              'السلام عليكم، أستفسر عن استخدام تطبيق ماميز (Mammies)'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-[#FF7900]" />
            <span>{isAr ? 'واتساب الدعم' : 'WhatsApp'}</span>
          </a>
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
              aAr: 'اضغطي على «ابدئي مجاناً» وسجّلي بالبريد الإلكتروني وكلمة المرور أو بحساب Google. بعد تسجيل الدخول، افتحي تبويب «رادار الأسرة» ← «كود الربط والـ QR» للحصول على كود الأسرة، ثم افتحي التطبيق على هاتف ابنكِ واختاري «وضع هاتف الأبناء» وأدخلي الكود.',
              aEn: 'Tap Start Free and sign in with Email & Password or Google. Then open Family Radar -> Pairing Code & QR to get your Family Code, open Mammies on your child phone in Child Mode, and enter the code.',
            },
            {
              qAr: 'هل التطبيق مجاني دلوقتي؟ وهل في دفع أونلاين مفعّل؟',
              qEn: 'Is the app free right now and is online payment active?',
              aAr: 'أيوه، النسخة الحالية مجانية للتجربة والتسويق، ولا توجد بوابة دفع إلكترونية مفعّلة ولا أي شراء متاح الآن. تقدري تجربي المزايا الموجودة بدون بطاقة بنكية.',
              aEn: 'Yes, the current version is free for marketing and trial, and no online payment gateway is active yet.',
            },
            {
              qAr: 'إيه هي أجندة ومذكرة الأسرة؟ وبياناتي بتتحفظ فين؟',
              qEn: 'What is Family Agenda and where is my data saved?',
              aAr: 'أجندة الأسرة بتديكي صندوق منفصل لكل طفل أو فرد لتسجيل مواقف التربية والكلام الحلو والأحداث اليومية. البيانات بتتحفظ محلياً على جهازك أو في حسابك على Google Firebase حسب صلاحيات كل حساب.',
              aEn: 'Family Agenda gives each member a separate box for parenting notes and memories, saved locally or in your Firebase account.',
            },
            {
              qAr: 'هل استشارات د. مريم وأ. سلمى تغني عن زيارة الدكتور؟',
              qEn: 'Does Smart Clinic replace visiting a real doctor?',
              aAr: 'لأ، الإجابات في تبويب «الطبيبة» هي إرشادات عامة ذكية للتثقيف والدعم التربوي والأسري فقط، ولا تغني أبداً عن زيارة الطبيب أو التوجه للطوارئ عند اللزوم.',
              aEn: 'No, Smart Clinic responses provide general informational guidance only and never replace real medical or emergency care.',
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
                  ? 'عشان نعرضلك نصائح مناسبة، بتستخدمي التطبيق بصفتك:'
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
