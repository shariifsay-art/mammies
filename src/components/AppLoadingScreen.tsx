import React, { useState, useEffect } from 'react';
import { CheckCircle2, Loader2, ShieldCheck, Wifi } from 'lucide-react';
import { Theme, TRANSLATIONS } from '../utils/translations';
import { CHILD_PROBLEMS } from '../utils/problemSolverData';
import appIconMark from '../assets/images/mammies_icon_mark.jpg';

interface AppLoadingScreenProps {
  onComplete: () => void;
  theme?: Theme;
}

interface LoadingStage {
  id: string;
  labelAr: string;
  labelEn: string;
  status: 'pending' | 'loading' | 'completed';
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({ onComplete, theme = 'light' }) => {
  const isDark = theme === 'dark';
  const [progress, setProgress] = useState(15);
  const [statusMessage, setStatusMessage] = useState('بدء فحص وتجهيز أصول التطبيق...');
  const [isFinishing, setIsFinishing] = useState(false);

  const [stages, setStages] = useState<LoadingStage[]>([
    { id: 'fonts', labelAr: 'الخطوط العربية (Cairo)', labelEn: 'Arabic Fonts', status: 'loading' },
    { id: 'icons', labelAr: 'أيقونات التطبيق وصور PWA', labelEn: 'PWA Icons & Assets', status: 'pending' },
    { id: 'storage', labelAr: 'الذاكرة المؤقتة ووضع الأوفلاين', labelEn: 'Offline Cache & Storage', status: 'pending' },
    { id: 'data', labelAr: 'بيانات المصحف ودليل التربية', labelEn: 'Quran & Parenting Data', status: 'pending' },
  ]);

  const updateStage = (id: string, status: 'loading' | 'completed') => {
    setStages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, status } : s))
    );
  };

  useEffect(() => {
    let isMounted = true;

    const preloadImage = (url: string): Promise<boolean> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = url;
      });
    };

    const loadAllAssets = async () => {
      try {
        setStatusMessage('جاري تحميل الخطوط العربية وتهيئة النصوص...');
        updateStage('fonts', 'loading');

        if ('fonts' in document) {
          try {
            await Promise.race([
              document.fonts.ready,
              new Promise((r) => setTimeout(r, 200)),
            ]);
          } catch {}
        }
        if (!isMounted) return;
        updateStage('fonts', 'completed');
        setProgress(38);

        setStatusMessage('جاري تحميل الأيقونات والصور الخاصة بواجهة التطبيق...');
        updateStage('icons', 'loading');

        const criticalImages = ['/icon.svg', '/pwa-192x192.png', '/apple-touch-icon.png'];
        await Promise.race([
          Promise.all(criticalImages.map((src) => preloadImage(src))),
          new Promise((r) => setTimeout(r, 200)),
        ]);

        if (!isMounted) return;
        updateStage('icons', 'completed');
        setProgress(70);

        setStatusMessage('جاري فحص الذاكرة والتخزين المحلي للعمل بدون إنترنت...');
        updateStage('storage', 'loading');

        try {
          localStorage.getItem('mammies_theme');
          if (typeof window !== 'undefined' && 'caches' in window) {
            await Promise.race([
              window.caches.keys(),
              new Promise((r) => setTimeout(r, 150)),
            ]);
          }
        } catch {}

        if (!isMounted) return;
        updateStage('storage', 'completed');
        setProgress(88);

        setStatusMessage('تجهيز بيانات المصحف المعلم ودليل سلوك الأطفال...');
        updateStage('data', 'loading');

        const translationsLoaded = Boolean(TRANSLATIONS.ar && TRANSLATIONS.en);
        const problemsCount = CHILD_PROBLEMS.length;
        if (translationsLoaded && problemsCount > 0) {
          await new Promise((r) => setTimeout(r, 100));
        }

        if (!isMounted) return;
        updateStage('data', 'completed');
        setProgress(100);
        setStatusMessage('اكتمل تحميل كافة الأصول بنجاح! مرحباً بكِ');

        setTimeout(() => {
          if (!isMounted) return;
          setIsFinishing(true);
          setTimeout(() => {
            if (isMounted) onComplete();
          }, 200);
        }, 150);
      } catch {
        if (!isMounted) return;
        setProgress(100);
        setStatusMessage('تم تهيئة التطبيق بنجاح');
        setTimeout(() => {
          if (isMounted) onComplete();
        }, 150);
      }
    };

    loadAllAssets();

    const maxTimeout = setTimeout(() => {
      if (isMounted) {
        setProgress(100);
        setIsFinishing(true);
        setTimeout(() => {
          if (isMounted) onComplete();
        }, 100);
      }
    }, 1200);

    return () => {
      isMounted = false;
      clearTimeout(maxTimeout);
    };
  }, [onComplete]);

  return (
    <div
      dir="rtl"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center p-4 sm:p-6 select-none transition-opacity duration-300 ${
        isFinishing ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${
        isDark
          ? 'bg-[#12100F] text-stone-100'
          : 'bg-[#FAF8F5] text-stone-900'
      }`}
    >
      <div className="relative w-full max-w-md mx-auto flex flex-col items-center text-center space-y-6">
        <img
          src={appIconMark}
          alt="تطبيق ماميز"
          className="w-20 h-20 rounded-2xl object-cover shadow-lg shadow-[#1D4ED8]/25"
          referrerPolicy="no-referrer"
        />

        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            تطبيق ماميز
          </h1>
          <p className="text-xs sm:text-sm font-medium text-stone-500 dark:text-stone-400 max-w-xs mx-auto">
            رعاية الطفل، التربية وحل المشكلات، والمصحف المعلم
          </p>
        </div>

        <div className="w-full p-5 rounded-2xl border border-stone-200 dark:border-[#2E2A27] bg-white dark:bg-[#1B1917] shadow-sm">
          <div className="flex items-center justify-between text-xs mb-3 font-bold">
            <span className="flex items-center gap-2 text-[#1D4ED8] dark:text-[#60A5FA] truncate max-w-[230px]">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span className="truncate">{statusMessage}</span>
            </span>
            <span className="font-mono text-sm text-stone-900 dark:text-stone-100 tabular-nums">
              {progress}%
            </span>
          </div>

          <div className="relative w-full h-2.5 rounded-full bg-stone-200 dark:bg-[#24211F] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="mt-4 pt-4 border-t border-stone-200 dark:border-[#2E2A27] grid grid-cols-2 gap-2 text-[11px] text-right">
            {stages.map((stage) => (
              <div
                key={stage.id}
                className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl transition ${
                  stage.status === 'completed'
                    ? 'text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/30 font-semibold'
                    : stage.status === 'loading'
                    ? 'text-[#1D4ED8] dark:text-[#60A5FA] bg-blue-50 dark:bg-blue-950/30 font-bold'
                    : 'text-stone-500 dark:text-stone-400 bg-stone-100/70 dark:bg-[#24211F]'
                }`}
              >
                {stage.status === 'completed' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                ) : stage.status === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded-full border border-stone-300 dark:border-stone-600 shrink-0" />
                )}
                <span className="truncate">{stage.labelAr}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="min-h-[40px] px-4 rounded-xl text-xs text-stone-500 dark:text-stone-400 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition cursor-pointer font-bold"
        >
          تخطي والبدء فوراً
        </button>

        <div className="flex items-center justify-center gap-3 text-[11px] text-stone-500 dark:text-stone-400">
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            بياناتك محفوظة محلياً
          </span>
          <span aria-hidden="true">·</span>
          <span className="flex items-center gap-1">
            <Wifi className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
            يعمل بدون إنترنت
          </span>
        </div>
      </div>
    </div>
  );
};
