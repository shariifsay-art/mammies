import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import {
  addPwaLog,
  clearPwaCacheAndReload,
  isBypassSwActive,
  getPwaLogs,
  formatDiagnosticReport,
  getPwaEnvironmentStatus,
} from './utils/pwaDiagnostics';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMsg: string; copied: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMsg: '', copied: false };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      errorMsg: error?.message || 'Unexpected application runtime error',
      copied: false,
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Mammies App ErrorBoundary caught:', error, errorInfo);
    addPwaLog('error', error?.message || 'React render crash', {
      stack: error?.stack,
      componentStack: errorInfo?.componentStack,
    });
  }

  handleCleanAndReload = async () => {
    await clearPwaCacheAndReload(false);
  };

  handleSafeMode = async () => {
    await clearPwaCacheAndReload(true);
  };

  handleCopyReport = () => {
    const logs = getPwaLogs();
    const env = getPwaEnvironmentStatus();
    const report = formatDiagnosticReport(logs, env);
    navigator.clipboard?.writeText(report).then(() => {
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 3000);
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-stone-900 text-stone-100 flex flex-col items-center justify-center p-4 sm:p-6 text-center font-sans"
        >
          <div className="max-w-md w-full p-6 sm:p-8 rounded-3xl bg-stone-800 border border-blue-500/30 shadow-2xl space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-blue-500/20 text-blue-400 text-3xl flex items-center justify-center mx-auto">
              🛡️
            </div>
            <h2 className="text-xl font-bold text-white">حدث عطل مؤقت في تشغيل التطبيق</h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              لا تقلقي، كافة بياناتك وإعداداتك محفوظة. يمكنكِ استخدام خيارات الإصلاح الفوري أدناه:
            </p>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={this.handleCleanAndReload}
                className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#1E40AF] text-white text-sm font-bold shadow-lg hover:opacity-90 transition cursor-pointer"
              >
                🧹 تنظيف الكاش والذاكرة وإعادة التشغيل (موصى به)
              </button>

              <button
                type="button"
                onClick={this.handleSafeMode}
                className="w-full py-2.5 px-4 rounded-xl bg-stone-700 hover:bg-stone-600 text-stone-200 text-xs font-semibold transition cursor-pointer"
              >
                🛡️ تشغيل الوضع المباشر (تجاوز كاش PWA)
              </button>

              <button
                type="button"
                onClick={this.handleCopyReport}
                className="w-full py-2 px-3 rounded-lg border border-stone-600 text-stone-400 hover:text-stone-200 text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                📋 {this.state.copied ? 'تم نسخ تقرير التشخيص بنجاح!' : 'نسخ تقرير الخطأ للمطورين'}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  );
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mammies:mounted'));
  }
}

const APP_CACHE_VERSION = '2026-12-05-v5';

declare global {
  interface Window {
    __mammiesApplySwUpdate?: () => void | Promise<void>;
  }
}

// Service Worker & Cache Freshness Manager (Prompt Mode — no auto reload)
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isBypassSwActive()) {
  (async () => {
    try {
      // Clear legacy caches once whenever a new build version is deployed
      const prevVersion = localStorage.getItem('mammies_app_version');
      if (prevVersion !== APP_CACHE_VERSION) {
        localStorage.setItem('mammies_app_version', APP_CACHE_VERSION);
        if ('caches' in window) {
          const keys = await window.caches.keys();
          await Promise.all(keys.map((k) => window.caches.delete(k)));
        }
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
      }

      // In Vite dev server mode, unregister any sticky dev-sw.js so live edits appear immediately
      if (import.meta.env.DEV) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          if (reg.active?.scriptURL?.includes('dev-sw') || reg.active?.scriptURL?.includes('sw.js')) {
            await reg.unregister();
          }
        }
        return;
      }

      let userRequestedUpdate = false;
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!userRequestedUpdate || refreshing) return;
        refreshing = true;
        window.location.reload();
      });

      const notifySwUpdateAvailable = (applyFn: () => void | Promise<void>) => {
        window.__mammiesApplySwUpdate = applyFn;
        window.dispatchEvent(new CustomEvent('mammies:sw-update'));
      };

      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          notifySwUpdateAvailable(() => {
            userRequestedUpdate = true;
            return updateSW(true).catch(() => {});
          });
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            if (registration.waiting) {
              notifySwUpdateAvailable(() => {
                userRequestedUpdate = true;
                registration.waiting?.postMessage({ type: 'SKIP_WAITING' });
              });
            }
            registration.update().catch(() => {});

            const checkForUpdateOnResume = () => {
              if (!document.hidden && navigator.onLine) {
                registration.update().catch(() => {});
              }
            };
            document.addEventListener('visibilitychange', checkForUpdateOnResume);
            window.addEventListener('focus', checkForUpdateOnResume);

            addPwaLog('sw', 'Service worker registered successfully', {
              scope: registration.scope,
            });
          }
        },
        onRegisterError(error) {
          addPwaLog('error', 'SW registration error', String(error));
        },
      });
    } catch (swErr) {
      console.warn('SW registration bypassed:', swErr);
    }
  })();
}

