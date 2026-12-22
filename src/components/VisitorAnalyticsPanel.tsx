import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import {
  Globe,
  TrendingUp,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  Megaphone,
  ShieldCheck,
  Users,
  Calendar,
  Target,
  Smartphone,
  UserCheck,
  Layers,
} from 'lucide-react';
import { detectDeviceCategory } from '../utils/visitorTracking';

export interface VisitorEntry {
  id: string;
  timestamp?: any;
  userAgent: string;
  referrer: string;
  country: string;
  url?: string;
  deviceType?: 'android' | 'ios' | 'desktop';
  interestSection?: string;
  audienceGender?: 'female' | 'male' | 'unspecified';
  eventType?: string;
  eventLabel?: string;
  visitorUid?: string;
  visitorName?: string;
  visitorEmail?: string;
}

export interface RegisteredVisitorUser {
  uid: string;
  displayName: string;
  email: string;
  plan: string;
}

export interface VisitorLeadEntry {
  id: string;
  contact: string;
  contactType: 'whatsapp' | 'email';
  name?: string;
  source: string;
  country: string;
  deviceType?: string;
  createdAt?: any;
}

interface VisitorAnalyticsPanelProps {
  visitors: VisitorEntry[];
  isAdmin: boolean;
  appUrl: string;
  onSignInGoogle?: () => void;
  compactOverview?: boolean;
  metaPixelId?: string;
  tiktokPixelId?: string;
  googleTagId?: string;
  onSavePixelIds?: (metaId: string, tiktokId: string, googleId: string) => Promise<void> | void;
  isSavingPixels?: boolean;
  registeredUsers?: RegisteredVisitorUser[];
  visitorLeads?: VisitorLeadEntry[];
}

const GEO_COLORS = ['#FF7900', '#F59E0B', '#FB923C', '#10B981', '#FBBF24', '#EA580C'];

const SECTION_LABELS: Record<string, string> = {
  home: 'الرئيسية',
  radar: 'رادار الأبناء',
  clinic: 'الطبيبة الذكية',
  kids: 'التربية والقرآن',
  baby: 'يوميات الرضيع',
  store: 'المتجر والباقات',
};

function toDateObj(ts: any): Date | null {
  if (!ts) return null;
  if (typeof ts.toDate === 'function') {
    const d = ts.toDate();
    return d instanceof Date && !Number.isNaN(d.getTime()) ? d : null;
  }
  if (ts instanceof Date && !Number.isNaN(ts.getTime())) return ts;
  if (typeof ts === 'number' || typeof ts === 'string') {
    const d = new Date(ts);
    return !Number.isNaN(d.getTime()) ? d : null;
  }
  return null;
}

