/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  WifiOff,
  Megaphone,
  Wrench,
  AlertCircle,
  X,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  BookOpen,
  Baby,
  Download,
  ExternalLink,
  Copy,
  Check,
  NotebookPen,
  Users,
} from 'lucide-react';
import { db } from './firebase';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { Navbar } from './components/Navbar';
import { BottomNavBar, AppTab } from './components/BottomNavBar';
import { HomeHub } from './components/HomeHub';
import { Footer } from './components/Footer';
import { Language, Theme, TRANSLATIONS } from './utils/translations';
import { FirebaseProvider, useFirebase, buildChromeIntentUrl } from './contexts/FirebaseContext';
import type { ConsultantType } from './components/AIChatModal';
import { CustomerSupportWidget } from './components/CustomerSupportWidget';
import { DisclaimerModal } from './components/DisclaimerModal';
import { InstallInstructionsModal } from './components/InstallInstructionsModal';
import { AuthModal } from './components/AuthModal';
import { CompliancePages } from './components/CompliancePages';
import { resolveComplianceRoute, type CompliancePageId } from './utils/complianceRoute';
import {
  initRetargetingPixels,
  trackSectionInterest,
  trackAppEvent,
} from './utils/visitorTracking';

const ChildPhonePairing = React.lazy(() =>
  import('./components/ChildPhonePairing').then((m) => ({ default: m.ChildPhonePairing }))
);
const GooglePlayReadiness = React.lazy(() =>
  import('./components/GooglePlayReadiness').then((m) => ({ default: m.GooglePlayReadiness }))
);
const InstallModal = React.lazy(() =>
  import('./components/InstallModal').then((m) => ({ default: m.InstallModal }))
);
const QRCodeModal = React.lazy(() =>
  import('./components/QRCodeModal').then((m) => ({ default: m.QRCodeModal }))
);
const MammiesAppExperience = React.lazy(() =>
  import('./components/MammiesAppExperience').then((m) => ({ default: m.MammiesAppExperience }))
);
const InstallGuideSection = React.lazy(() =>
  import('./components/InstallGuideSection').then((m) => ({ default: m.InstallGuideSection }))
);
const AdminDashboard = React.lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AIChatModal = React.lazy(() =>
  import('./components/AIChatModal').then((m) => ({ default: m.AIChatModal }))
);
const KidsQuranSection = React.lazy(() =>
  import('./components/KidsQuranSection').then((m) => ({ default: m.KidsQuranSection }))
);
const ChildProblemsSolver = React.lazy(() =>
  import('./components/ChildProblemsSolver').then((m) => ({ default: m.ChildProblemsSolver }))
);
const PwaDiagnosticModal = React.lazy(() =>
  import('./components/PwaDiagnosticModal').then((m) => ({ default: m.PwaDiagnosticModal }))
);
const MammiesStore = React.lazy(() =>
  import('./components/MammiesStore').then((m) => ({ default: m.MammiesStore }))
);
const FamilyAgendaSection = React.lazy(() =>
  import('./components/FamilyAgendaSection').then((m) => ({ default: m.FamilyAgendaSection }))
);
const AccountSettingsPage = React.lazy(() =>
  import('./components/AccountSettingsPage').then((m) => ({ default: m.AccountSettingsPage }))
);
const AlertsActivityPage = React.lazy(() =>
  import('./components/AlertsActivityPage').then((m) => ({ default: m.AlertsActivityPage }))
);
const KidsOverviewTab = React.lazy(() =>
  import('./components/KidsOverviewTab').then((m) => ({ default: m.KidsOverviewTab }))
);
const MothersDailyHub = React.lazy(() =>
  import('./components/MothersDailyHub').then((m) => ({ default: m.MothersDailyHub }))
);

