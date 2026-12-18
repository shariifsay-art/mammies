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
  const { user, userProfile, isAdmin, openAuthModal, signOutUser, authLoading } = useFirebase();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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
        ? 'جرّبي تطبيق ماميز (Mammies) لمتابعة الأسرة والتربية وأدوات الرضيع.'
        : 'Check out Mammies for family care, parenting guides & AI support!',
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
    { id: 'radar', ar: 'رادار الأسرة', en: 'Family Radar' },
    { id: 'agenda', ar: 'أجندة الأسرة', en: 'Agenda' },
    { id: 'clinic', ar: 'الطبيبة', en: 'Doctor' },
    { id: 'kids', ar: 'الأطفال', en: 'Kids' },
    { id: 'baby', ar: 'الرضيع', en: 'Baby' },
    { id: 'store', ar: 'الباقات', en: 'Plans' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full max-w-full backdrop-blur-md bg-white/95 dark:bg-[#111114]/95 border-b border-neutral-200/90 dark:border-white/10 transition-colors duration-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 min-w-0">
        {/* Brand Lockup */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="flex items-center gap-2 text-[#111114] dark:text-white hover:opacity-85 transition cursor-pointer min-w-0 shrink min-h-[44px]"
        >
          <img
            src={appIconMark}
            alt="شعار ماميز"
            className="w-9 h-9 rounded-xl object-cover shadow-xs ring-1 ring-[#FF7900]/60 shrink-0"
            referrerPolicy="no-referrer"
          />
          <span className="text-base sm:text-lg font-black tracking-tight whitespace-nowrap truncate">
            {isAr ? 'ماميز' : 'Mammies'}
          </span>
        </button>

        {/* Clean Desktop Links */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary Navigation'}
          className="hidden lg:flex items-center gap-4 text-sm font-bold text-neutral-700 dark:text-neutral-200"
        >
          {navItems.map((item) => {
            const active = !isAdminView && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`min-h-[44px] px-1.5 border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer flex items-center ${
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

        {/* Clean Right Controls (Comfortable fit at 360px+) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
          {/* Desktop Theme & Language (minimal clutter) */}
          <div className="hidden lg:flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-neutral-100 dark:bg-white/10 flex items-center justify-center text-neutral-700 dark:text-neutral-200 hover:bg-neutral-200 dark:hover:bg-white/15 transition cursor-pointer"
              title={theme === 'dark' ? t.switchToLight : t.switchToDark}
              aria-label={theme === 'dark' ? t.switchToLight : t.switchToDark}
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={2.25} />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleLanguage}
              className="min-h-[44px] px-3 rounded-xl bg-neutral-100 dark:bg-white/10 flex items-center justify-center gap-1.5 text-xs font-bold text-[#111114] dark:text-neutral-100 hover:bg-neutral-200 dark:hover:bg-white/15 transition cursor-pointer whitespace-nowrap"
              title={isAr ? 'تبديل للغة الإنجليزية' : 'Switch to Arabic'}
            >
              <Globe className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
              <span>{t.langToggle}</span>
            </button>
          </div>

          {/* Sign-In / Account Button */}
          {!user ? (
            <button
              type="button"
              onClick={() => openAuthModal()}
              disabled={authLoading}
              className="min-h-[44px] px-3 sm:px-3.5 rounded-xl bg-[#111114] dark:bg-white/10 hover:bg-[#1E1E24] border border-neutral-800 dark:border-white/15 text-white text-xs sm:text-sm font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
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
                className="min-h-[44px] px-3 rounded-xl bg-[#111114] dark:bg-white/10 border border-[#FF7900]/40 text-white text-xs sm:text-sm font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <UserCheck className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
                <span className="max-w-[80px] sm:max-w-[100px] truncate">
                  {userProfile?.displayName?.split(' ')[0] || (isAr ? 'حسابي' : 'Account')}
                </span>
              </button>

              {accountMenuOpen && (
                <div className="absolute end-0 mt-2 w-64 rounded-2xl bg-[#111114] border border-[#FF7900]/40 text-white shadow-2xl p-3.5 space-y-2.5 z-50 text-xs">
                  <div className="border-b border-white/10 pb-2.5">
                    <div className="font-black text-white truncate">
                      {userProfile?.displayName || user.displayName}
                    </div>
                    <div className="text-[11px] text-neutral-400 truncate" dir="ltr">{user.email}</div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#FF7900]">
                      {isAdmin
                        ? isAr
                          ? 'مالك التطبيق'
                          : 'Owner'
                        : isAr
                        ? 'النسخة المجانية للتجربة'
                        : 'Free Trial Version'}
                    </div>
                  </div>

                  {isAdmin && onOpenAdminPortal && (
                    <button
                      type="button"
                      onClick={handleOwnerTripleTap}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-[#FF7900]/40 text-white font-bold flex items-center justify-between gap-2 cursor-pointer transition"
                    >
                      <span className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-[#FF7900] shrink-0" />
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
                    className="w-full min-h-[44px] px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-100 font-bold flex items-center gap-2 cursor-pointer transition"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2.25} />
                    <span>{isAr ? 'تسجيل الخروج' : 'Sign Out'}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Install App Button (Desktop only in top bar; on mobile it sits cleanly in Menu & Home so top bar is never cramped) */}
          <button
            type="button"
            onClick={onOpenInstallModal}
            className="hidden sm:flex min-h-[44px] px-3.5 rounded-xl orange-luxury-accent hover:opacity-95 text-white text-xs sm:text-sm font-black transition items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 shrink-0" strokeWidth={2.25} />
            <span>{isInstalled ? (isAr ? 'فتح التطبيق' : 'Open') : isAr ? 'تثبيت التطبيق' : 'Install'}</span>
          </button>

          {/* Simple Mobile Menu Button */}
          <button
            type="button"
            onClick={() => {
              setAccountMenuOpen(false);
              setMobileMenuOpen((o) => !o);
            }}
            aria-label={isAr ? 'القائمة' : 'Menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-w-[44px] min-h-[44px] rounded-xl bg-[#111114] hover:bg-[#1E1E24] border border-[#FF7900]/45 text-white flex items-center justify-center cursor-pointer transition"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 text-[#FF7900]" strokeWidth={2.35} />
            ) : (
              <Menu className="w-5 h-5 text-white" strokeWidth={2.35} />
            )}
          </button>

          {/* Clean Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="lg:hidden absolute end-0 top-14 w-64 rounded-2xl bg-[#111114] border border-[#FF7900]/45 text-white shadow-2xl p-3 space-y-2 z-50 text-xs">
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
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Crown className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'الباقات والأسعار' : 'Plans & Pricing'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSelectTab('agenda');
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <NotebookPen className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'أجندة ومذكرة الأسرة' : 'Family Agenda'}</span>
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
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <Share2 className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'مشاركة التطبيق' : 'Share App'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleInstantRefresh();
                }}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
              >
                <RefreshCw className="w-4 h-4 text-[#FF7900]" strokeWidth={2.25} />
                <span>{isAr ? 'تحديث الصفحة' : 'Refresh'}</span>
              </button>

              {isAdmin && onOpenPwaDiagnostics && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenPwaDiagnostics();
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-white font-bold flex items-center gap-2 cursor-pointer transition"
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