export const VisitorAnalyticsPanel: React.FC<VisitorAnalyticsPanelProps> = ({
  visitors,
  isAdmin,
  appUrl,
  onSignInGoogle,
  compactOverview = false,
  metaPixelId = '',
  tiktokPixelId = '',
  googleTagId = '',
  onSavePixelIds,
  isSavingPixels = false,
  registeredUsers = [],
  visitorLeads = [],
}) => {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(7);
  const [selectedCampaign, setSelectedCampaign] = useState<'facebook_post' | 'whatsapp_group' | 'tiktok_bio'>('facebook_post');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedPost, setCopiedPost] = useState(false);
  const [metaInput, setMetaInput] = useState(metaPixelId);
  const [tiktokInput, setTiktokInput] = useState(tiktokPixelId);
  const [googleInput, setGoogleInput] = useState(googleTagId);
  const [copiedEmail, setCopiedEmail] = useState<string | null>(null);
  const [copiedAllEmails, setCopiedAllEmails] = useState(false);
  const [copiedAllWhatsApp, setCopiedAllWhatsApp] = useState(false);

  useEffect(() => {
    setMetaInput(metaPixelId);
  }, [metaPixelId]);

  useEffect(() => {
    setTiktokInput(tiktokPixelId);
  }, [tiktokPixelId]);

  useEffect(() => {
    setGoogleInput(googleTagId);
  }, [googleTagId]);

  // Build Daily Traffic series for the selected day window (strictly from real Firestore docs)
  const dailySeries = useMemo(() => {
    const now = new Date();
    const dayMap = new Map<string, { iso: string; label: string; visits: number }>();

    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = `${d.getDate()}/${d.getMonth() + 1}`;
      dayMap.set(iso, { iso, label, visits: 0 });
    }

    visitors.forEach((v) => {
      const dt = toDateObj(v.timestamp);
      if (!dt) return;
      const iso = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      const slot = dayMap.get(iso);
      if (slot) {
        slot.visits += 1;
      }
    });

    return Array.from(dayMap.values());
  }, [visitors, rangeDays]);

  // Geographic Distribution breakdown
  const geoBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    visitors.forEach((v) => {
      const key = (v.country || 'مصر 🇪🇬').trim();
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    const total = visitors.length || 1;
    const rows = Array.from(counts.entries())
      .map(([country, count]) => ({
        country,
        shortName: country.replace(/\s+[\u{1F1E6}-\u{1F1FF}🌍]+/gu, '').trim() || country,
        count,
        percent: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    return rows;
  }, [visitors]);

  // Audience Role (Women/Moms vs Men/Dads), Devices & Top Interests
  const audienceStats = useMemo(() => {
    let female = 0;
    let male = 0;
    let unspecified = 0;
    let android = 0;
    let ios = 0;
    let desktop = 0;
    const sectionCounts = new Map<string, number>();

    visitors.forEach((v) => {
      if (v.audienceGender === 'female') female += 1;
      else if (v.audienceGender === 'male') male += 1;
      else unspecified += 1;

      const dev = v.deviceType || detectDeviceCategory(v.userAgent);
      if (dev === 'android') android += 1;
      else if (dev === 'ios') ios += 1;
      else desktop += 1;

      const sec = (v.interestSection || 'home').trim();
      sectionCounts.set(sec, (sectionCounts.get(sec) || 0) + 1);
    });

    const knownGenderTotal = female + male;
    const topSections = Array.from(sectionCounts.entries())
      .map(([id, count]) => ({
        id,
        label: SECTION_LABELS[id] || id,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      female,
      male,
      unspecified,
      knownGenderTotal,
      femalePct: knownGenderTotal > 0 ? Math.round((female / knownGenderTotal) * 100) : 0,
      malePct: knownGenderTotal > 0 ? Math.round((male / knownGenderTotal) * 100) : 0,
      android,
      ios,
      desktop,
      topSections,
    };
  }, [visitors]);

  // Verified signed-in visitors for direct retargeting
  const identifiedVisitors = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<{
      uid: string;
      name: string;
      email: string;
      country: string;
      referrer: string;
      section: string;
      lastSeen: string;
    }> = [];

    visitors.forEach((v) => {
      if (v.visitorEmail && v.visitorUid && !seen.has(v.visitorUid)) {
        seen.add(v.visitorUid);
        const dt = toDateObj(v.timestamp);
        list.push({
          uid: v.visitorUid,
          name: v.visitorName || v.visitorEmail.split('@')[0],
          email: v.visitorEmail,
          country: v.country,
          referrer: v.referrer,
          section: SECTION_LABELS[v.interestSection || 'home'] || 'الرئيسية',
          lastSeen: dt ? dt.toLocaleString('ar-EG') : 'حديثاً',
        });
      }
    });

    registeredUsers.forEach((u) => {
      if (u.email && !seen.has(u.uid)) {
        seen.add(u.uid);
        list.push({
          uid: u.uid,
          name: u.displayName || u.email.split('@')[0],
          email: u.email,
          country: 'حساب مسجل',
          referrer: u.plan === 'pro' ? 'مشتركة Pro' : 'حساب مجاني',
          section: 'تطبيق ماميز (Mammies)',
          lastSeen: 'مسجلة بالتطبيق',
        });
      }
    });

    return list;
  }, [visitors, registeredUsers]);

  const funnelStats = useMemo(() => {
    let appOpen = 0;
    let firstFeatureClick = 0;
    let signIn = 0;
    let aiMessageSent = 0;
    let shareClick = 0;
    visitors.forEach((v) => {
      if (v.eventType === 'app_open') appOpen += 1;
      else if (v.eventType === 'first_feature_click') firstFeatureClick += 1;
      else if (v.eventType === 'sign_in') signIn += 1;
      else if (v.eventType === 'ai_message_sent') aiMessageSent += 1;
      else if (v.eventType === 'share_click') shareClick += 1;
    });
    return { appOpen, firstFeatureClick, signIn, aiMessageSent, shareClick };
  }, [visitors]);

  const egyptCount = useMemo(
    () => visitors.filter((v) => v.country.includes('مصر')).length,
    [visitors]
  );
  const saudiCount = useMemo(
    () => visitors.filter((v) => v.country.includes('السعودية')).length,
    [visitors]
  );
  const gulfOtherCount = useMemo(
    () =>
      visitors.filter(
        (v) =>
          v.country.includes('الإمارات') ||
          v.country.includes('الكويت') ||
          v.country.includes('قطر') ||
          v.country.includes('البحرين')
      ).length,
    [visitors]
  );
  const internationalBotSuspectCount = useMemo(
    () => visitors.filter((v) => (v.country || '').includes('دولية')).length,
    [visitors]
  );
  const realOpenVisits = useMemo(
    () => visitors.filter((v) => (!v.eventType || v.eventType === 'app_open') && !(v.country || '').includes('دولية')).length,
    [visitors]
  );
  const todayVisits = useMemo(() => {
    const now = new Date();
    return visitors.filter((v) => {
      if (v.eventType && v.eventType !== 'app_open') return false;
      const d = toDateObj(v.timestamp);
      return (
        d &&
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
    }).length;
  }, [visitors]);

  const topReferrers = useMemo(() => {
    const counts = new Map<string, number>();
    visitors
      .filter((v) => !v.eventType || v.eventType === 'app_open')
      .forEach((v) => {
        const ref = (v.referrer || 'زيارة مباشرة (Direct)').trim();
        let label = ref;
        if (ref.toLowerCase().includes('facebook') || ref.toLowerCase().includes('fb')) label = 'فيسبوك';
        else if (ref.toLowerCase().includes('tiktok')) label = 'تيك توك';
        else if (ref.toLowerCase().includes('instagram')) label = 'إنستغرام';
        else if (ref.toLowerCase().includes('whatsapp')) label = 'واتساب';
        else if (ref.includes('Direct') || ref.includes('مباشرة')) label = 'زيارة مباشرة';
        else if (ref.startsWith('http')) {
          try {
            label = new URL(ref).hostname;
          } catch {
            label = ref.slice(0, 28);
          }
        }
        counts.set(label, (counts.get(label) || 0) + 1);
      });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [visitors]);

  const openBaseForRates = funnelStats.appOpen > 0 ? funnelStats.appOpen : realOpenVisits;
  const featureClickRate = openBaseForRates > 0 ? ((funnelStats.firstFeatureClick / openBaseForRates) * 100).toFixed(1) : '0.0';
  const signInRate = openBaseForRates > 0 ? ((funnelStats.signIn / openBaseForRates) * 100).toFixed(2) : '0.00';

  const baseShareUrl = useMemo(() => {
    const raw =
      appUrl ||
      (typeof window !== 'undefined' ? window.location.origin : 'https://mammies-4iq7.vercel.app');
    return raw.split('?')[0];
  }, [appUrl]);

  const trackedMarketingUrl = `${baseShareUrl}?utm_source=${selectedCampaign}`;

  const readyPostCopy = useMemo(() => {
    if (selectedCampaign === 'facebook_post') {
      return `لو طفلك بيعاني من العناد أو قلقانة عليه من الموبايل…\nتطبيق ماميز (Mammies) المجاني للأمهات بيجمع لك:\n• دليل حل العناد وشجار الإخوة ولوحة النجوم\n• طبيبة أطفال ومساعدة تربوية فوراً\n• جدول التطعيمات، متابعة الرضاعة، والمصحف المعلم\n\nافتحي التطبيق مباشرة من المتصفح بدون تحميل ثقيل:\n${trackedMarketingUrl}`;
    }
    if (selectedCampaign === 'whatsapp_group') {
      return `أمهات الجروب الجميلات 🌸 تطبيق ماميز (Mammies) متاح دلوقتي مجاناً على المتصفح — فيه حلول لمشكلات العناد والمذاكرة، د. مريم للاستشارات، ويوميات الرضيع:\n${trackedMarketingUrl}`;
    }
    return `تطبيق ماميز (Mammies) الشامل للأم والأسرة — رعاية الطفل، التربية الإيجابية، واستشارات فورية من هنا 👇\n${trackedMarketingUrl}`;
  }, [selectedCampaign, trackedMarketingUrl]);

  const handleCopyTrackedUrl = () => {
    navigator.clipboard?.writeText(trackedMarketingUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleCopyMarketingPost = () => {
    navigator.clipboard?.writeText(readyPostCopy);
    setCopiedPost(true);
    setTimeout(() => setCopiedPost(false), 2400);
  };

  const handleCopySingleEmail = (email: string) => {
    navigator.clipboard?.writeText(email);
    setCopiedEmail(email);
    setTimeout(() => setCopiedEmail(null), 2000);
  };

  const handleCopyAllIdentifiedEmails = () => {
    const all = Array.from(
      new Set(
        [
          ...identifiedVisitors.map((p) => p.email.trim().toLowerCase()),
          ...visitorLeads.filter((l) => l.contactType === 'email').map((l) => l.contact.trim().toLowerCase()),
        ].filter((e) => e && e.includes('@') && e !== 'shariifsay@gmail.com')
      )
    );
    if (all.length === 0) return;
    navigator.clipboard?.writeText(all.join(', '));
    setCopiedAllEmails(true);
    setTimeout(() => setCopiedAllEmails(false), 2500);
  };

  const handleCopyAllLeadWhatsApp = () => {
    const nums = Array.from(
      new Set(
        visitorLeads
          .filter((l) => l.contactType === 'whatsapp')
          .map((l) => `+${l.contact.replace(/^\+/, '')}`)
      )
    );
    if (nums.length === 0) return;
    navigator.clipboard?.writeText(nums.join('\n'));
    setCopiedAllWhatsApp(true);
    setTimeout(() => setCopiedAllWhatsApp(false), 2500);
  };

  if (!isAdmin) {
    return (
      <div className="p-6 rounded-3xl orange-luxury-card space-y-3 text-center">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-black/25 border border-[#FF7900]/40 flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 text-[#FF9E44]" strokeWidth={2.25} />
        </div>
        <h3 className="text-base sm:text-lg font-black text-white">
          بيانات الزوار الحية محمية بحساب المالك
        </h3>
        <p className="text-sm text-orange-100/90 max-w-xl mx-auto leading-relaxed">
          تم فتح المعاينة برمز المرور فقط. لعرض إحصائيات الزوار الفعلية وتوزيعهم الجغرافي من قاعدة البيانات السحابية، يرجى تسجيل الدخول بحساب Google المعتمد للمالك.
        </p>
        {onSignInGoogle && (
          <button
            type="button"
            onClick={onSignInGoogle}
            className="min-h-[44px] px-5 rounded-xl orange-luxury-accent font-black text-sm text-white cursor-pointer inline-flex items-center gap-2 shadow-md"
          >
            <ShieldCheck className="w-4 h-4" strokeWidth={2.25} />
            <span>تسجيل الدخول بحساب Google لعرض الإحصائيات</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Main Analytics Dashboard Card */}
      <div className="p-5 sm:p-6 rounded-3xl orange-luxury-card space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/15">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 text-base sm:text-lg font-black text-white">
              <TrendingUp className="w-5 h-5 text-[#FF9E44]" strokeWidth={2.35} />
              <span>لوحة بيانات الزوار والتوزيع الجغرافي</span>
            </div>
            <p className="text-sm text-orange-100/90 font-semibold">
              إجمالي الزوار الفعليين، توزيع الدول، اهتمامات النساء والرجال، وحركة المرور اليومية المباشرة.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-black/30 border border-white/15 shrink-0 self-start sm:self-auto">
            {([7, 14, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`min-h-[38px] px-3 rounded-lg text-xs sm:text-sm font-black transition cursor-pointer ${
                  rangeDays === days
                    ? 'bg-[#FF7900] text-white shadow-sm'
                    : 'text-orange-100/80 hover:text-white'
                }`}
              >
                {days} أيام
              </button>
            ))}
          </div>
        </div>

        {/* 4 Summary KPIs (Clean separation of real visits vs bot/international traffic) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl orange-luxury-subcard space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-orange-100">
              <span>زيارات عربية (أقرب للبشر)</span>
              <Users className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
              {realOpenVisits}
            </div>
            <div className="text-xs text-emerald-300 font-bold tabular-nums">
              اليوم: {todayVisits} فتح تطبيق
            </div>
          </div>

          <div className="p-4 rounded-2xl orange-luxury-subcard space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-orange-100">
              <span>زوار مصر 🇪🇬</span>
              <MapPin className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
              {egyptCount}
            </div>
            <div className="text-xs text-orange-200 font-semibold tabular-nums">
              {visitors.length > 0 ? `${Math.round((egyptCount / visitors.length) * 100)}% من السجل` : '0%'}
            </div>
          </div>

          <div className="p-4 rounded-2xl orange-luxury-subcard space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-orange-100">
              <span>السعودية والخليج</span>
              <MapPin className="w-4 h-4 text-amber-300" strokeWidth={2.3} />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-white font-mono tabular-nums">
              {saudiCount + gulfOtherCount}
            </div>
            <div className="text-xs text-orange-200 font-semibold tabular-nums">
              السعودية: {saudiCount} · غيرها: {gulfOtherCount}
            </div>
          </div>

          <div className="p-4 rounded-2xl orange-luxury-subcard space-y-1.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-orange-100">
              <span>دولية / بوتات محتملة</span>
              <Globe className="w-4 h-4 text-amber-200" strokeWidth={2.3} />
            </div>
            <div className="text-2xl sm:text-3xl font-black text-amber-200 font-mono tabular-nums">
              {internationalBotSuspectCount}
            </div>
            <div className="text-xs text-orange-200/80 font-semibold tabular-nums">
              إجمالي السجلات: {visitors.length}
            </div>
          </div>
        </div>

        {/* 5-Step Funnel Analytics Row + Conversion Rates */}
        <div className="p-4 rounded-2xl bg-black/25 border border-white/15 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-black text-white">
            <span>تحليلات التفاعل والتحويل (Funnel Events)</span>
            <span className="text-[11px] font-bold text-emerald-300 tabular-nums">
              تفاعل: {featureClickRate}% · تسجيل: {signInRate}%
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
            {[
              { label: 'فتح التطبيق', count: funnelStats.appOpen, color: 'text-white' },
              { label: 'أول ضغطة ميزة', count: funnelStats.firstFeatureClick, color: 'text-amber-300' },
              { label: 'تسجيل الدخول', count: funnelStats.signIn, color: 'text-emerald-300' },
              { label: 'رسالة للمساعد', count: funnelStats.aiMessageSent, color: 'text-sky-300' },
              { label: 'ضغط مشاركة', count: funnelStats.shareClick, color: 'text-[#FFBE7B]' },
            ].map((ev) => (
              <div key={ev.label} className="p-3 rounded-xl bg-white/10 space-y-1">
                <div className={`text-xl font-black font-mono tabular-nums ${ev.color}`}>
                  {ev.count}
                </div>
                <div className="text-[11px] font-bold text-orange-100">{ev.label}</div>
              </div>
            ))}
          </div>

          {topReferrers.length > 0 && (
            <div className="pt-2 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-orange-200">أهم مصادر الزيارات:</span>
              {topReferrers.map((r) => (
                <span
                  key={r.name}
                  className="px-2.5 py-1 rounded-lg bg-white/10 text-white font-bold tabular-nums"
                >
                  {r.name}: {r.count}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Audience Gender (Women vs Men), Devices & Top Interests Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-black/25 border border-white/15 space-y-2.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-black text-white">
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
                <span>اهتمامات النساء مقابل الرجال</span>
              </span>
              <span className="text-[11px] font-bold text-orange-200">
                {audienceStats.knownGenderTotal} محدد
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-orange-50 font-bold">
                <span>أمهات / نساء</span>
                <span className="font-mono tabular-nums">
                  {audienceStats.female} ({audienceStats.femalePct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#FF7900] rounded-full transition-all"
                  style={{ width: `${Math.max(audienceStats.female > 0 ? 6 : 0, audienceStats.femalePct)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-orange-50 font-bold pt-1">
                <span>آباء / رجال</span>
                <span className="font-mono tabular-nums">
                  {audienceStats.male} ({audienceStats.malePct}%)
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all"
                  style={{ width: `${Math.max(audienceStats.male > 0 ? 6 : 0, audienceStats.malePct)}%` }}
                />
              </div>
            </div>
            <p className="text-[11px] text-orange-100/75 leading-relaxed">
              تُحسب من اختيار الزائر لصفته داخل التطبيق ({audienceStats.unspecified} زيارة مجهولة بدون تحديد؛ ولرؤية جنس الزوار المجهولين اربط Meta أو TikTok Pixel أدناه).
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-black/25 border border-white/15 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-white">
              <Smartphone className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
              <span>أجهزة الزوار</span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-1 text-center">
              <div className="p-2.5 rounded-xl bg-white/10">
                <div className="text-lg font-black text-white font-mono tabular-nums">{audienceStats.android}</div>
                <div className="text-[11px] font-bold text-emerald-300">Android</div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/10">
                <div className="text-lg font-black text-white font-mono tabular-nums">{audienceStats.ios}</div>
                <div className="text-[11px] font-bold text-orange-200">iPhone</div>
              </div>
              <div className="p-2.5 rounded-xl bg-white/10">
                <div className="text-lg font-black text-white font-mono tabular-nums">{audienceStats.desktop}</div>
                <div className="text-[11px] font-bold text-amber-200">Desktop</div>
              </div>
            </div>
            <p className="text-[11px] text-orange-100/75 leading-relaxed">
              معرفة نظام تشغيل الزائر تساعدك في توجيه إعلانات تطبيق الأندرويد أو التثبيت المباشر على الآيفون.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-black/25 border border-white/15 space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-white">
              <Layers className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
              <span>الأقسام الأكثر اهتماماً</span>
            </div>
            {audienceStats.topSections.length === 0 ? (
              <div className="text-xs text-orange-100/70 py-4 text-center">
                ستظهر الأقسام الأكثر جذباً للزوار فور تسجيل الزيارات.
              </div>
            ) : (
              <div className="space-y-1.5">
                {audienceStats.topSections.slice(0, 4).map((sec) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-white"
                  >
                    <span>{sec.label}</span>
                    <span className="font-mono tabular-nums text-[#FFBE7B]">{sec.count}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Charts Split: Daily Traffic AreaChart + Geographic Distribution BarChart */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Daily Traffic Chart */}
          <div className="lg:col-span-7 p-4 sm:p-5 rounded-2xl bg-black/25 border border-white/15 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
                <span>حركة المرور اليومية (آخر {rangeDays} أيام)</span>
              </h4>
              <span className="text-xs font-bold text-orange-200 tabular-nums">
                {dailySeries.reduce((sum, item) => sum + item.visits, 0)} زيارة خلال الفترة
              </span>
            </div>

            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailySeries} margin={{ top: 10, right: 12, left: -16, bottom: 4 }}>
                  <defs>
                    <linearGradient id="mammiesOrangeFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF7900" stopOpacity={0.68} />
                      <stop offset="95%" stopColor="#FF7900" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#FDBA74"
                    tick={{ fill: '#FFEDD5', fontSize: 12, fontWeight: 700 }}
                    tickLine={false}
                    axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#FDBA74"
                    tick={{ fill: '#FFEDD5', fontSize: 12, fontWeight: 700 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#2B0D04',
                      border: '1px solid rgba(255, 121, 0, 0.7)',
                      borderRadius: '12px',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                    }}
                    formatter={(value: any) => [`${value} زائر`, 'الزيارات']}
                    labelFormatter={(lbl) => `التاريخ: ${lbl}`}
                  />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    stroke="#FF7900"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#mammiesOrangeFill)"
                    activeDot={{ r: 6, fill: '#FFFFFF', stroke: '#FF7900', strokeWidth: 3 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Geographic Distribution Panel & Recharts BarChart */}
          <div className="lg:col-span-5 p-4 sm:p-5 rounded-2xl bg-black/25 border border-white/15 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#FF9E44]" strokeWidth={2.3} />
                <span>التوزيع الجغرافي للزوار</span>
              </h4>
              <span className="text-xs font-bold text-orange-200 tabular-nums">
                {geoBreakdown.length} {geoBreakdown.length === 1 ? 'دولة' : 'دول'}
              </span>
            </div>

            {geoBreakdown.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center p-4 rounded-xl border border-dashed border-white/20 text-sm text-orange-100/85 leading-relaxed">
                لا توجد بيانات جغرافية بعد. بمجرد فتح أي زائر للرابط المسجل سيتم رسم توزيع الدول هنا تلقائياً.
              </div>
            ) : (
              <>
                <div className="h-44 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={geoBreakdown.slice(0, 6)} margin={{ top: 6, right: 8, left: -18, bottom: 2 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.12)" vertical={false} />
                      <XAxis
                        dataKey="shortName"
                        stroke="#FDBA74"
                        tick={{ fill: '#FFEDD5', fontSize: 12, fontWeight: 700 }}
                        tickLine={false}
                        axisLine={{ stroke: 'rgba(255,255,255,0.2)' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        stroke="#FDBA74"
                        tick={{ fill: '#FFEDD5', fontSize: 12, fontWeight: 700 }}
                        tickLine={false}
                        axisLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#2B0D04',
                          border: '1px solid rgba(255, 121, 0, 0.7)',
                          borderRadius: '12px',
                          color: '#FFFFFF',
                          fontSize: '13px',
                          fontWeight: 700,
                        }}
                        formatter={(value: any) => [`${value} زائر`, 'عدد الزوار']}
                      />
                      <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={42}>
                        {geoBreakdown.slice(0, 6).map((_, index) => (
                          <Cell key={`geo-cell-${index}`} fill={GEO_COLORS[index % GEO_COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2">
                  {geoBreakdown.slice(0, 5).map((item, idx) => (
                    <div key={item.country} className="space-y-1">
                      <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-white">
                        <span>{item.country}</span>
                        <span className="font-mono tabular-nums text-orange-200">
                          {item.count} ({item.percent}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(4, item.percent)}%`,
                            backgroundColor: GEO_COLORS[idx % GEO_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Retargeting Pixels + Identified Visitors + UTM Builder (Full Visitors Tab) */}
      {!compactOverview && (
        <>
          {/* Meta & TikTok Retargeting Pixels + Signed-In Visitors List */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Pixel & Google Tag Config Card */}
            <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-[#2E2A27]">
                <div className="flex items-center gap-2 text-base font-black text-stone-900 dark:text-white">
                  <Target className="w-5 h-5 text-[#EA580C]" strokeWidth={2.35} />
                  <span>بيكسلات إعادة الاستهداف (Meta · TikTok · Google)</span>
                </div>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                  {metaPixelId || tiktokPixelId || googleTagId ? 'نشط' : 'جاهز للربط'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                لإعادة استهداف كل زائر عابر دخل التطبيق بإعلانات ممولة لاحقاً على فيسبوك وإنستغرام وتيك توك وجوجل، أدخل معرّف البيكسل أو العلامة هنا ليتم تفعيلها تلقائياً داخل التطبيق:
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-200 mb-1">
                    معرّف Meta Pixel (فيسبوك وإنستغرام — أرقام فقط):
                  </label>
                  <input
                    type="text"
                    value={metaInput}
                    onChange={(e) => setMetaInput(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="مثال: 123456789012345"
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs sm:text-sm font-mono font-bold text-stone-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-200 mb-1">
                    معرّف TikTok Pixel (تيك توك):
                  </label>
                  <input
                    type="text"
                    value={tiktokInput}
                    onChange={(e) => setTiktokInput(e.target.value.replace(/[^A-Za-z0-9_-]/g, ''))}
                    placeholder="مثال: C8ABCD12345XYZ"
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs sm:text-sm font-mono font-bold text-stone-900 dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 dark:text-stone-200 mb-1">
                    معرّف Google Tag (GA4 أو Google Ads — مثال: G-XXXX أو AW-XXXX):
                  </label>
                  <input
                    type="text"
                    value={googleInput}
                    onChange={(e) => setGoogleInput(e.target.value.replace(/[^A-Za-z0-9_-]/g, '').toUpperCase())}
                    placeholder="مثال: G-1234567890 أو AW-987654321"
                    dir="ltr"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-xs sm:text-sm font-mono font-bold text-stone-900 dark:text-white"
                  />
                </div>

                {onSavePixelIds && (
                  <button
                    type="button"
                    disabled={isSavingPixels}
                    onClick={() => onSavePixelIds(metaInput.trim(), tiktokInput.trim(), googleInput.trim())}
                    className="w-full min-h-[44px] px-5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 shadow-sm"
                  >
                    <Check className="w-4 h-4" strokeWidth={2.3} />
                    <span>{isSavingPixels ? 'جارٍ الحفظ والتفعيل...' : 'حفظ وتفعيل بيكسلات إعادة الاستهداف'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Identified / Signed-In Visitors List for Direct Retargeting */}
            <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-[#2E2A27]">
                <h4 className="text-base font-black text-stone-900 dark:text-white flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-[#EA580C]" strokeWidth={2.35} />
                  <span>الزوار المعرّفون لإعادة الاستهداف ({identifiedVisitors.length})</span>
                </h4>
                <div className="flex items-center gap-2">
                  {identifiedVisitors.length > 0 && (
                    <button
                      type="button"
                      onClick={handleCopyAllIdentifiedEmails}
                      className="min-h-[32px] px-3 rounded-lg orange-luxury-accent text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                    >
                      {copiedAllEmails ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedAllEmails ? 'تم نسخ جميع الإيميلات' : 'نسخ كل الإيميلات'}</span>
                    </button>
                  )}
                  <span className="text-xs font-bold text-stone-500 dark:text-stone-400">
                    سجلّوا بحساب Google
                  </span>
                </div>
              </div>

              {identifiedVisitors.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-dashed border-stone-300 dark:border-[#3A3430] text-stone-600 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                  المتصفح لا يكشف هوية الزائر المجهول تلقائياً حمايةً للخصوصية. بمجرد تسجيل الزائر بحساب Google يظهر اسمه وبريده والقسم الذي تصفحه هنا لإعادة استهدافه مباشرة.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                  {identifiedVisitors.map((person) => (
                    <div
                      key={person.uid}
                      className="p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-black text-stone-900 dark:text-stone-100 truncate">
                          {person.name} · <span className="text-xs font-bold text-[#EA580C] dark:text-[#FF9E44]">{person.section}</span>
                        </div>
                        <div className="text-xs font-mono text-stone-600 dark:text-stone-400 truncate" dir="ltr">
                          {person.email}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">
                          {person.country} · {person.referrer} · {person.lastSeen}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopySingleEmail(person.email)}
                        className="min-h-[36px] px-3 rounded-xl border border-stone-300 dark:border-[#3A3430] text-stone-800 dark:text-stone-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:border-[#FF7900]"
                      >
                        {copiedEmail === person.email ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-[#EA580C]" />}
                        <span>{copiedEmail === person.email ? 'تم النسخ' : 'نسخ البريد'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Passing Visitors Opt-In Leads (WhatsApp & Email without sign-in) */}
          <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-[#2E2A27]">
              <div>
                <h4 className="text-base font-black text-stone-900 dark:text-white flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" strokeWidth={2.35} />
                  <span>الزوار العابرون المسجلون للتواصل (واتساب وبريد — {visitorLeads.length})</span>
                </h4>
                <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  كل زائر ترك رقم الواتساب أو الإيميل في الصفحة الرئيسية قبل الخروج دون تسجيل دخول، مع زر مراسلة واتساب بضغطة واحدة.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {visitorLeads.some((l) => l.contactType === 'whatsapp') && (
                  <button
                    type="button"
                    onClick={handleCopyAllLeadWhatsApp}
                    className="min-h-[34px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {copiedAllWhatsApp ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAllWhatsApp ? 'تم نسخ أرقام الواتساب' : 'نسخ كل أرقام الواتساب'}</span>
                  </button>
                )}
              </div>
            </div>

            {visitorLeads.length === 0 ? (
              <div className="p-5 text-center rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-dashed border-stone-300 dark:border-[#3A3430] text-stone-600 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
                بمجرد كتابة أي زائر عابر لرقم الواتساب أو البريد الإلكتروني في صندوق المتابعة بالصفحة الرئيسية سيظهر هنا فوراً لتتمكني من متابعته وإعادة استهدافه.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[320px] overflow-y-auto pr-1">
                {visitorLeads.map((lead) => {
                  const dt = toDateObj(lead.createdAt);
                  const waMessage = encodeURIComponent(
                    `أهلاً بكِ يا ماما 🌸 معك فريق تطبيق ماميز (Mammies). يسعدنا مساعدتكِ في تفعيل التجربة المجانية 24 ساعة من هنا:\n${baseShareUrl}`
                  );
                  return (
                    <div
                      key={lead.id}
                      className="p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-black text-stone-900 dark:text-stone-100 truncate">
                          {lead.name || (lead.contactType === 'whatsapp' ? 'زائر واتساب' : 'زائر بريد')}{' '}
                          <span className="text-[11px] font-bold text-[#EA580C] dark:text-[#FF9E44]">
                            · {lead.country}
                          </span>
                        </div>
                        <div className="text-xs font-mono text-stone-700 dark:text-stone-300 truncate" dir="ltr">
                          {lead.contactType === 'whatsapp' ? `+${lead.contact}` : lead.contact}
                        </div>
                        <div className="text-[11px] text-stone-500 dark:text-stone-400">
                          {lead.deviceType || 'web'} · {dt ? dt.toLocaleString('ar-EG') : 'الآن'}
                        </div>
                      </div>

                      {lead.contactType === 'whatsapp' ? (
                        <a
                          href={`https://wa.me/${lead.contact}?text=${waMessage}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>مراسلة واتساب</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleCopySingleEmail(lead.contact)}
                          className="min-h-[36px] px-3 rounded-xl border border-stone-300 dark:border-[#3A3430] text-stone-800 dark:text-stone-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:border-[#FF7900]"
                        >
                          {copiedEmail === lead.contact ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-[#EA580C]" />}
                          <span>{copiedEmail === lead.contact ? 'تم النسخ' : 'نسخ البريد'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Trackable UTM Campaign Builder + Ready Posts */}
            <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 space-y-4 shadow-sm">
              <div className="flex items-center gap-2.5 text-base font-black text-stone-900 dark:text-white">
                <Megaphone className="w-5 h-5 text-[#EA580C]" strokeWidth={2.35} />
                <span>مولّد روابط التسويق وصيغ النشر الجاذبة</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'facebook_post', label: 'منشور فيسبوك' },
                  { id: 'whatsapp_group', label: 'جروبات واتساب' },
                  { id: 'tiktok_bio', label: 'تيك توك / إنستغرام' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCampaign(c.id as typeof selectedCampaign)}
                    className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-black transition cursor-pointer ${
                      selectedCampaign === c.id
                        ? 'orange-luxury-accent text-white shadow-sm'
                        : 'bg-stone-100 dark:bg-[#26221F] text-stone-700 dark:text-stone-200 hover:bg-orange-50 dark:hover:bg-[#332B26]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-stone-800 dark:text-orange-200 truncate select-all" dir="ltr">
                  {trackedMarketingUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyTrackedUrl}
                  className="min-h-[38px] px-3.5 rounded-xl orange-luxury-accent text-white font-black text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'تم النسخ' : 'نسخ الرابط'}</span>
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-xs sm:text-sm font-bold text-stone-700 dark:text-stone-300">
                  نص منشور جاهز للنسخ (يجذب الأمهات بدل الروابط المباشرة الصامتة):
                </label>
                <textarea
                  readOnly
                  value={readyPostCopy}
                  rows={6}
                  className="w-full p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] text-sm text-stone-800 dark:text-stone-100 leading-relaxed"
                />
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyMarketingPost}
                    className="min-h-[42px] px-4 rounded-xl orange-luxury-card font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer"
                  >
                    {copiedPost ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4 text-[#FF9E44]" />}
                    <span>{copiedPost ? 'تم نسخ نص المنشور بالكامل' : 'نسخ المنشور بالرابط المتتبّع'}</span>
                  </button>
                  <a
                    href={trackedMarketingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[42px] px-4 rounded-xl border border-stone-300 dark:border-[#3A3430] text-stone-800 dark:text-stone-200 font-bold text-xs sm:text-sm flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-4 h-4 text-[#EA580C]" />
                    <span>تجربة الرابط الآن</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Real Visitors Log */}
            <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#1B1917] border border-orange-900/15 dark:border-[#FF7900]/30 space-y-4 shadow-sm">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-200 dark:border-[#2E2A27]">
                <h4 className="text-base font-black text-stone-900 dark:text-white">
                  سجل آخر الزيارات المباشرة ({visitors.length})
                </h4>
                <span className="text-xs font-bold text-[#EA580C] dark:text-[#FF9E44]">
                  تحديث لحظي
                </span>
              </div>

              {visitors.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-dashed border-stone-300 dark:border-[#3A3430] text-stone-600 dark:text-stone-400 text-sm leading-relaxed">
                  لا توجد زيارات مسجلة بعد في قاعدة البيانات. انسخي الرابط المتتبّع من الجهة المقابلة أو افتحيه من هاتف آخر وسيظهر هنا مع الدولة والمصدر فوراً.
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                  {visitors.slice(0, 50).map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="p-3.5 rounded-2xl bg-[#FAF8F5] dark:bg-[#12100F] border border-stone-200 dark:border-[#2E2A27] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-black text-stone-900 dark:text-stone-100">
                          <span>{item.country}</span>
                          <span aria-hidden="true" className="text-stone-400">·</span>
                          <span className="text-xs sm:text-sm font-bold text-[#EA580C] dark:text-[#FF9E44]">
                            {item.referrer}
                          </span>
                          {item.audienceGender && item.audienceGender !== 'unspecified' && (
                            <>
                              <span aria-hidden="true" className="text-stone-400">·</span>
                              <span className="text-xs font-bold text-stone-700 dark:text-stone-300">
                                {item.audienceGender === 'female' ? 'أم/سيدة' : 'أب/رجل'}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="text-xs font-mono text-stone-500 dark:text-stone-400 truncate max-w-md">
                          {item.visitorName ? `${item.visitorName} (${item.visitorEmail}) · ` : ''}
                          {item.userAgent}
                        </div>
                      </div>
                      <div className="text-xs font-mono text-stone-600 dark:text-stone-300 tabular-nums shrink-0">
                        {item.timestamp?.toDate ? item.timestamp.toDate().toLocaleString('ar-EG') : 'منذ لحظات'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
