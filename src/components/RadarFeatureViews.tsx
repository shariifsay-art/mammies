import React, { useEffect, useState } from 'react';
import {
  Clock,
  Lock,
  Unlock,
  BellRing,
  ShieldAlert,
  MapPin,
  Battery,
  BatteryCharging,
  Wifi,
  Navigation,
  RefreshCw,
  QrCode,
  Copy,
  Check,
  Share2,
  ShieldOff,
  Plus,
  Trash2,
  Gamepad2,
  MessageSquare,
  GraduationCap,
  PlaySquare,
  Globe,
  Phone,
  Volume2,
  BookOpen,
  Moon,
  Sparkles,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { DEFAULT_MONITORED_APPS } from '../utils/parentalProtocol';

export interface RadarChildItem {
  id: string;
  name: string;
  deviceName: string;
  battery: number;
  isCharging: boolean;
  isOnline: boolean;
  lat?: number;
  lng?: number;
  distanceMeters: number;
  locationName: string;
  allowedMinutes: number;
  usedMinutes: number;
  isLocked: boolean;
  sosActive: boolean;
  sosTime?: string;
  safeCheckInTime?: string;
  blockedApps?: string[];
  appLockActive?: boolean;
  lastUpdated: string;
}

interface SafeZoneItem {
  id: string;
  name: string;
  radiusMeters: number;
  enabled: boolean;
  tone: 'teal' | 'orange' | 'violet';
}

interface EmergencyContact {
  id: string;
  role: string;
  name: string;
  phone: string;
}

const DEFAULT_SAFE_ZONES: SafeZoneItem[] = [
  { id: 'home', name: 'المنزل', radiusMeters: 200, enabled: true, tone: 'teal' },
  { id: 'school', name: 'المدرسة', radiusMeters: 500, enabled: true, tone: 'orange' },
  { id: 'grandma', name: 'بيت الجدة', radiusMeters: 300, enabled: true, tone: 'violet' },
];

const DEFAULT_CONTACTS: EmergencyContact[] = [
  { id: 'father', role: 'الأب', name: 'جهة اتصال أساسية', phone: '' },
  { id: 'mother', role: 'الأم', name: 'جهة اتصال ثانية', phone: '' },
];

type AppCategory = 'all' | 'games' | 'social' | 'edu' | 'blocked';

interface AppCatalogMeta {
  id: string;
  nameAr: string;
  category: Exclude<AppCategory, 'all' | 'blocked'>;
  categoryAr: string;
  bgClass: string;
  textClass: string;
  icon: 'video' | 'game' | 'social' | 'browser' | 'edu';
}

const EXTENDED_APPS_META: AppCatalogMeta[] = [
  {
    id: 'youtube',
    nameAr: 'يوتيوب',
    category: 'social',
    categoryAr: 'ترفيه وفيديو',
    bgClass: 'bg-[#FEECEE] dark:bg-rose-500/15',
    textClass: 'text-[#E11D48] dark:text-rose-300',
    icon: 'video',
  },
  {
    id: 'roblox',
    nameAr: 'ألعاب روبلوكس',
    category: 'games',
    categoryAr: 'ألعاب',
    bgClass: 'bg-[#FFF5EB] dark:bg-orange-500/15',
    textClass: 'text-[#E06D10] dark:text-orange-300',
    icon: 'game',
  },
  {
    id: 'tiktok',
    nameAr: 'تيك توك',
    category: 'social',
    categoryAr: 'تواصل اجتماعي',
    bgClass: 'bg-[#EEF2FB] dark:bg-indigo-500/15',
    textClass: 'text-[#181B22] dark:text-white',
    icon: 'video',
  },
  {
    id: 'instagram',
    nameAr: 'إنستجرام',
    category: 'social',
    categoryAr: 'تواصل اجتماعي',
    bgClass: 'bg-[#FDF0F2] dark:bg-pink-500/15',
    textClass: 'text-[#BE123C] dark:text-pink-300',
    icon: 'social',
  },
  {
    id: 'browser',
    nameAr: 'المتصفح (Chrome)',
    category: 'edu',
    categoryAr: 'تصفح وبحث',
    bgClass: 'bg-[#EEF6FB] dark:bg-sky-500/15',
    textClass: 'text-[#0369A1] dark:text-sky-300',
    icon: 'browser',
  },
  {
    id: 'pubg',
    nameAr: 'ببجي موبايل',
    category: 'games',
    categoryAr: 'ألعاب',
    bgClass: 'bg-[#FFF6E5] dark:bg-amber-500/15',
    textClass: 'text-[#D97706] dark:text-amber-300',
    icon: 'game',
  },
  {
    id: 'edu',
    nameAr: 'مدرستي / تعليمي',
    category: 'edu',
    categoryAr: 'تعليم (مفتوح دائماً)',
    bgClass: 'bg-[#EBF7F5] dark:bg-teal-500/15',
    textClass: 'text-[#0F766E] dark:text-teal-300',
    icon: 'edu',
  },
];

function formatMinutesAr(mins: number) {
  const safe = Math.max(0, Math.round(mins));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  if (h > 0 && m > 0) return `${h} س ${m} د`;
  if (h > 0) return `${h} س`;
  return `${m} د`;
}

function renderAppIcon(icon: AppCatalogMeta['icon']) {
  if (icon === 'video') return <PlaySquare className="w-5 h-5" />;
  if (icon === 'game') return <Gamepad2 className="w-5 h-5" />;
  if (icon === 'social') return <MessageSquare className="w-5 h-5" />;
  if (icon === 'browser') return <Globe className="w-5 h-5" />;
  return <GraduationCap className="w-5 h-5" />;
}

/* =====================================================================
 * 1) MOCKUP 2 — APP RESTRICTIONS (تقييد التطبيقات)
 * ===================================================================== */
export const RadarAppsControlView: React.FC<{
  child: RadarChildItem;
  isDemo: boolean;
  onToggleAppLock: (childId: string) => void;
  onToggleBlockedApp: (childId: string, appId: string) => void;
  onBlockAllGames: (childId: string) => void;
}> = ({ child, isDemo, onToggleAppLock, onToggleBlockedApp, onBlockAllGames }) => {
  const [category, setCategory] = useState<AppCategory>('all');
  const blocked = child.blockedApps || [];

  // Combine catalog ensuring DEFAULT_MONITORED_APPS IDs always appear
  const apps = EXTENDED_APPS_META.filter((m) =>
    DEFAULT_MONITORED_APPS.some((d) => d.id === m.id) || m.id === 'pubg' || m.id === 'edu'
  );

  const counts = {
    all: apps.length,
    games: apps.filter((a) => a.category === 'games').length,
    social: apps.filter((a) => a.category === 'social').length,
    edu: apps.filter((a) => a.category === 'edu').length,
    blocked: apps.filter((a) => blocked.includes(a.id)).length,
  };

  const filtered = apps.filter((a) => {
    if (category === 'all') return true;
    if (category === 'blocked') return blocked.includes(a.id);
    return a.category === category;
  });

  const usagePercent = child.allowedMinutes > 0
    ? Math.min(100, Math.round((child.usedMinutes / child.allowedMinutes) * 100))
    : 0;
  const allGamesBlocked = apps
    .filter((a) => a.category === 'games')
    .every((g) => blocked.includes(g.id));

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Header Summary Card */}
      <div className="mammies-soft-card mammies-frame-indigo rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[#181B22] dark:text-white">
              تقييد التطبيقات — {child.name}
            </h3>
            <p className="text-xs font-semibold text-[#647082] dark:text-neutral-400">
              {isDemo ? 'بيانات معاينة توضيحية' : child.isOnline ? `متصل الآن · ${child.deviceName}` : `غير متصل · ${child.deviceName}`}
            </p>
          </div>
          <span className="text-sm font-black text-[#181B22] dark:text-white tabular-nums shrink-0">
            {formatMinutesAr(child.usedMinutes)}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="w-full h-2.5 rounded-full bg-[#ECEEF3] dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F26E1B] transition-all duration-300"
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#BE123C] dark:text-rose-400 tabular-nums">
              تم حظر {counts.blocked} تطبيقات
            </span>
            <span className="text-[#647082] dark:text-neutral-400 tabular-nums">
              مسموح بـ {Math.max(0, apps.length - counts.blocked)} تطبيقات
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-[#ECEEF3] dark:border-white/10 gap-3">
          <span className="text-sm font-black text-[#181B22] dark:text-white">
            تفعيل القيود الذكية
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={Boolean(child.appLockActive)}
            aria-label="تفعيل القيود الذكية"
            onClick={() => onToggleAppLock(child.id)}
            className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
              child.appLockActive
                ? 'bg-[#F26E1B] justify-end'
                : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all' as const, label: `الكل (${counts.all})` },
          { id: 'games' as const, label: `الألعاب (${counts.games})` },
          { id: 'social' as const, label: `التواصل (${counts.social})` },
          { id: 'edu' as const, label: `التعليم (${counts.edu})` },
          { id: 'blocked' as const, label: `المحظورة (${counts.blocked})` },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setCategory(chip.id)}
            className={`min-h-[38px] px-3.5 rounded-full text-xs font-black transition cursor-pointer border ${
              category === chip.id
                ? 'orange-luxury-accent border-transparent text-white'
                : 'bg-white dark:bg-[#17191E] border-[#E8ECF2] dark:border-white/10 text-[#525B6B] dark:text-neutral-300 hover:border-[#F26E1B]/45'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* App Rows */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="mammies-soft-card rounded-3xl p-8 text-center text-xs font-bold text-[#647082]">
            لا توجد تطبيقات في هذا التصنيف حالياً.
          </div>
        ) : (
          filtered.map((app) => {
            const isBlocked = blocked.includes(app.id);
            return (
              <div
                key={app.id}
                className="mammies-soft-card rounded-2xl p-4 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${app.bgClass} ${app.textClass}`}>
                    {renderAppIcon(app.icon)}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-black text-[#181B22] dark:text-white truncate">
                      {app.nameAr}
                    </div>
                    <div className="text-[11px] font-semibold text-[#647082] dark:text-neutral-400">
                      {app.categoryAr}
                    </div>
                    <div
                      className={`text-[11px] font-black ${
                        isBlocked
                          ? 'text-[#BE123C] dark:text-rose-400'
                          : app.id === 'edu'
                          ? 'text-[#0F766E] dark:text-teal-400'
                          : 'text-[#0F766E] dark:text-teal-400'
                      }`}
                    >
                      {isBlocked ? 'محظور الآن' : app.id === 'edu' ? 'مفتوح دائماً (تعليمي)' : 'مسموح'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={!isBlocked}
                    aria-label={isBlocked ? `السماح بـ ${app.nameAr}` : `حظر ${app.nameAr}`}
                    onClick={() => onToggleBlockedApp(child.id, app.id)}
                    className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                      isBlocked
                        ? 'bg-[#BE123C] justify-start'
                        : 'bg-[#F26E1B] justify-end'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
                  </button>
                  <span className="text-xs font-bold text-[#647082]">
                    {isBlocked ? 'محظور' : 'مسموح'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Instant Block All Games Bar */}
      <div className="rounded-3xl mammies-peach-strip p-4 flex items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-sm font-black text-[#181B22] dark:text-white flex items-center gap-1.5">
            <ShieldOff className="w-4 h-4 text-[#F26E1B] shrink-0" />
            <span>حظر فوري لجميع الألعاب</span>
          </div>
          <p className="text-[11px] font-semibold text-[#525B6B] dark:text-neutral-300">
            يُطبق الحظر على هاتف الابن فور التفعيل.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={allGamesBlocked}
          aria-label="حظر فوري لجميع الألعاب"
          onClick={() => onBlockAllGames(child.id)}
          className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center shrink-0 ${
            allGamesBlocked
              ? 'bg-[#BE123C] justify-end'
              : 'bg-[#D5DCE6] dark:bg-white/25 justify-start'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
        </button>
      </div>
    </div>
  );
};

/* =====================================================================
 * 2) MOCKUP 3 SCREEN 1 — SCREEN TIME CONTROL (تنظيم وقت الشاشة)
 * ===================================================================== */
export const RadarScreenTimeView: React.FC<{
  child: RadarChildItem;
  onSetScreenTime: (childId: string, minutes: number) => void;
  onToggleLock: (childId: string) => void;
}> = ({ child, onSetScreenTime, onToggleLock }) => {
  const [sliderHours, setSliderHours] = useState(
    Math.max(1, Math.min(8, Math.round((child.allowedMinutes || 180) / 60)))
  );

  useEffect(() => {
    setSliderHours(Math.max(1, Math.min(8, Math.round((child.allowedMinutes || 180) / 60))));
  }, [child.id, child.allowedMinutes]);

  const remaining = Math.max(0, child.allowedMinutes - child.usedMinutes);
  const ratio = child.allowedMinutes > 0
    ? Math.max(0, Math.min(1, child.usedMinutes / child.allowedMinutes))
    : 0;
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="mammies-soft-card mammies-frame-orange rounded-3xl p-6 text-center space-y-4">
        <div className="flex items-center justify-between text-xs font-black text-[#647082]">
          <span>الحد اليومي: {formatMinutesAr(child.allowedMinutes)}</span>
          <span className="text-[#F26E1B] flex items-center gap-1">
            <Clock className="w-4 h-4" />
            <span>{child.name}</span>
          </span>
        </div>

        {/* SVG Circular Progress Ring */}
        <div className="relative w-44 h-44 mx-auto flex items-center justify-center">
          <svg className="w-44 h-44 -rotate-90" viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-[#ECEEF3] dark:text-white/10"
              strokeWidth="14"
            />
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="#F26E1B"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-300"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center px-3">
            <div className="text-xl font-black text-[#181B22] dark:text-white tabular-nums">
              {formatMinutesAr(remaining)}
            </div>
            <div className="text-xs font-bold text-[#647082]">متبقية اليوم</div>
          </div>
        </div>

        {/* Daily Schedule Cards matching Mockup 3 Screen 1 */}
        <div className="space-y-2.5 text-start pt-2">
          <div className="text-sm font-black text-[#181B22] dark:text-white">الجدول اليومي</div>

          <div className="p-3.5 rounded-2xl bg-[#EEF6FB] dark:bg-sky-500/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white dark:bg-white/10 text-[#0369A1] flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </span>
              <div>
                <div className="text-xs font-black text-[#181B22] dark:text-white">وقت الدراسة والواجبات</div>
                <div className="text-[11px] font-semibold text-[#525B6B] dark:text-neutral-300">
                  4:00 م – 6:00 م · تطبيقات التعليم فقط
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#EBF7F5] dark:bg-teal-500/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white dark:bg-white/10 text-[#0F766E] flex items-center justify-center shrink-0">
                <Gamepad2 className="w-4 h-4" />
              </span>
              <div>
                <div className="text-xs font-black text-[#181B22] dark:text-white">وقت الفراغ والألعاب</div>
                <div className="text-[11px] font-semibold text-[#525B6B] dark:text-neutral-300">
                  6:00 م – 8:00 م · مسموح
                </div>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#F4F0FC] dark:bg-violet-500/10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-9 h-9 rounded-xl bg-white dark:bg-white/10 text-[#6D28D9] flex items-center justify-center shrink-0">
                <Moon className="w-4 h-4" />
              </span>
              <div>
                <div className="text-xs font-black text-[#181B22] dark:text-white">وقت النوم والراحة</div>
                <div className="text-[11px] font-semibold text-[#525B6B] dark:text-neutral-300">
                  9:30 م – 7:00 ص · حظر كامل
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Daily Limit Slider */}
        <div className="space-y-2 pt-3 border-t border-[#ECEEF3] dark:border-white/10 text-start">
          <div className="flex items-center justify-between text-xs font-black">
            <span className="text-[#181B22] dark:text-white">تحديد حد الاستخدام اليومي:</span>
            <span className="text-[#F26E1B] tabular-nums">{sliderHours} ساعات</span>
          </div>
          <input
            type="range"
            min={1}
            max={8}
            step={1}
            value={sliderHours}
            onChange={(e) => setSliderHours(Number(e.target.value))}
            onMouseUp={() => onSetScreenTime(child.id, sliderHours * 60)}
            onTouchEnd={() => onSetScreenTime(child.id, sliderHours * 60)}
            className="w-full accent-[#F26E1B] cursor-pointer"
          />
          <button
            type="button"
            onClick={() => onSetScreenTime(child.id, sliderHours * 60)}
            className="w-full min-h-[42px] rounded-2xl bg-[#FFF5EB] dark:bg-orange-500/15 border border-[#F8DEC7] dark:border-orange-500/35 text-[#C25408] dark:text-orange-300 text-xs font-black cursor-pointer"
          >
            حفظ الحد اليومي ({sliderHours} ساعات)
          </button>
        </div>

        {/* Lock Phone Now CTA */}
        <button
          type="button"
          onClick={() => onToggleLock(child.id)}
          className={`w-full min-h-[48px] rounded-2xl text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer border ${
            child.isLocked
              ? 'bg-[#0F766E] border-[#0F766E] text-white'
              : 'bg-white dark:bg-white/5 border-[#F26E1B]/60 text-[#F26E1B] hover:bg-[#FFF5EB]'
          }`}
        >
          {child.isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
          <span>{child.isLocked ? 'فتح الهاتف الآن' : 'قفل الهاتف الآن'}</span>
        </button>
      </div>
    </div>
  );
};

/* =====================================================================
 * 3) MOCKUP 3 SCREEN 2 — SOS EMERGENCY ALERT (تنبيه طوارئ SOS)
 * ===================================================================== */
export const RadarSosView: React.FC<{
  child: RadarChildItem;
  onRingAlarm: (child: RadarChildItem) => void;
  onDismissSos: (childId: string) => void;
}> = ({ child, onRingAlarm, onDismissSos }) => {
  const [contacts, setContacts] = useState<EmergencyContact[]>(() => {
    try {
      const saved = localStorage.getItem('mammies_sos_contacts');
      return saved ? JSON.parse(saved) : DEFAULT_CONTACTS;
    } catch {
      return DEFAULT_CONTACTS;
    }
  });
  const [smsBackup, setSmsBackup] = useState(true);
  const [autoRing, setAutoRing] = useState(true);

  useEffect(() => {
    try {
      localStorage.setItem('mammies_sos_contacts', JSON.stringify(contacts));
    } catch {}
  }, [contacts]);

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Bold Red SOS Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-l from-[#E11D48] to-[#F97316] text-white p-6 flex items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <h3 className="text-lg font-black leading-snug">
            {child.sosActive
              ? `نداء استغاثة نشط من ${child.name}!`
              : 'تلاقي نداء استغاثة فوري بضغطة واحدة'}
          </h3>
          <p className="text-xs text-white/90">
            {child.sosActive
              ? `الموقع: ${child.locationName} · ${child.sosTime || 'الآن'}`
              : 'يصل التنبيه الفوري مع الموقع الجغرافي مباشرة لهاتف الأم.'}
          </p>
        </div>
        <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
          <BellRing className="w-6 h-6 text-white" />
        </span>
      </div>

      {child.sosActive && (
        <button
          type="button"
          onClick={() => onDismissSos(child.id)}
          className="w-full min-h-[46px] rounded-2xl bg-[#0F766E] text-white text-sm font-black cursor-pointer"
        >
          تم الاطمئنان — إيقاف نداء الطوارئ
        </button>
      )}

      {/* Last SOS Status */}
      <div className="mammies-soft-card mammies-frame-rose rounded-3xl p-4 flex items-center gap-3">
        <span className="w-11 h-11 rounded-2xl bg-[#FDF0F2] dark:bg-rose-500/15 text-[#BE123C] flex items-center justify-center shrink-0">
          <ShieldAlert className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-black text-[#181B22] dark:text-white">آخر نداء استغاثة</div>
          <p className="text-xs font-semibold text-[#647082] dark:text-neutral-400">
            {child.sosActive
              ? `${child.name} أرسل نداءً — ${child.locationName}`
              : 'لا توجد نداءات طوارئ مسجلة. الوضع هادئ وآمن.'}
          </p>
        </div>
      </div>

      {/* Emergency Contacts */}
      <div className="mammies-soft-card mammies-frame-orange rounded-3xl p-5 space-y-3">
        <div className="text-sm font-black text-[#181B22] dark:text-white">جهات اتصال الطوارئ</div>
        {contacts.map((c) => (
          <div key={c.id} className="p-3 rounded-2xl bg-[#F8F9FB] dark:bg-white/5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="w-9 h-9 rounded-xl bg-white dark:bg-white/10 text-[#F26E1B] flex items-center justify-center">
                <Phone className="w-4 h-4" />
              </span>
              <span className="text-xs font-black text-[#181B22] dark:text-white">{c.role}</span>
            </div>
            <input
              type="tel"
              dir="ltr"
              value={c.phone}
              onChange={(e) =>
                setContacts((prev) =>
                  prev.map((x) => (x.id === c.id ? { ...x, phone: e.target.value } : x))
                )
              }
              placeholder="رقم الهاتف للطوارئ"
              className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 text-xs font-bold text-end"
            />
          </div>
        ))}
      </div>

      {/* Alert Options */}
      <div className="mammies-soft-card rounded-3xl p-5 space-y-3.5">
        <div className="text-sm font-black text-[#181B22] dark:text-white">إعدادات التنبيه</div>

        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-bold text-[#181B22] dark:text-white">
            مشاركة الموقع الفوري عبر GPS والإنترنت
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={smsBackup}
            onClick={() => setSmsBackup((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
              smsBackup ? 'bg-[#0F766E] justify-end' : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#ECEEF3] dark:border-white/10">
          <div className="text-xs font-bold text-[#181B22] dark:text-white">
            تشغيل رنين الهاتف بصوت عالٍ للطوارئ
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoRing}
            onClick={() => setAutoRing((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center shrink-0 ${
              autoRing ? 'bg-[#0F766E] justify-end' : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
          </button>
        </div>
      </div>

      {/* Bottom Orange CTA */}
      <button
        type="button"
        onClick={() => onRingAlarm(child)}
        className="w-full min-h-[48px] rounded-2xl orange-luxury-accent text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
      >
        <Volume2 className="w-5 h-5" />
        <span>إطلاق رنين الطوارئ على هاتف {child.name}</span>
      </button>
    </div>
  );
};

/* =====================================================================
 * 4) MOCKUP 3 SCREEN 3 — SAFE ZONES (المناطق الآمنة)
 * ===================================================================== */
export const RadarSafeZonesView: React.FC<{
  child?: RadarChildItem | null;
}> = ({ child }) => {
  const [zones, setZones] = useState<SafeZoneItem[]>(() => {
    try {
      const saved = localStorage.getItem('mammies_safe_zones');
      return saved ? JSON.parse(saved) : DEFAULT_SAFE_ZONES;
    } catch {
      return DEFAULT_SAFE_ZONES;
    }
  });
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRadius, setNewRadius] = useState(300);

  useEffect(() => {
    try {
      localStorage.setItem('mammies_safe_zones', JSON.stringify(zones));
    } catch {}
  }, [zones]);

  const handleAddZone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setZones((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        name: newName.trim().slice(0, 40),
        radiusMeters: Math.max(50, Math.min(2000, Number(newRadius) || 300)),
        enabled: true,
        tone: 'teal',
      },
    ]);
    setNewName('');
    setAdding(false);
  };

  const hasCoords = typeof child?.lat === 'number' && typeof child?.lng === 'number';

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Stylized Safe Zone Radar Visual Map (No fake map claims) */}
      <div className="mammies-soft-card mammies-frame-teal rounded-3xl overflow-hidden">
        <div className="relative h-52 bg-[#F1F5F9] dark:bg-[#11151D] flex items-center justify-center overflow-hidden">
          <svg className="absolute inset-0 w-full h-full opacity-35 dark:opacity-20" viewBox="0 0 400 200" preserveAspectRatio="none">
            <path d="M0 40 H400 M0 95 H400 M0 150 H400 M70 0 V200 M160 0 V200 M260 0 V200 M340 0 V200" stroke="#94A3B8" strokeWidth="1" fill="none" />
            <path d="M20 180 L140 120 L250 135 L380 40" stroke="#CBD5E1" strokeWidth="6" fill="none" strokeLinecap="round" />
          </svg>
          {/* Teal Home Circle */}
          <div className="absolute start-[18%] top-[24%] w-28 h-28 rounded-full bg-[#0F766E]/15 border-2 border-[#0F766E]/60 flex items-center justify-center">
            <MapPin className="w-6 h-6 text-[#0F766E]" />
          </div>
          {/* Orange School Circle */}
          <div className="absolute end-[16%] top-[30%] w-24 h-24 rounded-full bg-[#F26E1B]/15 border-2 border-[#F26E1B]/60 flex items-center justify-center">
            <ShieldCheck className="w-6 h-6 text-[#F26E1B]" />
          </div>

          <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2 text-[11px] font-black">
            <span className="px-3 py-1 rounded-full bg-white/95 dark:bg-[#17191E]/95 text-[#0F766E] shadow-xs">
              نطاقات مفعّلة: {zones.filter((z) => z.enabled).length}
            </span>
            {hasCoords ? (
              <a
                href={`https://www.google.com/maps?q=${child!.lat},${child!.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded-full bg-[#F26E1B] text-white shadow-xs"
              >
                فتح الموقع الحقيقي
              </a>
            ) : (
              <span className="px-3 py-1 rounded-full bg-white/95 dark:bg-[#17191E]/95 text-[#525B6B] dark:text-neutral-300 shadow-xs">
                بانتظار إذن GPS من هاتف الابن
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Zones List */}
      <div className="space-y-2.5">
        {zones.map((z) => {
          const badgeClass =
            z.tone === 'teal'
              ? 'bg-[#EBF7F5] dark:bg-teal-500/15 text-[#0F766E]'
              : z.tone === 'orange'
              ? 'bg-[#FFF5EB] dark:bg-orange-500/15 text-[#E06D10]'
              : 'bg-[#F4F0FC] dark:bg-violet-500/15 text-[#6D28D9]';

          return (
            <div key={z.id} className="mammies-soft-card rounded-2xl p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${badgeClass}`}>
                  <MapPin className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#181B22] dark:text-white truncate">{z.name}</div>
                  <div className="text-[11px] font-semibold text-[#647082] tabular-nums">
                    نطاق {z.radiusMeters} متر · تنبيه عند الدخول والخروج
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {zones.length > 1 && (
                  <button
                    type="button"
                    aria-label={`حذف ${z.name}`}
                    onClick={() => setZones((prev) => prev.filter((item) => item.id !== z.id))}
                    className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-[#9AA3B2] hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={z.enabled}
                  onClick={() =>
                    setZones((prev) =>
                      prev.map((item) => (item.id === z.id ? { ...item, enabled: !item.enabled } : item))
                    )
                  }
                  className={`w-12 h-7 rounded-full p-1 transition-colors cursor-pointer flex items-center ${
                    z.enabled ? 'bg-[#F26E1B] justify-end' : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {adding ? (
        <form onSubmit={handleAddZone} className="mammies-soft-card rounded-3xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="اسم المكان (مثال: النادي)"
              className="sm:col-span-2 min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 text-xs font-bold"
            />
            <input
              type="number"
              min={50}
              max={2000}
              step={50}
              value={newRadius}
              onChange={(e) => setNewRadius(Number(e.target.value))}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-[#0F1115] border border-[#E8ECF2] dark:border-white/10 text-xs font-bold tabular-nums"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl orange-luxury-accent text-white text-xs font-black cursor-pointer"
            >
              حفظ المنطقة
            </button>
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="min-h-[44px] rounded-xl bg-[#F8F9FB] dark:bg-white/10 text-[#525B6B] dark:text-neutral-200 text-xs font-black cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="w-full min-h-[48px] rounded-2xl bg-white dark:bg-[#17191E] border border-dashed border-[#F26E1B]/70 text-[#F26E1B] text-sm font-black flex items-center justify-center gap-2 cursor-pointer hover:bg-[#FFF5EB]"
        >
          <Plus className="w-4 h-4" />
          <span>إضافة منطقة آمنة جديدة</span>
        </button>
      )}
    </div>
  );
};

/* =====================================================================
 * 5) MOCKUP 3 SCREEN 4 — PHONE & BATTERY HEALTH (حالة الهاتف والبطارية)
 * ===================================================================== */
export const RadarBatteryHealthView: React.FC<{
  child: RadarChildItem;
  isDemo: boolean;
  onRefreshStatus: (child: RadarChildItem) => void;
}> = ({ child, isDemo, onRefreshStatus }) => {
  const [lowAlert, setLowAlert] = useState(true);
  const batteryUnknown = !isDemo && child.battery === 0 && !child.isCharging;
  const pct = Math.max(0, Math.min(100, child.battery));
  const batColor = pct <= 20 ? 'text-[#BE123C]' : pct <= 45 ? 'text-[#D97706]' : 'text-[#16A34A]';
  const batBar = pct <= 20 ? 'bg-[#BE123C]' : pct <= 45 ? 'bg-[#D97706]' : 'bg-[#22C55E]';

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Battery Hero Card */}
      <div className="mammies-soft-card mammies-frame-amber rounded-3xl p-6 text-center space-y-4">
        <div className="flex items-center justify-center gap-2 text-xs font-bold text-[#647082]">
          <Smartphone className="w-4 h-4 text-[#F26E1B]" />
          <span>{child.name} · {child.deviceName}</span>
        </div>

        <div className="flex items-center justify-center gap-4">
          <span className={`text-5xl font-black font-mono tabular-nums ${batteryUnknown ? 'text-[#647082]' : batColor}`}>
            {batteryUnknown ? '—' : `${pct}%`}
          </span>
          <div className="flex flex-col items-start gap-1">
            {child.isCharging ? (
              <BatteryCharging className="w-9 h-9 text-[#16A34A]" />
            ) : (
              <Battery className={`w-9 h-9 ${batteryUnknown ? 'text-[#9AA3B2]' : batColor}`} />
            )}
            <span className="text-[11px] font-bold text-[#647082]">
              {batteryUnknown
                ? 'بانتظار قراءة الهاتف'
                : child.isCharging
                ? 'جارٍ الشحن الآن'
                : 'على البطارية'}
            </span>
          </div>
        </div>

        {!batteryUnknown && (
          <div className="w-full h-3 rounded-full bg-[#ECEEF3] dark:bg-white/10 overflow-hidden max-w-xs mx-auto">
            <div className={`h-full rounded-full transition-all duration-300 ${batBar}`} style={{ width: `${pct}%` }} />
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[#ECEEF3] dark:border-white/10">
          <span className="text-xs font-black text-[#181B22] dark:text-white">
            تنبيه انخفاض البطارية (&lt; 20%)
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={lowAlert}
            onClick={() => setLowAlert((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex items-center ${
              lowAlert ? 'bg-[#F26E1B] justify-end' : 'bg-[#D5DCE6] dark:bg-white/20 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
          </button>
        </div>
      </div>

      {/* Device Health Rows */}
      <div className="mammies-soft-card rounded-3xl overflow-hidden divide-y divide-[#ECEEF3] dark:divide-white/8">
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Wifi className="w-5 h-5 text-[#0F766E]" />
            <span className="text-xs sm:text-sm font-black text-[#181B22] dark:text-white">حالة الاتصال</span>
          </div>
          <span className={`text-xs font-bold ${child.isOnline ? 'text-[#0F766E]' : 'text-[#647082]'}`}>
            {isDemo ? 'معاينة' : child.isOnline ? 'متصل الآن' : 'غير متصل'}
          </span>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Navigation className="w-5 h-5 text-[#0369A1]" />
            <span className="text-xs sm:text-sm font-black text-[#181B22] dark:text-white">حالة GPS</span>
          </div>
          <span className="text-xs font-bold text-[#647082] truncate max-w-[180px]">
            {typeof child.lat === 'number' ? 'نشط ومحدد' : 'بانتظار الإذن'}
          </span>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-[#F26E1B]" />
            <span className="text-xs sm:text-sm font-black text-[#181B22] dark:text-white">قفل الشاشة</span>
          </div>
          <span className="text-xs font-bold text-[#647082]">
            {child.isLocked ? 'مقفول' : 'مفتوح'}
          </span>
        </div>

        <div className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#6D28D9]" />
            <span className="text-xs sm:text-sm font-black text-[#181B22] dark:text-white">آخر تحديث</span>
          </div>
          <span className="text-xs font-bold text-[#647082] font-mono">{child.lastUpdated}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onRefreshStatus(child)}
        className="w-full min-h-[48px] rounded-2xl bg-white dark:bg-[#17191E] border border-[#F26E1B]/60 text-[#F26E1B] hover:bg-[#FFF5EB] text-sm font-black flex items-center justify-center gap-2 transition cursor-pointer"
      >
        <RefreshCw className="w-4 h-4" />
        <span>تحديث حالة الهاتف الآن</span>
      </button>
    </div>
  );
};

/* =====================================================================
 * 6) MOCKUP 3 SCREEN 5 — FAMILY CODE & QR (كود الأسرة والـ QR)
 * ===================================================================== */
export const RadarPairingQrView: React.FC<{
  pairingCode: string;
  qrValue: string;
  inviteBusy: boolean;
  invitePublished: boolean;
  copiedCode: boolean;
  isSignedIn: boolean;
  onCopy: () => void;
  onShare: () => void;
  onPublish: (forceNew?: boolean) => void;
  onSwitchToChildMode: () => void;
  onOpenAuth: () => void;
}> = ({
  pairingCode,
  qrValue,
  inviteBusy,
  invitePublished,
  copiedCode,
  isSignedIn,
  onCopy,
  onShare,
  onPublish,
  onSwitchToChildMode,
  onOpenAuth,
}) => {
  return (
    <div className="max-w-xl mx-auto space-y-4">
      <div className="rounded-3xl bg-gradient-to-b from-[#FFF5EB] to-[#FFFFFF] dark:from-[#261B12] dark:to-[#17191E] border border-[#F8DEC7] dark:border-orange-500/25 p-6 text-center space-y-4">
        <div className="inline-flex items-center gap-1.5 text-xs font-black text-[#E05A0A] dark:text-orange-300">
          <QrCode className="w-4 h-4" />
          <span>كود الأسرة والـ QR للربط الفوري</span>
        </div>

        <div className="inline-block p-4 rounded-3xl bg-white shadow-sm border border-[#E8ECF2]">
          <QRCodeSVG value={qrValue} size={184} level="M" includeMargin={false} />
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-[#647082]">رمز الربط</div>
          <div
            className="text-3xl sm:text-4xl font-black font-mono tracking-[0.18em] text-[#181B22] dark:text-white select-all"
            dir="ltr"
          >
            {pairingCode}
          </div>
          {!isSignedIn ? (
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-2 min-h-[42px] px-5 rounded-xl orange-luxury-accent text-white text-xs font-black cursor-pointer"
            >
              سجّلي الدخول لتفعيل كود أسرتكِ السحابي
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <button
                type="button"
                onClick={onCopy}
                className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-white/10 border border-[#E8ECF2] dark:border-white/15 text-[#181B22] dark:text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedCode ? <Check className="w-4 h-4 text-[#0F766E]" /> : <Copy className="w-4 h-4 text-[#F26E1B]" />}
                <span>{copiedCode ? 'تم النسخ' : 'نسخ الكود'}</span>
              </button>
              <button
                type="button"
                disabled={inviteBusy}
                onClick={() => onPublish(!invitePublished ? false : true)}
                className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-white/10 border border-[#E8ECF2] dark:border-white/15 text-[#525B6B] dark:text-neutral-200 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${inviteBusy ? 'animate-spin' : ''}`} />
                <span>{invitePublished ? 'كود جديد' : 'تفعيل الكود'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3 Numbered Steps matching Mockup 3 Screen 5 */}
      <div className="mammies-soft-card mammies-frame-violet rounded-3xl p-5 space-y-3">
        <div className="text-sm font-black text-[#181B22] dark:text-white">التعليمات على هاتف الابن:</div>
        {[
          'افتح تطبيق ماميز على هاتف الابن واختر «وضع هاتف الأبناء».',
          'امسح رمز QR أو أدخل رمز الربط الظاهر بالأعلى.',
          'سيتم الربط وتفعيل الحماية والمتابعة فوراً.',
        ].map((step, idx) => (
          <div key={idx} className="flex items-start gap-3 text-xs font-semibold text-[#525B6B] dark:text-neutral-300 leading-relaxed">
            <span className="w-6 h-6 rounded-full orange-luxury-accent text-white text-xs font-black flex items-center justify-center shrink-0 tabular-nums">
              {idx + 1}
            </span>
            <span>{step}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onShare}
          className="min-h-[48px] rounded-2xl orange-luxury-accent text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
          <span>مشاركة رمز الربط</span>
        </button>
        <button
          type="button"
          onClick={onSwitchToChildMode}
          className="min-h-[48px] rounded-2xl bg-white dark:bg-[#17191E] border border-[#E8ECF2] dark:border-white/10 text-[#181B22] dark:text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer hover:border-[#F26E1B]/50"
        >
          <Smartphone className="w-4 h-4 text-[#F26E1B]" />
          <span>هذا هاتف الابن (أدخل الكود)</span>
        </button>
      </div>
    </div>
  );
};
