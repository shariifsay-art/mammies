import React, { useRef, useState } from 'react';
import {
  Download,
  Sun,
  Moon,
  Globe,
  LogIn,
  LogOut,
  UserCheck,
  Crown,
  Wrench,
  Share2,
  RefreshCw,
  Menu,
  X,
  NotebookPen,
} from 'lucide-react';
import { Language, Theme, TRANSLATIONS } from '../utils/translations';
import { useFirebase } from '../contexts/FirebaseContext';
import { clearPwaCacheAndReload } from '../utils/pwaDiagnostics';
import { AppTab } from './BottomNavBar';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';

interface NavbarProps {
  isInstalled: boolean;
  language: Language;
  theme: Theme;
  activeTab: AppTab;
  isAdminView: boolean;
  onSelectTab: (tab: AppTab) => void;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onOpenInstallModal: () => void;
  onOpenAdminPortal?: () => void;
  onOpenPwaDiagnostics?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  isInstalled,
  language,
  theme,
  activeTab,
  isAdminView,
  onSelectTab,
  onToggleLanguage,
  onToggleTheme,
  onOpenInstallModal,
  onOpenAdminPortal,
  onOpenPwaDiagnostics,
}) => {
  const { user, userProfile, isAdmin, appConfig, openAuthModal, signOutUser, authLoading } = useFirebase();
  const isFreePromo = appConfig.freeLaunchPromoEnabled !== false;
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Triple-Tap gate for Owner Portal to prevent accidental opening
  const ownerTapCountRef = useRef(0);
  const ownerTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleOwnerTripleTap = () => {
    if (!onOpenAdminPortal) return;
    ownerTapCountRef.current += 1;
    if (ownerTapTimerRef.current) {
      clearTimeout(ownerTapTimerRef.current);
    }
    if (ownerTapCountRef.current >= 3) {
      ownerTapCountRef.current = 0;
      setAccountMenuOpen(false);
      setMobileMenuOpen(false);
      onOpenAdminPortal();
      return;
    }
    ownerTapTimerRef.current = setTimeout(() => {
      ownerTapCountRef.current = 0;
    }, 1500);
  };

  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';

  const handleShareApp = async () => {
    const shareData = {
      title: 'ماميز (Mammies) — رعاية الأم والأسرة',
      text: isAr
        ? 'جرّبي تطبيق ماميز (Mammies) لرعاية الأم والطفل والتربية الإيجابية واستشارات د. مريم وأ. سلمى!'
        : 'Check out Mammies for family care, parenting guides & AI support!',
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.error(err);
      }
    }
  };

  const handleInstantRefresh = async () => {
    await clearPwaCacheAndReload(false);
  };

  const navItems: Array<{ id: AppTab; ar: string; en: string }> = [
    { id: 'home', ar: 'الرئيسية', en: 'Home' },
    { id: 'radar', ar: 'رادار الأسرة', en: 'Family Radar' },
    { id: 'agenda', ar: 'أجندة الأسرة', en: 'Agenda' },
    { id: 'clinic', ar: 'الطبيبة', en: 'Doctor' },
    { id: 'kids', ar: 'الأطفال', en: 'Kids' },
    { id: 'baby', ar: 'الرضيع', en: 'Baby' },
    { id: 'store', ar: 'المتجر والترقية', en: 'Store & Pro' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full max-w-full backdrop-blur-md bg-white/95 dark:bg-[#111114]/95 border-b border-neutral-200/90 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 min-w-0">
        {/* Zone 1: Clean Brand Lockup */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2.5 text-[#111114] dark:text-white hover:opacity-85 transition cursor-pointer min-w-0 shrink min-h-[44px]"
        >
          <img
            src={appIconMark}
            alt=""
            className="w-8 h-8 rounded-xl object-cover shadow-xs ring-1 ring-[#FF7900]/50 shrink-0"
            referrerPolicy="no-referrer"
          />
          <span className="text-base sm:text-lg font-black tracking-tight whitespace-nowrap truncate">
            {t.appName}
          </span>
        </button>

        {/* Zone 2: Clean Desktop Links Synced with App Destinations */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="hidden lg:flex items-center gap-5 text-sm sm:text-[15px] font-bold text-neutral-700 dark:text-neutral-200"
        >
          {navItems.map((item) => {
            const active = !isAdminView && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`py-2 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#FF7900] text-[#FF7900] font-black'
                    : 'border-transparent hover:border-[#FF7900]/50 hover:text-[#111114] dark:hover:text-white'
                }`}
              >
                {isAr ? item.ar : item.en}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Responsive My Orange Controls (Never overflows mobile 360px screens) */}
        <div className="flex items-center gap-1.5 shrink-0 relative">
          {/* Desktop Utility Controls */}
          <div className="hidden lg:flex items-center gap-1 bg-[#111114] border border-white/10 px-1.5 py-1 rounded-2xl text-white">
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-neutral-200 hover:bg-white/10 transition cursor-pointer"
              title={theme === 'dark' ? t.switchToLight : t.switchToDark}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              ) : (
                <Moon className="w-4 h-4 text-neutral-200" strokeWidth={2.25} />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[36px] px-2.5 rounded-xl flex items-center justify-center gap-1 text-xs font-bold text-neutral-100 hover:bg-white/10 transition cursor-pointer whitespace-nowrap"
              title={isAr ? 'تبديل للغة الإنجليزية' : 'Switch to Arabic'}
            >
              <Globe className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>{t.langToggle}</span>
            </button>

            <button
              type="button"
              onClick={handleShareApp}
              className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-neutral-200 hover:bg-white/10 transition cursor-pointer"
              title={isAr ? 'مشاركة التطبيق مع الأصدقاء والعائلة' : 'Share App'}
              aria-label={isAr ? 'مشاركة التطبيق' : 'Share App'}
            >
              <Share2 className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
            </button>

            {isAdmin && onOpenPwaDiagnostics && (
              <button
                type="button"
                onClick={onOpenPwaDiagnostics}
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-neutral-200 hover:bg-white/10 transition cursor-pointer"
                title={isAr ? 'تحديث التطبيق والذاكرة' : 'App Refresh & Diagnostics'}
                aria-label={isAr ? 'تحديث التطبيق والذاكرة' : 'App Refresh & Diagnostics'}
              >
                <Wrench className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              </button>
            )}

            <button
              type="button"
              onClick={handleInstantRefresh}
              className="min-h-[36px] px-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              title={isAr ? 'تحديث فوري وتجاوز الكاش' : 'Instant Refresh'}
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#FF7900]" strokeWidth={2.25} />
              <span>{isAr ? 'تحديث' : 'Refresh'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('store')}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                activeTab === 'store'
                  ? 'bg-[#FF7900] text-white shadow-xs'
                  : 'bg-[#FF7900]/15 hover:bg-[#FF7900]/30 text-white border border-[#FF7900]/45'
              }`}
              title={isAr ? 'الباقات والاشتراك' : 'Plans & Subscription'}
            >
              <Crown className="w-3.5 h-3.5 text-[#FF7900] shrink-0" strokeWidth={2.25} />
              <span>{isAr ? 'الباقات' : 'Plans'}</span>
            </button>
          </div>

          {/* Primary Sign-In / Account Button (Always visible on both Mobile & Desktop) */}
          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal()}
              disabled={authLoading}
              title={
                isFreePromo
                  ? isAr
                    ? 'سجّلي الدخول مجاناً بمناسبة التحديث والإصدار الجديد'
                    : 'Sign in free for the new release'
                  : isAr
                  ? 'تسجيل الدخول وتفعيل التجربة المجانية 24 ساعة'
                  : 'Sign in for 24h Free Trial'
              }
              className="min-h-[40px] px-2.5 sm:px-3.5 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] border border-neutral-800 dark:border-white/15 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60 shadow-xs"
            >
              <LogIn className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
              <span>{authLoading ? (isAr ? 'دخول...' : 'Wait...') : isAr ? 'دخول مجاني' : 'Free Access'}</span>
            </button>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAccountMenuOpen((o) => !o);
                }}
                aria-label={isAr ? 'حسابي' : 'My Account'}
                className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-[#111114] dark:bg-white/10 border border-[#FF7900]/40 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <UserCheck className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {userProfile?.displayName?.split(' ')[0] || (isAr ? 'حسابي' : 'Account')}
                </span>
                {((userProfile?.plan && userProfile.plan !== 'free') || isAdmin) && (
                  <Crown className="w-3.5 h-3.5 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                )}
              </button>

              {accountMenuOpen && (
                <div className="absolute end-0 mt-2 w-64 rounded-2xl bg-[#111114] border border-[#FF7900]/40 text-white shadow-2xl p-3.5 space-y-2.5 z-50 text-xs">
                  <div className="border-b border-white/10 pb-2.5">
                    <div className="font-black text-white truncate">
                      {userProfile?.displayName || user.displayName}
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate">{user.email}</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#FF7900]">
                      {isAdmin
                        ? isAr
                          ? 'مالك التطبيق (Super Admin)'
                          : 'Owner (Super Admin)'
                        : isFreePromo
                        ? isAr
                          ? 'فترة مجانية شاملة — الإصدار الجديد'
                          : 'Full Free Launch Access'
                        : userProfile?.plan && userProfile.plan !== 'free'
                        ? isAr
                          ? 'باقة Pro المفعلة'
                          : 'Pro Plan Active'
                        : isAr
                        ? 'تجربة مجانية 24 ساعة'
                        : 'Free 24h Trial'}
                    </div>
                  </div>

                  {isAdmin && onOpenAdminPortal && (
                    <button
                      type="button"
                      onClick={handleOwnerTripleTap}
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-[#FF7900]/40 text-white font-bold flex items-center justify-between gap-2 cursor-pointer transition"
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF7900] shrink-0" />
                        <span>{isAr ? 'الإدارة والتحكم' : 'Management'}</span>
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      setAccountMenuOpen(false);
                      await signOutUser();
                    }}
                    className="w-full min-h-[40px] px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-100 font-bold flex items-center gap-2 cursor-pointer transition"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2.25} />
                    <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Primary Install / Open CTA (Signature Orange) */}
          <button
            type="button"
            onClick={onOpenInstallModal}
            className="min-h-[40px] px-3 sm:px-3.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" strokeWidth={2.25} />
            <span>{isInstalled ? (isAr ? 'فتح' : 'Open') : (isAr ? 'تثبيت' : 'Install')}</span>
          </button>

          {/* Mobile Quick Tools Drawer Trigger (My Orange Carbon) */}
          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen(false);
              setMobileMenuOpen((o) => !o);
            }}
            aria-label={isAr ? 'القائمة والأدوات' : 'Menu & Tools'}
            className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl bg-[#111114] hover:bg-[#1E1E24] border border-[#FF7900]/40 text-white flex items-center justify-center cursor-pointer transition shadow-sm"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 text-[#FF7900]" strokeWidth={2.35} />
            ) : (
              <Menu className="w-5 h-5 text-white" strokeWidth={2.35} />
            )}
          </button>

          {/* Clean Mobile Tools Popover (My Orange Carbon Drawer) */}
          {mobileMenuOpen && (
            <div className="lg:hidden absolute end-0 top-12 w-64 rounded-2xl bg-[#111114] border border-[#FF7900]/45 text-white shadow-2xl p-3 space-y-2 z-50 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('store');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black flex items-center justify-between cursor-pointer transition"
              >
                <span className="flex items-center gap-2">
                  <Crown className="w-4 h-4 text-white" strokeWidth={2.25} />
                  <span>{isAr ? 'متجر الباقات والترقية' : 'Plans & Pro Store'}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('agenda');
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <NotebookPen className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'أجندة ومذكرة الأسرة' : 'Family Agenda & Journal'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                  ) : (
                    <Moon className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                  )}
                  <span>{theme === 'dark' ? (isAr ? 'نهاري' : 'Light') : (isAr ? 'ليلي' : 'Dark')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleLanguage();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Globe className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                  <span>{t.langToggle}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await handleShareApp();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Share2 className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'مشاركة التطبيق مع الأسرة' : 'Share App'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleInstantRefresh();
                }}
                className="w-full min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <RefreshCw className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'تحديث التطبيق لأحدث إصدار' : 'Update App'}</span>
              </button>

              {isAdmin && onOpenPwaDiagnostics && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPwaDiagnostics();
                  }}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
                >
                  <Wrench className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                  <span>{isAr ? 'إدارة تحديثات التطبيق' : 'App Diagnostics'}</span>
                </button>
              )}

              {onOpenAdminPortal && (
                <div className="pt-1 flex justify-end">
                  <button
                    type="button"
                    onClick={handleOwnerTripleTap}
                    aria-label="Portal Access"
                    className="p-2 flex items-center justify-center cursor-pointer opacity-75 hover:opacity-100 transition"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF7900]/40 ring-1 ring-[#FF7900]/70 inline-block" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