const TabLoadingFallback: React.FC<{ isAr: boolean }> = ({ isAr }) => (
  <div className="max-w-4xl mx-auto px-4 py-16 flex flex-col items-center justify-center gap-3 text-center">
    <div className="w-8 h-8 border-3 border-[#FF7900]/20 border-t-[#FF7900] rounded-full animate-spin" />
    <span className="text-xs font-bold text-neutral-500 dark:text-neutral-400">
      {isAr ? 'جاري تحميل القسم...' : 'Loading section...'}
    </span>
  </div>
);

declare const __APP_URL__: string | undefined;

export default function App() {
  return (
    <FirebaseProvider>
      <AppContent />
    </FirebaseProvider>
  );
}

function getInitialTabFromUrl(): { tab: AppTab; admin: boolean } {
  if (typeof window === 'undefined') return { tab: 'home', admin: false };
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('pair') || params.get('role') === 'child') {
      return { tab: 'radar', admin: false };
    }
    if (params.get('admin') === '1') {
      return { tab: 'home', admin: true };
    }
    const requestedTab = params.get('tab');
    if (
      requestedTab === 'radar' ||
      requestedTab === 'clinic' ||
      requestedTab === 'kids' ||
      requestedTab === 'baby' ||
      requestedTab === 'store' ||
      requestedTab === 'agenda' ||
      requestedTab === 'account' ||
      requestedTab === 'alerts' ||
      requestedTab === 'moms'
    ) {
      return { tab: requestedTab, admin: false };
    }
  } catch {}
  return { tab: 'home', admin: false };
}

