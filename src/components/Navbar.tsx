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
  Bell,
  Sparkles,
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
  const { user, userProfile, isAdmin, openAuthModal, signOutUser, authLoading } = useFirebase();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const ownerTapCountRef = useRef(0);
  const ownerTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [ownerTapPulse, setOwnerTapPulse] = useState(0);

  const handleOwnerSevenTap = () => {
    if (!onOpenAdminPortal) return;
    ownerTapCountRef.current += 1;
    setOwnerTapPulse(ownerTapCountRef.current);
    if (ownerTapTimerRef.current) {
      clearTimeout(ownerTapTimerRef.current);
    }
    if (ownerTapCountRef.current >= 7) {
      ownerTapCountRef.current = 0;
      setOwnerTapPulse(0);
      setAccountMenuOpen(false);
      setMobileMenuOpen(false);
      onOpenAdminPortal();
      return;
    }
    ownerTapTimerRef.current = setTimeout(() => {
      ownerTapCountRef.current = 0;
      setOwnerTapPulse(0);
    }, 4000);
  };

  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';

  const handleShareApp = async () => {
    const shareData = {
      title: 'ماميز (Mammies) — رادار الأسرة وإدارة هواتف الأبناء',
      text: isAr
        ? 'جرّب تطبيق ماميز (Mammies) لإدارة هواتف الأبناء، رادار الأسرة، وقت الشاشة، وأدوات التربية للآباء والأمهات.'
        : 'Check out Mammies — Family Radar, child phone controls, screen time & parenting tools!',
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        console.error(err);
      }
    }
  };

  const handleInstantRefresh = async () => {
    await clearPwaCacheAndReload(false);
  };

  const navItems: Array<{ id: AppTab; ar: string; en: string }> = [
    { id: 'home', ar: 'الرئيسية', en: 'Home' },
    { id: 'radar', ar: 'رادار الأسرة', en: 'Radar' },
    { id: 'kids', ar: 'الأبناء', en: 'Kids' },
    { id: 'baby', ar: 'الرضيع', en: 'Baby' },
    { id: 'moms', ar: 'الأم', en: 'Mom' },
    { id: 'account', ar: 'الحساب', en: 'Account' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full max-w-full backdrop-blur-md bg-white/95 dark:bg-[#17191E]/95 border-b border-[#ECEEF2] dark:border-white/10 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 min-w-0">
        {/* Brand Lockup + Discreet 7-Tap Owner Portal Mark */}
        <div className="flex items-center gap-1 min-w-0 shrink">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2 text-[#181B22] dark:text-white hover:opacity-85 transition cursor-pointer min-w-0 shrink min-h-[44px]"
          >
            <img
              src={appIconMark}
              alt="شعار ماميز"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl object-cover shadow-xs ring-1 ring-[#F26E1B]/35 shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-base sm:text-lg font-black tracking-tight whitespace-nowrap truncate">
              {isAr ? 'ماميز' : 'Mammies'}
            </span>
          </button>
          {onOpenAdminPortal && (
            <button
              type="button"
              onClick={handleOwnerSevenTap}
              aria-label="Brand Mark"
              className="w-6 h-10 flex items-center justify-center cursor-pointer shrink-0 select-none focus:outline-none"
            >
              <span
                className={`w-2.5 h-2.5 rounded-full transition-transform duration-150 inline-block ${
                  ownerTapPulse > 0
                    ? 'bg-[#E05A0A] ring-2 ring-[#F26E1B]/50 scale-115'
                    : 'bg-[#F26E1B]/45 ring-1 ring-[#F26E1B]/65 hover:bg-[#F26E1B]/75'
                }`}
              />
            </button>
          )}
        </div>

        {/* Clean Desktop Links */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="hidden lg:flex items-center gap-5 text-sm font-bold text-[#4B5563] dark:text-neutral-200"
        >
          {navItems.map((item) => {
            const active = !isAdminView && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] px-1 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer flex items-center ${
                  active
                    ? 'border-[#FF7900] text-[#FF7900] font-black'
                    : 'border-transparent hover:border-[#FF7900]/40 hover:text-[#14181F] dark:hover:text-white'
                }`}
              >
                {isAr ? item.ar : item.en}
              </button>
            );
          })}
        </nav>

        {/* Clean Action Controls (Comfortable fit at 360px+) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
          {/* Desktop Theme & Language */}
          <div className="hidden lg:flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#F7F8FA] dark:bg-white/10 border border-[#ECEEF2] dark:border-white/10 flex items-center justify-center text-[#374151] dark:text-neutral-200 hover:border-[#FF7900]/40 transition cursor-pointer"
              title={theme === 'dark' ? t.switchToLight : t.switchToDark}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={2.2} />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[40px] px-3 rounded-xl bg-[#F7F8FA] dark:bg-white/10 border border-[#ECEEF2] dark:border-white/10 flex items-center justify-center gap-1.5 text-xs font-bold text-[#14181F] dark:text-neutral-100 hover:border-[#FF7900]/40 transition cursor-pointer whitespace-nowrap"
              title={isAr ? 'تبديل للغة الإنجليزية' : 'Switch to Arabic'}
            >
              <Globe className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />
              <span>{t.langToggle}</span>
            </button>
          </div>

          {/* Alerts & Activity Quick Button */}
          <button
            type="button"
            onClick={() => onSelectTab('alerts')}
            aria-label={isAr ? 'التنبيهات والنشاط' : 'Alerts & Activity'}
            className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center cursor-pointer transition ${
              activeTab === 'alerts'
                ? 'bg-[#FFF5EB] dark:bg-orange-500/15 border-[#F8DEC7] dark:border-orange-500/35 text-[#F26E1B]'
                : 'bg-white dark:bg-white/10 border-[#E8ECF2] dark:border-white/10 text-[#525B6B] dark:text-neutral-200 hover:border-[#F26E1B]/50 hover:text-[#F26E1B]'
            }`}
          >
            <Bell className="w-4 h-4" strokeWidth={2.1} />
          </button>

          {/* Sign-In / Account Greeting Pill */}
          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal()}
              disabled={authLoading}
              className="min-h-[40px] px-3 sm:px-3.5 rounded-xl bg-[#FFF4EB] dark:bg-[#FF7900]/15 hover:bg-[#FFE9D6] border border-[#FDE1C8] dark:border-[#FF7900]/35 text-[#B45309] dark:text-[#FDBA74] text-xs sm:text-sm font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
              <span>{authLoading ? (isAr ? 'انتظري...' : 'Wait...') : isAr ? 'دخول' : 'Sign In'}</span>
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
                className="min-h-[40px] px-2.5 sm:px-3 rounded-xl bg-white dark:bg-white/10 border border-[#ECEEF2] dark:border-white/15 hover:border-[#FF7900]/45 text-[#14181F] dark:text-white text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <span className="w-6 h-6 rounded-full bg-[#FFF3E8] dark:bg-[#FF7900]/20 text-[#FF7900] flex items-center justify-center shrink-0">
                  <UserCheck className="w-3.5 h-3.5" strokeWidth={2.25} />
                </span>
                <span className="max-w-[82px] sm:max-w-[110px] truncate">
                  {isAr
                    ? `مرحباً، ${userProfile?.displayName?.split(' ')[0] || 'بكِ'}`
                    : userProfile?.displayName?.split(' ')[0] || 'Account'}
                </span>
              </button>

              {accountMenuOpen && (
                <div className="absolute end-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#17191E] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white shadow-xl p-3.5 space-y-2.5 z-50 text-xs">
                  <div className="border-b border-[#ECEEF2] dark:border-white/10 pb-2.5">
                    <div className="font-black text-[#14181F] dark:text-white truncate">
                      {userProfile?.displayName || user.displayName}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-neutral-400 truncate" dir="ltr">{user.email}</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#FF7900]">
                      {isAdmin
                        ? isAr
                          ? 'مالك التطبيق'
                          : 'Owner'
                        : isAr
                        ? 'تجربة 3 أيام مجاناً'
                        : 'Free Trial Version'}
                    </div>
                  </div>

                  {isAdmin && onOpenAdminPortal && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onOpenAdminPortal();
                      }}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#FFF5EB] dark:bg-orange-500/15 hover:bg-[#FFE9D6] border border-[#F8DEC7] dark:border-orange-500/35 text-[#181B22] dark:text-white font-bold flex items-center justify-between gap-2 cursor-pointer transition"
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#F26E1B] shrink-0" />
                        <span>{isAr ? 'لوحة الإدارة' : 'Management'}</span>
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={async () => {
                      setAccountMenuOpen(false);
                      await signOutUser();
                    }}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#FEECEE] dark:bg-rose-950/50 hover:bg-rose-100 border border-rose-200/80 dark:border-rose-500/35 text-rose-700 dark:text-rose-200 font-bold flex items-center gap-2 cursor-pointer transition"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2.25} />
                    <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Install App Button (Desktop only) */}
          <button
            type="button"
            onClick={onOpenInstallModal}
            className="hidden sm:flex min-h-[40px] px-3.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" strokeWidth={2.25} />
            <span>{isInstalled ? (isAr ? 'فتح التطبيق' : 'Open') : isAr ? 'تثبيت التطبيق' : 'Install'}</span>
          </button>

          {/* Clean Mobile Menu Button */}
          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen(false);
              setMobileMenuOpen((o) => !o);
            }}
            aria-label={isAr ? 'القائمة' : 'Menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-w-[40px] min-h-[40px] rounded-xl bg-white dark:bg-white/10 hover:bg-[#F7F8FA] border border-[#ECEEF2] dark:border-white/15 text-[#14181F] dark:text-white flex items-center justify-center cursor-pointer transition"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 text-[#FF7900]" strokeWidth={2.25} />
            ) : (
              <Menu className="w-5 h-5" strokeWidth={2.15} />
            )}
          </button>

          {/* Clean Light Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden absolute end-0 top-12 w-64 rounded-2xl bg-white dark:bg-[#17191E] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white shadow-xl p-3 space-y-2 z-50 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenInstallModal();
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white font-black flex items-center gap-2 cursor-pointer transition"
              >
                <Download className="w-4 h-4 text-white" strokeWidth={2.25} />
                <span>{isInstalled ? (isAr ? 'فتح التطبيق المثبت' : 'Open App') : isAr ? 'تثبيت التطبيق على الموبايل' : 'Install App'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('store');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8FA] dark:bg-white/5 hover:bg-[#FFF4EB] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Crown className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />
                <span>{isAr ? 'الباقات والأسعار' : 'Plans & Pricing'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('moms');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-white/5 hover:bg-[#FFF5EB] border border-[#E8ECF2] dark:border-white/10 text-[#181B22] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Sparkles className="w-4 h-4 text-[#F26E1B]" strokeWidth={2.1} />
                <span>{isAr ? 'ركن الأمهات اليومي' : 'Daily Mothers Hub'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('alerts');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-white/5 hover:bg-[#FFF5EB] border border-[#E8ECF2] dark:border-white/10 text-[#181B22] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Bell className="w-4 h-4 text-[#BE123C]" strokeWidth={2.1} />
                <span>{isAr ? 'التنبيهات والنشاط' : 'Alerts & Activity'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('agenda');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8F9FB] dark:bg-white/5 hover:bg-[#FFF5EB] border border-[#E8ECF2] dark:border-white/10 text-[#181B22] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <NotebookPen className="w-4 h-4 text-[#6D28D9]" strokeWidth={2.1} />
                <span>{isAr ? 'أجندة ومذكرة الأسرة' : 'Family Agenda'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-[#F7F8FA] dark:bg-white/5 hover:bg-[#FFF4EB] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  {theme === 'dark' ? (
                    <Sun className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />
                  ) : (
                    <Moon className="w-4 h-4 text-[#4B5563]" strokeWidth={2.2} />
                  )}
                  <span>{theme === 'dark' ? (isAr ? 'نهاري' : 'Light') : (isAr ? 'ليلي' : 'Dark')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onToggleLanguage();
                    setMobileMenuOpen(false);
                  }}
                  className="min-h-[44px] px-2.5 rounded-xl bg-[#F7F8FA] dark:bg-white/5 hover:bg-[#FFF4EB] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Globe className="w-4 h-4 text-[#0D9488]" strokeWidth={2.2} />
                  <span>{t.langToggle}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={async () => {
                  setMobileMenuOpen(false);
                  await handleShareApp();
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8FA] dark:bg-white/5 hover:bg-[#FFF4EB] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Share2 className="w-4 h-4 text-[#0284C7]" strokeWidth={2.2} />
                <span>{isAr ? 'مشاركة التطبيق' : 'Share App'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleInstantRefresh();
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8FA] dark:bg-white/5 hover:bg-[#FFF4EB] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <RefreshCw className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />
                <span>{isAr ? 'تحديث الصفحة' : 'Refresh'}</span>
              </button>

              {isAdmin && onOpenPwaDiagnostics && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPwaDiagnostics();
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F7F8FA] dark:bg-white/5 hover:bg-[#FFF4EB] border border-[#ECEEF2] dark:border-white/10 text-[#14181F] dark:text-white font-bold flex items-center gap-2 cursor-pointer transition"
                >
                  <Wrench className="w-4 h-4 text-[#FF7900]" strokeWidth={2.2} />
                  <span>{isAr ? 'إدارة تحديثات التطبيق' : 'App Diagnostics'}</span>
                </button>
              )}

            </div>
          )}
        </div>
      </div>
    </header>
  );
};
