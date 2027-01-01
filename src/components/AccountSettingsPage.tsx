import React from 'react';
import {
  Smartphone,
  Bell,
  CreditCard,
  Mail,
  Info,
  LogOut,
  LogIn,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Globe,
  ShieldCheck,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { Language, Theme } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';
import type { CompliancePageId } from '../utils/complianceRoute';

interface AccountSettingsPageProps {
  language: Language;
  theme: Theme;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  onOpenRadarPair: () => void;
  onOpenAlerts: () => void;
  onOpenStore: () => void;
  onOpenMomsHub: () => void;
  onOpenFamilyGuidance: () => void;
  onOpenCompliancePage: (page: CompliancePageId) => void;
  onOpenAdminPortal?: () => void;
}

export const AccountSettingsPage: React.FC<AccountSettingsPageProps> = ({
  language,
  theme,
  onToggleTheme,
  onToggleLanguage,
  onOpenRadarPair,
  onOpenAlerts,
  onOpenStore,
  onOpenMomsHub,
  onOpenFamilyGuidance,
  onOpenCompliancePage,
  onOpenAdminPortal,
}) => {
  const {
    user,
    userProfile,
    isAdmin,
    maxAllowedDevices,
    isTrialExpired,
    trialRemainingHours,
    openAuthModal,
    signOutUser,
  } = useFirebase();

  const isAr = language === 'ar';
  const Chevron = isAr ? ChevronLeft : ChevronRight;
  const displayName = userProfile?.displayName || user?.displayName || (isAr ? 'ولي الأمر' : 'Parent');
  const initials = (displayName.trim()[0] || 'م').toUpperCase();

  const planLabel = isAdmin
    ? isAr
      ? 'حساب المالك · وصول كامل'
      : 'Owner · Full Access'
    : userProfile?.plan && userProfile.plan !== 'free'
    ? isAr
      ? `باقة مفعّلة · حتى ${maxAllowedDevices} هواتف`
      : `Active Plan · Up to ${maxAllowedDevices} phones`
    : isTrialExpired
    ? isAr
      ? 'انتهت فترة التجربة (3 أيام)'
      : '3-day trial ended'
    : isAr
    ? `تجربة مجانية · متبقٍ ${trialRemainingHours} ساعة`
    : `Free Trial · ${trialRemainingHours}h left`;

  const rows: Array<{
    id: string;
    titleAr: string;
    titleEn: string;
    subAr?: string;
    subEn?: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    iconBg: string;
    iconColor: string;
    onClick: () => void;
  }> = [
    {
      id: 'devices',
      titleAr: 'إدارة أجهزة الأطفال',
      titleEn: 'Manage Child Devices',
      subAr: `الحد المتاح: حتى ${maxAllowedDevices} هواتف`,
      subEn: `Limit: up to ${maxAllowedDevices} phones`,
      icon: Smartphone,
      iconBg: 'bg-[#FFF5EB] dark:bg-orange-500/15',
      iconColor: 'text-[#E06D10] dark:text-orange-300',
      onClick: onOpenRadarPair,
    },
    {
      id: 'alerts',
      titleAr: 'التنبيهات والنشاط',
      titleEn: 'Alerts & Activity',
      subAr: 'سجل الأمان والموقع ووقت الشاشة',
      subEn: 'Safety, location & screen logs',
      icon: Bell,
      iconBg: 'bg-[#FDF0F2] dark:bg-rose-500/15',
      iconColor: 'text-[#BE123C] dark:text-rose-300',
      onClick: onOpenAlerts,
    },
    {
      id: 'moms',
      titleAr: 'ركن الأمهات اليومي',
      titleEn: 'Daily Mothers Hub',
      subAr: 'محتوى متجدد يومياً ونصائح للأسرة',
      subEn: 'Daily curated family content',
      icon: Sparkles,
      iconBg: 'bg-[#F4F0FC] dark:bg-violet-500/15',
      iconColor: 'text-[#6D28D9] dark:text-violet-300',
      onClick: onOpenMomsHub,
    },
    {
      id: 'guidance',
      titleAr: 'إرشادات أسرية وتربوية',
      titleEn: 'Family & Parenting Guidance',
      subAr: 'دليل سريع ومساعد ذكي للأسرة',
      subEn: 'Quick parenting guide',
      icon: BookOpen,
      iconBg: 'bg-[#EBF7F5] dark:bg-teal-500/15',
      iconColor: 'text-[#0F766E] dark:text-teal-300',
      onClick: onOpenFamilyGuidance,
    },
    {
      id: 'store',
      titleAr: 'الاشتراكات والأسعار',
      titleEn: 'Plans & Billing',
      subAr: 'تفعيل تلقائي فوري للباقات الشهرية',
      subEn: 'Instant automatic plan activation',
      icon: CreditCard,
      iconBg: 'bg-[#EEF2FB] dark:bg-indigo-500/15',
      iconColor: 'text-[#4338CA] dark:text-indigo-300',
      onClick: onOpenStore,
    },
    {
      id: 'support',
      titleAr: 'المساعدة والدعم الرسمي',
      titleEn: 'Official Support',
      subAr: 'shariifsay@gmail.com',
      subEn: 'shariifsay@gmail.com',
      icon: Mail,
      iconBg: 'bg-[#EEF6FB] dark:bg-sky-500/15',
      iconColor: 'text-[#0369A1] dark:text-sky-300',
      onClick: () => onOpenCompliancePage('contact'),
    },
    {
      id: 'about',
      titleAr: 'عن تطبيق ماميز والشروط',
      titleEn: 'About Mammies & Terms',
      subAr: 'الخصوصية، الشروط، وسياسة الاسترجاع',
      subEn: 'Privacy, terms & refund policy',
      icon: Info,
      iconBg: 'bg-[#F3F4F6] dark:bg-white/10',
      iconColor: 'text-[#4B5563] dark:text-neutral-300',
      onClick: () => onOpenCompliancePage('terms'),
    },
  ];

  return (
    <section className="py-5 sm:py-7 px-3 sm:px-6 lg:px-8 max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[#181B22] dark:text-white tracking-tight">
            {isAr ? 'الحساب والإعدادات' : 'Account & Settings'}
          </h1>
          <p className="text-xs text-[#647082] dark:text-neutral-400 mt-0.5">
            {isAr ? 'إدارة ملف أسرتكِ والأجهزة والاشتراك' : 'Manage your family profile, devices & plan'}
          </p>
        </div>
        {isAdmin && onOpenAdminPortal && (
          <button
            type="button"
            onClick={onOpenAdminPortal}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FFF5EB] dark:bg-orange-500/15 border border-[#F8DEC7] dark:border-orange-500/30 text-[#C25408] dark:text-orange-300 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{isAr ? 'لوحة المالك' : 'Admin'}</span>
          </button>
        )}
      </div>

      {/* Profile Summary Card */}
      <div className="mammies-soft-card rounded-3xl p-5 flex items-center justify-between gap-4">
        {user ? (
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl orange-luxury-accent text-white text-xl font-black flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="text-base font-black text-[#181B22] dark:text-white truncate">
                {displayName}
              </div>
              <div className="text-xs text-[#647082] dark:text-neutral-400 truncate" dir="ltr">
                {user.email}
              </div>
              <div className="text-xs font-extrabold text-[#0F766E] dark:text-teal-400">
                {planLabel}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-base font-black text-[#181B22] dark:text-white">
                {isAr ? 'ابدئي بحسابكِ في ماميز' : 'Sign in to Mammies'}
              </div>
              <div className="text-xs text-[#647082] dark:text-neutral-400">
                {isAr ? 'احفظي بيانات أطفالكِ وفعّلي 3 أيام تجربة مجانية.' : 'Sync your devices and start your 3-day free trial.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="min-h-[44px] px-5 rounded-2xl orange-luxury-accent text-white text-xs font-black flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              <LogIn className="w-4 h-4" />
              <span>{isAr ? 'تسجيل الدخول' : 'Sign In'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Main Settings Rows */}
      <div className="mammies-soft-card rounded-3xl overflow-hidden divide-y divide-[#ECEEF3] dark:divide-white/8">
        {rows.map((row) => {
          const Icon = row.icon;
          return (
            <button
              key={row.id}
              type="button"
              onClick={row.onClick}
              className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-start hover:bg-[#FAFBFD] dark:hover:bg-white/4 transition cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${row.iconBg} ${row.iconColor}`}>
                  <Icon className="w-[18px] h-[18px]" strokeWidth={2.05} />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-black text-[#181B22] dark:text-white truncate">
                    {isAr ? row.titleAr : row.titleEn}
                  </div>
                  {(isAr ? row.subAr : row.subEn) && (
                    <div className="text-[11px] font-semibold text-[#647082] dark:text-neutral-400 truncate mt-0.5">
                      {isAr ? row.subAr : row.subEn}
                    </div>
                  )}
                </div>
              </div>
              <Chevron className="w-4 h-4 text-[#9AA3B2] shrink-0" />
            </button>
          );
        })}
      </div>

      {/* Preferences Row (Theme + Language) */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onToggleTheme}
          className="mammies-soft-card rounded-2xl p-3.5 flex items-center justify-center gap-2 text-xs font-black text-[#181B22] dark:text-white hover:border-[#F26E1B]/45 transition cursor-pointer min-h-[48px]"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#F26E1B]" />
          ) : (
            <Moon className="w-4 h-4 text-[#525B6B]" />
          )}
          <span>{theme === 'dark' ? (isAr ? 'الوضع النهاري' : 'Light Mode') : isAr ? 'الوضع الليلي' : 'Dark Mode'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLanguage}
          className="mammies-soft-card rounded-2xl p-3.5 flex items-center justify-center gap-2 text-xs font-black text-[#181B22] dark:text-white hover:border-[#F26E1B]/45 transition cursor-pointer min-h-[48px]"
        >
          <Globe className="w-4 h-4 text-[#0F766E]" />
          <span>{isAr ? 'English' : 'العربية'}</span>
        </button>
      </div>

      {/* Sign Out */}
      {user && (
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="w-full min-h-[48px] rounded-2xl bg-[#FDF0F2] dark:bg-rose-950/35 border border-rose-200/80 dark:border-rose-900/50 text-[#BE123C] dark:text-rose-300 text-sm font-black flex items-center justify-center gap-2 hover:brightness-[0.98] transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
        </button>
      )}
    </section>
  );
};