function AppContent() {
  const {
    user,
    appConfig,
    isAdmin,
    isInAppBrowser,
    isAndroid,
    authError,
    clearAuthError,
    openAuthModal,
  } = useFirebase();
  const { isInstallable, isInstalled, deviceInfo, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem('mammies_lang');
      return saved === 'en' ? 'en' : 'ar';
    } catch {
      return 'ar';
    }
  });

  const [theme, setTheme] = useState<Theme>(() => {
    try {
      const saved = localStorage.getItem('mammies_theme');
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const initialRoute = getInitialTabFromUrl();
  const [activeTab, setActiveTab] = useState<AppTab>(initialRoute.tab);
  const [compliancePage, setCompliancePage] = useState<CompliancePageId | null>(() =>
    typeof window !== 'undefined'
      ? resolveComplianceRoute(window.location.pathname, window.location.search)
      : null
  );
  const [radarSubTab, setRadarSubTab] = useState<'monitor' | 'geofence' | 'screentime' | 'apps' | 'sos' | 'battery' | 'pair'>('monitor');
  const [isAdminView, setIsAdminView] = useState<boolean>(initialRoute.admin);
  const [kidsSubTab, setKidsSubTab] = useState<'overview' | 'problems' | 'agenda' | 'quran'>('overview');
  const [babySubTab, setBabySubTab] = useState<'tracker' | 'install'>('tracker');

  const [chatInitialMessage, setChatInitialMessage] = useState('');
  const [activeConsultant, setActiveConsultant] = useState<ConsultantType>('mariam');
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isDisclaimerOpen, setIsDisclaimerOpen] = useState(false);
  const [isInstallInstructionsOpen, setIsInstallInstructionsOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [isPwaDiagOpen, setIsPwaDiagOpen] = useState(false);
  const [hasSosAlert, setHasSosAlert] = useState(false);
  const [appUrl, setAppUrl] = useState('');
  const [inAppBannerDismissed, setInAppBannerDismissed] = useState(false);
  const [copiedWebUrl, setCopiedWebUrl] = useState(false);
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);

  useEffect(() => {
    const onSwUpdate = () => setSwUpdateAvailable(true);
    window.addEventListener('mammies:sw-update', onSwUpdate);
    return () => window.removeEventListener('mammies:sw-update', onSwUpdate);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('mammies_theme', theme);
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
        document.documentElement.classList.remove('light');
      } else {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      }
    } catch {}
  }, [theme]);

  useEffect(() => {
    const configuredUrl = typeof __APP_URL__ !== 'undefined' && __APP_URL__ ? __APP_URL__ : '';
    if (configuredUrl) {
      setAppUrl(configuredUrl);
    } else if (typeof window !== 'undefined') {
      try {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('clean_cache');
        cleanUrl.searchParams.delete('bypass_sw');
        setAppUrl(cleanUrl.origin + (cleanUrl.pathname === '/' ? '' : cleanUrl.pathname) + cleanUrl.search);
      } catch {
        setAppUrl(window.location.origin);
      }
    }

    // Record unique browser visit once per 24 hours (prevents multi-count inflation on reloads)
    try {
      const VISIT_KEY = 'mammies_last_unique_visit_at';
      const now = Date.now();
      const lastVisit = Number(localStorage.getItem(VISIT_KEY) || '0');
      const oneDayMs = 24 * 60 * 60 * 1000;
      if (!lastVisit || now - lastVisit >= oneDayMs) {
        localStorage.setItem(VISIT_KEY, String(now));
        void trackAppEvent('app_open', initialRoute.tab);
      }
    } catch {}
  }, []);

  // Initialize Meta Pixel, TikTok Pixel & Google Tag dynamically when configured in Owner Dashboard
  useEffect(() => {
    initRetargetingPixels(appConfig.metaPixelId, appConfig.tiktokPixelId, appConfig.googleTagId);
  }, [appConfig.metaPixelId, appConfig.tiktokPixelId, appConfig.googleTagId]);

  useEffect(() => {
    const onPopState = () => {
      setCompliancePage(resolveComplianceRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Light real-time SOS status watch for signed-in mothers to display indicator dot on Radar tab
  useEffect(() => {
    if (!user) {
      setHasSosAlert(false);
      return;
    }
    const q = query(collection(db, 'children'), where('parentUid', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const sos = snap.docs.some((d) => Boolean(d.data().sosActive));
        setHasSosAlert(sos);
      },
      () => {
        setHasSosAlert(false);
      }
    );
    return () => unsub();
  }, [user]);

  const toggleTheme = (targetTheme?: Theme) => {
    setTheme((prev) => (targetTheme ? targetTheme : prev === 'dark' ? 'light' : 'dark'));
  };

  const toggleLanguage = () => {
    setLanguage((prev) => {
      const next = prev === 'ar' ? 'en' : 'ar';
      try {
        localStorage.setItem('mammies_lang', next);
      } catch {}
      return next;
    });
  };

  const recordFirstFeatureClick = (featureName: string) => {
    try {
      if (!sessionStorage.getItem('mammies_first_feature_clicked')) {
        sessionStorage.setItem('mammies_first_feature_clicked', featureName);
        void trackAppEvent('first_feature_click', featureName, user);
      }
    } catch {}
  };

  const clearComplianceUrlIfNeeded = () => {
    setCompliancePage(null);
    if (
      typeof window !== 'undefined' &&
      resolveComplianceRoute(window.location.pathname, window.location.search) !== null
    ) {
      window.history.pushState({}, '', '/');
    }
  };

  const openCompliancePage = (page: CompliancePageId) => {
    setIsAdminView(false);
    setCompliancePage(page);
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', `/${page}`);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSelectTab = (tab: AppTab) => {
    clearComplianceUrlIfNeeded();
    setIsAdminView(false);
    setActiveTab(tab);
    trackSectionInterest(tab);
    if (tab !== 'home') {
      recordFirstFeatureClick(tab);
    }
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openClinicWithMessage = (msg: string, consultant: ConsultantType = 'mariam') => {
    clearComplianceUrlIfNeeded();
    setActiveConsultant(consultant);
    setChatInitialMessage(msg);
    setIsAdminView(false);
    setActiveTab('clinic');
    recordFirstFeatureClick('clinic');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const openAdminPortal = () => {
    clearComplianceUrlIfNeeded();
    setIsAdminView(true);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const t = TRANSLATIONS[language];
  const isAr = language === 'ar';
  const isDark = theme === 'dark';
  const BackArrowIcon = isAr ? ArrowRight : ArrowLeft;

  return (
    <div
      className={`min-h-screen max-w-full overflow-x-clip flex flex-col font-sans transition-colors duration-200 selection:bg-[#F26E1B] selection:text-white ${
        isDark ? 'bg-[#0F1115] text-[#F4F5F7]' : 'bg-[#F8F9FB] text-[#181B22]'
      }`}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Offline Toast Banner */}
      {!isOnline && (
        <div className="bg-[#111114] border-b border-[#FF7900]/50 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 sticky top-0 z-50">
          <WifiOff className="w-4 h-4 text-[#FF7900] shrink-0" />
          <span>{t.offlineBanner}</span>
        </div>
      )}

      {/* Manual Service Worker Update Banner */}
      {swUpdateAvailable && (
        <div className="bg-[#111114] border-b border-[#FF7900] text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-3 sticky top-0 z-50 shadow-md">
          <span>{isAr ? 'يوجد تحديث جديد للتطبيق' : 'A new update is available'}</span>
          <button
            type="button"
            onClick={() => {
              setSwUpdateAvailable(false);
              if (typeof window !== 'undefined' && typeof window.__mammiesApplySwUpdate === 'function') {
                void window.__mammiesApplySwUpdate();
              } else if (typeof window !== 'undefined') {
                window.location.reload();
              }
            }}
            className="px-3.5 py-1 rounded-lg bg-[#FF7900] text-white font-black text-xs hover:bg-[#E56800] transition cursor-pointer"
          >
            {isAr ? 'تحديث' : 'Update'}
          </button>
        </div>
      )}

      {/* Compact Top App Header (56px) */}
      <Navbar
        isInstalled={isInstalled}
        language={language}
        theme={theme}
        activeTab={activeTab}
        isAdminView={isAdminView}
        onSelectTab={handleSelectTab}
        onToggleLanguage={toggleLanguage}
        onToggleTheme={() => toggleTheme()}
        onOpenInstallModal={() => setIsInstallModalOpen(true)}
        onOpenAdminPortal={openAdminPortal}
        onOpenPwaDiagnostics={isAdmin ? () => setIsPwaDiagOpen(true) : undefined}
      />

      {/* Social In-App Browser Guidance Banner (Offers instant Email/Password registration right inside FB/TikTok WebView) */}
      {isInAppBrowser && !user && !inAppBannerDismissed && (
        <div className="bg-[#111114] text-white px-4 py-3 text-xs border-b border-[#FF7900]/45 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2 max-w-3xl">
            <AlertCircle className="w-4 h-4 text-[#FF7900] shrink-0 mt-0.5 sm:mt-0" />
            <span className="font-bold leading-relaxed">
              {isAr
                ? 'لتفعيل حسابكِ المجاني الآن بدون مغادرة فيسبوك أو تيك توك، سجلي بالبريد الإلكتروني وكلمة المرور أو افتحي في Chrome.'
                : 'Activate your free account inside Facebook or TikTok using Email & Password or open in Chrome.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openAuthModal}
              className="min-h-[38px] px-3.5 rounded-lg bg-[#FF7900] hover:bg-[#E06800] text-white font-black text-xs inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
            >
              <span>{isAr ? 'ابدئي مجاناً' : 'Start Free'}</span>
            </button>
            {isAndroid && (
              <a
                href={buildChromeIntentUrl(appUrl)}
                className="min-h-[36px] px-3 rounded-lg bg-white/15 hover:bg-white/25 text-white font-bold text-xs inline-flex items-center gap-1.5 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isAr ? 'فتح في Chrome' : 'Open Chrome'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(appUrl || window.location.href);
                setCopiedWebUrl(true);
                setTimeout(() => setCopiedWebUrl(false), 2200);
              }}
              className="min-h-[36px] px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold text-xs inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              {copiedWebUrl ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWebUrl ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ الرابط' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => setInAppBannerDismissed(true)}
              aria-label="إغلاق"
              className="cursor-pointer p-1 text-neutral-300 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Auth Error Banner */}
      {authError && (
        <div className="bg-rose-700 text-white px-4 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authError}</span>
          </div>
          <div className="flex items-center gap-2">
            {isInAppBrowser && isAndroid && (
              <a
                href={buildChromeIntentUrl(appUrl)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs inline-flex items-center gap-1"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>فتح في Chrome</span>
              </a>
            )}
            <button type="button" onClick={clearAuthError} aria-label="إغلاق" className="cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Owner Live Global Announcement Banner (Shown on sub-tabs; Home renders its own compact promo strip) */}
      {activeTab !== 'home' && appConfig.announcementActive && (appConfig.announcementTitle || appConfig.announcementBody) && (
        <div className="bg-[#111114] border-b border-[#FF7900]/40 text-white px-4 py-2 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-center gap-2 text-center">
          <Megaphone className="w-4 h-4 text-[#FF7900] shrink-0" strokeWidth={2.25} />
          {appConfig.announcementTitle && <strong className="font-black text-[#FF7900]">{appConfig.announcementTitle}:</strong>}
          <span className="text-neutral-100">{appConfig.announcementBody}</span>
        </div>
      )}

      {/* Maintenance Mode Notice Banner */}
      {appConfig.maintenanceMode && !isAdmin && (
        <div className="bg-[#18181B] border-b border-[#FF7900]/40 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 text-center">
          <Wrench className="w-4 h-4 text-[#FF7900] shrink-0" />
          <span>
            {isAr
              ? 'يجري الآن تحديث وتحسين خدمات ماميز، بعض المزايا قد تتوقف مؤقتاً.'
              : 'Mammies is currently undergoing scheduled maintenance. Some features may be temporarily paused.'}
          </span>
        </div>
      )}

      {/* Single Focused Workspace Area (Padded above 64px BottomNavBar) */}
      <main className="flex-1 pb-24 max-w-full overflow-x-clip">
        {isAdminView ? (
          <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-neutral-200 dark:border-white/10">
              <button
                type="button"
                onClick={() => handleSelectTab('home')}
                className="min-h-[42px] px-4 py-2 rounded-xl orange-luxury-card text-xs sm:text-sm font-black flex items-center gap-2 cursor-pointer transition hover:brightness-110"
              >
                <BackArrowIcon className="w-4 h-4 text-[#FF7900]" strokeWidth={2.35} />
                <span>{isAr ? 'العودة إلى التطبيق' : 'Back to App'}</span>
              </button>

              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-[#111114] dark:text-[#FF7900]">
                <ShieldCheck className="w-4 h-4 text-[#FF7900]" strokeWidth={2.35} />
                <span>{isAr ? 'بوابة المالك والتحكم الكامل' : 'Owner Super Admin Portal'}</span>
              </div>
            </div>

            <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
              <AdminDashboard appUrl={appUrl} />
            </Suspense>
          </div>
        ) : compliancePage ? (
          <div>
            <CompliancePages
              page={compliancePage}
              language={language}
              onSelectPage={openCompliancePage}
              onBackHome={() => handleSelectTab('home')}
              onOpenStore={() => handleSelectTab('store')}
            />
            <Footer
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
              onOpenCompliancePage={openCompliancePage}
              onOpenPwaDiagnostics={isAdmin ? () => setIsPwaDiagOpen(true) : undefined}
              onOpenAdminPortal={openAdminPortal}
              theme={theme}
            />
          </div>
        ) : activeTab === 'store' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <MammiesStore
              language={language}
              theme={theme}
              onBackToApp={() => handleSelectTab('home')}
              onOpenRadar={() => {
                setRadarSubTab('pair');
                handleSelectTab('radar');
              }}
            />
          </Suspense>
        ) : activeTab === 'home' ? (
          <div>
            <HomeHub
              language={language}
              theme={theme}
              deviceInfo={deviceInfo}
              isInstallable={isInstallable}
              isInstalled={isInstalled}
              isOnline={isOnline}
              appUrl={appUrl}
              onSelectTab={handleSelectTab}
              onOpenRadarFeature={(subTab) => {
                setRadarSubTab(subTab);
                handleSelectTab('radar');
              }}
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
              onOpenQrModal={() => setIsQrModalOpen(true)}
              onOpenAdminPortal={openAdminPortal}
              onInstall={install}
            />
            <Footer
              onOpenInstallModal={() => setIsInstallModalOpen(true)}
              onOpenCompliancePage={openCompliancePage}
              onOpenPwaDiagnostics={isAdmin ? () => setIsPwaDiagOpen(true) : undefined}
              onOpenAdminPortal={openAdminPortal}
              theme={theme}
            />
          </div>
        ) : activeTab === 'radar' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <ChildPhonePairing
              appUrl={appUrl}
              initialParentTab={radarSubTab}
              onOpenStore={() => handleSelectTab('store')}
            />
          </Suspense>
        ) : activeTab === 'clinic' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <AIChatModal
              embedded
              isOpen={true}
              onClose={() => handleSelectTab('home')}
              language={language}
              theme={theme}
              initialConsultant={activeConsultant}
              initialMessage={chatInitialMessage}
            />
          </Suspense>
        ) : activeTab === 'agenda' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <FamilyAgendaSection
              language={language}
              theme={theme}
              onOpenAIChatWithMessage={(msg) => openClinicWithMessage(msg, 'mariam')}
            />
          </Suspense>
        ) : activeTab === 'account' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <AccountSettingsPage
              language={language}
              theme={theme}
              onToggleTheme={() => toggleTheme()}
              onToggleLanguage={toggleLanguage}
              onOpenRadarPair={() => {
                setRadarSubTab('pair');
                handleSelectTab('radar');
              }}
              onOpenAlerts={() => handleSelectTab('alerts')}
              onOpenStore={() => handleSelectTab('store')}
              onOpenMomsHub={() => handleSelectTab('moms')}
              onOpenFamilyGuidance={() => handleSelectTab('clinic')}
              onOpenCompliancePage={openCompliancePage}
              onOpenAdminPortal={isAdmin ? openAdminPortal : undefined}
            />
          </Suspense>
        ) : activeTab === 'alerts' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <AlertsActivityPage
              language={language}
              onOpenRadar={(sub) => {
                if (sub) setRadarSubTab(sub);
                handleSelectTab('radar');
              }}
            />
          </Suspense>
        ) : activeTab === 'moms' ? (
          <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
            <MothersDailyHub
              language={language}
              onOpenQuran={() => {
                setKidsSubTab('quran');
                handleSelectTab('kids');
              }}
              onOpenAgenda={() => {
                setKidsSubTab('agenda');
                handleSelectTab('kids');
              }}
              onOpenGuidance={() => handleSelectTab('clinic')}
            />
          </Suspense>
        ) : activeTab === 'kids' ? (
          <div className="space-y-4">
            {/* Clean 4-Way Segmented Bar for Kids Tab (Mockup 4 Screen 1 + Parenting/Agenda/Quran) */}
            <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-[#181B22] dark:text-white">
                    {isAr ? 'الأبناء والتربية' : 'Sons & Parenting'}
                  </h2>
                  <p className="text-xs text-[#647082] dark:text-neutral-400">
                    {isAr
                      ? 'بطاقات أبنائكِ، دليل التربية، أجندة الأسرة، أو القرآن الكريم'
                      : 'Linked children cards, parenting guide, agenda & Quran'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label={isAr ? 'أقسام الأبناء' : 'Children Sections'}
                  className="inline-flex flex-wrap p-1 rounded-2xl bg-white dark:bg-[#17191E] border border-[#E8ECF2] dark:border-white/10 gap-1 shadow-xs"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={kidsSubTab === 'overview'}
                    onClick={() => setKidsSubTab('overview')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      kidsSubTab === 'overview'
                        ? 'orange-luxury-accent text-white'
                        : 'text-[#525B6B] dark:text-neutral-300 hover:text-[#181B22] dark:hover:text-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'أبنائي' : 'My Sons'}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={kidsSubTab === 'problems'}
                    onClick={() => setKidsSubTab('problems')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      kidsSubTab === 'problems'
                        ? 'orange-luxury-accent text-white'
                        : 'text-[#525B6B] dark:text-neutral-300 hover:text-[#181B22] dark:hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'التربية' : 'Parenting'}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={kidsSubTab === 'agenda'}
                    onClick={() => setKidsSubTab('agenda')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      kidsSubTab === 'agenda'
                        ? 'orange-luxury-accent text-white'
                        : 'text-[#525B6B] dark:text-neutral-300 hover:text-[#181B22] dark:hover:text-white'
                    }`}
                  >
                    <NotebookPen className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'الأجندة' : 'Agenda'}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={kidsSubTab === 'quran'}
                    onClick={() => setKidsSubTab('quran')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      kidsSubTab === 'quran'
                        ? 'orange-luxury-accent text-white'
                        : 'text-[#525B6B] dark:text-neutral-300 hover:text-[#181B22] dark:hover:text-white'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'القرآن' : 'Quran'}</span>
                  </button>
                </div>
              </div>
            </div>

            <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
              {kidsSubTab === 'overview' ? (
                <KidsOverviewTab
                  language={language}
                  onOpenRadar={(sub) => {
                    setRadarSubTab(sub);
                    handleSelectTab('radar');
                  }}
                />
              ) : kidsSubTab === 'problems' ? (
                <ChildProblemsSolver
                  language={language}
                  theme={theme}
                  onOpenAIChatWithMessage={(msg) => openClinicWithMessage(msg, 'mariam')}
                />
              ) : kidsSubTab === 'agenda' ? (
                <FamilyAgendaSection
                  language={language}
                  theme={theme}
                  onOpenAIChatWithMessage={(msg) => openClinicWithMessage(msg, 'mariam')}
                />
              ) : (
                <KidsQuranSection language={language} theme={theme} />
              )}
            </Suspense>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Clean Segmented Bar for Baby & Install Guides */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg sm:text-xl font-black text-[#111114] dark:text-white">
                    {isAr ? 'رعاية الرضيع والحمل والتثبيت' : 'Baby Care & App Setup'}
                  </h2>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {isAr
                      ? 'متابعة الرضاعة والتطعيمات الإلزامية أو دليل تثبيت التطبيق على الهاتف'
                      : 'Track feeding & mandatory vaccines or view phone installation guides'}
                  </p>
                </div>

                <div
                  role="tablist"
                  aria-label={isAr ? 'أقسام الرضيع' : 'Baby Sections'}
                  className="inline-flex p-1 rounded-2xl bg-neutral-200/80 dark:bg-[#18181B] border border-neutral-200 dark:border-white/10 gap-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={babySubTab === 'tracker'}
                    onClick={() => setBabySubTab('tracker')}
                    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      babySubTab === 'tracker'
                        ? 'bg-[#FF7900] text-white shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-300 hover:text-[#111114] dark:hover:text-white'
                    }`}
                  >
                    <Baby className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'سجل الرضيع والتطعيمات' : 'Baby & Vaccines'}</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={babySubTab === 'install'}
                    onClick={() => setBabySubTab('install')}
                    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      babySubTab === 'install'
                        ? 'bg-[#111114] dark:bg-[#FF7900] text-white shadow-xs'
                        : 'text-neutral-600 dark:text-neutral-300 hover:text-[#111114] dark:hover:text-white'
                    }`}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'تثبيت التطبيق' : 'Install App'}</span>
                  </button>
                </div>
              </div>
            </div>

            <Suspense fallback={<TabLoadingFallback isAr={isAr} />}>
              {babySubTab === 'tracker' ? (
                <MammiesAppExperience
                  deviceInfo={deviceInfo}
                  isInstalled={isInstalled}
                  onOpenInstallModal={() => setIsInstallModalOpen(true)}
                  onOpenAIChat={() => handleSelectTab('clinic')}
                />
              ) : (
                <>
                  {isAdmin && <GooglePlayReadiness appUrl={appUrl} language={language} />}
                  <InstallGuideSection />
                  <Footer
                    onOpenInstallModal={() => setIsInstallModalOpen(true)}
                    onOpenInstallInstructions={() => setIsInstallInstructionsOpen(true)}
                    onOpenDisclaimer={() => setIsDisclaimerOpen(true)}
                    onOpenCompliancePage={openCompliancePage}
                    onOpenPwaDiagnostics={isAdmin ? () => setIsPwaDiagOpen(true) : undefined}
                    onOpenAdminPortal={openAdminPortal}
                    theme={theme}
                  />
                </>
              )}
            </Suspense>
          </div>
        )}
      </main>

      {/* Fixed 5-Button Bottom Navigation Bar (Home Centered) */}
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        language={language}
        hasSosAlert={hasSosAlert}
      />

      {/* Interactive Installation Dialog */}
      {isInstallModalOpen && (
        <Suspense fallback={null}>
          <InstallModal
            isOpen={isInstallModalOpen}
            onClose={() => setIsInstallModalOpen(false)}
            deviceInfo={deviceInfo}
            isInstallable={isInstallable}
            isInstalled={isInstalled}
            onInstall={install}
            appUrl={appUrl}
          />
        </Suspense>
      )}

      {/* QR Code Scan Modal */}
      {isQrModalOpen && (
        <Suspense fallback={null}>
          <QRCodeModal
            isOpen={isQrModalOpen}
            onClose={() => setIsQrModalOpen(false)}
            appUrl={appUrl}
          />
        </Suspense>
      )}

      {/* Disclaimer Modal */}
      {isDisclaimerOpen && (
        <DisclaimerModal
          isOpen={isDisclaimerOpen}
          onClose={() => setIsDisclaimerOpen(false)}
          language={language}
          theme={theme}
        />
      )}

      {/* Install Instructions Modal */}
      {isInstallInstructionsOpen && (
        <InstallInstructionsModal
          isOpen={isInstallInstructionsOpen}
          onClose={() => setIsInstallInstructionsOpen(false)}
          deviceInfo={deviceInfo}
          isInstallable={isInstallable}
          onInstall={install}
          language={language}
          theme={theme}
        />
      )}

      {/* PWA Diagnostic & Cache Management Modal */}
      {isPwaDiagOpen && (
        <Suspense fallback={null}>
          <PwaDiagnosticModal
            isOpen={isPwaDiagOpen}
            onClose={() => setIsPwaDiagOpen(false)}
          />
        </Suspense>
      )}

      {/* Instant Free Account Registration / Sign-In Modal */}
      <AuthModal language={language} appUrl={appUrl} />

      {/* Live Customer Support Dialog Box (Hidden on Admin & Clinic chat so it never overlaps chat input on mobile) */}
      {!isAdminView && activeTab !== 'clinic' && (
        <CustomerSupportWidget
          language={language}
          theme={theme}
          onOpenClinic={() => handleSelectTab('clinic')}
        />
      )}
    </div>
  );
}
